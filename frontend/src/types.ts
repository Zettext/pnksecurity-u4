export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: 'cliente' | 'admin';
}

export interface Restaurante {
  id: number;
  nombre: string;
  fono: string;
  email: string;
  foto: string | null;
  calle: string;
  numero: string;
  comuna: string;
  region: string;
}

export interface Item {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  foto: string | null;
  destacado: boolean;
  categoria: string;
  restaurante_id: number;
}

export interface CartItem {
  item: Item;
  cantidad: number;
}

export interface PedidoDetalle {
  item_id: number;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
}

export interface Pedido {
  id: number;
  restaurante_id: number;
  restaurante_nombre: string;
  total: number;
  estado: 'pendiente' | 'confirmado' | 'cancelado';
  creado_en: string;
  detalles: PedidoDetalle[];
}

export interface Comentario {
  id: number;
  restaurante_id: number;
  usuario_id: number;
  usuario_nombre: string;
  calificacion: number;
  comentario: string;
  creado_en: string;
  pedido_id?: number | null;
  items_pedidos?: string[];
}
