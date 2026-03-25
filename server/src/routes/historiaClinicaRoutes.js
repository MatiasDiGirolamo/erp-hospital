import express from 'express';
import {
  getHistoriasByPaciente,
  getHistoriaById,
  createHistoriaClinica,
  updateHistoriaClinica,
  deleteHistoriaClinica,
  exportHistoriaClinicaPdf
} from '../controllers/historiaClinicaController.js';
import { authenticateToken, authorizeRoles, requireEmpresaModule } from '../middleware/auth.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

router.get('/paciente/:pacienteId', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR'), getHistoriasByPaciente);
router.get('/:id', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR'), getHistoriaById);
router.get('/:id/pdf', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR'), exportHistoriaClinicaPdf);
router.post('/', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR'), createHistoriaClinica);
router.put('/:id', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR'), updateHistoriaClinica);
router.delete('/:id', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN'), deleteHistoriaClinica);

export default router;
