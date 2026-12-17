/* app.js — Lógica principal de Oscar Fit 78 (v3: plan por fases) */

const PLAN_VERSION = 2;

// Perfil preconfigurado de Oscar (botón "Soy Oscar" y migración de datos antiguos)
const PROFILE_OSCAR = {
  id: 'main',
  nombre: 'Oscar',
  sexo: 'h',
  edad: 48,
  altura: 1.80,
  pesoInicial: 88.5,
  pesoObjetivo: 78,
  cinturaInicial: 105,
  cinturaObjetivo: 90,
  fechaInicio: '2026-12-09',
  medicacion: 'Losartán',
  avisoTension: true,
  avisoHombro: true,
  objetivosFijos: true,
  notasSalud: 'Tensión alta con losartán pautado (le cuesta tomarlo a diario). Molestia en hombro izquierdo nadando crol. Analítica pendiente para enero.',
  quitSmokingDate: null,
  planVersion: PLAN_VERSION
};

function todayStr() {
  return localDateStr();
}

function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 2400);
}

function daysBetween(dateStr) {
  if (!dateStr) return 0;
  return Math.max(0, Math.floor((parseLocalDate(todayStr()) - parseLocalDate(dateStr)) / 86400000));
}

function pct(value, total) {
  if (!total) return 0;
  return Math.max(0, Math.min(100, (value / total) * 100));
}

/* ---------------- IMÁGENES ---------------- */

function compressImage(file, maxSize = 1024, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ---------------- CHARTS ---------------- */

const charts = {};

function renderChart(canvasId, type, labels, datasets) {
  const ctx = document.getElementById(canvasId);
  if (!ctx || typeof Chart === 'undefined') return;
  if (charts[canvasId]) charts[canvasId].destroy();
  charts[canvasId] = new Chart(ctx, {
    type,
    data: {
      labels,
      datasets: datasets.map((d) => ({
        tension: 0.3,
        pointRadius: 3,
        borderWidth: 2,
        ...d
      }))
    },
    options: {
      responsive: true,
      plugins: { legend: { display: datasets.length > 1, labels: { color: '#94a3b8', boxWidth: 12 } } },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { color: '#334155' } },
        y: { ticks: { color: '#94a3b8' }, grid: { color: '#334155' }, beginAtZero: type === 'bar' }
      }
    }
  });
}

/* ---------------- DATOS ---------------- */

async function getProfile() {
  let profile = await DB.get('profile', 'main');
  if (profile && profile.planVersion !== PLAN_VERSION) {
    // Datos de la versión anterior (solo existían en el móvil de Oscar): migrar a su plan
    profile = { ...profile, ...PROFILE_OSCAR, pesoObjetivo: profile.pesoObjetivo || PROFILE_OSCAR.pesoObjetivo };
    await DB.put('profile', profile);
  }
  Plan.profile = profile || null;
  return profile;
}

// Elecciones de lugar por día y foco A/B alternando según las sesiones de fuerza hechas (casa o gimnasio)
async function loadPlanState() {
  const all = await DB.getAll('settings');
  Plan.eleccion = {};
  all.filter((x) => String(x.id).startsWith('lugar-')).forEach((x) => { Plan.eleccion[x.id.slice(6)] = x.lugar; });

  const profile = Plan.profile;
  const ses = (await DB.getAll('sessions')).filter((x) => x.tipo === 'casa' || x.tipo === 'gym');
  const byDay = {};
  ses.forEach((x) => { (byDay[x.date] = byDay[x.date] || []).push(x); });
  Plan.focos = {};
  let next = 'A';
  const start = profile && profile.fechaInicio < todayStr() ? profile.fechaInicio : addDays(todayStr(), -7);
  const end = addDays(todayStr(), 21);
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const hechas = byDay[d];
    if (hechas && hechas.length) {
      const f = hechas[0].foco || next;
      Plan.focos[d] = f;
      next = f === 'A' ? 'B' : 'A';
    } else {
      Plan.focos[d] = next;
    }
  }
}

function lugarPickerHtml(plan) {
  if (plan.especial) return '';
  return '<div class="lugar-opts">' + Object.entries(Plan.LUGARES).map(([k, l]) =>
    `<button class="lugar-opt ${plan.lugar === k ? 'active' : ''}" data-lugar="${k}" data-lugar-date="${plan.date}">
      <span class="li">${l.icon}</span><span>${l.label}</span></button>`).join('') + '</div>';
}

// Cupo semanal de alcohol: bebidas usadas (sin contar días especiales), días secos y bonus por caminata
async function weekAlcohol(dateStr) {
  const mon = Plan.mondayOf(dateStr);
  const today = todayStr();
  const { cupo, secosMin, maxDia, bonusMax } = Plan.weekCupo(dateStr);
  let usadas = 0, secos = 0, bonus = 0, diasQuedan = 0;
  const porDia = {};
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i);
    if (d > today) { diasQuedan++; continue; }
    if (Plan.profile && d < Plan.profile.fechaInicio) continue;
    const n = (await drinksForDate(d)).alcoholicas;
    porDia[d] = n;
    if (d === today) diasQuedan++;
    const esp = Plan.isEspecial(d);
    if (!esp) usadas += n;
    if (n === 0 && d < today) secos++;
    const ch = await getChecklist(d);
    const ses = (await sessionsForDate(d)).some((x) => ['casa', 'gym', 'piscina'].includes(x.tipo));
    if (ch.caminata45 && ses) bonus++;
  }
  bonus = Math.min(bonus, bonusMax);
  const total = cupo + bonus;
  const hoyN = porDia[today] || 0;
  const hoySeco = hoyN === 0;
  // ¿Hace falta que hoy sea seco para llegar al mínimo de días secos?
  const secosContandoHoy = secos + (hoySeco ? 1 : 0);
  const faltanSecos = Math.max(0, secosMin - secos);
  const hoyDebeSerSeco = faltanSecos >= diasQuedan && diasQuedan > 0;
  return { cupo, bonus, total, usadas, secos, secosContandoHoy, secosMin, maxDia, faltanSecos, diasQuedan, hoyDebeSerSeco, porDia, quedan: Math.max(0, total - usadas) };
}

async function weekSessionsCount(dateStr) {
  const mon = Plan.mondayOf(dateStr);
  const sun = addDays(mon, 6);
  return (await DB.getAll('sessions')).filter((x) => x.date >= mon && x.date <= sun && ['casa', 'gym', 'piscina'].includes(x.tipo)).length;
}

async function loadMenus() {
  const all = await DB.getAll('settings');
  Plan.menus = {};
  all.filter((x) => String(x.id).startsWith('mcmenu-')).forEach((x) => { Plan.menus[x.mon] = x.d; });
}

async function importMacCiboMenu() {
  let txt = '';
  try { txt = await navigator.clipboard.readText(); } catch { /* sin permiso: lo pedimos a mano */ }
  if (!txt || !txt.includes('MACCIBO-MENU:')) {
    txt = prompt('Pega aquí el menú copiado en MacCibo (Semana → A Oscar Fit):') || '';
  }
  const m = txt.match(/MACCIBO-MENU:([A-Za-z0-9+/=]+)/);
  if (!m) { showToast('No encuentro un menú de MacCibo copiado'); return; }
  try {
    const data = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
    await DB.put('settings', { id: `mcmenu-${data.mon}`, mon: data.mon, d: data.d });
    await loadMenus();
    const n = Object.keys(data.d).length;
    showToast(`Menú de MacCibo cargado: ${n} comidas de la semana del ${parseLocalDate(data.mon).getDate()}`);
    await renderHoy();
  } catch {
    showToast('El menú copiado no es válido');
  }
}

async function saveProfile(profile) {
  await DB.put('profile', profile);
  Plan.profile = profile;
}

async function byDate(store, date) {
  return (await DB.getAll(store)).filter((r) => r.date === date);
}

async function latestWeight(profile) {
  const logs = (await DB.getAll('weightLogs')).sort((a, b) => (a.date + (a.id || 0)).localeCompare(b.date + (b.id || 0)));
  return logs.length ? logs[logs.length - 1].peso : profile.pesoInicial;
}

async function latestWaist(profile) {
  const logs = (await DB.getAll('healthLogs')).filter((h) => h.cintura).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  return logs.length ? logs[logs.length - 1].cintura : profile.cinturaInicial;
}

function drinkInfo(d) {
  return Plan.DRINKS[d.tipo || 'cerveza'] || Plan.DRINKS.cerveza;
}

async function drinksForDate(date) {
  const list = await byDate('beers', date);
  const alcoholicas = list.filter((d) => drinkInfo(d).alcohol).length;
  const kcal = list.reduce((s, d) => s + (d.kcal ?? drinkInfo(d).kcal), 0);
  return { list, alcoholicas, kcal };
}

async function intakeForDate(date) {
  const meals = await byDate('meals', date);
  const drinks = await drinksForDate(date);
  const kcalComida = meals.reduce((s, m) => s + (Number(m.kcal) || 0), 0);
  const prot = meals.reduce((s, m) => s + (Number(m.prot) || 0), 0);
  return { meals, kcalComida, kcalBebida: drinks.kcal, kcal: kcalComida + drinks.kcal, prot, drinks };
}

async function getChecklist(date) {
  return (await DB.get('checklist', date)) || { date, losartan: false };
}

async function sessionsForDate(date) {
  return byDate('sessions', date);
}

async function statusForDate(date) {
  const plan = Plan.dayPlan(date);
  const check = await getChecklist(date);
  const todas = await sessionsForDate(date);
  const sesiones = todas.filter((x) => x.tipo !== 'manana');
  const mananaHecha = todas.some((x) => x.tipo === 'manana');
  const intake = await intakeForDate(date);
  const agua = (await byDate('water', date)).length;
  const sesionHecha = sesiones.length > 0;
  const cumplido = sesionHecha && (plan.session.tipo !== 'minimo' || mananaHecha);
  const alcoholOk = plan.limiteAlcohol === null ? true : intake.drinks.alcoholicas <= plan.limiteAlcohol;
  const caminata45 = !!check.caminata45;
  const protMin = Math.round(plan.prot * 0.86 / 5) * 5; // 140 → 120: lo mínimo para que valga
  const protOk = intake.prot >= protMin;
  return {
    plan, check, sesiones, mananaHecha, intake, agua,
    losartan: !!check.losartan,
    sesionHecha, cumplido, alcoholOk, protOk, protMin, caminata45,
    tieneMedicacion: !!(Plan.profile && Plan.profile.medicacion),
    perfecto: (!(Plan.profile && Plan.profile.medicacion) || !!check.losartan) && cumplido && alcoholOk
  };
}

async function hasAnyRecord(date) {
  const stores = ['meals', 'beers', 'water', 'sessions', 'weightLogs', 'healthLogs'];
  for (const s of stores) {
    if ((await byDate(s, date)).length) return true;
  }
  const c = await DB.get('checklist', date);
  return !!(c && c.losartan);
}

// Ejercicio real del día: sesiones del plan + natación extra + actividades libres (kcal netas)
async function exerciseForDate(date) {
  const profile = Plan.profile || await getProfile();
  const kg = Number(profile ? await latestWeight(profile) : 0) || 85;
  const items = [];
  (await sessionsForDate(date)).filter((s) => s.tipo !== 'manana').forEach((s) => {
    const tipo = Plan.SESION_A_ACTIVIDAD[s.tipo];
    if (!tipo) return;
    const minutos = s.minutos || (Plan.SESSIONS[s.sessionId] || {}).duracion || 0;
    items.push({ icon: Plan.ACTIVIDADES[tipo].icon, txt: s.nombre, detalle: [s.metros ? `${s.metros} m` : '', minutos ? `${minutos} min` : ''].filter(Boolean).join(' · '), kcal: Plan.kcalNetas(tipo, { minutos, metros: s.metros }, kg) });
  });
  (await byDate('swimWorkouts', date)).filter((w) => w.tipo === 'extra').forEach((w) => {
    items.push({ icon: '🏊', txt: 'Natación extra', detalle: `${w.metros} m`, kcal: Plan.kcalNetas('nadar', { metros: w.metros }, kg) });
  });
  (await byDate('activities', date)).sort((a, b) => a.ts - b.ts).forEach((a) => {
    const info = Plan.ACTIVIDADES[a.tipo] || Plan.ACTIVIDADES.otro;
    items.push({ id: a.id, icon: info.icon, txt: a.desc || info.label, detalle: [a.pasos ? `${a.pasos.toLocaleString('es-ES')} pasos` : '', a.km ? `${a.km} km` : '', a.metros ? `${a.metros} m` : '', a.minutos ? `${a.minutos} min` : ''].filter(Boolean).join(' · '), kcal: a.kcal });
  });
  const total = items.reduce((t, i) => t + (i.kcal || 0), 0);
  const extra = Math.round((total * Plan.EJERCICIO.pctSumar) / 10) * 10;
  return { items, total, extra, kg };
}

// Objetivo real del día = base sin deporte + lo que hayas entrenado
async function targetForDate(date) {
  const plan = Plan.dayPlan(date);
  const ex = await exerciseForDate(date);
  return { plan, ex, base: plan.kcal, kcal: plan.kcal + ex.extra };
}

function textoObjetivo(t) {
  const pctTxt = Math.round(Plan.EJERCICIO.pctSumar * 100);
  return t.ex.extra
    ? `Objetivo: ${t.base} base + ${t.ex.extra} por ejercicio (${pctTxt} % de ${t.ex.total} kcal) = ${t.kcal} kcal.`
    : `Objetivo base sin deporte: ${t.base} kcal. Lo que entrenes hoy se suma aquí.`;
}

async function addMeal(meal) {
  await DB.add('meals', { date: todayStr(), ts: Date.now(), ...meal });
}

window.AppData = { exerciseForDate, targetForDate, weekAlcohol, getProfile, intakeForDate, drinksForDate, statusForDate, sessionsForDate, latestWeight, latestWaist, addMeal, hasAnyRecord };

/* ---------------- HOY ---------------- */

async function renderHoy() {
  const today = todayStr();
  const st = await statusForDate(today);
  const { plan } = st;
  const prog = Plan.phaseProgress(today);

  const nombre = Plan.profile && Plan.profile.nombre ? ` · ${Plan.profile.nombre}` : '';
  document.getElementById('hoy-titulo').textContent = `${plan.diaNombre} ${parseLocalDate(today).getDate()}${nombre}`;
  document.getElementById('hoy-fase').textContent = plan.phase.nombre;
  document.getElementById('hoy-fase-dia').textContent = plan.phase.previa
    ? `Empieza el ${parseLocalDate(plan.phase.desde).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`
    : (prog.total ? `Día ${prog.dia} de ${prog.total}` : 'En curso');
  document.getElementById('hoy-fase-bar').style.width = `${prog.total ? pct(prog.dia, prog.total) : 0}%`;
  document.getElementById('hoy-fase-objetivo').textContent = plan.phase.objetivo;

  // Checklist
  const wa = await weekAlcohol(today);
  const semanaOk = wa.usadas <= wa.total;
  const limTxt = plan.limiteAlcohol === null ? 'día especial, con cabeza' : `semana ${wa.usadas}/${wa.total}`;
  const items = [
    ...(st.tieneMedicacion ? [{ id: 'losartan', label: `💊 ${Plan.profile.medicacion}`, ok: st.losartan, manual: true }] : []),
    { id: 'manana', label: '☀️ Rutina mañanera (10 min)', ok: st.mananaHecha, manual: true },
    { id: 'entreno', label: `${Plan.LUGARES[plan.lugar] ? Plan.LUGARES[plan.lugar].icon : '🎄'} ${plan.session.nombre}`, ok: st.sesionHecha },
    { id: 'caminata45', label: '🚶 Caminata de 45 min (+1 🍺 al cupo si además entrenas)', ok: st.caminata45, manual: true },
    { id: 'alcohol', label: `🍺 Hoy ${st.intake.drinks.alcoholicas} · ${limTxt}`, ok: st.alcoholOk && semanaOk, bad: !st.alcoholOk || !semanaOk },
    { id: 'prot', label: `🥩 Proteína ${st.intake.prot} g (ideal ${st.protMin}-${plan.prot})`, ok: st.protOk },
    { id: 'agua', label: `💧 Agua ${st.agua} / 8 vasos`, ok: st.agua >= 8 }
  ];
  document.getElementById('hoy-checklist').innerHTML = items.map((i) => `
    <div class="check-item ${i.ok ? 'ok' : ''} ${i.bad ? 'bad' : ''} ${i.manual ? 'tappable' : ''}" data-check="${i.id}">
      <span class="check-box">${i.bad ? '✕' : (i.ok ? '✓' : (i.rest ? '–' : ''))}</span>
      <span>${esc(i.label)}</span>
    </div>`).join('');

  // Entreno
  const ses = plan.session;
  const hecho = st.sesiones.length > 0;
  const nSem = await weekSessionsCount(today);
  document.getElementById('hoy-lugar').innerHTML = lugarPickerHtml(plan);
  document.getElementById('hoy-semana-sesiones').textContent = plan.especial ? '' :
    `Esta semana: ${nSem} de ${plan.sesionesSemana} sesiones${nSem >= plan.sesionesSemana ? ' ✅ objetivo cumplido' : ''}. Hoy toca ${plan.foco === 'A' ? 'empuje y brazos' : 'tirón y piernas'} (si eliges casa o gimnasio).`;
  let resumen = `<div class="session-title">${esc(ses.nombre)}${hecho ? ' <span class="tag ok">Hecho</span>' : ''}</div>
    <div class="stat-label">${ses.duracion} min${ses.metros ? ` · ~${ses.metros} m` : ''}</div>
    <p class="session-intro">${esc(ses.intro)}</p>
    <div class="stat-label">☀️ Y al levantarte: rutina mañanera de 10 min${st.mananaHecha ? ' ✓' : ''}</div>`;
  const ejercicios = ses.bloques.flatMap((b) => b.ejercicios);
  if (ejercicios.length) {
    resumen += `<ul class="mini-list">${ejercicios.map((e) => `<li>${esc(e.n)} <span class="muted">${e.series}×${esc(e.reps)}</span></li>`).join('')}</ul>`;
  }
  document.getElementById('hoy-entreno').innerHTML = resumen;
  document.getElementById('btn-hoy-ver-entreno').style.display = 'block';

  // Menú
  document.getElementById('hoy-menu-nota').textContent = plan.phase.notaMenu +
    (plan.factorRaciones !== 1 ? ` Raciones al ${Math.round(plan.factorRaciones * 100)} % de lo indicado.` : '');
  const menuEl = document.getElementById('hoy-menu');
  if (plan.especial) {
    menuEl.innerHTML = `<div class="special-day">🎄 Día especial: come a gusto.</div>` +
      plan.reglas.map((r) => `<div class="row"><span>• ${esc(r)}</span></div>`).join('');
  } else {
    const comidos = st.intake.meals.filter((m) => m.fromPlan).map((m) => m.momento);
    menuEl.innerHTML = plan.comidas.map((c, idx) => {
      const done = comidos.includes(c.momento);
      return `<div class="row meal-row ${done ? 'done' : ''}">
        <div class="meal-info">
          <div class="meal-moment">${esc(c.momento)}${c.maccibo ? ' <span class="mc-tag">MacCibo</span>' : ''} <span class="muted">${c.kcal != null ? `${c.kcal} kcal · ${c.prot} g` : '¿kcal?'}</span></div>
          <div class="meal-desc">${esc(c.plato)}</div>
          ${c.extra ? `<div class="meal-extra">💪 ${esc(c.extra)}</div>` : ''}
        </div>
        <button class="btn small ${done ? 'secondary' : ''}" data-plan-meal="${idx}">${done ? '✓' : (c.kcal == null ? 'Apuntar' : 'Comido')}</button>
      </div>`;
    }).join('');
  }

  // Bebidas: cupo semanal
  const n = st.intake.drinks.alcoholicas;
  const estado = document.getElementById('hoy-alcohol-estado');
  if (plan.limiteAlcohol === null) {
    estado.className = 'drink-status';
    estado.innerHTML = `🎄 Día especial: ${n} bebidas con alcohol (no cuentan para el cupo). Agua entre copa y copa.`;
  } else {
    const lineas = [];
    let cls = 'ok';
    lineas.push(`<b>Semana: ${wa.usadas} de ${wa.total}</b>${wa.bonus ? ` (${wa.cupo} + ${wa.bonus} de bonus)` : ''} · te quedan ${wa.quedan}`);
    lineas.push(`Días secos: ${wa.secos} de ${wa.secosMin} mínimo${wa.faltanSecos ? '' : ' ✅'}`);
    if (wa.usadas > wa.total) { cls = 'bad'; lineas.push('Te has pasado del cupo de la semana. El lunes empieza otra.'); }
    else if (n > plan.limiteAlcohol) { cls = 'bad'; lineas.push(`Hoy llevas ${n}: el máximo por día es ${plan.limiteAlcohol}.`); }
    else if (wa.hoyDebeSerSeco && n === 0) { cls = 'warn'; lineas.push('Hoy tiene que ser día seco para llegar al mínimo de la semana. 0,0 o agua con gas.'); }
    else if (wa.hoyDebeSerSeco && n > 0) { cls = 'bad'; lineas.push('Hoy tocaba día seco para cumplir el mínimo semanal.'); }
    else if (n >= 2 && n < plan.limiteAlcohol) { cls = 'warn'; lineas.push('A partir de aquí, mejor 0,0.'); }
    else if (n === plan.limiteAlcohol) { cls = 'warn'; lineas.push('Máximo de hoy alcanzado.'); }
    estado.className = `drink-status ${cls}`;
    estado.innerHTML = lineas.join('<br>');
  }
  document.getElementById('hoy-drink-buttons').innerHTML = Object.entries(Plan.DRINKS).map(([k, d]) =>
    `<button class="btn secondary drink-btn" data-drink="${k}">${d.icon}<span>${esc(d.label)}</span></button>`).join('');
  const dl = st.intake.drinks.list.sort((a, b) => b.ts - a.ts);
  document.getElementById('hoy-drinks-list').innerHTML = dl.length
    ? dl.map((d) => `<div class="row"><span>${drinkInfo(d).icon} ${esc(drinkInfo(d).label)}</span><span class="muted">${d.kcal ?? drinkInfo(d).kcal} kcal <button class="icon-btn" data-del-drink="${d.id}">✕</button></span></div>`).join('')
    : '';

  document.getElementById('hoy-agua').textContent = st.agua;

  // Semana
  const week = Plan.weekPlan(today);
  const weekDone = [];
  for (const d of week) {
    weekDone.push(d.date <= today ? (await sessionsForDate(d.date)).find((x) => x.tipo !== 'manana') : null);
  }
  document.getElementById('hoy-semana').innerHTML = week.map((d, i) => `
    <button class="week-day ${d.date === today ? 'today' : ''} ${weekDone[i] ? 'done' : ''}" data-goto-day="${d.date}">
      <span class="wd">${d.diaNombre.slice(0, 2)}</span>
      <span class="wi">${weekDone[i] ? typeIcon(weekDone[i].tipo) : (d.date < today ? '·' : typeIcon(d.session.tipo, d.especial))}</span>
      <span class="wl">${d.especial ? '🎄' : (d.date in wa.porDia ? (wa.porDia[d.date] ? `🍺${wa.porDia[d.date]}` : '💧') : '')}</span>
    </button>`).join('');
}

function typeIcon(tipo, especial) {
  if (especial) return '🎄';
  return { gym: '🏋️', piscina: '🏊', caminar: '🚶', casa: '🏠', minimo: '🚶', descanso: '😴' }[tipo] || '•';
}

/* ---------------- COMIDA ---------------- */

let pendingMealPhoto = null; // { thumb, full }

async function renderComida() {
  const today = todayStr();
  const plan = Plan.dayPlan(today);
  const intake = await intakeForDate(today);
  const obj = await targetForDate(today);

  document.getElementById('comida-kcal-txt').textContent = `${intake.kcal} / ${obj.kcal} kcal`;
  const kb = document.getElementById('comida-kcal-bar');
  kb.style.width = `${pct(intake.kcal, obj.kcal)}%`;
  kb.classList.toggle('over', intake.kcal > obj.kcal);
  document.getElementById('comida-prot-txt').textContent = `${intake.prot} / ${plan.prot} g`;
  document.getElementById('comida-prot-bar').style.width = `${pct(intake.prot, plan.prot)}%`;
  const quedan = `Quedan ${Math.max(0, obj.kcal - intake.kcal)} kcal.`;
  document.getElementById('comida-bebidas-kcal').textContent =
    (intake.kcalBebida ? `Incluye ${intake.kcalBebida} kcal de bebidas. ${quedan}` : quedan) + ' ' + textoObjetivo(obj);

  const lista = document.getElementById('comida-lista');
  const meals = intake.meals.sort((a, b) => a.ts - b.ts);
  lista.innerHTML = meals.length ? meals.map((m) => `
    <div class="row meal-row">
      ${m.foto ? `<img class="meal-thumb" src="${m.foto}" alt="">` : ''}
      <div class="meal-info">
        <div class="meal-moment">${esc(m.momento)} <span class="muted">${m.kcal || 0} kcal · ${m.prot || 0} g</span></div>
        <div class="meal-desc">${esc(m.desc)}</div>
      </div>
      <button class="icon-btn" data-del-meal="${m.id}">✕</button>
    </div>`).join('') : '<div class="placeholder">Nada registrado todavía hoy.</div>';

  // Menú semanal
  document.getElementById('comida-menu-nota').textContent = plan.phase.notaMenu +
    (plan.factorRaciones !== 1 ? ` Para tus objetivos, raciones al ${Math.round(plan.factorRaciones * 100)} % de lo que pone el menú.` : '');
  document.getElementById('compra-nota').textContent = 'Para el menú de enero (Dieta & Disciplina). Ve marcando en el súper; se guarda por semana.' +
    (plan.factorRaciones !== 1 ? ` Ajusta las cantidades al ${Math.round(plan.factorRaciones * 100)} %.` : '');
  const week = Plan.weekPlan(today);
  document.getElementById('comida-menu-tabla').innerHTML = `
    <thead><tr><th>Día</th><th>Comida</th><th>Cena</th></tr></thead>
    <tbody>${week.map((d) => d.especial
      ? `<tr class="${d.date === today ? 'today' : ''}"><td>${d.diaNombre.slice(0, 3)}</td><td colspan="2">🎄 Día especial</td></tr>`
      : `<tr class="${d.date === today ? 'today' : ''}"><td>${d.diaNombre.slice(0, 3)}</td><td>${esc(d.comidas[2].plato)}</td><td>${esc(d.comidas[4].plato)}</td></tr>`).join('')}
    </tbody>`;
  const faltan = Math.max(0, plan.prot - intake.prot);
  document.getElementById('comida-trucos').innerHTML =
    `<div class="stat-label" style="margin-bottom:8px;">Ideal: 120-140 g al día. ${faltan ? `Hoy te faltan ${faltan} g.` : 'Hoy ya has llegado ✅'}</div>` +
    Plan.TRUCOS_PROTEINA.map((x) => `<div class="row"><span>${esc(x.t)}</span><span class="pill ok">${x.g}</span></div>`).join('');
  document.getElementById('comida-desayunos').innerHTML =
    '<b>Desayunos (rotan):</b> ' + Object.values(Plan.DESAYUNOS).map((d) => esc(d.plato)).join(' · ') +
    '<br><b>Tentempiés:</b> ' + Plan.SNACKS.map((s) => `${esc(s.momento)}: ${esc(s.plato)}`).join(' · ');

  await renderCompra();
}

function compraWeekId() {
  const today = todayStr();
  const offset = (parseLocalDate(today).getDay() + 6) % 7;
  return `compra-${addDays(today, -offset)}`;
}

async function renderCompra() {
  const rec = (await DB.get('settings', compraWeekId())) || { checked: [] };
  const checked = new Set(rec.checked);
  let total = 0;
  document.getElementById('compra-lista').innerHTML = Plan.SHOPPING_LIST.map((cat, ci) => `
    <div class="shop-cat">${esc(cat.cat)}</div>
    ${cat.items.map((it, ii) => {
      total++;
      const key = `${ci}-${ii}`;
      return `<label class="shop-item ${checked.has(key) ? 'checked' : ''}"><input type="checkbox" data-shop="${key}" ${checked.has(key) ? 'checked' : ''}><span>${esc(it)}</span></label>`;
    }).join('')}`).join('');
  document.getElementById('compra-progreso').textContent = `${checked.size} de ${total} cosas en el carro`;
}

/* ---------------- MACCIBO (recetario de diario) ---------------- */

const MACCIBO_URL = 'https://ojmac.github.io/maccibo/recetas.json';
let mcRecetas = null;
let mcFactor = 1;

async function loadMacCibo() {
  if (mcRecetas) return mcRecetas;
  const res = await fetch(MACCIBO_URL, { cache: 'no-cache' });
  const data = await res.json();
  mcRecetas = data.recetas.filter((r) => r.kcal).sort((a, b) => (a.apodo || a.titulo).localeCompare(b.apodo || b.titulo, 'es'));
  return mcRecetas;
}

function renderMacCiboList() {
  const q = document.getElementById('mc-q').value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const list = (mcRecetas || []).filter((r) => !q || `${r.apodo || ''} ${r.titulo}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q));
  document.getElementById('mc-list').innerHTML = list.length ? list.map((r) => `
    <button class="row mc-row" data-mc="${esc(r.id)}">
      <span class="meal-info"><span class="meal-moment">${esc(r.apodo || r.titulo)}</span>
      <span class="meal-desc">${r.apodo ? esc(r.titulo) + ' · ' : ''}${Math.round(r.kcal * mcFactor)} kcal · ${Math.round(r.prot * mcFactor)} g${r.porcion ? ` (${esc(r.porcion)})` : ''}</span></span>
    </button>`).join('') : '<div class="placeholder">Nada con eso.</div>';
}

async function openMacCibo() {
  const modal = document.getElementById('mc-modal');
  modal.hidden = false;
  try {
    await loadMacCibo();
    renderMacCiboList();
  } catch {
    document.getElementById('mc-list').innerHTML = '<div class="placeholder">No se pudo cargar MacCibo. ¿Hay conexión?</div>';
  }
}

/* ---------------- ENTRENO ---------------- */

let entrenoDate = null;

async function getExerciseProgress(date) {
  return (await DB.get('settings', `ses-${date}`)) || { id: `ses-${date}`, done: [] };
}

async function renderActividad() {
  const sel = document.getElementById('act-tipo');
  if (sel && !sel.options.length) {
    sel.innerHTML = Object.entries(Plan.ACTIVIDADES).map(([k, a]) => `<option value="${k}">${a.icon} ${esc(a.label)}</option>`).join('');
  }
  actualizarFormActividad();
  const ex = await exerciseForDate(todayStr());
  document.getElementById('act-resumen').textContent = ex.total
    ? `Hoy: ${ex.total} kcal netas de ejercicio → +${ex.extra} kcal a tu objetivo de comida (el ${Math.round(Plan.EJERCICIO.pctSumar * 100)} %).`
    : 'Hoy aún no hay ejercicio registrado. Lo que apuntes aquí (y las sesiones del plan) se suma a tus kcal del día. Si apuntas los pasos del podómetro, no apuntes además el paseo.';
  document.getElementById('act-lista').innerHTML = ex.items.map((i) => `
    <div class="row"><span>${i.icon} ${esc(i.txt)}${i.detalle ? ` <span class="muted">${esc(i.detalle)}</span>` : ''}</span>
    <span class="muted">${i.kcal} kcal${i.id ? ` <button class="icon-btn" data-del-act="${i.id}">✕</button>` : ''}</span></div>`).join('');
}

// Ajusta el formulario al tipo elegido y muestra la estimación en vivo
function actualizarFormActividad() {
  const tipo = document.getElementById('act-tipo').value || 'caminar';
  const a = Plan.ACTIVIDADES[tipo];
  const esOtro = tipo === 'otro';
  const dist = a.porPasos ? 'pasos' : a.porKm ? (a.porKm === 'nadar' ? 'metros' : 'km') : null;
  document.getElementById('act-dist-wrap').style.display = dist ? '' : 'none';
  document.getElementById('act-dist').placeholder = { pasos: 'Pasos (ej. 7000)', metros: 'Metros (ej. 2000)', km: 'Km (ej. 6)' }[dist] || '';
  document.getElementById('act-min').style.display = esOtro || a.porPasos ? 'none' : '';
  document.getElementById('act-kcal').style.display = esOtro ? '' : 'none';
  const v = leerFormActividad();
  const kg = actividadKg || 85;
  const kcal = Plan.kcalNetas(v.tipo, v, kg);
  document.getElementById('act-estimacion').textContent = kcal ? `≈ ${kcal} kcal netas${v.pasos ? ` (${v.km} km)` : ''}` : (dist ? 'Pon la distancia o los minutos' : 'Pon los minutos');
}

function leerFormActividad() {
  const tipo = document.getElementById('act-tipo').value || 'caminar';
  const num = (id) => parseFloat(String(document.getElementById(id).value).replace(',', '.')) || 0;
  const d = num('act-dist');
  const a = Plan.ACTIVIDADES[tipo];
  const porKm = a.porKm;
  if (a.porPasos) {
    const pasos = Math.round(d);
    const alt = (Plan.profile && Plan.profile.altura) || 1.75;
    return { tipo, pasos, minutos: 0, km: Plan.kmDePasos(pasos, alt), metros: 0, kcal: 0 };
  }
  return {
    tipo,
    minutos: Math.round(num('act-min')),
    km: porKm && porKm !== 'nadar' ? d : 0,
    metros: porKm === 'nadar' ? Math.round(d) : 0,
    kcal: Math.round(num('act-kcal'))
  };
}

let actividadKg = null;

async function renderEntreno() {
  const today = todayStr();
  if (!entrenoDate) entrenoDate = today;
  const prof = Plan.profile || await getProfile();
  actividadKg = Number(prof ? await latestWeight(prof) : 0) || 85;
  await renderActividad();
  const week = Plan.weekPlan(entrenoDate);
  document.getElementById('entreno-dias').innerHTML = week.map((d) => `
    <button class="day-chip ${d.date === entrenoDate ? 'active' : ''} ${d.date === today ? 'today' : ''}" data-entreno-dia="${d.date}">
      <span>${d.diaNombre.slice(0, 2)} ${parseLocalDate(d.date).getDate()}</span><span>${d.especial ? '🎄' : Plan.LUGARES[d.lugar].icon}</span>
    </button>`).join('');

  const plan = Plan.dayPlan(entrenoDate);
  const ses = plan.session;
  document.getElementById('entreno-lugar').innerHTML = lugarPickerHtml(plan);
  const progress = await getExerciseProgress(entrenoDate);
  const done = new Set(progress.done);

  document.getElementById('entreno-nombre').textContent = ses.nombre;
  document.getElementById('entreno-meta').textContent =
    `${plan.diaNombre} · ${plan.phase.nombre} · ${ses.duracion} min${ses.metros ? ` · ~${ses.metros} m` : ''}`;
  document.getElementById('entreno-intro').textContent = ses.intro;

  document.getElementById('entreno-bloques').innerHTML = renderBlocks(ses.bloques, done, '');
  document.getElementById('manana-intro').textContent = plan.manana.intro;
  document.getElementById('manana-bloques').innerHTML = renderBlocks(plan.manana.bloques, done, 'm');
  const todasHoy = await sessionsForDate(entrenoDate);
  const mHecha = todasHoy.some((x) => x.tipo === 'manana');
  const mBtn = document.getElementById('btn-manana-hecha');
  mBtn.style.display = entrenoDate > today ? 'none' : 'block';
  mBtn.textContent = mHecha ? '✓ Hecha (pulsa para desmarcar)' : '☀️ Rutina mañanera hecha';
  mBtn.classList.toggle('secondary', mHecha);



  const aviso = document.getElementById('entreno-aviso');
  aviso.style.display = plan.avisos.length ? 'block' : 'none';
  aviso.textContent = plan.avisos.map((a) => `⚠️ ${a}`).join('\n');

  // Completar
  const card = document.getElementById('entreno-completar-card');
  const futuro = entrenoDate > today;
  card.style.display = futuro ? 'none' : 'block';
  document.getElementById('entreno-metros-wrap').style.display = ses.tipo === 'piscina' ? 'block' : 'none';
  document.getElementById('input-ses-metros').value = ses.metros || '';
  document.getElementById('input-ses-min').value = ses.duracion || '';
  const hechas = (await sessionsForDate(entrenoDate)).filter((x) => x.tipo !== 'manana');
  const banner = document.getElementById('entreno-hecho');
  if (hechas.length) {
    banner.style.display = 'block';
    banner.textContent = `✅ Sesión registrada (${hechas.map((h) => h.minutos ? `${h.minutos} min` : h.nombre).join(', ')})`;
    document.getElementById('btn-ses-completar').textContent = 'Registrar otra vez';
  } else {
    banner.style.display = 'none';
    document.getElementById('btn-ses-completar').textContent = '✅ Sesión completada';
  }

  // Historial
  const sesiones = (await DB.getAll('sessions')).map((s) => ({ date: s.date, txt: s.nombre, extra: [s.metros ? `${s.metros} m` : '', s.minutos ? `${s.minutos} min` : '', s.rpe ? `RPE ${s.rpe}` : ''].filter(Boolean).join(' · ') }));
  const swims = (await DB.getAll('swimWorkouts')).filter((s) => s.tipo !== 'plan').map((s) => ({ date: s.date, txt: `Natación ${s.tipo ? s.tipo.replace('_', ' ') : ''}`, extra: `${s.metros} m` }));
  const cal = (await DB.getAll('calisthenicsWorkouts')).map((c) => ({ date: c.date, txt: c.ejercicio, extra: c.reps }));
  const hist = [...sesiones, ...swims, ...cal].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);
  document.getElementById('entreno-historial').innerHTML = hist.length
    ? hist.map((h) => `<div class="row"><span>${esc(h.txt)}</span><span class="muted">${esc(h.extra)} · ${h.date.slice(5)}</span></div>`).join('')
    : '<div class="placeholder">Sin entrenos registrados todavía.</div>';
}

function howCell(e) {
  const h = Plan.howTo(e.n);
  return `<details class="how">
    <summary>${esc(e.n)} <span class="how-q">ⓘ</span></summary>
    ${h.texto ? `<div class="how-text">${esc(h.texto)}</div>` : ''}
    <a class="how-video" href="${h.video}" target="_blank" rel="noopener">▶︎ Ver vídeos de la técnica</a>
  </details>${e.nota ? `<div class="ex-note">${esc(e.nota)}</div>` : ''}`;
}

function renderBlocks(bloques, done, prefix) {
  return bloques.map((b, bi) => `
    <div class="block-title">${esc(b.titulo)}</div>
    <div class="table-wrap">
      <table class="plan-table ex-table">
        <thead><tr><th></th><th>Ejercicio</th><th>Series</th><th>Reps</th><th>Desc.</th></tr></thead>
        <tbody>${b.ejercicios.map((e, ei) => {
          const key = `${prefix}${bi}-${ei}`;
          return `<tr class="${done.has(key) ? 'done' : ''}">
            <td><input type="checkbox" data-ex="${key}" ${done.has(key) ? 'checked' : ''}></td>
            <td>${howCell(e)}</td>
            <td>${e.series}</td><td>${esc(e.reps)}</td><td>${esc(e.desc)}</td>
          </tr>`;
        }).join('')}</tbody>
      </table>
    </div>`).join('');
}

/* ---------------- PROGRESO ---------------- */

async function renderProgreso() {
  const profile = await getProfile();
  const today = todayStr();
  const peso = await latestWeight(profile);
  const cintura = await latestWaist(profile);

  document.getElementById('prog-peso').textContent = `${peso.toFixed(1)} kg`;
  document.getElementById('prog-peso-obj').textContent = `${profile.pesoObjetivo.toFixed(1)} kg`;
  const pPeso = pct(profile.pesoInicial - peso, profile.pesoInicial - profile.pesoObjetivo);
  document.getElementById('prog-peso-bar').style.width = `${pPeso}%`;
  const dif = peso - profile.pesoInicial;
  document.getElementById('prog-peso-txt').textContent = `${dif <= 0 ? '' : '+'}${dif.toFixed(1)} kg desde el inicio · ${pPeso.toFixed(0)}% del objetivo`;

  document.getElementById('prog-cintura').textContent = `${cintura} cm`;
  document.getElementById('prog-cintura-obj').textContent = `${profile.cinturaObjetivo} cm`;
  document.getElementById('prog-cintura-bar').style.width = `${pct(profile.cinturaInicial - cintura, profile.cinturaInicial - profile.cinturaObjetivo)}%`;
  const ratio = cintura / (profile.altura * 100);
  const ratioTxt = ratio < 0.5 ? 'zona saludable ✅' : (ratio < 0.6 ? 'riesgo aumentado' : 'riesgo alto');
  document.getElementById('prog-ratio').textContent = `Cintura/altura: ${ratio.toFixed(2)} (${ratioTxt}). La meta es bajar de 0,50.`;

  document.getElementById('prog-imc').textContent = (peso / (profile.altura ** 2)).toFixed(1);

  // Últimos 7 días
  let sinAlc = 0, losartan = 0, sesiones = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(today, -i);
    if (d < profile.fechaInicio) continue;
    const drinks = await drinksForDate(d);
    if (drinks.alcoholicas === 0 && (i > 0 ? await hasAnyRecord(d) : true)) sinAlc++;
    if ((await getChecklist(d)).losartan) losartan++;
    sesiones += (await sessionsForDate(d)).filter((x) => ['casa', 'gym', 'piscina'].includes(x.tipo)).length;
  }
  document.getElementById('prog-sinalcohol').textContent = `${sinAlc}/7`;
  const med = Plan.profile.medicacion;
  document.getElementById('prog-med').textContent = med ? `${losartan}/7` : '—';
  document.getElementById('prog-med-label').textContent = med ? `${med} (7 días)` : 'Sin medicación';
  document.getElementById('prog-sesiones').textContent = sesiones;

  // Racha de días cumpliendo (losartán + entreno + alcohol dentro del límite)
  let racha = 0;
  let cursor = today;
  const hoy = await statusForDate(today);
  if (!hoy.perfecto) cursor = addDays(today, -1);
  while (cursor >= profile.fechaInicio) {
    const st = await statusForDate(cursor);
    if (!st.perfecto) break;
    racha++;
    cursor = addDays(cursor, -1);
  }
  document.getElementById('prog-racha').textContent = racha;

  const swimsAll = await DB.getAll('swimWorkouts');
  document.getElementById('prog-km').textContent = (swimsAll.reduce((s, w) => s + (w.metros || 0), 0) / 1000).toFixed(1);

  // Tensión
  const tens = (await DB.getAll('healthLogs')).filter((h) => h.tas).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  document.getElementById('prog-tension').innerHTML = tens.map((t) => {
    const cls = t.tas >= 140 || t.tad >= 90 ? 'bad' : (t.tas >= 130 || t.tad >= 85 ? 'warn' : 'ok');
    return `<div class="row"><span>🩺 ${t.tas}/${t.tad || '—'}</span><span class="muted pill ${cls}">${t.date.slice(5)}</span></div>`;
  }).join('');

  // Gráficas
  const weights = (await DB.getAll('weightLogs')).sort((a, b) => a.date.localeCompare(b.date));
  renderChart('chart-peso', 'line', weights.map((w) => w.date.slice(5)), [
    { label: 'Peso (kg)', data: weights.map((w) => w.peso), borderColor: '#38bdf8', backgroundColor: 'rgba(56,189,248,0.15)', fill: true },
    { label: 'Objetivo', data: weights.map(() => profile.pesoObjetivo), borderColor: '#4ade80', borderDash: [5, 5], pointRadius: 0, fill: false }
  ]);

  const waist = (await DB.getAll('healthLogs')).filter((h) => h.cintura).sort((a, b) => a.date.localeCompare(b.date));
  renderChart('chart-cintura', 'line', waist.map((w) => w.date.slice(5)), [
    { label: 'Cintura (cm)', data: waist.map((w) => w.cintura), borderColor: '#fbbf24', backgroundColor: 'rgba(251,191,36,0.15)', fill: true },
    { label: 'Objetivo', data: waist.map(() => profile.cinturaObjetivo), borderColor: '#4ade80', borderDash: [5, 5], pointRadius: 0, fill: false }
  ]);

  const kLabels = [], kData = [], kTarget = [], pData = [], pTarget = [], pMin = [];
  for (let i = 13; i >= 0; i--) {
    const d = addDays(today, -i);
    const intake = await intakeForDate(d);
    const tgt = await targetForDate(d);
    kLabels.push(d.slice(8));
    kData.push(intake.kcal);
    kTarget.push(tgt.kcal);
    pData.push(intake.prot);
    pTarget.push(tgt.plan.prot);
    pMin.push(Math.round(tgt.plan.prot * 0.86 / 5) * 5);
  }
  renderChart('chart-kcal', 'bar', kLabels, [
    { type: 'bar', label: 'kcal', data: kData, backgroundColor: kData.map((v, i) => v > kTarget[i] ? '#f87171' : '#38bdf8') },
    { type: 'line', label: 'Objetivo', data: kTarget, borderColor: '#4ade80', borderDash: [5, 5], pointRadius: 0 }
  ]);

  renderChart('chart-prot', 'bar', kLabels, [
    { type: 'bar', label: 'Proteína (g)', data: pData, backgroundColor: pData.map((v, i) => v >= pTarget[i] ? '#4ade80' : (v >= pMin[i] ? '#38bdf8' : '#f87171')) },
    { type: 'line', label: 'Objetivo', data: pTarget, borderColor: '#4ade80', borderDash: [5, 5], pointRadius: 0 },
    { type: 'line', label: 'Mínimo', data: pMin, borderColor: '#fbbf24', borderDash: [2, 4], pointRadius: 0 }
  ]);

  const drinksAll = (await DB.getAll('beers')).filter((d) => drinkInfo(d).alcohol);
  const wLabels = [], wData = [];
  const mondayThis = addDays(today, -((parseLocalDate(today).getDay() + 6) % 7));
  for (let i = 7; i >= 0; i--) {
    const mon = addDays(mondayThis, -7 * i);
    const sun = addDays(mon, 6);
    wLabels.push(mon.slice(5));
    wData.push(drinksAll.filter((d) => d.date >= mon && d.date <= sun).length);
  }
  renderChart('chart-alcohol', 'bar', wLabels, [{ label: 'Bebidas', data: wData, backgroundColor: '#fbbf24' }]);

  const swims = swimsAll.sort((a, b) => a.date.localeCompare(b.date));
  let acc = 0;
  renderChart('chart-swim', 'line', swims.map((s) => s.date.slice(5)), [{
    label: 'km acumulados',
    data: swims.map((s) => { acc += (s.metros || 0) / 1000; return Number(acc.toFixed(2)); }),
    borderColor: '#4ade80', backgroundColor: 'rgba(74,222,128,0.15)', fill: true
  }]);
}

/* ---------------- AJUSTES ---------------- */

async function renderAjustes() {
  const p = await getProfile();
  document.getElementById('cfg-nombre').value = p.nombre || '';
  document.getElementById('cfg-edad').value = p.edad || '';
  document.getElementById('cfg-sexo').value = p.sexo || 'h';
  document.getElementById('cfg-medicacion').value = p.medicacion || '';
  document.getElementById('cfg-tension').checked = !!p.avisoTension;
  document.getElementById('cfg-hombro').checked = !!p.avisoHombro;
  document.getElementById('cfg-fijos').checked = !!p.objetivosFijos;
  document.getElementById('cfg-notas').value = p.notasSalud || '';
  const f3 = Plan.targets(Plan.PHASES.find((x) => x.id === 'f3'));
  const hoy = Plan.dayPlan(todayStr());
  document.getElementById('cfg-objetivos').textContent = `Objetivo base hoy (sin deporte): ${hoy.kcal} kcal · ${hoy.prot} g proteína. En enero (Fase 3): ${f3.kcalBase} kcal. Lo que entrenes se suma cada día (el ${Math.round(Plan.EJERCICIO.pctSumar * 100)} % de las kcal netas).`;
  document.getElementById('cfg-altura').value = p.altura;
  document.getElementById('cfg-fecha').value = p.fechaInicio;
  document.getElementById('cfg-peso-ini').value = p.pesoInicial;
  document.getElementById('cfg-peso-obj').value = p.pesoObjetivo;
  document.getElementById('cfg-cint-ini').value = p.cinturaInicial;
  document.getElementById('cfg-cint-obj').value = p.cinturaObjetivo;
  const s = await DB.get('settings', 'coach');
  document.getElementById('cfg-endpoint').value = s ? s.endpoint : '';
}

/* ---------------- LOGROS ---------------- */

async function checkAchievementsNow() {
  const profile = await getProfile();
  const peso = await latestWeight(profile);
  const cintura = await latestWaist(profile);
  const swims = await DB.getAll('swimWorkouts');
  const cal = await DB.getAll('calisthenicsWorkouts');
  const allSes = await DB.getAll('sessions');
  const sesiones = allSes.filter((x) => x.tipo !== 'manana').length;
  const mananeras = allSes.filter((x) => x.tipo === 'manana').length;

  // Días sin alcohol acumulados desde el inicio (solo días con algún registro)
  let diasSinAlcohol = 0;
  const today = todayStr();
  for (let d = profile.fechaInicio; d <= today; d = addDays(d, 1)) {
    if ((await drinksForDate(d)).alcoholicas === 0 && await hasAnyRecord(d)) diasSinAlcohol++;
  }

  await Gamification.checkAchievements({
    sesiones,
    mananeras,
    totalKm: swims.reduce((s, w) => s + (w.metros || 0), 0) / 1000,
    totalFlexiones: cal.filter((c) => c.ejercicio === 'Flexiones').reduce((s, c) => s + (parseInt(c.reps, 10) || 0), 0),
    kgPerdidos: profile.pesoInicial - peso,
    pesoObjetivo: peso <= profile.pesoObjetivo,
    cmPerdidos: profile.cinturaInicial - cintura,
    cinturaObjetivo: cintura <= profile.cinturaObjetivo,
    diasSinAlcohol
  });
}

async function updateLevelBadge() {
  const state = await Gamification.getState();
  document.getElementById('level-label').textContent = `Nivel ${state.level}`;
}

/* ---------------- EVENTOS ---------------- */

function on(id, ev, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(ev, fn);
}

function wireEvents() {

  // --- Delegación de clics ---
  document.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-check],[data-plan-meal],[data-drink],[data-del-drink],[data-del-meal],[data-del-act],[data-goto-day],[data-entreno-dia],[data-lugar]');
    if (!t) return;
    const today = todayStr();

    if (t.dataset.lugar) {
      const date = t.dataset.lugarDate;
      await DB.put('settings', { id: `lugar-${date}`, lugar: t.dataset.lugar });
      await loadPlanState();
      if (Router.current === 'entreno') await renderEntreno(); else await renderHoy();
      return;
    }

    if (t.dataset.check === 'manana') {
      const hecha = (await sessionsForDate(today)).find((x) => x.tipo === 'manana');
      if (hecha) {
        await DB.delete('sessions', hecha.id);
      } else {
        await DB.add('sessions', { date: today, sessionId: 'manana', nombre: 'Rutina mañanera', tipo: 'manana', minutos: 10 });
        await Gamification.addXP(Gamification.rules.MANANERA, 'Rutina mañanera');
        showToast('☀️ Rutina mañanera hecha');
        updateLevelBadge();
      }
      await renderHoy();
    }

    if (t.dataset.check === 'caminata45') {
      const c = await getChecklist(today);
      c.caminata45 = !c.caminata45;
      await DB.put('checklist', c);
      if (c.caminata45) showToast('🚶 Caminata apuntada. Si además entrenas hoy, +1 al cupo');
      await renderHoy();
      return;
    }

    if (t.dataset.check === 'losartan') {
      const c = await getChecklist(today);
      c.losartan = !c.losartan;
      await DB.put('checklist', c);
      if (c.losartan) showToast(`💊 ${Plan.profile.medicacion} apuntado`);
      await renderHoy();
    }

    if (t.dataset.planMeal !== undefined) {
      const plan = Plan.dayPlan(today);
      const c = plan.comidas[Number(t.dataset.planMeal)];
      const existing = (await byDate('meals', today)).find((m) => m.fromPlan && m.momento === c.momento);
      if (!existing && c.kcal == null) {
        // Plato libre (sin kcal): al formulario de Comida para completarlo
        Router.go('comida');
        setTimeout(() => {
          document.getElementById('input-meal-momento').value = c.momento;
          document.getElementById('input-meal-desc').value = c.plato;
          document.getElementById('input-meal-kcal').focus();
        }, 150);
        return;
      }
      if (existing) {
        await DB.delete('meals', existing.id);
      } else {
        await addMeal({ momento: c.momento, desc: c.plato, kcal: c.kcal, prot: c.prot, fromPlan: true });
      }
      await renderHoy();
    }

    if (t.dataset.drink) {
      const d = Plan.DRINKS[t.dataset.drink];
      await DB.add('beers', { date: today, ts: Date.now(), tipo: t.dataset.drink, kcal: d.kcal });
      await renderHoy();
      const plan = Plan.dayPlan(today);
      const n = (await drinksForDate(today)).alcoholicas;
      if (d.alcohol && plan.limiteAlcohol !== null) {
        const wa2 = await weekAlcohol(today);
        if (wa2.usadas > wa2.total) showToast('⚠️ Cupo semanal superado');
        else if (n > plan.limiteAlcohol) showToast('⚠️ Por encima del máximo de hoy');
        else if (wa2.hoyDebeSerSeco) showToast('⚠️ Hoy tocaba día seco para el mínimo semanal');
        else showToast(`Te quedan ${wa2.quedan} esta semana`);
      }
    }

    if (t.dataset.delDrink) {
      await DB.delete('beers', Number(t.dataset.delDrink));
      await renderHoy();
    }

    if (t.dataset.delMeal) {
      await DB.delete('meals', Number(t.dataset.delMeal));
      await renderComida();
    }

    if (t.dataset.delAct) {
      await DB.delete('activities', Number(t.dataset.delAct));
      await renderActividad();
    }

    if (t.dataset.gotoDay) {
      entrenoDate = t.dataset.gotoDay;
      Router.go('entreno');
    }

    if (t.dataset.entrenoDia) {
      entrenoDate = t.dataset.entrenoDia;
      await renderEntreno();
    }
  });

  // --- Checkboxes (ejercicios y compra) ---
  document.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.dataset.ex) {
      const prog = await getExerciseProgress(entrenoDate);
      const set = new Set(prog.done);
      if (t.checked) set.add(t.dataset.ex); else set.delete(t.dataset.ex);
      prog.done = [...set];
      await DB.put('settings', prog);
      t.closest('tr').classList.toggle('done', t.checked);
    }
    if (t.dataset.shop) {
      const id = compraWeekId();
      const rec = (await DB.get('settings', id)) || { id, checked: [] };
      const set = new Set(rec.checked);
      if (t.checked) set.add(t.dataset.shop); else set.delete(t.dataset.shop);
      rec.checked = [...set];
      await DB.put('settings', rec);
      await renderCompra();
    }
  });

  on('btn-manana-hecha', 'click', async () => {
    const hecha = (await sessionsForDate(entrenoDate)).find((x) => x.tipo === 'manana');
    if (hecha) {
      await DB.delete('sessions', hecha.id);
    } else {
      await DB.add('sessions', { date: entrenoDate, sessionId: 'manana', nombre: 'Rutina mañanera', tipo: 'manana', minutos: 10 });
      await Gamification.addXP(Gamification.rules.MANANERA, 'Rutina mañanera');
      showToast('☀️ Rutina mañanera hecha');
      updateLevelBadge();
    }
    await renderEntreno();
  });

  on('btn-hoy-ver-entreno', 'click', () => { entrenoDate = todayStr(); Router.go('entreno'); });

  on('btn-add-agua', 'click', async () => {
    await DB.add('water', { date: todayStr(), ts: Date.now() });
    await renderHoy();
  });

  on('btn-quitar-agua', 'click', async () => {
    const w = (await byDate('water', todayStr())).sort((a, b) => b.ts - a.ts)[0];
    if (w) await DB.delete('water', w.id);
    await renderHoy();
  });

  // --- Comida ---
  on('input-meal-foto', 'change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      pendingMealPhoto = {
        thumb: await compressImage(file, 480, 0.6),
        full: await compressImage(file, 1024, 0.75)
      };
      const prev = document.getElementById('meal-foto-preview');
      prev.src = pendingMealPhoto.thumb;
      prev.style.display = 'block';
    } catch {
      showToast('No se pudo leer la foto');
    }
  });

  on('btn-maccibo', 'click', openMacCibo);
  on('btn-pegar-menu', 'click', importMacCiboMenu);
  on('mc-close', 'click', () => { document.getElementById('mc-modal').hidden = true; });
  on('mc-q', 'input', renderMacCiboList);
  document.getElementById('mc-modal').addEventListener('click', (e) => {
    if (e.target.id === 'mc-modal') e.target.hidden = true;
    const f = e.target.closest('[data-f]');
    if (f) {
      mcFactor = Number(f.dataset.f);
      document.querySelectorAll('.mc-f').forEach((b) => b.classList.toggle('active', b === f));
      renderMacCiboList();
    }
    const row = e.target.closest('[data-mc]');
    if (row) {
      const r = mcRecetas.find((x) => x.id === row.dataset.mc);
      const cant = mcFactor === 1 ? '' : ` (×${String(mcFactor).replace('.', ',')})`;
      document.getElementById('input-meal-desc').value = (r.apodo ? r.titulo : r.titulo) + cant;
      document.getElementById('input-meal-kcal').value = Math.round(r.kcal * mcFactor);
      document.getElementById('input-meal-prot').value = Math.round(r.prot * mcFactor);
      document.getElementById('mc-modal').hidden = true;
      showToast('Revisa y pulsa Guardar');
    }
  });

  on('btn-meal-estimar', 'click', async () => {
    const desc = document.getElementById('input-meal-desc').value.trim();
    if (!desc && !pendingMealPhoto) return showToast('Pon una descripción o una foto');
    const btn = document.getElementById('btn-meal-estimar');
    btn.disabled = true;
    btn.textContent = '🤖 Calculando…';
    try {
      const r = await Coach.estimateMeal(desc, pendingMealPhoto ? pendingMealPhoto.full : null);
      if (r) {
        document.getElementById('input-meal-kcal').value = r.kcal;
        document.getElementById('input-meal-prot').value = r.prot;
        if (!desc && r.desc) document.getElementById('input-meal-desc').value = r.desc;
        showToast(`Estimación: ${r.kcal} kcal · ${r.prot} g proteína`);
      } else {
        showToast('El Coach no devolvió una estimación clara');
      }
    } catch (err) {
      showToast(err.message || 'Error al contactar con el Coach');
    } finally {
      btn.disabled = false;
      btn.textContent = '🤖 Estimar con Coach';
    }
  });

  on('btn-meal-guardar', 'click', async () => {
    const desc = document.getElementById('input-meal-desc').value.trim();
    const kcal = parseInt(document.getElementById('input-meal-kcal').value, 10) || 0;
    const prot = parseInt(document.getElementById('input-meal-prot').value, 10) || 0;
    if (!desc && !kcal) return showToast('Pon al menos qué has comido o las kcal');
    await addMeal({
      momento: document.getElementById('input-meal-momento').value,
      desc: desc || 'Comida',
      kcal, prot,
      foto: pendingMealPhoto ? pendingMealPhoto.thumb : null
    });
    ['input-meal-desc', 'input-meal-kcal', 'input-meal-prot', 'input-meal-foto'].forEach((id) => { document.getElementById(id).value = ''; });
    document.getElementById('meal-foto-preview').style.display = 'none';
    pendingMealPhoto = null;
    showToast('Comida guardada');
    await renderComida();
  });

  on('btn-compra-reset', 'click', async () => {
    await DB.put('settings', { id: compraWeekId(), checked: [] });
    await renderCompra();
  });

  // --- Entreno ---
  on('btn-ses-completar', 'click', async () => {
    const plan = Plan.dayPlan(entrenoDate);
    const ses = plan.session;
    const metros = parseInt(document.getElementById('input-ses-metros').value, 10) || 0;
    const rec = {
      date: entrenoDate,
      sessionId: plan.sessionId,
      foco: plan.foco,
      lugar: plan.lugar,
      nombre: ses.nombre,
      tipo: ses.tipo,
      metros: ses.tipo === 'piscina' ? metros : 0,
      minutos: parseInt(document.getElementById('input-ses-min').value, 10) || 0,
      rpe: parseInt(document.getElementById('input-ses-rpe').value, 10) || null,
      hombro: document.getElementById('input-ses-hombro').value === '' ? null : parseInt(document.getElementById('input-ses-hombro').value, 10),
      nota: document.getElementById('input-ses-nota').value.trim(),
      ejerciciosHechos: (await getExerciseProgress(entrenoDate)).done.length
    };
    await DB.add('sessions', rec);
    await loadPlanState();
    if (rec.metros) await DB.add('swimWorkouts', { date: entrenoDate, metros: rec.metros, tipo: 'plan' });
    ['input-ses-rpe', 'input-ses-hombro', 'input-ses-nota'].forEach((id) => { document.getElementById(id).value = ''; });
    await Gamification.addXP((rec.tipo === 'minimo' ? 40 : Gamification.rules.SESION_PLAN) + (rec.metros ? Math.round(rec.metros / 1000 * Gamification.rules.KM_NADADO) : 0), 'Sesión');
    showToast('💪 Sesión registrada');
    if (rec.hombro !== null && rec.hombro >= 4) showToast('Hombro a ' + rec.hombro + '/10: la próxima, más braza y espalda');
    await renderEntreno();
    await checkAchievementsNow();
    updateLevelBadge();
  });

  // --- Actividad extra (paseos, bici, deporte…) ---
  ['act-tipo', 'act-min', 'act-dist', 'act-kcal'].forEach((id) => on(id, 'input', actualizarFormActividad));
  on('act-tipo', 'change', actualizarFormActividad);
  on('btn-guardar-act', 'click', async () => {
    const v = leerFormActividad();
    const kcal = Plan.kcalNetas(v.tipo, v, actividadKg || 85);
    if (!kcal) return showToast(v.tipo === 'otro' ? 'Pon las kcal' : 'Pon los minutos o la distancia');
    await DB.add('activities', { date: todayStr(), ts: Date.now(), ...v, kcal });
    ['act-min', 'act-dist', 'act-kcal'].forEach((id) => { document.getElementById(id).value = ''; });
    if (v.tipo !== 'otro') await Gamification.addXP(Math.min(60, Math.round(kcal / 10)), 'Actividad');
    showToast(`+${kcal} kcal de ejercicio`);
    await renderActividad();
    updateLevelBadge();
  });

  on('btn-guardar-swim', 'click', async () => {
    const metros = parseInt(document.getElementById('input-swim-metros').value, 10);
    if (!metros) return showToast('Introduce los metros');
    await DB.add('swimWorkouts', { date: todayStr(), metros, tipo: 'extra' });
    document.getElementById('input-swim-metros').value = '';
    await Gamification.addXP(Math.round((metros / 1000) * Gamification.rules.KM_NADADO), 'Natación');
    showToast('Natación guardada');
    await renderEntreno();
    await checkAchievementsNow();
    updateLevelBadge();
  });

  on('btn-guardar-cal', 'click', async () => {
    const ejercicio = document.getElementById('input-cal-ejercicio').value;
    const reps = document.getElementById('input-cal-reps').value.trim();
    if (!reps) return showToast('Introduce las repeticiones');
    await DB.add('calisthenicsWorkouts', { date: todayStr(), ejercicio, reps });
    document.getElementById('input-cal-reps').value = '';
    await Gamification.addXP(Gamification.rules.ENTRENO_CALISTENIA, 'Ejercicio');
    showToast('Guardado');
    await renderEntreno();
    updateLevelBadge();
  });

  // --- Progreso ---
  on('btn-guardar-peso', 'click', async () => {
    const val = parseFloat(document.getElementById('input-peso').value.replace(',', '.'));
    if (!val || val < 40 || val > 200) return showToast('Introduce un peso válido');
    await DB.add('weightLogs', { date: todayStr(), peso: val });
    document.getElementById('input-peso').value = '';
    showToast('Peso guardado');
    await renderProgreso();
    await checkAchievementsNow();
  });

  on('btn-guardar-salud', 'click', async () => {
    const num = (id) => {
      const v = document.getElementById(id).value.replace(',', '.');
      return v === '' ? null : Number(v);
    };
    const entry = {
      date: todayStr(),
      cintura: num('input-cintura'),
      sueno: num('input-sueno'),
      tas: num('input-tas'),
      tad: num('input-tad'),
      animo: num('input-animo'),
      hombro: num('input-hombro')
    };
    if (Object.entries(entry).every(([k, v]) => k === 'date' || v === null)) return showToast('Rellena al menos un dato');
    await DB.add('healthLogs', entry);
    ['input-cintura', 'input-sueno', 'input-tas', 'input-tad', 'input-animo', 'input-hombro'].forEach((id) => { document.getElementById(id).value = ''; });
    showToast('Registro guardado');
    if (entry.sueno >= 7) await Gamification.addXP(Gamification.rules.SUENO_7H, 'Sueño');
    if (entry.tas >= 160 || entry.tad >= 100) showToast('🩺 Tensión muy alta: tómate el losartán y coméntalo con tu médico');
    await renderProgreso();
    await checkAchievementsNow();
    updateLevelBadge();
  });

  // --- Bienvenida ---
  on('btn-onb-empezar', 'click', async () => {
    const v = (id) => document.getElementById(id).value.trim();
    const n = (id) => parseFloat(v(id).replace(',', '.'));
    let altura = n('onb-altura');
    if (altura > 3) altura = altura / 100; // por si ponen 165 en vez de 1.65
    const peso = n('onb-peso');
    if (!v('onb-nombre') || !n('onb-edad') || !altura || !peso) return showToast('Rellena nombre, edad, altura y peso');
    const cintura = n('onb-cintura') || null;
    const profile = {
      id: 'main',
      nombre: v('onb-nombre'),
      sexo: document.getElementById('onb-sexo').value,
      edad: n('onb-edad'),
      altura,
      pesoInicial: peso,
      pesoObjetivo: n('onb-peso-obj') || Math.round(peso * 0.9),
      cinturaInicial: cintura || 0,
      cinturaObjetivo: n('onb-cintura-obj') || (cintura ? Math.round(altura * 100 * 0.5) : 0),
      fechaInicio: todayStr(),
      medicacion: v('onb-medicacion'),
      avisoTension: document.getElementById('onb-tension').checked,
      avisoHombro: document.getElementById('onb-hombro').checked,
      objetivosFijos: false,
      notasSalud: v('onb-notas'),
      quitSmokingDate: null,
      planVersion: PLAN_VERSION
    };
    await saveProfile(profile);
    await DB.add('weightLogs', { date: todayStr(), peso });
    if (cintura) await DB.add('healthLogs', { date: todayStr(), cintura });
    finishOnboarding();
  });

  on('btn-onb-oscar', 'click', async () => {
    await saveProfile({ ...PROFILE_OSCAR });
    finishOnboarding();
  });

  // --- Ajustes ---
  on('btn-guardar-perfil', 'click', async () => {
    const p = await getProfile();
    const n = (id) => parseFloat(String(document.getElementById(id).value).replace(',', '.'));
    p.altura = n('cfg-altura') || p.altura;
    p.pesoInicial = n('cfg-peso-ini') || p.pesoInicial;
    p.pesoObjetivo = n('cfg-peso-obj') || p.pesoObjetivo;
    p.cinturaInicial = n('cfg-cint-ini') || p.cinturaInicial;
    p.cinturaObjetivo = n('cfg-cint-obj') || p.cinturaObjetivo;
    p.fechaInicio = document.getElementById('cfg-fecha').value || p.fechaInicio;
    p.nombre = document.getElementById('cfg-nombre').value.trim() || p.nombre;
    p.edad = parseInt(document.getElementById('cfg-edad').value, 10) || p.edad;
    p.sexo = document.getElementById('cfg-sexo').value;
    p.medicacion = document.getElementById('cfg-medicacion').value.trim();
    p.avisoTension = document.getElementById('cfg-tension').checked;
    p.avisoHombro = document.getElementById('cfg-hombro').checked;
    p.objetivosFijos = document.getElementById('cfg-fijos').checked;
    p.notasSalud = document.getElementById('cfg-notas').value.trim();
    await saveProfile(p);
    showToast('Perfil guardado');
    await renderAjustes();
  });

  on('btn-cfg-endpoint', 'click', async () => {
    const url = document.getElementById('cfg-endpoint').value.trim();
    await DB.put('settings', { id: 'coach', endpoint: url });
    showToast(url ? 'URL del Coach guardada' : 'URL del Coach borrada');
  });

  on('btn-export', 'click', async () => {
    const dump = await DB.exportAll();
    const blob = new Blob([JSON.stringify(dump)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oscarfit78-backup-${todayStr()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast('Copia exportada');
  });

  on('btn-import', 'click', async () => {
    const file = document.getElementById('input-import').files[0];
    if (!file) return showToast('Selecciona un archivo primero');
    try {
      await DB.importAll(JSON.parse(await file.text()));
      await loadPlanState();
      showToast('Datos importados');
      if (await getProfile()) finishOnboarding(); else startOnboarding();
    } catch {
      showToast('Archivo no válido');
    }
  });

  on('btn-reset', 'click', async () => {
    if (!confirm('¿Seguro que quieres borrar todos los datos? No se puede deshacer.')) return;
    for (const store of DB.STORES) await DB.clear(store.name);
    Plan.profile = null;
    showToast('Datos borrados');
    startOnboarding();
  });

  // --- Navegación y eventos globales ---
  document.addEventListener('section:change', (e) => {
    const s = e.detail.section;
    if (!Plan.profile && s !== 'bienvenida') { startOnboarding(); return; }
    if (s === 'hoy') renderHoy();
    if (s === 'comida') {
      const h = new Date().getHours();
      document.getElementById('input-meal-momento').value = h < 11 ? 'Desayuno' : h < 13 ? 'Media mañana' : h < 16 ? 'Comida' : h < 19 ? 'Merienda' : 'Cena';
      renderComida();
    }
    if (s === 'entreno') renderEntreno();
    if (s === 'progreso') renderProgreso();
    if (s === 'ajustes') renderAjustes();
  });

  document.addEventListener('xp:gained', (e) => {
    if (e.detail.leveledUp) showToast(`¡Subes a nivel ${e.detail.state.level}! 🎉`);
  });

  document.addEventListener('achievements:unlocked', (e) => {
    e.detail.unlocked.forEach((a) => showToast(`🏆 Logro: ${a.label}`));
  });

  // Al volver a la app (p. ej. al día siguiente), refrescar la sección visible
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      document.dispatchEvent(new CustomEvent('section:change', { detail: { section: Router.current } }));
    }
  });
}

function startOnboarding() {
  document.body.classList.add('onboarding');
  Router.show('bienvenida');
}

function finishOnboarding() {
  document.body.classList.remove('onboarding');
  showToast(`¡A por ello, ${Plan.profile.nombre}! 💪`);
  Router.go('hoy');
  if (location.hash === '#hoy') Router.show('hoy');
}

async function refreshAll() {
  document.dispatchEvent(new CustomEvent('section:change', { detail: { section: Router.current } }));
  await updateLevelBadge();
}

/* ---------------- INIT ---------------- */

document.addEventListener('DOMContentLoaded', async () => {
  const profile = await getProfile();
  await loadPlanState();
  await loadMenus();
  wireEvents();
  if (!profile) document.body.classList.add('onboarding');
  Router.init();
  await updateLevelBadge();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});
