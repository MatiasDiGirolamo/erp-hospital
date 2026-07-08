# Plataforma Clinica SaaS DEMO 

Sistema multiempresa para gestion clinica orientado a instituciones de adicciones, internacion, hospital de dia, ambulatorio y reinsercion social.

## Estado del producto

- arquitectura SaaS multiempresa
- roles `SUPERADMIN`, `ADMIN`, `DOCTOR`
- gestion de pacientes, historias clinicas, planes, pagos, facturas, gastos y obras sociales
- branding por empresa
- despliegue productivo con Docker + Caddy
- frontend responsive base

## Estructura profesional del repo

```text
hospital-adicciones/
|- client/                  # Frontend React + Vite
|- server/                  # API Node.js + Express + Prisma
|- docs/                    # Documentacion funcional y tecnica
|  |- legacy/               # Documentacion anterior conservada como referencia
|  |- DEPLOY_NUBE.md
|  |- API_DOCUMENTATION.md
|  `- PROJECT_STRUCTURE.md
|- deploy/                  # Infraestructura y scripts de servidor
|- docker-compose.prod.yml
|- package.json             # Scripts raiz del monorepo
|- .gitignore
`- .editorconfig
```

## Scripts raiz

Desde la carpeta raiz del proyecto:

```bash
npm run install:all
npm run dev:server
npm run dev:client
npm run prisma:generate
npm run db:push
npm run prisma:seed
npm run build:client
```

## Instalacion local

### 1. Backend

```bash
cd server
copy .env.example .env
```

Configura `DATABASE_URL`, `JWT_SECRET` y variables SMTP si vas a usar notificaciones.

Luego:

```bash
npm install
npm run prisma:generate
npx prisma db push
npm run prisma:seed
npm run dev
```

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

## Credenciales demo

- Empresa: `hospital`
- Admin: `admin@hospital.com / admin123`
- Doctor: `doctor1@hospital.com / doctor123`
- Superadmin: `saas@plataforma.com / superadmin123`

## Documentacion relevante

- `docs/PROJECT_STRUCTURE.md`
- `docs/DEPLOY_NUBE.md`
- `docs/API_DOCUMENTATION.md`

## Convencion actual

- `client/` contiene UI, routing, store y cliente HTTP
- `server/` contiene API, reglas de negocio y acceso a datos
- `docs/` concentra la documentacion vigente
- `docs/legacy/` guarda material viejo sin ensuciar la raiz
- `deploy/` concentra scripts y configuracion de infraestructura
