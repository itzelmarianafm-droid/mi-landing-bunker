'use client';

import { useCallback, useEffect, useState } from 'react';
import { fechaTexto, horaInicio, type BecaConfig } from '@/lib/beca/config';

// Panel "Beca / Prospecta sin Rogar" (dentro de /workshop/admin, misma sesión).
// La fecha se edita en hora CDMX (UTC-6, sin horario de verano).

const CDMX_OFFSET_H = -6;
const isoToCdmxLocal = (iso: string) => {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? '' : new Date(ms + CDMX_OFFSET_H * 3600e3).toISOString().slice(0, 16);
};
const cdmxLocalToIso = (local: string) => (local ? `${local}:00-06:00` : '');

const ESTADOS: [string, string][] = [
  ['confirmado', 'Confirmado'],
  ['lista_espera', 'Lista de espera'],
  ['asistio', 'Asistió'],
  ['no_asistio', 'No asistió'],
];

interface Registro {
  id: string;
  creado_en: string;
  nombre: string;
  correo: string;
  whatsapp: string;
  que_vende: string;
  reto_ventas: string;
  reto_prospectos: string;
  otros_temas: string | null;
  pregunta_para_entrenadores: string | null;
  como_se_entero: string;
  sesion: string | null;
  estado: string;
  utm_source: string | null;
}

const input =
  'w-full rounded-md border border-[var(--line-strong)] bg-[var(--panel-2)] px-3 py-2.5 text-[15px] text-[var(--text)] placeholder:text-[var(--dim)] focus:border-[var(--combat)] focus:outline-none';
const label = 'mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--muted)]';
const hint = 'mt-1 text-[11px] text-[var(--dim)]';
const ghostBtn = { background: 'var(--panel-2)', color: 'var(--text)', border: '1px solid var(--line-strong)' };

export default function BecaAdmin({ sesiones, supabaseOk }: { sesiones: BecaConfig[]; supabaseOk: boolean }) {
  const activa = sesiones.find((s) => s.activa);
  const [sel, setSel] = useState(activa?.sesion || sesiones[0]?.sesion || '');
  const current = sesiones.find((s) => s.sesion === sel);

  const [cfg, setCfg] = useState<BecaConfig | undefined>(current);
  const [fechaLocal, setFechaLocal] = useState(current ? isoToCdmxLocal(current.sesionInicio) : '');
  const [status, setStatus] = useState<null | 'saving' | 'ok' | 'error'>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [nueva, setNueva] = useState('');

  const pick = (s: string) => {
    const c = sesiones.find((x) => x.sesion === s);
    setSel(s);
    setCfg(c);
    setFechaLocal(c ? isoToCdmxLocal(c.sesionInicio) : '');
    setStatus(null);
  };

  const upd = <K extends keyof BecaConfig>(k: K, v: BecaConfig[K]) => setCfg((c) => (c ? { ...c, [k]: v } : c));

  const call = async (payload: Record<string, unknown>, reload = false) => {
    setStatus('saving');
    setErrorMsg('');
    try {
      const res = await fetch('/api/beca-admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.ok) {
        setStatus('ok');
        if (reload) window.location.reload();
        return true;
      }
      setStatus('error');
      setErrorMsg(d.error || `HTTP ${res.status}`);
    } catch {
      setStatus('error');
      setErrorMsg('Error de conexión');
    }
    return false;
  };

  const save = () => cfg && call({ action: 'save', config: { ...cfg, sesionInicio: cdmxLocalToIso(fechaLocal) } });

  const logout = async () => {
    await fetch('/api/workshop-admin/logout', { method: 'POST' });
    window.location.href = '/workshop/admin/login';
  };

  // ---------------- Registros ----------------
  const [rows, setRows] = useState<Registro[] | null>(null);
  const [fSesion, setFSesion] = useState(activa?.sesion || '');
  const [fEstado, setFEstado] = useState('');
  const [rowsErr, setRowsErr] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const qs = useCallback(
    (csv = false) => {
      const p = new URLSearchParams();
      if (fSesion) p.set('sesion', fSesion);
      if (fEstado) p.set('estado', fEstado);
      if (csv) p.set('format', 'csv');
      return p.toString();
    },
    [fSesion, fEstado]
  );

  const loadRows = useCallback(async () => {
    setRowsErr('');
    try {
      const res = await fetch(`/api/beca-admin/registros?${qs()}`);
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.ok) setRows(d.rows);
      else setRowsErr(d.error || `HTTP ${res.status}`);
    } catch {
      setRowsErr('Error de conexión');
    }
  }, [qs]);

  useEffect(() => {
    if (!supabaseOk) return;
    const id = window.setTimeout(loadRows, 0);
    return () => window.clearTimeout(id);
  }, [loadRows, supabaseOk]);

  const setEstado = async (id: string, estado: string) => {
    setRows((r) => r && r.map((x) => (x.id === id ? { ...x, estado } : x)));
    const res = await fetch('/api/beca-admin/registros', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, estado }),
    }).catch(() => null);
    if (!res?.ok) loadRows();
  };

  const fechaIso = cdmxLocalToIso(fechaLocal);
  const preview = cfg && fechaIso ? { fecha: fechaTexto({ ...cfg, sesionInicio: fechaIso }), hora: horaInicio({ sesionInicio: fechaIso }) } : null;
  const total = Math.max(1, Number(cfg?.becasTotal) || 0);
  const disp = Math.min(Math.max(0, Number(cfg?.becasDisponibles) || 0), total);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="ws-eyebrow mb-1">Panel de administración</p>
          <h1 className="text-2xl font-extrabold uppercase tracking-tight">Beca · Prospecta sin Rogar</h1>
        </div>
        <button onClick={logout} className="ws-cta px-4 py-2 text-xs" style={ghostBtn}>
          Cerrar sesión
        </button>
      </div>

      <div className="mb-6 flex flex-wrap gap-5 text-sm">
        <a href="/workshop/admin" className="text-[var(--combat)]">← Panel del workshop</a>
        <a href="/beca" target="_blank" className="text-[var(--combat)]">Ver la landing de beca →</a>
      </div>

      {!supabaseOk && (
        <div className="mb-5 rounded-lg border border-[#E0564E] bg-[rgba(224,86,78,0.10)] p-3 text-[13px] font-semibold text-[#E0564E]">
          Supabase no está configurado (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY). La landing usa los valores del demo.
        </div>
      )}
      {supabaseOk && sesiones.length === 0 && (
        <div className="mb-5 rounded-lg border border-[#E0A62A] bg-[rgba(224,166,42,0.10)] p-3 text-[13px] font-semibold text-[#E0A62A]">
          No hay sesiones todavía. Corre el archivo beca-setup/supabase-beca.sql en el SQL Editor de Supabase (ajuste de
          una sola vez) y recarga.
        </div>
      )}

      {/* Sesiones */}
      {sesiones.length > 0 && (
        <section className="ws-panel mb-5 p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-[var(--text)]">Sesión</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label}>Editando la sesión</label>
              <select className={input} value={sel} onChange={(e) => pick(e.target.value)}>
                {sesiones.map((s) => (
                  <option key={s.sesion} value={s.sesion}>
                    {s.sesion} {s.activa ? '· ACTIVA' : ''}
                  </option>
                ))}
              </select>
              {current?.activa ? (
                <p className="mt-2 text-[12px] font-semibold text-[#2E9C5A]">✓ Esta es la sesión que muestra la landing.</p>
              ) : (
                <button onClick={() => call({ action: 'activar', sesion: sel }, true)} className="ws-cta mt-2 px-4 py-2 text-xs">
                  Activar esta sesión en la landing
                </button>
              )}
            </div>
            <div>
              <label className={label}>Nueva sesión (otra fecha)</label>
              <div className="flex gap-2">
                <input className={input} value={nueva} onChange={(e) => setNueva(e.target.value)} placeholder="2027-01-16" />
                <button
                  onClick={() => nueva.trim() && call({ action: 'crear', sesion: nueva.trim(), copiarDe: sel }, true)}
                  className="ws-cta shrink-0 px-4 py-2 text-xs"
                  style={ghostBtn}
                >
                  Crear
                </button>
              </div>
              <p className={hint}>
                Usa la fecha AAAA-MM-DD. Copia becas, video y horario de la sesión seleccionada; se crea inactiva.
              </p>
            </div>
          </div>
        </section>
      )}

      {cfg && (
        <>
          {/* Fecha */}
          <section className="ws-panel mb-5 p-5">
            <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-[var(--text)]">Fecha y hora del taller</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={label}>Inicio del taller (hora CDMX)</label>
                <input type="datetime-local" className={input} value={fechaLocal} onChange={(e) => setFechaLocal(e.target.value)} />
                <p className={hint}>Mueve el contador regresivo y la fecha de toda la landing a la vez.</p>
              </div>
              <div>
                <label className={label}>Texto de la fecha (opcional)</label>
                <input className={input} value={cfg.sesionFechaTexto} onChange={(e) => upd('sesionFechaTexto', e.target.value)} placeholder="Vacío = se calcula solo" />
                <p className={hint}>Ej. &quot;Sábado 5 de diciembre&quot;. Déjalo vacío para que salga de la fecha de arriba.</p>
              </div>
              <div>
                <label className={label}>Horario visible</label>
                <input className={input} value={cfg.sesionHoraTexto} onChange={(e) => upd('sesionHoraTexto', e.target.value)} placeholder="9 AM – 2 PM" />
              </div>
              <div>
                <label className={label}>Zona visible</label>
                <input className={input} value={cfg.sesionZona} onChange={(e) => upd('sesionZona', e.target.value)} placeholder="hora CDMX" />
              </div>
            </div>
            {preview && (
              <p className="mt-4 rounded-md border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 text-[13px] text-[var(--text)]">
                Así se verá: <strong>{preview.fecha}</strong> · <strong>{cfg.sesionHoraTexto}</strong> · {cfg.sesionZona} — en
                la confirmación: <strong>{preview.fecha}, {preview.hora} ({cfg.sesionZona})</strong>
              </p>
            )}
          </section>

          {/* Becas */}
          <section className="ws-panel mb-5 p-5">
            <h2 className="mb-1 text-sm font-bold uppercase tracking-wider text-[var(--text)]">Becas y registro</h2>
            <p className="mb-4 text-[12px] text-[var(--dim)]">
              La barra es solo urgencia visual y la controlas tú: no se calcula con los registros y NUNCA bloquea el botón
              &quot;Quiero mi beca&quot;. Lo único que cierra el registro es el interruptor de abajo.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={label}>Total de becas (N)</label>
                <input type="number" min="1" className={input} value={cfg.becasTotal} onChange={(e) => upd('becasTotal', Number(e.target.value))} />
              </div>
              <div>
                <label className={label}>Becas disponibles mostradas (X)</label>
                <input type="number" min="0" className={input} value={cfg.becasDisponibles} onChange={(e) => upd('becasDisponibles', Number(e.target.value))} />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text)]">
                <input type="checkbox" checked={cfg.mostrarBarra} onChange={(e) => upd('mostrarBarra', e.target.checked)} className="h-4 w-4 accent-[var(--combat)]" />
                Mostrar la barra de becas
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text)]">
                <input type="checkbox" checked={cfg.registroAbierto} onChange={(e) => upd('registroAbierto', e.target.checked)} className="h-4 w-4 accent-[var(--combat)]" />
                Registro abierto
              </label>
            </div>
            <p className="mt-4 rounded-md border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 text-[13px] text-[var(--text)]">
              {cfg.mostrarBarra ? (
                <>
                  Hoy se vería: <strong>Solo quedan {disp} de {total}</strong> · {disp} becas libres ·{' '}
                  {100 - Math.round(((total - disp) / total) * 100)}% disponible
                </>
              ) : (
                'Barra oculta.'
              )}
              {' · '}
              {cfg.registroAbierto ? (
                <strong className="text-[#2E9C5A]">botón &quot;Quiero mi beca&quot; activo</strong>
              ) : (
                <strong className="text-[#E0564E]">Registro cerrado (se muestra lista de espera)</strong>
              )}
            </p>
          </section>

          {/* Enlaces */}
          <section className="ws-panel mb-5 p-5">
            <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-[var(--text)]">Enlaces</h2>
            <div className="space-y-4">
              <div>
                <label className={label}>Grupo de WhatsApp de alumnos</label>
                <input className={input} value={cfg.whatsappGroupUrl} onChange={(e) => upd('whatsappGroupUrl', e.target.value)} placeholder="https://chat.whatsapp.com/..." />
                <p className={hint}>Es el botón verde de la pantalla &quot;Tu beca está confirmada&quot;.</p>
                {!cfg.whatsappGroupUrl && (
                  <p className="mt-1 text-[11px] font-semibold text-[#E0A62A]">⚠ Sin link: el botón de WhatsApp no lleva a ningún lado.</p>
                )}
              </div>
              <div>
                <label className={label}>Link de Zoom</label>
                <input className={input} value={cfg.zoomUrl} onChange={(e) => upd('zoomUrl', e.target.value)} placeholder="https://zoom.us/j/..." />
                <p className={hint}>Para tu referencia: no se muestra en la landing (el Zoom se comparte en el grupo).</p>
              </div>
              <div>
                <label className={label}>Video (VSL)</label>
                <input className={input} value={cfg.vslUrl} onChange={(e) => upd('vslUrl', e.target.value)} placeholder="YouTube, Vimeo o un .mp4" />
                <p className={hint}>Acepta links normales de YouTube/Vimeo o un archivo MP4. Vacío = se muestra el recuadro de ejemplo.</p>
              </div>
            </div>
          </section>

          <div className="sticky bottom-0 z-10 -mx-4 mb-8 border-t border-[var(--line)] bg-[var(--bg)]/95 p-4 backdrop-blur sm:mx-0 sm:rounded-lg sm:border">
            <div className="flex flex-wrap items-center gap-4">
              <button onClick={save} disabled={status === 'saving'} className="ws-cta px-8 py-3 text-sm">
                {status === 'saving' ? 'Guardando…' : `Guardar sesión ${cfg.sesion}`}
              </button>
              {status === 'ok' && <span className="text-sm font-semibold text-[#2E9C5A]">✓ Guardado.</span>}
              {status === 'error' && <span className="text-sm font-semibold text-[#E0A62A]">Error: {errorMsg}</span>}
            </div>
          </div>
        </>
      )}

      {/* Registros */}
      {supabaseOk && (
        <section className="ws-panel mb-5 p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-[var(--text)]">
            Registros {rows ? `(${rows.length})` : ''}
          </h2>
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label className={label}>Sesión</label>
              <select className={input} value={fSesion} onChange={(e) => setFSesion(e.target.value)}>
                <option value="">Todas</option>
                {sesiones.map((s) => (
                  <option key={s.sesion} value={s.sesion}>{s.sesion}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>Estado</label>
              <select className={input} value={fEstado} onChange={(e) => setFEstado(e.target.value)}>
                <option value="">Todos</option>
                {ESTADOS.map(([v, t]) => (
                  <option key={v} value={v}>{t}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-2">
              <a href={`/api/beca-admin/registros?${qs(true)}`} className="ws-cta w-full px-4 py-3 text-center text-xs">
                Exportar CSV
              </a>
            </div>
          </div>
          {rowsErr && <p className="mb-3 text-[13px] font-semibold text-[#E0A62A]">Error: {rowsErr}</p>}
          {rows && rows.length === 0 && <p className="text-[13px] text-[var(--dim)]">Sin registros con estos filtros.</p>}
          <div className="space-y-2">
            {rows?.map((r) => (
              <div key={r.id} className="rounded-lg border border-[var(--line)] bg-[var(--panel-2)] p-3 text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button onClick={() => setOpen(open === r.id ? null : r.id)} className="text-left">
                    <strong className="text-[var(--text)]">{r.nombre}</strong>{' '}
                    <span className="text-[var(--muted)]">· {r.whatsapp}{r.correo ? ` · ${r.correo}` : ''}</span>
                    <span className="block text-[11px] text-[var(--dim)]">
                      {new Date(r.creado_en).toLocaleString('es-MX', { timeZone: 'America/Mexico_City' })} · {r.sesion}
                    </span>
                  </button>
                  <select
                    className="rounded-md border border-[var(--line-strong)] bg-[var(--panel)] px-2 py-1.5 text-[12px] text-[var(--text)]"
                    value={r.estado}
                    onChange={(e) => setEstado(r.id, e.target.value)}
                    aria-label={`Estado de ${r.nombre}`}
                  >
                    {ESTADOS.map(([v, t]) => (
                      <option key={v} value={v}>{t}</option>
                    ))}
                  </select>
                </div>
                {open === r.id && (
                  <dl className="mt-3 space-y-2 border-t border-[var(--line)] pt-3 text-[var(--text)]">
                    {[
                      ['¿Qué vende?', r.que_vende],
                      ['Mayor reto en ventas', r.reto_ventas],
                      ['Mayor reto para conseguir prospectos', r.reto_prospectos],
                      ['Otros temas', r.otros_temas],
                      ['Pregunta para Paco y Mariana', r.pregunta_para_entrenadores],
                      ['¿Cómo se enteró?', r.como_se_entero],
                      ['UTM', r.utm_source],
                    ]
                      .filter(([, v]) => v)
                      .map(([k, v]) => (
                        <div key={k}>
                          <dt className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">{k}</dt>
                          <dd className="whitespace-pre-wrap">{v}</dd>
                        </div>
                      ))}
                  </dl>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
