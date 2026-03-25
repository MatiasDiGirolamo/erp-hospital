import express from 'express';
import { authenticateToken, authorizeRoles, requireEmpresaModule } from '../middleware/auth.js';
import { createTurno, getAllTurnos, getTurnosResumen, updateTurno } from '../controllers/turnoController.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', requireEmpresaModule('moduloAgenda'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION'), getAllTurnos);
router.get('/resumen', requireEmpresaModule('moduloAgenda'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION'), getTurnosResumen);
router.post('/', requireEmpresaModule('moduloAgenda'), authorizeRoles('ADMIN', 'COORDINADOR', 'RECEPCION'), createTurno);
router.put('/:id', requireEmpresaModule('moduloAgenda'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION'), updateTurno);

export default router;
