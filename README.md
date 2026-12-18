# Routine & Therapy RPG (`apps-prueba/`)

Aplicación completa en Docker (compatible con **Orbi**):
- **PostgreSQL 16** (`routine_rpg_db`, puerto `5433`)
- **MS Backend NestJS + TypeScript + TypeORM + Swagger** (`http://127.0.0.1:8090/swagger`)
- **MFE Frontend Vanilla JS + Webpack 5 Module Federation + PWA** (`http://127.0.0.1:3005`, remote: `/remoteEntry.js`)

## Inicio rápido
```bash
cd "/Users/lenin79it/Developer/dev-lab/apps-prueba"
make init
make up
```

## Acceso privado (solo 2 cuentas en `.env`, sin registro público)
- **Paciente:** `dev-lab` / `DevLab2026!`
- **Psicóloga:** `psicologa` / `Psico2026!`

## Usar en iPhone fuera de casa
1. Expón los puertos vía **Tailscale** (gratis) o despliega los contenedores en un VPS/cloud.
2. En Safari del iPhone abre la URL del MFE → **Compartir → Agregar a pantalla de inicio**.
