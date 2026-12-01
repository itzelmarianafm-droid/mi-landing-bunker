-- =====================================================================
-- Beca · Prospecta sin Rogar — Base de datos (landing /beca + panel admin)
-- Proyecto Supabase: bunker-diagnostico
-- Pega TODO esto en Supabase → SQL Editor → RUN. Es re-ejecutable y solo
-- AGREGA tablas nuevas: no toca leads, workshop_config ni rayos_x_*.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Configuración: una fila por sesión/cohorte ----------
-- La landing lee siempre la fila con activa = true.
create table if not exists public.beca_config (
  sesion text primary key,                         -- ej. '2026-12-05'
  activa boolean not null default false,
  becas_total int not null default 20,
  becas_disponibles int not null default 20,       -- control MANUAL de urgencia; NO bloquea el botón
  mostrar_barra boolean not null default true,
  registro_abierto boolean not null default true,  -- lo ÚNICO que cierra el registro
  vsl_url text,
  whatsapp_group_url text,
  zoom_url text,
  sesion_inicio timestamptz,                       -- alimenta el contador regresivo
  sesion_fecha_texto text,                         -- vacío = se deriva de sesion_inicio
  sesion_hora_texto text default '9 AM – 2 PM',
  sesion_zona text default 'hora CDMX',
  updated_at timestamptz default now()
);

-- Solo una sesión activa a la vez.
create unique index if not exists beca_config_una_activa
  on public.beca_config (activa) where activa;

-- ---------- Registros de la encuesta ----------
create table if not exists public.beca_registros (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz default now(),
  nombre text not null,
  correo text not null,
  whatsapp text not null,
  que_vende text not null,
  reto_ventas text not null,
  reto_prospectos text not null,
  otros_temas text,
  pregunta_para_entrenadores text,
  como_se_entero text not null,
  sesion text,
  estado text default 'confirmado'
    check (estado in ('confirmado', 'lista_espera', 'no_asistio', 'asistio')),
  utm_source text,
  utm_medium text,
  utm_campaign text
);

-- Lista de espera (registro cerrado) solo pide nombre + WhatsApp: los demás
-- campos se guardan como '' en ese caso.
create index if not exists beca_registros_sesion_idx on public.beca_registros (sesion, estado);

-- ---------- Seguridad (RLS) ----------
-- La landing y el panel acceden SOLO desde el servidor (API routes con la
-- service_role key, que ignora RLS). Activamos RLS sin políticas públicas:
-- con la anon key nadie puede leer ni editar config ni registros.
alter table public.beca_config enable row level security;
alter table public.beca_registros enable row level security;

-- ---------- Sesión inicial: sábado 5 de diciembre 2026, 9:00 AM CDMX ----------
insert into public.beca_config (sesion, activa, sesion_inicio, sesion_fecha_texto)
values ('2026-12-05', true, '2026-12-05T09:00:00-06:00', 'Sábado 5 de diciembre')
on conflict (sesion) do nothing;
