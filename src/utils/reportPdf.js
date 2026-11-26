import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { addPdfBranding, pdfReportMargins } from './pdfBranding';
import { unicodeTableCells } from './pdfTableText';

const green = '#10b981';
const blue = '#2563eb';
const gray = '#475569';

export async function createReportPdf({ title, context, sections }) {
  const orientation = sections.some(section => section.columns.length > 7) ? 'landscape' : 'portrait';
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation, compress: true });
  const margin = pdfReportMargins(context);
  const tableWidth = doc.internal.pageSize.getWidth() - margin.left - margin.right;
  const reportTitle = title.toUpperCase() + ' REPORT';
  const fontSize = 9;
  const lineHeight = 12;
  const unicode = unicodeTableCells(doc, fontSize, lineHeight);
  doc.setProperties({ title: reportTitle, author: 'Aarya Innovtech Pvt. Ltd.' });
  doc.setLineHeightFactor(lineHeight / fontSize);

  let startY = margin.top;
  for (const { name, columns, rows, weights = columns.map(() => 1) } of sections) {
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    const columnStyles = Object.fromEntries(weights.map((weight, index) => [index, { cellWidth: tableWidth * weight / totalWeight }]));
    const caption = { content: name, colSpan: columns.length, styles: { fillColor: '#ffffff', textColor: gray, halign: 'left' } };
    const empty = { content: 'No matching records.', colSpan: columns.length };
    autoTable(doc, {
      startY, margin,
      head: sections.length > 1 ? [[caption], columns] : [columns],
      body: rows.length ? rows : [[empty]],
      theme: 'grid',
      rowPageBreak: 'avoid',
      styles: { fontSize, cellPadding: 9, lineColor: blue, lineWidth: 0.35, halign: 'center', valign: 'top', textColor: gray },
      headStyles: { fillColor: green, textColor: '#ffffff', fontStyle: 'bold' },
      alternateRowStyles: { fillColor: '#ecfdf5' },
      columnStyles,
      ...unicode,
    });
    startY = doc.lastAutoTable.finalY + 16;
  }

  await addPdfBranding(doc, reportTitle, context);
  return doc.output('blob');
}
