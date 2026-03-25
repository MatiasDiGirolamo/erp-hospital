import express from 'express';
import {
  getAllPlanes,
  getPlanById,
  createPlan,
  updatePlan,
  deletePlan,
  getPlanesPorVencer,
  getPlanesVencidos
} from '../controllers/planController.js';
import { authenticateToken, authorizeRoles, requireEmpresaModule } from '../middleware/auth.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

router.get('/', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'FACTURACION'), getAllPlanes);
router.get('/por-vencer', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'FACTURACION'), getPlanesPorVencer);
router.get('/vencidos', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'FACTURACION'), getPlanesVencidos);
router.get('/:id', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'FACTURACION'), getPlanById);
router.post('/', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'FACTURACION'), createPlan);
router.put('/:id', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'FACTURACION'), updatePlan);
router.delete('/:id', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN'), deletePlan);

export default router;
