import React from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { addDownload } from './Documents';
import { Notice, today, useAction } from './Hrms';

export default function ReportActions({ title, context, sections, disabled }) {
  const action = useAction();

  async function download(format) {
    await action.run(async () => {
      try {
        const report = { title, context, sections };
        const blob = format === 'pdf'
          ? await (await import('../utils/reportPdf')).createReportPdf(report)
          : await (await import('../utils/reportWorkbook')).createReportWorkbook(report);
        const name = title.toLowerCase().replaceAll(/\W+/g, '-') + '-report-' + today();
        addDownload(blob, name + '.' + format);
      } catch (error) {
        const label = format === 'pdf' ? 'PDF' : 'Excel';
        throw new Error('Could not generate the ' + label + ' report. Please try again.', { cause: error });
      }
    });
  }

  return (
    <div>
      <div className="hrms-report-actions" role="group" aria-label="Export report" aria-busy={action.busy || undefined}>
        <button className="btn hrms-report-button pdf" type="button" disabled={disabled || action.busy} onClick={() => download('pdf')}>
          <Download size={17} aria-hidden="true" /> PDF
        </button>
        <button className="btn hrms-report-button excel" type="button" disabled={disabled || action.busy} onClick={() => download('xlsx')}>
          <FileSpreadsheet size={17} aria-hidden="true" /> Excel
        </button>
      </div>
      <Notice state={action} />
    </div>
  );
}
