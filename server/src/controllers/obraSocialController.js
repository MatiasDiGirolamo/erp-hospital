import prisma from '../config/database.js';
import { registrarAuditoria } from '../services/auditService.js';
import { buildEmpresaData, withEmpresaScope } from '../utils/tenant.js';

export const getAllObrasSociales = async (req, res) => {
  try {
    const { activa } = req.query;

    const where = withEmpresaScope(req, {});
    if (activa !== undefined) where.activa = activa === 'true';

    const obrasSociales = await prisma.obraSocial.findMany({
      where,
      include: {
        _count: {
          select: {
            pacientes: true
          }
        }
      },
      orderBy: { nombre: 'asc' }
    });

    res.json(obrasSociales);
  } catch (error) {
    console.error('Error al obtener obras sociales:', error);
    res.status(500).json({ error: 'Error al obtener obras sociales' });
  }
};

export const getObraSocialById = async (req, res) => {
  try {
    const { id } = req.params;

    const obraSocial = await prisma.obraSocial.findFirst({
      where: withEmpresaScope(req, { id }),
      include: {
        pacientes: {
          include: {
            paciente: {
              select: {
                id: true,
                nombre: true,
                apellido: true,
                dni: true,
                estado: true
              }
            }
          }
        }
      }
    });

    if (!obraSocial) {
      return res.status(404).json({ error: 'Obra social no encontrada' });
    }

    res.json(obraSocial);
  } catch (error) {
    console.error('Error al obtener obra social:', error);
    res.status(500).json({ error: 'Error al obtener obra social' });
  }
};

export const createObraSocial = async (req, res) => {
  try {
    const { nombre, codigo, telefono, email, direccion } = req.body;

    const existing = await prisma.obraSocial.findFirst({
      where: withEmpresaScope(req, {
        OR: [
          { nombre },
          ...(codigo ? [{ codigo }] : [])
        ]
      })
    });

    if (existing) {
      return res.status(400).json({ error: 'Ya existe una obra social con ese nombre o código' });
    }

    const obraSocial = await prisma.obraSocial.create({
      data: {
        ...buildEmpresaData(req),
        nombre,
        codigo,
        telefono,
        email,
        direccion
      }
    });

    await registrarAuditoria({
      req,
      accion: 'CREAR',
      recurso: 'OBRA_SOCIAL',
      recursoId: obraSocial.id,
      descripcion: `Se creo la obra social ${obraSocial.nombre}`,
      metadata: {
        codigo: obraSocial.codigo,
        activa: obraSocial.activa
      }
    });

    res.status(201).json({
      message: 'Obra social creada exitosamente',
      obraSocial
    });
  } catch (error) {
    console.error('Error al crear obra social:', error);
    res.status(500).json({ error: 'Error al crear obra social' });
  }
};

export const updateObraSocial = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, codigo, telefono, email, direccion, activa } = req.body;

    const obraSocialActual = await prisma.obraSocial.findFirst({
      where: withEmpresaScope(req, { id })
    });

    if (!obraSocialActual) {
      return res.status(404).json({ error: 'Obra social no encontrada' });
    }

    if (nombre || codigo) {
      const existing = await prisma.obraSocial.findFirst({
        where: withEmpresaScope(req, {
          OR: [
            ...(nombre ? [{ nombre }] : []),
            ...(codigo ? [{ codigo }] : [])
          ],
          NOT: { id }
        })
      });

      if (existing) {
        return res.status(400).json({ error: 'Ya existe una obra social con ese nombre o código' });
      }
    }

    const obraSocial = await prisma.obraSocial.update({
      where: { id },
      data: {
        nombre,
        codigo,
        telefono,
        email,
        direccion,
        activa
      }
    });

    await registrarAuditoria({
      req,
      accion: 'ACTUALIZAR',
      recurso: 'OBRA_SOCIAL',
      recursoId: obraSocial.id,
      descripcion: `Se actualizo la obra social ${obraSocial.nombre}`,
      metadata: {
        codigo: obraSocial.codigo,
        activa: obraSocial.activa
      }
    });

    res.json({
      message: 'Obra social actualizada exitosamente',
      obraSocial
    });
  } catch (error) {
    console.error('Error al actualizar obra social:', error);
    res.status(500).json({ error: 'Error al actualizar obra social' });
  }
};

export const deactivateObraSocial = async (req, res) => {
  try {
    const { id } = req.params;

    const obraSocialActual = await prisma.obraSocial.findFirst({
      where: withEmpresaScope(req, { id })
    });

    if (!obraSocialActual) {
      return res.status(404).json({ error: 'Obra social no encontrada' });
    }

    const obraSocial = await prisma.obraSocial.update({
      where: { id },
      data: { activa: false }
    });

    await registrarAuditoria({
      req,
      accion: 'DESACTIVAR',
      recurso: 'OBRA_SOCIAL',
      recursoId: obraSocial.id,
      descripcion: `Se desactivo la obra social ${obraSocial.nombre}`,
      metadata: {
        activa: obraSocial.activa
      }
    });

    res.json({
      message: 'Obra social desactivada exitosamente',
      obraSocial
    });
  } catch (error) {
    console.error('Error al desactivar obra social:', error);
    res.status(500).json({ error: 'Error al desactivar obra social' });
  }
};

export const asignarObraSocialPaciente = async (req, res) => {
  try {
    const { pacienteId, obraSocialId, numeroAfiliado, planCobertura } = req.body;

    const [paciente, obraSocial] = await Promise.all([
      prisma.paciente.findFirst({
        where: withEmpresaScope(req, { id: pacienteId }),
        select: { id: true }
      }),
      prisma.obraSocial.findFirst({
        where: withEmpresaScope(req, { id: obraSocialId }),
        select: { id: true }
      })
    ]);

    if (!paciente || !obraSocial) {
      return res.status(404).json({ error: 'Paciente u obra social no encontrados' });
    }

    const existing = await prisma.pacienteObraSocial.findFirst({
      where: withEmpresaScope(req, {
        pacienteId,
        obraSocialId
      })
    });

    if (existing) {
      return res.status(400).json({ error: 'El paciente ya tiene asignada esta obra social' });
    }

    const asignacion = await prisma.pacienteObraSocial.create({
      data: {
        ...buildEmpresaData(req),
        pacienteId,
        obraSocialId,
        numeroAfiliado,
        planCobertura
      },
      include: {
        obraSocial: true,
        paciente: {
          select: {
            nombre: true,
            apellido: true,
            dni: true
          }
        }
      }
    });

    await registrarAuditoria({
      req,
      accion: 'ASIGNAR',
      recurso: 'PACIENTE_OBRA_SOCIAL',
      recursoId: asignacion.id,
      descripcion: `Se asigno una obra social al paciente ${pacienteId}`,
      metadata: {
        pacienteId,
        obraSocialId,
        numeroAfiliado
      }
    });

    res.status(201).json({
      message: 'Obra social asignada al paciente exitosamente',
      asignacion
    });
  } catch (error) {
    console.error('Error al asignar obra social:', error);
    res.status(500).json({ error: 'Error al asignar obra social' });
  }
};

export const updateAsignacionObraSocial = async (req, res) => {
  try {
    const { id } = req.params;
    const { numeroAfiliado, planCobertura, vigente } = req.body;

    const asignacionActual = await prisma.pacienteObraSocial.findFirst({
      where: withEmpresaScope(req, { id })
    });

    if (!asignacionActual) {
      return res.status(404).json({ error: 'Asignación no encontrada' });
    }

    const asignacion = await prisma.pacienteObraSocial.update({
      where: { id },
      data: {
        numeroAfiliado,
        planCobertura,
        vigente
      },
      include: {
        obraSocial: true
      }
    });

    await registrarAuditoria({
      req,
      accion: 'ACTUALIZAR',
      recurso: 'PACIENTE_OBRA_SOCIAL',
      recursoId: asignacion.id,
      descripcion: `Se actualizo una asignacion de obra social ${asignacion.id}`,
      metadata: {
        pacienteId: asignacionActual.pacienteId,
        obraSocialId: asignacionActual.obraSocialId,
        vigente: asignacion.vigente
      }
    });

    res.json({
      message: 'Asignación actualizada exitosamente',
      asignacion
    });
  } catch (error) {
    console.error('Error al actualizar asignación:', error);
    res.status(500).json({ error: 'Error al actualizar asignación' });
  }
};

export const eliminarAsignacionObraSocial = async (req, res) => {
  try {
    const { id } = req.params;

    const asignacionActual = await prisma.pacienteObraSocial.findFirst({
      where: withEmpresaScope(req, { id })
    });

    if (!asignacionActual) {
      return res.status(404).json({ error: 'Asignación no encontrada' });
    }

    await prisma.pacienteObraSocial.delete({
      where: { id }
    });

    await registrarAuditoria({
      req,
      accion: 'ELIMINAR',
      recurso: 'PACIENTE_OBRA_SOCIAL',
      recursoId: asignacionActual.id,
      descripcion: `Se elimino la asignacion de obra social ${asignacionActual.id}`,
      metadata: {
        pacienteId: asignacionActual.pacienteId,
        obraSocialId: asignacionActual.obraSocialId
      }
    });

    res.json({ message: 'Asignación eliminada exitosamente' });
  } catch (error) {
    console.error('Error al eliminar asignación:', error);
    res.status(500).json({ error: 'Error al eliminar asignación' });
  }
};

