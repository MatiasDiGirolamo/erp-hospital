import express from 'express';
import {
  getAllUsers,
  getUserById,
  updateUser,
  deactivateUser,
  getDoctores
} from '../controllers/userController.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// Obtener doctores (accesible por todos los autenticados)
router.get('/doctores', getDoctores);

// Rutas solo para ADMIN
router.get('/', authorizeRoles('ADMIN'), getAllUsers);
router.get('/:id', authorizeRoles('ADMIN'), getUserById);
router.put('/:id', authorizeRoles('ADMIN'), updateUser);
router.delete('/:id', authorizeRoles('ADMIN'), deactivateUser);

export default router;
