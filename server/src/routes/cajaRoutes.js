import express from 'express';
import { authenticateToken, authorizeRoles, requireEmpresaModule } from '../middleware/auth.js';
import { createMovimientoCaja, getMovimientosCaja, getResumenCaja, updateMovimientoCaja } from '../controllers/cajaController.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', requireEmpresaModule('moduloCaja'), authorizeRoles('ADMIN', 'COORDINADOR', 'FACTURACION'), getMovimientosCaja);
router.get('/resumen', requireEmpresaModule('moduloCaja'), authorizeRoles('ADMIN', 'COORDINADOR', 'FACTURACION'), getResumenCaja);
router.post('/', requireEmpresaModule('moduloCaja'), authorizeRoles('ADMIN', 'FACTURACION'), createMovimientoCaja);
router.put('/:id', requireEmpresaModule('moduloCaja'), authorizeRoles('ADMIN', 'FACTURACION'), updateMovimientoCaja);

export default router;
