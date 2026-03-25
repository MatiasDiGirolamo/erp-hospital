import express from 'express';
import {
  getAllGastos,
  getGastoById,
  createGasto,
  updateGasto,
  deleteGasto,
  getResumenGastos,
  getGastosParaExportar
} from '../controllers/gastoController.js';
import { authenticateToken, authorizeRoles, requireEmpresaModule } from '../middleware/auth.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

router.get('/', requireEmpresaModule('moduloGastos'), authorizeRoles('ADMIN', 'FACTURACION'), getAllGastos);
router.get('/resumen', requireEmpresaModule('moduloGastos'), authorizeRoles('ADMIN', 'FACTURACION'), getResumenGastos);
router.post('/exportar', requireEmpresaModule('moduloGastos'), authorizeRoles('ADMIN', 'FACTURACION'), getGastosParaExportar);
router.get('/:id', requireEmpresaModule('moduloGastos'), authorizeRoles('ADMIN', 'FACTURACION'), getGastoById);
router.post('/', requireEmpresaModule('moduloGastos'), authorizeRoles('ADMIN', 'FACTURACION'), createGasto);
router.put('/:id', requireEmpresaModule('moduloGastos'), authorizeRoles('ADMIN', 'FACTURACION'), updateGasto);
router.delete('/:id', requireEmpresaModule('moduloGastos'), authorizeRoles('ADMIN'), deleteGasto);

export default router;
