import { useEffect, useState, type FormEvent } from 'react';
import { crearPedido, getItems, getMisPedidos, loginUser, registerUser } from './api';
import type { CartItem, Item, Pedido, Usuario } from './types';

const formatCLP = (monto: number) =>
  new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(monto);

export default function App() {
  const [items, setItems] = useState<Item[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [errorGlobal, setErrorGlobal] = useState('');
  const [mensajeOk, setMensajeOk] = useState('');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [token, setToken] = useState<string>(() => localStorage.getItem('pnk_token') || '');
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const saved = localStorage.getItem('pnk_user');
    return saved ? (JSON.parse(saved) as Usuario) : null;
  });

  const [vista, setVista] = useState<'carta' | 'pedidos' | 'auth'>('carta');
  const [modoAuth, setModoAuth] = useState<'login' | 'register'>('login');
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loadingPedidos, setLoadingPedidos] = useState(false);

  useEffect(() => {
    getItems()
      .then((res) => setItems(res.items))
      .catch((err: Error) => setErrorGlobal(err.message))
      .finally(() => setLoadingItems(false));
  }, []);

  useEffect(() => {
    if (vista === 'pedidos' && token) {
      setLoadingPedidos(true);
      getMisPedidos(token)
        .then((res) => setPedidos(res.pedidos))
        .catch((err: Error) => setErrorGlobal(err.message))
        .finally(() => setLoadingPedidos(false));
    }
  }, [vista, token]);

  const agregarAlCarrito = (item: Item) => {
    setMensajeOk('');
    setCart((prev) => {
      const existe = prev.find((c) => c.item.id === item.id);
      if (existe) {
        return prev.map((c) => (c.item.id === item.id ? { ...c, cantidad: c.cantidad + 1 } : c));
      }
      return [...prev, { item, cantidad: 1 }];
    });
  };

  const cambiarCantidad = (itemId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.item.id === itemId ? { ...c, cantidad: c.cantidad + delta } : c))
        .filter((c) => c.cantidad > 0)
    );
  };

  const totalCarrito = cart.reduce((acc, c) => acc + c.item.precio * c.cantidad, 0);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setMensajeOk('');
    try {
      if (modoAuth === 'register') {
        await registerUser(nombre, email, password);
        const loginRes = await loginUser(email, password);
        localStorage.setItem('pnk_token', loginRes.token);
        localStorage.setItem('pnk_user', JSON.stringify(loginRes.usuario));
        setToken(loginRes.token);
        setUsuario(loginRes.usuario);
        setMensajeOk('Cuenta creada e inicio de sesión exitoso.');
      } else {
        const loginRes = await loginUser(email, password);
        localStorage.setItem('pnk_token', loginRes.token);
        localStorage.setItem('pnk_user', JSON.stringify(loginRes.usuario));
        setToken(loginRes.token);
        setUsuario(loginRes.usuario);
        setMensajeOk(`Bienvenido, ${loginRes.usuario.nombre}.`);
      }
      setVista('carta');
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Error de autenticación');
    }
  };

  const cerrarSesion = () => {
    localStorage.removeItem('pnk_token');
    localStorage.removeItem('pnk_user');
    setToken('');
    setUsuario(null);
    setPedidos([]);
    setVista('carta');
  };

  const confirmarPedido = async () => {
    setErrorGlobal('');
    setMensajeOk('');
    if (!token) {
      setVista('auth');
      setAuthError('Debes iniciar sesión para confirmar un pedido.');
      return;
    }
    if (cart.length === 0) return;

    try {
      const restauranteId = cart[0].item.restaurante_id;
      const payload = cart.map((c) => ({ item_id: c.item.id, cantidad: c.cantidad }));
      const res = await crearPedido(token, restauranteId, payload);
      setCart([]);
      setMensajeOk(`Pedido #${res.pedido.id} registrado por ${formatCLP(res.pedido.total)}.`);
      setVista('pedidos');
    } catch (err) {
      setErrorGlobal(err instanceof Error ? err.message : 'No se pudo registrar el pedido');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/90 sticky top-0 z-10 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-amber-400">PNKSecurity</h1>
            <p className="text-xs text-slate-400">Carta Digital Segura · React + Express + PostgreSQL</p>
          </div>
          <nav className="flex items-center gap-3 text-sm">
            <button
              onClick={() => setVista('carta')}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                vista === 'carta' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Carta
            </button>
            {usuario && (
              <button
                onClick={() => setVista('pedidos')}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  vista === 'pedidos' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                Mis Pedidos
              </button>
            )}
            {usuario ? (
              <div className="flex items-center gap-3 pl-2 border-l border-slate-700">
                <span className="text-xs text-slate-300">{usuario.nombre}</span>
                <button
                  onClick={cerrarSesion}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-red-600/80 text-xs transition"
                >
                  Salir
                </button>
              </div>
            ) : (
              <button
                onClick={() => setVista('auth')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 font-medium transition"
              >
                Iniciar Sesión
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {errorGlobal && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/70 border border-red-700 text-red-200 text-sm">
            {errorGlobal}
          </div>
        )}
        {mensajeOk && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-950/70 border border-emerald-700 text-emerald-200 text-sm">
            {mensajeOk}
          </div>
        )}

        {vista === 'auth' && (
          <section className="max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex gap-2 mb-6">
              <button
                type="button"
                onClick={() => { setModoAuth('login'); setAuthError(''); }}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold ${
                  modoAuth === 'login' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                onClick={() => { setModoAuth('register'); setAuthError(''); }}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold ${
                  modoAuth === 'register' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                Crear Cuenta
              </button>
            </div>

            {authError && (
              <p className="mb-4 p-3 rounded-lg bg-red-950/70 border border-red-800 text-red-200 text-xs">
                {authError}
              </p>
            )}

            <form onSubmit={handleAuth} className="space-y-4">
              {modoAuth === 'register' && (
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nombre</label>
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-amber-500"
                    placeholder="Javier Sánchez"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs text-slate-400 mb-1">Correo electrónico</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-amber-500"
                  placeholder="usuario@inacapmail.cl"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Contraseña (mín. 8 caracteres)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-amber-500"
                  placeholder="••••••••"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition"
              >
                {modoAuth === 'login' ? 'Entrar' : 'Registrarme'}
              </button>
            </form>
          </section>
        )}

        {vista === 'carta' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <section className="lg:col-span-2 space-y-4">
              <h2 className="text-2xl font-bold">Carta del Restaurante</h2>
              {loadingItems ? (
                <p className="text-slate-400 text-sm">Cargando platos desde PostgreSQL...</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {items.map((item) => (
                    <article
                      key={item.id}
                      className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between hover:border-amber-500/50 transition"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
                            {item.categoria}
                          </span>
                          {item.destacado && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
                              Destacado
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-semibold">{item.nombre}</h3>
                        <p className="text-sm text-slate-400 mt-1">{item.descripcion}</p>
                      </div>
                      <div className="mt-5 flex items-center justify-between">
                        <span className="text-lg font-bold text-slate-100">{formatCLP(item.precio)}</span>
                        <button
                          onClick={() => agregarAlCarrito(item)}
                          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition"
                        >
                          Agregar
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <aside className="bg-slate-900 border border-slate-800 rounded-2xl p-5 h-fit sticky top-24">
              <h2 className="text-lg font-bold mb-4">Tu Carrito ({cart.reduce((a, c) => a + c.cantidad, 0)})</h2>
              {cart.length === 0 ? (
                <p className="text-sm text-slate-400">Agrega platos de la carta para crear un pedido.</p>
              ) : (
                <div className="space-y-4">
                  {cart.map(({ item, cantidad }) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
                      <div>
                        <p className="text-sm font-medium">{item.nombre}</p>
                        <p className="text-xs text-slate-400">{formatCLP(item.precio)} c/u</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => cambiarCantidad(item.id, -1)}
                          className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 text-sm"
                        >
                          -
                        </button>
                        <span className="text-sm w-5 text-center">{cantidad}</span>
                        <button
                          onClick={() => cambiarCantidad(item.id, 1)}
                          className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 text-sm"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center justify-between font-bold text-base pt-1">
                    <span>Total</span>
                    <span className="text-amber-400">{formatCLP(totalCarrito)}</span>
                  </div>
                  <button
                    onClick={confirmarPedido}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition"
                  >
                    Confirmar Pedido
                  </button>
                </div>
              )}
            </aside>
          </div>
        )}

        {vista === 'pedidos' && (
          <section className="space-y-4">
            <h2 className="text-2xl font-bold">Mis Pedidos (Persistidos en PostgreSQL)</h2>
            {loadingPedidos ? (
              <p className="text-slate-400 text-sm">Consultando historial...</p>
            ) : pedidos.length === 0 ? (
              <p className="text-slate-400 text-sm">Aún no tienes pedidos registrados.</p>
            ) : (
              <div className="space-y-4">
                {pedidos.map((p) => (
                  <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span className="font-bold text-amber-400">Pedido #{p.id}</span>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 uppercase">{p.estado}</span>
                      <span className="text-xs text-slate-400">{new Date(p.creado_en).toLocaleString('es-CL')}</span>
                    </div>
                    <ul className="text-sm text-slate-300 space-y-1 mb-3">
                      {p.detalles.map((d) => (
                        <li key={d.item_id}>
                          {d.cantidad}x {d.nombre} — {formatCLP(d.precio_unitario * d.cantidad)}
                        </li>
                      ))}
                    </ul>
                    <p className="text-right font-bold text-base">Total: {formatCLP(p.total)}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
