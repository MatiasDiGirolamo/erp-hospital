import express from 'express';
import {
  getAllPagos,
  getPagoById,
  createPago,
  updatePago,
  deletePago,
  getResumenPagos
} from '../controllers/pagoController.js';
import { authenticateToken, authorizeRoles, requireEmpresaModule } from '../middleware/auth.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

router.get('/', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'FACTURACION'), getAllPagos);
router.get('/resumen', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'FACTURACION'), getResumenPagos);
router.get('/:id', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'FACTURACION'), getPagoById);
router.post('/', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'FACTURACION'), createPago);
router.put('/:id', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'FACTURACION'), updatePago);
router.delete('/:id', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN'), deletePago);

export default router;
