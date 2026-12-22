// Generates the Slack notification icons in the parent directory.
//
// Usage: pnpm install && pnpm run generate
//
// Each icon is a 512x512 tile made up of a glyph and metric label on a
// coloured background (the colour reflects the kind of alarm) with the
// service name in a dark footer. Text is converted to paths so the output
// does not depend on the fonts installed on the machine.

const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');
const { Resvg } = require('@resvg/resvg-js');
const sharp = require('sharp');

const OUTPUT = path.resolve(__dirname, '..');

const SIZE = 512;
const FOOTER = 120;
const PADDING = 44;

const fonts = path.dirname(require.resolve('@expo-google-fonts/inter/package.json'));
const LABEL_FONT = opentype.loadSync(path.join(fonts, '800ExtraBold/Inter_800ExtraBold.ttf'));
const SERVICE_FONT = opentype.loadSync(path.join(fonts, '600SemiBold/Inter_600SemiBold.ttf'));

// Background colours, top to bottom, for each kind of alarm.
const THEMES = {
  // Resource pressure eg. CPU, memory, storage and IOPS.
  resource: ['#F7652F', '#E6401E'],
  // Server side errors and failures.
  error: ['#E8344E', '#C21C3A'],
  // Client side errors eg. 4xx and 404s.
  client: ['#5B5FE0', '#3F3DB8'],
  // Informational eg. application specific alarms.
  info: ['#2E9BF0', '#1A73D1'],
};

const FOOTER_COLOUR = '#17171C';

// Glyphs are drawn on a 24x24 grid with a 2 unit round stroke.
const GLYPHS = {
  cpu: `
    <rect x="5" y="5" width="14" height="14" rx="2"/>
    <rect x="9" y="9" width="6" height="6" rx="1"/>
    <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>`,
  memory: `
    <path d="M3 6h18a1 1 0 0 1 1 1v3a2 2 0 0 0 0 4v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-3a2 2 0 0 0 0-4V7a1 1 0 0 1 1-1z"/>
    <path d="M7 10v4M12 10v4M17 10v4M6 18v2M10 18v2M14 18v2M18 18v2"/>`,
  storage: `
    <ellipse cx="12" cy="5" rx="8" ry="3"/>
    <path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/>
    <path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"/>`,
  read: `
    <ellipse cx="8.5" cy="6" rx="6" ry="2.5"/>
    <path d="M2.5 6v12c0 1.38 2.69 2.5 6 2.5s6-1.12 6-2.5V6"/>
    <path d="M2.5 12c0 1.38 2.69 2.5 6 2.5s6-1.12 6-2.5"/>
    <path d="M19.5 20V5M16 8.5l3.5-3.5 3.5 3.5"/>`,
  write: `
    <ellipse cx="8.5" cy="6" rx="6" ry="2.5"/>
    <path d="M2.5 6v12c0 1.38 2.69 2.5 6 2.5s6-1.12 6-2.5V6"/>
    <path d="M2.5 12c0 1.38 2.69 2.5 6 2.5s6-1.12 6-2.5"/>
    <path d="M19.5 4v15M16 15.5l3.5 3.5 3.5-3.5"/>`,
  alert: `
    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
    <path d="M12 9v4M12 17h.01"/>`,
  warning: `
    <circle cx="12" cy="12" r="10"/>
    <path d="M12 7v6M12 17h.01"/>`,
  notfound: `
    <circle cx="10.5" cy="10.5" r="7.5"/>
    <path d="m21 21-5.2-5.2M8 8l5 5M13 8l-5 5"/>`,
  clock: `
    <circle cx="12" cy="12" r="10"/>
    <path d="M12 6v6l4 2"/>`,
  image: `
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <path d="M12 3v12M7 10l5 5 5-5"/>`,
  oom: `
    <path d="M3 6h18a1 1 0 0 1 1 1v3a2 2 0 0 0 0 4v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-3a2 2 0 0 0 0-4V7a1 1 0 0 1 1-1z"/>
    <path d="m9.5 9.5 5 5M14.5 9.5l-5 5"/>`,
  hourglass: `
    <path d="M5 2h14M5 22h14"/>
    <path d="M7 2v3.5a5 5 0 0 0 2.2 4.1L12 12l-2.8 2.4A5 5 0 0 0 7 18.5V22"/>
    <path d="M17 2v3.5a5 5 0 0 1-2.2 4.1L12 12l2.8 2.4a5 5 0 0 1 2.2 4.1V22"/>`,
  drop: `
    <path d="M12 2.5c-3.2 4.2-7 7.6-7 12a7 7 0 0 0 14 0c0-4.4-3.8-7.8-7-12z"/>
    <path d="M9 15.5a3 3 0 0 0 3 3"/>`,
  lambda: `
    <path d="M5 3h3.5L18 21h3M12.2 10 5 21"/>`,
  queue: `
    <rect x="3" y="3" width="18" height="5" rx="1.5"/>
    <rect x="3" y="10" width="18" height="5" rx="1.5"/>
    <rect x="3" y="17" width="11" height="4" rx="1.5"/>
    <path d="M18.5 17.5v4M16.5 19.5l2 2 2-2"/>`,
  message: `
    <path d="M21 11V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h7"/>
    <path d="m2 6.5 9.5 6 9.5-6"/>
    <circle cx="18" cy="18" r="4.5"/>
    <path d="M18 16v2l1.3 1"/>`,
};

const ICONS = [
  { file: 'application_drupal.png', label: 'Drupal', service: 'Application', glyph: 'drop', theme: 'info' },
  { file: 'cloudfront_404.png', label: '404 Errors', service: 'CloudFront', glyph: 'notfound', theme: 'client' },
  { file: 'database_cpu.png', label: 'CPU', service: 'RDS', glyph: 'cpu', theme: 'resource' },
  { file: 'database_disk_queue_depth.png', label: 'Queue Depth', service: 'RDS', glyph: 'queue', theme: 'resource' },
  { file: 'database_memory.png', label: 'Freeable Memory', service: 'RDS', glyph: 'memory', theme: 'resource' },
  { file: 'database_read_iops.png', label: 'Read IOPS', service: 'RDS', glyph: 'read', theme: 'resource' },
  { file: 'database_storage.png', label: 'Storage', service: 'RDS', glyph: 'storage', theme: 'resource' },
  { file: 'database_write_iops.png', label: 'Write IOPS', service: 'RDS', glyph: 'write', theme: 'resource' },
  { file: 'documentdb_cpu.png', label: 'CPU', service: 'DocumentDB', glyph: 'cpu', theme: 'resource' },
  { file: 'documentdb_memory.png', label: 'Freeable Memory', service: 'DocumentDB', glyph: 'memory', theme: 'resource' },
  { file: 'documentdb_read_iops.png', label: 'Read IOPS', service: 'DocumentDB', glyph: 'read', theme: 'resource' },
  { file: 'documentdb_write_iops.png', label: 'Write IOPS', service: 'DocumentDB', glyph: 'write', theme: 'resource' },
  { file: 'dynamodb_read_capacity.png', label: 'Read Capacity', service: 'DynamoDB', glyph: 'read', theme: 'resource' },
  { file: 'dynamodb_write_capacity.png', label: 'Write Capacity', service: 'DynamoDB', glyph: 'write', theme: 'resource' },
  { file: 'ec2_cpu.png', label: 'CPU', service: 'EC2', glyph: 'cpu', theme: 'resource' },
  { file: 'elasticache_cpu.png', label: 'CPU', service: 'ElastiCache', glyph: 'cpu', theme: 'resource' },
  { file: 'elasticsearch_5xx.png', label: '5xx Errors', service: 'Elasticsearch', glyph: 'alert', theme: 'error' },
  { file: 'elasticsearch_cpu.png', label: 'CPU', service: 'Elasticsearch', glyph: 'cpu', theme: 'resource' },
  { file: 'elasticsearch_memory.png', label: 'Memory', service: 'Elasticsearch', glyph: 'memory', theme: 'resource' },
  { file: 'elasticsearch_storage.png', label: 'Storage', service: 'Elasticsearch', glyph: 'storage', theme: 'resource' },
  { file: 'kubernetes_cronjob_failure.png', label: 'Cron Failure', service: 'Kubernetes', glyph: 'clock', theme: 'error' },
  { file: 'kubernetes_errimgpull.png', label: 'ErrImagePull', service: 'Kubernetes', glyph: 'image', theme: 'error' },
  { file: 'kubernetes_pod_oomkilled.png', label: 'OOMKilled', service: 'Kubernetes', glyph: 'oom', theme: 'error' },
  { file: 'kubernetes_pod_pending.jpg', label: 'Pod Pending', service: 'Kubernetes', glyph: 'hourglass', theme: 'resource' },
  { file: 'lambda_errors.jpg', label: 'Errors', service: 'Lambda', glyph: 'lambda', theme: 'error' },
  { file: 'load_balancer_4xx.png', label: '4xx Errors', service: 'Load Balancer', glyph: 'warning', theme: 'client' },
  { file: 'load_balancer_5xx.png', label: '5xx Errors', service: 'Load Balancer', glyph: 'alert', theme: 'error' },
  { file: 'sqs_message_age.png', label: 'Message Age', service: 'SQS', glyph: 'message', theme: 'resource' },
];

// Renders text as a centred path with its baseline at y.
function text(font, value, size, y) {
  const width = font.getAdvanceWidth(value, size);
  return font.getPath(value, (SIZE - width) / 2, y, size).toPathData(2);
}

// Picks a font size (and line breaks) so the label fills the available width.
function fitLabel(label) {
  const available = SIZE - PADDING * 2;
  const single = Math.min(112, available / LABEL_FONT.getAdvanceWidth(label, 1));
  if (single >= 76 || !label.includes(' ')) {
    return { lines: [label], size: single };
  }
  const lines = label.split(' ');
  const widest = Math.max(...lines.map((line) => LABEL_FONT.getAdvanceWidth(line, 1)));
  return { lines, size: Math.min(80, available / widest) };
}

function svg(icon) {
  const [top, bottom] = THEMES[icon.theme];
  const { lines, size } = fitLabel(icon.label);

  const capHeight = (LABEL_FONT.tables.os2.sCapHeight / LABEL_FONT.unitsPerEm) * size;
  const lineGap = size * 0.28;
  const glyphSize = lines.length > 1 ? 100 : 128;
  const glyphGap = lines.length > 1 ? 30 : 40;

  // Vertically centre the glyph and label within the area above the footer.
  const area = SIZE - FOOTER;
  const block = glyphSize + glyphGap + lines.length * capHeight + (lines.length - 1) * lineGap;
  const glyphY = (area - block) / 2;
  const labelPaths = lines.map((line, i) => {
    const baseline = glyphY + glyphSize + glyphGap + capHeight + i * (capHeight + lineGap);
    return `<path d="${text(LABEL_FONT, line, size, baseline)}"/>`;
  });

  const serviceSize = Math.min(48, (SIZE - PADDING * 2) / SERVICE_FONT.getAdvanceWidth(icon.service, 1));
  const serviceCap = (SERVICE_FONT.tables.os2.sCapHeight / SERVICE_FONT.unitsPerEm) * serviceSize;
  const serviceBaseline = area + (FOOTER + serviceCap) / 2;

  const scale = glyphSize / 24;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="${top}"/>
      <stop offset="1" stop-color="${bottom}"/>
    </linearGradient>
  </defs>
  <rect width="${SIZE}" height="${SIZE}" fill="url(#bg)"/>
  <g transform="translate(${(SIZE - glyphSize) / 2} ${glyphY}) scale(${scale})" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[icon.glyph]}
  </g>
  <g fill="#FFFFFF">${labelPaths.join('')}</g>
  <rect y="${area}" width="${SIZE}" height="${FOOTER}" fill="${FOOTER_COLOUR}"/>
  <path fill="#FFFFFF" d="${text(SERVICE_FONT, icon.service, serviceSize, serviceBaseline)}"/>
</svg>`;
}

async function main() {
  for (const icon of ICONS) {
    const png = new Resvg(svg(icon)).render().asPng();
    const image = sharp(png);
    if (icon.file.endsWith('.jpg')) {
      await image.jpeg({ quality: 92, mozjpeg: true }).toFile(path.join(OUTPUT, icon.file));
    } else {
      await image.png({ compressionLevel: 9, palette: false }).toFile(path.join(OUTPUT, icon.file));
    }
    console.log(icon.file);
  }
}

if (process.argv.includes('--svg')) {
  // Handy for previewing a single icon eg. node generate.js --svg database_cpu.png > icon.svg
  const file = process.argv[process.argv.indexOf('--svg') + 1];
  process.stdout.write(svg(ICONS.find((icon) => icon.file === file)));
} else {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { ICONS, svg };
