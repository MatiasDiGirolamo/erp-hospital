export const ROLE_LABELS = {
  SUPERADMIN: 'Superadmin',
  ADMIN: 'Administrador',
  COORDINADOR: 'Coordinador',
  DOCTOR: 'Doctor',
  RECEPCION: 'Recepcion',
  FACTURACION: 'Facturacion'
};

export const canAccessByRoleAndModule = (user, allowedRoles = [], moduleFlag = null) => {
  if (!user) return false;
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) return false;
  if (user.role === 'SUPERADMIN') return true;
  if (!moduleFlag) return true;
  if (user.empresa?.resumenComercial?.estadoServicio === 'SUSPENDIDA_MORA') return false;
  return Boolean(user.empresa?.[moduleFlag]);
};
