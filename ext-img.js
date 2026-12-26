let lastExtCanvas = null;
let lastDespCanvas = null;

function buildExtraccionCanvas() {
  const ex = state.extraccion;
  const meRows = ex.meList.length ? ex.meList : [{ origen: '', h: '', g: '', a: '' }];
  const toRows = ex.toList.length ? ex.toList : [{ origen: '', h: '', g: '' }];
  const crRows = ex.crList.length ? ex.crList : [{ origen: '', h: '', a: '', f: '' }];

  const cols = [215, 195, 175, 165, 165, 165, 290];
  const xPos = [0];
  for (let i = 0; i < cols.length; i++) xPos.push(xPos[i] + cols[i]);
  const W = xPos[cols.length];

  const rowH = 52;
  const totalBodyRows = meRows.length + 1 + toRows.length + 1 + crRows.length + 1;
  const H = (2 + totalBodyRows) * rowH;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const BLUE_DARK = '#1c64a8';
  const BLUE_LIGHT = '#a9c4e6';
  const GREY = '#808080';
  const WHITE = '#ffffff';

  function drawCell(c1, r1, c2, r2, bg, text, opt = {}) {
    const x = xPos[c1], y = r1 * rowH;
    const w = xPos[c2 + 1] - x, h = (r2 - r1 + 1) * rowH;
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x, y, w, h);

    if (text === null || text === undefined || text === '') return;
    ctx.fillStyle = opt.color || '#111827';
    ctx.font = `${opt.bold ? 'bold ' : ''}${opt.size || 20}px Arial, Helvetica, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const maxW = w - 18;
    const rawLines = String(text).split('\n');
    const lines = [];
    rawLines.forEach(part => {
      const words = part.split(' ');
      let cur = '';
      words.forEach(wd => {
        const test = cur ? cur + ' ' + wd : wd;
        if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = wd; }
        else cur = test;
      });
      if (cur) lines.push(cur);
    });

    const lh = (opt.size || 20) + 5;
    const startY = y + h / 2 - ((lines.length - 1) * lh) / 2;
    lines.forEach((ln, idx) => ctx.fillText(ln, x + w / 2, startY + idx * lh));
  }

  function fmtVal(v) {
    const s = (v || '').trim();
    return s ? s.replace('.', ',') : '';
  }

  function valColor(type, raw) {
    return checkOutlier(type, raw) ? '#dc2626' : '#111827';
  }

  // Fila 0: Encabezado superior
  drawCell(0, 0, 4, 0, BLUE_DARK, 'EXTRACCIÓN-PRODUCCIÓN', { bold: true, size: 22, color: '#ffffff' });
  drawCell(5, 0, 5, 0, BLUE_DARK, 'TURNO', { bold: true, size: 21, color: '#ffffff' });
  drawCell(6, 0, 6, 0, BLUE_LIGHT, (ex.turno || '18-6').trim() || '18-6', { bold: true, size: 22 });

  // Fila 1: Títulos de columnas
  ['Material', 'Origen', 'HUMEDAD (%)', 'GRASA (%)', 'ACIDEZ (%)', 'FINOS (%)', 'Observación'].forEach((t, i) => {
    drawCell(i, 1, i, 1, BLUE_LIGHT, t, { bold: true, size: 19 });
  });

  // Columna Observación (combinada en todo el cuerpo)
  const obsText = (ex.obs || '').trim();
  drawCell(6, 2, 6, 2 + totalBodyRows - 1, WHITE, obsText, { size: 19 });

  let r = 2;

  // --- BLOQUE 1: MATERIAL EXTRAÍBLE ---
  const meStart = r;
  meRows.forEach(v => {
    drawCell(1, r, 1, r, WHITE, (v.origen || '').trim(), { size: 19 });
    drawCell(2, r, 2, r, WHITE, fmtVal(v.h), { bold: !!checkOutlier('ext_h', v.h), color: valColor('ext_h', v.h), size: 20 });
    drawCell(3, r, 3, r, WHITE, fmtVal(v.g), { bold: !!checkOutlier('ext_g', v.g), color: valColor('ext_g', v.g), size: 20 });
    drawCell(4, r, 4, r, WHITE, fmtVal(v.a), { bold: !!checkOutlier('ext_a', v.a), color: valColor('ext_a', v.a), size: 20 });
    r++;
  });
  drawCell(0, meStart, 0, r - 1, WHITE, 'Material Extraíble', { size: 19 });
  drawCell(5, meStart, 5, r - 1, GREY, '*', { bold: true, size: 20 });

  // Especificación Material Extraíble
  drawCell(0, r, 1, r, BLUE_DARK, 'Especificación', { bold: true, size: 20 });
  drawCell(2, r, 2, r, BLUE_LIGHT, 'De 7 a 10', { bold: true, size: 19 });
  drawCell(3, r, 3, r, BLUE_LIGHT, '>=9,00', { bold: true, size: 19 });
  drawCell(4, r, 4, r, BLUE_LIGHT, '<=7,00', { bold: true, size: 19 });
  drawCell(5, r, 5, r, GREY, '*', { bold: true, size: 20 });
  r++;

  // --- BLOQUE 2: TORTA INTEGRAL ---
  const toStart = r;
  toRows.forEach(v => {
    drawCell(1, r, 1, r, WHITE, (v.origen || '').trim(), { size: 19 });
    drawCell(2, r, 2, r, WHITE, fmtVal(v.h), { bold: !!checkOutlier('tor_h', v.h), color: valColor('tor_h', v.h), size: 20 });
    drawCell(3, r, 3, r, WHITE, fmtVal(v.g), { bold: !!checkOutlier('tor_g', v.g), color: valColor('tor_g', v.g), size: 20 });
    r++;
  });
  drawCell(0, toStart, 0, r - 1, WHITE, 'Torta Integral', { size: 19 });
  drawCell(4, toStart, 5, r - 1, GREY, '*', { bold: true, size: 20 });

  // Especificación Torta Integral
  drawCell(0, r, 1, r, BLUE_DARK, 'Especificación', { bold: true, size: 20 });
  drawCell(2, r, 2, r, BLUE_LIGHT, 'De 9 a 12', { bold: true, size: 19 });
  drawCell(3, r, 3, r, BLUE_LIGHT, '<= 0,8', { bold: true, size: 19 });
  drawCell(4, r, 5, r, GREY, '*', { bold: true, size: 20 });
  r++;

  // --- BLOQUE 3: ACEITE CRUDO PRODUCCIÓN ---
  const crStart = r;
  crRows.forEach(v => {
    drawCell(1, r, 1, r, WHITE, (v.origen || '').trim(), { size: 19 });
    drawCell(2, r, 2, r, WHITE, fmtVal(v.h), { bold: !!checkOutlier('cru_h', v.h), color: valColor('cru_h', v.h), size: 20 });
    drawCell(4, r, 4, r, WHITE, fmtVal(v.a), { bold: !!checkOutlier('cru_a', v.a), color: valColor('cru_a', v.a), size: 20 });
    drawCell(5, r, 5, r, WHITE, fmtVal(v.f), { bold: !!checkOutlier('cru_f', v.f), color: valColor('cru_f', v.f), size: 20 });
    r++;
  });
  drawCell(0, crStart, 0, r - 1, WHITE, 'Aceite Crudo\nProducción', { size: 19 });
  drawCell(3, crStart, 3, r - 1, GREY, '*', { bold: true, size: 20 });

  // Especificación Aceite Crudo Producción
  drawCell(0, r, 1, r, BLUE_DARK, 'Especificación', { bold: true, size: 20 });
  drawCell(2, r, 2, r, BLUE_LIGHT, '<= 1,0', { bold: true, size: 19 });
  drawCell(3, r, 3, r, GREY, '*', { bold: true, size: 20 });
  drawCell(4, r, 4, r, BLUE_LIGHT, '<= 6,50', { bold: true, size: 19 });
  drawCell(5, r, 5, r, BLUE_LIGHT, '<= 0,80', { bold: true, size: 19 });

  lastExtCanvas = canvas;
  return canvas;
}

function renderExtraccionImage() {
  const img = document.getElementById('extImgPreview');
  if (!img) return;
  const canvas = buildExtraccionCanvas();
  img.src = canvas.toDataURL('image/png');
}

function downloadExtraccionImage() {
  if (!confirmOutliers()) return;
  const canvas = buildExtraccionCanvas();
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `extraccion-turno-${(state.extraccion.turno || '18-6').replace(/[^a-zA-Z0-9-]/g, '')}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  showToast('Imagen descargada');
}

function shareExtraccionImage() {
  if (!confirmOutliers()) return;
  const canvas = buildExtraccionCanvas();
  canvas.toBlob(async blob => {
    if (!blob) return;
    const fname = `extraccion-turno-${(state.extraccion.turno || '18-6').replace(/[^a-zA-Z0-9-]/g, '')}.png`;
    const file = new File([blob], fname, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Extracción - Producción' });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    downloadExtraccionImage();
  }, 'image/png');
}

// ==========================================
// EXTRACCIÓN - DESPACHO
// ==========================================
function buildDespachoCanvas() {
  const dp = state.despacho;
  const dpRows = (dp.list && dp.list.length) ? dp.list : [{ origen: 'T4', h: '', a: '', f: '' }];

  const cols = [220, 130, 175, 175, 175, 260];
  const xPos = [0];
  for (let i = 0; i < cols.length; i++) xPos.push(xPos[i] + cols[i]);
  const W = xPos[cols.length];

  const rowH = 52;
  const BLUE_DARK = '#1c64a8';
  const BLUE_LIGHT = '#a9c4e6';
  const SPEC_TEXT = '#1c4e91';
  const WHITE = '#ffffff';

  function wrapText(ctx, text, maxW) {
    const rawLines = String(text).split('\n');
    const lines = [];
    rawLines.forEach(part => {
      const words = part.split(' ');
      let cur = '';
      words.forEach(wd => {
        const test = cur ? cur + ' ' + wd : wd;
        if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = wd; }
        else cur = test;
      });
      if (cur) lines.push(cur);
    });
    return lines;
  }

  const obsText = (dp.obs || '').trim();
  const tempCtx = document.createElement('canvas').getContext('2d');
  tempCtx.font = '19px Arial, Helvetica, sans-serif';
  const obsLinesCount = obsText ? wrapText(tempCtx, obsText, cols[5] - 18).length : 1;
  const minBodyH = Math.max((dpRows.length + 1) * rowH, obsLinesCount * 24 + 24);
  const dataRowH = Math.max(rowH, Math.ceil((minBodyH - rowH) / dpRows.length));
  const H = 2 * rowH + dpRows.length * dataRowH + rowH;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  function drawBox(x, y, w, h, bg, text, opt = {}) {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x, y, w, h);

    if (text === null || text === undefined || text === '') return;
    const size = opt.size || 20;
    ctx.fillStyle = opt.color || '#111827';
    ctx.font = `${opt.bold ? 'bold ' : ''}${size}px Arial, Helvetica, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lines = wrapText(ctx, text, w - 18);
    const lh = size + 5;
    const startY = y + h / 2 - ((lines.length - 1) * lh) / 2;
    lines.forEach((ln, idx) => ctx.fillText(ln, x + w / 2, startY + idx * lh));
  }

  function fmtVal(v) {
    const s = (v || '').trim();
    return s ? s.replace('.', ',') : '';
  }

  function valColor(type, raw) {
    return checkOutlier(type, raw) ? '#dc2626' : '#111827';
  }

  // Fila 0: Encabezado superior
  drawBox(xPos[0], 0, xPos[4] - xPos[0], rowH, BLUE_DARK, 'EXTRACCIÓN - DESPACHO', { bold: true, size: 22, color: '#ffffff' });
  drawBox(xPos[4], 0, cols[4], rowH, BLUE_DARK, 'TURNO', { bold: true, size: 21, color: '#ffffff' });
  drawBox(xPos[5], 0, cols[5], rowH, BLUE_LIGHT, (dp.turno || '18-6').trim() || '18-6', { bold: true, size: 22 });

  // Fila 1: Títulos de columnas
  ['Material', 'Origen', 'HUMEDAD (%)', 'ACIDEZ (%)', 'FINOS (%)', 'Observación'].forEach((t, i) => {
    drawBox(xPos[i], rowH, cols[i], rowH, BLUE_LIGHT, t, { bold: true, size: 19 });
  });

  // Filas de datos
  const bodyY = 2 * rowH;
  drawBox(xPos[0], bodyY, cols[0], dpRows.length * dataRowH, WHITE, 'Aceite Crudo\nDespacho', { size: 19 });
  dpRows.forEach((v, i) => {
    const y = bodyY + i * dataRowH;
    drawBox(xPos[1], y, cols[1], dataRowH, WHITE, (v.origen || '').trim(), { size: 19 });
    drawBox(xPos[2], y, cols[2], dataRowH, WHITE, fmtVal(v.h), { bold: !!checkOutlier('cru_h', v.h), color: valColor('cru_h', v.h), size: 20 });
    drawBox(xPos[3], y, cols[3], dataRowH, WHITE, fmtVal(v.a), { bold: !!checkOutlier('cru_a', v.a), color: valColor('cru_a', v.a), size: 20 });
    drawBox(xPos[4], y, cols[4], dataRowH, WHITE, fmtVal(v.f), { bold: !!checkOutlier('cru_f', v.f), color: valColor('cru_f', v.f), size: 20 });
  });

  // Fila Especificación
  const specY = bodyY + dpRows.length * dataRowH;
  drawBox(xPos[0], specY, xPos[2] - xPos[0], rowH, BLUE_DARK, 'Especificación', { bold: true, size: 20 });
  drawBox(xPos[2], specY, cols[2], rowH, WHITE, '<= 1,0', { bold: true, size: 20, color: SPEC_TEXT });
  drawBox(xPos[3], specY, cols[3], rowH, WHITE, '<= 6,50', { bold: true, size: 20, color: SPEC_TEXT });
  drawBox(xPos[4], specY, cols[4], rowH, WHITE, '<= 0,80', { bold: true, size: 20, color: SPEC_TEXT });

  // Columna Observación (combinada en datos + especificación)
  drawBox(xPos[5], bodyY, cols[5], dpRows.length * dataRowH + rowH, WHITE, obsText, { size: 19 });

  lastDespCanvas = canvas;
  return canvas;
}

function renderDespachoImage() {
  const img = document.getElementById('despImgPreview');
  if (!img) return;
  const canvas = buildDespachoCanvas();
  img.src = canvas.toDataURL('image/png');
}

function downloadDespachoImage() {
  if (!confirmOutliers()) return;
  const canvas = buildDespachoCanvas();
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `despacho-turno-${(state.despacho.turno || '18-6').replace(/[^a-zA-Z0-9-]/g, '')}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  showToast('Imagen descargada');
}

function shareDespachoImage() {
  if (!confirmOutliers()) return;
  const canvas = buildDespachoCanvas();
  canvas.toBlob(async blob => {
    if (!blob) return;
    const fname = `despacho-turno-${(state.despacho.turno || '18-6').replace(/[^a-zA-Z0-9-]/g, '')}.png`;
    const file = new File([blob], fname, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Extracción - Despacho' });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    downloadDespachoImage();
  }, 'image/png');
}
