'use client';

// Landing de registro de beca · Prospecta sin Rogar.
// Copy, orden y estilos: portados literal de "Beca Prospecta sin Rogar demo.html".
// Lo único dinámico (fecha, hora, becas, links) viene de beca_config vía props.

import { useEffect, useState } from 'react';
import Image from 'next/image';
import BecaVsl from './BecaVsl';
import Countdown from './Countdown';

type View = 'landing' | 'survey' | 'confirm';

export interface BecaLandingProps {
  becasTotal: number;
  becasDisponibles: number;
  mostrarBarra: boolean;
  registroAbierto: boolean;
  vslUrl: string;
  sesionInicio: string;
  fecha: string; // "Sábado 5 de diciembre"
  fechaMinuscula: string; // "sábado 5 de diciembre"
  dia: string; // "sábado"
  hora: string; // "9:00 AM"
  horario: string; // "9 AM – 2 PM"
  zona: string; // "hora CDMX"
}

const capitalize = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneOk = (v: string) => v.replace(/\D/g, '').length >= 8;

const Rivets = () => (
  <>
    <span className="rivb l" aria-hidden />
    <span className="rivb r" aria-hidden />
  </>
);

function Header() {
  return (
    <header>
      <div className="wrap topbar">
        <Image className="logo" src="/beca/logo-bunker-blanco.png" alt="El Búnker del Vendedor" width={3048} height={1149} sizes="160px" preload />
        <span className="livepill">
          <span className="dot" aria-hidden />
          En vivo · Zoom
        </span>
      </div>
    </header>
  );
}

function utms() {
  const p = new URLSearchParams(window.location.search);
  return {
    utm_source: p.get('utm_source') || '',
    utm_medium: p.get('utm_medium') || '',
    utm_campaign: p.get('utm_campaign') || '',
  };
}

// ---------------------------------------------------------------------------
// Formulario de la encuesta
// ---------------------------------------------------------------------------
const FIELDS = {
  nombre: '',
  correo: '',
  whatsapp: '',
  que_vende: '',
  reto_ventas: '',
  reto_prospectos: '',
  otros_temas: '',
  pregunta_para_entrenadores: '',
  como_se_entero: '',
};
type Fields = typeof FIELDS;
type FieldKey = keyof Fields;

const REQUIRED: FieldKey[] = ['nombre', 'correo', 'whatsapp', 'que_vende', 'reto_ventas', 'reto_prospectos', 'como_se_entero'];

function invalidFields(f: Fields): FieldKey[] {
  const bad = REQUIRED.filter((k) => !f[k].trim());
  if (f.correo.trim() && !EMAIL_RE.test(f.correo.trim())) bad.push('correo');
  if (f.whatsapp.trim() && !phoneOk(f.whatsapp)) bad.push('whatsapp');
  return bad;
}

export default function BecaLanding(p: BecaLandingProps) {
  const [view, setView] = useState<View>('landing');
  const [cerradoPorTiempo, setCerradoPorTiempo] = useState(false);
  const [fields, setFields] = useState<Fields>(FIELDS);
  const [errs, setErrs] = useState<FieldKey[]>([]);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState('');
  const [waUrl, setWaUrl] = useState('');

  // Lista de espera (solo cuando registro_abierto = false).
  const [we, setWe] = useState({ nombre: '', whatsapp: '' });
  const [weStatus, setWeStatus] = useState<null | 'sending' | 'ok' | 'error'>(null);

  const show = (v: View, push = true) => {
    setView(v);
    if (push) {
      const hash = v === 'survey' ? '#registro' : v === 'confirm' ? '#confirmada' : ' ';
      window.history.pushState({ v }, '', hash === ' ' ? window.location.pathname + window.location.search : hash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Deep-link a la encuesta y botón "atrás" del navegador.
  useEffect(() => {
    const sync = () => {
      const h = window.location.hash;
      setView((cur) => (h === '#registro' && p.registroAbierto ? 'survey' : cur === 'confirm' && h === '#confirmada' ? 'confirm' : 'landing'));
    };
    const id = window.setTimeout(sync, 0);
    window.addEventListener('popstate', sync);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('popstate', sync);
    };
  }, [p.registroAbierto]);

  const set = (k: FieldKey) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFields((f) => ({ ...f, [k]: e.target.value }));
    if (errs.includes(k)) setErrs((x) => x.filter((y) => y !== k));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const bad = invalidFields(fields);
    setErrs(bad);
    if (bad.length) {
      setFormError('Revisa los campos marcados.');
      document.getElementsByName(bad[0])[0]?.focus();
      return;
    }
    setSending(true);
    setFormError('');
    try {
      const res = await fetch('/api/beca/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, ...utms() }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.ok) {
        setWaUrl(typeof d.whatsappGroupUrl === 'string' ? d.whatsappGroupUrl : '');
        show('confirm');
      } else if (d.error === 'registro_cerrado') {
        setFormError('El registro ya está cerrado.');
      } else {
        setFormError('No pudimos guardar tu registro. Intenta de nuevo.');
      }
    } catch {
      setFormError('Error de conexión. Intenta de nuevo.');
    }
    setSending(false);
  };

  const submitEspera = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!we.nombre.trim() || !phoneOk(we.whatsapp)) {
      setWeStatus('error');
      return;
    }
    setWeStatus('sending');
    try {
      const res = await fetch('/api/beca/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tipo: 'lista_espera', ...we, ...utms() }),
      });
      setWeStatus(res.ok ? 'ok' : 'error');
    } catch {
      setWeStatus('error');
    }
  };

  // ---- Becas: número de control MANUAL desde el panel (solo urgencia visual).
  // NO se calcula desde los registros y NO bloquea el botón de registro.
  const total = Math.max(1, p.becasTotal);
  const disponibles = Math.min(Math.max(0, p.becasDisponibles), total);
  const pctTaken = Math.round(((total - disponibles) / total) * 100);
  const pctRem = 100 - pctTaken;
  const [fill, setFill] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setFill(pctTaken), 250);
    return () => window.clearTimeout(id);
  }, [pctTaken]);

  const registroAbierto = p.registroAbierto && !cerradoPorTiempo;

  const fg = (k: FieldKey) => `fg${errs.includes(k) ? ' err' : ''}`;
  const aria = (k: FieldKey) => ({ 'aria-invalid': errs.includes(k) || undefined, id: `f-${k}`, name: k });

  // =========================================================================
  if (view === 'survey') {
    return (
      <section className="view" key="survey">
        <div className="hazard" />
        <Header />
        <div className="wrap">
          <div className="svhead">
            <div className="step">Paso final · Activa tu beca</div>
            <h2>Cuéntanos de ti</h2>
            <p>
              Esto nos ayuda a que Paco y Mariana preparen el taller con tus retos reales. Responde con honestidad: entre
              más claro, más te llevas el {p.dia}.
            </p>
          </div>
          <form className="panel form" onSubmit={submit} noValidate>
            <div className={fg('nombre')}>
              <label htmlFor="f-nombre">Nombre completo <span className="req">*</span></label>
              <input {...aria('nombre')} required type="text" autoComplete="name" placeholder="Tu nombre y apellido" value={fields.nombre} onChange={set('nombre')} />
            </div>
            <div className={fg('correo')}>
              <label htmlFor="f-correo">Correo electrónico <span className="req">*</span></label>
              <input {...aria('correo')} required type="email" autoComplete="email" placeholder="tucorreo@ejemplo.com" value={fields.correo} onChange={set('correo')} />
            </div>
            <div className={fg('whatsapp')}>
              <label htmlFor="f-whatsapp">WhatsApp <span className="req">*</span></label>
              <input {...aria('whatsapp')} required type="tel" autoComplete="tel" placeholder="Con lada, ej. +52 55 1234 5678" value={fields.whatsapp} onChange={set('whatsapp')} />
            </div>
            <div className={fg('que_vende')}>
              <label htmlFor="f-que_vende">¿Qué vendes? <span className="req">*</span></label>
              <div className="hint">Describe tu producto o servicio.</div>
              <textarea {...aria('que_vende')} required placeholder="Ej. seguros de vida, bienes raíces, productos de salud, cursos…" value={fields.que_vende} onChange={set('que_vende')} />
            </div>
            <div className={fg('reto_ventas')}>
              <label htmlFor="f-reto_ventas">¿Cuál es tu mayor reto o problema en ventas en general? <span className="req">*</span></label>
              <textarea {...aria('reto_ventas')} required placeholder="Lo que más se te complica al vender…" value={fields.reto_ventas} onChange={set('reto_ventas')} />
            </div>
            <div className={fg('reto_prospectos')}>
              <label htmlFor="f-reto_prospectos">¿Cuál es tu mayor reto para conseguir prospectos? <span className="req">*</span></label>
              <textarea {...aria('reto_prospectos')} required placeholder="Qué es lo que más batallas al prospectar…" value={fields.reto_prospectos} onChange={set('reto_prospectos')} />
            </div>
            <div className="fg">
              <label htmlFor="f-otros_temas">¿De qué otros temas te gustaría que Paco y Mariana te entrenaran?</label>
              <textarea id="f-otros_temas" name="otros_temas" placeholder="Cierre, objeciones, mentalidad, contenido…" value={fields.otros_temas} onChange={set('otros_temas')} />
            </div>
            <div className="fg">
              <label htmlFor="f-pregunta_para_entrenadores">
                Si pudieras hacerle la pregunta más importante de ventas o negocio a Paco y Mariana, ¿cuál sería?
              </label>
              <textarea id="f-pregunta_para_entrenadores" name="pregunta_para_entrenadores" placeholder="Tu pregunta…" value={fields.pregunta_para_entrenadores} onChange={set('pregunta_para_entrenadores')} />
            </div>
            <div className={fg('como_se_entero')}>
              <label htmlFor="f-como_se_entero">¿Cómo te enteraste de la beca o quién te recomendó? <span className="req">*</span></label>
              <input {...aria('como_se_entero')} required type="text" placeholder="Nombre de quien te invitó / dónde la viste" value={fields.como_se_entero} onChange={set('como_se_entero')} />
            </div>
            <p className="mini">Al registrarte confirmas que te vas a conectar EN VIVO el {p.fechaMinuscula}.</p>
            {formError && (
              <p className="form-error" role="alert">
                {formError}
              </p>
            )}
            <button className="btn" type="submit" disabled={sending}>
              Confirmar mi beca →
            </button>
            <div style={{ textAlign: 'center' }}>
              <button type="button" className="back" onClick={() => show('landing')}>
                ← Volver
              </button>
            </div>
          </form>
        </div>
        <footer>
          <div className="wrap f">El Búnker del Vendedor · Prospecta sin Rogar</div>
        </footer>
        <div className="hazard" />
      </section>
    );
  }

  // =========================================================================
  if (view === 'confirm') {
    return (
      <section className="view" key="confirm">
        <div className="hazard" />
        <Header />
        <div className="wrap">
          <div className="confirm">
            <div className="check" aria-hidden />
            <h2>
              Tu beca está <span className="o">confirmada</span>
            </h2>
            <p className="lead">
              Último paso: entra al grupo de WhatsApp de alumnos. Ahí te mandamos el enlace de Zoom, los recordatorios y
              el material del taller.
            </p>
            <a
              className="wa-btn"
              href={waUrl || undefined}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!waUrl || undefined}
            >
              💬 Entrar al grupo de WhatsApp
            </a>
            <div className="remind">
              📌 <b>Guárdalo en tu calendario:</b> {p.fecha}, {p.hora} ({p.zona}), en vivo por Zoom. Conéctate puntual: no
              hay reposición y tu lugar es una beca.
            </div>
            <div className="slogan" style={{ marginTop: 28 }}>
              <span className="o">No vendemos motivación.</span> Construimos vendedores.
            </div>
          </div>
        </div>
        <footer>
          <div className="wrap f">El Búnker del Vendedor · Prospecta sin Rogar</div>
        </footer>
        <div className="hazard" />
      </section>
    );
  }

  // =========================================================================
  return (
    <section className="view" key="landing">
      <div className="hazard" />
      <Header />

      <div className="wrap">
        <div className="hero">
          <Image className="iso-wm" src="/beca/iso-bunker.png" alt="" width={3288} height={3572} sizes="300px" />
          <div className="eyebrow">Registro de beca · Workshop en vivo</div>
          <h1 className="title-h1">
            <Image className="title-logo" src="/beca/prospecta-logo.png" alt="Prospecta sin Rogar" width={760} height={379} sizes="(max-width: 660px) 88vw, 580px" preload />
          </h1>
          <p className="subhead">
            Consigue de <span className="o">5 a 10 prospectos nuevos al día</span>, sin perseguir a nadie y aunque hoy
            no tengas para publicidad.
          </p>
          <div className="beca-line">
            🎟️ Estás aplicando a una <span className="o">&nbsp;beca&nbsp;</span> para entrar{' '}
            <span className="o">&nbsp;gratis&nbsp;</span> al taller en vivo · lugares contados
          </div>
        </div>

        <div className="datestrip">
          <div className="panel dcell">
            <Rivets />
            <span className="ic" aria-hidden>📅</span>
            <div>
              <div className="big">{p.fecha}</div>
              <div className="sm">Online · en vivo</div>
            </div>
          </div>
          <div className="panel dcell">
            <Rivets />
            <span className="ic" aria-hidden>⏱️</span>
            <div>
              <div className="big">{p.horario}</div>
              <div className="sm">{capitalize(p.zona)}</div>
            </div>
          </div>
        </div>

        <Countdown target={p.sesionInicio} registroAbierto={p.registroAbierto} onEnd={() => setCerradoPorTiempo(true)} />

        <div className="vsl-sec">
          <div className="vsl-label">▶ Dale play antes de registrarte</div>
          <BecaVsl url={p.vslUrl} />
        </div>

        {p.mostrarBarra && (
          <div className="panel becas">
            <div className="bhead">
              <div className="bt">
                <span className="o">Becas</span> disponibles
              </div>
              <div className="rem">
                Solo quedan {disponibles} de {total}
              </div>
            </div>
            <div
              className="bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pctRem}
              aria-label="Becas disponibles"
            >
              <div className="fill" style={{ width: `${fill}%` }} />
              <div className="lbl">
                {disponibles} becas libres · {pctRem}% disponible
              </div>
            </div>
            <div className="note">
              Las becas vuelan. <b>Regístrate ahora</b> y asegura tu lugar antes de que se cierre el cupo.
            </div>
          </div>
        )}

        <div className="warn">
          <span className="wic" aria-hidden>⚠️</span>
          <p>
            <b>No te registres si no vas a tomarlo en vivo.</b> Es una beca gratuita y los lugares son contados: si
            apartas el tuyo y no te conectas el {p.dia}, le quitas la oportunidad a alguien que sí la aprovecharía. Entra
            solo si de verdad vas a estar.
          </p>
        </div>

        <div className="learn">
          <h2 className="sectag">Qué aprendes en el taller</h2>
          <ul className="lgrid">
            {[
              ['🔍', 'Dónde encontrar clientes nuevos, sin gastar en publicidad'],
              ['💬', 'El primer mensaje que sí te contestan'],
              ['🔄', 'Cómo dar seguimiento sin rogar ni perseguir'],
              ['🎯', 'La postura para vender sin verte desesperado'],
              ['📆', 'Tu rutina diaria para no quedarte sin prospectos'],
              ['🎁', 'Rifa: sesión con Paco y Mariana para tu propia página web'],
            ].map(([ic, t]) => (
              <li className="lrow" key={t}>
                <span className="i" aria-hidden>{ic}</span>
                <p>{t}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="trainers">
          <div className="panel tc">
            <Rivets />
            <Image src="/beca/paco.jpg" alt="Paco Anguiano" width={520} height={650} sizes="84px" />
            <div>
              <div className="n">Paco Anguiano</div>
              <div className="r">Entrenador de ventas</div>
            </div>
          </div>
          <div className="panel tc">
            <Rivets />
            <Image src="/beca/mariana.jpg" alt="Mariana Franco" width={520} height={650} sizes="84px" />
            <div>
              <div className="n">Mariana Franco</div>
              <div className="r">Marketing y ventas</div>
            </div>
          </div>
        </div>

        <div className="cta-wrap" id="cta">
          {registroAbierto ? (
            // Regla clave: este botón NUNCA depende de becas_disponibles.
            // Solo lo cierra registro_abierto = false (o que el taller ya empezó).
            <>
              <button className="btn" type="button" onClick={() => show('survey')}>
                Quiero mi beca →
              </button>
              <div className="cta-sub">Te lleva a un formulario rápido para activarla</div>
            </>
          ) : !p.registroAbierto ? (
            <div className="panel closed">
              <h3>Registro cerrado</h3>
              {weStatus === 'ok' ? (
                <p className="form-error" style={{ color: 'var(--boneGray)', margin: 0 }}>
                  ✓ Listo, estás en la lista de espera.
                </p>
              ) : (
                <form onSubmit={submitEspera} noValidate>
                  <p className="cta-sub" style={{ marginTop: 0, marginBottom: 14, textAlign: 'center' }}>
                    Lista de espera (opcional)
                  </p>
                  <div className="fg">
                    <label htmlFor="we-nombre">Nombre completo</label>
                    <input id="we-nombre" type="text" autoComplete="name" placeholder="Tu nombre y apellido" value={we.nombre} onChange={(e) => setWe({ ...we, nombre: e.target.value })} />
                  </div>
                  <div className="fg">
                    <label htmlFor="we-whatsapp">WhatsApp</label>
                    <input id="we-whatsapp" type="tel" autoComplete="tel" placeholder="Con lada, ej. +52 55 1234 5678" value={we.whatsapp} onChange={(e) => setWe({ ...we, whatsapp: e.target.value })} />
                  </div>
                  {weStatus === 'error' && (
                    <p className="form-error" role="alert">
                      Revisa tu nombre y WhatsApp e intenta de nuevo.
                    </p>
                  )}
                  <button className="btn ghost" type="submit" disabled={weStatus === 'sending'}>
                    Anotarme en la lista de espera
                  </button>
                </form>
              )}
            </div>
          ) : null}
        </div>

        <div className="slogan">
          <span className="o">No vendemos motivación.</span> Construimos vendedores.
        </div>
      </div>
      <footer>
        <div className="wrap f">El Búnker del Vendedor · Prospecta sin Rogar · con Paco Anguiano y Mariana Franco</div>
      </footer>
      <div className="hazard" />
    </section>
  );
}
