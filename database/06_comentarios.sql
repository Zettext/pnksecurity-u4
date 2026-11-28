SET client_encoding = 'UTF8';

CREATE TABLE IF NOT EXISTS comentarios (
    id SERIAL PRIMARY KEY,
    restaurante_id INT NOT NULL REFERENCES restaurantes(id) ON DELETE CASCADE,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    pedido_id INT REFERENCES pedidos(id) ON DELETE SET NULL,
    calificacion INT NOT NULL CHECK (calificacion BETWEEN 1 AND 5),
    comentario TEXT NOT NULL CHECK (char_length(comentario) BETWEEN 5 AND 300),
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE comentarios ADD COLUMN IF NOT EXISTS pedido_id INT REFERENCES pedidos(id) ON DELETE SET NULL;

GRANT SELECT, INSERT ON TABLE comentarios TO pnk_app;
GRANT USAGE, SELECT ON SEQUENCE comentarios_id_seq TO pnk_app;
