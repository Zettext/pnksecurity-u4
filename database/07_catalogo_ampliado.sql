SET client_encoding = 'UTF8';

DO $$
DECLARE
    v_cat_id INT;
    v_dir_id INT;
    v_rest_id INT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM restaurantes WHERE nombre = 'Koi Nikkei Bar') THEN

        -- 1. Ampliar Restaurante 1 (tragos y postres)
        INSERT INTO categorias (restaurante_id, nombre, visible) VALUES (1, 'Tragos & Bebestibles', TRUE) RETURNING id INTO v_cat_id;
        INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
        (v_cat_id, 'Pisco Sour Catedral', 'Pisco reservado del Elqui, limón de pica recién exprimido y amargo de angostura', 6500, 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=600&q=80', TRUE, TRUE),
        (v_cat_id, 'Limonada Menta Jengibre', 'Refrescante limonada natural con hojas de menta fresca y toque de jengibre', 3500, 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&q=80', TRUE, FALSE);

        INSERT INTO categorias (restaurante_id, nombre, visible) VALUES (1, 'Postres', TRUE) RETURNING id INTO v_cat_id;
        INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
        (v_cat_id, 'Volcán de Chocolate', 'Bizcocho tibio de cacao 70% con centro fundido y bola de helado de vainilla', 5800, 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=600&q=80', TRUE, TRUE),
        (v_cat_id, 'Cheesecake de Frutos Rojos', 'Base crujiente de galleta artesanal con salsa casera de frambuesa y arándanos', 5200, 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=600&q=80', TRUE, FALSE);

        -- 2. Ampliar Restaurante 2: Trattoria Costera
        INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
        (3, 'Lasagna Bolognesa al Horno', 'Capas de pasta fresca, ragú de carne cocido 6 horas y bechamel gratinada', 12400, 'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?w=600&q=80', TRUE, FALSE),
        (4, 'Pizza Prosciutto & Rúcula', 'Masa madre, mozzarella fior di latte, jamón serrano y hojas de rúcula fresca', 13200, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80', TRUE, FALSE);

        INSERT INTO categorias (restaurante_id, nombre, visible) VALUES (2, 'Tragos & Vinos', TRUE) RETURNING id INTO v_cat_id;
        INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
        (v_cat_id, 'Aperol Spritz', 'Aperol, espumante brut, soda y rodaja de naranja fresca', 6900, 'https://images.unsplash.com/photo-1560512823-829485b8bf24?w=600&q=80', TRUE, TRUE),
        (v_cat_id, 'Copa Carmenere Reserva', 'Valle del Limarí, notas de frutos negros y pimienta suave', 5400, 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=600&q=80', TRUE, FALSE);

        INSERT INTO categorias (restaurante_id, nombre, visible) VALUES (2, 'Postres', TRUE) RETURNING id INTO v_cat_id;
        INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
        (v_cat_id, 'Panna Cotta de Vainilla', 'Crema italiana suave con coulis de maracuyá natural', 4900, 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600&q=80', TRUE, FALSE);

        -- 3. Ampliar Restaurante 3: Brasa & Valle
        INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
        (5, 'Costillar BBQ Ahumado', 'Costillar de cerdo glaseado en salsa barbecue casera con papas fritas', 15500, 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=600&q=80', TRUE, FALSE),
        (6, 'Brownie Tibio con Nueces', 'Servido con salsa de manjar casero y helado artesanal', 5200, 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=600&q=80', TRUE, FALSE);

        INSERT INTO categorias (restaurante_id, nombre, visible) VALUES (3, 'Tragos & Cervezas', TRUE) RETURNING id INTO v_cat_id;
        INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
        (v_cat_id, 'Shop Artesanal IPA 500cc', 'Cerveza artesanal lupulada bien helada de barril', 4800, 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=600&q=80', TRUE, TRUE),
        (v_cat_id, 'Mojito Clásico Cubano', 'Ron blanco, hierbabuena machacada, limón y hielo frappé', 6200, 'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=600&q=80', TRUE, FALSE);

        -- 4. Nuevo Restaurante: Koi Nikkei Bar
        INSERT INTO direcciones (calle, numero, comuna, region) VALUES
        ('Av. Costanera', '890', 'Coquimbo', 'Coquimbo') RETURNING id INTO v_dir_id;

        INSERT INTO restaurantes (nombre, fono, email, foto, direccion_id) VALUES
        ('Koi Nikkei Bar', '+56977112233', 'pedidos@koinikkei.cl', 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=800&q=80', v_dir_id) RETURNING id INTO v_rest_id;

        INSERT INTO categorias (restaurante_id, nombre, visible) VALUES (v_rest_id, 'Rolls & Nikkei', TRUE) RETURNING id INTO v_cat_id;
        INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
        (v_cat_id, 'Acevichado Roll (10 pzs)', 'Camarón furai y palta, cubierto en atún fresco con salsa acevichada', 11800, 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=600&q=80', TRUE, TRUE),
        (v_cat_id, 'Ceviche Nikkei de Salmón', 'Cubos de salmón fresco, leche de tigre al sésamo, palta y camote crocante', 12900, 'https://images.unsplash.com/photo-1535399831218-d5bd36d1a6b3?w=600&q=80', TRUE, TRUE),
        (v_cat_id, 'Gyozas de Cerdo (6 uds)', 'Selladas a la plancha con salsa ponzu cítrica', 6400, 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=600&q=80', TRUE, FALSE);

        INSERT INTO categorias (restaurante_id, nombre, visible) VALUES (v_rest_id, 'Coctelería', TRUE) RETURNING id INTO v_cat_id;
        INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
        (v_cat_id, 'Ramazzotti Spritz', 'Ramazzotti Rosato, espumante y berries frescos', 6800, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600&q=80', TRUE, TRUE),
        (v_cat_id, 'Té Helado de Durazno', 'Infusión fría de té negro con pulpa natural de durazno', 3400, 'https://images.unsplash.com/photo-1499638673689-79a0b5115d87?w=600&q=80', TRUE, FALSE);

        INSERT INTO categorias (restaurante_id, nombre, visible) VALUES (v_rest_id, 'Postres', TRUE) RETURNING id INTO v_cat_id;
        INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
        (v_cat_id, 'Mochi Helado de Matcha (3 uds)', 'Masa suave de arroz rellena con helado artesanal de té verde', 5500, 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600&q=80', TRUE, FALSE);

        -- 5. Nuevo Restaurante: Café & Bistró El Faro
        INSERT INTO direcciones (calle, numero, comuna, region) VALUES
        ('Av. Francisco de Aguirre', '310', 'La Serena', 'Coquimbo') RETURNING id INTO v_dir_id;

        INSERT INTO restaurantes (nombre, fono, email, foto, direccion_id) VALUES
        ('Café & Bistró El Faro', '+56966224488', 'contacto@elfarobistro.cl', 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=800&q=80', v_dir_id) RETURNING id INTO v_rest_id;

        INSERT INTO categorias (restaurante_id, nombre, visible) VALUES (v_rest_id, 'Sándwiches & Brunch', TRUE) RETURNING id INTO v_cat_id;
        INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
        (v_cat_id, 'Avocado Toast con Huevo Pochado', 'Pan masa madre tostado, palta hass, huevo pochado y semillas de sésamo', 7900, 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=600&q=80', TRUE, TRUE),
        (v_cat_id, 'Ciabatta de Pollo Pesto', 'Pechuga grillada, pesto de albahaca, tomate asado y queso mozzarella', 8600, 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600&q=80', TRUE, FALSE);

        INSERT INTO categorias (restaurante_id, nombre, visible) VALUES (v_rest_id, 'Cafetería & Jugos', TRUE) RETURNING id INTO v_cat_id;
        INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
        (v_cat_id, 'Flat White Especialidad', 'Doble espresso de grano colombiano con leche texturizada', 3800, 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80', TRUE, TRUE),
        (v_cat_id, 'Iced Latte Caramelo', 'Espresso frío, leche cremosa y syrup artesanal de caramelo salado', 4200, 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600&q=80', TRUE, FALSE);

        INSERT INTO categorias (restaurante_id, nombre, visible) VALUES (v_rest_id, 'Pastelería', TRUE) RETURNING id INTO v_cat_id;
        INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
        (v_cat_id, 'Torta Tres Leches Artesanal', 'Bizcocho húmedo en tres leches con merengue italiano flameado', 4900, 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&q=80', TRUE, TRUE),
        (v_cat_id, 'Croissant de Almendras', 'Hojaldre francés relleno con crema frangipane y almendras laminadas', 3900, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=80', TRUE, FALSE);

    END IF;
END $$;
