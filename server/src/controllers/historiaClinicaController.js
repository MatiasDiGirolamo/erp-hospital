import prisma from '../config/database.js';
import { registrarAuditoria } from '../services/auditService.js';
import { buildEmpresaData, ensureEmpresaAccess, withEmpresaScope } from '../utils/tenant.js';
import { createHistoriaClinicaPdf } from '../services/pdfService.js';

const ALLOWED_ATTACHMENT_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_ATTACHMENTS = 5;

const canAccessHistoria = (req, paciente) => {
  if (!ensureEmpresaAccess(req, paciente.empresaId)) return false;
  if (req.user.role === 'DOCTOR' && paciente.doctorId !== req.user.id) return false;
  return true;
};

const includeHistoria = {
  doctor: {
    select: {
      nombre: true,
      apellido: true,
      especialidad: true
    }
  },
  paciente: {
    select: {
      id: true,
      nombre: true,
      apellido: true,
      dni: true,
      doctorId: true,
      empresaId: true
    }
  },
  adjuntos: {
    orderBy: { createdAt: 'asc' }
  }
};

const sanitizeAdjuntos = (adjuntos) => {
  if (adjuntos === undefined) return undefined;
  if (!Array.isArray(adjuntos)) {
    throw new Error('Los adjuntos deben enviarse como una lista');
  }

  if (adjuntos.length > MAX_ATTACHMENTS) {
    throw new Error(`Solo se permiten hasta ${MAX_ATTACHMENTS} adjuntos por historia clinica`);
  }

  return adjuntos.map((adjunto, index) => {
    if (!adjunto || typeof adjunto !== 'object') {
      throw new Error(`El adjunto ${index + 1} es invalido`);
    }

    const nombreArchivo = String(adjunto.nombreArchivo || '').trim();
    const mimeType = String(adjunto.mimeType || '').trim().toLowerCase();
    const dataUrl = String(adjunto.dataUrl || '').trim();
    const tamanoBytes = Number(adjunto.tamanoBytes || 0);

    if (!nombreArchivo) {
      throw new Error(`El adjunto ${index + 1} debe tener nombre de archivo`);
    }

    if (!ALLOWED_ATTACHMENT_TYPES.includes(mimeType)) {
      throw new Error('Solo se permiten archivos PDF, PNG o JPG');
    }

    if (!Number.isFinite(tamanoBytes) || tamanoBytes <= 0 || tamanoBytes > MAX_ATTACHMENT_SIZE_BYTES) {
      throw new Error('Cada adjunto debe pesar entre 1 byte y 5 MB');
    }

    const dataUrlRegex = /^data:(application\/pdf|image\/png|image\/jpeg);base64,/i;
    if (!dataUrlRegex.test(dataUrl)) {
      throw new Error('Formato de adjunto invalido');
    }

    const base64Payload = dataUrl.split(',')[1] || '';
    const decodedSize = Buffer.byteLength(base64Payload, 'base64');
    if (!decodedSize || decodedSize > MAX_ATTACHMENT_SIZE_BYTES) {
      throw new Error('El contenido del adjunto no es valido o supera 5 MB');
    }

    return {
      nombreArchivo: nombreArchivo.slice(0, 180),
      mimeType,
      tamanoBytes,
      dataUrl
    };
  });
};

export const getHistoriasByPaciente = async (req, res) => {
  try {
    const { pacienteId } = req.params;

    const paciente = await prisma.paciente.findFirst({
      where: withEmpresaScope(req, { id: pacienteId }),
      select: {
        id: true,
        empresaId: true,
        doctorId: true
      }
    });

    if (!paciente) {
      return res.status(404).json({ error: 'Paciente no encontrado' });
    }

    if (!canAccessHistoria(req, paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a las historias de este paciente' });
    }

    const historias = await prisma.historiaClinica.findMany({
      where: withEmpresaScope(req, { pacienteId }),
      include: includeHistoria,
      orderBy: { fecha: 'desc' }
    });

    res.json(historias);
  } catch (error) {
    console.error('Error al obtener historias clinicas:', error);
    res.status(500).json({ error: 'Error al obtener historias clinicas' });
  }
};

export const getHistoriaById = async (req, res) => {
  try {
    const { id } = req.params;

    const historia = await prisma.historiaClinica.findFirst({
      where: withEmpresaScope(req, { id }),
      include: includeHistoria
    });

    if (!historia) {
      return res.status(404).json({ error: 'Historia clinica no encontrada' });
    }

    if (!canAccessHistoria(req, historia.paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a esta historia clinica' });
    }

    res.json(historia);
  } catch (error) {
    console.error('Error al obtener historia clinica:', error);
    res.status(500).json({ error: 'Error al obtener historia clinica' });
  }
};

export const createHistoriaClinica = async (req, res) => {
  try {
    const {
      pacienteId,
      contenido,
      diagnostico,
      tratamiento,
      observaciones,
      adjuntos
    } = req.body;

    const paciente = await prisma.paciente.findFirst({
      where: withEmpresaScope(req, { id: pacienteId }),
      select: {
        id: true,
        empresaId: true,
        doctorId: true,
        nombre: true,
        apellido: true,
        dni: true
      }
    });

    if (!paciente) {
      return res.status(404).json({ error: 'Paciente no encontrado' });
    }

    if (!canAccessHistoria(req, paciente)) {
      return res.status(403).json({ error: 'No puedes crear historias para este paciente' });
    }

    const adjuntosSanitizados = sanitizeAdjuntos(adjuntos);
    const empresaData = buildEmpresaData(req);

    const historia = await prisma.historiaClinica.create({
      data: {
        ...empresaData,
        pacienteId,
        doctorId: req.user.id,
        contenido,
        diagnostico,
        tratamiento,
        observaciones,
        adjuntos: adjuntosSanitizados && adjuntosSanitizados.length > 0
          ? {
              create: adjuntosSanitizados.map((adjunto) => ({
                ...empresaData,
                ...adjunto
              }))
            }
          : undefined
      },
      include: includeHistoria
    });

    await registrarAuditoria({
      req,
      accion: 'CREAR',
      recurso: 'HISTORIA_CLINICA',
      recursoId: historia.id,
      descripcion: `Se creo una historia clinica para ${paciente.nombre} ${paciente.apellido}`,
      metadata: {
        pacienteId,
        adjuntos: historia.adjuntos.length
      }
    });

    res.status(201).json({
      message: 'Historia clinica creada exitosamente',
      historia
    });
  } catch (error) {
    console.error('Error al crear historia clinica:', error);
    const status = error.message?.includes('adjunto') || error.message?.includes('archivos') ? 400 : 500;
    res.status(status).json({ error: error.message || 'Error al crear historia clinica' });
  }
};

export const updateHistoriaClinica = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      contenido,
      diagnostico,
      tratamiento,
      observaciones,
      adjuntos
    } = req.body;

    const historiaExistente = await prisma.historiaClinica.findFirst({
      where: withEmpresaScope(req, { id }),
      include: {
        paciente: {
          select: {
            empresaId: true,
            doctorId: true,
            nombre: true,
            apellido: true
          }
        }
      }
    });

    if (!historiaExistente) {
      return res.status(404).json({ error: 'Historia clinica no encontrada' });
    }

    if (!canAccessHistoria(req, historiaExistente.paciente)) {
      return res.status(403).json({ error: 'No puedes editar esta historia clinica' });
    }

    const adjuntosSanitizados = sanitizeAdjuntos(adjuntos);
    const empresaData = buildEmpresaData(req);

    const historia = await prisma.historiaClinica.update({
      where: { id },
      data: {
        contenido,
        diagnostico,
        tratamiento,
        observaciones,
        adjuntos: adjuntosSanitizados
          ? {
              deleteMany: {},
              create: adjuntosSanitizados.map((adjunto) => ({
                ...empresaData,
                ...adjunto
              }))
            }
          : undefined
      },
      include: includeHistoria
    });

    await registrarAuditoria({
      req,
      accion: 'ACTUALIZAR',
      recurso: 'HISTORIA_CLINICA',
      recursoId: historia.id,
      descripcion: `Se actualizo una historia clinica de ${historiaExistente.paciente.nombre} ${historiaExistente.paciente.apellido}`,
      metadata: {
        pacienteId: historia.pacienteId,
        adjuntos: historia.adjuntos.length
      }
    });

    res.json({
      message: 'Historia clinica actualizada exitosamente',
      historia
    });
  } catch (error) {
    console.error('Error al actualizar historia clinica:', error);
    const status = error.message?.includes('adjunto') || error.message?.includes('archivos') ? 400 : 500;
    res.status(status).json({ error: error.message || 'Error al actualizar historia clinica' });
  }
};

export const deleteHistoriaClinica = async (req, res) => {
  try {
    const { id } = req.params;

    const historia = await prisma.historiaClinica.findFirst({
      where: withEmpresaScope(req, { id }),
      include: {
        paciente: {
          select: {
            nombre: true,
            apellido: true
          }
        }
      }
    });

    if (!historia) {
      return res.status(404).json({ error: 'Historia clinica no encontrada' });
    }

    if (req.user.role !== 'ADMIN' && req.user.role !== 'SUPERADMIN') {
      return res.status(403).json({ error: 'Solo administradores pueden eliminar historias clinicas' });
    }

    await prisma.historiaClinica.delete({
      where: { id }
    });

    await registrarAuditoria({
      req,
      accion: 'ELIMINAR',
      recurso: 'HISTORIA_CLINICA',
      recursoId: historia.id,
      descripcion: `Se elimino una historia clinica de ${historia.paciente.nombre} ${historia.paciente.apellido}`
    });

    res.json({ message: 'Historia clinica eliminada exitosamente' });
  } catch (error) {
    console.error('Error al eliminar historia clinica:', error);
    res.status(500).json({ error: 'Error al eliminar historia clinica' });
  }
};

export const exportHistoriaClinicaPdf = async (req, res) => {
  try {
    const { id } = req.params;

    const historia = await prisma.historiaClinica.findFirst({
      where: withEmpresaScope(req, { id }),
      include: {
        ...includeHistoria,
        paciente: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            dni: true,
            doctorId: true,
            empresaId: true,
            empresa: {
              select: {
                nombre: true,
                nombreAplicacion: true,
                razonSocial: true,
                cuit: true,
                telefono: true,
                email: true,
                pieReportes: true
              }
            }
          }
        }
      }
    });

    if (!historia) {
      return res.status(404).json({ error: 'Historia clinica no encontrada' });
    }

    if (!canAccessHistoria(req, historia.paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a esta historia clinica' });
    }

    const fileNamePaciente = `${historia.paciente.nombre || 'paciente'}-${historia.paciente.apellido || ''}`
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-+|-+$/g, '');
    const fileName = `historia-clinica-${fileNamePaciente || 'paciente'}-${String(historia.fecha).slice(0, 10)}.pdf`;

    await registrarAuditoria({
      req,
      accion: 'EXPORTAR',
      recurso: 'HISTORIA_CLINICA',
      recursoId: historia.id,
      descripcion: `Se exporto en PDF una historia clinica de ${historia.paciente.nombre} ${historia.paciente.apellido}`
    });

    const doc = createHistoriaClinicaPdf({
      empresa: historia.paciente.empresa,
      historia
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);

    doc.pipe(res);
    doc.end();
  } catch (error) {
    console.error('Error al exportar historia clinica en PDF:', error);
    res.status(500).json({ error: 'Error al exportar historia clinica en PDF' });
  }
};
