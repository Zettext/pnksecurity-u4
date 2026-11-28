import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import dotenv from 'dotenv';
import { pool } from './db';
import { requireAuth, AuthRequest } from './middleware/auth';

dotenv.config();

export const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());

const sanitizeString = (val: string) => val.replace(/[<>]/g, '').trim();

const registerSchema = z.object({
  nombre: z.string().transform(sanitizeString).pipe(z.string().min(2, 'Nombre muy corto').max(100)),
  email: z.string().trim().email('Correo inválido').max(150),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(72),
});

const loginSchema = z.object({
  email: z.string().trim().email('Correo inválido'),
  password: z.string().min(1, 'Contraseña requerida'),
});

const pedidoSchema = z.object({
  restaurante_id: z.number().int().positive(),
  items: z
    .array(
      z.object({
        item_id: z.number().int().positive(),
        cantidad: z.number().int().min(1).max(20),
      })
    )
    .min(1, 'El pedido debe incluir al menos un producto'),
});

const comentarioSchema = z.object({
  pedido_id: z.number().int().positive().optional(),
  calificacion: z.number().int().min(1, 'Mínimo 1 estrella').max(5, 'Máximo 5 estrellas'),
  comentario: z
    .string()
    .transform(sanitizeString)
    .pipe(
      z
        .string()
        .min(5, 'El comentario debe tener al menos 5 caracteres')
        .max(300, 'El comentario no puede superar los 300 caracteres')
    ),
});

app.get('/api/health', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    next(err);
  }
});

app.get('/api/restaurantes', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query(`
      SELECT r.id, r.nombre, r.fono, r.email, r.foto,
             d.calle, d.numero, d.comuna, d.region
      FROM restaurantes r
      INNER JOIN direcciones d ON r.direccion_id = d.id
      ORDER BY r.id ASC
    `);
    res.json({ restaurantes: result.rows });
  } catch (err) {
    next(err);
  }
});

app.get('/api/restaurantes/:id/comentarios', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const restId = Number(req.params.id);
    if (!Number.isInteger(restId) || restId <= 0) {
      res.status(400).json({ error: 'restaurante_id inválido' });
      return;
    }

    const result = await pool.query(
      `SELECT c.id, c.restaurante_id, c.usuario_id, c.pedido_id, u.nombre AS usuario_nombre,
              c.calificacion, c.comentario, c.creado_en,
              COALESCE(
                (SELECT json_agg(CONCAT(pi.cantidad, '× ', i.nombre) ORDER BY pi.id)
                 FROM pedido_items pi
                 INNER JOIN items i ON pi.item_id = i.id
                 WHERE pi.pedido_id = c.pedido_id),
                '[]'::json
              ) AS items_pedidos
       FROM comentarios c
       INNER JOIN usuarios u ON c.usuario_id = u.id
       WHERE c.restaurante_id = $1
       ORDER BY c.creado_en DESC`,
      [restId]
    );

    const total = result.rows.length;
    const promedio =
      total > 0
        ? Number((result.rows.reduce((acc, r) => acc + Number(r.calificacion), 0) / total).toFixed(1))
        : 0;

    res.json({ comentarios: result.rows, promedio, total });
  } catch (err) {
    next(err);
  }
});

app.get('/api/restaurantes/:id/puede-comentar', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const restId = Number(req.params.id);
    if (!Number.isInteger(restId) || restId <= 0) {
      res.status(400).json({ error: 'restaurante_id inválido' });
      return;
    }

    const compra = await pool.query(
      'SELECT 1 FROM pedidos WHERE usuario_id = $1 AND restaurante_id = $2 LIMIT 1',
      [req.user!.id, restId]
    );

    res.json({ puedeComentar: compra.rows.length > 0 });
  } catch (err) {
    next(err);
  }
});

app.post('/api/restaurantes/:id/comentarios', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  const restId = Number(req.params.id);
  if (!Number.isInteger(restId) || restId <= 0) {
    res.status(400).json({ error: 'restaurante_id inválido' });
    return;
  }

  const parsed = comentarioSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Comentario inválido', detalles: parsed.error.issues });
    return;
  }

  try {
    const usuarioId = req.user!.id;
    const { calificacion, comentario, pedido_id } = parsed.data;

    const compra = pedido_id
      ? await pool.query(
          'SELECT id FROM pedidos WHERE id = $1 AND usuario_id = $2 AND restaurante_id = $3 LIMIT 1',
          [pedido_id, usuarioId, restId]
        )
      : await pool.query(
          'SELECT id FROM pedidos WHERE usuario_id = $1 AND restaurante_id = $2 ORDER BY creado_en DESC LIMIT 1',
          [usuarioId, restId]
        );

    if (compra.rows.length === 0) {
      res.status(403).json({ error: 'Solo puedes comentar si ya realizaste un pedido en este restaurante' });
      return;
    }

    const pedidoVerificadoId = compra.rows[0].id;
    const inserted = await pool.query(
      `WITH nuevo AS (
         INSERT INTO comentarios (restaurante_id, usuario_id, pedido_id, calificacion, comentario)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, restaurante_id, usuario_id, pedido_id, calificacion, comentario, creado_en
       )
       SELECT n.id, n.restaurante_id, n.usuario_id, n.pedido_id, u.nombre AS usuario_nombre,
              n.calificacion, n.comentario, n.creado_en,
              COALESCE(
                (SELECT json_agg(CONCAT(pi.cantidad, '× ', i.nombre) ORDER BY pi.id)
                 FROM pedido_items pi
                 INNER JOIN items i ON pi.item_id = i.id
                 WHERE pi.pedido_id = n.pedido_id),
                '[]'::json
              ) AS items_pedidos
       FROM nuevo n
       INNER JOIN usuarios u ON n.usuario_id = u.id`,
      [restId, usuarioId, pedidoVerificadoId, calificacion, comentario]
    );

    res.status(201).json({ comentario: inserted.rows[0] });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Datos inválidos', detalles: parsed.error.issues });
      return;
    }

    const { nombre, email, password } = parsed.data;
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      'INSERT INTO usuarios (nombre, email, password_hash) VALUES ($1, $2, $3) RETURNING id, nombre, email, rol',
      [nombre, email.toLowerCase(), passwordHash]
    );

    res.status(201).json({ usuario: result.rows[0] });
  } catch (err: unknown) {
    if (typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === '23505') {
      res.status(409).json({ error: 'El correo ya está registrado' });
      return;
    }
    next(err);
  }
});

app.post('/api/auth/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Credenciales con formato inválido' });
      return;
    }

    const { email, password } = parsed.data;
    const result = await pool.query(
      'SELECT id, nombre, email, password_hash, rol FROM usuarios WHERE email = $1',
      [email.toLowerCase()]
    );

    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      res.status(401).json({ error: 'Correo o contraseña incorrectos' });
      return;
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, rol: user.rol },
      process.env.JWT_SECRET as string,
      { expiresIn: '2h' }
    );

    res.json({
      token,
      usuario: { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol },
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/items', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const restIdParam = req.query.restaurante_id;
    let query = `
      SELECT i.id, i.nombre, i.descripcion, i.precio, i.foto, i.destacado, c.nombre AS categoria, c.restaurante_id
      FROM items i
      INNER JOIN categorias c ON i.categoria_id = c.id
      WHERE i.visible = TRUE AND c.visible = TRUE
    `;
    const params: number[] = [];

    if (restIdParam !== undefined) {
      const restId = Number(restIdParam);
      if (!Number.isInteger(restId) || restId <= 0) {
        res.status(400).json({ error: 'restaurante_id inválido' });
        return;
      }
      query += ' AND c.restaurante_id = $1';
      params.push(restId);
    }

    query += ' ORDER BY i.destacado DESC, i.id ASC';
    const result = await pool.query(query, params);
    res.json({ items: result.rows });
  } catch (err) {
    next(err);
  }
});

app.post('/api/pedidos', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  const parsed = pedidoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Pedido inválido', detalles: parsed.error.issues });
    return;
  }

  const client = await pool.connect();
  try {
    const { restaurante_id, items } = parsed.data;
    const usuarioId = req.user!.id;

    await client.query('BEGIN');

    let total = 0;
    const itemsConPrecio: { item_id: number; cantidad: number; precio_unitario: number }[] = [];

    for (const item of items) {
      const dbItem = await client.query(
        'SELECT id, precio FROM items WHERE id = $1 AND visible = TRUE',
        [item.item_id]
      );
      if (dbItem.rows.length === 0) {
        await client.query('ROLLBACK');
        res.status(404).json({ error: `Producto ID ${item.item_id} no encontrado` });
        return;
      }
      const precioUnitario = Number(dbItem.rows[0].precio);
      total += precioUnitario * item.cantidad;
      itemsConPrecio.push({ item_id: item.item_id, cantidad: item.cantidad, precio_unitario: precioUnitario });
    }

    const pedidoRes = await client.query(
      'INSERT INTO pedidos (usuario_id, restaurante_id, total, estado) VALUES ($1, $2, $3, $4) RETURNING id, total, estado, creado_en',
      [usuarioId, restaurante_id, total, 'pendiente']
    );
    const pedido = pedidoRes.rows[0];

    for (const line of itemsConPrecio) {
      await client.query(
        'INSERT INTO pedido_items (pedido_id, item_id, cantidad, precio_unitario) VALUES ($1, $2, $3, $4)',
        [pedido.id, line.item_id, line.cantidad, line.precio_unitario]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ pedido });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

app.get('/api/pedidos', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query(
      `SELECT p.id, p.restaurante_id, r.nombre AS restaurante_nombre, p.total, p.estado, p.creado_en,
              COALESCE(json_agg(json_build_object(
                'item_id', pi.item_id,
                'nombre', i.nombre,
                'cantidad', pi.cantidad,
                'precio_unitario', pi.precio_unitario
              )) FILTER (WHERE pi.id IS NOT NULL), '[]') AS detalles
       FROM pedidos p
       INNER JOIN restaurantes r ON p.restaurante_id = r.id
       LEFT JOIN pedido_items pi ON p.id = pi.pedido_id
       LEFT JOIN items i ON pi.item_id = i.id
       WHERE p.usuario_id = $1
       GROUP BY p.id, r.nombre
       ORDER BY p.creado_en DESC`,
      [req.user!.id]
    );
    res.json({ pedidos: result.rows });
  } catch (err) {
    next(err);
  }
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[ERROR API]', err.message);
  res.status(500).json({ error: 'Error interno del servidor' });
});

const PORT = Number(process.env.PORT || 3000);
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`API PNKSecurity corriendo en http://localhost:${PORT}`);
  });
}
