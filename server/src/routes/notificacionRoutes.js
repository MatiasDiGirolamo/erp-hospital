import express from 'express';
import { getNotificaciones } from '../controllers/notificacionController.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', authorizeRoles('SUPERADMIN', 'ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION'), getNotificaciones);

export default router;
