import prisma from '../config/database.js';
import { registrarAuditoria } from '../services/auditService.js';
import { buildEmpresaData, isSuperAdmin, withEmpresaScope } from '../utils/tenant.js';

const includeTurno = {
  paciente: {
    select: {
      id: true,
      nombre: true,
      apellido: true,
      dni: true,
      telefono: true
    }
  },
  profesional: {
    select: {
      id: true,
      nombre: true,
      apellido: true,
      email: true,
      especialidad: true
    }
  }
};

const buildTurnoPersonaLabel = (turno) => {
  if (turno.paciente) {
    return `${turno.paciente.nombre} ${turno.paciente.apellido}`;
  }

  const contacto = [turno.nombreContacto, turno.apellidoContacto].filter(Boolean).join(' ').trim();
  if (contacto) {
    return contacto;
  }

  return 'persona sin identificar';
};

const toDateOrNull = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const toInt = (value, fallback = 60) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const validarProfesional = async (req, profesionalId) => {
  if (!profesionalId) return true;

  const profesional = await prisma.user.findFirst({
    where: {
      id: profesionalId,
      role: 'DOCTOR',
      activo: true,
      ...(isSuperAdmin(req) ? {} : { empresaId: req.user.empresaId })
    }
  });

  return Boolean(profesional);
};

const validarPaciente = async (req, pacienteId) => {
  if (!pacienteId) return true;

  const paciente = await prisma.paciente.findFirst({
    where: withEmpresaScope(req, { id: pacienteId })
  });

  return Boolean(paciente);
};

export const getAllTurnos = async (req, res) => {
  try {
    const { fechaDesde, fechaHasta, estado, profesionalId, pacienteId } = req.query;
    const where = withEmpresaScope(req, {});

    if (req.user.role === 'DOCTOR') {
      where.profesionalId = req.user.id;
    } else if (profesionalId) {
      where.profesionalId = profesionalId;
    }

    if (pacienteId) where.pacienteId = pacienteId;
    if (estado) where.estado = estado;

    if (fechaDesde || fechaHasta) {
      where.fechaHora = {};
      if (fechaDesde) where.fechaHora.gte = new Date(fechaDesde);
      if (fechaHasta) {
        const endDate = new Date(fechaHasta);
        endDate.setHours(23, 59, 59, 999);
        where.fechaHora.lte = endDate;
      }
    }

    const turnos = await prisma.turno.findMany({
      where,
      include: includeTurno,
      orderBy: { fechaHora: 'asc' }
    });

    res.json(turnos);
  } catch (error) {
    console.error('Error al obtener turnos:', error);
    res.status(500).json({ error: 'Error al obtener turnos' });
  }
};

export const getTurnosResumen = async (req, res) => {
  try {
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    const where = withEmpresaScope(req, req.user.role === 'DOCTOR' ? { profesionalId: req.user.id } : {});

    const [total, hoy, confirmados, pendientes, ausentes] = await Promise.all([
      prisma.turno.count({ where }),
      prisma.turno.count({ where: { ...where, fechaHora: { gte: todayStart, lte: todayEnd } } }),
      prisma.turno.count({ where: { ...where, estado: 'CONFIRMADO' } }),
      prisma.turno.count({ where: { ...where, estado: 'PENDIENTE' } }),
      prisma.turno.count({ where: { ...where, estado: 'AUSENTE' } })
    ]);

    res.json({ total, hoy, confirmados, pendientes, ausentes });
  } catch (error) {
    console.error('Error al obtener resumen de turnos:', error);
    res.status(500).json({ error: 'Error al obtener resumen de turnos' });
  }
};

export const createTurno = async (req, res) => {
  try {
    const {
      pacienteId,
      profesionalId,
      tipoAsistente,
      nombreContacto,
      apellidoContacto,
      dniContacto,
      telefonoContacto,
      emailContacto,
      fechaHora,
      duracionMinutos,
      estado,
      tipoConsulta,
      motivo,
      observaciones
    } = req.body;

    const tipoAsistenteNormalizado = tipoAsistente || 'PACIENTE_EXISTENTE';

    if (!fechaHora) {
      return res.status(400).json({ error: 'Debes indicar fecha y hora del turno' });
    }

    const fechaTurno = toDateOrNull(fechaHora);
    if (!fechaTurno) {
      return res.status(400).json({ error: 'La fecha y hora del turno no es valida' });
    }

    if (!(await validarProfesional(req, profesionalId))) {
      return res.status(400).json({ error: 'El profesional asignado no es valido para esta empresa' });
    }

    if (tipoAsistenteNormalizado === 'PACIENTE_EXISTENTE' && !pacienteId) {
      return res.status(400).json({ error: 'Debes seleccionar un paciente o cambiar el turno a admision' });
    }

    if (tipoAsistenteNormalizado === 'ADMISION' && (!nombreContacto?.trim() || !apellidoContacto?.trim())) {
      return res.status(400).json({ error: 'Para un turno de admision debes indicar nombre y apellido de la persona' });
    }

    if (tipoAsistenteNormalizado === 'PACIENTE_EXISTENTE' && !(await validarPaciente(req, pacienteId))) {
      return res.status(400).json({ error: 'El paciente asignado no es valido para esta empresa' });
    }

    const turno = await prisma.turno.create({
      data: {
        ...buildEmpresaData(req),
        pacienteId: tipoAsistenteNormalizado === 'PACIENTE_EXISTENTE' ? pacienteId || null : null,
        profesionalId: profesionalId || null,
        tipoAsistente: tipoAsistenteNormalizado,
        nombreContacto: tipoAsistenteNormalizado === 'ADMISION' ? nombreContacto?.trim() || null : null,
        apellidoContacto: tipoAsistenteNormalizado === 'ADMISION' ? apellidoContacto?.trim() || null : null,
        dniContacto: tipoAsistenteNormalizado === 'ADMISION' ? dniContacto?.trim() || null : null,
        telefonoContacto: tipoAsistenteNormalizado === 'ADMISION' ? telefonoContacto?.trim() || null : null,
        emailContacto: tipoAsistenteNormalizado === 'ADMISION' ? emailContacto?.trim().toLowerCase() || null : null,
        fechaHora: fechaTurno,
        duracionMinutos: toInt(duracionMinutos),
        estado: estado || 'PENDIENTE',
        tipoConsulta,
        motivo,
        observaciones
      },
      include: includeTurno
    });

    await registrarAuditoria({
      req,
      accion: 'CREAR',
      recurso: 'TURNO',
      recursoId: turno.id,
      descripcion: `Se creo un turno para ${buildTurnoPersonaLabel(turno)}`,
      metadata: {
        fechaHora: turno.fechaHora,
        profesionalId: turno.profesionalId,
        pacienteId: turno.pacienteId,
        tipoAsistente: turno.tipoAsistente,
        estado: turno.estado
      }
    });

    res.status(201).json({ message: 'Turno creado exitosamente', turno });
  } catch (error) {
    console.error('Error al crear turno:', error);
    res.status(500).json({ error: 'Error al crear turno' });
  }
};

export const updateTurno = async (req, res) => {
  try {
    const { id } = req.params;
    const turnoActual = await prisma.turno.findFirst({
      where: withEmpresaScope(req, { id })
    });

    if (!turnoActual) {
      return res.status(404).json({ error: 'Turno no encontrado' });
    }

    if (req.user.role === 'DOCTOR' && turnoActual.profesionalId !== req.user.id) {
      return res.status(403).json({ error: 'No tienes acceso a este turno' });
    }

    const {
      pacienteId,
      profesionalId,
      tipoAsistente,
      nombreContacto,
      apellidoContacto,
      dniContacto,
      telefonoContacto,
      emailContacto,
      fechaHora,
      duracionMinutos,
      estado,
      tipoConsulta,
      motivo,
      observaciones
    } = req.body;

    if (req.user.role === 'DOCTOR') {
      const turno = await prisma.turno.update({
        where: { id },
        data: {
          estado,
          motivo,
          observaciones
        },
        include: includeTurno
      });

      await registrarAuditoria({
        req,
        accion: 'ACTUALIZAR',
        recurso: 'TURNO',
        recursoId: turno.id,
        descripcion: `El profesional actualizo el estado del turno ${turno.id}`,
        metadata: {
          estado: turno.estado
        }
      });

      return res.json({ message: 'Turno actualizado exitosamente', turno });
    }

    const tipoAsistenteNormalizado = tipoAsistente || turnoActual.tipoAsistente;

    if (profesionalId && !(await validarProfesional(req, profesionalId))) {
      return res.status(400).json({ error: 'El profesional asignado no es valido para esta empresa' });
    }

    if (tipoAsistenteNormalizado === 'PACIENTE_EXISTENTE' && !((pacienteId !== undefined ? pacienteId : turnoActual.pacienteId))) {
      return res.status(400).json({ error: 'Debes seleccionar un paciente o cambiar el turno a admision' });
    }

    if (tipoAsistenteNormalizado === 'ADMISION') {
      const nombreFinal = nombreContacto !== undefined ? nombreContacto : turnoActual.nombreContacto;
      const apellidoFinal = apellidoContacto !== undefined ? apellidoContacto : turnoActual.apellidoContacto;

      if (!nombreFinal?.trim() || !apellidoFinal?.trim()) {
        return res.status(400).json({ error: 'Para un turno de admision debes indicar nombre y apellido de la persona' });
      }
    }

    if (tipoAsistenteNormalizado === 'PACIENTE_EXISTENTE' && pacienteId && !(await validarPaciente(req, pacienteId))) {
      return res.status(400).json({ error: 'El paciente asignado no es valido para esta empresa' });
    }

    const turno = await prisma.turno.update({
      where: { id },
      data: {
        pacienteId: tipoAsistenteNormalizado === 'ADMISION'
          ? null
          : pacienteId === undefined ? undefined : pacienteId || null,
        profesionalId: profesionalId === undefined ? undefined : profesionalId || null,
        tipoAsistente: tipoAsistenteNormalizado,
        nombreContacto: tipoAsistenteNormalizado === 'ADMISION'
          ? nombreContacto === undefined ? turnoActual.nombreContacto : nombreContacto?.trim() || null
          : null,
        apellidoContacto: tipoAsistenteNormalizado === 'ADMISION'
          ? apellidoContacto === undefined ? turnoActual.apellidoContacto : apellidoContacto?.trim() || null
          : null,
        dniContacto: tipoAsistenteNormalizado === 'ADMISION'
          ? dniContacto === undefined ? turnoActual.dniContacto : dniContacto?.trim() || null
          : null,
        telefonoContacto: tipoAsistenteNormalizado === 'ADMISION'
          ? telefonoContacto === undefined ? turnoActual.telefonoContacto : telefonoContacto?.trim() || null
          : null,
        emailContacto: tipoAsistenteNormalizado === 'ADMISION'
          ? emailContacto === undefined ? turnoActual.emailContacto : emailContacto?.trim().toLowerCase() || null
          : null,
        fechaHora: fechaHora ? toDateOrNull(fechaHora) : undefined,
        duracionMinutos: duracionMinutos !== undefined ? toInt(duracionMinutos) : undefined,
        estado,
        tipoConsulta,
        motivo,
        observaciones
      },
      include: includeTurno
    });

    await registrarAuditoria({
      req,
      accion: 'ACTUALIZAR',
      recurso: 'TURNO',
      recursoId: turno.id,
      descripcion: `Se actualizo el turno ${turno.id}`,
      metadata: {
        fechaHora: turno.fechaHora,
        estado: turno.estado,
        profesionalId: turno.profesionalId,
        tipoAsistente: turno.tipoAsistente
      }
    });

    res.json({ message: 'Turno actualizado exitosamente', turno });
  } catch (error) {
    console.error('Error al actualizar turno:', error);
    res.status(500).json({ error: 'Error al actualizar turno' });
  }
};
