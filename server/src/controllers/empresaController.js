import bcrypt from 'bcrypt';
import prisma from '../config/database.js';
import { registrarAuditoria } from '../services/auditService.js';
import {
  addOneMonth,
  empresaInclude,
  empresaWhereByAccess,
  enrichEmpresa,
  isValidationError,
  sanitizeDatosInstitucionales,
  sanitizeDateValue,
  sanitizeFaviconDataUrl,
  sanitizeLogoDataUrl,
  sanitizeModuleConfig,
  sanitizeMoraConfig,
  sanitizeNombreAplicacion,
  sanitizeNonNegativeNumber,
  sanitizePortadaLoginDataUrl,
  sanitizeColorPrimario,
  sanitizePricingConfig,
  sanitizeTextoBreve
} from '../services/empresaService.js';
import {
  buildPlanPresetPayload,
  COMMERCIAL_PLAN_PRESETS,
  getModulePricing,
  getTotalMensualEmpresa
} from '../utils/billing.js';

export const getEmpresas = async (req, res) => {
  try {
    const empresas = await prisma.empresa.findMany({
      where: empresaWhereByAccess(req.user, {}),
      include: empresaInclude,
      orderBy: { createdAt: 'desc' }
    });

    res.json(empresas.map(enrichEmpresa));
  } catch (error) {
    console.error('Error al obtener empresas:', error);
    res.status(500).json({ error: 'Error al obtener empresas' });
  }
};

export const getEmpresaBrandingBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const empresa = await prisma.empresa.findUnique({
      where: { slug },
      select: {
        nombre: true,
        nombreAplicacion: true,
        logoDataUrl: true,
        faviconDataUrl: true,
        portadaLoginDataUrl: true,
        colorPrimario: true,
        loginTitulo: true,
        loginSubtitulo: true,
        slug: true,
        activa: true
      }
    });

    if (!empresa || !empresa.activa) {
      return res.status(404).json({ error: 'Empresa no encontrada' });
    }

    res.json(empresa);
  } catch (error) {
    console.error('Error al obtener branding por slug:', error);
    res.status(500).json({ error: 'Error al obtener branding por slug' });
  }
};

export const getEmpresaById = async (req, res) => {
  try {
    const { id } = req.params;

    const empresa = await prisma.empresa.findFirst({
      where: empresaWhereByAccess(req.user, { id }),
      include: empresaInclude
    });

    if (!empresa) {
      return res.status(404).json({ error: 'Empresa no encontrada' });
    }

    res.json(enrichEmpresa(empresa));
  } catch (error) {
    console.error('Error al obtener empresa:', error);
    res.status(500).json({ error: 'Error al obtener empresa' });
  }
};

export const getMyEmpresa = async (req, res) => {
  try {
    if (!req.user?.empresaId) {
      return res.status(404).json({ error: 'El usuario no tiene empresa asignada' });
    }

    const empresa = await prisma.empresa.findFirst({
      where: empresaWhereByAccess(req.user, {}),
      include: empresaInclude
    });

    if (!empresa) {
      return res.status(404).json({ error: 'Empresa no encontrada' });
    }

    res.json(enrichEmpresa(empresa));
  } catch (error) {
    console.error('Error al obtener la empresa actual:', error);
    res.status(500).json({ error: 'Error al obtener la empresa actual' });
  }
};

export const createEmpresa = async (req, res) => {
  try {
    const {
      nombre,
      slug,
      nombreAplicacion,
      logoDataUrl,
      faviconDataUrl,
      portadaLoginDataUrl,
      colorPrimario,
      loginTitulo,
      loginSubtitulo,
      cuit,
      email,
      telefono,
      direccion,
      razonSocial,
      planComercial,
      abonoBaseMensual,
      precioModuloPacientes,
      precioModuloFacturacion,
      precioModuloGastos,
      precioModuloAuditoria,
      precioModuloBranding,
      precioModuloReportes,
      precioModuloAgenda,
      precioModuloCaja,
      ultimoMontoCobrado,
      ultimoPagoAbono,
      proximoVencimientoAbono,
      observacionesComerciales,
      suspensionAutomaticaMora,
      diasGraciaMora,
      adminNombre,
      adminApellido,
      adminEmail,
      adminPassword
    } = req.body;

    const existing = await prisma.empresa.findFirst({
      where: {
        OR: [
          { slug },
          ...(cuit ? [{ cuit }] : [])
        ]
      }
    });

    if (existing) {
      return res.status(400).json({ error: 'Ya existe una empresa con ese slug o CUIT' });
    }

    if ((adminNombre || adminApellido || adminEmail || adminPassword)
      && (!adminNombre || !adminApellido || !adminEmail || !adminPassword)) {
      return res.status(400).json({
        error: 'Para crear el admin inicial debes completar nombre, apellido, email y contrasena'
      });
    }

    if (adminPassword && adminPassword.length < 8) {
      return res.status(400).json({ error: 'La contrasena del admin inicial debe tener al menos 8 caracteres' });
    }

    const pricingConfig = sanitizePricingConfig({
      planComercial,
      abonoBaseMensual,
      precioModuloPacientes,
      precioModuloFacturacion,
      precioModuloGastos,
      precioModuloAuditoria,
      precioModuloBranding,
      precioModuloReportes,
      precioModuloAgenda,
      precioModuloCaja,
      ultimoMontoCobrado,
      ultimoPagoAbono,
      proximoVencimientoAbono,
      observacionesComerciales
    });
    const moraConfig = sanitizeMoraConfig({
      suspensionAutomaticaMora,
      diasGraciaMora
    });
    const presetPayload = buildPlanPresetPayload(pricingConfig.planComercial);

    const empresa = await prisma.$transaction(async (tx) => {
      const nuevaEmpresa = await tx.empresa.create({
        data: {
          nombre,
          slug,
          nombreAplicacion: sanitizeNombreAplicacion(nombreAplicacion, nombre),
          logoDataUrl: sanitizeLogoDataUrl(logoDataUrl),
          faviconDataUrl: sanitizeFaviconDataUrl(faviconDataUrl),
          portadaLoginDataUrl: sanitizePortadaLoginDataUrl(portadaLoginDataUrl),
          colorPrimario: sanitizeColorPrimario(colorPrimario),
          loginTitulo: sanitizeTextoBreve(loginTitulo, 'titulo del login', 120, null),
          loginSubtitulo: sanitizeTextoBreve(loginSubtitulo, 'subtitulo del login', 240, null),
          ...sanitizeDatosInstitucionales({
            razonSocial,
            cuit,
            email,
            telefono,
            direccion
          }),
          ...(presetPayload || {}),
          ...pricingConfig,
          ...moraConfig
        }
      });

      if (adminEmail) {
        const existingAdmin = await tx.user.findUnique({
          where: { email: adminEmail }
        });

        if (existingAdmin) {
          throw new Error('El email del admin inicial ya existe en la plataforma');
        }

        const passwordHash = await bcrypt.hash(adminPassword, 10);

        await tx.user.create({
          data: {
            empresaId: nuevaEmpresa.id,
            email: adminEmail,
            password: passwordHash,
            nombre: adminNombre,
            apellido: adminApellido,
            role: 'ADMIN',
            activo: true
          }
        });
      }

      return tx.empresa.findUnique({
        where: { id: nuevaEmpresa.id },
        include: empresaInclude
      });
    });

    await registrarAuditoria({
      req,
      accion: 'CREAR',
      recurso: 'EMPRESA',
      recursoId: empresa.id,
      descripcion: `Se creo la empresa ${empresa.nombre}`,
      metadata: {
        slug: empresa.slug,
        activa: empresa.activa,
        planComercial: empresa.planComercial
      }
    });

    res.status(201).json({
      message: 'Empresa creada exitosamente',
      empresa: enrichEmpresa(empresa)
    });
  } catch (error) {
    console.error('Error al crear empresa:', error);
    const status = isValidationError(error.message) ? 400 : 500;
    res.status(status).json({ error: error.message || 'Error al crear empresa' });
  }
};

export const updateEmpresa = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      nombre,
      slug,
      nombreAplicacion,
      logoDataUrl,
      faviconDataUrl,
      portadaLoginDataUrl,
      colorPrimario,
      loginTitulo,
      loginSubtitulo,
      cuit,
      email,
      telefono,
      direccion,
      razonSocial,
      pieReportes,
      condicionesTexto,
      planComercial,
      moduloPacientes,
      moduloFacturacion,
      moduloGastos,
      moduloAuditoria,
      moduloBranding,
      moduloReportes,
      moduloAgenda,
      moduloCaja,
      activa,
      abonoBaseMensual,
      precioModuloPacientes,
      precioModuloFacturacion,
      precioModuloGastos,
      precioModuloAuditoria,
      precioModuloBranding,
      precioModuloReportes,
      precioModuloAgenda,
      precioModuloCaja,
      ultimoMontoCobrado,
      ultimoPagoAbono,
      proximoVencimientoAbono,
      observacionesComerciales,
      suspensionAutomaticaMora,
      diasGraciaMora
    } = req.body;

    const empresaActual = await prisma.empresa.findFirst({
      where: empresaWhereByAccess(req.user, { id })
    });

    if (!empresaActual) {
      return res.status(404).json({ error: 'Empresa no encontrada' });
    }

    const duplicate = await prisma.empresa.findFirst({
      where: {
        NOT: { id },
        OR: [
          ...(slug ? [{ slug }] : []),
          ...(cuit ? [{ cuit }] : [])
        ]
      }
    });

    if (duplicate) {
      return res.status(400).json({ error: 'Ya existe una empresa con ese slug o CUIT' });
    }

    const pricingConfig = sanitizePricingConfig({
      planComercial,
      abonoBaseMensual,
      precioModuloPacientes,
      precioModuloFacturacion,
      precioModuloGastos,
      precioModuloAuditoria,
      precioModuloBranding,
      precioModuloReportes,
      precioModuloAgenda,
      precioModuloCaja,
      ultimoMontoCobrado,
      ultimoPagoAbono,
      proximoVencimientoAbono,
      observacionesComerciales
    });
    const moraConfig = sanitizeMoraConfig({
      suspensionAutomaticaMora,
      diasGraciaMora
    });
    const presetPayload = pricingConfig.planComercial && pricingConfig.planComercial !== 'CUSTOM'
      ? buildPlanPresetPayload(pricingConfig.planComercial)
      : null;

    const empresa = await prisma.empresa.update({
      where: { id },
      data: {
        nombre,
        slug,
        nombreAplicacion: sanitizeNombreAplicacion(nombreAplicacion),
        logoDataUrl: sanitizeLogoDataUrl(logoDataUrl),
        faviconDataUrl: sanitizeFaviconDataUrl(faviconDataUrl),
        portadaLoginDataUrl: sanitizePortadaLoginDataUrl(portadaLoginDataUrl),
        colorPrimario: sanitizeColorPrimario(colorPrimario),
        loginTitulo: sanitizeTextoBreve(loginTitulo, 'titulo del login', 120, null),
        loginSubtitulo: sanitizeTextoBreve(loginSubtitulo, 'subtitulo del login', 240, null),
        ...sanitizeDatosInstitucionales({
          razonSocial,
          cuit,
          email,
          telefono,
          direccion,
          pieReportes,
          condicionesTexto
        }),
        ...sanitizeModuleConfig({
          moduloPacientes,
          moduloFacturacion,
          moduloGastos,
          moduloAuditoria,
          moduloBranding,
          moduloReportes,
          moduloAgenda,
          moduloCaja
        }),
        ...(presetPayload || {}),
        ...pricingConfig,
        ...moraConfig,
        activa
      }
    });

    await registrarAuditoria({
      req,
      accion: 'ACTUALIZAR',
      recurso: 'EMPRESA',
      recursoId: empresa.id,
      descripcion: `Se actualizo la empresa ${empresa.nombre}`,
      metadata: {
        slug: empresa.slug,
        activa: empresa.activa,
        planComercial: empresa.planComercial
      }
    });

    res.json({
      message: 'Empresa actualizada exitosamente',
      empresa: enrichEmpresa(empresa)
    });
  } catch (error) {
    console.error('Error al actualizar empresa:', error);
    const status = isValidationError(error.message) ? 400 : 500;
    res.status(status).json({ error: error.message || 'Error al actualizar empresa' });
  }
};

export const updateMyEmpresaBranding = async (req, res) => {
  try {
    if (!req.user?.empresaId) {
      return res.status(404).json({ error: 'El usuario no tiene empresa asignada' });
    }

    const {
      nombreAplicacion,
      logoDataUrl,
      faviconDataUrl,
      portadaLoginDataUrl,
      colorPrimario,
      loginTitulo,
      loginSubtitulo
    } = req.body;

    const empresaActual = await prisma.empresa.findFirst({
      where: empresaWhereByAccess(req.user, {})
    });

    if (!empresaActual) {
      return res.status(404).json({ error: 'Empresa no encontrada' });
    }

    const empresa = await prisma.empresa.update({
      where: { id: empresaActual.id },
      data: {
        nombreAplicacion: sanitizeNombreAplicacion(nombreAplicacion),
        logoDataUrl: sanitizeLogoDataUrl(logoDataUrl),
        faviconDataUrl: sanitizeFaviconDataUrl(faviconDataUrl),
        portadaLoginDataUrl: sanitizePortadaLoginDataUrl(portadaLoginDataUrl),
        colorPrimario: sanitizeColorPrimario(colorPrimario),
        loginTitulo: sanitizeTextoBreve(loginTitulo, 'titulo del login', 120, null),
        loginSubtitulo: sanitizeTextoBreve(loginSubtitulo, 'subtitulo del login', 240, null)
      }
    });

    await registrarAuditoria({
      req,
      accion: 'ACTUALIZAR_BRANDING',
      recurso: 'EMPRESA',
      recursoId: empresa.id,
      descripcion: `Se actualizo el branding de la empresa ${empresa.nombre}`,
      metadata: {
        nombreAplicacion: empresa.nombreAplicacion,
        colorPrimario: empresa.colorPrimario
      }
    });

    res.json({
      message: 'Branding de empresa actualizado exitosamente',
      empresa
    });
  } catch (error) {
    console.error('Error al actualizar branding de empresa:', error);
    const status = isValidationError(error.message) ? 400 : 500;
    res.status(status).json({ error: error.message || 'Error al actualizar branding de empresa' });
  }
};

export const updateMyEmpresaConfiguracion = async (req, res) => {
  try {
    if (!req.user?.empresaId) {
      return res.status(404).json({ error: 'El usuario no tiene empresa asignada' });
    }

    const empresaActual = await prisma.empresa.findFirst({
      where: empresaWhereByAccess(req.user, {})
    });

    if (!empresaActual) {
      return res.status(404).json({ error: 'Empresa no encontrada' });
    }

    const empresa = await prisma.empresa.update({
      where: { id: empresaActual.id },
      data: sanitizeDatosInstitucionales(req.body)
    });

    await registrarAuditoria({
      req,
      accion: 'ACTUALIZAR_CONFIGURACION',
      recurso: 'EMPRESA',
      recursoId: empresa.id,
      descripcion: `Se actualizo la configuracion institucional de ${empresa.nombre}`,
      metadata: {
        razonSocial: empresa.razonSocial,
        cuit: empresa.cuit
      }
    });

    res.json({
      message: 'Configuracion institucional actualizada exitosamente',
      empresa
    });
  } catch (error) {
    console.error('Error al actualizar configuracion institucional:', error);
    const status = isValidationError(error.message) ? 400 : 500;
    res.status(status).json({ error: error.message || 'Error al actualizar la configuracion institucional' });
  }
};

export const registrarCobroEmpresa = async (req, res) => {
  try {
    const { id } = req.params;
    const empresaActual = await prisma.empresa.findFirst({
      where: empresaWhereByAccess(req.user, { id })
    });

    if (!empresaActual) {
      return res.status(404).json({ error: 'Empresa no encontrada' });
    }

    const totalMensualActual = getTotalMensualEmpresa(empresaActual);

    const fechaPago = sanitizeDateValue(req.body.fechaPago, 'fecha del pago') || new Date();
    const montoCobrado = req.body.montoCobrado === undefined
      ? totalMensualActual
      : sanitizeNonNegativeNumber(req.body.montoCobrado, 'monto cobrado');
    const periodoReferencia = sanitizeTextoBreve(req.body.periodoReferencia, 'periodo de referencia', 60, null);
    const observaciones = sanitizeTextoBreve(req.body.observaciones, 'observaciones comerciales', 240, null);

    const anchor = empresaActual.proximoVencimientoAbono && new Date(empresaActual.proximoVencimientoAbono) > fechaPago
      ? new Date(empresaActual.proximoVencimientoAbono)
      : fechaPago;

    const proximoVencimientoAbono = sanitizeDateValue(req.body.proximoVencimientoAbono, 'fecha del proximo vencimiento') || addOneMonth(anchor);

    const empresa = await prisma.$transaction(async (tx) => {
      await tx.cobroEmpresa.create({
        data: {
          empresaId: empresaActual.id,
          createdById: req.user?.id || null,
          monto: montoCobrado,
          fechaPago,
          periodoReferencia,
          proximoVencimiento: proximoVencimientoAbono,
          observaciones
        }
      });

      return tx.empresa.update({
        where: { id: empresaActual.id },
        data: {
          ultimoMontoCobrado: montoCobrado,
          ultimoPagoAbono: fechaPago,
          proximoVencimientoAbono
        },
        include: empresaInclude
      });
    });

    await registrarAuditoria({
      req,
      accion: 'REGISTRAR_COBRO',
      recurso: 'EMPRESA',
      recursoId: empresa.id,
      descripcion: `Se registro un cobro SaaS para la empresa ${empresa.nombre}`,
      metadata: {
        montoCobrado,
        fechaPago,
        proximoVencimientoAbono,
        periodoReferencia
      }
    });

    res.json({
      message: 'Cobro registrado exitosamente',
      empresa: enrichEmpresa(empresa)
    });
  } catch (error) {
    console.error('Error al registrar cobro de empresa:', error);
    const status = isValidationError(error.message) ? 400 : 500;
    res.status(status).json({ error: error.message || 'Error al registrar cobro de empresa' });
  }
};

export const getEmpresaCobros = async (req, res) => {
  try {
    const { id } = req.params;
    const empresa = await prisma.empresa.findFirst({
      where: empresaWhereByAccess(req.user, { id }),
      select: { id: true, nombre: true }
    });

    if (!empresa) {
      return res.status(404).json({ error: 'Empresa no encontrada' });
    }

    const cobros = await prisma.cobroEmpresa.findMany({
      where: { empresaId: empresa.id },
      orderBy: { fechaPago: 'desc' },
      include: {
        createdBy: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true
          }
        }
      }
    });

    res.json({
      empresa,
      cobros
    });
  } catch (error) {
    console.error('Error al obtener cobros de empresa:', error);
    res.status(500).json({ error: 'Error al obtener el historial de cobros' });
  }
};

export const getPlanesComerciales = async (_req, res) => {
  const planes = Object.entries(COMMERCIAL_PLAN_PRESETS).map(([key, preset]) => ({
    id: key,
    nombre: preset.nombre,
    planComercial: preset.planComercial,
    abonoBaseMensual: preset.abonoBaseMensual,
    suspensionAutomaticaMora: preset.suspensionAutomaticaMora,
    diasGraciaMora: preset.diasGraciaMora,
    modulos: getModulePricing({
      ...preset.modulos,
      ...preset.precios
    }).map(({ key: moduleKey, label, enabled, price }) => ({
      key: moduleKey,
      label,
      enabled,
      price
    })),
    totalMensual: getTotalMensualEmpresa({
      abonoBaseMensual: preset.abonoBaseMensual,
      ...preset.modulos,
      ...preset.precios
    })
  }));

  res.json({ planes });
};
