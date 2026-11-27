SET client_encoding = 'UTF8';
ALTER TABLE items ADD COLUMN IF NOT EXISTS foto VARCHAR(255);

UPDATE restaurantes SET foto = 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80' WHERE id = 1;
UPDATE items SET foto = 'https://images.unsplash.com/photo-1585109649139-366815a0d713?w=600&q=80' WHERE id = 1;
UPDATE items SET foto = 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80' WHERE id = 2;
UPDATE items SET foto = 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&q=80' WHERE id = 3;

INSERT INTO direcciones (calle, numero, comuna, region) VALUES
('Av. del Mar', '1420', 'La Serena', 'Coquimbo'),
('Balmaceda', '615', 'La Serena', 'Coquimbo');

INSERT INTO restaurantes (nombre, fono, email, foto, direccion_id) VALUES
('Trattoria Costera', '+56987654321', 'hola@trattoriacostera.cl', 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80', 2),
('Brasa & Valle', '+56955443322', 'reservas@brasayvalle.cl', 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80', 3);

INSERT INTO categorias (restaurante_id, nombre, visible) VALUES
(2, 'Pastas Frescas', TRUE),
(2, 'Pizzas a la Piedra', TRUE),
(3, 'Parrilla', TRUE),
(3, 'Postres', TRUE);

INSERT INTO items (categoria_id, nombre, descripcion, precio, foto, visible, destacado) VALUES
(3, 'Fettuccine Alfredo Trufado', 'Pasta artesanal con crema suave, parmesano maduro y aceite de trufa', 11900, 'https://images.unsplash.com/photo-1645112411341-6c4fd023714a?w=600&q=80', TRUE, TRUE),
(4, 'Pizza Margherita DOP', 'Masa madre 48h, salsa de tomate San Marzano, mozzarella fior di latte y albahaca', 10500, 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&q=80', TRUE, TRUE),
(5, 'Lomo Vetado a las Brasas', '300g a punto, acompañado de papas rústicas al romero y chimichurri', 16900, 'https://images.unsplash.com/photo-1558030006-450675393462?w=600&q=80', TRUE, TRUE),
(6, 'Tiramisú de la Casa', 'Bizcocho embebido en espresso, mascarpone cremoso y cacao amargo', 5500, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600&q=80', TRUE, FALSE);
