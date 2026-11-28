import { useEffect, useState, type FormEvent } from 'react';
import { Lock, MessageSquare, Send, Star } from 'lucide-react';
import { crearComentario, getComentarios, getPuedeComentar } from './api';
import { validateComentarioForm } from './validation';
import type { Comentario, Usuario } from './types';

interface Props {
  restauranteId: number;
  token: string;
  usuario: Usuario | null;
  refreshSignal?: string;
}

export default function ComentariosRestaurante({
  restauranteId,
  token,
  usuario,
  refreshSignal,
}: Props) {
  const [comentarios, setComentarios] = useState<Comentario[]>([]);
  const [promedio, setPromedio] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [puedeComentar, setPuedeComentar] = useState(false);
  const [checkingPermiso, setCheckingPermiso] = useState(false);

  const [calificacion, setCalificacion] = useState(5);
  const [texto, setTexto] = useState('');
  const [errorForm, setErrorForm] = useState('');
  const [okForm, setOkForm] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let activo = true;
    setLoading(true);
    setErrorForm('');
    setOkForm('');

    getComentarios(restauranteId)
      .then((data) => {
        if (!activo) return;
        setComentarios(data.comentarios);
        setPromedio(data.promedio);
        setTotal(data.total);
      })
      .catch(() => {
        if (!activo) return;
        setComentarios([]);
        setPromedio(0);
        setTotal(0);
      })
      .finally(() => {
        if (activo) setLoading(false);
      });

    return () => {
      activo = false;
    };
  }, [restauranteId]);

  useEffect(() => {
    if (!token || !usuario) {
      setPuedeComentar(false);
      return;
    }

    let activo = true;
    setCheckingPermiso(true);

    getPuedeComentar(token, restauranteId)
      .then((data) => {
        if (activo) setPuedeComentar(data.puedeComentar);
      })
      .catch(() => {
        if (activo) setPuedeComentar(false);
      })
      .finally(() => {
        if (activo) setCheckingPermiso(false);
      });

    return () => {
      activo = false;
    };
  }, [restauranteId, token, usuario, refreshSignal]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorForm('');
    setOkForm('');

    const check = validateComentarioForm(calificacion, texto);
    if (!check.valid) {
      setErrorForm(check.error || 'Revisa tu comentario.');
      return;
    }

    setEnviando(true);
    try {
      const { comentario } = await crearComentario(
        token,
        restauranteId,
        calificacion,
        check.sanitized
      );
      const nuevaLista = [comentario, ...comentarios];
      const nuevoTotal = nuevaLista.length;
      const nuevoPromedio = Number(
        (nuevaLista.reduce((acc, c) => acc + c.calificacion, 0) / nuevoTotal).toFixed(1)
      );
      setComentarios(nuevaLista);
      setTotal(nuevoTotal);
      setPromedio(nuevoPromedio);
      setTexto('');
      setCalificacion(5);
      setOkForm('¡Gracias! Tu reseña verificada fue publicada.');
    } catch (err: unknown) {
      setErrorForm(err instanceof Error ? err.message : 'No se pudo publicar el comentario.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="mt-10 bg-[#FFFDF9] border border-[#E5DACB] rounded-2xl p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F0E8DD]">
        <div>
          <h3 className="font-serif text-2xl font-bold text-[#231B16] flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[#8C3B2B]" />
            Reseñas de clientes
          </h3>
          <p className="text-xs text-[#7A6A5D] mt-0.5">
            Solo clientes con pedido verificado en este local pueden comentar.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[#FAF5EE] border border-[#E5DACB] px-3.5 py-2 rounded-full">
          <Star className="w-4 h-4 fill-[#D9822B] text-[#D9822B]" />
          <span className="font-serif font-bold text-[#231B16]">
            {total > 0 ? promedio.toFixed(1) : '—'}
          </span>
          <span className="text-xs text-[#7A6A5D]">
            ({total} {total === 1 ? 'reseña' : 'reseñas'})
          </span>
        </div>
      </div>

      {/* Formulario o aviso de compra verificada */}
      <div className="mt-5">
        {!usuario || !token ? (
          <div className="flex items-center gap-2.5 text-sm text-[#7A6A5D] bg-[#FAF5EE] border border-[#E5DACB] rounded-xl px-4 py-3">
            <Lock className="w-4 h-4 text-[#8C3B2B] shrink-0" />
            Inicia sesión y realiza un pedido en este local para dejar tu calificación.
          </div>
        ) : checkingPermiso ? (
          <p className="text-xs text-[#7A6A5D]">Verificando historial de pedidos...</p>
        ) : !puedeComentar ? (
          <div className="flex items-center gap-2.5 text-sm text-[#7A6A5D] bg-[#FAF5EE] border border-[#E5DACB] rounded-xl px-4 py-3">
            <Lock className="w-4 h-4 text-[#8C3B2B] shrink-0" />
            Hola <strong className="text-[#231B16]">{usuario.nombre}</strong>: debes hacer al
            menos un pedido en este restaurante para poder comentar.
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-3 bg-[#FAF5EE] border border-[#E5DACB] rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#7A6A5D]">
                Publicando como <strong className="text-[#231B16]">{usuario.nombre}</strong>
              </span>
              <div className="flex items-center gap-1" role="radiogroup" aria-label="Calificación">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCalificacion(n)}
                    className="p-1 cursor-pointer transition hover:scale-110"
                    aria-label={`${n} estrellas`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        n <= calificacion
                          ? 'fill-[#D9822B] text-[#D9822B]'
                          : 'text-[#C8B9A6]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              maxLength={300}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Cuéntanos qué tal estuvo tu pedido..."
              className="w-full rounded-xl border border-[#D8C9B8] bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-[#231B16] focus:outline-none focus:border-[#8C3B2B]"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#7A6A5D]">{texto.trim().length}/300 caracteres</span>
              <button
                type="submit"
                disabled={enviando}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#8C3B2B] hover:bg-[#732F21] disabled:opacity-60 text-[#FFFDF9] text-xs font-medium tracking-wide transition cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {enviando ? 'Publicando...' : 'Publicar reseña'}
              </button>
            </div>

            {errorForm && <p className="text-xs font-medium text-red-700">{errorForm}</p>}
            {okForm && <p className="text-xs font-medium text-emerald-700">{okForm}</p>}
          </form>
        )}
      </div>

      {/* Lista de comentarios */}
      <div className="mt-6 space-y-3">
        {loading ? (
          <p className="text-sm text-[#7A6A5D]">Cargando reseñas...</p>
        ) : comentarios.length === 0 ? (
          <p className="text-sm text-[#7A6A5D] italic">
            Aún no hay reseñas para este local. ¡Haz un pedido y sé el primero en opinar!
          </p>
        ) : (
          comentarios.map((c) => (
            <article
              key={c.id}
              className="rounded-xl border border-[#F0E8DD] bg-[#FFFDF9] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-[#231B16]">
                    {c.usuario_nombre}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Compra verificada
                  </span>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-3.5 h-3.5 ${
                        n <= c.calificacion
                          ? 'fill-[#D9822B] text-[#D9822B]'
                          : 'text-[#E0D4C5]'
                      }`}
                    />
                  ))}
                </div>
              </div>
              {c.items_pedidos && c.items_pedidos.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-[#7A6A5D]">Pidió:</span>
                  {c.items_pedidos.map((plato, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-[#FAF5EE] text-[#5C4E43] border border-[#E5DACB]"
                    >
                      {plato}
                    </span>
                  ))}
                </div>
              )}
              <p className="mt-2 text-sm text-[#3E3129] leading-relaxed">{c.comentario}</p>
              <p className="mt-1.5 text-[11px] text-[#9A8A7D]">
                {new Date(c.creado_en).toLocaleDateString('es-CL', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
