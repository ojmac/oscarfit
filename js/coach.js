/* coach.js — Coach IA: chat con fotos, contexto real de la app y estimación de comidas */

const COACH_SETTINGS_ID = 'coach';
const REGISTRO_RE = /REGISTRO:\s*kcal\s*=\s*(\d+)\s*;\s*prot\s*=\s*(\d+)\s*(?:;\s*desc\s*=\s*([^\n]*))?/i;

let pendingCoachPhoto = null; // { thumb, full }

async function getCoachEndpoint() {
  const settings = await DB.get('settings', COACH_SETTINGS_ID);
  return settings ? settings.endpoint : '';
}

async function setCoachEndpoint(url) {
  await DB.put('settings', { id: COACH_SETTINGS_ID, endpoint: url });
}

/* ---------------- CONTEXTO ---------------- */

async function buildContextSummary() {
  const profile = await AppData.getProfile();
  const today = todayStr();
  const plan = Plan.dayPlan(today);
  const peso = await AppData.latestWeight(profile);
  const cintura = await AppData.latestWaist(profile);

  const lines = [];
  const sexo = profile.sexo === 'm' ? 'mujer' : 'hombre';
  lines.push(`PERFIL: ${profile.nombre}, ${sexo}, ${profile.edad || '?'} años, ${profile.altura} m. Peso inicial ${profile.pesoInicial} kg → objetivo ${profile.pesoObjetivo} kg. Cintura inicial ${profile.cinturaInicial || '—'} cm → objetivo ${profile.cinturaObjetivo || '—'} cm.`);
  const salud = [];
  if (profile.medicacion) salud.push(`medicación diaria: ${profile.medicacion}`);
  if (profile.avisoTension) salud.push('tensión alta');
  if (profile.avisoHombro) salud.push('molestias de hombro');
  if (profile.notasSalud) salud.push(profile.notasSalud);
  lines.push(`SALUD: ${salud.length ? salud.join('; ').replace(/\.+$/, '') : 'nada relevante indicado'}.`);
  lines.push(`ACTUAL: peso ${peso} kg, cintura ${cintura} cm (cintura/altura ${(cintura / (profile.altura * 100)).toFixed(2)}).`);
  const ex = await AppData.exerciseForDate(today);
  lines.push(`FASE: ${plan.phase.nombre} (${plan.phase.desde} a ${plan.phase.hasta}). ${plan.phase.objetivo} Objetivo diario base (sin deporte): ${plan.kcal} kcal, ${plan.prot} g proteína. El ejercicio real se suma cada día (${Math.round(Plan.EJERCICIO.pctSumar * 100)} % de las kcal netas).`);
  lines.push(`EJERCICIO HOY: ${ex.items.length ? ex.items.map((i) => `${i.txt}${i.detalle ? ' ' + i.detalle : ''} (${i.kcal} kcal netas)`).join(' | ') : 'nada registrado'} → objetivo de hoy ${plan.kcal + ex.extra} kcal.`);

  const st = await AppData.statusForDate(today);
  const wa = await AppData.weekAlcohol(today);
  const lim = plan.limiteAlcohol === null ? 'día especial, no cuenta para el cupo' : `máx. ${plan.limiteAlcohol}/día; semana ${wa.usadas} de ${wa.total} (cupo ${wa.cupo} + bonus ${wa.bonus}), días secos ${wa.secos}/${wa.secosMin}${wa.hoyDebeSerSeco ? ', HOY DEBE SER SECO para cumplir el mínimo' : ''}`;
  lines.push(`HOY (${plan.diaNombre} ${today}${plan.especial ? ', día especial de Navidad' : ''}): toca "${plan.session.nombre}" → ${st.sesiones.length ? 'HECHO' : 'pendiente'}. Rutina mañanera: ${st.mananaHecha ? 'hecha' : 'no'}. ${st.tieneMedicacion ? `Medicación: ${st.losartan ? 'tomada' : 'NO marcada'}.` : ''} Comido: ${st.intake.kcal} kcal (${st.intake.kcalBebida} de bebidas), ${st.intake.prot} g proteína. Alcohol: ${st.intake.drinks.alcoholicas} (límite ${lim}). Agua: ${st.agua} vasos.`);
  if (st.intake.meals.length) {
    lines.push('COMIDAS DE HOY: ' + st.intake.meals.map((m) => `${m.momento}: ${m.desc} (${m.kcal || 0} kcal, ${m.prot || 0} g)`).join(' | '));
  }

  lines.push(`ENFOQUE: el usuario elige cada día dónde entrenar (casa por defecto, piscina, gimnasio o "mínimo" = mañanera + 20 min andando). Objetivo ${plan.sesionesSemana || 3} sesiones/semana. Le cuesta la constancia: prioriza no romper la cadena antes que la intensidad. Hoy eligió: ${plan.lugar}.`);
  lines.push('ÚLTIMOS 7 DÍAS:');
  for (let i = 1; i <= 7; i++) {
    const d = addDays(today, -i);
    const s = await AppData.statusForDate(d);
    const l = s.plan.limiteAlcohol === null ? 'especial' : `máx ${s.plan.limiteAlcohol}`;
    lines.push(`- ${s.plan.diaNombre.slice(0, 3)} ${d}: entreno "${s.plan.session.nombre}" ${s.sesiones.length ? 'hecho' : (s.plan.session.tipo === 'descanso' ? '(descanso)' : 'NO hecho')}; mañanera ${s.mananaHecha ? 'sí' : 'no'}; alcohol ${s.intake.drinks.alcoholicas} (${l}); ${s.intake.kcal} kcal, ${s.intake.prot} g prot${s.tieneMedicacion ? `; medicación ${s.losartan ? 'sí' : 'no'}` : ''}`);
  }

  const weights = (await DB.getAll('weightLogs')).sort((a, b) => a.date.localeCompare(b.date)).slice(-6);
  if (weights.length) lines.push('PESOS RECIENTES: ' + weights.map((w) => `${w.date.slice(5)} ${w.peso}`).join(', '));

  const health = (await DB.getAll('healthLogs')).sort((a, b) => b.date.localeCompare(a.date));
  const bp = health.find((h) => h.tas);
  if (bp) lines.push(`ÚLTIMA TENSIÓN: ${bp.tas}/${bp.tad ?? '—'} (${bp.date})`);
  const sesiones = (await DB.getAll('sessions')).sort((a, b) => b.date.localeCompare(a.date));
  const hombro = sesiones.find((s) => s.hombro !== null && s.hombro !== undefined);
  if (hombro) lines.push(`HOMBRO en última sesión registrada: ${hombro.hombro}/10 (${hombro.date})`);

  return lines.join('\n');
}

/* ---------------- LLAMADA AL WORKER ---------------- */

function splitDataUrl(dataUrl) {
  const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(dataUrl || '');
  return m ? { media_type: m[1], data: m[2] } : null;
}

async function callCoach({ message, image, history = [] }) {
  const endpoint = await getCoachEndpoint();
  if (!endpoint) throw new Error('Configura primero la URL del Coach en Ajustes');
  const context = await buildContextSummary();
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, context, history, image: image ? splitDataUrl(image) : undefined })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error('Error del Coach IA. ¿Has desplegado la versión nueva del Worker?');
  return data.reply || '';
}

function parseRegistro(text) {
  const m = REGISTRO_RE.exec(text || '');
  if (!m) return null;
  return { kcal: Number(m[1]), prot: Number(m[2]), desc: (m[3] || '').trim() };
}

function stripRegistro(text) {
  return (text || '').replace(REGISTRO_RE, '').trim();
}

/* ---------------- UI DEL CHAT ---------------- */

function coachBubble(text, who, foto) {
  const div = document.createElement('div');
  div.className = `chat-bubble ${who}`;
  if (foto) {
    const img = document.createElement('img');
    img.src = foto;
    img.className = 'chat-photo';
    div.appendChild(img);
  }
  const reg = who.startsWith('coach') ? parseRegistro(text) : null;
  const p = document.createElement('div');
  p.textContent = reg ? stripRegistro(text) : text;
  div.appendChild(p);
  if (reg) {
    const btn = document.createElement('button');
    btn.className = 'btn small add-meal-btn';
    btn.textContent = `➕ Añadir a comidas (${reg.kcal} kcal · ${reg.prot} g)`;
    btn.addEventListener('click', async () => {
      const hour = new Date().getHours();
      const momento = hour < 11 ? 'Desayuno' : hour < 13 ? 'Media mañana' : hour < 17 ? 'Comida' : hour < 20 ? 'Merienda' : 'Cena';
      await AppData.addMeal({ momento, desc: reg.desc || 'Comida (Coach)', kcal: reg.kcal, prot: reg.prot, foto: foto || null });
      btn.disabled = true;
      btn.textContent = '✓ Añadido';
      showToast(`Añadido como ${momento}`);
    });
    div.appendChild(btn);
  }
  return div;
}

async function renderCoachHistory() {
  const container = document.getElementById('coach-messages');
  const msgs = (await DB.getAll('coachMessages')).sort((a, b) => a.id - b.id).slice(-40);
  container.innerHTML = '';
  if (!msgs.length) {
    container.appendChild(coachBubble(`Hola ${(Plan.profile && Plan.profile.nombre) || ''}. Veo tu plan, lo que comes, lo que bebes y tus entrenos. Mándame una foto de un plato para calcularlo, o pregúntame qué toca hoy.`, 'coach'));
    return;
  }
  msgs.forEach((m) => container.appendChild(coachBubble(m.text, m.role === 'user' ? 'user' : 'coach', m.foto)));
  container.scrollTop = container.scrollHeight;
}

async function initCoachSection() {
  const endpoint = await getCoachEndpoint();
  document.getElementById('coach-config-card').style.display = endpoint ? 'none' : 'block';
  document.getElementById('input-coach-endpoint').value = endpoint || '';
  await renderCoachHistory();
}

function clearCoachPhoto() {
  pendingCoachPhoto = null;
  document.getElementById('input-coach-foto').value = '';
  document.getElementById('coach-foto-preview').style.display = 'none';
}

async function sendCoachMessage() {
  const input = document.getElementById('input-coach-mensaje');
  let text = input.value.trim();
  const photo = pendingCoachPhoto;
  if (!text && !photo) return;
  if (!text && photo) text = '¿Cuántas calorías y proteína tiene esto? ¿Encaja en mi plan de hoy?';

  if (!(await getCoachEndpoint())) {
    showToast('Configura primero la URL del Worker');
    return;
  }

  const container = document.getElementById('coach-messages');
  const history = (await DB.getAll('coachMessages'))
    .sort((a, b) => a.id - b.id)
    .slice(-10)
    .map((m) => ({ role: m.role, content: m.text }));

  container.appendChild(coachBubble(text, 'user', photo ? photo.thumb : null));
  await DB.add('coachMessages', { date: todayStr(), role: 'user', text, foto: photo ? photo.thumb : null });
  input.value = '';
  clearCoachPhoto();
  container.scrollTop = container.scrollHeight;

  const typingEl = coachBubble('Escribiendo…', 'coach typing');
  container.appendChild(typingEl);
  container.scrollTop = container.scrollHeight;

  try {
    const reply = await callCoach({ message: text, image: photo ? photo.full : null, history });
    typingEl.remove();
    container.appendChild(coachBubble(reply, 'coach', photo ? photo.thumb : null));
    await DB.add('coachMessages', { date: todayStr(), role: 'assistant', text: reply });
    container.scrollTop = container.scrollHeight;
  } catch (e) {
    typingEl.remove();
    container.appendChild(coachBubble(e.message || 'No se pudo conectar con el Coach.', 'coach'));
  }
}

/* ---------------- API PARA OTRAS SECCIONES ---------------- */

const Coach = {
  async estimateMeal(desc, image) {
    const message = `Estima las calorías y la proteína de esta comida${desc ? `: "${desc}"` : ' (mira la foto)'}. ` +
      'Responde en 1-2 frases y termina con una línea exacta con este formato: REGISTRO: kcal=NNN; prot=NN; desc=descripción corta';
    const reply = await callCoach({ message, image });
    return parseRegistro(reply);
  },
  buildContextSummary
};

window.Coach = Coach;

/* ---------------- EVENTOS ---------------- */

document.addEventListener('section:change', (e) => {
  if (e.detail.section === 'coach') initCoachSection();
});

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-guardar-endpoint').addEventListener('click', async () => {
    const url = document.getElementById('input-coach-endpoint').value.trim();
    if (!url) return showToast('Introduce una URL válida');
    await setCoachEndpoint(url);
    document.getElementById('coach-config-card').style.display = 'none';
    showToast('Coach IA configurado');
  });

  document.getElementById('input-coach-foto').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      pendingCoachPhoto = {
        thumb: await compressImage(file, 480, 0.6),
        full: await compressImage(file, 1024, 0.75)
      };
      const prev = document.getElementById('coach-foto-preview');
      prev.src = pendingCoachPhoto.thumb;
      prev.style.display = 'block';
    } catch {
      showToast('No se pudo leer la foto');
    }
  });

  document.getElementById('coach-foto-preview').addEventListener('click', clearCoachPhoto);
  document.getElementById('btn-coach-enviar').addEventListener('click', sendCoachMessage);
  document.getElementById('input-coach-mensaje').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendCoachMessage();
  });
});
