# PNKSecurity — Unidad 3 (Desarrollo Seguro)

Migración y fortalecimiento de la plataforma gastronómica **PNKSecurity** desde PHP/MySQL hacia una arquitectura moderna con **React + TypeScript**, **Node.js/Express + TypeScript** y **PostgreSQL**.

## Estructura del Repositorio
- `database/`: Scripts SQL versionados (`01_schema.sql`, `02_seed.sql`, `03_roles.sql`).
- `backend/`: API REST en Express + TypeScript (Zod, bcryptjs, JWT, Helmet, CORS).
- `frontend/`: Interfaz SPA en React + TypeScript + Vite + Tailwind CSS.

## Controles de Seguridad Implementados
- **Base de datos:** Usuario de aplicación con privilegios mínimos (`pnk_app`), sin permisos DDL (`DROP`/`ALTER`), restricciones `CHECK`, `UNIQUE` y llaves foráneas.
- **API:** Consultas parametrizadas (`pg`), validación de entradas con `zod`, contraseñas con `bcryptjs`, autenticación `JWT`, cabeceras `helmet` y cálculo de precios exclusivamente en el servidor.
- **Gestión de secretos:** Variables sensibles aisladas en `.env` (excluidas en `.gitignore`) y plantillas `.env.example` versionadas.

## Ejecución Local
1. **Base de datos:** Crear la BD `pnk_security` en PostgreSQL y ejecutar los scripts de `database/` en orden numérico.
2. **Backend:** Copiar `backend/.env.example` a `backend/.env`, completar credenciales y ejecutar `npm install && npm run dev` dentro de `backend/`.
3. **Frontend:** Copiar `frontend/.env.example` a `frontend/.env` y ejecutar `npm install && npm run dev` dentro de `frontend/`.
