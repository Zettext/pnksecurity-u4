import { useState, type FormEvent } from 'react';
import { CheckCircle2, Send, Star } from 'lucide-react';
import { crearComentario } from './api';
import { validateComentarioForm } from './validation';

interface Props {
  pedidoId: number;
  restauranteId: number;
  restauranteNombre: string;
  token: string;
}

export default function CalificarPedido({
  pedidoId,
  restauranteId,
  restauranteNombre,
  token,
}: Props) {
  const [abierto, setAbierto] = useState(false);
  const [calificacion, setCalificacion] = useState(5);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [publicado, setPublicado] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const check = validateComentarioForm(calificacion, texto);
    if (!check.valid) {
      setError(check.error || 'Revisa tu comentario.');
      return;
    }

    setEnviando(true);
    try {
      await crearComentario(token, restauranteId, calificacion, check.sanitized, pedidoId);
      setPublicado(true);
      setAbierto(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar la calificación.');
    } finally {
      setEnviando(false);
    }
  };

  if (publicado) {
    return (
      <div className="mt-4 pt-3 border-t border-[#F0E8DD] flex items-center gap-2 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        ¡Gracias! Calificaste a {restauranteNombre} con {calificacion} ★
      </div>
    );
  }

  return (
    <div className="mt-4 pt-3 border-t border-[#F0E8DD]">
      {!abierto ? (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#8C3B2B] text-[#8C3B2B] hover:bg-[#8C3B2B] hover:text-[#FFFDF9] text-xs font-medium transition cursor-pointer"
        >
          <Star className="w-3.5 h-3.5" />
          Califica tu pedido
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-3 bg-[#FAF5EE] border border-[#E5DACB] rounded-xl p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#5C4E43]">
              ¿Qué tal estuvo <strong className="text-[#231B16]">{restauranteNombre}</strong>?
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCalificacion(n)}
                  className="p-0.5 cursor-pointer transition hover:scale-110"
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
            rows={2}
            maxLength={300}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Escribe tu opinión sobre el pedido..."
            className="w-full rounded-xl border border-[#D8C9B8] bg-[#FFFDF9] px-3 py-2 text-sm text-[#231B16] focus:outline-none focus:border-[#8C3B2B]"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[#7A6A5D]">{texto.trim().length}/300</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setAbierto(false);
                  setError('');
                }}
                className="px-3 py-1.5 rounded-full text-xs text-[#7A6A5D] hover:text-[#231B16] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={enviando}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#8C3B2B] hover:bg-[#732F21] disabled:opacity-60 text-[#FFFDF9] text-xs font-medium transition cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {enviando ? 'Enviando...' : 'Publicar'}
              </button>
            </div>
          </div>

          {error && <p className="text-xs font-medium text-red-700">{error}</p>}
        </form>
      )}
    </div>
  );
}
