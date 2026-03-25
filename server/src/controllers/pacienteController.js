import prisma from '../config/database.js';
import { registrarAuditoria } from '../services/auditService.js';
import {
  construirDatosPaciente,
  includePacienteDetalle,
  prepararObrasSociales,
  toDateOrNull,
  toFloatOrNull,
  validarAccesoPaciente,
  validarIngresoPaciente
} from '../services/pacienteService.js';
import { buildEmpresaData, isSuperAdmin, withEmpresaScope } from '../utils/tenant.js';

const validarDoctor = async (req, doctorId) => {
  if (!doctorId) return true;

  const doctor = await prisma.user.findFirst({
    where: {
      id: doctorId,
      role: 'DOCTOR',
      activo: true,
      ...(isSuperAdmin(req) ? {} : { empresaId: req.user.empresaId })
    }
  });

  return Boolean(doctor);
};

const validarObrasSociales = async (req, obrasSociales) => {
  if (!obrasSociales || obrasSociales.length === 0) return true;

  const ids = obrasSociales.map((obraSocial) => obraSocial.obraSocialId);
  const total = await prisma.obraSocial.count({
    where: withEmpresaScope(req, {
      id: { in: ids },
      activa: true
    })
  });

  return total === ids.length;
};

export const getAllPacientes = async (req, res) => {
  try {
    const { doctorId, estado, search, tipoIngreso, moduloInstitucional } = req.query;

    const where = withEmpresaScope(req, {});

    if (req.user.role === 'DOCTOR') {
      where.doctorId = req.user.id;
    } else if (doctorId) {
      where.doctorId = doctorId;
    }

    if (estado) where.estado = estado;
    if (tipoIngreso) where.tipoIngreso = tipoIngreso;
    if (moduloInstitucional) where.moduloInstitucional = moduloInstitucional;

    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { apellido: { contains: search, mode: 'insensitive' } },
        { dni: { contains: search } }
      ];
    }

    const pacientes = await prisma.paciente.findMany({
      where,
      include: {
        doctor: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            especialidad: true
          }
        },
        obrasSociales: {
          include: {
            obraSocial: true
          }
        },
        planes: {
          where: {
            estadoPago: { in: ['PENDIENTE', 'POR_VENCER', 'VENCIDO'] }
          },
          orderBy: { fechaVencimiento: 'asc' },
          take: 1
        },
        facturas: {
          orderBy: { periodoInicio: 'desc' },
          take: 1
        },
        _count: {
          select: {
            historiasClinicas: true,
            planes: true,
            facturas: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(pacientes);
  } catch (error) {
    console.error('Error al obtener pacientes:', error);
    res.status(500).json({ error: 'Error al obtener pacientes' });
  }
};

export const getPacienteById = async (req, res) => {
  try {
    const { id } = req.params;

    const paciente = await prisma.paciente.findFirst({
      where: withEmpresaScope(req, { id }),
      include: includePacienteDetalle
    });

    if (!paciente) {
      return res.status(404).json({ error: 'Paciente no encontrado' });
    }

    if (!validarAccesoPaciente(req.user, paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a este paciente' });
    }

    res.json(paciente);
  } catch (error) {
    console.error('Error al obtener paciente:', error);
    res.status(500).json({ error: 'Error al obtener paciente' });
  }
};

export const createPaciente = async (req, res) => {
  try {
    const obrasSociales = prepararObrasSociales(req.body.obrasSociales);

    const existingPaciente = await prisma.paciente.findFirst({
      where: withEmpresaScope(req, { dni: req.body.dni })
    });

    if (existingPaciente) {
      return res.status(400).json({ error: 'Ya existe un paciente con ese DNI en esta empresa' });
    }

    if (!(await validarDoctor(req, req.body.doctorId))) {
      return res.status(400).json({ error: 'El doctor asignado no pertenece a esta empresa' });
    }

    if (!(await validarObrasSociales(req, obrasSociales))) {
      return res.status(400).json({ error: 'Una o más obras sociales no pertenecen a esta empresa' });
    }

    const fechaReferencia = req.body.fechaIngreso ? new Date(req.body.fechaIngreso) : new Date();
    const payload = construirDatosPaciente({ body: req.body, fechaReferencia });

    const errorValidacion = validarIngresoPaciente({
      tipoIngreso: payload.tipoIngreso,
      montoIngreso: payload.montoIngreso,
      fechaVencimientoIngreso: payload.fechaVencimientoIngreso,
      obrasSociales
    });

    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    if (payload.tipoIngreso !== 'PRIVADO') {
      payload.actualizacionIndecActiva = false;
      payload.ultimaActualizacionIndec = null;
      payload.proximaActualizacionIndec = null;
    }

    const empresaData = buildEmpresaData(req);

    const paciente = await prisma.paciente.create({
      data: {
        ...empresaData,
        ...payload,
        obrasSociales: obrasSociales && obrasSociales.length > 0
          ? {
              create: obrasSociales.map((obraSocial) => ({
                ...obraSocial,
                ...empresaData
              }))
            }
          : undefined
      },
      include: {
        doctor: {
          select: {
            nombre: true,
            apellido: true
          }
        },
        obrasSociales: {
          include: {
            obraSocial: true
          }
        }
      }
    });

    await registrarAuditoria({
      req,
      accion: 'CREAR',
      recurso: 'PACIENTE',
      recursoId: paciente.id,
      descripcion: `Se creo el paciente ${paciente.nombre} ${paciente.apellido}`,
      metadata: {
        doctorId: paciente.doctorId,
        tipoIngreso: paciente.tipoIngreso,
        moduloInstitucional: paciente.moduloInstitucional
      }
    });

    res.status(201).json({
      message: 'Paciente creado exitosamente',
      paciente
    });
  } catch (error) {
    console.error('Error al crear paciente:', error);
    res.status(500).json({ error: 'Error al crear paciente' });
  }
};

export const updatePaciente = async (req, res) => {
  try {
    const { id } = req.params;
    const obrasSociales = prepararObrasSociales(req.body.obrasSociales);

    const pacienteActual = await prisma.paciente.findFirst({
      where: withEmpresaScope(req, { id }),
      select: {
        id: true,
        empresaId: true,
        doctorId: true,
        tipoIngreso: true,
        montoIngreso: true,
        fechaVencimientoIngreso: true
      }
    });

    if (!pacienteActual) {
      return res.status(404).json({ error: 'Paciente no encontrado' });
    }

    if (!validarAccesoPaciente(req.user, pacienteActual)) {
      return res.status(403).json({ error: 'No tienes acceso a este paciente' });
    }

    if (req.body.dni) {
      const duplicate = await prisma.paciente.findFirst({
        where: withEmpresaScope(req, {
          dni: req.body.dni,
          NOT: { id }
        })
      });

      if (duplicate) {
        return res.status(400).json({ error: 'Ya existe un paciente con ese DNI en esta empresa' });
      }
    }

    if (req.body.doctorId && !(await validarDoctor(req, req.body.doctorId))) {
      return res.status(400).json({ error: 'El doctor asignado no pertenece a esta empresa' });
    }

    if (obrasSociales && !(await validarObrasSociales(req, obrasSociales))) {
      return res.status(400).json({ error: 'Una o más obras sociales no pertenecen a esta empresa' });
    }

    const payload = construirDatosPaciente({
      body: req.body,
      fechaReferencia: new Date(),
      isUpdate: true
    });

    const tipoIngresoFinal = payload.tipoIngreso || pacienteActual.tipoIngreso;
    const montoIngresoFinal = payload.montoIngreso ?? pacienteActual.montoIngreso;
    const fechaVencimientoFinal = payload.fechaVencimientoIngreso ?? pacienteActual.fechaVencimientoIngreso;

    const errorValidacion = validarIngresoPaciente({
      tipoIngreso: tipoIngresoFinal,
      montoIngreso: montoIngresoFinal,
      fechaVencimientoIngreso: fechaVencimientoFinal,
      obrasSociales: obrasSociales ?? undefined
    });

    if (errorValidacion && tipoIngresoFinal === 'PRIVADO') {
      return res.status(400).json({ error: errorValidacion });
    }

    if (tipoIngresoFinal !== 'PRIVADO') {
      payload.montoIngreso = null;
      payload.fechaVencimientoIngreso = null;
      payload.actualizacionIndecActiva = false;
      payload.ultimaActualizacionIndec = null;
      payload.proximaActualizacionIndec = null;
    }

    if (obrasSociales && tipoIngresoFinal === 'OBRA_SOCIAL' && obrasSociales.length === 0) {
      return res.status(400).json({ error: 'Para ingreso por obra social debes asignar al menos una obra social' });
    }

    const empresaData = buildEmpresaData(req);

    const paciente = await prisma.paciente.update({
      where: { id },
      data: {
        ...payload,
        obrasSociales: obrasSociales
          ? {
              deleteMany: {},
              create: obrasSociales.map((obraSocial) => ({
                ...obraSocial,
                ...empresaData
              }))
            }
          : undefined
      },
      include: {
        doctor: {
          select: {
            nombre: true,
            apellido: true
          }
        },
        obrasSociales: {
          include: {
            obraSocial: true
          }
        }
      }
    });

    await registrarAuditoria({
      req,
      accion: 'ACTUALIZAR',
      recurso: 'PACIENTE',
      recursoId: paciente.id,
      descripcion: `Se actualizo el paciente ${paciente.nombre} ${paciente.apellido}`,
      metadata: {
        doctorId: paciente.doctorId,
        estado: paciente.estado,
        tipoIngreso: paciente.tipoIngreso
      }
    });

    res.json({
      message: 'Paciente actualizado exitosamente',
      paciente
    });
  } catch (error) {
    console.error('Error al actualizar paciente:', error);
    res.status(500).json({ error: 'Error al actualizar paciente' });
  }
};

export const deletePaciente = async (req, res) => {
  try {
    const { id } = req.params;

    const pacienteActual = await prisma.paciente.findFirst({
      where: withEmpresaScope(req, { id }),
      select: {
        id: true
      }
    });

    if (!pacienteActual) {
      return res.status(404).json({ error: 'Paciente no encontrado' });
    }

    const paciente = await prisma.paciente.update({
      where: { id },
      data: { estado: 'SUSPENDIDO' }
    });

    await registrarAuditoria({
      req,
      accion: 'SUSPENDER',
      recurso: 'PACIENTE',
      recursoId: paciente.id,
      descripcion: `Se suspendio el paciente ${paciente.id}`,
      metadata: {
        estado: paciente.estado
      }
    });

    res.json({
      message: 'Paciente suspendido exitosamente',
      paciente
    });
  } catch (error) {
    console.error('Error al eliminar paciente:', error);
    res.status(500).json({ error: 'Error al eliminar paciente' });
  }
};

export const getPacientesStats = async (req, res) => {
  try {
    const where = withEmpresaScope(req, req.user.role === 'DOCTOR' ? { doctorId: req.user.id } : {});

    const [
      totalPacientes,
      pacientesActivos,
      pacientesAlta,
      porEstado,
      porTipoIngreso,
      porModulo
    ] = await Promise.all([
      prisma.paciente.count({ where }),
      prisma.paciente.count({ where: { ...where, estado: 'ACTIVO' } }),
      prisma.paciente.count({ where: { ...where, estado: 'ALTA_MEDICA' } }),
      prisma.paciente.groupBy({ by: ['estado'], where, _count: true }),
      prisma.paciente.groupBy({ by: ['tipoIngreso'], where, _count: true }),
      prisma.paciente.groupBy({ by: ['moduloInstitucional'], where, _count: true })
    ]);

    res.json({
      totalPacientes,
      pacientesActivos,
      pacientesAlta,
      porEstado,
      porTipoIngreso,
      porModulo
    });
  } catch (error) {
    console.error('Error al obtener estadisticas:', error);
    res.status(500).json({ error: 'Error al obtener estadisticas' });
  }
};

export const getFacturasByPaciente = async (req, res) => {
  try {
    const { id } = req.params;

    const paciente = await prisma.paciente.findFirst({
      where: withEmpresaScope(req, { id }),
      select: {
        id: true,
        empresaId: true,
        doctorId: true
      }
    });

    if (!paciente) {
      return res.status(404).json({ error: 'Paciente no encontrado' });
    }

    if (!validarAccesoPaciente(req.user, paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a este paciente' });
    }

    const facturas = await prisma.factura.findMany({
      where: withEmpresaScope(req, { pacienteId: id }),
      orderBy: [{ periodoInicio: 'desc' }, { createdAt: 'desc' }]
    });

    res.json(facturas);
  } catch (error) {
    console.error('Error al obtener facturas:', error);
    res.status(500).json({ error: 'Error al obtener facturas' });
  }
};

export const createFacturaPaciente = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      numeroFactura,
      periodoInicio,
      periodoFin,
      fechaEmision,
      fechaVencimiento,
      monto,
      estado,
      observaciones
    } = req.body;

    if (!periodoInicio || !periodoFin) {
      return res.status(400).json({ error: 'Debes indicar periodo de inicio y fin' });
    }

    const montoNumerico = toFloatOrNull(monto);
    if (montoNumerico === null || montoNumerico <= 0) {
      return res.status(400).json({ error: 'El monto de la factura debe ser mayor a cero' });
    }

    const paciente = await prisma.paciente.findFirst({
      where: withEmpresaScope(req, { id }),
      select: {
        id: true,
        empresaId: true,
        doctorId: true
      }
    });

    if (!paciente) {
      return res.status(404).json({ error: 'Paciente no encontrado' });
    }

    if (!validarAccesoPaciente(req.user, paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a este paciente' });
    }

    const factura = await prisma.factura.create({
      data: {
        ...buildEmpresaData(req),
        pacienteId: id,
        numeroFactura,
        periodoInicio: new Date(periodoInicio),
        periodoFin: new Date(periodoFin),
        fechaEmision: fechaEmision ? new Date(fechaEmision) : new Date(),
        fechaVencimiento: toDateOrNull(fechaVencimiento),
        monto: montoNumerico,
        estado: estado || 'PENDIENTE',
        observaciones
      }
    });

    await registrarAuditoria({
      req,
      accion: 'CREAR',
      recurso: 'FACTURA',
      recursoId: factura.id,
      descripcion: `Se registro una factura para el paciente ${id}`,
      metadata: {
        pacienteId: id,
        monto: factura.monto,
        estado: factura.estado
      }
    });

    res.status(201).json({
      message: 'Factura registrada exitosamente',
      factura
    });
  } catch (error) {
    console.error('Error al crear factura:', error);
    res.status(500).json({ error: 'Error al crear factura' });
  }
};

export const updateFacturaPaciente = async (req, res) => {
  try {
    const { facturaId } = req.params;
    const {
      numeroFactura,
      periodoInicio,
      periodoFin,
      fechaEmision,
      fechaVencimiento,
      monto,
      estado,
      observaciones
    } = req.body;

    const facturaActual = await prisma.factura.findFirst({
      where: withEmpresaScope(req, { id: facturaId }),
      include: {
        paciente: {
          select: {
            empresaId: true,
            doctorId: true
          }
        }
      }
    });

    if (!facturaActual) {
      return res.status(404).json({ error: 'Factura no encontrada' });
    }

    if (!validarAccesoPaciente(req.user, facturaActual.paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a esta factura' });
    }

    const montoNumerico = toFloatOrNull(monto);

    const factura = await prisma.factura.update({
      where: { id: facturaId },
      data: {
        numeroFactura,
        periodoInicio: periodoInicio ? new Date(periodoInicio) : undefined,
        periodoFin: periodoFin ? new Date(periodoFin) : undefined,
        fechaEmision: fechaEmision ? new Date(fechaEmision) : undefined,
        fechaVencimiento: fechaVencimiento === null ? null : toDateOrNull(fechaVencimiento) || undefined,
        monto: montoNumerico === null ? undefined : montoNumerico,
        estado,
        observaciones
      }
    });

    await registrarAuditoria({
      req,
      accion: 'ACTUALIZAR',
      recurso: 'FACTURA',
      recursoId: factura.id,
      descripcion: `Se actualizo la factura ${factura.id}`,
      metadata: {
        pacienteId: facturaActual.pacienteId,
        monto: factura.monto,
        estado: factura.estado
      }
    });

    res.json({
      message: 'Factura actualizada exitosamente',
      factura
    });
  } catch (error) {
    console.error('Error al actualizar factura:', error);
    res.status(500).json({ error: 'Error al actualizar factura' });
  }
};
