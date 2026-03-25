# 🚀 PRUEBA RÁPIDA DEL SISTEMA

## ⚡ Inicio Rápido (5 minutos)

### 1. Iniciar Backend (Terminal 1)

```bash
cd "C:\Users\Mati\Documents\Proyecto 1\hospital-adicciones\server"
npm run dev
```

**Deberías ver:**
```
🚀 Servidor corriendo en puerto 5000
📍 Entorno: development
🌐 Frontend URL: http://localhost:5173
Cron jobs iniciados
```

### 2. Iniciar Frontend (Terminal 2 - NUEVA)

```bash
cd "C:\Users\Mati\Documents\Proyecto 1\hospital-adicciones\client"
npm run dev
```

**Deberías ver:**
```
VITE v6.x.x  ready in XXX ms
➜  Local:   http://localhost:5173/
```

### 3. Abrir Navegador

Ir a: **http://localhost:5173**

---

## 🔐 CREDENCIALES DE PRUEBA

### Administrador (ve todo)
- **Email:** admin@hospital.com
- **Contraseña:** admin123

### Doctor (ve solo sus pacientes)
- **Email:** doctor1@hospital.com
- **Contraseña:** doctor123

---

## ✅ CHECKLIST DE PRUEBA

Sigue este orden para probar todas las funcionalidades:

### 1. Login ✅
- [ ] Entrar con admin@hospital.com / admin123
- [ ] Ver que redirige al Dashboard
- [ ] Ver tu nombre en la navbar
- [ ] Ver el sidebar con todas las opciones

### 2. Dashboard ✅
- [ ] Ver las 4 cards con números
- [ ] Ver tabla de "Planes Por Vencer"
- [ ] Ver "Distribución de Pacientes"
- [ ] Ver "Resumen de Pagos"
- [ ] Click en una card → debe navegar

### 3. Pacientes ✅
- [ ] Ver lista de pacientes existentes
- [ ] Probar búsqueda (escribir un nombre)
- [ ] Probar filtro por estado
- [ ] Probar filtro por doctor
- [ ] Click en "Nuevo Paciente"
- [ ] Llenar formulario y crear
- [ ] Ver que aparece en la lista
- [ ] Click en un paciente → debe ir al detalle

### 4. Detalle de Paciente ✅
- [ ] Ver información del paciente
- [ ] Ver doctor asignado
- [ ] **Tab Información:** Ver todos los datos
- [ ] **Tab Historias Clínicas:**
  - [ ] Click en "Nueva Historia Clínica"
  - [ ] Llenar y crear
  - [ ] Ver que aparece en la lista
- [ ] **Tab Planes y Pagos:**
  - [ ] Click en "Nuevo Plan"
  - [ ] Crear plan (ej: Mensual, $50000)
  - [ ] Ver plan creado
  - [ ] Click en "Registrar Pago"
  - [ ] Registrar pago
  - [ ] Ver que el estado cambia

### 5. Planes ✅
- [ ] Ver tab "Todos los Planes"
- [ ] Ver tab "Por Vencer"
- [ ] Ver tab "Vencidos"
- [ ] Ver filtro por tipo
- [ ] Ver cards de resumen abajo
- [ ] Click en un plan → va al paciente

### 6. Gastos ✅ (MUY IMPORTANTE)
- [ ] Click en "Nuevo Gasto"
- [ ] Crear gasto de prueba
- [ ] Ver que aparece en la lista
- [ ] **EXPORTACIÓN A EXCEL:**
  - [ ] Marcar checkbox de 2-3 gastos
  - [ ] Click en "Exportar (X)"
  - [ ] Debe descargar archivo .xlsx
  - [ ] Abrir el Excel → debe tener 2 hojas
  - [ ] Hoja 1: Detalle de gastos
  - [ ] Hoja 2: Resumen por categoría
- [ ] Probar filtros (categoría, fechas)
- [ ] Ver cards de resumen

### 7. Usuarios ✅ (Solo Admin)
- [ ] Ver lista de usuarios
- [ ] Click en "Nuevo Usuario"
- [ ] Crear un nuevo doctor
- [ ] Ver que aparece en la lista
- [ ] Probar botón de desactivar usuario
- [ ] Ver que el badge cambia a "Inactivo"
- [ ] Probar filtro por rol

### 8. Logout ✅
- [ ] Click en avatar arriba a la derecha
- [ ] Click en "Cerrar Sesión"
- [ ] Debe volver al login

---

## 🎯 FUNCIONALIDADES CLAVE A PROBAR

### ⭐ Exportación a Excel (PRINCIPAL)
1. Ir a **Gastos**
2. Crear 3-4 gastos de prueba
3. Marcar los checkboxes de 2-3 gastos
4. Click en botón verde **"Exportar (X)"**
5. Debe descargar automáticamente un archivo .xlsx
6. Abrir el archivo:
   - **Hoja 1:** Detalle con fechas, descripciones, montos
   - **Hoja 2:** Resumen por categoría
7. Formato profesional listo para contador ✅

### 🏥 Gestión de Pacientes
1. Crear paciente nuevo
2. Asignar doctor
3. Ir al detalle
4. Crear historia clínica
5. Crear plan de tratamiento
6. Registrar pago
7. Ver que todo se actualiza en tiempo real

### 📊 Dashboard Dinámico
1. Ver que los números son reales
2. Crear un paciente → número debe aumentar
3. Crear un plan que vence pronto → debe aparecer en alertas
4. Ver distribución por estado

### 🔐 Permisos por Rol
1. **Como Admin:**
   - Ver TODOS los pacientes
   - Acceder a Gastos
   - Acceder a Usuarios
   - Crear/editar todo

2. **Logout y entrar como Doctor** (doctor1@hospital.com / doctor123):
   - Ver SOLO tus pacientes asignados
   - NO ver menú de Gastos
   - NO ver menú de Usuarios
   - Poder crear historias clínicas de tus pacientes

---

## 🐛 SI ALGO NO FUNCIONA

### Error: "Can't connect to backend"
**Solución:** Verifica que el backend esté corriendo en http://localhost:5000
```bash
# En terminal del server, reiniciar:
npm run dev
```

### Error: "Token inválido"
**Solución:** Logout y volver a hacer login
- El token expira después de 7 días

### Error al crear paciente: "DNI ya existe"
**Solución:** Usa otro número de DNI (el seed ya creó algunos)

### No aparecen datos en Dashboard
**Solución:** Verifica que el seed se ejecutó:
```bash
cd server
npm run prisma:seed
```

### No descarga el Excel
**Solución:**
1. Verifica que backend esté corriendo
2. Abre consola del navegador (F12) y busca errores
3. Intenta con otros gastos seleccionados

---

## 📝 DATOS DE PRUEBA EXISTENTES

El sistema viene con datos pre-cargados:

### Usuarios:
- **admin@hospital.com** (Admin)
- **doctor1@hospital.com** (Dr. Carlos Rodríguez - Psiquiatría)
- **doctor2@hospital.com** (Dra. María González - Psicología)

### Pacientes:
- Juan Pérez (DNI: 35123456)
- Ana Martínez (DNI: 38765432)

### Obras Sociales:
- OSDE
- Swiss Medical
- Galeno

### Otros:
- Historias clínicas de ejemplo
- Planes de tratamiento
- Gastos registrados

---

## 🎨 NAVEGACIÓN RÁPIDA

**Sidebar izquierdo:**
- 📊 Dashboard
- 👥 Pacientes
- 💳 Planes
- 🏥 Obras Sociales
- 💰 Gastos (solo Admin)
- 👨‍💼 Usuarios (solo Admin)

**Navbar superior derecha:**
- 🔔 Notificaciones
- 👤 Menú de usuario → Logout

---

## 🔄 FLUJO COMPLETO DE PRUEBA (10 min)

1. **Login** como Admin
2. **Dashboard** → Ver estadísticas
3. **Pacientes** → Crear uno nuevo
4. **Detalle** → Click en el paciente creado
5. **Historia Clínica** → Crear una nueva
6. **Plan** → Crear un plan mensual
7. **Pago** → Registrar pago del plan
8. **Planes** → Ver tu plan en la lista
9. **Gastos** → Crear 3 gastos
10. **Exportar** → Seleccionar y exportar a Excel
11. **Abrir Excel** → Verificar formato
12. **Usuarios** → Ver lista
13. **Logout**
14. **Login como Doctor** → Ver diferencias de permisos

---

## ✅ RESULTADO ESPERADO

Si todo funciona correctamente:

✅ Login redirige al Dashboard
✅ Dashboard muestra datos reales
✅ Pacientes se pueden crear y editar
✅ Historias clínicas se guardan correctamente
✅ Planes calculan vencimientos automáticamente
✅ Pagos actualizan estado del plan
✅ Gastos se pueden exportar a Excel ⭐
✅ Excel tiene formato profesional
✅ Filtros y búsquedas funcionan
✅ Permisos por rol funcionan
✅ Sidebar cambia según rol
✅ Logout funciona correctamente

---

## 🎉 ¡TODO FUNCIONA!

Si completaste todos los checks, **el sistema está 100% operativo**.

Ahora puedes:
- Usarlo para el hospital
- Personalizarlo más
- Desplegarlo a producción
- Agregar más funcionalidades

---

## 📞 PRÓXIMOS PASOS

1. **Configurar Email SMTP real** en `server/.env`
2. **Testear notificaciones automáticas**
3. **Personalizar colores/logo** si es necesario
4. **Deploy a producción:**
   - Backend → Railway/Render
   - Frontend → Vercel
   - BD → Railway/Supabase

---

**Tiempo de prueba completa:** 10-15 minutos
**Dificultad:** ⭐⭐ Fácil
**Estado:** ✅ LISTO PARA PRODUCCIÓN

¡Disfruta del sistema! 🚀
