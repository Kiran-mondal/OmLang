// vscode/scene-svg.js
// Turn a drawing scene into a standalone SVG, so the extension can export
// drawings without needing the Python compiler.

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const DEFAULT_INK = '#58a6ff';

function toSvg(scene) {
  const width = scene.width;
  const height = scene.height;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `  <rect width="${width}" height="${height}" fill="#0d1117"/>`,
  ];

  let ink = DEFAULT_INK;
  for (const entry of scene.ops) {
    const [a, b, c, d] = entry.args;
    switch (entry.op) {
      case 'clear':
        parts.push(`  <rect width="${width}" height="${height}" fill="${escapeXml(a || '#0d1117')}"/>`);
        break;
      case 'color':
        ink = a || DEFAULT_INK;
        break;
      case 'rect':
        parts.push(`  <rect x="${a}" y="${b}" width="${c}" height="${d}" fill="${escapeXml(ink)}"/>`);
        break;
      case 'circle':
        parts.push(`  <circle cx="${a}" cy="${b}" r="${Math.max(0, c)}" fill="${escapeXml(ink)}"/>`);
        break;
      case 'line':
        parts.push(
          `  <line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${escapeXml(ink)}" stroke-width="2"/>`,
        );
        break;
      case 'text': {
        const align = entry.args[3] || 'left';
        const anchor = align === 'right' ? 'end' : align === 'center' ? 'middle' : 'start';
        parts.push(
          `  <text x="${b}" y="${c}" fill="${escapeXml(ink)}" font-size="14" font-family="monospace" ` +
            `text-anchor="${anchor}" dominant-baseline="text-before-edge">${escapeXml(a)}</text>`,
        );
        break;
      }
      default:
        break;
    }
  }

  parts.push('</svg>');
  return `${parts.join('\n')}\n`;
}

module.exports = { toSvg };
