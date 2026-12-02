import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { addPdfBranding, pdfReportMargins } from './pdfBranding';
import { unicodeTableCells } from './pdfTableText';

export async function createInterviewFeedbackPdf({ candidate, feedback }, interviewDate) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait', compress: true });
  const margin = pdfReportMargins();
  const labelWidth = 124;
  const padding = 7;
  const fontSize = 11;
  const lineHeight = 15;
  const valueWidth = doc.internal.pageSize.getWidth() - margin.left - margin.right - labelWidth;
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
    styles: { cellPadding: padding, fontSize, textColor: '#1e293b' },
    headStyles: { fillColor: '#1e293b' },
    columnStyles: { 0: { cellWidth: labelWidth, fontStyle: 'bold' }, 1: { cellWidth: valueWidth } },
    ...unicodeTableCells(doc, fontSize, lineHeight),
  });

  await addPdfBranding(doc, title);
  return doc.output('blob');
}
