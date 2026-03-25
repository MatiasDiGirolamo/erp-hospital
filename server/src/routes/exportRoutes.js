import express from 'express';
import { exportarGastos, exportarResumenInstitucionalPdf } from '../controllers/exportController.js';
import { authenticateToken, authorizeRoles, requireEmpresaModule } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.post('/gastos', requireEmpresaModule('moduloGastos'), authorizeRoles('ADMIN', 'FACTURACION'), exportarGastos);
router.post('/resumen-institucional-pdf', requireEmpresaModule('moduloReportes'), authorizeRoles('ADMIN', 'COORDINADOR', 'FACTURACION'), exportarResumenInstitucionalPdf);

export default router;

