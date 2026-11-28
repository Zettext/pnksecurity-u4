import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react';
import {
  crearPedido,
  getItems,
  getMisPedidos,
  getRestaurantes,
  loginUser,
  registerUser,
} from './api';
import { validateAuthForm, type AuthFieldErrors } from './validation';
import type { CartItem, Item, Pedido, Restaurante, Usuario } from './types';
import ComentariosRestaurante from './ComentariosRestaurante';
import CalificarPedido from './CalificarPedido';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80';

const formatCLP = (monto: number) =>
  new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(monto);

export default function App() {
  const [restaurantes, setRestaurantes] = useState<Restaurante[]>([]);
  const [restauranteActivo, setRestauranteActivo] = useState<Restaurante | null>(null);
  const [loadingRest, setLoadingRest] = useState(true);

  const [items, setItems] = useState<Item[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [categoriaActiva, setCategoriaActiva] = useState<string>('Todas');

  const [errorGlobal, setErrorGlobal] = useState('');
  const [mensajeOk, setMensajeOk] = useState('');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [token, setToken] = useState<string>(() => localStorage.getItem('pnk_token') || '');
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const saved = localStorage.getItem('pnk_user');
    return saved ? (JSON.parse(saved) as Usuario) : null;
  });

  const [vista, setVista] = useState<'restaurantes' | 'carta' | 'pedidos' | 'auth'>('restaurantes');
  const [modoAuth, setModoAuth] = useState<'login' | 'register'>('login');
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [authError, setAuthError] = useState('');

  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loadingPedidos, setLoadingPedidos] = useState(false);

  useEffect(() => {
    getRestaurantes()
      .then((res) => setRestaurantes(res.restaurantes))
      .catch((err: Error) => setErrorGlobal(err.message))
      .finally(() => setLoadingRest(false));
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

  const abrirRestaurante = (rest: Restaurante) => {
    setErrorGlobal('');
    setMensajeOk('');
    setRestauranteActivo(rest);
    setCategoriaActiva('Todas');
    setVista('carta');
    setLoadingItems(true);
    getItems(rest.id)
      .then((res) => setItems(res.items))
      .catch((err: Error) => setErrorGlobal(err.message))
      .finally(() => setLoadingItems(false));
  };

  const categorias = ['Todas', ...Array.from(new Set(items.map((i) => i.categoria)))];
  const itemsFiltrados =
    categoriaActiva === 'Todas' ? items : items.filter((i) => i.categoria === categoriaActiva);

  const agregarAlCarrito = (item: Item) => {
    setMensajeOk('');
    setCart((prev) => {
      if (prev.length > 0 && prev[0].item.restaurante_id !== item.restaurante_id) {
        return [{ item, cantidad: 1 }];
      }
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
  const totalUnidades = cart.reduce((acc, c) => acc + c.cantidad, 0);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setErrorGlobal('');
    setMensajeOk('');

    const { valid, errors, sanitized } = validateAuthForm(modoAuth, { nombre, email, password });
    setFieldErrors(errors);
    if (!valid) return;

    setNombre(sanitized.nombre);
    setEmail(sanitized.email);

    try {
      if (modoAuth === 'register') {
        await registerUser(sanitized.nombre, sanitized.email, sanitized.password);
        const loginRes = await loginUser(sanitized.email, sanitized.password);
        localStorage.setItem('pnk_token', loginRes.token);
        localStorage.setItem('pnk_user', JSON.stringify(loginRes.usuario));
        setToken(loginRes.token);
        setUsuario(loginRes.usuario);
        setMensajeOk('Cuenta creada e inicio de sesión exitoso.');
      } else {
        const loginRes = await loginUser(sanitized.email, sanitized.password);
        localStorage.setItem('pnk_token', loginRes.token);
        localStorage.setItem('pnk_user', JSON.stringify(loginRes.usuario));
        setToken(loginRes.token);
        setUsuario(loginRes.usuario);
        setMensajeOk(`Bienvenido de vuelta, ${loginRes.usuario.nombre}.`);
      }
      setVista(restauranteActivo ? 'carta' : 'restaurantes');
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
    setErrorGlobal('');
    setMensajeOk('');
    setVista('restaurantes');
  };

  const confirmarPedido = async () => {
    setErrorGlobal('');
    setMensajeOk('');
    if (!token) {
      setVista('auth');
      setAuthError('Inicia sesión para confirmar tu pedido.');
      return;
    }
    if (cart.length === 0) return;

    try {
      const restauranteId = cart[0].item.restaurante_id;
      const payload = cart.map((c) => ({ item_id: c.item.id, cantidad: c.cantidad }));
      const res = await crearPedido(token, restauranteId, payload);
      setCart([]);
      setMensajeOk(`Pedido #${res.pedido.id} enviado a cocina por ${formatCLP(res.pedido.total)}.`);
      setVista('pedidos');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo registrar el pedido';
      if (msg.toLowerCase().includes('token')) {
        localStorage.removeItem('pnk_token');
        localStorage.removeItem('pnk_user');
        setToken('');
        setUsuario(null);
        setAuthError('Tu sesión expiró. Inicia sesión nuevamente para confirmar el pedido.');
        setVista('auth');
      } else {
        setErrorGlobal(msg);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#231B16] flex flex-col">
      <header className="border-b border-[#E5DACB] bg-[#FFFDF9]/95 sticky top-0 z-20 backdrop-blur">
        <div className="max-w-6xl mx-auto px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setVista('restaurantes')}
            className="flex items-center gap-3 text-left group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#8C3B2B] text-[#FFFDF9] flex items-center justify-center shadow-xs">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold tracking-tight text-[#8C3B2B] group-hover:text-[#702D20] transition">
                PNK Gastronomía
              </h1>
              <p className="text-xs tracking-wide text-[#7A6A5D]">
                Cartas Digitales · La Serena
              </p>
            </div>
          </button>

          <nav className="flex items-center gap-2 text-sm">
            <button
              type="button"
              onClick={() => setVista('restaurantes')}
              className={`px-4 py-2 rounded-full font-medium transition cursor-pointer ${
                vista === 'restaurantes' || vista === 'carta'
                  ? 'bg-[#8C3B2B] text-[#FFFDF9]'
                  : 'text-[#5C4E43] hover:bg-[#EFE7DC]'
              }`}
            >
              Restaurantes
            </button>

            {usuario && (
              <button
                type="button"
                onClick={() => setVista('pedidos')}
                className={`px-4 py-2 rounded-full font-medium transition cursor-pointer ${
                  vista === 'pedidos'
                    ? 'bg-[#8C3B2B] text-[#FFFDF9]'
                    : 'text-[#5C4E43] hover:bg-[#EFE7DC]'
                }`}
              >
                Mis Pedidos
              </button>
            )}

            {usuario ? (
              <div className="flex items-center gap-3 pl-3 ml-1 border-l border-[#E5DACB]">
                <span className="text-xs font-medium text-[#5C4E43]">{usuario.nombre}</span>
                <button
                  type="button"
                  onClick={cerrarSesion}
                  className="px-3.5 py-1.5 rounded-full border border-[#D8C9B8] text-xs font-medium text-[#5C4E43] hover:bg-[#F3E6E3] hover:text-[#8C3B2B] transition cursor-pointer"
                >
                  Salir
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFieldErrors({});
                  setAuthError('');
                  setVista('auth');
                }}
                className={`px-4 py-2 rounded-full font-medium border transition cursor-pointer ${
                  vista === 'auth'
                    ? 'bg-[#231B16] text-[#FFFDF9] border-[#231B16]'
                    : 'border-[#D8C9B8] text-[#231B16] hover:bg-[#EFE7DC]'
                }`}
              >
                Iniciar Sesión
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-5 py-10 flex-1">
        <AnimatePresence>
          {errorGlobal && (
            <motion.div
              key="banner-error"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-6 px-4 py-3.5 rounded-xl bg-[#FDF2F0] border border-[#E6B8AF] text-[#8C2D19] text-sm flex items-center gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorGlobal}</span>
            </motion.div>
          )}
          {mensajeOk && (
            <motion.div
              key="banner-ok"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-6 px-4 py-3.5 rounded-xl bg-[#F2F7F2] border border-[#BFD6BF] text-[#2C5530] text-sm flex items-center gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{mensajeOk}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {vista === 'restaurantes' && (
            <motion.section
              key="restaurantes"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              <div className="border-b border-[#E5DACB] pb-6 mb-8">
                <p className="text-xs uppercase tracking-[0.22em] text-[#8C3B2B] font-semibold mb-1">
                  Selección Local
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#231B16]">
                  Elige un Restaurante
                </h2>
                <p className="text-sm text-[#6E5E52] mt-1.5">
                  Explora nuestras cocinas asociadas, revisa sus cartas actualizadas y haz tu pedido directo a mesa.
                </p>
              </div>

              {loadingRest ? (
                <p className="text-[#7A6A5D] text-sm">Cargando restaurantes...</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {restaurantes.map((rest, idx) => (
                    <motion.article
                      key={rest.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.08, duration: 0.3 }}
                      whileHover={{ y: -4 }}
                      onClick={() => abrirRestaurante(rest)}
                      className="bg-[#FFFDF9] border border-[#E5DACB] rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-[#C9B69E] transition cursor-pointer flex flex-col"
                    >
                      <div className="h-48 overflow-hidden bg-[#EFE7DC]">
                        <img
                          src={rest.foto || FALLBACK_IMG}
                          alt={rest.nombre}
                          onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
                          className="w-full h-full object-cover hover:scale-105 transition duration-500"
                        />
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className="font-serif text-xl font-bold text-[#231B16]">
                            {rest.nombre}
                          </h3>
                          <p className="text-xs text-[#6E5E52] mt-2 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#8C3B2B] shrink-0" />
                            <span>
                              {rest.calle} {rest.numero}, {rest.comuna}
                            </span>
                          </p>
                          <p className="text-xs text-[#7A6A5D] mt-1 flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-[#8C3B2B] shrink-0" />
                            <span>{rest.fono}</span>
                          </p>
                        </div>
                        <div className="mt-5 pt-4 border-t border-[#F0E8DD] flex items-center justify-between text-xs font-semibold text-[#8C3B2B]">
                          <span>Ver carta completa</span>
                          <span>→</span>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>
              )}
            </motion.section>
          )}

          {vista === 'carta' && restauranteActivo && (
            <motion.div
              key="carta"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start"
            >
              <section className="lg:col-span-2">
                <button
                  type="button"
                  onClick={() => setVista('restaurantes')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A6A5D] hover:text-[#8C3B2B] mb-4 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Volver a restaurantes
                </button>

                <div className="relative rounded-2xl overflow-hidden mb-6 border border-[#E5DACB] h-48 sm:h-56">
                  <img
                    src={restauranteActivo.foto || FALLBACK_IMG}
                    alt={restauranteActivo.nombre}
                    onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#231B16]/85 via-[#231B16]/35 to-transparent flex flex-col justify-end p-6 text-[#FFFDF9]">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#F2D5C4] font-semibold">
                      Carta Digital
                    </p>
                    <h2 className="font-serif text-3xl font-bold">{restauranteActivo.nombre}</h2>
                    <p className="text-xs text-[#E8DDD1] mt-1">
                      {restauranteActivo.calle} {restauranteActivo.numero}, {restauranteActivo.comuna}
                    </p>
                  </div>
                </div>

                {!loadingItems && categorias.length > 1 && (
                  <div className="flex flex-wrap gap-2 mb-6">
                    {categorias.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoriaActiva(cat)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                          categoriaActiva === cat
                            ? 'bg-[#231B16] text-[#FFFDF9]'
                            : 'bg-[#F0E8DD] text-[#5C4E43] hover:bg-[#E5DACB]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}

                {loadingItems ? (
                  <p className="text-[#7A6A5D] text-sm">Cargando platos...</p>
                ) : (
                  <div className="space-y-4">
                    {itemsFiltrados.map((item, idx) => (
                      <motion.article
                        key={item.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="bg-[#FFFDF9] border border-[#E5DACB] rounded-2xl overflow-hidden flex flex-col sm:flex-row hover:border-[#C9B69E] hover:shadow-xs transition"
                      >
                        <div className="w-full sm:w-44 h-44 shrink-0 bg-[#EFE7DC]">
                          <img
                            src={item.foto || FALLBACK_IMG}
                            alt={item.nombre}
                            onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[11px] uppercase tracking-[0.15em] text-[#8C3B2B] font-semibold">
                                {item.categoria}
                              </span>
                              {item.destacado && (
                                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F6E7D8] text-[#8C4A1B] font-medium">
                                  Recomendado
                                </span>
                              )}
                            </div>
                            <h3 className="font-serif text-xl font-bold text-[#231B16]">
                              {item.nombre}
                            </h3>
                            <p className="text-sm text-[#6E5E52] mt-1 leading-relaxed">
                              {item.descripcion}
                            </p>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-[#F0E8DD]">
                            <span className="font-serif text-xl font-bold text-[#231B16]">
                              {formatCLP(item.precio)}
                            </span>
                            <motion.button
                              whileTap={{ scale: 0.95 }}
                              type="button"
                              onClick={() => agregarAlCarrito(item)}
                              className="px-4 py-2 rounded-full bg-[#8C3B2B] hover:bg-[#732F21] text-[#FFFDF9] font-medium text-xs tracking-wide transition cursor-pointer"
                            >
                              + Agregar
                            </motion.button>
                          </div>
                        </div>
                      </motion.article>
                    ))}
                  </div>
                )}
                <ComentariosRestaurante restauranteId={restauranteActivo.id} token={token} usuario={usuario} refreshSignal={mensajeOk} />
              </section>

              <aside className="bg-[#FFFDF9] border border-[#E5DACB] rounded-2xl p-6 sticky top-24 shadow-xs">
                <div className="flex items-center justify-between pb-4 border-b border-dashed border-[#D8C9B8]">
                  <h2 className="font-serif text-xl font-bold text-[#231B16] flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-[#8C3B2B]" />
                    Tu Comanda
                  </h2>
                  <span className="text-xs font-medium text-[#7A6A5D]">
                    {totalUnidades} {totalUnidades === 1 ? 'plato' : 'platos'}
                  </span>
                </div>

                {cart.length === 0 ? (
                  <p className="text-sm text-[#7A6A5D] py-8 text-center italic">
                    Tu mesa aún no tiene platos seleccionados.
                  </p>
                ) : (
                  <div className="mt-4 space-y-4">
                    <AnimatePresence>
                      {cart.map(({ item, cantidad }) => (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex items-center justify-between gap-3 pb-3 border-b border-[#F0E8DD]"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#231B16]">{item.nombre}</p>
                            <p className="text-xs text-[#7A6A5D]">{formatCLP(item.precio)} c/u</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => cambiarCantidad(item.id, -1)}
                              className="w-7 h-7 rounded-full border border-[#DDD1C1] hover:bg-[#F3ECE2] flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-sm font-medium w-6 text-center">{cantidad}</span>
                            <button
                              type="button"
                              onClick={() => cambiarCantidad(item.id, 1)}
                              className="w-7 h-7 rounded-full border border-[#DDD1C1] hover:bg-[#F3ECE2] flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    <div className="flex items-baseline justify-between pt-1">
                      <span className="text-sm font-medium text-[#5C4E43]">Total a pagar</span>
                      <span className="font-serif text-2xl font-bold text-[#8C3B2B]">
                        {formatCLP(totalCarrito)}
                      </span>
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={confirmarPedido}
                      className="w-full py-3 rounded-xl bg-[#2F5233] hover:bg-[#244027] text-[#FFFDF9] font-semibold text-sm transition cursor-pointer"
                    >
                      Confirmar Pedido
                    </motion.button>
                  </div>
                )}
              </aside>
            </motion.div>
          )}

          {vista === 'auth' && (
            <motion.section
              key="auth"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="max-w-md mx-auto bg-[#FFFDF9] border border-[#E5DACB] rounded-2xl p-8 shadow-sm"
            >
              <div className="text-center mb-6">
                <p className="text-xs uppercase tracking-[0.2em] text-[#8C3B2B] font-semibold mb-1">
                  Acceso Seguro
                </p>
                <h2 className="font-serif text-2xl font-bold text-[#231B16]">
                  {modoAuth === 'login' ? 'Bienvenido de vuelta' : 'Crea tu cuenta'}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F3ECE2] rounded-xl mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setModoAuth('login');
                    setFieldErrors({});
                    setAuthError('');
                  }}
                  className={`py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                    modoAuth === 'login'
                      ? 'bg-[#FFFDF9] text-[#231B16] shadow-xs'
                      : 'text-[#6E5E52] hover:text-[#231B16]'
                  }`}
                >
                  Iniciar Sesión
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModoAuth('register');
                    setFieldErrors({});
                    setAuthError('');
                  }}
                  className={`py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                    modoAuth === 'register'
                      ? 'bg-[#FFFDF9] text-[#231B16] shadow-xs'
                      : 'text-[#6E5E52] hover:text-[#231B16]'
                  }`}
                >
                  Crear Cuenta
                </button>
              </div>

              {authError && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#FDF2F0] border border-[#E6B8AF] text-[#8C2D19] text-xs flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </motion.p>
              )}

              <form onSubmit={handleAuth} noValidate className="space-y-4">
                {modoAuth === 'register' && (
                  <div>
                    <label className="block text-xs font-medium text-[#5C4E43] mb-1.5">
                      Nombre completo
                    </label>
                    <input
                      type="text"
                      value={nombre}
                      onChange={(e) => {
                        setNombre(e.target.value);
                        if (fieldErrors.nombre) setFieldErrors({ ...fieldErrors, nombre: undefined });
                      }}
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border text-sm text-[#231B16] placeholder:text-[#A39384] focus:outline-none focus:bg-white transition ${
                        fieldErrors.nombre ? 'border-[#C84B31]' : 'border-[#DDD1C1] focus:border-[#8C3B2B]'
                      }`}
                      placeholder="Javier Sánchez"
                    />
                    {fieldErrors.nombre && (
                      <motion.p
                        initial={{ opacity: 0, y: -3 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-1.5 text-xs text-[#A6321F] flex items-center gap-1"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {fieldErrors.nombre}
                      </motion.p>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#5C4E43] mb-1.5">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: undefined });
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border text-sm text-[#231B16] placeholder:text-[#A39384] focus:outline-none focus:bg-white transition ${
                      fieldErrors.email ? 'border-[#C84B31]' : 'border-[#DDD1C1] focus:border-[#8C3B2B]'
                    }`}
                    placeholder="usuario@inacapmail.cl"
                  />
                  {fieldErrors.email && (
                    <motion.p
                      initial={{ opacity: 0, y: -3 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-1.5 text-xs text-[#A6321F] flex items-center gap-1"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {fieldErrors.email}
                    </motion.p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5C4E43] mb-1.5">
                    Contraseña {modoAuth === 'register' && '(mín. 8 caracteres)'}
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: undefined });
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border text-sm text-[#231B16] placeholder:text-[#A39384] focus:outline-none focus:bg-white transition ${
                      fieldErrors.password ? 'border-[#C84B31]' : 'border-[#DDD1C1] focus:border-[#8C3B2B]'
                    }`}
                    placeholder="••••••••"
                  />
                  {fieldErrors.password && (
                    <motion.p
                      initial={{ opacity: 0, y: -3 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-1.5 text-xs text-[#A6321F] flex items-center gap-1"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {fieldErrors.password}
                    </motion.p>
                  )}
                </div>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  className="w-full py-2.5 mt-2 rounded-xl bg-[#8C3B2B] hover:bg-[#732F21] text-[#FFFDF9] font-semibold text-sm transition cursor-pointer"
                >
                  {modoAuth === 'login' ? 'Entrar a la carta' : 'Registrarme'}
                </motion.button>
              </form>
            </motion.section>
          )}

          {vista === 'pedidos' && (
            <motion.section
              key="pedidos"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="max-w-3xl mx-auto space-y-5"
            >
              <div className="border-b border-[#E5DACB] pb-4">
                <p className="text-xs uppercase tracking-[0.2em] text-[#8C3B2B] font-semibold mb-1">
                  Historial
                </p>
                <h2 className="font-serif text-3xl font-bold text-[#231B16]">Mis Pedidos</h2>
              </div>

              {loadingPedidos ? (
                <p className="text-[#7A6A5D] text-sm">Consultando tus pedidos...</p>
              ) : pedidos.length === 0 ? (
                <p className="text-[#7A6A5D] text-sm italic">Aún no tienes pedidos registrados.</p>
              ) : (
                <div className="space-y-4">
                  {pedidos.map((p) => (
                    <div
                      key={p.id}
                      className="bg-[#FFFDF9] border border-[#E5DACB] rounded-2xl p-6 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-dashed border-[#E5DACB]">
                        <div>
                          <span className="font-serif text-lg font-bold text-[#8C3B2B]">
                            Pedido #{p.id}
                          </span>
                          {p.restaurante_nombre && (
                            <p className="text-xs font-medium text-[#5C4E43] mt-0.5">
                              {p.restaurante_nombre}
                            </p>
                          )}
                        </div>
                        <span className="text-xs px-3 py-1 rounded-full bg-[#F3ECE2] text-[#5C4E43] font-medium uppercase tracking-wider">
                          {p.estado}
                        </span>
                        <span className="text-xs text-[#7A6A5D]">
                          {new Date(p.creado_en).toLocaleString('es-CL')}
                        </span>
                                            <CalificarPedido
                        pedidoId={p.id}
                        restauranteId={p.restaurante_id}
                        restauranteNombre={p.restaurante_nombre || 'el restaurante'}
                        token={token}
                      />
                    </div>
                      <ul className="text-sm text-[#4A3F37] space-y-1.5 mb-4">
                        {p.detalles.map((d) => (
                          <li key={d.item_id} className="flex justify-between">
                            <span>
                              {d.cantidad}× {d.nombre}
                            </span>
                            <span className="font-medium">
                              {formatCLP(d.precio_unitario * d.cantidad)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex justify-between items-baseline pt-3 border-t border-[#F0E8DD]">
                        <span className="text-xs uppercase tracking-wider text-[#7A6A5D]">
                          Total registrado
                        </span>
                        <span className="font-serif text-xl font-bold text-[#231B16]">
                          {formatCLP(p.total)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-[#E5DACB] bg-[#FFFDF9] py-5 text-center text-xs text-[#7A6A5D]">
        PNK Gastronomía · Plataforma de Cartas Digitales · La Serena, Chile
      </footer>
    </div>
  );
}
