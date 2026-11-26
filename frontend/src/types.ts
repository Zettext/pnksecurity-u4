export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: 'cliente' | 'admin';
}

export interface Item {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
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
  total: number;
  estado: 'pendiente' | 'confirmado' | 'cancelado';
  creado_en: string;
  detalles: PedidoDetalle[];
}
