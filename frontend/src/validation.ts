export interface AuthFieldErrors {
  nombre?: string;
  email?: string;
  password?: string;
}

export function sanitizeText(value: string): string {
  return value
    .replace(/<[^>]*>?/gm, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizeEmail(value: string): string {
  return sanitizeText(value).toLowerCase();
}

export function validateAuthForm(
  modo: 'login' | 'register',
  raw: { nombre: string; email: string; password: string }
) {
  const nombre = sanitizeText(raw.nombre);
  const email = sanitizeEmail(raw.email);
  const password = raw.password;
  const errors: AuthFieldErrors = {};

  if (modo === 'register') {
    if (!nombre) {
      errors.nombre = 'Ingresa tu nombre para crear la cuenta.';
    } else if (nombre.length < 2) {
      errors.nombre = 'El nombre debe tener al menos 2 caracteres.';
    } else if (nombre.length > 100) {
      errors.nombre = 'El nombre no puede superar los 100 caracteres.';
    }
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email) {
    errors.email = 'Ingresa tu correo electrónico.';
  } else if (!emailRegex.test(email)) {
    errors.email = 'El formato del correo no es válido (ej: nombre@correo.cl).';
  }

  if (!password) {
    errors.password = 'Ingresa tu contraseña.';
  } else if (modo === 'register' && password.length < 8) {
    errors.password = 'Debe tener al menos 8 caracteres.';
  } else if (password.length > 72) {
    errors.password = 'La contraseña es demasiado larga.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: { nombre, email, password },
  };
}

export function validateComentarioForm(calificacion: number, rawComentario: string) {
  const comentario = sanitizeText(rawComentario);
  if (!Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5) {
    return { valid: false, error: 'Selecciona una calificación entre 1 y 5 estrellas.', sanitized: comentario };
  }
  if (comentario.length < 5) {
    return { valid: false, error: 'El comentario debe tener al menos 5 caracteres.', sanitized: comentario };
  }
  if (comentario.length > 300) {
    return { valid: false, error: 'El comentario no puede superar los 300 caracteres.', sanitized: comentario };
  }
  return { valid: true, error: undefined, sanitized: comentario };
}
