/* gamification.js — Sistema de XP, niveles y logros */

const XP_RULES = {
  KM_NADADO: 100,
  ENTRENO_CALISTENIA: 50,
  SESION_PLAN: 150,
  MANANERA: 30,
  DIA_SIN_ALCOHOL: 50,
  DIA_PERFECTO: 100,
  PROTEINA_OBJETIVO: 30,
  SUENO_7H: 20
};

const ACHIEVEMENTS_CATALOG = [
  { id: 'first_session', label: 'Primera sesión del plan', check: (s) => s.sesiones >= 1 },
  { id: 'sessions_10', label: '10 sesiones completadas', check: (s) => s.sesiones >= 10 },
  { id: 'sessions_50', label: '50 sesiones completadas', check: (s) => s.sesiones >= 50 },
  { id: 'swim_10k', label: '10 km nadados', check: (s) => s.totalKm >= 10 },
  { id: 'swim_50k', label: '50 km nadados', check: (s) => s.totalKm >= 50 },
  { id: 'noalc_7', label: '7 días sin alcohol (acumulados)', check: (s) => s.diasSinAlcohol >= 7 },
  { id: 'noalc_30', label: '30 días sin alcohol (acumulados)', check: (s) => s.diasSinAlcohol >= 30 },
  { id: 'cintura_5', label: '−5 cm de cintura', check: (s) => s.cmPerdidos >= 5 },
  { id: 'cintura_10', label: '−10 cm de cintura', check: (s) => s.cmPerdidos >= 10 },
  { id: 'cintura_obj', label: 'Cintura objetivo alcanzada', check: (s) => s.cinturaObjetivo },
  { id: 'weight_5', label: '5 kg perdidos', check: (s) => s.kgPerdidos >= 5 },
  { id: 'weight_obj', label: 'Peso objetivo alcanzado', check: (s) => s.pesoObjetivo },
  { id: 'manana_7', label: '7 rutinas mañaneras', check: (s) => s.mananeras >= 7 },
  { id: 'manana_30', label: '30 rutinas mañaneras', check: (s) => s.mananeras >= 30 },
  { id: 'pushups_100', label: '100 flexiones acumuladas', check: (s) => s.totalFlexiones >= 100 }
];

function xpForLevel(level) {
  // Curva simple: cada nivel requiere un poco más que el anterior
  return 500 * level;
}

const Gamification = {
  async getState() {
    const state = await DB.get('gamification', 'main');
    return state || { id: 'main', xp: 0, level: 1, achievements: [] };
  },

  async addXP(amount, reason) {
    const state = await this.getState();
    state.xp += amount;

    let leveledUp = false;
    while (state.xp >= xpForLevel(state.level)) {
      state.xp -= xpForLevel(state.level);
      state.level += 1;
      leveledUp = true;
    }

    await DB.put('gamification', state);
    document.dispatchEvent(new CustomEvent('xp:gained', { detail: { amount, reason, state, leveledUp } }));
    return state;
  },

  async checkAchievements(stats) {
    const state = await this.getState();
    const unlocked = [];
    for (const ach of ACHIEVEMENTS_CATALOG) {
      if (!state.achievements.includes(ach.id) && ach.check(stats)) {
        state.achievements.push(ach.id);
        unlocked.push(ach);
      }
    }
    if (unlocked.length) {
      await DB.put('gamification', state);
      document.dispatchEvent(new CustomEvent('achievements:unlocked', { detail: { unlocked } }));
    }
    return unlocked;
  },

  catalog: ACHIEVEMENTS_CATALOG,
  rules: XP_RULES,
  xpForLevel
};

window.Gamification = Gamification;
