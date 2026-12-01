import { isAdmin, unauthorized } from '@/lib/beca/admin';
import { sb, supabaseEnv } from '@/lib/beca/db';
import { configToRow, DEFAULT_BECA, type BecaConfig } from '@/lib/beca/config';

export const runtime = 'nodejs';

const SESION_RE = /^[\w-]{1,40}$/;
const toInt = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0));
const s = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/**
 * POST /api/beca-admin/config
 *  { action: 'save', config }             → guarda la fila de esa sesión
 *  { action: 'activar', sesion }          → la deja como ÚNICA sesión activa
 *  { action: 'crear', sesion, copiarDe? } → nueva sesión (inactiva), copiando ajustes de otra
 */
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  if (!supabaseEnv()) return Response.json({ ok: false, error: 'Supabase no configurado' }, { status: 500 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  const fail = async (res: Response) =>
    Response.json({ ok: false, error: (await res.text()) || `HTTP ${res.status}` }, { status: 502 });
  const sesion = s(body.action === 'save' ? (body.config as Partial<BecaConfig> | undefined)?.sesion : body.sesion);
  if (!SESION_RE.test(sesion)) return Response.json({ ok: false, error: 'sesión inválida' }, { status: 422 });
  const now = new Date().toISOString();

  try {
    if (body.action === 'save') {
      const c = (body.config || {}) as Partial<BecaConfig>;
      const inicio = s(c.sesionInicio);
      if (inicio && Number.isNaN(Date.parse(inicio)))
        return Response.json({ ok: false, error: 'fecha inválida' }, { status: 422 });

      const total = Math.max(1, toInt(c.becasTotal));
      const row = configToRow({
        sesion,
        activa: false,
        becasTotal: total,
        becasDisponibles: Math.min(toInt(c.becasDisponibles), total),
        mostrarBarra: c.mostrarBarra !== false,
        registroAbierto: c.registroAbierto !== false,
        vslUrl: s(c.vslUrl),
        whatsappGroupUrl: s(c.whatsappGroupUrl),
        zoomUrl: s(c.zoomUrl),
        sesionInicio: inicio || DEFAULT_BECA.sesionInicio,
        sesionFechaTexto: s(c.sesionFechaTexto),
        sesionHoraTexto: s(c.sesionHoraTexto) || DEFAULT_BECA.sesionHoraTexto,
        sesionZona: s(c.sesionZona) || DEFAULT_BECA.sesionZona,
      });
      // `activa` solo se cambia con la acción 'activar'.
      delete row.activa;
      const res = await sb(`beca_config?sesion=eq.${encodeURIComponent(sesion)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ ...row, updated_at: now }),
      });
      return res.ok ? Response.json({ ok: true }) : fail(res);
    }

    if (body.action === 'activar') {
      // Primero apaga la activa (índice único: solo una activa a la vez).
      const off = await sb('beca_config?activa=eq.true', {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ activa: false, updated_at: now }),
      });
      if (!off.ok) return fail(off);
      const on = await sb(`beca_config?sesion=eq.${encodeURIComponent(sesion)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ activa: true, updated_at: now }),
      });
      return on.ok ? Response.json({ ok: true }) : fail(on);
    }

    if (body.action === 'crear') {
      let base: Record<string, unknown> = {};
      const copiarDe = s(body.copiarDe);
      if (SESION_RE.test(copiarDe)) {
        const r = await sb(`beca_config?sesion=eq.${encodeURIComponent(copiarDe)}&select=*`);
        const rows = r.ok ? ((await r.json()) as Record<string, unknown>[]) : [];
        if (rows[0]) {
          const { becas_total, mostrar_barra, vsl_url, sesion_hora_texto, sesion_zona } = rows[0];
          base = { becas_total, becas_disponibles: becas_total, mostrar_barra, vsl_url, sesion_hora_texto, sesion_zona };
        }
      }
      // Fecha tentativa: si el id es AAAA-MM-DD, ese día a las 9:00 AM CDMX.
      const inicio = /^\d{4}-\d{2}-\d{2}$/.test(sesion) ? `${sesion}T09:00:00-06:00` : DEFAULT_BECA.sesionInicio;
      const res = await sb('beca_config', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ ...base, sesion, activa: false, sesion_inicio: inicio, sesion_fecha_texto: '' }),
      });
      return res.ok ? Response.json({ ok: true }) : fail(res);
    }

    return Response.json({ ok: false, error: 'acción desconocida' }, { status: 400 });
  } catch (e) {
    return Response.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
