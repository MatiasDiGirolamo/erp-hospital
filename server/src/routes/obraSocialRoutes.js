import express from 'express';
import {
  getAllObrasSociales,
  getObraSocialById,
  createObraSocial,
  updateObraSocial,
  deactivateObraSocial,
  asignarObraSocialPaciente,
  updateAsignacionObraSocial,
  eliminarAsignacionObraSocial
} from '../controllers/obraSocialController.js';
import { authenticateToken, authorizeRoles, requireEmpresaModule } from '../middleware/auth.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// Obras sociales
router.get('/', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION'), getAllObrasSociales);
router.get('/:id', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION'), getObraSocialById);
router.post('/', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'RECEPCION'), createObraSocial);
router.put('/:id', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'RECEPCION'), updateObraSocial);
router.delete('/:id', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN'), deactivateObraSocial);

// Asignaciones de obra social a pacientes
router.post('/asignar', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'RECEPCION'), asignarObraSocialPaciente);
router.put('/asignacion/:id', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'RECEPCION'), updateAsignacionObraSocial);
router.delete('/asignacion/:id', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN'), eliminarAsignacionObraSocial);

export default router;
