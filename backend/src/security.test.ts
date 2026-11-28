import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from './index';

beforeAll(() => {
  process.env.JWT_SECRET = 'test_secret_pnk_2026';
});

describe('Controles de Seguridad API PNKSecurity', () => {
  it('bloquea acceso a /api/pedidos sin token (401) e incluye cabeceras Helmet', async () => {
    const res = await request(app).get('/api/pedidos');
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/token/i);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
  });

  it('rechaza un token JWT manipulado o inválido (401)', async () => {
    const res = await request(app)
      .get('/api/pedidos')
      .set('Authorization', 'Bearer token.falso.manipulado');
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/inválido/i);
  });

  it('rechaza registro con correo inválido y clave corta usando Zod (400)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      nombre: 'A',
      email: 'no-es-correo',
      password: '123',
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Datos inválidos');
  });

  it('rechaza creación de pedido vacío aunque el usuario tenga JWT válido (400)', async () => {
    const tokenValido = jwt.sign(
      { id: 1, email: 'test@inacap.cl', rol: 'cliente' },
      process.env.JWT_SECRET as string
    );
    const res = await request(app)
      .post('/api/pedidos')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ restaurante_id: 1, items: [] });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Pedido inválido');
  });

  it('bloquea publicación de comentario sin token (401)', async () => {
    const res = await request(app)
      .post('/api/restaurantes/1/comentarios')
      .send({ calificacion: 5, comentario: 'Excelente atención' });
    expect(res.status).toBe(401);
  });

  it('rechaza comentario con calificación inválida o texto muy corto usando Zod (400)', async () => {
    const tokenValido = jwt.sign(
      { id: 1, email: 'test@inacap.cl', rol: 'cliente' },
      process.env.JWT_SECRET as string
    );
    const res = await request(app)
      .post('/api/restaurantes/1/comentarios')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ calificacion: 6, comentario: 'ok' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Comentario inválido');
  });
});
