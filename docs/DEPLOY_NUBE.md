# Deploy en Nube

## Estado actual

Si. El sistema ya tiene panel basico de superadmin:

- login de `SUPERADMIN`
- dashboard SaaS
- alta, listado y activacion de empresas
- alta del admin inicial por empresa

Pantallas clave:

- `client/src/pages/Empresas.jsx`
- `client/src/pages/Dashboard.jsx`
- `server/src/controllers/empresaController.js`

## Arquitectura recomendada

La forma correcta de venderlo es como SaaS en nube:

- 1 VPS en la nube
- PostgreSQL en el mismo servidor al inicio
- API Node/Express en contenedor
- Frontend React en contenedor
- Caddy como proxy publico con HTTPS automatico
- acceso por dominio web

## Archivos agregados para produccion

- `docker-compose.prod.yml`
- `server/Dockerfile`
- `client/Dockerfile`
- `client/nginx.conf`
- `deploy/Caddyfile`
- `deploy/bootstrap_ubuntu.sh`
- `deploy/update_app.sh`
- `deploy/backup_db.sh`
- `server/.env.production.example`
- `docs/DEPLOY_NUBE.md`

## Opcion recomendada de servidor

Para arrancar y venderlo como servicio, conviene un VPS Linux en la nube.

Recomendacion practica:

- Ubuntu 24.04 LTS
- 2 vCPU
- 4 GB RAM
- 80 GB SSD

Eso te alcanza para arrancar con varios clientes chicos o medianos.

Si al principio queres bajar costo, tambien puede funcionar:

- 2 vCPU
- 2 GB RAM

pero 4 GB te deja mas margen para PostgreSQL, backups y picos de uso.

## Preparacion del VPS

Entrar por SSH como root o usuario con sudo y ejecutar:

```bash
apt update && apt upgrade -y
apt install -y ca-certificates curl gnupg git ufw

install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo \"$VERSION_CODENAME\") stable" | \
  tee /etc/apt/sources.list.d/docker.list > /dev/null

apt update
apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable docker
systemctl start docker

ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
```

O directamente:

```bash
bash deploy/bootstrap_ubuntu.sh
```

## Subida del proyecto

```bash
git clone TU_REPO hospital-adicciones
cd hospital-adicciones
cp server/.env.production.example server/.env.production
nano server/.env.production
```

## Variables que tenes que completar

En `server/.env.production` cambia al menos esto:

- `POSTGRES_PASSWORD`
- `JWT_SECRET`
- `DOMAIN`
- `ACME_EMAIL`
- `EMAIL_HOST`
- `EMAIL_PORT`
- `EMAIL_USER`
- `EMAIL_PASS`
- `EMAIL_FROM`

El dominio en DNS tiene que apuntar a la IP publica del VPS.

## Levantar el stack

```bash
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d
```

## Cargar base y datos iniciales

La API ya hace `prisma db push` al iniciar. Para seed inicial:

```bash
docker compose -f docker-compose.prod.yml exec api npm run prisma:seed
```

## Ver logs

```bash
docker compose -f docker-compose.prod.yml logs -f
```

## Actualizar el sistema

```bash
git pull
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d
```

O usando el script:

```bash
bash deploy/update_app.sh
```

## Backup de base de datos

Backup manual:

```bash
docker compose -f docker-compose.prod.yml exec db \
  pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" > backup_$(date +%F).sql
```

Conviene programar un cron diario y copiarlo a un storage externo.

Tambien tenes un script:

```bash
source server/.env.production
bash deploy/backup_db.sh
```

## Primer acceso

Credenciales demo:

- Superadmin: `saas@plataforma.com / superadmin123`
- Empresa demo: `hospital`
- Admin demo: `admin@hospital.com / admin123`

## Modelo operativo recomendado

1. Vos administras el VPS.
2. Cada empresa entra por web.
3. Cada empresa vive aislada por `tenant`.
4. Las nuevas empresas se crean desde el panel de superadmin.
5. No se instala nada en la PC del cliente.

## Siguiente mejora recomendada

Cuando empieces a tener varios clientes, lo siguiente seria:

1. mover PostgreSQL a un servicio administrado
2. automatizar backups externos
3. agregar monitoreo y alertas
4. agregar almacenamiento de archivos si despues subis documentos
