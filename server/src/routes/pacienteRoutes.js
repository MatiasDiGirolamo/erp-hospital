import express from 'express';
import {
  getAllPacientes,
  getPacienteById,
  createPaciente,
  updatePaciente,
  deletePaciente,
  getPacientesStats,
  getFacturasByPaciente,
  createFacturaPaciente,
  updateFacturaPaciente
} from '../controllers/pacienteController.js';
import { authenticateToken, authorizeRoles, requireEmpresaModule } from '../middleware/auth.js';

const router = express.Router();

// Todas las rutas requieren autenticacion
router.use(authenticateToken);

router.get('/', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION'), getAllPacientes);
router.get('/stats', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION'), getPacientesStats);
router.get('/:id/facturas', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'FACTURACION'), getFacturasByPaciente);
router.post('/:id/facturas', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'FACTURACION'), createFacturaPaciente);
router.put('/:id/facturas/:facturaId', requireEmpresaModule('moduloFacturacion'), authorizeRoles('ADMIN', 'COORDINADOR', 'FACTURACION'), updateFacturaPaciente);
router.get('/:id', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION'), getPacienteById);
router.post('/', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'RECEPCION'), createPaciente);
router.put('/:id', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN', 'COORDINADOR', 'RECEPCION'), updatePaciente);
router.delete('/:id', requireEmpresaModule('moduloPacientes'), authorizeRoles('ADMIN'), deletePaciente);

export default router;
