import ExcelJS from 'exceljs';

// Exportar gastos a Excel
export const exportarGastosExcel = async (gastos, empresaNombre = 'Plataforma Clinica') => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Gastos');

  // Configurar propiedades del workbook
  workbook.creator = empresaNombre;
  workbook.created = new Date();

  // Definir columnas
  worksheet.columns = [
    { header: 'Fecha', key: 'fecha', width: 12 },
    { header: 'Descripción', key: 'descripcion', width: 40 },
    { header: 'Categoría', key: 'categoria', width: 20 },
    { header: 'Monto', key: 'monto', width: 15 },
    { header: 'Proveedor', key: 'proveedor', width: 25 },
    { header: 'Comprobante', key: 'comprobante', width: 20 },
    { header: 'Observaciones', key: 'observaciones', width: 30 }
  ];

  // Estilo del encabezado
  worksheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF2563EB' }
  };
  worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
  worksheet.getRow(1).height = 25;

  // Agregar datos
  let totalGastos = 0;
  gastos.forEach(gasto => {
    worksheet.addRow({
      fecha: new Date(gasto.fecha).toLocaleDateString('es-AR'),
      descripcion: gasto.descripcion,
      categoria: formatearCategoria(gasto.categoria),
      monto: gasto.monto,
      proveedor: gasto.proveedor || '-',
      comprobante: gasto.comprobante || '-',
      observaciones: gasto.observaciones || '-'
    });
    totalGastos += gasto.monto;
  });

  // Formatear columna de montos
  worksheet.getColumn('monto').numFmt = '"$"#,##0.00';
  worksheet.getColumn('monto').alignment = { horizontal: 'right' };

  // Agregar fila de total
  const totalRow = worksheet.addRow({
    fecha: '',
    descripcion: '',
    categoria: 'TOTAL',
    monto: totalGastos
  });

  totalRow.font = { bold: true, size: 12 };
  totalRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF3F4F6' }
  };

  // Agregar bordes a todas las celdas
  worksheet.eachRow((row) => {
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });
  });

  // Agregar resumen por categoría en otra hoja
  const resumenSheet = workbook.addWorksheet('Resumen por Categoría');

  resumenSheet.columns = [
    { header: 'Categoría', key: 'categoria', width: 25 },
    { header: 'Cantidad', key: 'cantidad', width: 12 },
    { header: 'Total', key: 'total', width: 15 }
  ];

  // Estilo del encabezado de resumen
  resumenSheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
  resumenSheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF10B981' }
  };

  // Calcular resumen por categoría
  const resumenPorCategoria = {};
  gastos.forEach(gasto => {
    if (!resumenPorCategoria[gasto.categoria]) {
      resumenPorCategoria[gasto.categoria] = { cantidad: 0, total: 0 };
    }
    resumenPorCategoria[gasto.categoria].cantidad++;
    resumenPorCategoria[gasto.categoria].total += gasto.monto;
  });

  // Agregar datos de resumen
  Object.entries(resumenPorCategoria).forEach(([categoria, datos]) => {
    resumenSheet.addRow({
      categoria: formatearCategoria(categoria),
      cantidad: datos.cantidad,
      total: datos.total
    });
  });

  // Formatear columna de totales
  resumenSheet.getColumn('total').numFmt = '"$"#,##0.00';
  resumenSheet.getColumn('total').alignment = { horizontal: 'right' };

  // Agregar bordes
  resumenSheet.eachRow((row) => {
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });
  });

  return workbook;
};

// Formatear nombre de categoría
const formatearCategoria = (categoria) => {
  const categorias = {
    SUELDOS: 'Sueldos',
    SERVICIOS: 'Servicios',
    INSUMOS_MEDICOS: 'Insumos Médicos',
    ALIMENTOS: 'Alimentos',
    MANTENIMIENTO: 'Mantenimiento',
    EQUIPAMIENTO: 'Equipamiento',
    IMPUESTOS: 'Impuestos',
    SEGUROS: 'Seguros',
    MARKETING: 'Marketing',
    CAPACITACION: 'Capacitación',
    OTROS: 'Otros'
  };
  return categorias[categoria] || categoria;
};

export default {
  exportarGastosExcel
};
