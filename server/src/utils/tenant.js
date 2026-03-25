export const isSuperAdmin = (req) => req.user?.role === 'SUPERADMIN';

export const requireEmpresaId = (req) => {
  if (isSuperAdmin(req)) return null;
  return req.user?.empresaId || null;
};

export const withEmpresaScope = (req, where = {}, field = 'empresaId') => {
  if (isSuperAdmin(req)) return where;
  return {
    ...where,
    [field]: requireEmpresaId(req)
  };
};

export const ensureEmpresaAccess = (req, empresaId) => {
  if (isSuperAdmin(req)) return true;
  return Boolean(empresaId) && empresaId === req.user?.empresaId;
};

export const buildEmpresaData = (req) => {
  if (isSuperAdmin(req)) return {};
  return { empresaId: requireEmpresaId(req) };
};
