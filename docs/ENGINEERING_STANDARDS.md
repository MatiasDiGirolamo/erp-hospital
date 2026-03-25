# Engineering Standards

## Objetivo

Mantener el proyecto escalable, legible y operable a medida que crece como producto SaaS.

## Reglas base

- Toda feature nueva debe incluir:
  - endpoint o servicio claramente aislado
  - validaciones
  - manejo de errores consistente
  - al menos una prueba minima cuando aplique
- El frontend debe mantener separacion entre:
  - UI (`components`)
  - pantallas (`pages`)
  - integracion HTTP (`services`)
  - estado (`store`)
  - utilidades (`utils`)
- El backend debe mantener separacion entre:
  - entrada HTTP (`routes`)
  - casos de uso (`controllers`)
  - concerns transversales (`middleware`)
  - infraestructura (`config`, `services`)

## Calidad minima

- `lint` sin errores
- `build` del frontend exitoso
- `prisma generate` exitoso
- tests minimos verdes en backend y frontend

## Operacion

- usar logs estructurados
- evitar secretos hardcodeados
- centralizar documentacion tecnica en `docs/`
- no dejar archivos sueltos en la raiz salvo entrada del monorepo e infraestructura
