import { describe, it, expect } from 'vitest';
import {
  sanitizeText,
  sanitizeEmail,
  validateAuthForm,
  validateComentarioForm,
} from './validation';

describe('Sanitización y Validación Frontend', () => {
  it('elimina etiquetas HTML/script y espacios extra en texto', () => {
    expect(sanitizeText('  <script>alert(1)</script>  Javier  ')).toBe('alert(1) Javier');
    expect(sanitizeText('<b>PNK</b>')).toBe('PNK');
  });

  it('normaliza correos a minúsculas y sin espacios', () => {
    expect(sanitizeEmail('  Javier@INACAP.cl  ')).toBe('javier@inacap.cl');
  });

  it('rechaza formulario de registro con datos vacíos o inválidos', () => {
    const res = validateAuthForm('register', {
      nombre: 'J',
      email: 'correo-malo',
      password: '123',
    });
    expect(res.valid).toBe(false);
    expect(res.errors.nombre).toBeDefined();
    expect(res.errors.email).toBeDefined();
    expect(res.errors.password).toBeDefined();
  });

  it('acepta y sanitiza correctamente un registro válido', () => {
    const res = validateAuthForm('register', {
      nombre: '  Javier Sánchez  ',
      email: '  JAVIER@inacap.cl ',
      password: 'ClaveSegura2026',
    });
    expect(res.valid).toBe(true);
    expect(res.sanitized.nombre).toBe('Javier Sánchez');
    expect(res.sanitized.email).toBe('javier@inacap.cl');
  });

  it('rechaza comentario con estrellas fuera de rango o texto muy corto', () => {
    expect(validateComentarioForm(0, 'Muy rico todo').valid).toBe(false);
    expect(validateComentarioForm(5, 'ok').valid).toBe(false);
  });

  it('sanitiza etiquetas HTML y acepta un comentario válido', () => {
    const res = validateComentarioForm(5, '  <b>Muy buena</b> la chorrillana  ');
    expect(res.valid).toBe(true);
    expect(res.sanitized).toBe('Muy buena la chorrillana');
  });
});
