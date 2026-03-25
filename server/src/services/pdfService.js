import PDFDocument from 'pdfkit';

const formatDate = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('es-AR');
};

const formatCurrency = (value) => Number(value || 0).toLocaleString('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0
});

const drawSectionTitle = (doc, title) => {
  doc.moveDown(0.8);
  doc.font('Helvetica-Bold').fontSize(14).fillColor('#111827').text(title);
  doc.moveDown(0.3);
};

const drawBulletList = (doc, items) => {
  items.forEach((item) => {
    doc.font('Helvetica').fontSize(10).fillColor('#374151').text(`• ${item}`, {
      indent: 12,
      paragraphGap: 4
    });
  });
};

const drawSmallTable = (doc, headers, rows) => {
  const startX = doc.x;
  let y = doc.y;
  const availableWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const columnWidth = availableWidth / headers.length;

  doc.font('Helvetica-Bold').fontSize(9).fillColor('#111827');
  headers.forEach((header, index) => {
    doc.text(header, startX + (index * columnWidth), y, {
      width: columnWidth - 8,
      continued: false
    });
  });

  y += 18;
  doc.moveTo(startX, y - 6).lineTo(startX + availableWidth, y - 6).strokeColor('#E5E7EB').stroke();

  doc.font('Helvetica').fontSize(9).fillColor('#374151');
  rows.forEach((row) => {
    let rowHeight = 0;
    row.forEach((cell, index) => {
      const measuredHeight = doc.heightOfString(String(cell ?? '-'), { width: columnWidth - 8 });
      rowHeight = Math.max(rowHeight, measuredHeight);
      doc.text(String(cell ?? '-'), startX + (index * columnWidth), y, {
        width: columnWidth - 8
      });
    });
    y += rowHeight + 10;
    if (y > doc.page.height - doc.page.margins.bottom - 40) {
      doc.addPage();
      y = doc.y;
    }
  });

  doc.y = y;
};

export const createInstitutionalSummaryPdf = ({ empresa, resumen, pacientes, planesPorVencer, alertas }) => {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 48,
    bufferPages: true
  });

  doc.info.Title = `Resumen Institucional - ${empresa?.nombre || 'Empresa'}`;
  doc.info.Author = 'Plataforma de Gestion Clinica';

  doc.font('Helvetica-Bold').fontSize(22).fillColor('#111827').text(empresa?.nombreAplicacion || empresa?.nombre || 'Resumen Institucional');
  doc.moveDown(0.3);
  doc.font('Helvetica').fontSize(10).fillColor('#6B7280').text([
    empresa?.razonSocial || empresa?.nombre,
    empresa?.cuit ? `CUIT ${empresa.cuit}` : null,
    empresa?.direccion || null,
    empresa?.telefono || empresa?.email || null
  ].filter(Boolean).join(' | '));
  doc.moveDown(0.2);
  doc.text(`Generado: ${new Date().toLocaleString('es-AR')}`);

  drawSectionTitle(doc, 'Indicadores clave');
  drawBulletList(doc, [
    `Pacientes activos: ${resumen.pacientesActivos || 0} de ${resumen.totalPacientes || 0}`,
    `Ingresos del mes: ${formatCurrency(resumen.ingresosMes?.montoTotal || 0)} en ${resumen.ingresosMes?.cantidadPagos || 0} pagos`,
    `Planes por vencer: ${resumen.planesPorVencer || 0}`,
    `Facturas pendientes: ${resumen.facturasPendientes || 0} (${resumen.facturasVencidas || 0} vencidas)`,
    `Documentacion incompleta: ${resumen.documentacionIncompleta || 0}`,
    `Pacientes sin doctor: ${resumen.pacientesSinDoctor || 0}`
  ]);

  drawSectionTitle(doc, 'Alertas operativas');
  if (alertas.length === 0) {
    drawBulletList(doc, ['No hay alertas operativas abiertas.']);
  } else {
    drawBulletList(doc, alertas.slice(0, 8).map((alerta) => `[${alerta.severidad}] ${alerta.titulo}: ${alerta.descripcion}`));
  }

  drawSectionTitle(doc, 'Pacientes recientes');
  if (pacientes.length === 0) {
    drawBulletList(doc, ['No hay ingresos recientes.']);
  } else {
    drawSmallTable(
      doc,
      ['Paciente', 'Ingreso', 'Modulo', 'Alta'],
      pacientes.slice(0, 6).map((paciente) => [
        `${paciente.nombre} ${paciente.apellido}`,
        paciente.tipoIngreso === 'PRIVADO' ? 'Privado' : 'Obra social',
        paciente.moduloInstitucional,
        formatDate(paciente.createdAt)
      ])
    );
  }

  drawSectionTitle(doc, 'Planes por vencer');
  if (planesPorVencer.length === 0) {
    drawBulletList(doc, ['No hay planes por vencer en los proximos 7 dias.']);
  } else {
    drawSmallTable(
      doc,
      ['Paciente', 'Vencimiento', 'Monto', 'Estado'],
      planesPorVencer.slice(0, 6).map((plan) => [
        `${plan.paciente?.nombre || ''} ${plan.paciente?.apellido || ''}`.trim(),
        formatDate(plan.fechaVencimiento),
        formatCurrency(plan.monto),
        plan.estadoPago
      ])
    );
  }

  if (empresa?.pieReportes) {
    drawSectionTitle(doc, 'Pie institucional');
    doc.font('Helvetica').fontSize(10).fillColor('#4B5563').text(empresa.pieReportes);
  }

  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i += 1) {
    doc.switchToPage(i);
    doc.font('Helvetica').fontSize(8).fillColor('#9CA3AF').text(
      `Pagina ${i + 1} de ${range.count}`,
      doc.page.margins.left,
      doc.page.height - 30,
      { align: 'center', width: doc.page.width - doc.page.margins.left - doc.page.margins.right }
    );
  }

  return doc;
};

export const createHistoriaClinicaPdf = ({ empresa, historia }) => {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 48,
    bufferPages: true
  });

  const paciente = historia?.paciente || {};
  const doctor = historia?.doctor || {};
  const nombrePaciente = `${paciente.nombre || ''} ${paciente.apellido || ''}`.trim() || 'Paciente';
  const nombreDoctor = `${doctor.nombre || ''} ${doctor.apellido || ''}`.trim() || 'Sin profesional';

  doc.info.Title = `Historia Clinica - ${nombrePaciente}`;
  doc.info.Author = empresa?.nombreAplicacion || empresa?.nombre || 'Conexa Salud';

  doc.font('Helvetica-Bold').fontSize(22).fillColor('#111827').text('Historia clinica');
  doc.moveDown(0.3);
  doc.font('Helvetica').fontSize(10).fillColor('#6B7280').text([
    empresa?.razonSocial || empresa?.nombre || null,
    empresa?.cuit ? `CUIT ${empresa.cuit}` : null,
    empresa?.telefono || empresa?.email || null
  ].filter(Boolean).join(' | '));
  doc.moveDown(0.2);
  doc.text(`Generado: ${new Date().toLocaleString('es-AR')}`);

  drawSectionTitle(doc, 'Paciente');
  drawBulletList(doc, [
    `Nombre: ${nombrePaciente}`,
    `DNI: ${paciente.dni || '-'}`,
    `Fecha de registro: ${formatDate(historia.fecha)}`,
    `Profesional: ${nombreDoctor}${doctor.especialidad ? ` (${doctor.especialidad})` : ''}`
  ]);

  if (historia.diagnostico) {
    drawSectionTitle(doc, 'Diagnostico');
    doc.font('Helvetica').fontSize(11).fillColor('#374151').text(historia.diagnostico);
  }

  drawSectionTitle(doc, 'Evolucion / contenido');
  doc.font('Helvetica').fontSize(11).fillColor('#111827').text(historia.contenido || '-', {
    lineGap: 3
  });

  if (historia.tratamiento) {
    drawSectionTitle(doc, 'Tratamiento');
    doc.font('Helvetica').fontSize(11).fillColor('#374151').text(historia.tratamiento, {
      lineGap: 3
    });
  }

  if (historia.observaciones) {
    drawSectionTitle(doc, 'Observaciones');
    doc.font('Helvetica').fontSize(11).fillColor('#374151').text(historia.observaciones, {
      lineGap: 3
    });
  }

  drawSectionTitle(doc, 'Adjuntos');
  if ((historia.adjuntos || []).length === 0) {
    drawBulletList(doc, ['Sin adjuntos vinculados a esta historia clinica.']);
  } else {
    drawBulletList(
      doc,
      historia.adjuntos.map((adjunto) => `${adjunto.nombreArchivo} (${Math.max(1, Math.round((adjunto.tamanoBytes || 0) / 1024))} KB)`)
    );
  }

  if (empresa?.pieReportes) {
    drawSectionTitle(doc, 'Pie institucional');
    doc.font('Helvetica').fontSize(10).fillColor('#4B5563').text(empresa.pieReportes);
  }

  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i += 1) {
    doc.switchToPage(i);
    doc.font('Helvetica').fontSize(8).fillColor('#9CA3AF').text(
      `Pagina ${i + 1} de ${range.count}`,
      doc.page.margins.left,
      doc.page.height - 30,
      { align: 'center', width: doc.page.width - doc.page.margins.left - doc.page.margins.right }
    );
  }

  return doc;
};

