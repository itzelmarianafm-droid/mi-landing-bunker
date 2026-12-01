import { isAdmin, unauthorized } from '@/lib/beca/admin';
import { sb, supabaseEnv } from '@/lib/beca/db';

export const runtime = 'nodejs';

const ESTADOS = ['confirmado', 'lista_espera', 'no_asistio', 'asistio'];

const COLS: [string, string][] = [
  ['creado_en', 'Fecha de registro'],
  ['sesion', 'Sesión'],
  ['estado', 'Estado'],
  ['nombre', 'Nombre'],
  ['correo', 'Correo'],
  ['whatsapp', 'WhatsApp'],
  ['que_vende', '¿Qué vende?'],
  ['reto_ventas', 'Mayor reto en ventas'],
  ['reto_prospectos', 'Mayor reto para conseguir prospectos'],
  ['otros_temas', 'Otros temas'],
  ['pregunta_para_entrenadores', 'Pregunta para Paco y Mariana'],
  ['como_se_entero', '¿Cómo se enteró?'],
  ['utm_source', 'utm_source'],
  ['utm_medium', 'utm_medium'],
  ['utm_campaign', 'utm_campaign'],
];

const csvCell = (v: unknown) => {
  let t = v == null ? '' : String(v);
  // Evita que Excel/Sheets interprete respuestas como fórmulas.
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return `"${t.replace(/"/g, '""')}"`;
};

/** GET /api/beca-admin/registros?sesion=&estado=&format=csv */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  if (!supabaseEnv()) return Response.json({ ok: false, error: 'Supabase no configurado' }, { status: 500 });

  const q = new URL(req.url).searchParams;
  const sesion = q.get('sesion') || '';
  const estado = q.get('estado') || '';
  const filters = [
    sesion ? `sesion=eq.${encodeURIComponent(sesion)}` : '',
    ESTADOS.includes(estado) ? `estado=eq.${estado}` : '',
  ].filter(Boolean);

  const res = await sb(`beca_registros?select=*&order=creado_en.desc${filters.length ? `&${filters.join('&')}` : ''}`);
  if (!res.ok) return Response.json({ ok: false, error: await res.text() }, { status: 502 });
  const rows = (await res.json()) as Record<string, unknown>[];

  if (q.get('format') === 'csv') {
    const lines = [
      COLS.map(([, h]) => csvCell(h)).join(','),
      ...rows.map((r) => COLS.map(([k]) => csvCell(r[k])).join(',')),
    ];
    const name = `becas-${sesion || 'todas'}${estado ? `-${estado}` : ''}.csv`.replace(/[^\w.-]/g, '_');
    // BOM: así Excel respeta los acentos.
    return new Response('﻿' + lines.join('\r\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${name}"`,
      },
    });
  }

  return Response.json({ ok: true, rows });
}

/** PATCH { id, estado } — marcar asistió / no asistió, etc. */
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  if (!supabaseEnv()) return Response.json({ ok: false, error: 'Supabase no configurado' }, { status: 500 });
  let body: { id?: string; estado?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }
  const id = String(body.id || '');
  if (!/^[0-9a-f-]{36}$/i.test(id) || !ESTADOS.includes(String(body.estado))) {
    return Response.json({ ok: false, error: 'datos inválidos' }, { status: 422 });
  }
  const res = await sb(`beca_registros?id=eq.${id}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ estado: body.estado }),
  });
  return res.ok ? Response.json({ ok: true }) : Response.json({ ok: false, error: await res.text() }, { status: 502 });
}
