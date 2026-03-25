import express from 'express';
import { getAuditLogs } from '../controllers/auditController.js';
import { authenticateToken, authorizeRoles, requireEmpresaModule } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', requireEmpresaModule('moduloAuditoria'), authorizeRoles('ADMIN', 'COORDINADOR'), getAuditLogs);

export default router;
