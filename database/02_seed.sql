SET client_encoding = 'UTF8';
INSERT INTO direcciones (calle, numero, comuna, region)
VALUES ('Av. Francisco de Aguirre', '389', 'La Serena', 'Coquimbo');

INSERT INTO restaurantes (nombre, fono, email, foto, direccion_id)
VALUES ('Restaurante PNK', '+56912345678', 'contacto@pnksecurity.cl', 'logo.png', 1);

INSERT INTO categorias (restaurante_id, nombre, visible) VALUES
(1, 'Platos Principales', TRUE),
(1, 'Bebestibles', TRUE);

INSERT INTO items (categoria_id, nombre, descripcion, precio, visible, destacado) VALUES
(1, 'Chorrillana PNK', 'Papas fritas caseras, carne salteada, cebolla caramelizada y huevo', 12990, TRUE, TRUE),
(1, 'Hamburguesa SecDevOps', 'Doble carne, queso cheddar, tocino y salsa de la casa', 9990, TRUE, TRUE),
(2, 'Limonada Menta Jengibre', 'Vaso 500ml recién preparada', 3500, TRUE, FALSE);
