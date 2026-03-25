import express from 'express';
import {
  createEmpresa,
  getEmpresaBrandingBySlug,
  getEmpresaById,
  getEmpresaCobros,
  getEmpresas,
  getMyEmpresa,
  getPlanesComerciales,
  registrarCobroEmpresa,
  updateMyEmpresaConfiguracion,
  updateMyEmpresaBranding,
  updateEmpresa
} from '../controllers/empresaController.js';
import { authenticateToken, authorizeRoles, requireEmpresaModule } from '../middleware/auth.js';

const router = express.Router();

router.get('/branding/:slug', getEmpresaBrandingBySlug);

router.use(authenticateToken);

router.get('/', authorizeRoles('ADMIN'), getEmpresas);
router.get('/planes-comerciales', authorizeRoles('SUPERADMIN'), getPlanesComerciales);
router.get('/me', authorizeRoles('ADMIN'), getMyEmpresa);
router.put('/me/configuracion', requireEmpresaModule('moduloBranding'), authorizeRoles('ADMIN'), updateMyEmpresaConfiguracion);
router.put('/me/branding', requireEmpresaModule('moduloBranding'), authorizeRoles('ADMIN'), updateMyEmpresaBranding);
router.get('/:id/cobros', authorizeRoles('SUPERADMIN'), getEmpresaCobros);
router.get('/:id', authorizeRoles('ADMIN'), getEmpresaById);
router.post('/', authorizeRoles('SUPERADMIN'), createEmpresa);
router.put('/:id', authorizeRoles('ADMIN'), updateEmpresa);
router.patch('/:id/registrar-cobro', authorizeRoles('SUPERADMIN'), registrarCobroEmpresa);

export default router;
