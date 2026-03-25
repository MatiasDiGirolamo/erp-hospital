# 🎨 Guía de Desarrollo Frontend

Esta guía te ayudará a completar el desarrollo de las páginas del frontend.

## 📁 Estructura del Frontend

```
client/src/
├── components/          # Componentes reutilizables
│   ├── Layout.jsx      # ✅ Layout principal (básico)
│   ├── Sidebar.jsx     # ⚠️ Por crear
│   ├── Navbar.jsx      # ⚠️ Por crear
│   ├── Card.jsx        # ⚠️ Por crear
│   ├── Table.jsx       # ⚠️ Por crear
│   └── Modal.jsx       # ⚠️ Por crear
│
├── pages/              # Páginas principales
│   ├── Login.jsx       # ✅ Completo
│   ├── Dashboard.jsx   # ⚠️ Básico - Expandir
│   ├── Pacientes.jsx   # ⚠️ Por desarrollar
│   ├── PacienteDetalle.jsx  # ⚠️ Por desarrollar
│   ├── Planes.jsx      # ⚠️ Por desarrollar
│   ├── Gastos.jsx      # ⚠️ Por desarrollar
│   └── Usuarios.jsx    # ⚠️ Por desarrollar
│
├── services/           # Servicios API
│   └── api.js          # ✅ Cliente HTTP configurado
│
├── store/              # Estado global
│   └── authStore.js    # ✅ Store de autenticación
│
├── App.jsx             # ✅ Routing configurado
└── index.css           # ✅ Estilos base Tailwind
```

---

## 🎯 Orden de Desarrollo Recomendado

### Fase 1: Componentes Base (1-2 días)

#### 1. Sidebar.jsx
```jsx
import { Link, useLocation } from 'react-router-dom';
import { Home, Users, FileText, CreditCard, DollarSign, Settings } from 'lucide-react';

// Menú lateral con navegación
// Icons de lucide-react
// Highlight en ruta activa
```

#### 2. Navbar.jsx
```jsx
import { useAuthStore } from '../store/authStore';
import { Bell, User, LogOut } from 'lucide-react';

// Barra superior
// Notificaciones
// Dropdown de usuario
// Botón de logout
```

#### 3. Card.jsx
```jsx
// Tarjeta reutilizable para dashboard
// Props: title, value, icon, color, trend
```

#### 4. Table.jsx
```jsx
// Tabla reutilizable con:
// - Paginación
// - Búsqueda
// - Ordenamiento
// - Acciones por fila
```

#### 5. Modal.jsx
```jsx
// Modal reutilizable
// Props: isOpen, onClose, title, children
```

---

### Fase 2: Dashboard (2-3 días)

#### Dashboard.jsx - Estructura sugerida:

```jsx
import { useEffect, useState } from 'react';
import api from '../services/api';
import Card from '../components/Card';
import { Users, AlertCircle, CheckCircle, DollarSign } from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [planesPorVencer, setPlanesPorVencer] = useState([]);

  useEffect(() => {
    // Cargar estadísticas
    loadStats();
    loadPlanesPorVencer();
  }, []);

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-8">Dashboard</h1>

      {/* Cards de estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card
          title="Pacientes Activos"
          value={stats?.pacientesActivos || 0}
          icon={<Users />}
          color="blue"
        />
        <Card
          title="Planes Por Vencer"
          value={planesPorVencer.length}
          icon={<AlertCircle />}
          color="yellow"
        />
        {/* Más cards... */}
      </div>

      {/* Tabla de alertas */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-bold mb-4">Planes Por Vencer</h2>
        {/* Tabla con planesPorVencer */}
      </div>
    </div>
  );
}
```

**APIs a usar:**
- `GET /api/pacientes/stats`
- `GET /api/planes/por-vencer`
- `GET /api/pagos/resumen`

---

### Fase 3: Gestión de Pacientes (3-4 días)

#### Pacientes.jsx - Features:

1. **Lista de pacientes**
   - Tabla con: Nombre, DNI, Doctor, Estado
   - Búsqueda por nombre/DNI
   - Filtro por estado y doctor
   - Paginación

2. **Acciones**
   - Ver detalle (Link a `/pacientes/:id`)
   - Editar paciente
   - Cambiar estado

3. **Botón "Nuevo Paciente"**
   - Modal con formulario
   - Campos: todos los del modelo
   - Asignar doctor
   - Asignar obras sociales

**APIs:**
- `GET /api/pacientes?search=&estado=&doctorId=`
- `POST /api/pacientes`
- `PUT /api/pacientes/:id`
- `GET /api/users/doctores` (para select)
- `GET /api/obras-sociales` (para select)

---

#### PacienteDetalle.jsx - Features:

1. **Header con info del paciente**
   - Foto/Avatar
   - Nombre completo, DNI, edad
   - Estado, Doctor asignado
   - Botón "Editar"

2. **Tabs:**

   **a) Información General**
   - Datos personales
   - Contacto de emergencia
   - Obras sociales

   **b) Historia Clínica**
   - Lista de historias (más reciente arriba)
   - Botón "Nueva Historia"
   - Ver/Editar historia
   - Solo mostrar propias si es DOCTOR

   **c) Planes y Pagos**
   - Lista de planes
   - Estado de cada plan
   - Botón "Nuevo Plan"
   - Registrar pago

   **d) Observaciones**
   - Notas generales
   - Timeline de cambios de estado

**APIs:**
- `GET /api/pacientes/:id`
- `GET /api/historias-clinicas/paciente/:id`
- `POST /api/historias-clinicas`
- `GET /api/planes?pacienteId=:id`
- `POST /api/planes`
- `POST /api/pagos`

---

### Fase 4: Planes y Gastos (2-3 días)

#### Planes.jsx - Features:

1. **Vista general de planes**
   - Tabs: Todos / Por Vencer / Vencidos
   - Tabla con: Paciente, Tipo, Duración, Monto, Vencimiento, Estado
   - Badges de color según estado

2. **Filtros**
   - Por tipo (Particular/Obra Social)
   - Por estado
   - Por rango de fechas

3. **Acciones**
   - Ver detalle del plan
   - Registrar pago
   - Editar plan

**APIs:**
- `GET /api/planes?estadoPago=`
- `GET /api/planes/por-vencer`
- `GET /api/planes/vencidos`

---

#### Gastos.jsx - Features (Solo ADMIN):

1. **Lista de gastos**
   - Tabla: Fecha, Descripción, Categoría, Monto, Proveedor
   - Filtros por categoría y fechas
   - Búsqueda

2. **Registrar gasto**
   - Modal con formulario
   - Todos los campos del modelo
   - Select de categorías

3. **Exportar a Excel** ⭐
   - Checkboxes para seleccionar gastos
   - Botón "Exportar Seleccionados"
   - Filtros aplicados
   - Descarga automática

**APIs:**
- `GET /api/gastos?categoria=&fechaDesde=&fechaHasta=`
- `POST /api/gastos`
- `PUT /api/gastos/:id`
- `DELETE /api/gastos/:id`
- `POST /api/export/gastos` (descarga archivo)

**Ejemplo de exportación:**
```jsx
const exportarGastos = async (idsSeleccionados) => {
  try {
    const response = await api.post('/export/gastos',
      { ids: idsSeleccionados },
      { responseType: 'blob' } // Importante para archivos
    );

    // Crear link de descarga
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Gastos_${new Date().toISOString().split('T')[0]}.xlsx`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (error) {
    console.error('Error al exportar:', error);
  }
};
```

---

### Fase 5: Usuarios (Solo ADMIN) (1-2 días)

#### Usuarios.jsx - Features:

1. **Lista de usuarios**
   - Tabla: Nombre, Email, Rol, Especialidad, Activo
   - Filtro por rol

2. **Crear usuario**
   - Modal con formulario
   - Email, password, nombre, apellido
   - Select de rol
   - Especialidad (si es doctor)

3. **Acciones**
   - Editar usuario
   - Activar/Desactivar
   - Cambiar contraseña

**APIs:**
- `GET /api/users?role=`
- `POST /api/auth/register`
- `PUT /api/users/:id`
- `DELETE /api/users/:id`

---

## 🎨 Guía de Estilos

### Colores (ya configurados en Tailwind)

```jsx
// Primarios
bg-primary-600     // Azul principal
bg-success-600     // Verde éxito
bg-warning-600     // Amarillo advertencia
bg-danger-600      // Rojo peligro

// Estados de planes
AL_DIA       → badge-success (verde)
POR_VENCER   → badge-warning (amarillo)
VENCIDO      → badge-danger (rojo)
PENDIENTE    → badge-gray (gris)
```

### Componentes Base

```jsx
// Botones (clases ya definidas)
<button className="btn btn-primary">Guardar</button>
<button className="btn btn-secondary">Cancelar</button>
<button className="btn btn-danger">Eliminar</button>

// Cards
<div className="card">
  <h3>Título</h3>
  <p>Contenido</p>
</div>

// Inputs
<input className="input" type="text" />

// Labels
<label className="label">Nombre</label>

// Badges
<span className="badge badge-success">Activo</span>
<span className="badge badge-warning">Pendiente</span>
```

---

## 🔧 Utilidades Recomendadas

### Formatear fechas

```jsx
// utils/formatters.js
export const formatDate = (date) => {
  return new Date(date).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS'
  }).format(amount);
};
```

### Hooks personalizados

```jsx
// hooks/useDebounce.js
import { useState, useEffect } from 'react';

export function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}

// Uso en búsqueda
const [search, setSearch] = useState('');
const debouncedSearch = useDebounce(search, 500);

useEffect(() => {
  // Buscar con debouncedSearch
}, [debouncedSearch]);
```

---

## 🎯 Checklist de Desarrollo

### ✅ Backend (Completo)
- [x] Schema de base de datos
- [x] Controllers y routes
- [x] Autenticación JWT
- [x] Sistema de permisos
- [x] Notificaciones por email
- [x] Exportación a Excel
- [x] Cron jobs

### 🚧 Frontend (Por completar)

**Componentes Base:**
- [ ] Sidebar con navegación
- [ ] Navbar con usuario y logout
- [ ] Card para estadísticas
- [ ] Table reutilizable
- [ ] Modal reutilizable
- [ ] Formulario base

**Páginas:**
- [x] Login (completo)
- [ ] Dashboard con stats
- [ ] Pacientes (lista)
- [ ] Paciente Detalle (tabs)
- [ ] Planes y pagos
- [ ] Gastos con exportación
- [ ] Usuarios (admin)

**Funcionalidades:**
- [ ] Búsqueda y filtros
- [ ] Paginación
- [ ] Validación de formularios
- [ ] Manejo de errores
- [ ] Loading states
- [ ] Toasts/notificaciones
- [ ] Responsive design

---

## 📚 Recursos Útiles

### Componentes UI
- **Headless UI**: https://headlessui.com/ (modals, dropdowns)
- **Lucide Icons**: https://lucide.dev/ (íconos)
- **React Hook Form**: https://react-hook-form.com/ (formularios)
- **React Hot Toast**: https://react-hot-toast.com/ (notificaciones)

### Referencias
- **Tailwind CSS**: https://tailwindcss.com/docs
- **React Router**: https://reactrouter.com/
- **Axios**: https://axios-http.com/

---

## 🎨 Ejemplos de UI

### Dashboard Card
```jsx
<div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-white shadow-lg">
  <div className="flex items-center justify-between mb-4">
    <div className="bg-white/20 p-3 rounded-lg">
      <Users className="w-6 h-6" />
    </div>
    <span className="text-sm bg-green-400 px-2 py-1 rounded">+12%</span>
  </div>
  <p className="text-3xl font-bold">45</p>
  <p className="text-blue-100 text-sm">Pacientes Activos</p>
</div>
```

### Tabla con estados
```jsx
<table className="min-w-full divide-y divide-gray-200">
  <thead className="bg-gray-50">
    <tr>
      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
        Paciente
      </th>
      {/* más headers */}
    </tr>
  </thead>
  <tbody className="bg-white divide-y divide-gray-200">
    {pacientes.map((paciente) => (
      <tr key={paciente.id} className="hover:bg-gray-50">
        <td className="px-6 py-4 whitespace-nowrap">
          {paciente.nombre} {paciente.apellido}
        </td>
        {/* más celdas */}
      </tr>
    ))}
  </tbody>
</table>
```

---

## 💡 Tips de Desarrollo

1. **Usa React DevTools** para debuggear
2. **Componentes pequeños** y reutilizables
3. **Custom hooks** para lógica compartida
4. **Loading states** en todas las peticiones
5. **Error boundaries** para capturar errores
6. **Optimistic updates** para mejor UX
7. **Responsive desde el principio** (mobile-first)
8. **Accessibility** (aria-labels, roles, keyboard navigation)

---

¡Éxito con el desarrollo! 🚀
