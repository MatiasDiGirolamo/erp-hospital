# 📡 Documentación de la API

Base URL: `http://localhost:5000/api`

## 🔐 Autenticación

Todas las rutas (excepto `/auth/login`) requieren un token JWT en el header:

```
Authorization: Bearer <token>
```

---

## 📋 Endpoints

### 🔑 Autenticación (`/api/auth`)

#### POST `/auth/login`
Login de usuario

**Body:**
```json
{
  "email": "admin@hospital.com",
  "password": "admin123"
}
```

**Response:**
```json
{
  "message": "Login exitoso",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "admin@hospital.com",
    "nombre": "Admin",
    "apellido": "Principal",
    "role": "ADMIN"
  }
}
```

#### POST `/auth/register` 🔒 Admin only
Registrar nuevo usuario

**Body:**
```json
{
  "email": "nuevo@hospital.com",
  "password": "password123",
  "nombre": "Juan",
  "apellido": "Pérez",
  "role": "DOCTOR",
  "especialidad": "Psiquiatría",
  "telefono": "11-1234-5678"
}
```

#### GET `/auth/profile`
Obtener perfil del usuario autenticado

#### POST `/auth/change-password`
Cambiar contraseña

**Body:**
```json
{
  "currentPassword": "password_actual",
  "newPassword": "password_nuevo"
}
```

---

### 👥 Usuarios (`/api/users`)

#### GET `/users` 🔒 Admin only
Obtener todos los usuarios

**Query params:**
- `role`: "ADMIN" | "DOCTOR"
- `activo`: "true" | "false"

#### GET `/users/:id` 🔒 Admin only
Obtener un usuario por ID

#### PUT `/users/:id` 🔒 Admin only
Actualizar usuario

#### DELETE `/users/:id` 🔒 Admin only
Desactivar usuario

#### GET `/users/doctores`
Obtener lista de doctores activos

---

### 🏥 Pacientes (`/api/pacientes`)

#### GET `/pacientes`
Obtener todos los pacientes

**Query params:**
- `doctorId`: Filtrar por doctor
- `estado`: "ACTIVO" | "ALTA_MEDICA" | "ABANDONO" | "DERIVADO" | "SUSPENDIDO"
- `search`: Buscar por nombre, apellido o DNI

**Note:** Los doctores solo ven sus pacientes asignados

#### GET `/pacientes/stats`
Obtener estadísticas de pacientes

#### GET `/pacientes/:id`
Obtener detalle de un paciente

#### POST `/pacientes`
Crear nuevo paciente

**Body:**
```json
{
  "nombre": "Juan",
  "apellido": "Pérez",
  "dni": "35123456",
  "fechaNacimiento": "1990-05-15",
  "telefono": "11-4567-8901",
  "email": "juan@email.com",
  "direccion": "Av. Corrientes 1234",
  "contactoEmergencia": "María Pérez",
  "telefonoEmergencia": "11-9876-5432",
  "doctorId": "doctor-uuid",
  "observaciones": "Observaciones...",
  "obrasSociales": [
    {
      "obraSocialId": "obra-social-uuid",
      "numeroAfiliado": "123456",
      "planCobertura": "Plan 210"
    }
  ]
}
```

#### PUT `/pacientes/:id`
Actualizar paciente

#### DELETE `/pacientes/:id`
Suspender paciente

---

### 📋 Historias Clínicas (`/api/historias-clinicas`)

#### GET `/historias-clinicas/paciente/:pacienteId`
Obtener historias clínicas de un paciente

#### GET `/historias-clinicas/:id`
Obtener una historia clínica

#### POST `/historias-clinicas`
Crear historia clínica

**Body:**
```json
{
  "pacienteId": "paciente-uuid",
  "contenido": "Contenido de la consulta...",
  "diagnostico": "Diagnóstico",
  "tratamiento": "Tratamiento indicado",
  "observaciones": "Observaciones adicionales"
}
```

#### PUT `/historias-clinicas/:id`
Actualizar historia clínica

#### DELETE `/historias-clinicas/:id` 🔒 Admin only
Eliminar historia clínica

---

### 💰 Planes (`/api/planes`)

#### GET `/planes`
Obtener todos los planes

**Query params:**
- `pacienteId`: Filtrar por paciente
- `estadoPago`: "PENDIENTE" | "AL_DIA" | "POR_VENCER" | "VENCIDO"
- `tipo`: "PARTICULAR" | "OBRA_SOCIAL"

#### GET `/planes/por-vencer`
Obtener planes que vencen en los próximos 7 días

#### GET `/planes/vencidos`
Obtener planes vencidos

#### GET `/planes/:id`
Obtener un plan por ID

#### POST `/planes`
Crear nuevo plan

**Body:**
```json
{
  "pacienteId": "paciente-uuid",
  "tipo": "PARTICULAR",
  "duracion": "MENSUAL",
  "monto": 50000,
  "fechaInicio": "2024-01-01",
  "modalidadPago": "EFECTIVO",
  "observaciones": "Observaciones"
}
```

**duracion**: "MENSUAL" | "TRES_MESES" | "SEIS_MESES"
**modalidadPago**: "EFECTIVO" | "TRANSFERENCIA" | "TARJETA_DEBITO" | "TARJETA_CREDITO" | "OBRA_SOCIAL"

#### PUT `/planes/:id`
Actualizar plan

#### DELETE `/planes/:id`
Eliminar plan

---

### 💵 Pagos (`/api/pagos`)

#### GET `/pagos`
Obtener todos los pagos

**Query params:**
- `pacienteId`: Filtrar por paciente
- `planId`: Filtrar por plan
- `metodoPago`: Método de pago
- `fechaDesde`: Fecha desde (YYYY-MM-DD)
- `fechaHasta`: Fecha hasta (YYYY-MM-DD)

#### GET `/pagos/resumen`
Obtener resumen de pagos

**Query params:**
- `mes`: Número del mes (1-12)
- `anio`: Año (YYYY)

#### GET `/pagos/:id`
Obtener un pago por ID

#### POST `/pagos`
Registrar nuevo pago

**Body:**
```json
{
  "pacienteId": "paciente-uuid",
  "planId": "plan-uuid",
  "monto": 50000,
  "fecha": "2024-01-15",
  "metodoPago": "EFECTIVO",
  "comprobante": "123456",
  "observaciones": "Pago completo"
}
```

#### PUT `/pagos/:id`
Actualizar pago

#### DELETE `/pagos/:id`
Eliminar pago

---

### 🏥 Obras Sociales (`/api/obras-sociales`)

#### GET `/obras-sociales`
Obtener todas las obras sociales

**Query params:**
- `activa`: "true" | "false"

#### GET `/obras-sociales/:id`
Obtener una obra social por ID

#### POST `/obras-sociales` 🔒 Admin only
Crear obra social

**Body:**
```json
{
  "nombre": "OSDE",
  "codigo": "OSDE210",
  "telefono": "0810-555-6733",
  "email": "info@osde.com.ar",
  "direccion": "Dirección..."
}
```

#### PUT `/obras-sociales/:id` 🔒 Admin only
Actualizar obra social

#### DELETE `/obras-sociales/:id` 🔒 Admin only
Desactivar obra social

#### POST `/obras-sociales/asignar`
Asignar obra social a paciente

**Body:**
```json
{
  "pacienteId": "paciente-uuid",
  "obraSocialId": "obra-social-uuid",
  "numeroAfiliado": "123456",
  "planCobertura": "Plan 210"
}
```

#### PUT `/obras-sociales/asignacion/:id`
Actualizar asignación

#### DELETE `/obras-sociales/asignacion/:id`
Eliminar asignación

---

### 💸 Gastos (`/api/gastos`)

#### GET `/gastos`
Obtener todos los gastos

**Query params:**
- `categoria`: Categoría del gasto
- `fechaDesde`: Fecha desde (YYYY-MM-DD)
- `fechaHasta`: Fecha hasta (YYYY-MM-DD)
- `search`: Buscar en descripción o proveedor

#### GET `/gastos/resumen`
Obtener resumen de gastos

**Query params:**
- `mes`: Número del mes (1-12)
- `anio`: Año (YYYY)

#### GET `/gastos/:id`
Obtener un gasto por ID

#### POST `/gastos` 🔒 Admin only
Registrar nuevo gasto

**Body:**
```json
{
  "descripcion": "Sueldos del personal",
  "monto": 500000,
  "categoria": "SUELDOS",
  "fecha": "2024-01-15",
  "comprobante": "001-00001234",
  "proveedor": "RRHH",
  "observaciones": "Mes de enero"
}
```

**categoria**: "SUELDOS" | "SERVICIOS" | "INSUMOS_MEDICOS" | "ALIMENTOS" | "MANTENIMIENTO" | "EQUIPAMIENTO" | "IMPUESTOS" | "SEGUROS" | "MARKETING" | "CAPACITACION" | "OTROS"

#### PUT `/gastos/:id` 🔒 Admin only
Actualizar gasto

#### DELETE `/gastos/:id` 🔒 Admin only
Eliminar gasto

---

### 📊 Exportación (`/api/export`)

#### POST `/export/gastos` 🔒 Admin only
Exportar gastos a Excel

**Body:**
```json
{
  "ids": ["gasto-uuid-1", "gasto-uuid-2"],
  "fechaDesde": "2024-01-01",
  "fechaHasta": "2024-01-31",
  "categoria": "SUELDOS"
}
```

**Response:** Archivo Excel (.xlsx)

---

## 🔒 Permisos por Rol

### ADMIN
- ✅ Acceso total a todas las rutas
- ✅ Crear/editar/eliminar usuarios
- ✅ Ver todos los pacientes y datos
- ✅ Gestionar gastos
- ✅ Exportar a Excel

### DOCTOR
- ✅ Ver solo SUS pacientes asignados
- ✅ Crear/editar historias clínicas de sus pacientes
- ✅ Ver planes y pagos de sus pacientes
- ❌ NO puede ver pacientes de otros doctores
- ❌ NO puede gestionar usuarios
- ❌ NO puede gestionar gastos

---

## 📝 Códigos de Error

| Código | Descripción |
|--------|-------------|
| 200 | OK - Petición exitosa |
| 201 | Created - Recurso creado |
| 400 | Bad Request - Error en los datos enviados |
| 401 | Unauthorized - Token inválido o no proporcionado |
| 403 | Forbidden - Sin permisos para esta acción |
| 404 | Not Found - Recurso no encontrado |
| 500 | Internal Server Error - Error del servidor |

---

## 🧪 Ejemplos de Uso

### JavaScript (Axios)

```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// Obtener pacientes
const pacientes = await api.get('/pacientes');

// Crear paciente
const nuevoPaciente = await api.post('/pacientes', {
  nombre: 'Juan',
  apellido: 'Pérez',
  dni: '35123456',
  // ... más campos
});
```

### cURL

```bash
# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@hospital.com","password":"admin123"}'

# Obtener pacientes (con token)
curl -X GET http://localhost:5000/api/pacientes \
  -H "Authorization: Bearer tu_token_jwt"
```

---

## 🔄 Actualizaciones Automáticas

### Cron Jobs

El sistema ejecuta automáticamente:

1. **Actualización de estados de pago** (00:00 diario)
   - Actualiza estados: AL_DIA → POR_VENCER → VENCIDO

2. **Envío de notificaciones** (08:00 diario)
   - Envía emails sobre planes por vencer

---

Para más información, consulta el código fuente en `server/src/`.
