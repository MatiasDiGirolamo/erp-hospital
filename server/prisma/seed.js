import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function upsertUser({ email, empresaId = null, ...data }) {
  const existing = await prisma.user.findUnique({
    where: { email }
  });

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data
    });
  }

  return prisma.user.create({
    data: {
      email,
      empresaId,
      ...data
    }
  });
}

async function upsertPlan({
  empresaId,
  pacienteId,
  tipo,
  duracion,
  monto,
  fechaInicio,
  fechaVencimiento,
  modalidadPago,
  observaciones = null
}) {
  const existing = await prisma.plan.findFirst({
    where: {
      empresaId,
      pacienteId,
      tipo,
      duracion
    }
  });

  const data = {
    empresaId,
    pacienteId,
    tipo,
    duracion,
    monto,
    fechaInicio,
    fechaVencimiento,
    modalidadPago,
    estadoPago: 'AL_DIA',
    observaciones
  };

  if (existing) {
    return prisma.plan.update({
      where: { id: existing.id },
      data
    });
  }

  return prisma.plan.create({ data });
}

async function main() {
  console.log('Iniciando seed multiempresa...');

  const superAdminPassword = await bcrypt.hash('superadmin123', 10);
  const adminPassword = await bcrypt.hash('admin123', 10);
  const doctorPassword = await bcrypt.hash('doctor123', 10);

  const empresaDemo = await prisma.empresa.upsert({
    where: { slug: 'hospital' },
    update: {
      nombre: 'Hospital Prueba',
      nombreAplicacion: 'Conexa Salud',
      colorPrimario: '#2563eb',
      loginTitulo: 'ERP hospitalario conectado y modular',
      loginSubtitulo: 'Operacion clinica, administrativa y comercial en una sola plataforma.',
      razonSocial: 'Hospital Prueba SRL',
      cuit: '30-12345678-9',
      email: 'admin@hospital.com',
      telefono: '11-4000-0000',
      direccion: 'Av. Siempre Viva 123, CABA',
      pieReportes: 'Documento interno emitido por Hospital Prueba.',
      condicionesTexto: 'Uso interno institucional. Informacion confidencial.',
      planComercial: 'CLINICA',
      abonoBaseMensual: 120000,
      precioModuloPacientes: 30000,
      precioModuloFacturacion: 25000,
      precioModuloGastos: 10000,
      precioModuloAuditoria: 10000,
      precioModuloBranding: 5000,
      precioModuloReportes: 10000,
      precioModuloAgenda: 15000,
      precioModuloCaja: 15000,
      ultimoMontoCobrado: 240000,
      ultimoPagoAbono: new Date(),
      proximoVencimientoAbono: new Date(new Date().setMonth(new Date().getMonth() + 1)),
      observacionesComerciales: 'Cliente demo con paquete completo.',
      suspensionAutomaticaMora: true,
      diasGraciaMora: 5,
      moduloAgenda: true,
      moduloCaja: true
    },
    create: {
      nombre: 'Hospital Prueba',
      slug: 'hospital',
      nombreAplicacion: 'Conexa Salud',
      colorPrimario: '#2563eb',
      loginTitulo: 'ERP hospitalario conectado y modular',
      loginSubtitulo: 'Operacion clinica, administrativa y comercial en una sola plataforma.',
      razonSocial: 'Hospital Prueba SRL',
      cuit: '30-12345678-9',
      email: 'admin@hospital.com',
      telefono: '11-4000-0000',
      direccion: 'Av. Siempre Viva 123, CABA',
      pieReportes: 'Documento interno emitido por Hospital Prueba.',
      condicionesTexto: 'Uso interno institucional. Informacion confidencial.',
      planComercial: 'CLINICA',
      abonoBaseMensual: 120000,
      precioModuloPacientes: 30000,
      precioModuloFacturacion: 25000,
      precioModuloGastos: 10000,
      precioModuloAuditoria: 10000,
      precioModuloBranding: 5000,
      precioModuloReportes: 10000,
      precioModuloAgenda: 15000,
      precioModuloCaja: 15000,
      ultimoMontoCobrado: 240000,
      ultimoPagoAbono: new Date(),
      proximoVencimientoAbono: new Date(new Date().setMonth(new Date().getMonth() + 1)),
      observacionesComerciales: 'Cliente demo con paquete completo.',
      suspensionAutomaticaMora: true,
      diasGraciaMora: 5,
      moduloAgenda: true,
      moduloCaja: true
    }
  });

  await upsertUser({
    email: 'saas@plataforma.com',
    password: superAdminPassword,
    nombre: 'Super',
    apellido: 'Admin',
    role: 'SUPERADMIN',
    activo: true
  });

  await upsertUser({
    email: 'admin@hospital.com',
    empresaId: empresaDemo.id,
    password: adminPassword,
    nombre: 'Admin',
    apellido: 'Principal',
    role: 'ADMIN',
    telefono: '11-1234-5678',
    activo: true
  });

  const doctor1 = await upsertUser({
    email: 'doctor1@hospital.com',
    empresaId: empresaDemo.id,
    password: doctorPassword,
    nombre: 'Carlos',
    apellido: 'Rodriguez',
    role: 'DOCTOR',
    especialidad: 'Psiquiatria',
    telefono: '11-2345-6789',
    activo: true
  });

  const doctor2 = await upsertUser({
    email: 'doctor2@hospital.com',
    empresaId: empresaDemo.id,
    password: doctorPassword,
    nombre: 'Maria',
    apellido: 'Gonzalez',
    role: 'DOCTOR',
    especialidad: 'Psicologia Clinica',
    telefono: '11-3456-7890',
    activo: true
  });

  console.log('Usuarios creados');

  const cobrosEmpresaExistentes = await prisma.cobroEmpresa.count({
    where: { empresaId: empresaDemo.id }
  });

  if (cobrosEmpresaExistentes === 0) {
    const haceUnMes = new Date();
    haceUnMes.setMonth(haceUnMes.getMonth() - 1);

    await prisma.cobroEmpresa.createMany({
      data: [
        {
          empresaId: empresaDemo.id,
          monto: 240000,
          fechaPago: haceUnMes,
          periodoReferencia: 'Enero 2026',
          proximoVencimiento: new Date(),
          observaciones: 'Cobro demo inicial'
        },
        {
          empresaId: empresaDemo.id,
          monto: 240000,
          fechaPago: new Date(),
          periodoReferencia: 'Febrero 2026',
          proximoVencimiento: new Date(new Date().setMonth(new Date().getMonth() + 1)),
          observaciones: 'Cobro demo al dia'
        }
      ]
    });
  }

  const obrasSocialesSeed = [
    { nombre: 'OSDE', codigo: 'OSDE', telefono: '0810-555-6733', email: 'info@osde.com.ar' },
    { nombre: 'OSPJN', codigo: 'OSPJN', telefono: '0800-222-6775', email: 'afiliados@ospjn.gov.ar' },
    { nombre: 'OSEF', codigo: 'OSEF', telefono: '0800-333-6733', email: 'consultas@osef.gob.ar' }
  ];

  const obrasSociales = [];
  for (const obraSocialData of obrasSocialesSeed) {
    const existing = await prisma.obraSocial.findFirst({
      where: {
        empresaId: empresaDemo.id,
        nombre: obraSocialData.nombre
      }
    });

    const obraSocial = existing
      ? await prisma.obraSocial.update({
          where: { id: existing.id },
          data: obraSocialData
        })
      : await prisma.obraSocial.create({
          data: {
            empresaId: empresaDemo.id,
            ...obraSocialData
          }
        });

    obrasSociales.push(obraSocial);
  }

  console.log('Obras sociales creadas');

  const upsertPaciente = async (dni, data) => {
    const existing = await prisma.paciente.findFirst({
      where: {
        empresaId: empresaDemo.id,
        dni
      }
    });

    if (existing) {
      return prisma.paciente.update({
        where: { id: existing.id },
        data
      });
    }

    return prisma.paciente.create({
      data: {
        empresaId: empresaDemo.id,
        dni,
        ...data
      }
    });
  };

  const pacienteObraSocial = await upsertPaciente('35123456', {
    nombre: 'Juan',
    apellido: 'Perez',
    tipoIngreso: 'OBRA_SOCIAL',
    moduloInstitucional: 'INTERNACION_HOSPITAL_DIA',
    equipoAsignado: 'Equipo Internacion 1',
    fechaNacimiento: new Date('1990-05-15'),
    telefono: '11-4567-8901',
    email: 'juan.perez@email.com',
    direccion: 'Av. Corrientes 1234, CABA',
    contactoEmergencia: 'Maria Perez',
    telefonoEmergencia: '11-9876-5432',
    contratoAdmisionFirmado: true,
    consentimientoInformadoFirmado: true,
    cesionDerechosFirmada: true,
    hojaMedicacionCompleta: true,
    fichaMedicaCompleta: true,
    doctorId: doctor1.id,
    estado: 'ACTIVO'
  });

  const ultimaActualizacionIndec = new Date();
  ultimaActualizacionIndec.setMonth(ultimaActualizacionIndec.getMonth() - 1);

  const proximaActualizacionIndec = new Date(ultimaActualizacionIndec);
  proximaActualizacionIndec.setMonth(proximaActualizacionIndec.getMonth() + 4);

  const vencimientoIngresoPrivado = new Date();
  vencimientoIngresoPrivado.setDate(vencimientoIngresoPrivado.getDate() + 20);

  const pacientePrivado = await upsertPaciente('38765432', {
    nombre: 'Ana',
    apellido: 'Martinez',
    tipoIngreso: 'PRIVADO',
    moduloInstitucional: 'AMBULATORIO',
    equipoAsignado: 'Equipo Ambulatorio 2',
    fechaNacimiento: new Date('1995-08-20'),
    telefono: '11-5678-9012',
    email: 'ana.martinez@email.com',
    direccion: 'Calle Falsa 123, CABA',
    contactoEmergencia: 'Pedro Martinez',
    telefonoEmergencia: '11-8765-4321',
    contratoAdmisionFirmado: true,
    consentimientoInformadoFirmado: true,
    cesionDerechosFirmada: true,
    hojaMedicacionCompleta: false,
    fichaMedicaCompleta: true,
    montoIngreso: 175000,
    fechaVencimientoIngreso: vencimientoIngresoPrivado,
    actualizacionIndecActiva: true,
    ultimaActualizacionIndec,
    proximaActualizacionIndec,
    razonSocialFacturacion: 'Ana Martinez',
    cuitFacturacion: '27-38765432-1',
    domicilioFacturacion: 'Calle Falsa 123, CABA',
    condicionIvaFacturacion: 'Consumidor Final',
    doctorId: doctor2.id,
    estado: 'ACTIVO'
  });

  console.log('Pacientes creados');

  const existingAsignacion = await prisma.pacienteObraSocial.findFirst({
    where: {
      empresaId: empresaDemo.id,
      pacienteId: pacienteObraSocial.id,
      obraSocialId: obrasSociales[0].id
    }
  });

  if (existingAsignacion) {
    await prisma.pacienteObraSocial.update({
      where: { id: existingAsignacion.id },
      data: {
        numeroAfiliado: '210-123456-0',
        planCobertura: 'Plan 210',
        vigente: true
      }
    });
  } else {
    await prisma.pacienteObraSocial.create({
      data: {
        empresaId: empresaDemo.id,
        pacienteId: pacienteObraSocial.id,
        obraSocialId: obrasSociales[0].id,
        numeroAfiliado: '210-123456-0',
        planCobertura: 'Plan 210',
        vigente: true
      }
    });
  }

  const hoy = new Date();
  const vencimiento1Mes = new Date();
  vencimiento1Mes.setMonth(vencimiento1Mes.getMonth() + 1);

  await upsertPlan({
    empresaId: empresaDemo.id,
    pacienteId: pacienteObraSocial.id,
    tipo: 'OBRA_SOCIAL',
    duracion: 'MENSUAL',
    monto: 50000,
    fechaInicio: hoy,
    fechaVencimiento: vencimiento1Mes,
    modalidadPago: 'OBRA_SOCIAL'
  });

  await upsertPlan({
    empresaId: empresaDemo.id,
    pacienteId: pacientePrivado.id,
    tipo: 'PARTICULAR',
    duracion: 'TRES_MESES',
    monto: 175000,
    fechaInicio: hoy,
    fechaVencimiento: new Date(hoy.getTime() + 90 * 24 * 60 * 60 * 1000),
    modalidadPago: 'TRANSFERENCIA'
  });

  const inicioPeriodo = new Date();
  inicioPeriodo.setMonth(inicioPeriodo.getMonth() - 1);
  inicioPeriodo.setDate(1);

  const finPeriodo = new Date(inicioPeriodo);
  finPeriodo.setMonth(finPeriodo.getMonth() + 1);
  finPeriodo.setDate(0);

  const existingFactura = await prisma.factura.findFirst({
    where: {
      empresaId: empresaDemo.id,
      pacienteId: pacientePrivado.id,
      periodoInicio: inicioPeriodo,
      periodoFin: finPeriodo
    }
  });

  if (!existingFactura) {
    await prisma.factura.create({
      data: {
        empresaId: empresaDemo.id,
        pacienteId: pacientePrivado.id,
        numeroFactura: 'A-0001-00000001',
        periodoInicio: inicioPeriodo,
        periodoFin: finPeriodo,
        fechaEmision: new Date(),
        fechaVencimiento: vencimientoIngresoPrivado,
        monto: 175000,
        estado: 'EMITIDA',
        observaciones: 'Periodo mensual de tratamiento ambulatorio'
      }
    });
  }

  const existingHistoria1 = await prisma.historiaClinica.findFirst({
    where: {
      empresaId: empresaDemo.id,
      pacienteId: pacienteObraSocial.id,
      doctorId: doctor1.id
    }
  });

  if (!existingHistoria1) {
    await prisma.historiaClinica.create({
      data: {
        empresaId: empresaDemo.id,
        pacienteId: pacienteObraSocial.id,
        doctorId: doctor1.id,
        contenido: 'Primera consulta. Paciente refiere problemas de adiccion desde hace 2 anos. Muestra disposicion para el tratamiento.',
        diagnostico: 'Trastorno por uso de sustancias - moderado',
        tratamiento: 'Terapia individual 2 veces por semana + grupo de apoyo'
      }
    });
  }

  const existingHistoria2 = await prisma.historiaClinica.findFirst({
    where: {
      empresaId: empresaDemo.id,
      pacienteId: pacientePrivado.id,
      doctorId: doctor2.id
    }
  });

  if (!existingHistoria2) {
    await prisma.historiaClinica.create({
      data: {
        empresaId: empresaDemo.id,
        pacienteId: pacientePrivado.id,
        doctorId: doctor2.id,
        contenido: 'Ingreso al programa de tratamiento. Paciente motivada para la recuperacion.',
        diagnostico: 'Trastorno por uso de sustancias - severo',
        tratamiento: 'Ambulatorio + terapia grupal + seguimiento psiquiatrico'
      }
    });
  }

  const gastosExistentes = await prisma.gasto.count({
    where: { empresaId: empresaDemo.id }
  });

  if (gastosExistentes === 0) {
    await prisma.gasto.createMany({
      data: [
        {
          empresaId: empresaDemo.id,
          descripcion: 'Sueldos del personal medico',
          monto: 500000,
          categoria: 'SUELDOS',
          fecha: new Date(),
          proveedor: 'Recursos Humanos'
        },
        {
          empresaId: empresaDemo.id,
          descripcion: 'Electricidad y gas',
          monto: 75000,
          categoria: 'SERVICIOS',
          fecha: new Date()
        },
        {
          empresaId: empresaDemo.id,
          descripcion: 'Insumos medicos y farmacia',
          monto: 120000,
          categoria: 'INSUMOS_MEDICOS',
          fecha: new Date(),
          proveedor: 'Drogueria Central'
        }
      ]
    });
  }

  const turnosExistentes = await prisma.turno.count({
    where: { empresaId: empresaDemo.id }
  });

  if (turnosExistentes === 0) {
    const manana = new Date();
    manana.setDate(manana.getDate() + 1);
    manana.setHours(10, 0, 0, 0);

    const pasadoManana = new Date();
    pasadoManana.setDate(pasadoManana.getDate() + 2);
    pasadoManana.setHours(15, 30, 0, 0);

    await prisma.turno.createMany({
      data: [
        {
          empresaId: empresaDemo.id,
          pacienteId: pacienteObraSocial.id,
          profesionalId: doctor1.id,
          fechaHora: manana,
          duracionMinutos: 60,
          estado: 'CONFIRMADO',
          tipoConsulta: 'Seguimiento clinico',
          motivo: 'Control semanal'
        },
        {
          empresaId: empresaDemo.id,
          pacienteId: pacientePrivado.id,
          profesionalId: doctor2.id,
          fechaHora: pasadoManana,
          duracionMinutos: 45,
          estado: 'PENDIENTE',
          tipoConsulta: 'Terapia individual',
          motivo: 'Seguimiento ambulatorio'
        }
      ]
    });
  }

  const movimientosCajaExistentes = await prisma.movimientoCaja.count({
    where: { empresaId: empresaDemo.id }
  });

  if (movimientosCajaExistentes === 0) {
    await prisma.movimientoCaja.createMany({
      data: [
        {
          empresaId: empresaDemo.id,
          pacienteId: pacientePrivado.id,
          tipo: 'INGRESO',
          concepto: 'Cobro tratamiento ambulatorio',
          categoria: 'Caja diaria',
          monto: 175000,
          fecha: new Date(),
          metodo: 'TRANSFERENCIA',
          referencia: 'REC-0001'
        },
        {
          empresaId: empresaDemo.id,
          tipo: 'EGRESO',
          concepto: 'Compra insumos menores',
          categoria: 'Caja chica',
          monto: 35000,
          fecha: new Date(),
          metodo: 'EFECTIVO',
          referencia: 'CC-0001'
        }
      ]
    });
  }

  console.log('Seed completado exitosamente');
  console.log('Empresa demo: slug hospital');
  console.log('Superadmin: saas@plataforma.com / superadmin123');
  console.log('Admin: admin@hospital.com / admin123');
  console.log('Doctor 1: doctor1@hospital.com / doctor123');
  console.log('Doctor 2: doctor2@hospital.com / doctor123');
}

main()
  .catch((e) => {
    console.error('Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
