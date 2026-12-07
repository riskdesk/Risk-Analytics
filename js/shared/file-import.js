// === File Reading, External Library Loader & SVG Rasterization ===
export const PDFLIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js'
];

export const EXJS = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';

const LIBP = {};

export function loadLib(u) {
  return LIBP[u] || (LIBP[u] = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = u;
    s.onload = res;
    s.onerror = () => {
      delete LIBP[u];
      rej(new Error('Could not load a required library. Check your connection.'));
    };
    document.head.appendChild(s);
  }));
}

export async function saveFile(name, blob) {
  let dl = null;
  try {
    if (typeof claude !== 'undefined' && claude && claude.use) dl = await claude.use('downloads');
  } catch (e) {}
  if (dl) {
    await dl.save({ filename: name, data: blob });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 2000);
}

export function readFile(f, cb) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onprogress = e => {
      if (e.lengthComputable && cb) cb(e.loaded / e.total);
    };
    r.onload = () => res(r.result);
    r.onerror = () => rej(new Error('Could not read the file.'));
    r.readAsArrayBuffer(f);
  });
}

export const LIGHT = {
  bg: '#f4f5f8',
  card: '#ffffff',
  ink: '#14181f',
  mute: '#667085',
  line: '#e3e6ec',
  zero: '#e9ecf2',
  acc: '#1f6feb',
  red: '#d6352b',
  blk: '#1b1f27',
  grn: '#0f7a3d',
  up: '#d6352b',
  dn: '#1f6feb',
  cb: '#3b82f6',
  cw: '#f59e0b'
};

export function svgPng(svg, scale) {
  return new Promise((res, rej) => {
    let s = svg.replace(/var\(--([a-z]+)\)/g, (m, k) => LIGHT[k] || '#888');
    const vb = s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    if (!vb) return rej(new Error('Chart not available.'));
    const w = +vb[1], h = +vb[2];
    s = s.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" font-family="Helvetica,Arial,sans-serif" `);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = w * scale;
      c.height = h * scale;
      const x = c.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0);
      res({ url: c.toDataURL('image/png'), w, h });
    };
    img.onerror = () => rej(new Error('Chart rendering failed.'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  });
}
