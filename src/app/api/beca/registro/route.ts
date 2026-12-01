// =====================================================================
// POST /api/beca/registro — encuesta de la beca (y lista de espera).
// Inserta en Supabase (tabla `beca_registros`) con la sesión activa.
// Responde con el link del grupo de WhatsApp: así el link no viaja en el
// HTML de la landing, solo se entrega a quien se registró.
// =====================================================================

import { getBecaConfig, sb, supabaseEnv } from '@/lib/beca/db';

export const runtime = 'nodejs';

const MAX = 2000;
const str = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, MAX) : '');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneOk = (v: string) => v.replace(/\D/g, '').length >= 8;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  const cfg = await getBecaConfig();
  const listaEspera = body.tipo === 'lista_espera';

  const row = {
    nombre: str(body.nombre),
    correo: str(body.correo),
    whatsapp: str(body.whatsapp),
    que_vende: str(body.que_vende),
    reto_ventas: str(body.reto_ventas),
    reto_prospectos: str(body.reto_prospectos),
    otros_temas: str(body.otros_temas) || null,
    pregunta_para_entrenadores: str(body.pregunta_para_entrenadores) || null,
    como_se_entero: str(body.como_se_entero),
    sesion: cfg.sesion,
    estado: listaEspera ? 'lista_espera' : 'confirmado',
    utm_source: str(body.utm_source) || null,
    utm_medium: str(body.utm_medium) || null,
    utm_campaign: str(body.utm_campaign) || null,
  };

  // Validación de servidor (la misma que en el cliente).
  const missing = listaEspera
    ? !row.nombre || !phoneOk(row.whatsapp)
    : !row.nombre ||
      !EMAIL_RE.test(row.correo) ||
      !phoneOk(row.whatsapp) ||
      !row.que_vende ||
      !row.reto_ventas ||
      !row.reto_prospectos ||
      !row.como_se_entero;
  if (missing) {
    return Response.json({ ok: false, error: 'missing_fields' }, { status: 422 });
  }

  // Lo único que cierra el registro es registro_abierto (nunca las becas mostradas).
  if (!listaEspera && !cfg.registroAbierto) {
    return Response.json({ ok: false, error: 'registro_cerrado' }, { status: 409 });
  }

  if (!supabaseEnv()) {
    console.log('[beca] REGISTRO (modo demo, sin Supabase):', JSON.stringify(row));
    return Response.json({ ok: true, demo: true, whatsappGroupUrl: cfg.whatsappGroupUrl });
  }

  try {
    const res = await sb('beca_registros', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(row),
    });
    if (!res.ok) {
      console.error('[beca] Supabase error:', res.status, await res.text());
      return Response.json({ ok: false, error: 'insert_failed' }, { status: 502 });
    }
    return Response.json({
      ok: true,
      whatsappGroupUrl: listaEspera ? '' : cfg.whatsappGroupUrl,
    });
  } catch (e) {
    console.error('[beca] Supabase fetch error:', e);
    return Response.json({ ok: false, error: 'network' }, { status: 500 });
  }
}
