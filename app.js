const STORAGE_KEY = 'wa_plantillas_v1';
const EMOJIS = ['❌', '⚠️', '✅'];
const LAB_PUNTOS = ['1', '2', '6', '7', '8', '9', '10', '11'];
const LAB_LABELS = { '1': 'Rov 1', '2': 'Rov 2', '6': 'Sig 6', '7': 'Sig 7', '8': 'Sig 8', '9': 'Sig 9', '10': 'Sig 10', '11': 'Sig 11' };
const MAT_GRUPOS = ['N1', 'N4', 'N5', 'N6'];
const MAT_CODIGOS = ['H187', 'H173', 'H098'];

const MOLIENDA_PUNTOS = ['H1', 'H2', 'H3'];
const TIPOS_BMI = [
  { v: 'Blanco', l: 'Blanco' },
  { v: 'Mezcla', l: 'Mezcla' },
  { v: 'Integral', l: 'Integral' },
  { v: '', l: 'Ninguno' }
];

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
const TURNOS = ['6-18', '18-6'];
const OBS_OPTS = ['En Control', 'Realizar ajustes a parámetros Fuera de especificación'];
const CRU_EXTS = ['EXT 300', 'EXT 200'];
const CRU_TQS = ['TQ4', 'TQ5', 'TQ6'];
const DESP_ORIGENES = ['T4', 'T5', 'T6'];
const DESP_OBS_OPTS = ['Resultados en Control', 'Realizar ajustes a parámetros Fuera de especificación'];

const RANGES = {
  h: { min: 6, max: 18, label: '%H' },
  g: { min: 0.1, max: 5, label: '%G' },
  hme: { min: 5, max: 15, label: 'HME' },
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

function newExtRow(listKey, origen = '') {
  if (listKey === 'meList') return { origen, h: '', hSt: '', g: '', gSt: '', a: '', aSt: '' };
  if (listKey === 'toList') return { origen, h: '', hSt: '', g: '', gSt: '' };
  return { origen, h: '', hSt: '', a: '', aSt: '', f: '', fSt: '' };
}

function newDespRow(origen = 'T4') {
  return { origen, h: '', a: '', f: '' };
}

function defaultState() {
  return {
    activeTemplate: 'lab_central',
    lab_central: { activePuntos: ['11'], materials: {}, values: {} },
    molienda: { activePuntos: ['H1', 'H2', 'H3'], values: {} },
    endospermo: {
      hora: '',
      activePuntos: ['P2', 'P3', 'P4'],
      values: { P2: { tipo: 'Amarillo' }, P3: { tipo: 'Blanco' }, P4: { tipo: 'Blanco' } }
    },
    laminacion: { hora: '', activeLineas: ['L1', 'L4', 'L5'], values: {} },
    hojuela: { activeLineas: ['L2'], values: {} },
    hierro: { activePuntos: ['H1', 'H2', 'H3'], values: {} },
    extraccion: {
      turno: '18-6',
      obs: 'En Control',
      meList: [newExtRow('meList', 'SILO DIARIO')],
      toList: [newExtRow('toList', 'EXT 300'), newExtRow('toList', 'EXT 200')],
      crList: [newExtRow('crList', 'EXT 300 - TQ4'), newExtRow('crList', 'EXT 200 - TQ5')]
    },
    despacho: {
      turno: '18-6',
      obs: 'Resultados en Control',
      list: [newDespRow('T4')]
    }
  };
}

function loadState() {
  const def = defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw);
    const rawMat = p.lab_central?.materials || {};
    const materials = {
      N1: rawMat.N1 ?? rawMat['R1-R2'] ?? '',
      N4: rawMat.N4 ?? rawMat['6-7'] ?? '',
      N5: rawMat.N5 ?? rawMat['8-9'] ?? '',
      N6: rawMat.N6 ?? rawMat['10-11'] ?? ''
    };
    const lab = { ...def.lab_central, ...(p.lab_central || {}), materials };
    const mol = { ...def.molienda, ...(p.molienda || {}) };
    mol.activePuntos = (mol.activePuntos || []).filter(x => MOLIENDA_PUNTOS.includes(x));
    const endo = { ...def.endospermo, ...(p.endospermo || {}) };
    endo.activePuntos = (endo.activePuntos || []).filter(x => ENDO_PUNTOS.includes(x));
    const lam = { ...def.laminacion, ...(p.laminacion || {}) };
    lam.activeLineas = (lam.activeLineas || []).filter(x => LAM_LINEAS.includes(x));
    const hoj = { ...def.hojuela, ...(p.hojuela || {}) };
    hoj.activeLineas = (hoj.activeLineas || []).filter(x => HOJUELA_LINEAS.includes(x));
    const hie = { ...def.hierro, ...(p.hierro || {}) };
    hie.activePuntos = (hie.activePuntos || []).filter(x => HIERRO_PUNTOS.includes(x));
    const extP = p.extraccion || {};
    const turnoOk = TURNOS.includes(extP.turno) ? extP.turno : '18-6';
    const ext = {
      turno: turnoOk,
      obs: extP.obs !== undefined ? extP.obs : def.extraccion.obs,
      meList: Array.isArray(extP.meList) && extP.meList.length ? extP.meList : def.extraccion.meList,
      toList: Array.isArray(extP.toList) && extP.toList.length ? extP.toList : def.extraccion.toList,
      crList: Array.isArray(extP.crList) && extP.crList.length ? extP.crList : def.extraccion.crList
    };
    const despP = p.despacho || {};
    const despTurnoOk = TURNOS.includes(despP.turno) ? despP.turno : '18-6';
    const despListOk = Array.isArray(despP.list) && despP.list.length
      ? despP.list.map(r => {
          const base = { ...newDespRow('T4'), ...(r || {}) };
          base.origen = DESP_ORIGENES.includes(base.origen) ? base.origen : 'T4';
          return base;
        })
      : def.despacho.list;
    const desp = {
      turno: despTurnoOk,
      obs: despP.obs !== undefined ? despP.obs : def.despacho.obs,
      list: despListOk
    };
    return { activeTemplate: p.activeTemplate || def.activeTemplate, lab_central: lab, molienda: mol, endospermo: endo, laminacion: lam, hojuela: hoj, hierro: hie, extraccion: ext, despacho: desp };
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

function removeItem(tpl, listKey, id) {
  state[tpl][listKey] = state[tpl][listKey].filter(x => x !== id);
  delete state[tpl].values[id];
  saveState(); renderApp();
}

function setVal(tpl, id, field, val, reRender = false) {
  if (!state[tpl].values[id]) state[tpl].values[id] = {};
  state[tpl].values[id][field] = val;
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

function setExtMeta(field, val, reRender = false, toggle = false) {
  const cur = state.extraccion[field] || '';
  state.extraccion[field] = (toggle && cur === val) ? '' : val;
  saveState();
  if (reRender) renderApp();
  else updatePreview();
}

function addExtRow(listKey) {
  state.extraccion[listKey].push(newExtRow(listKey, ''));
  saveState(); renderApp();
}

function removeExtRow(listKey, idx) {
  state.extraccion[listKey].splice(idx, 1);
  if (!state.extraccion[listKey].length) state.extraccion[listKey].push(newExtRow(listKey, ''));
  saveState(); renderApp();
}

function setExtVal(listKey, idx, field, val, reRender = false) {
  if (!state.extraccion[listKey][idx]) return;
  state.extraccion[listKey][idx][field] = val;
  saveState();
  if (reRender) { renderApp(); return; }
  refreshAlerts(); updatePreview();
}

function toggleCrudoTag(idx, tag) {
  const row = state.extraccion.crList[idx];
  if (!row) return;
  const cur = (row.origen || '').trim();
  let curExt = CRU_EXTS.find(e => cur.includes(e)) || '';
  let curTq = CRU_TQS.find(t => cur.includes(t)) || '';
  if (CRU_EXTS.includes(tag)) curExt = curExt === tag ? '' : tag;
  else if (CRU_TQS.includes(tag)) curTq = curTq === tag ? '' : tag;
  row.origen = [curExt, curTq].filter(Boolean).join(' - ');
  saveState(); renderApp();
}

function setExtStatus(btn, listKey, idx, field, em) {
  if (!state.extraccion[listKey][idx]) return;
  const next = state.extraccion[listKey][idx][field] === em ? '' : em;
  state.extraccion[listKey][idx][field] = next;
  saveState();
  btn.parentElement.querySelectorAll('.st-btn').forEach(b => {
    b.className = 'st-btn' + (b.textContent === next ? (next === '❌' ? ' err' : next === '⚠️' ? ' warn' : ' ok') : '');
  });
  updatePreview();
}

function applyExtFix(listKey, idx, field, fixedVal) {
  if (!state.extraccion[listKey][idx]) return;
  state.extraccion[listKey][idx][field] = fixedVal;
  saveState(); renderApp(); showToast('Corregido a ' + fixedVal);
}

function setDespMeta(field, val, reRender = false, toggle = false) {
  const cur = state.despacho[field] || '';
  state.despacho[field] = (toggle && cur === val) ? '' : val;
  saveState();
  if (reRender) renderApp();
  else updatePreview();
}

function addDespRow() {
  const usados = state.despacho.list.map(r => r.origen);
  const nextOrig = DESP_ORIGENES.find(o => !usados.includes(o)) || 'T4';
  state.despacho.list.push(newDespRow(nextOrig));
  saveState(); renderApp();
}

function removeDespRow(idx) {
  state.despacho.list.splice(idx, 1);
  if (!state.despacho.list.length) state.despacho.list.push(newDespRow('T4'));
  saveState(); renderApp();
}

function setDespVal(idx, field, val, reRender = false) {
  if (!state.despacho.list[idx]) return;
  if (field === 'origen' && !DESP_ORIGENES.includes(val)) val = 'T4';
  state.despacho.list[idx][field] = val;
  saveState();
  if (reRender) { renderApp(); return; }
  refreshAlerts(); updatePreview();
}

function applyDespFix(idx, field, fixedVal) {
  if (!state.despacho.list[idx]) return;
  state.despacho.list[idx][field] = fixedVal;
  saveState(); renderApp(); showToast('Corregido a ' + fixedVal);
}

function applyFix(tpl, id, field, fixedVal) {
  if (!state[tpl].values[id]) state[tpl].values[id] = {};
  state[tpl].values[id][field] = fixedVal;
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
    ? `⚠️ ${cfg.label} atípico (${s}). ¿Quisiste decir ${fix}?` : `⚠️ ${cfg.label} fuera de especificación (${cfg.min}–${cfg.max})`;
  return { msg, fix };
}

function evalGroup(tpl, id, groupId, items) {
  const box = document.getElementById(`warn_${tpl}_${id}_${groupId}`); const alerts = []; items.forEach(([field, type, customLabel]) => { const val = (state[tpl].values[id] \vert{}\vert{} {})[field] \vert{}\vert{} ''; const res = checkOutlier(type, val); const inp = document.getElementById(`inp_${tpl}_${id}_${field}`);
    if (inp) inp.classList.toggle('inp-outlier', !!res);
    if (res) {
      const text = customLabel ? res.msg.replace(RANGES[type].label, customLabel) : res.msg;
      const btn = res.fix ? `<button type="button" class="btn-fix" onclick="applyFix('${tpl}','${id}','${field}','${res.fix}')">Corregir a ${res.fix}</button>` : '';
      alerts.push(`<div class="outlier-alert"><span>${escHtml(text)}</span>${btn}</div>`); } }); if (box) box.innerHTML = alerts.join(''); }  function evalExtList(listKey, rules) { state.extraccion[listKey].forEach((v, idx) => { const box = document.getElementById(`warn_${listKey}_${idx}`); const alerts = []; rules.forEach(([field, type]) => { const res = checkOutlier(type, v[field] \vert{}\vert{} ''); const inp = document.getElementById(`inp_${listKey}_${idx}_${field}`);
      if (inp) inp.classList.toggle('inp-outlier', !!res);
      if (res) {
        const btn = res.fix ? `<button type="button" class="btn-fix" onclick="applyExtFix('${listKey}',${idx},'${field}','${res.fix}')">Corregir a ${res.fix}</button>` : '';
        alerts.push(`<div class="outlier-alert"><span>${escHtml(res.msg)}</span>${btn}</div>`); } }); if (box) box.innerHTML = alerts.join(''); }); }  function evalDespList() { const rules = [ ['h', 'cru_h', 'Humedad (\%)'], ['a', 'cru_a', 'Acidez (\%)'], ['f', 'cru_f', 'Finos (\%)'] ]; state.despacho.list.forEach((v, idx) => { const box = document.getElementById(`warn_desp_${idx}`);
    const alerts = [];
    rules.forEach(([field, type, label]) => {
      const res = checkOutlier(type, v[field] || '');
      const inp = document.getElementById(`inp_desp_${idx}_${field}`);
      if (inp) inp.classList.toggle('inp-outlier', !!res);
      if (res) {
        const text = res.msg.replace(RANGES[type].label, label);
        const btn = res.fix ? `<button type="button" class="btn-fix" onclick="applyDespFix(${idx},'${field}','${res.fix}')">Corregir a ${res.fix}</button>` : '';
        alerts.push(`<div class="outlier-alert"><span>${escHtml(text)}</span>${btn}</div>`);
      }
    });
    if (box) box.innerHTML = alerts.join('');
  });
}

function refreshAlerts() {
  const t = state.activeTemplate;
  if (t === 'lab_central') {
    state.lab_central.activePuntos.forEach(p => {
      evalGroup('lab_central', p, 'hg', [['h', 'h'], ['g', 'g']]);
      evalGroup('lab_central', p, 'col', [['l', 'l'], ['b', 'b']]);
      evalGroup('lab_central', p, 'visc', [['visc', 'visc']]);
    });
  } else if (t === 'molienda') {
    state.molienda.activePuntos.forEach(p => {
      evalGroup('molienda', p, 'hg', [['h', 'h'], ['g', 'g']]);
      evalGroup('molienda', p, 'col', [['l', 'l'], ['b', 'b']]);
      evalGroup('molienda', p, 'visc', [['visc', 'visc']]);
    });
  } else if (t === 'endospermo') {
    state.endospermo.activePuntos.forEach(p => {
      evalGroup('endospermo', p, 'gh', [['g', 'g'], ['h', 'h']]);
      evalGroup('endospermo', p, 'hme', [['hme', 'hme']]);
    });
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
    evalExtList('meList', [['h', 'ext_h'], ['g', 'ext_g'], ['a', 'ext_a']]);
    evalExtList('toList', [['h', 'tor_h'], ['g', 'tor_g']]);
    evalExtList('crList', [['h', 'cru_h'], ['a', 'cru_a'], ['f', 'cru_f']]);
  } else if (t === 'despacho') {
    evalDespList();
  }
}

function collectOutliers() {
  const list = [];
  const t = state.activeTemplate;
  const check = (who, type, raw) => { const r = checkOutlier(type, raw); if (r) list.push(`• ${who}:${raw}${r.fix ? ` (¿${r.fix}?)` : ''}`); }; if (t === 'lab_central') { LAB_PUNTOS.filter(p => state.lab_central.activePuntos.includes(p)).forEach(p => { const v = state.lab_central.values[p] \vert{}\vert{} {}; check(`${LAB_LABELS[p]} (%H)`, 'h', v.h); check(`${LAB_LABELS[p]} (\%G)`, 'g', v.g); check(`${LAB_LABELS[p]} (*L)`, 'l', v.l); check(`${LAB_LABELS[p]} (*b)`, 'b', v.b); check(`${LAB_LABELS[p]} (Viscosidad)`, 'visc', v.visc);
    });
  } else if (t === 'molienda') {
    MOLIENDA_PUNTOS.filter(p => state.molienda.activePuntos.includes(p)).forEach(p => {
      const v = state.molienda.values[p] || {};
      check(`${p} (\%H)`, 'h', v.h); check(`${p} (%G)`, 'g', v.g);
      check(`${p} (*L)`, 'l', v.l); check(`${p} (*b)`, 'b', v.b);
      check(`${p} (Viscosidad)`, 'visc', v.visc); }); } else if (t === 'endospermo') { ENDO_PUNTOS.filter(p => state.endospermo.activePuntos.includes(p)).forEach(p => { const v = state.endospermo.values[p] \vert{}\vert{} {}; check(`${p} (%G)`, 'g', v.g); check(`${p} (\%H)`, 'h', v.h); check(`${p} (HME)`, 'hme', v.hme);
    });
  } else if (t === 'laminacion') {
    LAM_LINEAS.filter(l => state.laminacion.activeLineas.includes(l)).forEach(l => {
      const v = state.laminacion.values[l] || {};
      check(`Laminación ${l.slice(1)} (\%H)`, 'h', v.h); check(`Laminación ${l.slice(1)} (*L)`, 'l', v.l);
      check(`Laminación ${l.slice(1)} (*b)`, 'b', v.b); check(`Laminación ${l.slice(1)} (Viscosidad)`, 'visc', v.visc);
    });
  } else if (t === 'hojuela') {
    HOJUELA_LINEAS.filter(l => state.hojuela.activeLineas.includes(l)).forEach(l => {
      const v = state.hojuela.values[l] || {};
      check(`Laminación ${l.slice(1)} (\%H)`, 'h', v.h); check(`Laminación ${l.slice(1)} (%G)`, 'g', v.g);
      check(`Laminación ${l.slice(1)} (M#3.5)`, 'malla', v.m35); check(`Laminación ${l.slice(1)} (M#6)`, 'malla', v.m6);
      check(`Laminación ${l.slice(1)} (M#80)`, 'malla', v.m80); check(`Laminación ${l.slice(1)} (Fondo)`, 'malla', v.fondo);
    });
  } else if (t === 'hierro') {
    HIERRO_PUNTOS.filter(p => state.hierro.activePuntos.includes(p)).forEach(p => {
      check(`${p} (Hierro)`, 'hierro', (state.hierro.values[p] \vert{}\vert{} {}).val); }); } else if (t === 'extraccion') { state.extraccion.meList.forEach((v, i) => { const tg = (v.origen \vert{}\vert{} '').trim() \vert{}\vert{} `Mat. Extraíble #${i + 1}`; check(`${tg} (H)`, 'ext_h', v.h); check(`${tg} (G)`, 'ext_g', v.g); check(`${tg} (A)`, 'ext_a', v.a); }); state.extraccion.toList.forEach((v, i) => { const tg = (v.origen \vert{}\vert{} '').trim() \vert{}\vert{} `Torta #${i + 1}`; check(`${tg} (H)`, 'tor_h', v.h); check(`${tg} (G)`, 'tor_g', v.g); });
    state.extraccion.crList.forEach((v, i) => { const tg = (v.origen || '').trim() || `Crudo #${i + 1}`; check(`${tg} (H)`, 'cru_h', v.h); check(`${tg} (A)`, 'cru_a', v.a); check(`${tg} (F)`, 'cru_f', v.f); });
  } else if (t === 'despacho') {
    state.despacho.list.forEach((v, i) => {
      const tg = `Despacho ${v.origen \vert{}\vert{} ('#' + (i + 1))}`; check(`${tg} (H)`, 'cru_h', v.h);
      check(`${tg} (A)`, 'cru_a', v.a); check(`${tg} (F)`, 'cru_f', v.f);
    });
  }
  return list;
}

function statusPicker(tpl, id, field, cur, sz = '') {
  return `<div class="st-grp ${sz}">` + EMOJIS.map(em => {
    const cls = cur === em ? (em === '❌' ? 'err' : em === '⚠️' ? 'warn' : 'ok') : '';
    return `<button type="button" class="st-btn ${cls}" onclick="setStatus(this,'${tpl}','${id}','${field}','${em}')">${em}</button>`;
  }).join('') + `</div>`;
}

function extStatusPicker(listKey, idx, field, cur) {
  return `<div class="st-grp">` + EMOJIS.map(em => {
    const cls = cur === em ? (em === '❌' ? 'err' : em === '⚠️' ? 'warn' : 'ok') : '';
    return `<button type="button" class="st-btn ${cls}" onclick="setExtStatus(this,'${listKey}',${idx},'${field}','${em}')">${em}</button>`; }).join('') + `</div>`; }  function setStatus(btn, tpl, id, field, em) { if (!state[tpl].values[id]) state[tpl].values[id] = {}; const next = state[tpl].values[id][field] === em ? '' : em; state[tpl].values[id][field] = next; saveState(); btn.parentElement.querySelectorAll('.st-btn').forEach(b => { b.className = 'st-btn' + (b.textContent === next ? (next === '❌' ? ' err' : next === '⚠️' ? ' warn' : ' ok') : ''); }); updatePreview(); }  /* --- 1. PT (Núcleos N1, N4, N5, N6) --- */ function msgLabCentral() { const { activePuntos, materials, values } = state.lab_central; const matLines = []; MAT_GRUPOS.forEach(g => { const m = (materials[g] \vert{}\vert{} '').trim(); if (m) matLines.push(`${g}: ${m}`); }); const hg = [], col = [], visc = []; LAB_PUNTOS.forEach(p => { if (!activePuntos.includes(p) \vert{}\vert{} !values[p]) return; const v = values[p]; const h = (v.h \vert{}\vert{} '').trim(), g = (v.g \vert{}\vert{} '').trim(); if (h \vert{}\vert{} g) hg.push(`${p}. ${h}/${g}${v.hgSt \vert{}\vert{} ''}`); const l = (v.l \vert{}\vert{} '').trim(), b = (v.b \vert{}\vert{} '').trim(); if (l \vert{}\vert{} b) col.push(`${p}. ${l}/${b}${v.colSt \vert{}\vert{} ''}`); const vi = (v.visc \vert{}\vert{} '').trim(); if (vi) visc.push(`${p}. ${vi}${v.viscSt || ''}`);
  });
  const sec = ['*LABORATORIO CENTRAL*'];
  if (matLines.length) sec.push('*NÚCLEOS*\n' + matLines.join('\n'));
  if (hg.length) sec.push('*%H/%G*\n' + hg.join('\n'));
  if (col.length) sec.push('*COLOR *L/*b*\n' + col.join('\n'));
  if (visc.length) sec.push('*VISCOSIDAD*\n' + visc.join('\n'));
  return sec.length === 1 ? sec[0] + '\n\n(Sin datos cargados)' : sec[0] + '\n\n\n' + sec.slice(1).join('\n\n');
}

function renderLabCentral() {
  const { activePuntos, materials, values } = state.lab_central;
  const matCard = `<div class="card"><div class="section-title">Núcleos</div>` +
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
            <input id="inp_lab_central_${p}_h" type="text" inputmode="decimal" placeholder="%H" value="${esc(v.h)}" oninput="setVal('lab_central','${p}','h',this.value)" />
            <span class="slash-sep">/</span>
            <input id="inp_lab_central_${p}_g" type="text" inputmode="decimal" placeholder="%G" value="${esc(v.g)}" oninput="setVal('lab_central','${p}','g',this.value)" />
          </div>
          <div class="outlier-box" id="warn_lab_central_${p}_hg"></div>
        </div>
        <div class="field-group">
          <div class="field-label"><span>COLOR *L / *b</span>${statusPicker('lab_central', p, 'colSt', v.colSt || '', 'compact')}</div>
          <div class="dual-input">
            <input id="inp_lab_central_${p}_l" type="text" inputmode="decimal" placeholder="*L" value="${esc(v.l)}" oninput="setVal('lab_central','${p}','l',this.value)" />
            <span class="slash-sep">/</span>
            <input id="inp_lab_central_${p}_b" type="text" inputmode="decimal" placeholder="*b" value="${esc(v.b)}" oninput="setVal('lab_central','${p}','b',this.value)" />
          </div>
          <div class="outlier-box" id="warn_lab_central_${p}_col"></div>
        </div>
        <div class="field-group">
          <label class="field-label">VISCOSIDAD</label>
          <div class="input-status">
            <input id="inp_lab_central_${p}_visc" type="text" inputmode="decimal" placeholder="Ej. 127.89" value="${esc(v.visc)}" oninput="setVal('lab_central','${p}','visc',this.value)" />
            ${statusPicker('lab_central', p, 'viscSt', v.viscSt || '')}
          </div>
          <div class="outlier-box" id="warn_lab_central_${p}_visc"></div>
        </div>
      </div>`;
    }).join('');
  return `${matCard}<div class="card"><div class="section-title">Puntos a reportar (oculta los vacíos)</div><div class="pills-grid">${pills}</div></div>${cards}`; }  /* --- 2. MOLIENDA --- */ function msgMolienda() { const { activePuntos, values } = state.molienda; const hg = [], col = [], visc = []; MOLIENDA_PUNTOS.forEach(p => { if (!activePuntos.includes(p) \vert{}\vert{} !values[p]) return; const v = values[p]; const tipoTag = v.tipo ? ` _${v.tipo}_` : '';
    let tagged = false;

    const h = (v.h || '').trim(), g = (v.g || '').trim();
    if (h || g) {
      hg.push(`${p}.${h}/${g}${v.hgSt || ''}${tipoTag}`); tagged = true; }  const l = (v.l \vert{}\vert{} '').trim(), b = (v.b \vert{}\vert{} '').trim(); if (l \vert{}\vert{} b) { col.push(`${p}. ${l}/${b}${v.colSt \vert{}\vert{} ''}${!tagged ? tipoTag : ''}`);
      tagged = true;
    }

    const vi = (v.visc || '').trim();
    if (vi) {
      visc.push(`${p}.${vi}${v.viscSt \vert{}\vert{} ''}${!tagged ? tipoTag : ''}`);
      tagged = true;
    }
  });

  const sec = ['*LABORATORIO CENTRAL*\n\n*MOLIENDA*'];
  if (hg.length) sec.push('*%H/%G*\n\n' + hg.join('\n'));
  if (col.length) sec.push('*COLOR *L/*b*\n\n' + col.join('\n'));
  if (visc.length) sec.push('*VISCOSIDAD*\n\n' + visc.join('\n'));
  return sec.length === 1 ? sec[0] + '\n\n(Sin datos cargados)' : sec.join('\n\n');
}

function renderMolienda() {
  const { activePuntos, values } = state.molienda;
  const active = MOLIENDA_PUNTOS.filter(p => activePuntos.includes(p));
  const pills = MOLIENDA_PUNTOS.map(p => `<button type="button" class="pill-btn ${activePuntos.includes(p) ? 'active' : ''}" onclick="toggleItem('molienda','activePuntos','${p}')">${p}</button>`).join('');
  const cards = !active.length
    ? `<div class="card empty-hint">Selecciona arriba H1, H2 o H3 para reportar.</div>`
    : active.map(p => {
      const v = values[p] || {};
      const tipos = TIPOS_BMI.map(t => `<button type="button" class="tipo-btn ${(v.tipo \vert{}\vert{} '') === t.v ? 'active' : ''}" onclick="setVal('molienda','${p}','tipo','${t.v}',true)">${t.l}</button>`).join('');
      return `<div class="card punto-card">
        <div class="punto-header"><span class="punto-badge">${p}</span><button type="button" class="btn-remove" onclick="removeItem('molienda','activePuntos','${p}')">Quitar</button></div>
        <div class="field-group">
          <div class="field-label"><span>%H / %G</span>${statusPicker('molienda', p, 'hgSt', v.hgSt || '', 'compact')}</div>
          <div class="dual-input">
            <input id="inp_molienda_${p}_h" type="text" inputmode="decimal" placeholder="%H" value="${esc(v.h)}" oninput="setVal('molienda','${p}','h',this.value)" />
            <span class="slash-sep">/</span>
            <input id="inp_molienda_${p}_g" type="text" inputmode="decimal" placeholder="%G" value="${esc(v.g)}" oninput="setVal('molienda','${p}','g',this.value)" />
          </div>
          <div class="outlier-box" id="warn_molienda_${p}_hg"></div>
        </div>
        
