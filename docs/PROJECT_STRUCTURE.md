# Estructura del Proyecto

## Objetivo

Este repositorio esta organizado como un monorepo simple con dos aplicaciones:

- `client/`: frontend React + Vite
- `server/`: API Node.js + Express + Prisma

La idea es mantener una estructura clara, predecible y facil de escalar para nuevas features SaaS.

## Raiz

```text
hospital-adicciones/
|- client/                    # Aplicacion web
|- server/                    # API y acceso a datos
|- docs/                      # Documentacion funcional y tecnica
|- deploy/                    # Scripts e infraestructura de despliegue
|- docker-compose.prod.yml    # Orquestacion para produccion
|- package.json               # Scripts raiz del monorepo
|- .gitignore                 # Reglas globales del repo
|- .editorconfig              # Convenciones de formato
```

## Frontend

```text
client/
|- src/
|  |- components/            # Componentes UI reutilizables
|  |- pages/                 # Pantallas enrutable
|  |- services/              # Cliente HTTP y servicios por dominio
|  |- store/                 # Estado global (Zustand)
|  |- utils/                 # Helpers y theming
|  |- App.jsx                # Ruteo principal
|  |- main.jsx               # Bootstrap de React
|  `- index.css              # Tokens base y estilos globales
|- package.json
|- tailwind.config.js
|- vite.config.js
`- index.html
```

## Backend

```text
server/
|- prisma/
|  |- schema.prisma          # Modelo de datos
|  `- seed.js                # Datos demo / bootstrap
|- src/
|  |- config/                # Prisma, variables y configuracion
|  |- controllers/           # Casos de uso HTTP
|  |- middleware/            # Auth, permisos, concerns transversales
|  |- routes/                # Definicion de endpoints
|  |- services/              # Email, cron, excel, integraciones
|  |- utils/                 # Helpers de tenant y utilidades compartidas
|  `- index.js               # Entrypoint de Express
`- package.json
```

## Documentacion

- `docs/DEPLOY_NUBE.md`: guia de despliegue productivo
- `docs/API_DOCUMENTATION.md`: referencia de endpoints
- `docs/PROJECT_STRUCTURE.md`: mapa del repositorio
- `docs/legacy/`: documentacion anterior que se conserva como referencia

## Convenciones recomendadas

- Mantener una carpeta por responsabilidad.
- Evitar mezclar UI, llamadas HTTP y reglas de negocio en un mismo archivo.
- Todo archivo nuevo debe caer en una categoria clara:
  - `components`
  - `pages`
  - `services`
  - `store`
  - `utils`
  - `controllers`
  - `routes`
  - `middleware`
- Toda decision tecnica importante deberia quedar documentada en `docs/`.
