/**
 * Coach IA — Proxy seguro hacia la API de Anthropic para Oscar Fit 78.
 *
 * Este Worker es el ÚNICO lugar donde vive tu API key.
 * La PWA le manda: mensaje + contexto real (perfil, fase, comidas, entrenos…)
 * + historial + (opcional) una foto. El plan vive en la app (js/plan.js),
 * así que cambiar el plan NO requiere volver a desplegar el Worker.
 */

const ANTHROPIC_VERSION = '2023-06-01';
const MODEL = 'claude-sonnet-5-5';
const MAX_IMAGE_BYTES = 4_500_000; // base64 ~ 3,3 MB de imagen real

function corsHeaders(origin, allowedOrigin) {
  const allow = allowedOrigin === '*' ? '*' : (origin === allowedOrigin ? origin : allowedOrigin);
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function json(body, status, cors) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...cors },
  });
}

function buildSystemPrompt(context) {
  return `Eres el "Coach IA" de Oscar Fit 78, una app personal de entrenamiento y nutrición. La usa la persona indicada en PERFIL (cada móvil tiene sus propios datos).

Datos reales de la persona, generados por la app (fuente de verdad, úsalos siempre):
${context}

Cómo trabajas:
- Español, tono directo y pragmático, sin relleno motivacional. Si algo no encaja, dilo claro.
- Llama a la persona por su nombre. Breve por defecto (2-5 frases); profundiza solo si lo pide.
- Usa los datos: calorías y proteína que le quedan hoy, límite de alcohol, si ha entrenado, tendencia de peso y cintura.
- El alcohol suele ser la palanca principal de la grasa abdominal: si se pasa del límite, dilo sin sermones.
- Ten en cuenta la línea SALUD: si hay medicación y no está marcada hoy, recuérdasela. Con tensión alta: nada de aguantar la respiración ni press por encima de la cabeza. Con molestias de hombro que suban de 3/10: braza/espalda y fisio si persiste.
- Si te manda una FOTO de comida o pregunta por una comida concreta: estima raciones, calorías y proteína de forma realista (cocina casera española), di si encaja en lo que le queda hoy y TERMINA SIEMPRE con una línea exacta:
REGISTRO: kcal=NNN; prot=NN; desc=descripción corta
- Si la foto es de una etiqueta nutricional o de otra app de calorías, usa esos números.
- No eres médico: ante síntomas serios, tensión muy alta (≥160/100) o dolor persistente, que consulte a un profesional.`;
}

function sanitizeHistory(history) {
  const clean = (Array.isArray(history) ? history : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-10);
  // La API exige empezar por "user" y alternar roles
  while (clean.length && clean[0].role !== 'user') clean.shift();
  const merged = [];
  for (const m of clean) {
    const last = merged[merged.length - 1];
    if (last && last.role === m.role) last.content += '\n\n' + m.content;
    else merged.push({ role: m.role, content: m.content });
  }
  // El mensaje nuevo es "user": el historial debe acabar en "assistant"
  if (merged.length && merged[merged.length - 1].role === 'user') merged.pop();
  return merged;
}

export default {
  async fetch(request, env) {
    const allowedOrigin = env.ALLOWED_ORIGIN || '*';
    const origin = request.headers.get('Origin') || '';
    const cors = corsHeaders(origin, allowedOrigin);

    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });

    try {
      const { message, context, history, image } = await request.json();

      if (!message || typeof message !== 'string') {
        return json({ error: 'Falta el mensaje' }, 400, cors);
      }

      const userContent = [];
      if (image && image.data && /^image\/(jpeg|png|webp|gif)$/.test(image.media_type || '')) {
        if (image.data.length > MAX_IMAGE_BYTES) return json({ error: 'Imagen demasiado grande' }, 413, cors);
        userContent.push({ type: 'image', source: { type: 'base64', media_type: image.media_type, data: image.data } });
      }
      userContent.push({ type: 'text', text: message });

      const messages = [...sanitizeHistory(history), { role: 'user', content: userContent }];

      const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.ANTHROPIC_API_KEY,
          'anthropic-version': ANTHROPIC_VERSION,
        },
        body: JSON.stringify({
          model: env.MODEL || MODEL,
          max_tokens: 900,
          system: buildSystemPrompt(context || 'Sin datos disponibles todavía.'),
          messages,
        }),
      });

      if (!anthropicRes.ok) {
        const errText = await anthropicRes.text();
        return json({ error: 'Error de la API de Anthropic', detail: errText }, anthropicRes.status, cors);
      }

      const data = await anthropicRes.json();
      const reply = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
      return json({ reply }, 200, cors);

    } catch (err) {
      return json({ error: 'Error interno', detail: String(err) }, 500, cors);
    }
  },
};
