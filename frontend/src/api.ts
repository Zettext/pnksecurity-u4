import type { Item, Pedido, Restaurante, Usuario } from './types';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Error HTTP ${res.status}`);
  }
  return data as T;
}

export function getRestaurantes(): Promise<{ restaurantes: Restaurante[] }> {
  return request('/api/restaurantes');
}

export function getItems(restauranteId?: number): Promise<{ items: Item[] }> {
  const qs = restauranteId ? `?restaurante_id=${restauranteId}` : '';
  return request(`/api/items${qs}`);
}

export function registerUser(nombre: string, email: string, password: string): Promise<{ usuario: Usuario }> {
  return request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ nombre, email, password }),
  });
}

export function loginUser(email: string, password: string): Promise<{ token: string; usuario: Usuario }> {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function crearPedido(
  token: string,
  restaurante_id: number,
  items: { item_id: number; cantidad: number }[]
): Promise<{ pedido: Pedido }> {
  return request('/api/pedidos', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ restaurante_id, items }),
  });
}

export function getMisPedidos(token: string): Promise<{ pedidos: Pedido[] }> {
  return request('/api/pedidos', {
    headers: { Authorization: `Bearer ${token}` },
  });
}
