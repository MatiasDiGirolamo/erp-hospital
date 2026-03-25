# Release Checklist

## Antes de liberar

- `npm run lint`
- `npm run test`
- `npm run build:client`
- `npm run prisma:generate`
- revisar variables de entorno requeridas
- revisar `docker-compose.prod.yml`
- confirmar backup reciente de base

## Validacion funcional minima

- login admin empresa
- login doctor
- login superadmin
- alta de paciente
- ver detalle del paciente
- alta de plan
- registro de pago
- alta de factura
- alta/edicion de obra social
- alta/edicion de usuario
- branding de empresa visible en login y layout

## Antes de desplegar a produccion

- dominio apuntando al VPS
- `.env.production` completo
- SMTP validado
- backups programados
- acceso SSH seguro
- firewall habilitado

## Despues del deploy

- `GET /api/health`
- login desde dominio real
- verificar SSL
- verificar logs de `api`, `web` y `proxy`
- validar cron jobs
