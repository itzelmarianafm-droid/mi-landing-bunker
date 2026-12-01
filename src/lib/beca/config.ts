// =====================================================================
// Beca · Prospecta sin Rogar — configuración de la sesión activa.
// Tabla `beca_config` (una fila por sesión; la landing usa la activa).
// Se lee y escribe SOLO desde el servidor con la service_role key.
// =====================================================================

export interface BecaConfig {
  sesion: string;
  activa: boolean;
  becasTotal: number;
  becasDisponibles: number;
  mostrarBarra: boolean;
  registroAbierto: boolean;
  vslUrl: string;
  whatsappGroupUrl: string;
  zoomUrl: string;
  sesionInicio: string; // ISO con zona
  sesionFechaTexto: string; // vacío = se deriva de sesionInicio
  sesionHoraTexto: string;
  sesionZona: string;
}

export interface BecaRow {
  sesion: string;
  activa?: boolean | null;
  becas_total?: number | null;
  becas_disponibles?: number | null;
  mostrar_barra?: boolean | null;
  registro_abierto?: boolean | null;
  vsl_url?: string | null;
  whatsapp_group_url?: string | null;
  zoom_url?: string | null;
  sesion_inicio?: string | null;
  sesion_fecha_texto?: string | null;
  sesion_hora_texto?: string | null;
  sesion_zona?: string | null;
}

// Valores del demo: se usan si Supabase no está configurado o falla.
export const DEFAULT_BECA: BecaConfig = {
  sesion: '2026-12-05',
  activa: true,
  becasTotal: 20,
  becasDisponibles: 20,
  mostrarBarra: true,
  registroAbierto: true,
  vslUrl: '',
  whatsappGroupUrl: '',
  zoomUrl: '',
  sesionInicio: '2026-12-05T09:00:00-06:00',
  sesionFechaTexto: 'Sábado 5 de diciembre',
  sesionHoraTexto: '9 AM – 2 PM',
  sesionZona: 'hora CDMX',
};

const TZ = 'America/Mexico_City';

const capitalize = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

const validDate = (iso: string) => !!iso && !Number.isNaN(Date.parse(iso));

/** "Sábado 5 de diciembre" — texto del admin o derivado de sesion_inicio. */
export function fechaTexto(cfg: Pick<BecaConfig, 'sesionFechaTexto' | 'sesionInicio'>): string {
  if (cfg.sesionFechaTexto.trim()) return cfg.sesionFechaTexto.trim();
  if (!validDate(cfg.sesionInicio)) return '';
  return capitalize(
    new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ }).format(
      new Date(cfg.sesionInicio)
    )
  );
}

/** Igual que fechaTexto pero con la primera letra en minúscula ("el sábado 5 de diciembre"). */
export function fechaTextoMinuscula(cfg: Pick<BecaConfig, 'sesionFechaTexto' | 'sesionInicio'>): string {
  const f = fechaTexto(cfg);
  return f ? f.charAt(0).toLowerCase() + f.slice(1) : f;
}

/** "sábado" — día de la semana de la sesión. */
export function diaSemana(cfg: Pick<BecaConfig, 'sesionFechaTexto' | 'sesionInicio'>): string {
  if (validDate(cfg.sesionInicio)) {
    return new Intl.DateTimeFormat('es-MX', { weekday: 'long', timeZone: TZ }).format(new Date(cfg.sesionInicio));
  }
  return fechaTextoMinuscula(cfg).split(' ')[0] || 'sábado';
}

/** "9:00 AM" — hora de inicio derivada de sesion_inicio. */
export function horaInicio(cfg: Pick<BecaConfig, 'sesionInicio'>): string {
  if (!validDate(cfg.sesionInicio)) return '9:00 AM';
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ }).format(
    new Date(cfg.sesionInicio)
  );
}

const toInt = (v: unknown, d: number) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= 0 ? n : d;
};

export function rowToConfig(row: BecaRow): BecaConfig {
  return {
    sesion: row.sesion,
    activa: row.activa === true,
    becasTotal: toInt(row.becas_total, DEFAULT_BECA.becasTotal),
    becasDisponibles: toInt(row.becas_disponibles, DEFAULT_BECA.becasDisponibles),
    mostrarBarra: row.mostrar_barra !== false,
    registroAbierto: row.registro_abierto !== false,
    vslUrl: row.vsl_url || '',
    whatsappGroupUrl: row.whatsapp_group_url || '',
    zoomUrl: row.zoom_url || '',
    sesionInicio: row.sesion_inicio || DEFAULT_BECA.sesionInicio,
    sesionFechaTexto: row.sesion_fecha_texto ?? '',
    sesionHoraTexto: row.sesion_hora_texto || DEFAULT_BECA.sesionHoraTexto,
    sesionZona: row.sesion_zona || DEFAULT_BECA.sesionZona,
  };
}

export function configToRow(c: BecaConfig): BecaRow {
  return {
    sesion: c.sesion,
    activa: c.activa,
    becas_total: c.becasTotal,
    becas_disponibles: c.becasDisponibles,
    mostrar_barra: c.mostrarBarra,
    registro_abierto: c.registroAbierto,
    vsl_url: c.vslUrl,
    whatsapp_group_url: c.whatsappGroupUrl,
    zoom_url: c.zoomUrl,
    sesion_inicio: c.sesionInicio,
    sesion_fecha_texto: c.sesionFechaTexto,
    sesion_hora_texto: c.sesionHoraTexto,
    sesion_zona: c.sesionZona,
  };
}
