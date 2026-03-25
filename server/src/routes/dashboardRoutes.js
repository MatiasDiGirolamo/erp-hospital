import express from 'express';
import { getDashboardResumen, resolverDashboardAlerta } from '../controllers/dashboardController.js';
import { authenticateToken, authorizeRoles, requireEmpresaModule } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/resumen', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION'), getDashboardResumen);
router.patch('/alertas/:id/resolver', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'FACTURACION'), resolverDashboardAlerta);

export default router;
