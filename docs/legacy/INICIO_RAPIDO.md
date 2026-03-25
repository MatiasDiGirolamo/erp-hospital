# ⚡ INICIO RÁPIDO - 5 Pasos

## 📝 ANTES DE EMPEZAR

Necesitas instalar:
1. **Node.js** (v18 o superior) - https://nodejs.org/
2. **PostgreSQL** (v15 o superior) - https://www.postgresql.org/download/

---

## PASO 1: Instalar PostgreSQL

1. Descarga e instala PostgreSQL
2. **Anota la contraseña** que pongas para el usuario `postgres`
3. Abre pgAdmin 4
4. Crea una base de datos llamada: `hospital_adicciones`

---

## PASO 2: Configurar Backend

```bash
cd hospital-adicciones/server
npm install
copy .env.example .env
```

Edita `server\.env` y cambia:
- `DATABASE_URL`: Pon tu contraseña de PostgreSQL
- `EMAIL_USER` y `EMAIL_PASS`: Configura tu email (opcional para empezar)

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

✅ Backend corriendo en http://localhost:5000

---

## PASO 3: Configurar Frontend

**Abre NUEVA terminal:**

```bash
cd hospital-adicciones/client
npm install
npm run dev
```

✅ Frontend corriendo en http://localhost:5173

---

## PASO 4: Probar la App

Abre: http://localhost:5173

**Login:**
- Email: `admin@hospital.com`
- Contraseña: `admin123`

---

## PASO 5: ¡A desarrollar! 🚀

Ya tienes:
- ✅ Backend funcionando con API REST completa
- ✅ Base de datos con datos de prueba
- ✅ Frontend básico con login
- ✅ Sistema de autenticación
- ✅ Usuarios de prueba

**Ahora puedes:**
1. Desarrollar las páginas del frontend (ya tienen estructura base)
2. Personalizar la UI
3. Agregar más funcionalidades

---

## 🔧 Comandos Más Usados

**Backend:**
```bash
npm run dev          # Iniciar servidor
npm run prisma:studio # Ver BD en navegador
```

**Frontend:**
```bash
npm run dev          # Iniciar app
npm run build        # Compilar para producción
```

---

## 📁 ¿Dónde están las cosas?

- **API Backend**: `server/src/`
- **Páginas Frontend**: `client/src/pages/`
- **Componentes**: `client/src/components/`
- **Base de datos**: `server/prisma/schema.prisma`

---

## ❓ Problemas Comunes

**Error de conexión a BD:**
→ Revisa `DATABASE_URL` en `server/.env`

**Puerto en uso:**
→ Cambia `PORT` en `server/.env` o cierra otros procesos

**Frontend no carga:**
→ Verifica que ambos servidores (backend y frontend) estén corriendo

---

¡Listo! Lee el `README.md` completo para más detalles.
