# Runbook de Produccion

## Servicios

- `db`: PostgreSQL
- `api`: backend Node.js
- `web`: frontend servido por Nginx
- `proxy`: Caddy con HTTPS

## Comandos utiles

### Ver estado

```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f
```

### Reiniciar servicios

```bash
docker compose -f docker-compose.prod.yml restart api
docker compose -f docker-compose.prod.yml restart web
docker compose -f docker-compose.prod.yml restart proxy
```

### Rebuild y redeploy

```bash
git pull
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d
```

### Seed manual

```bash
docker compose -f docker-compose.prod.yml exec api npm run prisma:seed
```

### Consola de base

```bash
docker compose -f docker-compose.prod.yml exec db psql -U "$POSTGRES_USER" "$POSTGRES_DB"
```

## Incidentes comunes

### API no responde

- revisar `docker compose logs api`
- validar `DATABASE_URL`
- validar health de `db`

### Login falla para todas las empresas

- revisar `JWT_SECRET`
- revisar conectividad a DB
- revisar que la empresa siga activa

### No carga el branding o frontend roto

- revisar logs de `web` y `proxy`
- verificar que `client build` haya sido exitoso
- invalidar cache del navegador

### Certificado HTTPS no emite

- revisar DNS
- revisar `DOMAIN` y `ACME_EMAIL`
- revisar logs de `proxy`
