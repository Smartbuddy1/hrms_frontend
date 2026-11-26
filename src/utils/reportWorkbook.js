import ExcelJS from 'exceljs';

const thinBlue = { style: 'thin', color: { argb: 'FF2563EB' } };
const border = { top: thinBlue, right: thinBlue, bottom: thinBlue, left: thinBlue };

export async function createReportWorkbook({ title, context, sections }) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Aarya Innovtech Pvt. Ltd.';
  workbook.title = title + ' Report';
  workbook.subject = context || title;
  workbook.created = new Date();

  for (const { name, columns, rows } of sections) {
    const sheet = workbook.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
    sheet.columns = columns.map((label, index) => ({
      header: label,
      width: Math.min(55, rows.reduce((width, row) => Math.max(width, String(row[index] ?? '').length + 3), label.length + 4)),
    }));
    sheet.addRows(rows);
    if (rows.length) sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: rows.length + 1, column: columns.length } };
    sheet.eachRow((row, index) => {
      const header = index === 1;
      const fill = header ? 'FF10B981' : index % 2 === 0 ? 'FFECFDF5' : 'FFFFFFFF';
      row.height = header ? 24 : 20;
      row.eachCell({ includeEmpty: true }, (cell, column) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
        cell.font = { bold: header, color: { argb: header ? 'FFFFFFFF' : 'FF334155' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cell.border = border;
        const width = sheet.getColumn(column).width;
        const lines = String(cell.value ?? '').split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / (width - 2))), 0);
        row.height = Math.min(400, Math.max(row.height, 6 + 14 * lines));
      });
    });
  }

  return new Blob([await workbook.xlsx.writeBuffer()], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
