// Gera wallpaper.html (SVG 1920×1080 em escala) e os PNGs com o Chrome/Edge headless.
// Uso: node docs/wallpaper/build.mjs
// Cores e fontes vêm de teacher_authoring_app/src/styles.css e CAPSULE em src/engine/sim.ts.
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const C = {
  bg: '#f5ead8', surface: '#ebddc5', text: '#201e1d', accent: '#c67139', olive: '#7a8a5e',
  n100: '#f9f4ed', n300: '#dcd3c4', n400: '#c0b6a5', n600: '#82796a', n800: '#474238', n900: '#2e2b25',
  a200: '#ffe1d0', a300: '#ffc6a5', o200: '#e1eecc', o300: '#ccdbb2', o700: '#56633f',
};
const CAPSULE = {
  vermelho: { bg: '#d23a30', ink: '#ffffff' },
  verde: { bg: '#3f9b4f', ink: '#ffffff' },
  azul: { bg: '#2f66c9', ink: '#ffffff' },
  amarelo: { bg: '#e8b923', ink: '#2e2b25' },
  branco: { bg: '#f6f2ea', ink: '#2e2b25' },
  preto: { bg: '#22201f', ink: '#f5ead8' },
};

// Mesa de conexões: soquetes quadrados numa grade.
const P = 72;
const COLS = 14;
const ROWS = 7;
const X = (c) => 830 + P * c;
const Y = (r) => 520 + P * r;

const out = [];
const push = (s) => out.push(s);

// ---------- peças ----------
/** Peça entre os soquetes (c1,r1) e (c2,r2), na horizontal ou vertical. */
function piece(kind, a, b, opts = {}) {
  const [c1, r1] = a;
  const [c2, r2] = b;
  const x1 = X(Math.min(c1, c2));
  const x2 = X(Math.max(c1, c2));
  const y1 = Y(Math.min(r1, r2));
  const y2 = Y(Math.max(r1, r2));
  const horiz = r1 === r2;
  const jumper = kind === 'jumper';
  const t = jumper ? 16 : 42; // espessura
  const inset = jumper ? 15 : 5; // deixa o soquete à mostra nas pontas
  const col = CAPSULE[opts.cor || 'branco'];
  let x, y, w, h;
  if (horiz) {
    x = x1 + inset; w = x2 - x1 - 2 * inset; y = y1 - t / 2; h = t;
  } else {
    y = y1 + inset; h = y2 - y1 - 2 * inset; x = x1 - t / 2; w = t;
  }
  const rx = jumper ? 7 : 11;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const g = [];
  if (opts.glow) {
    g.push(`<circle cx="${cx}" cy="${cy}" r="120" fill="url(#ledGlow)"/>`);
  }
  // sombra
  g.push(`<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="${rx}" fill="${C.n900}" opacity=".22"/>`);
  const fill = opts.glow ? 'url(#ledLit)' : col.bg;
  const stroke = opts.cor === 'branco' || !opts.cor ? ` stroke="#b9b2a4" stroke-width="1.5"` : '';
  g.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"${stroke}/>`);
  // brilho em cima, sombra embaixo (como o box-shadow inset do PieceView)
  if (horiz) {
    g.push(`<rect x="${x + 4}" y="${y + 2}" width="${w - 8}" height="${Math.max(2, t * 0.12)}" rx="2" fill="#fff" opacity=".34"/>`);
    g.push(`<rect x="${x + 4}" y="${y + h - Math.max(3, t * 0.12) - 1}" width="${w - 8}" height="${Math.max(3, t * 0.12)}" rx="2" fill="#000" opacity=".22"/>`);
  } else {
    g.push(`<rect x="${x + 2}" y="${y + 4}" width="${Math.max(2, t * 0.12)}" height="${h - 8}" rx="2" fill="#fff" opacity=".34"/>`);
    g.push(`<rect x="${x + w - Math.max(3, t * 0.12) - 1}" y="${y + 4}" width="${Math.max(3, t * 0.12)}" height="${h - 8}" rx="2" fill="#000" opacity=".22"/>`);
  }
  if (opts.stripe) {
    g.push(horiz
      ? `<rect x="${x + 6}" y="${y + 5}" width="9" height="${h - 10}" rx="2" fill="${opts.stripe}"/>`
      : `<rect x="${x + 5}" y="${y + 6}" width="${w - 10}" height="9" rx="2" fill="${opts.stripe}"/>`);
  }
  if (opts.cathode) {
    g.push(`<rect x="${x + w - 12}" y="${y + 5}" width="6" height="${h - 10}" rx="2" fill="#1d1b1a" stroke="#fff" stroke-opacity=".55"/>`);
  }
  if (opts.text) {
    const rot = horiz ? '' : ` transform="rotate(-90 ${cx} ${cy})"`;
    g.push(`<text x="${cx + (opts.stripe && horiz ? 6 : 0) - (opts.cathode ? 5 : 0)}" y="${cy}" dy=".35em" text-anchor="middle" font-family="Figtree" font-weight="700" font-size="${opts.fs || 17}" fill="${col.ink}"${rot}>${opts.text}</text>`);
  }
  if (opts.cap) {
    g.push(`<circle cx="${cx}" cy="${cy}" r="12" fill="#c43c2f" stroke="#7a2019" stroke-width="2"/>`);
    g.push(`<circle cx="${cx - 3}" cy="${cy - 4}" r="4" fill="#fff" opacity=".45"/>`);
  }
  if (opts.flow) {
    // setas de corrente no jumper
    const n = Math.max(1, Math.round((horiz ? w : h) / 75));
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      const px = horiz ? x + w * f : cx;
      const py = horiz ? cy : y + h * f;
      const ang = { r: 0, l: 180, d: 90, u: -90 }[opts.flow];
      g.push(`<path d="M-5 -6 L4 0 L-5 6" fill="none" stroke="${C.accent}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(${px} ${py}) rotate(${ang})"/>`);
    }
  }
  return g.join('');
}

/** Peça solta (fora da mesa), girada. */
function loose(cx, cy, ang, w, h, cor, inner) {
  const col = CAPSULE[cor];
  return `<g transform="translate(${cx} ${cy}) rotate(${ang})">
    <rect x="${-w / 2 + 3}" y="${-h / 2 + 7}" width="${w}" height="${h}" rx="12" fill="${C.n900}" opacity=".2"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="12" fill="${col.bg}"/>
    <rect x="${-w / 2 + 5}" y="${-h / 2 + 2}" width="${w - 10}" height="5" rx="2" fill="#fff" opacity=".3"/>
    <rect x="${-w / 2 + 5}" y="${h / 2 - 7}" width="${w - 10}" height="5" rx="2" fill="#000" opacity=".22"/>
    ${inner(col)}
  </g>`;
}

// ---------- fundo ----------
push(`<rect x="-1000" width="3920" height="1080" fill="${C.bg}"/>`);
push(`<circle cx="1820" cy="80" r="420" fill="${C.a200}" opacity=".7"/>`);
push(`<circle cx="1560" cy="1120" r="300" fill="${C.o200}" opacity=".8"/>`);
push(`<circle cx="120" cy="1060" r="260" fill="${C.o200}" opacity=".45"/>`);
push(`<rect x="-1000" width="3920" height="1080" fill="url(#dots)"/>`);

// trilhas de circuito ao fundo (lado direito, bem suaves)
const traces = [
  'M2400 60 H1700 L1660 100 H1500',
  'M2400 1000 H1880 L1850 1030 H1820',
  'M560 1080 V1020 L600 980 H700',
  'M480 0 V60 L520 100 H640',
  'M560 0 V40 L590 70 H720',
];
for (const d of traces) {
  push(`<path d="${d}" fill="none" stroke="${C.n400}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`);
}
for (const [x, y] of [[1500, 100], [1820, 1030], [700, 980], [640, 100], [720, 70]]) {
  push(`<circle cx="${x}" cy="${y}" r="10" fill="${C.bg}" stroke="${C.n400}" stroke-width="5" opacity=".8"/>`);
}

// ---------- título ----------
push(`<text x="784" y="318" font-family="Caprasimo" font-size="164" fill="${C.text}">Ted<tspan fill="${C.accent}">Tronics</tspan></text>`);
push(`<text x="792" y="392" font-family="Figtree" font-weight="700" font-size="38" letter-spacing="1" fill="${C.o700}">Bancada interativa de eletrônica</text>`);
// selinhos com as cores das cápsulas
['vermelho', 'verde', 'azul', 'amarelo', 'branco', 'preto'].forEach((k, i) => {
  push(`<rect x="${1400 + i * 46}" y="364" width="36" height="36" rx="9" fill="${CAPSULE[k].bg}"${k === 'branco' ? ` stroke="#b9b2a4" stroke-width="1.5"` : ''}/>`);
  push(`<rect x="${1404 + i * 46}" y="366" width="28" height="4" rx="2" fill="#fff" opacity=".35"/>`);
});

// ---------- mesa de conexões ----------
const bx = X(0) - 42;
const by = Y(0) - 42;
const bw = X(COLS - 1) - X(0) + 84;
const bh = Y(ROWS - 1) - Y(0) + 84;
push(`<rect x="${bx + 4}" y="${by + 12}" width="${bw}" height="${bh}" rx="30" fill="${C.n900}" opacity=".16"/>`);
push(`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="30" fill="${C.surface}" stroke="${C.n400}" stroke-width="3"/>`);
push(`<rect x="${bx + 12}" y="${by + 12}" width="${bw - 24}" height="${bh - 24}" rx="20" fill="none" stroke="${C.n300}" stroke-width="2"/>`);
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    push(`<rect x="${X(c) - 13}" y="${Y(r) - 13}" width="26" height="26" rx="5" fill="${C.n800}"/>`);
    push(`<rect x="${X(c) - 8}" y="${Y(r) - 8}" width="16" height="16" rx="3" fill="${C.n900}"/>`);
    push(`<rect x="${X(c) - 11}" y="${Y(r) + 9}" width="22" height="3" rx="1" fill="#fff" opacity=".12"/>`);
  }
}

// circuito: bateria → 220 Ω → LED → botão → volta
const J = (a, b, flow) => piece('jumper', a, b, { flow });
push(J([1, 3], [1, 1], 'u'));
push(J([1, 1], [4, 1], 'r'));
push(J([5, 1], [8, 1], 'r'));
push(J([9, 1], [12, 1], 'r'));
push(J([12, 1], [12, 3], 'd'));
push(J([12, 4], [12, 5], 'd'));
push(J([12, 5], [7, 5], 'l'));
push(J([7, 5], [2, 5], 'l'));
push(J([2, 5], [1, 5], 'l'));
push(piece('comp', [1, 5], [1, 4], { cor: 'vermelho', text: '5 V', fs: 18 }));
push(J([1, 4], [1, 3], 'u'));
push(piece('comp', [4, 1], [5, 1], { cor: 'azul', text: '220 Ω', fs: 15, stripe: '#f28c28' }));
push(piece('comp', [8, 1], [9, 1], { cor: 'verde', glow: true, cathode: true, text: '▶', fs: 18 }));
push(piece('comp', [12, 3], [12, 4], { cor: 'amarelo', cap: true }));


// peças soltas, como se tivessem saído da bandeja
push(loose(1680, 466, 9, 128, 42, 'azul', (c) =>
  `<rect x="-58" y="-16" width="9" height="32" rx="2" fill="#39b96b"/><circle cx="-38" cy="0" r="4" fill="#111"/><circle cx="-27" cy="0" r="4" fill="#111"/><text x="14" y="0" dy=".35em" text-anchor="middle" font-family="Figtree" font-weight="700" font-size="16" fill="${c.ink}">1000 µF</text>`));
push(loose(1450, 470, -7, 150, 46, 'amarelo', () =>
  `<circle cx="0" cy="0" r="15" fill="#f3d26a" stroke="#8a6d12" stroke-width="2"/><rect x="-2" y="-13" width="4" height="12" rx="2" fill="#5a470b"/>`));

push(loose(1200, 462, 4, 160, 52, 'preto', () =>
  `<rect x="-66" y="-17" width="132" height="34" rx="5" fill="#0d1418" stroke="#3a3836" stroke-width="2"/><text x="0" y="0" dy=".35em" text-anchor="middle" font-family="Figtree" font-weight="700" font-size="20" fill="#8fe3ff">5,0 V</text>`));

// ---------- mascote ----------
push(`<image href="assets/hamster-idle.png" x="520" y="742" width="256" height="256" style="image-rendering:pixelated"/>`);
// balão de fala
push(`<g>
  <path d="M470 590 h290 a22 22 0 0 1 22 22 v58 a22 22 0 0 1 -22 22 h-196 l-34 34 l4 -34 h-64 a22 22 0 0 1 -22 -22 v-58 a22 22 0 0 1 22 -22 z" fill="${C.n100}" stroke="${C.n400}" stroke-width="3"/>
  <text x="616" y="632" text-anchor="middle" font-family="Figtree" font-weight="700" font-size="25" fill="${C.text}">Vamos montar</text>
  <text x="616" y="666" text-anchor="middle" font-family="Figtree" font-weight="700" font-size="25" fill="${C.accent}">um circuito?</text>
</g>`);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid meet">
<defs>
  <pattern id="dots" width="36" height="36" patternUnits="userSpaceOnUse">
    <circle cx="18" cy="18" r="2.6" fill="${C.n400}" opacity=".45"/>
  </pattern>
  <radialGradient id="ledGlow">
    <stop offset="0" stop-color="#8ff0a0" stop-opacity=".85"/>
    <stop offset=".45" stop-color="#6ee682" stop-opacity=".35"/>
    <stop offset="1" stop-color="#6ee682" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="ledLit" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#7fe08f"/><stop offset="1" stop-color="#3f9b4f"/>
  </linearGradient>
</defs>
${out.join('\n')}
</svg>`;

const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>TedTronics — papel de parede</title>
<style>
@font-face { font-family: 'Caprasimo'; src: url('assets/caprasimo-latin.woff2') format('woff2'); }
@font-face { font-family: 'Figtree'; font-weight: 400 700; src: url('assets/figtree-latin.woff2') format('woff2'); }
html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; background: ${C.bg}; }
svg { display: block; width: 100vw; height: 100vh; }
</style></head>
<body>
${svg}
</body></html>
`;
writeFileSync(join(here, 'wallpaper.html'), html);
console.log('wallpaper.html escrito');

// ---------- PNGs ----------
const browsers = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];
const browser = browsers.find(existsSync);
if (!browser) {
  console.log('Chrome/Edge não encontrado: abra wallpaper.html e capture a tela.');
  process.exit(0);
}
const url = pathToFileURL(join(here, 'wallpaper.html')).href;
for (const [w, h, vw] of [[1920, 1080, 1920], [2560, 1440, 1920], [2560, 1080, 2560]]) {
  const scale = w / vw; // 2560×1080 = monitor ultrawide: mesma arte, mais fundo dos lados
  const file = join(here, `tedtronics-wallpaper-${w}x${h}.png`);
  execFileSync(browser, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
    `--window-size=${vw},${(vw * h) / w}`, `--force-device-scale-factor=${scale}`,
    '--virtual-time-budget=4000', `--screenshot=${file}`, url,
  ], { stdio: 'inherit' });
  console.log('gerado', file);
}
