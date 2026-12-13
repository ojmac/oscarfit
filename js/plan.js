/* plan.js — Plan de Oscar por fases: entrenos, menús, límites de alcohol y objetivos.
   Todo el "qué toca hoy" sale de aquí. Para cambiar el plan, se toca solo este archivo. */

function localDateStr(d = new Date()) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

function parseLocalDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addDays(str, n) {
  const d = parseLocalDate(str);
  d.setDate(d.getDate() + n);
  return localDateStr(d);
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/* ---------------- BEBIDAS ---------------- */

const DRINKS = {
  cerveza: { label: 'Cerveza (tercio)', icon: '🍺', kcal: 140, alcohol: true },
  cana:    { label: 'Caña', icon: '🍻', kcal: 90, alcohol: true },
  vino:    { label: 'Copa de vino', icon: '🍷', kcal: 120, alcohol: true },
  copa:    { label: 'Copa / cubata', icon: '🥃', kcal: 220, alcohol: true },
  sin:     { label: 'Cerveza 0,0', icon: '🫗', kcal: 70, alcohol: false }
};

/* ---------------- SESIONES ---------------- */

const CALENT_HOMBRO = {
  titulo: 'Calentamiento (5-8 min)',
  ejercicios: [
    { n: 'Bici o elíptica suave', series: 1, reps: '5 min', desc: '—', nota: 'Que te suba un poco el pulso' },
    { n: 'Rotación externa con banda', series: 2, reps: '15', desc: '30 s', nota: 'Codo pegado al cuerpo. Protege el hombro' },
    { n: 'Face pull con banda o polea', series: 2, reps: '15', desc: '30 s', nota: 'Tira hacia la frente, abre codos' }
  ]
};

const NOTA_TENSION = 'Por la tensión: suelta el aire al empujar, nunca aguantes la respiración. Nada de press por encima de la cabeza de momento.';
const NOTA_HOMBRO_PISCINA = 'Hombro: en crol no cruces la mano por delante de la cabeza al entrar en el agua. Si molesta más de 3/10, cambia a braza o espalda.';

const SESSIONS = {
  gymA: {
    nombre: 'Gimnasio · Fuerza A',
    tipo: 'gym',
    duracion: 60,
    intro: 'Cuerpo completo más brazos y hombros. (Ajustaremos los ejercicios a las máquinas de tu gimnasio.) Peso con el que acabes cada serie con 2 repeticiones en reserva.',
    bloques: [
      CALENT_HOMBRO,
      {
        titulo: 'Fuerza',
        ejercicios: [
          { n: 'Goblet squat o prensa', series: 3, reps: '12', desc: '90 s', nota: 'Baja controlado, rodillas en línea con los pies' },
          { n: 'Remo en máquina o polea baja', series: 3, reps: '12', desc: '90 s', nota: 'Saca pecho, junta escápulas' },
          { n: 'Press de pecho en máquina', series: 3, reps: '10', desc: '90 s', nota: 'Si molesta el hombro, agarre neutro y menos recorrido' },
          { n: 'Peso muerto rumano con mancuernas', series: 3, reps: '10', desc: '90 s', nota: 'Espalda neutra, cadera atrás' },
          { n: 'Plancha', series: 3, reps: '30 s', desc: '45 s', nota: 'Glúteo apretado, sin hundir la lumbar' }
        ]
      },
      {
        titulo: 'Brazos y hombros',
        ejercicios: [
          { n: 'Elevaciones laterales con mancuernas', series: 3, reps: '15', desc: '60 s', nota: 'Ligero y lento, hasta la altura del hombro, nunca por encima' },
          { n: 'Curl de bíceps con mancuernas', series: 3, reps: '12', desc: '60 s', nota: 'Codos quietos, baja en 2 s' },
          { n: 'Extensión de tríceps en polea', series: 3, reps: '12', desc: '60 s', nota: 'Codos pegados al cuerpo' },
          { n: 'Face pull en polea', series: 2, reps: '15', desc: '45 s', nota: 'Hombro posterior: equilibra y protege' }
        ]
      }
    ],
    tension: true,
    aviso: ''
  },
  gymA3: {
    nombre: 'Gimnasio · Fuerza A (progresión)',
    tipo: 'gym',
    duracion: 65,
    intro: 'Misma base que en diciembre, con una serie más. Cuando completes todas las series con buena técnica, sube un poco el peso.',
    bloques: [
      CALENT_HOMBRO,
      {
        titulo: 'Fuerza',
        ejercicios: [
          { n: 'Goblet squat o prensa', series: 4, reps: '10-12', desc: '90 s', nota: 'Sube peso cuando hagas 4×12' },
          { n: 'Remo en máquina o polea baja', series: 4, reps: '10-12', desc: '90 s', nota: '' },
          { n: 'Press de pecho en máquina', series: 3, reps: '10', desc: '90 s', nota: 'Agarre neutro si molesta el hombro' },
          { n: 'Peso muerto rumano con mancuernas', series: 3, reps: '10', desc: '90 s', nota: '' },
          { n: 'Paseo del granjero', series: 3, reps: '30 m', desc: '60 s', nota: 'Mancuernas pesadas, abdomen firme' },
          { n: 'Plancha', series: 3, reps: '40 s', desc: '45 s', nota: '' }
        ]
      },
      {
        titulo: 'Brazos y hombros',
        ejercicios: [
          { n: 'Elevaciones laterales con mancuernas', series: 4, reps: '15', desc: '60 s', nota: 'Ligero y lento, hasta la altura del hombro, nunca por encima' },
          { n: 'Curl de bíceps con mancuernas', series: 4, reps: '12', desc: '60 s', nota: 'Codos quietos, baja en 2 s' },
          { n: 'Extensión de tríceps en polea', series: 3, reps: '12', desc: '60 s', nota: 'Codos pegados al cuerpo' },
          { n: 'Face pull en polea', series: 2, reps: '15', desc: '45 s', nota: 'Hombro posterior: equilibra y protege' }
        ]
      }
    ],
    tension: true,
    aviso: ''
  },
  gymB: {
    nombre: 'Gimnasio · Fuerza B',
    tipo: 'gym',
    duracion: 65,
    intro: 'Complementa a la A: más pierna unilateral, espalda y core.',
    bloques: [
      CALENT_HOMBRO,
      {
        titulo: 'Fuerza',
        ejercicios: [
          { n: 'Zancadas con mancuernas', series: 3, reps: '10/pierna', desc: '90 s', nota: 'Paso largo, tronco recto' },
          { n: 'Jalón al pecho', series: 3, reps: '12', desc: '90 s', nota: 'Barra al pecho, nunca tras la nuca' },
          { n: 'Flexiones (inclinadas si hace falta)', series: 3, reps: 'máx − 2', desc: '90 s', nota: 'Manos en banco para empezar' },
          { n: 'Puente de glúteo / hip thrust', series: 3, reps: '12', desc: '60 s', nota: 'Pausa de 1 s arriba' },
          { n: 'Remo con mancuerna a una mano', series: 3, reps: '10/brazo', desc: '60 s', nota: '' },
          { n: 'Dead bug', series: 3, reps: '10/lado', desc: '45 s', nota: 'Lumbar pegada al suelo' },
          { n: 'Pallof press', series: 2, reps: '12/lado', desc: '45 s', nota: 'Antirrotación: core de verdad' }
        ]
      },
      {
        titulo: 'Brazos y hombros',
        ejercicios: [
          { n: 'Curl martillo', series: 3, reps: '12', desc: '60 s', nota: 'Agarre neutro, trabaja también el antebrazo' },
          { n: 'Fondos asistidos en máquina o press cerrado', series: 3, reps: '10', desc: '60 s', nota: 'Si molesta el hombro, cambia por tríceps en polea' },
          { n: 'Elevación lateral en polea', series: 3, reps: '15', desc: '45 s', nota: 'Una mano cada vez, controlado' },
          { n: 'Pájaros en máquina (deltoide posterior)', series: 3, reps: '15', desc: '45 s', nota: '' }
        ]
      }
    ],
    tension: true,
    aviso: ''
  },
  gymCorto: {
    nombre: 'Circuito corto (Navidad)',
    tipo: 'gym',
    duracion: 25,
    intro: 'Mantener el hábito con poco tiempo. 3 vueltas, 60 s de descanso entre vueltas. Se puede hacer en casa.',
    bloques: [
      {
        titulo: 'Circuito × 3 vueltas',
        ejercicios: [
          { n: 'Sentadilla (goblet o sin peso)', series: 3, reps: '15', desc: '—', nota: '' },
          { n: 'Remo (máquina, banda o mancuerna)', series: 3, reps: '12', desc: '—', nota: '' },
          { n: 'Flexiones inclinadas', series: 3, reps: '10', desc: '—', nota: '' },
          { n: 'Puente de glúteo', series: 3, reps: '15', desc: '—', nota: '' },
          { n: 'Plancha', series: 3, reps: '30 s', desc: '60 s', nota: 'Descanso al final de cada vuelta' }
        ]
      }
    ],
    tension: true,
    aviso: ''
  },
  piscinaSuave: {
    nombre: 'Piscina · Suave y técnica',
    tipo: 'piscina',
    hombro: true,
    duracion: 30,
    metros: 900,
    intro: 'Volver a coger sensaciones sin forzar el hombro. Ritmo cómodo: podrías hablar.',
    bloques: [
      {
        titulo: 'Sesión (~900 m)',
        ejercicios: [
          { n: 'Calentamiento braza / espalda', series: 1, reps: '200 m', desc: '30 s', nota: 'Muy suave' },
          { n: 'Crol técnico', series: 4, reps: '50 m', desc: '30 s', nota: 'Mano a la anchura del hombro, gira el cuerpo, respira a los dos lados' },
          { n: 'Mixto cómodo (crol/braza)', series: 1, reps: '400 m', desc: '30 s', nota: 'Si duele el hombro → braza o espalda' },
          { n: 'Vuelta a la calma espalda', series: 1, reps: '100 m', desc: '—', nota: '' }
        ]
      }
    ],
    aviso: ''
  },
  piscinaTecnica: {
    nombre: 'Piscina · Técnica + resistencia',
    tipo: 'piscina',
    hombro: true,
    duracion: 40,
    metros: 1200,
    intro: 'Mejorar el crol para que el hombro deje de sufrir y aguantar más.',
    bloques: [
      {
        titulo: 'Sesión (~1.200 m)',
        ejercicios: [
          { n: 'Calentamiento mixto', series: 1, reps: '200 m', desc: '30 s', nota: '' },
          { n: 'Crol con brazo alternado (catch-up)', series: 6, reps: '50 m', desc: '30 s', nota: 'Una mano espera a la otra delante' },
          { n: 'Crol ritmo cómodo', series: 4, reps: '100 m', desc: '30 s', nota: 'Respiración cada 3 brazadas' },
          { n: 'Pies con tabla', series: 4, reps: '50 m', desc: '30 s', nota: '' },
          { n: 'Vuelta a la calma espalda/braza', series: 1, reps: '100 m', desc: '—', nota: '' }
        ]
      }
    ],
    aviso: ''
  },
  piscinaLarga: {
    nombre: 'Piscina · Tirada continua',
    tipo: 'piscina',
    hombro: true,
    duracion: 45,
    metros: 1300,
    intro: 'Nadar seguido a ritmo cómodo. Es la sesión que más grasa quema sin castigar.',
    bloques: [
      {
        titulo: 'Sesión (~1.300 m)',
        ejercicios: [
          { n: 'Calentamiento', series: 1, reps: '200 m', desc: '30 s', nota: '' },
          { n: 'Continuo mixto sin parar', series: 1, reps: '1.000 m', desc: '—', nota: 'Si necesitas parar, para 20 s y sigue' },
          { n: 'Vuelta a la calma', series: 1, reps: '100 m', desc: '—', nota: '' }
        ]
      }
    ],
    aviso: ''
  },
  manana: {
    nombre: 'Rutina mañanera',
    tipo: 'manana',
    duracion: 10,
    intro: 'Nada más levantarte, antes del café. 1 vuelta mínimo; 2 si tienes tiempo. Sube 5 s la plancha cada semana.',
    bloques: [
      {
        titulo: 'Circuito (1-2 vueltas)',
        ejercicios: [
          { n: 'Rotación externa con banda (o brazos en W contra la pared)', series: 1, reps: '15', desc: '—', nota: 'Despierta el hombro' },
          { n: 'Sentadilla sin peso', series: 1, reps: '15', desc: '—', nota: '' },
          { n: 'Flexiones inclinadas (encimera o sofá)', series: 1, reps: '10-15', desc: '—', nota: 'Cuando hagas 15 fáciles, más bajas' },
          { n: 'Puente de glúteo', series: 1, reps: '15', desc: '—', nota: '' },
          { n: 'Bird dog', series: 1, reps: '8/lado', desc: '—', nota: '' },
          { n: 'Plancha', series: 1, reps: '30-45 s', desc: '—', nota: 'Respira normal, no aguantes el aire' }
        ]
      }
    ],
    aviso: ''
  },
  casaA: {
    nombre: 'Casa · Empuje y brazos + caminar',
    tipo: 'casa',
    duracion: 55,
    intro: 'Calistenia en casa (25 min) y caminar 30 min, antes o después. Con banda elástica, una silla y una mochila con peso.',
    bloques: [
      {
        titulo: 'Calistenia en casa',
        ejercicios: [
          { n: 'Flexiones (inclinadas si hace falta)', series: 4, reps: 'máx − 2', desc: '90 s', nota: 'Cuerpo en bloque, pecho a 1 puño del apoyo' },
          { n: 'Fondos en silla (tríceps)', series: 3, reps: '10', desc: '60 s', nota: 'Si molesta el hombro, baja menos' },
          { n: 'Elevaciones laterales con banda o botellas', series: 3, reps: '15', desc: '45 s', nota: 'Lento, hasta la altura del hombro' },
          { n: 'Curl de bíceps con banda o mochila', series: 3, reps: '12-15', desc: '45 s', nota: '' },
          { n: 'Patada de tríceps con banda', series: 3, reps: '15', desc: '45 s', nota: '' },
          { n: 'Plancha con toque de hombro', series: 3, reps: '10/lado', desc: '45 s', nota: 'Cadera quieta' }
        ]
      },
      {
        titulo: 'Caminar',
        ejercicios: [
          { n: 'Caminar a buen paso', series: 1, reps: '30 min', desc: '—', nota: 'Con el perro cuenta' }
        ]
      }
    ],
    tension: true,
    aviso: ''
  },
  casaB: {
    nombre: 'Casa · Tirón, piernas y core + caminar',
    tipo: 'casa',
    duracion: 60,
    intro: 'Calistenia en casa (30 min) y caminar 30 min. Si pones la barra, las dominadas entran aquí.',
    bloques: [
      {
        titulo: 'Calistenia en casa',
        ejercicios: [
          { n: 'Dominadas con banda o negativas (barra) · si no: remo bajo una mesa', series: 3, reps: '5-8', desc: '90 s', nota: 'Negativas: sube con salto, baja en 4 s' },
          { n: 'Remo con banda', series: 3, reps: '15', desc: '60 s', nota: 'Junta escápulas' },
          { n: 'Sentadilla búlgara (pie atrás en silla)', series: 3, reps: '10/pierna', desc: '60 s', nota: '' },
          { n: 'Puente de glúteo a una pierna', series: 3, reps: '10/lado', desc: '45 s', nota: '' },
          { n: 'Curl de bíceps con banda', series: 2, reps: '15', desc: '45 s', nota: '' },
          { n: 'Dead bug', series: 3, reps: '10/lado', desc: '30 s', nota: '' },
          { n: 'Plancha lateral', series: 2, reps: '25 s/lado', desc: '30 s', nota: '' }
        ]
      },
      {
        titulo: 'Caminar',
        ejercicios: [
          { n: 'Caminar a buen paso', series: 1, reps: '30 min', desc: '—', nota: '' }
        ]
      }
    ],
    tension: true,
    aviso: ''
  },
  minimo: {
    nombre: 'Día mínimo: 20 min andando',
    tipo: 'minimo',
    duracion: 20,
    intro: 'Hoy no hay sesión, pero no se rompe la cadena: rutina mañanera + 20 minutos andando y el día cuenta como cumplido.',
    bloques: [
      {
        titulo: 'Mínimo del día',
        ejercicios: [
          { n: 'Caminar a buen paso', series: 1, reps: '20 min', desc: '—', nota: 'Con el perro cuenta' }
        ]
      }
    ],
    aviso: ''
  },
  caminar40: {
    nombre: 'Caminar 40 min',
    tipo: 'caminar',
    duracion: 40,
    intro: 'A buen paso: que respires más fuerte, pero puedas hablar. Con el perro cuenta.',
    bloques: [],
    aviso: ''
  },
  caminar60: {
    nombre: 'Caminata larga 60 min',
    tipo: 'caminar',
    duracion: 60,
    intro: 'Paseo largo a ritmo vivo. Si hay cuestas, mejor.',
    bloques: [],
    aviso: ''
  },
  caminar60core: {
    nombre: 'Caminar 50 min + core',
    tipo: 'caminar',
    duracion: 65,
    intro: 'Caminata a buen paso y, al volver, 10 minutos de core en casa.',
    bloques: [
      {
        titulo: 'Core en casa (2 vueltas)',
        ejercicios: [
          { n: 'Dead bug', series: 2, reps: '10/lado', desc: '30 s', nota: '' },
          { n: 'Bird dog', series: 2, reps: '10/lado', desc: '30 s', nota: '' },
          { n: 'Plancha lateral', series: 2, reps: '25 s/lado', desc: '30 s', nota: '' },
          { n: 'Plancha', series: 2, reps: '40 s', desc: '30 s', nota: '' }
        ]
      }
    ],
    aviso: ''
  },
  caminarFiesta: {
    nombre: 'Día especial · Caminata y a disfrutar',
    tipo: 'caminar',
    duracion: 45,
    intro: 'Día de comida especial. Si puedes, 30-45 minutos andando antes o después, y a la mesa con cabeza y sin culpa.',
    bloques: [],
    aviso: ''
  },
  descanso: {
    nombre: 'Descanso',
    tipo: 'descanso',
    duracion: 10,
    intro: 'Descanso de verdad. Opcional: 10 min de movilidad.',
    bloques: [
      {
        titulo: 'Movilidad opcional',
        ejercicios: [
          { n: 'Rotación externa con banda', series: 2, reps: '15', desc: '30 s', nota: '' },
          { n: 'Gato-camello', series: 2, reps: '10', desc: '—', nota: '' },
          { n: 'Estiramiento de pectoral en pared', series: 2, reps: '30 s/lado', desc: '—', nota: '' }
        ]
      }
    ],
    aviso: ''
  }
};

/* ---------------- MENÚS ---------------- */
// Menú base (~1.850-1.950 kcal, ~135-150 g proteína). En Fase 1 el margen hasta 2.300 kcal es para las cervezas de los días que tocan.
// Índice = día de la semana (0 = domingo).

const DESAYUNOS = {
  A: { plato: 'Café con leche desnatada + tostada integral con tomate y 40 g de jamón serrano', kcal: 320, prot: 22 },
  B: { plato: 'Café con leche desnatada + 2 huevos revueltos + 1 tostada', kcal: 380, prot: 24 },
  C: { plato: 'Café + skyr o yogur griego 0% (250 g) + 30 g de avena + fruta', kcal: 340, prot: 28 }
};

const MENU_SEMANA = {
  1: { des: 'A', comida: { plato: 'Lentejas con verduras (sin chorizo), 1 plato + ensalada con 1 lata de atún', kcal: 680, prot: 48 },
       cena: { plato: 'Tortilla francesa de 2 huevos + 50 g de jamón + ensalada', kcal: 400, prot: 33 } },
  2: { des: 'B', comida: { plato: 'Pollo a la plancha o asado (200 g) + patata asada mediana + ensalada', kcal: 620, prot: 52 },
       cena: { plato: 'Salmón a la plancha (150 g) + verduras salteadas', kcal: 450, prot: 32 } },
  3: { des: 'C', comida: { plato: 'Judías blancas estofadas con verduras (1 plato) + merluza a la plancha (150 g)', kcal: 650, prot: 45 },
       cena: { plato: 'Revuelto de gambas y setas (2 huevos + 100 g gambas) + tomate aliñado', kcal: 380, prot: 35 } },
  4: { des: 'A', comida: { plato: 'Pasta integral (80 g en crudo) con atún, tomate y verduras', kcal: 620, prot: 38 },
       cena: { plato: 'Consomé + pechuga de pavo a la plancha (150 g) + verduras', kcal: 360, prot: 42 } },
  5: { des: 'B', comida: { plato: 'Cocido: sopa + 1 cazo de garbanzos + pollo y ternera magra (sin tocino, chorizo ni morcilla)', kcal: 700, prot: 45 },
       cena: { plato: 'Tapas a la plancha: pulpo, gambas o calamar + pimientos asados (nada de fritos ni pan)', kcal: 450, prot: 35 } },
  6: { des: 'C', comida: { plato: 'Higaditos encebollados (150 g) + arroz (60 g en crudo) + ensalada', kcal: 600, prot: 40 },
       cena: { plato: 'Ensalada de atún, huevo cocido y garbanzos', kcal: 450, prot: 35 } },
  0: { des: 'A', comida: { plato: 'Asado (pollo o cordero magro, 150 g sin piel ni grasa) + verduras al horno', kcal: 650, prot: 42 },
       cena: { plato: 'Consomé + tortilla francesa de 2 huevos o queso fresco batido con fruta', kcal: 320, prot: 25 } }
};

// Trucos para subir la proteína sin cambiar lo que se cocina en casa (se muestran bajo cada comida)
const EXTRAS_PROTEINA = {
  'Desayuno': '+ loncha gruesa de pavo o jamón, o un yogur griego (+8-10 g)',
  'Media mañana': 'Cambia las nueces por jamón, cecina o un huevo cocido (+6-10 g)',
  'Comida': 'Doble de segundo y menos pan, o una ensaladita con una lata de atún (+15-20 g)',
  'Merienda': 'Que no falte: es la que más suma (25 g)',
  'Cena': '3 huevos en vez de 2, o claras de bote en la tortilla (+6-10 g)',
  'Picoteo': 'Jamón, mojama, berberechos, gambas o pulpo en vez de fuet o patatas (+5-10 g)'
};

const TRUCOS_PROTEINA = [
  { t: 'Merienda fija: skyr o queso batido 0% (250 g)', g: '+25 g' },
  { t: 'Desayuno: + loncha de pavo/jamón o yogur griego', g: '+8-10 g' },
  { t: 'Comida: doble de segundo o + lata de atún', g: '+15-20 g' },
  { t: 'Cena: 3 huevos o + claras de bote', g: '+6-10 g' },
  { t: 'Picoteo: jamón, mojama, berberechos, gambas, pulpo', g: '+5-10 g' }
];

const SNACKS = [
  { momento: 'Media mañana', plato: 'Fruta + 20 g de nueces', kcal: 200, prot: 5 },
  { momento: 'Merienda', plato: 'Skyr o queso fresco batido 0% (250 g) + fruta', kcal: 220, prot: 25 }
];

const REGLAS_DIA_ESPECIAL = [
  'Desayuna normal y no llegues a la comida en ayunas: luego se come el doble.',
  'Entrantes: elige 2-3 cosas que de verdad te gusten en vez de picar de todo.',
  'Proteína primero (marisco, carne, pescado), pan y fritos después.',
  'Un vaso de agua entre copa y copa.',
  'Al día siguiente: comida normal del plan, sin compensar con ayuno.'
];

/* ---------------- LISTA DE LA COMPRA ---------------- */
// Cantidades para 1 persona y 1 semana del menú base (Fase 3 · enero).

const SHOPPING_LIST = [
  { cat: 'Carnicería y charcutería', items: [
    'Pollo (pechuga o contramuslo sin piel) · 600 g',
    'Pechuga de pavo en filetes · 300 g',
    'Ternera magra para el cocido · 200 g',
    'Cordero magro o pollo para el asado · 300 g',
    'Higaditos (pollo o cordero) · 150 g',
    'Jamón serrano en lonchas · 200 g',
    'Pavo o jamón cocido en lonchas gruesas · 200 g (desayunos)'
  ] },
  { cat: 'Pescadería', items: [
    'Salmón · 150 g',
    'Merluza · 150 g',
    'Gambas peladas · 250 g',
    'Pulpo cocido o calamar · 150 g'
  ] },
  { cat: 'Huevos y lácteos', items: [
    'Huevos · 1 docena',
    'Leche desnatada · 2 L',
    'Skyr o yogur griego 0% · 1 kg',
    'Queso fresco batido 0% · 1,5 kg',
    'Claras de huevo pasteurizadas · 1 brik (tortillas y revueltos)'
  ] },
  { cat: 'Legumbres y despensa', items: [
    'Lentejas (secas 100 g o 1 bote)',
    'Judías blancas · 1 bote',
    'Garbanzos · 2 botes',
    'Pasta integral · 500 g (dura varias semanas)',
    'Arroz · 1 kg (dura varias semanas)',
    'Copos de avena · 500 g',
    'Pan integral · 1 hogaza (congela en rebanadas)',
    'Atún al natural · 6 latas',
    'Berberechos o mejillones al natural · 2 latas (picoteo)',
    'Tomate triturado · 1 bote',
    'Consomé · 2 briks',
    'Nueces · 150 g',
    'Aceite de oliva virgen extra (si queda poco)'
  ] },
  { cat: 'Fruta y verdura', items: [
    'Fruta variada · 14 piezas (2 al día)',
    'Tomates · 6',
    'Lechuga o mezcla de ensalada · 3 bolsas',
    'Cebollas · 3',
    'Pimientos rojos · 3',
    'Setas o champiñones · 200 g',
    'Calabacín · 2',
    'Zanahorias · 4',
    'Berenjena · 1',
    'Patatas medianas · 2',
    'Limones · 2 y ajos'
  ] },
  { cat: 'Bebida', items: [
    'Cerveza 0,0 · pack de 6 (para los días sin alcohol)',
    'Agua con gas o infusiones (para la hora de las cañas)'
  ] }
];

/* ---------------- CÓMO SE HACE ---------------- */
// Se busca por palabras clave dentro del nombre del ejercicio (de más concreto a más general).

const HOWTO = [
  ['rotación externa', 'Banda atada a la altura del codo. Codo pegado al costado, doblado a 90°. Gira el antebrazo hacia fuera sin despegar el codo y vuelve despacio. Sin banda: espalda en la pared, brazos en W, desliza hacia arriba y abajo.'],
  ['face pull', 'Polea o banda a la altura de la cara, agarre con cuerda. Tira hacia la frente abriendo los codos hacia fuera y arriba, aprieta las escápulas 1 s y vuelve controlado.'],
  ['goblet', 'Mancuerna sujeta en vertical contra el pecho. Pies a la anchura de hombros, baja sentándote entre las piernas con la espalda recta hasta que los muslos queden paralelos al suelo. Empuja con los talones.'],
  ['prensa', 'Espalda y cadera bien apoyadas. Pies a la anchura de hombros en el centro de la plataforma. Baja hasta 90° de rodilla sin que se despegue la lumbar, y empuja sin bloquear del todo las rodillas.'],
  ['remo en máquina', 'Pecho apoyado o espalda recta. Tira de los codos hacia atrás pegados al cuerpo, junta las escápulas 1 s y estira los brazos despacio sin encorvarte.'],
  ['press de pecho', 'Asiento a la altura que deje las asas a media altura del pecho. Escápulas juntas y pegadas al respaldo. Empuja soltando el aire y vuelve en 2 s. Si molesta el hombro, no bajes tanto.'],
  ['peso muerto rumano', 'Mancuernas delante de los muslos, rodillas un poco flexionadas. Lleva la cadera hacia atrás como si cerraras una puerta con el culo, mancuernas rozando las piernas, hasta notar estirar la parte de atrás del muslo. Sube apretando glúteo. Espalda siempre recta.'],
  ['plancha con toque', 'En plancha con brazos estirados y pies algo separados. Toca el hombro contrario con una mano sin que la cadera se balancee. Alterna.'],
  ['plancha lateral', 'De lado, apoyado en el antebrazo (codo bajo el hombro) y en los pies o las rodillas. Sube la cadera hasta formar una línea recta y aguanta respirando.'],
  ['plancha', 'Antebrazos en el suelo, codos bajo los hombros. Cuerpo en línea recta de cabeza a talones: aprieta glúteo y abdomen como si te fueran a dar un golpe. Que no se hunda la lumbar. Respira normal.'],
  ['elevación lateral en polea', 'Polea baja, agarre con la mano contraria al lado de la máquina. Sube el brazo hacia el lado, codo ligeramente doblado, hasta la altura del hombro. Baja en 2-3 s.'],
  ['elevaciones laterales', 'De pie, mancuernas (o banda pisada, o botellas) a los lados. Sube los brazos hacia los lados con el codo un poco doblado, como si sirvieras agua, hasta la altura del hombro, nunca más. Baja lento. Peso ligero.'],
  ['curl martillo', 'Mancuernas con agarre neutro (palmas mirándose). Sube doblando el codo sin moverlo de su sitio y baja en 2 s.'],
  ['curl', 'Codos pegados al cuerpo y quietos. Sube doblando el codo hasta arriba, aprieta el bíceps y baja en 2 s sin balancear el cuerpo. Con banda: písala con los dos pies. Con mochila: cógela del asa.'],
  ['extensión de tríceps', 'Polea alta con cuerda o barra. Codos pegados al costado; estira los brazos hacia abajo del todo y vuelve hasta 90° sin que los codos se muevan hacia delante.'],
  ['patada de tríceps', 'Inclinado hacia delante con la espalda recta, codo pegado al cuerpo y doblado a 90°. Estira el brazo hacia atrás contra la banda y vuelve despacio.'],
  ['fondos en silla', 'Manos en el borde de una silla estable, dedos hacia delante, piernas dobladas. Baja doblando los codos hacia atrás hasta unos 90° y sube. Cuanto más estiradas las piernas, más difícil. Si molesta el hombro, baja menos.'],
  ['fondos asistidos', 'En la máquina de fondos asistidos, el contrapeso te ayuda. Tronco algo inclinado, baja hasta que los codos formen 90° y sube sin bloquear. Si molesta el hombro, cambia por tríceps en polea.'],
  ['pájaros', 'Máquina de contractora inversa (pec deck al revés), pecho contra el respaldo. Abre los brazos hacia atrás con los codos ligeramente doblados, junta escápulas y vuelve lento.'],
  ['paseo del granjero', 'Una mancuerna pesada en cada mano, hombros atrás, abdomen firme. Camina con pasos cortos y erguido, sin que las mancuernas se balanceen.'],
  ['zancadas', 'Da un paso largo adelante y baja hasta que la rodilla de atrás casi toque el suelo. Tronco recto, rodilla de delante en la línea del pie. Empuja con el talón de delante para volver.'],
  ['búlgara', 'Empeine del pie de atrás apoyado en una silla. Pie de delante adelantado. Baja recto hasta que el muslo de delante quede casi paralelo al suelo y sube empujando con el talón.'],
  ['jalón', 'Muslos sujetos bajo el rodillo, agarre algo más ancho que los hombros. Saca pecho y tira de la barra hasta la parte alta del pecho llevando los codos hacia abajo. Nunca detrás de la nuca.'],
  ['dominadas', 'Con banda: pasa la banda por la barra y apoya rodilla o pie en ella. Negativas: sube con un salto o una silla hasta tener la barbilla sobre la barra y baja lo más lento que puedas (4 s). Sin barra: túmbate bajo una mesa robusta, agárrate al borde y tira del pecho hacia ella.'],
  ['remo con mancuerna', 'Rodilla y mano del mismo lado en un banco, espalda recta y paralela al suelo. Tira de la mancuerna hacia la cadera con el codo pegado y baja estirando.'],
  ['remo con banda', 'Sentado con las piernas estiradas y la banda en los pies (o atada a una puerta). Tira de los codos hacia atrás, junta escápulas y vuelve despacio.'],
  ['remo', 'Tira llevando los codos hacia atrás pegados al cuerpo, junta las escápulas y vuelve controlado sin encorvar la espalda.'],
  ['flexiones', 'Manos algo más abiertas que los hombros, cuerpo recto como una tabla. Baja el pecho hacia el apoyo con los codos a unos 45° del cuerpo (no abiertos en cruz) y empuja. Inclinadas: manos en encimera, sofá o banco; cuanto más bajo, más difícil.'],
  ['puente de glúteo a una pierna', 'Tumbado boca arriba, un pie en el suelo y la otra pierna estirada al aire. Sube la cadera empujando con el talón hasta formar una línea recta y baja despacio.'],
  ['puente de glúteo', 'Boca arriba, rodillas dobladas, pies a la anchura de la cadera. Sube la cadera empujando con los talones, aprieta glúteo 1 s arriba y baja. Hip thrust: igual, con la espalda alta apoyada en un banco y peso sobre la cadera.'],
  ['dead bug', 'Boca arriba, brazos al techo, rodillas dobladas a 90° en el aire. Pega la lumbar al suelo. Estira a la vez el brazo y la pierna contrarios sin despegar la lumbar y vuelve. Alterna.'],
  ['bird dog', 'A cuatro patas, manos bajo los hombros y rodillas bajo la cadera. Estira a la vez el brazo y la pierna contrarios hasta quedar en línea, aguanta 2 s sin girar la cadera y vuelve.'],
  ['pallof', 'De lado a una polea o banda a la altura del pecho. Agarre con las dos manos pegadas al esternón; estira los brazos al frente aguantando que no te gire, 2 s, y vuelve.'],
  ['sentadilla', 'Pies a la anchura de hombros, puntas un poco abiertas. Baja llevando la cadera atrás y abajo, pecho arriba, rodillas en la línea de los pies, hasta donde mantengas la espalda recta. Sube empujando con los talones.'],
  ['gato-camello', 'A cuatro patas. Redondea la espalda hacia el techo metiendo la barbilla y luego húndela suavemente sacando pecho. Lento y con la respiración.'],
  ['pectoral en pared', 'Antebrazo apoyado en el marco de una puerta a la altura del hombro. Gira el cuerpo hacia el lado contrario hasta notar estirar el pecho. Sin rebotes.'],
  ['catch-up', 'Crol en el que una mano espera estirada delante hasta que llega la otra. Obliga a alargar la brazada y a rotar el cuerpo: muy bueno para el hombro.'],
  ['crol', 'Mano entra al agua a la anchura del hombro (no cruces por delante de la cabeza), estira, tira hacia la cadera y saca el codo alto. Gira el cuerpo hacia el lado de cada brazada y respira a los dos lados (cada 3 brazadas).'],
  ['pies con tabla', 'Tabla agarrada con los brazos estirados. Patada desde la cadera con las piernas casi estiradas y los tobillos sueltos; que salpique poco.'],
  ['braza', 'Brazada corta delante del pecho, patada de rana con los pies hacia fuera y desliza 1 s con el cuerpo estirado. Si te duele la espalda, mete la cabeza en el agua al deslizar.'],
  ['espalda', 'Boca arriba, cadera alta, mirando al techo. Brazo estirado entra por detrás de la cabeza a la anchura del hombro. Patada continua y suave.'],
  ['caminar', 'A buen paso: respiras más fuerte pero puedes hablar. Brazos activos. Si hay cuestas, mejor.'],
  ['bici o elíptica', 'Resistencia baja, ritmo cómodo. Solo para entrar en calor.']
];

function howTo(nombre) {
  const n = nombre.toLowerCase();
  const hit = HOWTO.find(([k]) => n.includes(k));
  return {
    texto: hit ? hit[1] : '',
    video: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(nombre.replace(/\(.*?\)/g, '').split(' · ')[0].trim() + ' técnica correcta')
  };
}

/* ---------------- CUPO DE ALCOHOL ---------------- */
// Bajada progresiva semana a semana (clave = lunes de la semana). Si una semana no está, se usa el de su fase.
// Los días especiales (comida de empresa, Navidad) no cuentan para el cupo.

const CUPOS = {
  '2026-12-07': { cupo: 20, secosMin: 1 }, // empieza el miércoles 9
  '2026-12-14': { cupo: 28, secosMin: 1 },
  '2026-12-21': { cupo: 26, secosMin: 1 },
  '2026-12-28': { cupo: 24, secosMin: 1 },
  '2027-01-04': { cupo: 22, secosMin: 2 },
  '2027-01-11': { cupo: 20, secosMin: 2 },
  '2027-01-18': { cupo: 18, secosMin: 2 },
  '2027-01-25': { cupo: 16, secosMin: 2 },
  '2027-02-01': { cupo: 14, secosMin: 2 },
  '2027-02-08': { cupo: 12, secosMin: 2 }
};

/* ---------------- FASES ---------------- */

const PHASES = [
  {
    id: 'f1',
    nombre: 'Fase 1 · Arranque',
    desde: '2026-12-09',
    hasta: '2026-12-22',
    objetivo: 'Empezar sin agobios: rutina mañanera diaria, 3 sesiones a la semana donde quieras (casa, piscina o gimnasio) y un cupo semanal de bebidas que repartes tú y que baja poco a poco, con al menos 1 día seco.',
    kcal: 2300,
    prot: 140,
    sesionesSemana: 3,
    opciones: {
      A: { casa: 'casaA', piscina: 'piscinaSuave', gym: 'gymA' },
      B: { casa: 'casaB', piscina: 'piscinaSuave', gym: 'gymB' }
    },
    // Cupo semanal de bebidas con alcohol (tú las repartes). Semana del 7: arranca el miércoles 9
    cupoSemana: 28,
    secosMin: 1,
    maxDia: 6,
    diasEspeciales: ['2026-12-18'],
    notaMenu: 'Todavía sin dieta estricta: sigue el menú como guía. El margen hasta tu objetivo es para las bebidas de los días que tocan.'
  },
  {
    id: 'f2',
    nombre: 'Fase 2 · Navidad con cabeza',
    desde: '2026-12-23',
    hasta: '2027-01-06',
    objetivo: 'Disfrutar los días fuertes sin perder el hábito. Objetivo: salir de Navidad con +1 kg como mucho.',
    kcal: 2500,
    prot: 140,
    sesionesSemana: 2,
    opciones: {
      A: { casa: 'casaA', piscina: 'piscinaSuave', gym: 'gymCorto' },
      B: { casa: 'casaB', piscina: 'piscinaSuave', gym: 'gymCorto' }
    },
    cupoSemana: 24, // los días especiales no cuentan para el cupo
    secosMin: 1,
    maxDia: 6,
    diasEspeciales: ['2026-12-24', '2026-12-25', '2026-12-31', '2027-01-01', '2027-01-05', '2027-01-06'],
    notaMenu: 'Días normales: menú del plan. Días especiales: disfruta con las reglas de abajo.'
  },
  {
    id: 'f3',
    nombre: 'Fase 3 · Dieta & Disciplina',
    desde: '2027-01-07',
    hasta: '2027-04-04',
    objetivo: '12 semanas de déficit moderado con mucha proteína y 3 sesiones a la semana (casa, piscina o gimnasio). Medimos por la cintura.',
    kcal: 1950,
    prot: 150,
    sesionesSemana: 3,
    opciones: {
      A: { casa: 'casaA', piscina: 'piscinaTecnica', gym: 'gymA3' },
      B: { casa: 'casaB', piscina: 'piscinaLarga', gym: 'gymB' }
    },
    cupoSemana: 12,
    secosMin: 2,
    maxDia: 5,
    notaMenu: 'Déficit de unos 500 kcal al día. Las bebidas del fin de semana cuentan dentro del objetivo.'
  },
  {
    id: 'f4',
    nombre: 'Mantenimiento',
    desde: '2027-04-05',
    hasta: '2099-12-31',
    objetivo: 'Mantener lo conseguido y seguir fuerte.',
    kcal: 2250,
    prot: 140,
    sesionesSemana: 3,
    opciones: {
      A: { casa: 'casaA', piscina: 'piscinaTecnica', gym: 'gymA3' },
      B: { casa: 'casaB', piscina: 'piscinaLarga', gym: 'gymB' }
    },
    cupoSemana: 10,
    secosMin: 3,
    maxDia: 4,
    notaMenu: 'Vuelta a mantenimiento: algo más de margen, mismos hábitos.'
  }
];

const MENU_BASE_KCAL = 1950;

/* ---------------- EJERCICIO REAL ----------------
   El objetivo del día es la base SIN deporte; lo que hagas se suma ese día.
   Kcal NETAS (por encima de lo que gastarías en reposo): (MET − 1) × kg × horas,
   o por distancia cuando la hay (más fiable). Solo se suma un % (las estimaciones se pasan). */

const EJERCICIO = {
  margenFijo: 200,     // lo que los objetivos fijos de cada fase daban ya por hecho de actividad
  factorActividad: 1.25, // objetivo calculado: vida normal sin deporte (antes 1,45 con deporte incluido)
  pctSumar: 0.75,      // % de las kcal de ejercicio que se suma al objetivo
  kcalKgKm: { caminar: 0.5, caminarRapido: 0.6, correr: 0.95, nadar: 2.5 },
  zancadaPorCm: 0.43   // longitud del paso ≈ 0,43 × altura (1,80 m → 77 cm)
};

const ACTIVIDADES = {
  pasos:         { label: 'Pasos del día (podómetro)', icon: '👣', met: 3.5, porKm: 'caminar', porPasos: true },
  caminar:       { label: 'Caminar', icon: '🚶', met: 3.5, porKm: 'caminar' },
  caminarRapido: { label: 'Caminar rápido / cuestas', icon: '🥾', met: 4.5, porKm: 'caminarRapido' },
  correr:        { label: 'Correr', icon: '🏃', met: 8.5, porKm: 'correr' },
  nadar:         { label: 'Nadar', icon: '🏊', met: 6.5, porKm: 'nadar' },
  bici:          { label: 'Bici', icon: '🚴', met: 6.5 },
  calistenia:    { label: 'Calistenia / casa', icon: '🤸', met: 4.5 },
  pesas:         { label: 'Gimnasio / pesas', icon: '🏋️', met: 5 },
  deporte:       { label: 'Pádel / otro deporte', icon: '🎾', met: 6.5 },
  otro:          { label: 'Otro (kcal a mano)', icon: '✍️', met: 0 }
};

// Equivalencia de las sesiones del plan
const SESION_A_ACTIVIDAD = { gym: 'pesas', casa: 'calistenia', piscina: 'nadar', caminar: 'caminarRapido', minimo: 'caminar' };

// kcal netas de una actividad. km para caminar/correr, metros para nadar (si los hay mandan sobre los minutos)
function kmDePasos(pasos, alturaM) {
  return Math.round(((pasos || 0) * EJERCICIO.zancadaPorCm * (alturaM || 1.75)) / 10) / 100;
}

function kcalNetas(tipo, { minutos = 0, km = 0, metros = 0, kcal = 0 } = {}, kg = 85) {
  const a = ACTIVIDADES[tipo];
  if (!a) return 0;
  if (tipo === 'otro') return Math.round(kcal || 0);
  const dist = a.porKm === 'nadar' ? (metros || 0) / 1000 : (km || 0);
  if (a.porKm && dist > 0) return Math.round(EJERCICIO.kcalKgKm[a.porKm] * kg * dist);
  return Math.round((a.met - 1) * kg * ((minutos || 0) / 60));
}

const Plan = {
  profile: null,
  menus: {}, // menús importados de MacCibo: { 'lunes YYYY-MM-DD': { '0c': {t, a, kcal, prot}, ... } }
  eleccion: {}, // { 'YYYY-MM-DD': 'casa' | 'piscina' | 'gym' | 'minimo' }  (por defecto casa)
  focos: {},    // { 'YYYY-MM-DD': 'A' | 'B' }  lo calcula la app alternando según lo que vas haciendo

  LUGARES: {
    casa: { label: 'Casa', icon: '🏠' },
    piscina: { label: 'Piscina', icon: '🏊' },
    gym: { label: 'Gimnasio', icon: '🏋️' },
    minimo: { label: 'Mínimo', icon: '🚶' }
  },

  mondayOf(dateStr) {
    return addDays(dateStr, -((parseLocalDate(dateStr).getDay() + 6) % 7));
  },

  lugarFor(dateStr) {
    return this.eleccion[dateStr] || 'casa';
  },

  focoFor(dateStr) {
    return this.focos[dateStr] || 'A';
  },

  // Cupo semanal: lo marca la fase del lunes de esa semana
  weekCupo(dateStr) {
    const mon = this.mondayOf(dateStr);
    const ph = this.phaseFor(mon < PHASES[0].desde ? PHASES[0].desde : mon);
    const c = CUPOS[mon];
    return { cupo: c ? c.cupo : ph.cupoSemana, secosMin: c ? c.secosMin : ph.secosMin, maxDia: ph.maxDia, bonusMax: 3 };
  },

  sessionIdFor(phase, dateStr, lugar = this.lugarFor(dateStr)) {
    if (lugar === 'minimo') return 'minimo';
    return phase.opciones[this.focoFor(dateStr)][lugar];
  },

  phaseFor(dateStr) {
    if (dateStr < PHASES[0].desde) return { ...PHASES[0], previa: true };
    return PHASES.find((p) => dateStr >= p.desde && dateStr <= p.hasta) || PHASES[PHASES.length - 1];
  },

  // Objetivos de kcal/proteína: fijos (plan de Oscar) o calculados por persona (Mifflin-St Jeor).
  // kcal = con actividad media (para escalar menús); kcalBase = día sin deporte (lo que usa el día a día)
  targets(phase) {
    const p = this.profile;
    if (!p || p.objetivosFijos || !p.edad || !p.pesoInicial || !p.altura) {
      return { kcal: phase.kcal, kcalBase: phase.kcal - EJERCICIO.margenFijo, prot: phase.prot };
    }
    const bmr = 10 * p.pesoInicial + 6.25 * p.altura * 100 - 5 * p.edad + (p.sexo === 'm' ? -161 : 5);
    const tdee = bmr * 1.45;
    const factor = { f1: 0.92, f2: 1, f3: 0.8, f4: 0.95 }[phase.id] ?? 1; // déficit máx. 20 %
    const min = p.sexo === 'm' ? 1500 : 1700;
    const kcal = Math.max(min, Math.round((tdee * factor) / 50) * 50);
    const kcalBase = Math.max(min, Math.round((bmr * EJERCICIO.factorActividad * factor) / 50) * 50);
    const prot = Math.round((1.8 * (p.pesoObjetivo || p.pesoInicial)) / 5) * 5;
    return { kcal, kcalBase, prot };
  },

  // Factor para escalar las raciones del menú base (pensado para ~1.950 kcal)
  portionFactor() {
    const p = this.profile;
    if (!p || p.objetivosFijos) return 1;
    const f3 = PHASES.find((x) => x.id === 'f3');
    const f = this.targets(f3).kcal / MENU_BASE_KCAL;
    return Math.round(Math.max(0.65, Math.min(1.3, f)) * 20) / 20;
  },

  isEspecial(dateStr) {
    const p = this.phaseFor(dateStr);
    return !!(p.diasEspeciales && p.diasEspeciales.includes(dateStr));
  },

  dayPlan(dateStr = localDateStr()) {
    const phase = this.phaseFor(dateStr);
    const dow = parseLocalDate(dateStr).getDay();
    const especial = this.isEspecial(dateStr);
    const lugar = this.lugarFor(dateStr);
    const foco = this.focoFor(dateStr);
    const sessionId = especial ? 'caminarFiesta' : this.sessionIdFor(phase, dateStr, lugar);
    const session = SESSIONS[sessionId];
    const opciones = especial ? null : Object.fromEntries(
      Object.keys(this.LUGARES).map((l) => [l, SESSIONS[this.sessionIdFor(phase, dateStr, l)]])
    );
    const limiteAlcohol = especial ? null : phase.maxDia; // máximo por día; el control real es el cupo semanal
    const { kcalBase: kcal, prot } = this.targets(phase);
    const f = this.portionFactor();
    const scale = (c) => (f === 1 ? c : { ...c, kcal: Math.round(c.kcal * f / 10) * 10, prot: Math.round(c.prot * f) });
    const m = MENU_SEMANA[dow];
    const comidas = especial ? [] : [
      { momento: 'Desayuno', ...DESAYUNOS[m.des] },
      SNACKS[0],
      { momento: 'Comida', ...m.comida },
      SNACKS[1],
      { momento: 'Cena', ...m.cena }
    ].map(scale).map((c) => ({ ...c, extra: EXTRAS_PROTEINA[c.momento] || '' }));
    // Menú propio hecho en MacCibo: sustituye comida y cena del menú genérico
    const mm = this.menus[this.mondayOf(dateStr)];
    const mi = (dow + 6) % 7;
    if (mm && !especial) {
      [['c', 'Comida', 2], ['n', 'Cena', 4]].forEach(([k, momento, pos]) => {
        const x = mm[mi + k];
        if (!x) return;
        comidas[pos] = {
          momento,
          plato: x.a ? `${x.a} (${x.t})` : x.t,
          kcal: x.kcal ?? null,
          prot: x.prot ?? null,
          extra: x.kcal ? EXTRAS_PROTEINA[momento] : 'Plato libre: al marcarlo, pon las kcal a mano',
          maccibo: true
        };
      });
    }
    const p = this.profile || {};
    const avisos = [];
    if (session.aviso) avisos.push(session.aviso);
    if (session.tension && p.avisoTension) avisos.push(NOTA_TENSION);
    if (session.hombro && p.avisoHombro) avisos.push(NOTA_HOMBRO_PISCINA);
    return {
      date: dateStr,
      dow,
      diaNombre: DIAS[dow],
      phase,
      especial,
      sessionId,
      session,
      lugar,
      foco,
      opciones,
      sesionesSemana: phase.sesionesSemana,
      manana: SESSIONS.manana,
      avisos,
      limiteAlcohol,
      comidas,
      factorRaciones: f,
      reglas: especial ? REGLAS_DIA_ESPECIAL : [],
      kcal,
      prot
    };
  },

  weekPlan(fromStr = localDateStr()) {
    const d = parseLocalDate(fromStr);
    const offset = (d.getDay() + 6) % 7; // lunes = 0
    const monday = addDays(fromStr, -offset);
    return Array.from({ length: 7 }, (_, i) => this.dayPlan(addDays(monday, i)));
  },

  phaseProgress(dateStr = localDateStr()) {
    const p = this.phaseFor(dateStr);
    if (p.previa) return { dia: 0, total: 0 };
    const total = Math.round((parseLocalDate(p.hasta) - parseLocalDate(p.desde)) / 86400000) + 1;
    const dia = Math.round((parseLocalDate(dateStr) - parseLocalDate(p.desde)) / 86400000) + 1;
    return { dia, total: total > 400 ? 0 : total };
  },

  SESSIONS,
  PHASES,
  EJERCICIO,
  ACTIVIDADES,
  SESION_A_ACTIVIDAD,
  kcalNetas,
  kmDePasos,
  SHOPPING_LIST,
  howTo,
  MENU_SEMANA,
  DESAYUNOS,
  SNACKS,
  TRUCOS_PROTEINA,
  EXTRAS_PROTEINA,
  DRINKS,
  DIAS
};

window.Plan = Plan;
window.localDateStr = localDateStr;
window.addDays = addDays;
window.parseLocalDate = parseLocalDate;
