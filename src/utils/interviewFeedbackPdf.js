import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { addPdfBranding, pdfReportMargins } from './pdfBranding';
import { unicodeTableCells } from './pdfTableText';

export async function createInterviewFeedbackPdf({ candidate, feedback }, interviewDate) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait', compress: true });
  const margin = pdfReportMargins();
  const tableWidth = doc.internal.pageSize.getWidth() - margin.left - margin.right;
  const fontSize = 8.5;
  const lineHeight = 12;
  const title = 'INTERVIEW FEEDBACK';
  const rows = [
    ['Candidate', candidate.full_name],
    ['Applied designation', candidate.designation],
    ['Department', candidate.department],
    ['Interview date', interviewDate],
    ['Interviewer', feedback.interviewer],
    ['Technical skills', feedback.technical + ' / 5'],
    ['Communication skills', feedback.communication + ' / 5'],
    ['Experience', feedback.experience + ' / 5'],
    ['Result', feedback.result],
    ['Reason for rejection', feedback.rejection_reason],
    ['Other explanation', feedback.other_explanation],
    ['Overall feedback', feedback.overall_feedback],
    ['Remarks', feedback.remarks],
  ].filter(([, value]) => value);

  doc.setProperties({ title });
  doc.setLineHeightFactor(lineHeight / fontSize);
  autoTable(doc, {
    startY: margin.top,
    margin,
    head: [['Field', 'Details']],
    body: rows,
    theme: 'grid',
    rowPageBreak: 'avoid',
    styles: { cellPadding: 6, fontSize, lineColor: '#2563eb', lineWidth: 0.35, textColor: '#475569', overflow: 'linebreak', valign: 'middle' },
    headStyles: { fillColor: '#10b981', textColor: '#ffffff', fontStyle: 'bold', halign: 'center' },
    alternateRowStyles: { fillColor: '#ecfdf5' },
    columnStyles: { 0: { cellWidth: tableWidth * 0.32, fontStyle: 'bold', halign: 'left' }, 1: { cellWidth: tableWidth * 0.68, halign: 'left' } },
    ...unicodeTableCells(doc, fontSize, lineHeight),
  });

  await addPdfBranding(doc, title);
  return doc.output('blob');
}
