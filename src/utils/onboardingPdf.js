import { degrees, PageSizes, PDFDocument } from 'pdf-lib';

function placement(width, height, rotation = 0) {
  const [pageWidth, pageHeight] = PageSizes.A4;
  const sideways = rotation === 90 || rotation === 270;
  const visualWidth = sideways ? height : width;
  const visualHeight = sideways ? width : height;
  const scale = Math.min(pageWidth / visualWidth, pageHeight / visualHeight);
  const left = (pageWidth - visualWidth * scale) / 2;
  const bottom = (pageHeight - visualHeight * scale) / 2;
  return {
    x: left + ([180, 270].includes(rotation) ? visualWidth * scale : 0),
    y: bottom + ([90, 180].includes(rotation) ? visualHeight * scale : 0),
    width: width * scale, height: height * scale, rotate: degrees(-rotation),
  };
}

export async function onboardingPdf(files, fetchBytes) {
  if (!files.length) throw new Error('No uploaded documents to export.');
  const output = await PDFDocument.create();
  for (const file of files) {
    try {
      const bytes = await fetchBytes(file);
      if (file.mime_type === 'application/pdf') {
        const source = await PDFDocument.load(bytes);
        if (!source.getPageCount()) throw new Error('Empty PDF');
        source.getForm().flatten();
        for (const original of source.getPages()) {
          const page = output.addPage(PageSizes.A4);
          if (!original.node.Contents()) continue;
          const { x, y, width, height } = original.getCropBox();
          const embedded = await output.embedPage(original, { left: x, bottom: y, right: x + width, top: y + height });
          await embedded.embed();
          page.drawPage(embedded, placement(width, height, (original.getRotation().angle % 360 + 360) % 360));
        }
      } else {
        let image;
        if (file.mime_type === 'image/png') image = await output.embedPng(bytes);
        else if (file.mime_type === 'image/jpeg') image = await output.embedJpg(bytes);
        else throw new Error('Unsupported format');
        output.addPage(PageSizes.A4).drawImage(image, placement(image.width, image.height));
      }
    } catch {
      throw new Error('Could not include ' + file.label + ' (' + file.file_name + '). Check the original document and retry. No PDF was downloaded.');
    }
  }
  return output.save();
}
