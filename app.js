const STORAGE_KEY = 'wa_plantillas_v1';
const EMOJIS = ['❌', '⚠️', '✅'];
const LAB_PUNTOS = ['1', '2', '6', '7', '8', '9', '10', '11'];
const LAB_LABELS = { '1': 'Rov 1', '2': 'Rov 2', '6': 'Sig 6', '7': 'Sig 7', '8': 'Sig 8', '9': 'Sig 9', '10': 'Sig 10', '11': 'Sig 11' };
const MAT_GRUPOS = ['R1-R2', '6-7', '8-9', '10-11'];
const MAT_CODIGOS = ['H187', 'H173', 'H098'];

const ENDO_PUNTOS = ['P2', 'P3', 'P4'];
const ENDO_TIPOS = [
  { v: 'Blanco', l: 'Blanco' },
  { v: 'Amarillo', l: 'Amarillo' },
  { v: 'Mezcla', l: 'Mezcla' },
  { v: 'Integral', l: 'Integral' },
  { v: '', l: 'Ninguno' }
];
const LAM_LINEAS = ['L1', 'L2', 'L3', 'L4', 'L5'];
const HOJUELA_LINEAS = ['L1', 'L2'];
const HIERRO_PUNTOS = ['H1', 'H2', 'H3'];
const EXTRACTORES = ['E200', 'E300'];
const TANQUES = ['4', '5', '6'];

const RANGES = {
  h: { min: 6, max: 18, label: '%H' },
  g: { min: 0.1, max: 5, label: '%G' },
  l: { min: 70, max: 95, label: 'Color *L' },
  b: { min: 5, max: 25, label: 'Color *b' },
  visc: { min: 40, max: 220, label: 'Viscosidad' },
  malla: { min: 0, max: 100, label: 'Malla' },
  hierro: { min: 40, max: 80, label: 'Hierro (ppm)' },
  ext_h: { min: 7, max: 10, label: 'Mat. Extraíble *H*' },
  ext_g: { min: 9, max: 100, label: 'Mat. Extraíble *G*' },
  ext_a: { min: 0, max: 7, label: 'Mat. Extraíble *A*' },
  tor_h: { min: 9, max: 12, label: 'Torta *H*' },
  tor_g: { min: 0, max: 0.8, label: 'Torta *G*' },
  cru_h: { min: 0, max: 1, label: 'Crudo *H*' },
  cru_a: { min: 0, max: 6.5, label: 'Crudo *A*' },
  cru_f: { min: 0, max: 0.8, label: 'Crudo *F*' }
};

let deferredPrompt = null;
let state = loadState();

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; });
if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) {
  window.addEventListener('DOMContentLoaded', () => { const b = document.getElementById('btnInstall'); if (b) b.style.display = 'none'; });
}
async function triggerInstall() {
  if (deferredPrompt) { deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; }
  else document.getElementById('installModal').classList.add('open');
}
function closeInstallModal() { document.getElementById('installModal').classList.remove('open'); }

function newMeItem() { return { origen: '', h: '', hSt: '', g: '', gSt: '', a: '', aSt: '' }; }

function defaultState() {
  return {
    activeTemplate: 'lab_central',
    lab_central: { activePuntos: ['11'], materials: {}, values: {} },
    endospermo: { hora: '', activePuntos: ['P3', 'P4'], values: { P2: { tipo: 'Blanco' }, P3: { tipo: 'Blanco' }, P4: { tipo: 'Blanco' } } },
    laminacion: { hora: '', activeLineas: ['L1', 'L4', 'L5'], values: {} },
    hojuela: { activeLineas: ['L2'], values: {} },
    hierro: { activePuntos: ['H1', 'H2', 'H3'], values: {} },
    extraccion: { meList: [newMeItem()], toActivos: ['E200', 'E300'], to: {}, crActivos: ['4'], cr: {} }
  };
}

function loadState() {
  const def = defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw);
    const lab = { ...def.lab_central, ...(p.lab_central || {}), materials: { ...(p.lab_central?.materials || {}) } };
    const endo = { ...def.endospermo, ...(p.endospermo || {}) };
    endo.activePuntos = (endo.activePuntos || []).filter(x => ENDO_PUNTOS.includes(x));
    const lam = { ...def.laminacion, ...(p.laminacion || {}) };
    lam.activeLineas = (lam.activeLineas || []).filter(x => LAM_LINEAS.includes(x));
    const hoj = { ...def.hojuela, ...(p.hojuela || {}) };
    hoj.activeLineas = (hoj.activeLineas || []).filter(x => HOJUELA_LINEAS.includes(x));
    const hie = { ...def.hierro, ...(p.hierro || {}) };
    hie.activePuntos = (hie.activePuntos || []).filter(x => HIERRO_PUNTOS.includes(x));
    const extRaw = p.extraccion || {};
    const meList = Array.isArray(extRaw.meList) && extRaw.meList.length ? extRaw.meList : [newMeItem()];
    const ext = { ...def.extraccion, ...extRaw, meList };
    return { activeTemplate: p.activeTemplate || def.activeTemplate, lab_central: lab, endospermo: endo, laminacion: lam, hojuela: hoj, hierro: hie, extraccion: ext };
  } catch (e) { return def; }
}

function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }
function switchTemplate(tpl) { state.activeTemplate = tpl; saveState(); renderApp(); }
function nowHHMM() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
function setHoraNow(tpl) { state[tpl].hora = nowHHMM(); saveState(); renderApp(); }
function setHoraVal(tpl, val) { state[tpl].hora = val; saveState(); updatePreview(); }

function toggleItem(tpl, listKey, id) {
  const arr = state[tpl][listKey];
  const idx = arr.indexOf(id);
  if (idx === -1) {
    arr.push(id);
    if (tpl === 'endospermo' && !state.endospermo.values[id]) state.endospermo.values[id] = { tipo: 'Blanco' };
  } else arr.splice(idx, 1);
  saveState(); renderApp();
}

function removeItem(tpl, listKey, id, mapKey = 'values') {
  state[tpl][listKey] = state[tpl][listKey].filter(x => x !== id);
  delete state[tpl][mapKey][id];
  saveState(); renderApp();
}

function setVal(tpl, id, field, val, reRender = false, mapKey = 'values') {
  if (!state[tpl][mapKey][id]) state[tpl][mapKey][id] = {};
  state[tpl][mapKey][id][field] = val;
  saveState();
  if (reRender) { renderApp(); return; }
  if (tpl === 'hojuela') updateMallasBadge(id);
  refreshAlerts(); updatePreview();
}

function setMat(grp, val, reRender = false) {
  const cur = state.lab_central.materials[grp] || '';
  state.lab_central.materials[grp] = (reRender && cur === val) ? '' : val;
  saveState();
  if (reRender) renderApp();
  else updatePreview();
}

function addMeRecord() {
  state.extraccion.meList.push(newMeItem());
  saveState(); renderApp();
}

function removeMeRecord(idx) {
  state.extraccion.meList.splice(idx, 1);
  if (!state.extraccion.meList.length) state.extraccion.meList.push(newMeItem());
  saveState(); renderApp();
}

function setMeVal(idx, field, val) {
  if (!state.extraccion.meList[idx]) return;
  state.extraccion.meList[idx][field] = val;
  saveState(); refreshAlerts(); updatePreview();
}

function setMeStatus(btn, idx, field, em) {
  if (!state.extraccion.meList[idx]) return;
  const next = state.extraccion.meList[idx][field] === em ? '' : em;
  state.extraccion.meList[idx][field] = next;
  saveState();
  btn.parentElement.querySelectorAll('.st-btn').forEach(b => {
    b.className = 'st-btn' + (b.textContent === next ? (next === '❌' ? ' err' : next === '⚠️' ? ' warn' : ' ok') : '');
  });
  updatePreview();
}

function applyMeFix(idx, field, fixedVal) {
  if (!state.extraccion.meList[idx]) return;
  state.extraccion.meList[idx][field] = fixedVal;
  saveState(); renderApp(); showToast('Corregido a ' + fixedVal);
}

function applyFix(tpl, id, field, fixedVal, mapKey = 'values') {
  if (!state[tpl][mapKey][id]) state[tpl][mapKey][id] = {};
  state[tpl][mapKey][id][field] = fixedVal;
  saveState(); renderApp(); showToast('Corregido a ' + fixedVal);
}

/* --- VALIDADOR DE ESPECIFICACIONES --- */
function checkOutlier(type, raw) {
  const s = (raw || '').trim();
  if (!s) return null;
  const num = Number(s.replace(',', '.'));
  const cfg = RANGES[type];
  if (isNaN(num)) return { msg: `${cfg.label}: formato inválido (${s})`, fix: null };
  if (num >= cfg.min && num <= cfg.max) return null;

  const digits = s.replace(/[.,]/g, '');
  let fix = null;
  if (/^\d{3,6}$/.test(digits)) {
    const cand = Number(digits) / 100;
    if (cand >= cfg.min && cand <= cfg.max) fix = cand.toFixed(2);
  }
  const msg = fix
    ? `⚠️ ${cfg.label} atípico (${s}). ¿Quisiste decir ${fix}?`
    : `⚠️ ${cfg.label} fuera de especificación (${cfg.min}–${cfg.max})`;
  return { msg, fix };
}

function evalGroup(tpl, id, groupId, items, mapKey = 'values') {
  const box = document.getElementById(`warn_${tpl}_${mapKey}_${id}_${groupId}`);
  const alerts = [];
  items.forEach(([field, type, customLabel]) => {
    const val = ((state[tpl][mapKey] || {})[id] || {})[field] || '';
    const res = checkOutlier(type, val);
    const inp = document.getElementById(`inp_${tpl}_${mapKey}_${id}_${field}`);
    if (inp) inp.classList.toggle('inp-outlier', !!res);
    if (res) {
      const text = customLabel ? res.msg.replace(RANGES[type].label, customLabel) : res.msg;
      const btn = res.fix ? `<button type="button" class="btn-fix" onclick="applyFix('${tpl}','${id}','${field}','${res.fix}','${mapKey}')">Corregir a ${res.fix}</button>` : '';
      alerts.push(`<div class="outlier-alert"><span>${escHtml(text)}</span>${btn}</div>`);
    }
  });
  if (box) box.innerHTML = alerts.join('');
}

function refreshAlerts() {
  const t = state.activeTemplate;
  if (t === 'lab_central') {
    state.lab_central.activePuntos.forEach(p => {
      evalGroup('lab_central', p, 'hg', [['h', 'h'], ['g', 'g']]);
      evalGroup('lab_central', p, 'col', [['l', 'l'], ['b', 'b']]);
      evalGroup('lab_central', p, 'visc', [['visc', 'visc']]);
    });
  } else if (t === 'endospermo') {
    state.endospermo.activePuntos.forEach(p => evalGroup('endospermo', p, 'gh', [['g', 'g'], ['h', 'h']]));
  } else if (t === 'laminacion') {
    state.laminacion.activeLineas.forEach(l => {
      evalGroup('laminacion', l, 'h', [['h', 'h']]);
      evalGroup('laminacion', l, 'col', [['l', 'l'], ['b', 'b']]);
      evalGroup('laminacion', l, 'visc', [['visc', 'visc']]);
    });
  } else if (t === 'hojuela') {
    state.hojuela.activeLineas.forEach(l => {
      evalGroup('hojuela', l, 'hg', [['h', 'h'], ['g', 'g']]);
      evalGroup('hojuela', l, 'mallas', [['m35', 'malla', 'M#3.5'], ['m6', 'malla', 'M#6'], ['m80', 'malla', 'M#80'], ['fondo', 'malla', 'Fondo']]);
    });
  } else if (t === 'hierro') {
    state.hierro.activePuntos.forEach(p => evalGroup('hierro', p, 'val', [['val', 'hierro']]));
  } else if (t === 'extraccion') {
    state.extraccion.meList.forEach((v, idx) => {
      const box = document.getElementById(`warn_me_${idx}`);
      const alerts = [];
      [['h', 'ext_h'], ['g', 'ext_g'], ['a', 'ext_a']].forEach(([field, type]) => {
        const res = checkOutlier(type, v[field] || '');
        const inp = document.getElementById(`inp_me_${idx}_${field}`);
        if (inp) inp.classList.toggle('inp-outlier', !!res);
        if (res) {
          const btn = res.fix ? `<button type="button" class="btn-fix" onclick="applyMeFix(${idx},'${field}','${res.fix}')">Corregir a ${res.fix}</button>` : '';
          alerts.push(`<div class="outlier-alert"><span>${escHtml(res.msg)}</span>${btn}</div>`);
        }
      });
      if (box) box.innerHTML = alerts.join('');
    });
    state.extraccion.toActivos.forEach(e => evalGroup('extraccion', e, 'all', [['h', 'tor_h'], ['g', 'tor_g']], 'to'));
    state.extraccion.crActivos.forEach(q => evalGroup('extraccion', q, 'all', [['h', 'cru_h'], ['a', 'cru_a'], ['f', 'cru_f']], 'cr'));
  }
}

function collectOutliers() {
  const list = [];
  const t = state.activeTemplate;
  const check = (who, type, raw) => { const r = checkOutlier(type, raw); if (r) list.push(`• ${who}: ${raw}${r.fix ? ` (¿${r.fix}?)` : ''}`); };
  if (t === 'lab_central') {
    LAB_PUNTOS.filter(p => state.lab_central.activePuntos.includes(p)).forEach(p => {
      const v = state.lab_central.values[p] || {};
      check(`${LAB_LABELS[p]} (%H)`, 'h', v.h); check(`${LAB_LABELS[p]} (%G)`, 'g', v.g);
      check(`${LAB_LABELS[p]} (*L)`, 'l', v.l); check(`${LAB_LABELS[p]} (*b)`, 'b', v.b);
      check(`${LAB_LABELS[p]} (Viscosidad)`, 'visc', v.visc);
    });
  } else if (t === 'endospermo') {
    ENDO_PUNTOS.filter(p => state.endospermo.activePuntos.includes(p)).forEach(p => {
      const v = state.endospermo.values[p] || {};
      check(`${p} (%G)`, 'g', v.g); check(`${p} (%H)`, 'h', v.h);
    });
  } else if (t === 'laminacion') {
    LAM_LINEAS.filter(l => state.laminacion.activeLineas.includes(l)).forEach(l => {
      const v = state.laminacion.values[l] || {};
      check(`Laminación ${l.slice(1)} (%H)`, 'h', v.h); check(`Laminación ${l.slice(1)} (*L)`, 'l', v.l);
      check(`Laminación ${l.slice(1)} (*b)`, 'b', v.b); check(`Laminación ${l.slice(1)} (Viscosidad)`, 'visc', v.visc);
    });
  } else if (t === 'hojuela') {
    HOJUELA_LINEAS.filter(l => state.hojuela.activeLineas.includes(l)).forEach(l => {
      const v = state.hojuela.values[l] || {};
      check(`Laminación ${l.slice(1)} (%H)`, 'h', v.h); check(`Laminación ${l.slice(1)} (%G)`, 'g', v.g);
      check(`Laminación ${l.slice(1)} (M#3.5)`, 'malla', v.m35); check(`Laminación ${l.slice(1)} (M#6)`, 'malla', v.m6);
      check(`Laminación ${l.slice(1)} (M#80)`, 'malla', v.m80); check(`Laminación ${l.slice(1)} (Fondo)`, 'malla', v.fondo);
    });
  } else if (t === 'hierro') {
    HIERRO_PUNTOS.filter(p => state.hierro.activePuntos.includes(p)).forEach(p => {
      check(`${p} (Hierro)`, 'hierro', (state.hierro.values[p] || {}).val);
    });
  } else if (t === 'extraccion') {
    state.extraccion.meList.forEach((v, idx) => {
      const tag = (v.origen || '').trim() || `Mat. Extraíble #${idx + 1}`;
      check(`${tag} (H)`, 'ext_h', v.h); check(`${tag} (G)`, 'ext_g', v.g); check(`${tag} (A)`, 'ext_a', v.a);
    });
    state.extraccion.toActivos.forEach(e => { const v = state.extraccion.to[e] || {}; check(`Torta ${e} (H)`, 'tor_h', v.h); check(`Torta ${e} (G)`, 'tor_g', v.g); });
    state.extraccion.crActivos.forEach(q => { const v = state.extraccion.cr[q] || {}; check(`Crudo T${q} (H)`, 'cru_h', v.h); check(`Crudo T${q} (A)`, 'cru_a', v.a); check(`Crudo T${q} (F)`, 'cru_f', v.f); });
  }
  return list;
}

function statusPicker(tpl, id, field, cur, sz = '', mapKey = 'values') {
  return `<div class="st-grp ${sz}">` + EMOJIS.map(em => {
    const cls = cur === em ? (em === '❌' ? 'err' : em === '⚠️' ? 'warn' : 'ok') : '';
    return `<button type="button" class="st-btn ${cls}" onclick="setStatus(this,'${tpl}','${id}','${field}','${em}','${mapKey}')">${em}</button>`;
  }).join('') + `</div>`;
}

function meStatusPicker(idx, field, cur) {
  return `<div class="st-grp">` + EMOJIS.map(em => {
    const cls = cur === em ? (em === '❌' ? 'err' : em === '⚠️' ? 'warn' : 'ok') : '';
    return `<button type="button" class="st-btn ${cls}" onclick="setMeStatus(this,${idx},'${field}','${em}')">${em}</button>`;
  }).join('') + `</div>`;
}

function setStatus(btn, tpl, id, field, em, mapKey = 'values') {
  if (!state[tpl][mapKey][id]) state[tpl][mapKey][id] = {};
  const next = state[tpl][mapKey][id][field] === em ? '' : em;
  state[tpl][mapKey][id][field] = next;
  saveState();
  btn.parentElement.querySelectorAll('.st-btn').forEach(b => {
    b.className = 'st-btn' + (b.textContent === next ? (next === '❌' ? ' err' : next === '⚠️' ? ' warn' : ' ok') : '');
  });
  updatePreview();
}

/* --- 1. LAB CENTRAL --- */
function msgLabCentral() {
  const { activePuntos, materials, values } = state.lab_central;
  const matLines = [];
  MAT_GRUPOS.forEach(g => { const m = (materials[g] || '').trim(); if (m) matLines.push(`${g}: ${m}`); });

  const hg = [], col = [], visc = [];
  LAB_PUNTOS.forEach(p => {
    if (!activePuntos.includes(p) || !values[p]) return;
    const v = values[p];
    const h = (v.h || '').trim(), g = (v.g || '').trim();
    if (h || g) hg.push(`${p}. ${h}/${g}${v.hgSt || ''}`);
    const l = (v.l || '').trim(), b = (v.b || '').trim();
    if (l || b) col.push(`${p}. ${l}/${b}${v.colSt || ''}`);
    const vi = (v.visc || '').trim();
    if (vi) visc.push(`${p}. ${vi}${v.viscSt || ''}`);
  });
  const sec = ['*LABORATORIO CENTRAL*'];
  if (matLines.length) sec.push('*MATERIAL*\n' + matLines.join('\n'));
  if (hg.length) sec.push('*%H/%G*\n' + hg.join('\n'));
  if (col.length) sec.push('*COLOR *L/*b*\n' + col.join('\n'));
  if (visc.length) sec.push('*VISCOSIDAD*\n' + visc.join('\n'));
  return sec.length === 1 ? sec[0] + '\n\n(Sin datos cargados)' : sec[0] + '\n\n\n' + sec.slice(1).join('\n\n');
}

function renderLabCentral() {
  const { activePuntos, materials, values } = state.lab_central;
  const matCard = `<div class="card"><div class="section-title">Material por grupo (oculta los vacíos)</div>` +
    MAT_GRUPOS.map(g => {
      const cur = materials[g] || '';
      const chips = MAT_CODIGOS.map(c => `<button type="button" class="chip-btn ${cur === c ? 'active' : ''}" onclick="setMat('${g}','${c}',true)">${c}</button>`).join('');
      return `<div class="mat-row"><div class="mat-top"><span class="mat-grp-tag">${g}</span><div class="mat-chips">${chips}</div></div>
        <input type="text" placeholder="Otro material..." value="${esc(cur)}" oninput="setMat('${g}',this.value)" /></div>`;
    }).join('') + `</div>`;

  const active = LAB_PUNTOS.filter(p => activePuntos.includes(p));
  const pills = LAB_PUNTOS.map(p => `<button type="button" class="pill-btn ${activePuntos.includes(p) ? 'active' : ''}" onclick="toggleItem('lab_central','activePuntos','${p}')">${LAB_LABELS[p]}</button>`).join('');
  const cards = !active.length
    ? `<div class="card empty-hint">Selecciona arriba los puntos (Rov / Sig) que vas a reportar.</div>`
    : active.map(p => {
      const v = values[p] || {};
      return `<div class="card punto-card">
        <div class="punto-header"><span class="punto-badge">${LAB_LABELS[p]}</span><button type="button" class="btn-remove" onclick="removeItem('lab_central','activePuntos','${p}')">Quitar</button></div>
        <div class="field-group">
          <div class="field-label"><span>%H / %G</span>${statusPicker('lab_central', p, 'hgSt', v.hgSt || '', 'compact')}</div>
          <div class="dual-input">
            <input id="inp_lab_central_values_${p}_h" type="text" inputmode="decimal" placeholder="%H" value="${esc(v.h)}" oninput="setVal('lab_central','${p}','h',this.value)" />
            <span class="slash-sep">/</span>
            <input id="inp_lab_central_values_${p}_g" type="text" inputmode="decimal" placeholder="%G" value="${esc(v.g)}" oninput="setVal('lab_central','${p}','g',this.value)" />
          </div>
          <div class="outlier-box" id="warn_lab_central_values_${p}_hg"></div>
        </div>
        <div class="field-group">
          <div class="field-label"><span>COLOR *L / *b</span>${statusPicker('lab_central', p, 'colSt', v.colSt || '', 'compact')}</div>
          <div class="dual-input">
            <input id="inp_lab_central_values_${p}_l" type="text" inputmode="decimal" placeholder="*L" value="${esc(v.l)}" oninput="setVal('lab_central','${p}','l',this.value)" />
            <span class="slash-sep">/</span>
            <input id="inp_lab_central_values_${p}_b" type="text" inputmode="decimal" placeholder="*b" value="${esc(v.b)}" oninput="setVal('lab_central','${p}','b',this.value)" />
          </div>
          <div class="outlier-box" id="warn_lab_central_values_${p}_col"></div>
        </div>
        <div class="field-group">
          <label class="field-label">VISCOSIDAD</label>
          <div class="input-status">
            <input id="inp_lab_central_values_${p}_visc" type="text" inputmode="decimal" placeholder="Ej. 127.89" value="${esc(v.visc)}" oninput="setVal('lab_central','${p}','visc',this.value)" />
            ${statusPicker('lab_central', p, 'viscSt', v.viscSt || '')}
          </div>
          <div class="outlier-box" id="warn_lab_central_values_${p}_visc"></div>
        </div>
      </div>`;
    }).join('');
  return `${matCard}<div class="card"><div class="section-title">Puntos a reportar (oculta los vacíos)</div><div class="pills-grid">${pills}</div></div>${cards}`;
}

/* --- 2. ENDOSPERMO (sin la palabra "Punto") --- */
function msgEndospermo() {
  const { hora, activePuntos, values } = state.endospermo;
  const lines = [];
  ENDO_PUNTOS.forEach(p => {
    if (!activePuntos.includes(p) || !values[p]) return;
    const v = values[p];
    const g = (v.g || '').trim(), h = (v.h || '').trim();
    if (!g && !h) return;
    lines.push(`${p}. ${g}/${h}${v.tipo ? ` _${v.tipo}_` : ''}${v.st || ''}`);
  });
  const head = `*LABORATORIO CENTRAL*\n\n*ENDOSPERMO*\n*Hora*: ${(hora || '').trim() || '--:--'}\n\n*%G/%H*`;
  return lines.length ? head + '\n\n' + lines.join('\n\n') : head + '\n\n(Sin puntos cargados)';
}

function renderEndospermo() {
  const { hora, activePuntos, values } = state.endospermo;
  const active = ENDO_PUNTOS.filter(p => activePuntos.includes(p));
  const pills = ENDO_PUNTOS.map(p => `<button type="button" class="pill-btn ${activePuntos.includes(p) ? 'active' : ''}" onclick="toggleItem('endospermo','activePuntos','${p}')">${p}</button>`).join('');
  const cards = !active.length
    ? `<div class="card empty-hint">Selecciona arriba P2, P3 o P4 a reportar.</div>`
    : active.map(p => {
      const v = values[p] || { tipo: 'Blanco' };
      const tipos = ENDO_TIPOS.map(t => `<button type="button" class="tipo-btn ${(v.tipo ?? 'Blanco') === t.v ? 'active' : ''}" onclick="setVal('endospermo','${p}','tipo','${t.v}',true)">${t.l}</button>`).join('');
      return `<div class="card punto-card">
        <div class="punto-header"><span class="punto-badge">${p}</span><button type="button" class="btn-remove" onclick="removeItem('endospermo','activePuntos','${p}')">Quitar</button></div>
        <div class="field-group">
          <div class="field-label"><span>%G / %H</span>${statusPicker('endospermo', p, 'st', v.st || '', 'compact')}</div>
          <div class="dual-input">
            <input id="inp_endospermo_values_${p}_g" type="text" inputmode="decimal" placeholder="%G" value="${esc(v.g)}" oninput="setVal('endospermo','${p}','g',this.value)" />
            <span class="slash-sep">/</span>
            <input id="inp_endospermo_values_${p}_h" type="text" inputmode="decimal" placeholder="%H" value="${esc(v.h)}" oninput="setVal('endospermo','${p}','h',this.value)" />
          </div>
          <div class="outlier-box" id="warn_endospermo_values_${p}_gh"></div>
        </div>
        <div class="field-group"><label class="field-label">Tipo de maíz</label><div class="tipo-group">${tipos}</div></div>
      </div>`;
    }).join('');
  return `<div class="card"><div class="section-title">Hora del reporte</div><div class="time-row"><input type="time" value="${esc(hora)}" oninput="setHoraVal('endospermo',this.value)" /><button type="button" class="btn-now" onclick="setHoraNow('endospermo')">Ahora</button></div></div>
    <div class="card"><div class="section-title">P a reportar (P2 - P4)</div><div class="pills-grid cols-3">${pills}</div></div>${cards}`;
}

/* --- 3. LAMINACIÓN --- */
function msgLaminacion() {
  const { hora, activeLineas, values } = state.laminacion;
  const hArr = [], cArr = [], vArr = [];
  LAM_LINEAS.forEach(l => {
    if (!activeLineas.includes(l) || !values[l]) return;
    const v = values[l];
    if ((v.h || '').trim()) hArr.push(`${l}. ${v.h.trim()}${v.hSt || ''}`);
    const cl = (v.l || '').trim(), cb = (v.b || '').trim();
    if (cl || cb) cArr.push(`${l}. ${cl}/${cb}${v.cSt || ''}`);
    if ((v.visc || '').trim()) vArr.push(`${l}. ${v.visc.trim()}${v.vSt || ''}`);
  });
  const head = `*LABORATORIO CENTRAL*\n\n*LAMINACIÓN*\n\nHora: ${(hora || '').trim() || '--:--'}`;
  const blocks = [];
  if (hArr.length) blocks.push(`*%H*\n\n${hArr.join('\n')}`);
  if (cArr.length) blocks.push(`*COLOR *L/*b*\n\n${cArr.join('\n')}`);
  if (vArr.length) blocks.push(`${blocks.length ? '\n' : ''}*VISCOSIDAD*\n\n${vArr.join('\n')}`);
  return blocks.length ? head + '\n\n' + blocks.join('\n\n') : head + '\n\n(Sin datos cargados)';
}

function renderLaminacion() {
  const { hora, activeLineas, values } = state.laminacion;
  const active = LAM_LINEAS.filter(l => activeLineas.includes(l));
  const pills = LAM_LINEAS.map(l => `<button type="button" class="pill-btn ${activeLineas.includes(l) ? 'active' : ''}" onclick="toggleItem('laminacion','activeLineas','${l}')">${l}</button>`).join('');
  const cards = !active.length
    ? `<div class="card empty-hint">Selecciona arriba Laminación 1 a 5 para reportar.</div>`
    : active.map(l => {
      const v = values[l] || {};
      return `<div class="card punto-card">
        <div class="punto-header"><span class="punto-badge">Laminación ${l.slice(1)}</span><button type="button" class="btn-remove" onclick="removeItem('laminacion','activeLineas','${l}')">Quitar</button></div>
        <div class="field-group">
          <label class="field-label">%H</label>
          <div class="input-status"><input id="inp_laminacion_values_${l}_h" type="text" inputmode="decimal" placeholder="Ej. 11.09" value="${esc(v.h)}" oninput="setVal('laminacion','${l}','h',this.value)" />${statusPicker('laminacion', l, 'hSt', v.hSt || '')}</div>
          <div class="outlier-box" id="warn_laminacion_values_${l}_h"></div>
        </div>
        <div class="field-group">
          <div class="field-label"><span>COLOR *L / *b</span>${statusPicker('laminacion', l, 'cSt', v.cSt || '', 'compact')}</div>
          <div class="dual-input">
            <input id="inp_laminacion_values_${l}_l" type="text" inputmode="decimal" placeholder="*L" value="${esc(v.l)}" oninput="setVal('laminacion','${l}','l',this.value)" />
            <span class="slash-sep">/</span>
            <input id="inp_laminacion_values_${l}_b" type="text" inputmode="decimal" placeholder="*b" value="${esc(v.b)}" oninput="setVal('laminacion','${l}','b',this.value)" />
          </div>
          <div class="outlier-box" id="warn_laminacion_values_${l}_col"></div>
        </div>
        <div class="field-group">
          <label class="field-label">VISCOSIDAD</label>
          <div class="input-status"><input id="inp_laminacion_values_${l}_visc" type="text" inputmode="decimal" placeholder="Ej. 136.76" value="${esc(v.visc)}" oninput="setVal('laminacion','${l}','visc',this.value)" />${statusPicker('laminacion', l, 'vSt', v.vSt || '')}</div>
          <div class="outlier-box" id="warn_laminacion_values_${l}_visc"></div>
        </div>
      </div>`;
    }).join('');
  return `<div class="card"><div class="section-title">Hora del reporte</div><div class="time-row"><input type="time" value="${esc(hora)}" oninput="setHoraVal('laminacion',this.value)" /><button type="button" class="btn-now" onclick="setHoraNow('laminacion')">Ahora</button></div></div>
    <div class="card"><div class="section-title">Laminación a reportar (L1 - L5)</div><div class="pills-grid">${pills}</div></div>${cards}`;
}

/* --- 4. HOJUELA CERVECERA --- */
function mallasSum(v) {
  let s = 0, ok = false;
  ['m35', 'm6', 'm80', 'fondo'].forEach(k => {
    const n = Number((v[k] || '').trim().replace(',', '.'));
    if ((v[k] || '').trim() !== '' && !isNaN(n)) { s += n; ok = true; }
  });
  return { ok, s };
}
function updateMallasBadge(l) {
  const b = document.getElementById('sum_' + l);
  if (!b) return;
  const { ok, s } = mallasSum(state.hojuela.values[l] || {});
  b.textContent = ok ? `Suma: ${s.toFixed(2)}%` : 'Suma: 0.00%';
  b.classList.toggle('ok', ok && Math.abs(s - 100) <= 0.15);
}

function msgHojuela() {
  const { activeLineas, values } = state.hojuela;
  const blocks = [];
  HOJUELA_LINEAS.forEach(l => {
    if (!activeLineas.includes(l) || !values[l]) return;
    const v = values[l];
    const h = (v.h || '').trim(), g = (v.g || '').trim();
    const m = [];
    if ((v.m35 || '').trim()) m.push(`M#3.5: ${v.m35.trim()}${v.m35St || ''}`);
    if ((v.m6 || '').trim()) m.push(`M#6:  ${v.m6.trim()}${v.m6St || ''}`);
    if ((v.m80 || '').trim()) m.push(`M#80: ${v.m80.trim()}${v.m80St || ''}`);
    if ((v.fondo || '').trim()) m.push(`Fondo: ${v.fondo.trim()}${v.fondoSt || ''}`);
    if ((h || g) && m.length) blocks.push(`${l}.  ${h}/${g}${v.hgSt || ''}\n\n${m.join('\n')}`);
    else if (h || g) blocks.push(`${l}.  ${h}/${g}${v.hgSt || ''}`);
    else if (m.length) blocks.push(`${l}.\n\n${m.join('\n')}`);
  });
  const head = `*LABORATORIO CENTRAL* \n\n*HOJUELA CERVECERA*\n\n\n*%H/%G*`;
  return blocks.length ? head + '\n \n' + blocks.join('\n\n') : head + '\n \n(Sin datos cargados)';
}

function renderHojuela() {
  const { activeLineas, values } = state.hojuela;
  const active = HOJUELA_LINEAS.filter(l => activeLineas.includes(l));
  const pills = HOJUELA_LINEAS.map(l => `<button type="button" class="pill-btn ${activeLineas.includes(l) ? 'active' : ''}" onclick="toggleItem('hojuela','activeLineas','${l}')">Laminación ${l.slice(1)}</button>`).join('');
  const mFields = [['m35', 'M#3.5'], ['m6', 'M#6'], ['m80', 'M#80'], ['fondo', 'Fondo']];
  const cards = !active.length
    ? `<div class="card empty-hint">Selecciona arriba Laminación 1 o Laminación 2.</div>`
    : active.map(l => {
      const v = values[l] || {};
      const { ok, s } = mallasSum(v);
      const mHtml = mFields.map(([k, lbl]) => `<div class="malla-item">
        <div class="malla-top"><span>${lbl}</span>${statusPicker('hojuela', l, k + 'St', v[k + 'St'] || '', 'mini')}</div>
        <input id="inp_hojuela_values_${l}_${k}" type="text" inputmode="decimal" placeholder="0.0" value="${esc(v[k])}" oninput="setVal('hojuela','${l}','${k}',this.value)" />
      </div>`).join('');
      return `<div class="card punto-card">
        <div class="punto-header"><span class="punto-badge">Laminación ${l.slice(1)}</span><button type="button" class="btn-remove" onclick="removeItem('hojuela','activeLineas','${l}')">Quitar</button></div>
        <div class="field-group">
          <div class="field-label"><span>%H / %G</span>${statusPicker('hojuela', l, 'hgSt', v.hgSt || '', 'compact')}</div>
          <div class="dual-input">
            <input id="inp_hojuela_values_${l}_h" type="text" inputmode="decimal" placeholder="%H" value="${esc(v.h)}" oninput="setVal('hojuela','${l}','h',this.value)" />
            <span class="slash-sep">/</span>
            <input id="inp_hojuela_values_${l}_g" type="text" inputmode="decimal" placeholder="%G" value="${esc(v.g)}" oninput="setVal('hojuela','${l}','g',this.value)" />
          </div>
          <div class="outlier-box" id="warn_hojuela_values_${l}_hg"></div>
        </div>
        <div class="field-group">
          <label class="field-label"><span>Granulometría (Mallas)</span><span class="sum-badge ${ok && Math.abs(s - 100) <= 0.15 ? 'ok' : ''}" id="sum_${l}">${ok ? `Suma: ${s.toFixed(2)}%` : 'Suma: 0.00%'}</span></label>
          <div class="mallas-grid">${mHtml}</div>
          <div class="outlier-box" id="warn_hojuela_values_${l}_mallas"></div>
        </div>
      </div>`;
    }).join('');
  return `<div class="card"><div class="section-title">Laminación a reportar (L1 - L2)</div><div class="pills-grid cols-2">${pills}</div></div>${cards}`;
}

/* --- 5. DETERMINACIÓN DE HIERRO --- */
function msgHierro() {
  const { activePuntos, values } = state.hierro;
  const lines = [];
  HIERRO_PUNTOS.forEach(p => {
    if (!activePuntos.includes(p) || !values[p]) return;
    const val = (values[p].val || '').trim();
    if (val) lines.push(`${p}. ${val}${values[p].st || ''}`);
  });
  const head = `*LABORATORIO CENTRAL*\n\n\n *_Determinación de Hierro._*\n\nResultados:\n\n_Especificación: 40 - 80 ppm_\n\n*MOLIENDA*`;
  return lines.length ? head + '\n\n' + lines.join('\n') : head + '\n\n(Sin datos cargados)';
}

function renderHierro() {
  const { activePuntos, values } = state.hierro;
  const active = HIERRO_PUNTOS.filter(p => activePuntos.includes(p));
  const pills = HIERRO_PUNTOS.map(p => `<button type="button" class="pill-btn ${activePuntos.includes(p) ? 'active' : ''}" onclick="toggleItem('hierro','activePuntos','${p}')">${p}</button>`).join('');
  const cards = !active.length
    ? `<div class="card empty-hint">Selecciona arriba H1, H2 o H3 para cargar los resultados.</div>`
    : active.map(p => {
      const v = values[p] || {};
      return `<div class="card punto-card">
        <div class="punto-header"><span class="punto-badge">${p}</span><button type="button" class="btn-remove" onclick="removeItem('hierro','activePuntos','${p}')">Quitar</button></div>
        <div class="field-group">
          <label class="field-label">Resultado Hierro (40 - 80 ppm)</label>
          <div class="input-status">
            <input id="inp_hierro_values_${p}_val" type="text" inputmode="decimal" placeholder="Ej. 49.05" value="${esc(v.val)}" oninput="setVal('hierro','${p}','val',this.value)" />
            ${statusPicker('hierro', p, 'st', v.st || '')}
          </div>
          <div class="outlier-box" id="warn_hierro_values_${p}_val"></div>
        </div>
      </div>`;
    }).join('');
  return `<div class="card"><div class="section-title">Puntos H (oculta los vacíos)</div><div class="pills-grid cols-3">${pills}</div></div>${cards}`;
}

/* --- 6. EXTRACCIÓN / CRUDO --- */
function msgExtraccion() {
  const ex = state.extraccion;
  const parts = ['*LABORATORIO CENTRAL* \n\n*EXTRACCIÓN*'];

  const meBlocks = [];
  (ex.meList || []).forEach(v => {
    const lns = [];
    if ((v.origen || '').trim()) lns.push(`Origen: ${v.origen.trim()}`);
    if ((v.h || '').trim()) lns.push(`H: ${v.h.trim()}${v.hSt || ''}`);
    if ((v.g || '').trim()) lns.push(`G: ${v.g.trim()}${v.gSt || ''}`);
    if ((v.a || '').trim()) lns.push(`A: ${v.a.trim()}${v.aSt || ''}`);
    if (lns.length) meBlocks.push(lns.join('\n'));
  });
  if (meBlocks.length) {
    parts.push(`*MATERIAL EXTRAIBLE*\n\n*H* : _Especificación: 7,00 - 10,00 % _\n*G*: _Especificación: >= 9,00 % _\n*A*: _Especificación: <= 7,00 % _\n\n` + meBlocks.join('\n\n'));
  }

  const toBlocks = [];
  EXTRACTORES.forEach(eq => {
    if (!ex.toActivos.includes(eq)) return;
    const v = ex.to[eq] || {};
    const lns = [];
    if ((v.h || '').trim()) lns.push(`H: ${v.h.trim()}${v.hSt || ''}`);
    if ((v.g || '').trim()) lns.push(`G: ${v.g.trim()}${v.gSt || ''}`);
    if (lns.length) toBlocks.push(`*${eq}*\n${lns.join('\n')}`);
  });
  if (toBlocks.length) {
    parts.push(`*TORTA*\n\n*H*: _Especificación: 9,00 - 12,00 % _\n*G*: _Especificación: <= 0,8 % _\n\n` + toBlocks.join('\n\n'));
  }

  const crBlocks = [];
  TANQUES.forEach(tq => {
    if (!ex.crActivos.includes(tq)) return;
    const v = ex.cr[tq] || {};
    const lns = [];
    if ((v.h || '').trim()) lns.push(`H: ${v.h.trim()}${v.hSt || ''}`);
    if ((v.a || '').trim()) lns.push(`A: ${v.a.trim()}${v.aSt || ''}`);
    if ((v.f || '').trim()) lns.push(`F: ${v.f.trim()}${v.fSt || ''}`);
    if (lns.length) crBlocks.push({ tq, text: lns.join('\n') });
  });
  if (crBlocks.length) {
    const tqHead = crBlocks.map(b => b.tq).join(' - ');
    const body = crBlocks.length === 1 ? crBlocks[0].text : crBlocks.map(b => `*TANQUE ${b.tq}*\n${b.text}`).join('\n\n');
    parts.push(`*CRUDO*\n*TANQUE*: ${tqHead}\n\n*H*: _Especificación: <= 1,00 % _\n*A*: _Especificación: <= 6,50 % _\n*F*: _Especificación: <= 0,8 %_\n\n` + body);
  }

  return parts.length === 1 ? parts[0] + '\n\n(Sin datos cargados)' : parts.join('\n\n\n');
}

function renderExtraccion() {
  const ex = state.extraccion;

  const meCards = ex.meList.map((v, idx) => {
    const showHead = ex.meList.length > 1;
    const headHtml = showHead
      ? `<div class="sub-head"><span class="sub-title">Registro #${idx + 1}</span><button type="button" class="btn-remove" onclick="removeMeRecord(${idx})">Quitar</button></div>`
      : '';
    return `<div class="sub-box">
      ${headHtml}
      <div class="field-group"><label class="field-label">Origen</label><input type="text" placeholder="Ej. Corriente principal..." value="${esc(v.origen)}" oninput="setMeVal(${idx},'origen',this.value)" /></div>
      <div class="field-group"><label class="field-label">*H* (7,00 - 10,00 %)</label><div class="input-status"><input id="inp_me_${idx}_h" type="text" inputmode="decimal" placeholder="Ej. 8.50" value="${esc(v.h)}" oninput="setMeVal(${idx},'h',this.value)" />${meStatusPicker(idx, 'hSt', v.hSt || '')}</div></div>
      <div class="field-group"><label class="field-label">*G* (>= 9,00 %)</label><div class="input-status"><input id="inp_me_${idx}_g" type="text" inputmode="decimal" placeholder="Ej. 11.20" value="${esc(v.g)}" oninput="setMeVal(${idx},'g',this.value)" />${meStatusPicker(idx, 'gSt', v.gSt || '')}</div></div>
      <div class="field-group"><label class="field-label">*A* (<= 7,00 %)</label><div class="input-status"><input id="inp_me_${idx}_a" type="text" inputmode="decimal" placeholder="Ej. 4.10" value="${esc(v.a)}" oninput="setMeVal(${idx},'a',this.value)" />${meStatusPicker(idx, 'aSt', v.aSt || '')}</div></div>
      <div class="outlier-box" id="warn_me_${idx}"></div>
    </div>`;
  }).join('');

  const toPills = EXTRACTORES.map(e => `<button type="button" class="pill-btn ${ex.toActivos.includes(e) ? 'active' : ''}" onclick="toggleItem('extraccion','toActivos','${e}')">${e}</button>`).join('');
  const toCards = EXTRACTORES.filter(e => ex.toActivos.includes(e)).map(e => {
    const v = ex.to[e] || {};
    return `<div class="sub-box">
      <div class="sub-head"><span class="sub-title">${e}</span><button type="button" class="btn-remove" onclick="removeItem('extraccion','toActivos','${e}','to')">Quitar</button></div>
      <div class="field-group"><label class="field-label">*H* (9,00 - 12,00 %)</label><div class="input-status"><input id="inp_extraccion_to_${e}_h" type="text" inputmode="decimal" placeholder="Ej. 10.50" value="${esc(v.h)}" oninput="setVal('extraccion','${e}','h',this.value,false,'to')" />${statusPicker('extraccion', e, 'hSt', v.hSt || '', '', 'to')}</div></div>
      <div class="field-group"><label class="field-label">*G* (<= 0,8 %)</label><div class="input-status"><input id="inp_extraccion_to_${e}_g" type="text" inputmode="decimal" placeholder="Ej. 0.65" value="${esc(v.g)}" oninput="setVal('extraccion','${e}','g',this.value,false,'to')" />${statusPicker('extraccion', e, 'gSt', v.gSt || '', '', 'to')}</div></div>
      <div class="outlier-box" id="warn_extraccion_to_${e}_all"></div>
    </div>`;
  }).join('');

  const crPills = TANQUES.map(q => `<button type="button" class="pill-btn ${ex.crActivos.includes(q) ? 'active' : ''}" onclick="toggleItem('extraccion','crActivos','${q}')">Tanque ${q}</button>`).join('');
  const crCards = TANQUES.filter(q => ex.crActivos.includes(q)).map(q => {
    const v = ex.cr[q] || {};
    return `<div class="sub-box">
      <div class="sub-head"><span class="sub-title">Tanque ${q}</span><button type="button" class="btn-remove" onclick="removeItem('extraccion','crActivos','${q}','cr')">Quitar</button></div>
      <div class="field-group"><label class="field-label">*H* (<= 1,00 %)</label><div class="input-status"><input id="inp_extraccion_cr_${q}_h" type="text" inputmode="decimal" placeholder="Ej. 0.45" value="${esc(v.h)}" oninput="setVal('extraccion','${q}','h',this.value,false,'cr')" />${statusPicker('extraccion', q, 'hSt', v.hSt || '', '', 'cr')}</div></div>
      <div class="field-group"><label class="field-label">*A* (<= 6,50 %)</label><div class="input-status"><input id="inp_extraccion_cr_${q}_a" type="text" inputmode="decimal" placeholder="Ej. 3.20" value="${esc(v.a)}" oninput="setVal('extraccion','${q}','a',this.value,false,'cr')" />${statusPicker('extraccion', q, 'aSt', v.aSt || '', '', 'cr')}</div></div>
      <div class="field-group"><label class="field-label">*F* (<= 0,8 %)</label><div class="input-status"><input id="inp_extraccion_cr_${q}_f" type="text" inputmode="decimal" placeholder="Ej. 0.50" value="${esc(v.f)}" oninput="setVal('extraccion','${q}','f',this.value,false,'cr')" />${statusPicker('extraccion', q, 'fSt', v.fSt || '', '', 'cr')}</div></div>
      <div class="outlier-box" id="warn_extraccion_cr_${q}_all"></div>
    </div>`;
  }).join('');

  return `<div class="card punto-card"><div class="sec-head-row"><div class="section-title">Material Extraíble</div><button type="button" class="btn-plus" onclick="addMeRecord()">+</button></div>${meCards}</div>
    <div class="card punto-card"><div class="section-title">Torta</div><div class="pills-grid cols-2">${toPills}</div>${toCards}</div>
    <div class="card punto-card"><div class="section-title">Crudo (Tanque 4 - 5 - 6)</div><div class="pills-grid cols-3">${crPills}</div>${crCards}</div>`;
}

/* --- GENERAL --- */
function getMessage() {
  if (state.activeTemplate === 'lab_central') return msgLabCentral();
  if (state.activeTemplate === 'endospermo') return msgEndospermo();
  if (state.activeTemplate === 'laminacion') return msgLaminacion();
  if (state.activeTemplate === 'hojuela') return msgHojuela();
  if (state.activeTemplate === 'hierro') return msgHierro();
  return msgExtraccion();
}

function updatePreview() { const b = document.getElementById('previewBox'); if (b) b.textContent = getMessage(); }

function renderApp() {
  document.querySelectorAll('.template-tab').forEach(btn => {
    const act = btn.dataset.tpl === state.activeTemplate;
    btn.classList.toggle('active', act);
    if (act) btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  });
  let body = '';
  if (state.activeTemplate === 'lab_central') body = renderLabCentral();
  else if (state.activeTemplate === 'endospermo') body = renderEndospermo();
  else if (state.activeTemplate === 'laminacion') body = renderLaminacion();
  else if (state.activeTemplate === 'hojuela') body = renderHojuela();
  else if (state.activeTemplate === 'hierro') body = renderHierro();
  else body = renderExtraccion();
  document.getElementById('appContainer').innerHTML = body + `<div class="card"><div class="section-title">Vista previa WhatsApp</div><div class="preview-box" id="previewBox">${escHtml(getMessage())}</div></div>`;
  refreshAlerts();
}

function clearCurrent() {
  if (!confirm('¿Borrar los datos de esta plantilla?')) return;
  const def = defaultState();
  state[state.activeTemplate] = def[state.activeTemplate];
  saveState(); renderApp();
}

function confirmOutliers() {
  const out = collectOutliers();
  if (!out.length) return true;
  return confirm('⚠️ Se detectaron valores atípicos:\n\n' + out.join('\n') + '\n\n¿Deseas continuar de todas formas?');
}

function copyMessage() {
  if (!confirmOutliers()) return;
  const t = getMessage();
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => showToast('Mensaje copiado'));
  else { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); document.execCommand('copy'); document.body.removeChild(a); showToast('Mensaje copiado'); }
}

function sendWhatsApp() {
  if (!confirmOutliers()) return;
  window.open('https://wa.me/?text=' + encodeURIComponent(getMessage()), '_blank');
}

function showToast(m) { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2000); }
function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function esc(s) { return String(s || '').replace(/"/g, '&quot;'); }

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
renderApp();
