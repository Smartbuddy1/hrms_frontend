export function unicodeTableCells(doc, fontSize, lineHeight) {
  const scale = 3;
  const canvas = document.createElement('canvas');
  canvas.height = lineHeight * scale;
  const context = canvas.getContext('2d');
  const font = fontSize + 'px sans-serif';
  const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  let unicodeLines;

  function wrapUnicode(lines, width) {
    context.font = font;
    const fits = value => context.measureText(value).width <= width;
    return lines.flatMap(text => {
      const wrapped = [];
      let line = '';
      for (const word of text.split(/\s+/u).filter(Boolean)) {
        const next = line ? line + ' ' + word : word;
        if (fits(next)) {
          line = next;
          continue;
        }
        if (line) wrapped.push(line);
        line = '';
        for (const { segment } of graphemes.segment(word)) {
          if (line && !fits(line + segment)) {
            wrapped.push(line);
            line = '';
          }
          line += segment;
        }
      }
      return [...wrapped, line];
    });
  }

  // Render scripts unsupported by the PDF's standard fonts with the browser's font shaping.
  return {
    didParseCell({ cell, section }) {
      if (section === 'body' && /[^\x20-\x7e\xa0-\xff\s\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026]/u.test(cell.raw)) {
        cell.styles.overflow = wrapUnicode;
      }
    },
    willDrawCell({ cell }) {
      if (cell.styles.overflow !== wrapUnicode) return;
      unicodeLines = cell.text;
      cell.text = [];
    },
    didDrawCell({ cell }) {
      if (cell.styles.overflow !== wrapUnicode) return;
      cell.text = unicodeLines;
      const availableWidth = cell.width - cell.padding('horizontal');
      unicodeLines.forEach((line, index) => {
        if (!line) return;
        context.font = font;
        canvas.width = Math.ceil(Math.min(availableWidth, context.measureText(line).width + 1) * scale);
        const width = canvas.width / scale;
        context.setTransform(scale, 0, 0, scale, 0, 0);
        context.font = font;
        context.textBaseline = 'middle';
        context.fillStyle = '#1e293b';
        context.fillText(line, 0, lineHeight / 2, width);
        const alignOffset = cell.styles.halign === 'center' ? (availableWidth - width) / 2 : 0;
        doc.addImage(canvas, 'PNG', cell.x + cell.padding('left') + alignOffset,
          cell.y + cell.padding('top') + index * lineHeight, width, lineHeight, undefined, 'FAST');
      });
    },
  };
}
