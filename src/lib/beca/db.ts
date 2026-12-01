import { cache } from 'react';
import { DEFAULT_BECA, rowToConfig, type BecaConfig, type BecaRow } from './config';

// Acceso a Supabase (PostgREST) del lado del servidor con la service_role key.
// Mismo patrón que /api/lead y workshop_config.

export function supabaseEnv() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key } : null;
}

export async function sb(path: string, init: RequestInit = {}) {
  const env = supabaseEnv();
  if (!env) throw new Error('Supabase no configurado');
  return fetch(`${env.url}/rest/v1/${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      apikey: env.key,
      Authorization: `Bearer ${env.key}`,
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });
}

/**
 * Config de la sesión activa (beca_config con activa = true).
 * Si no hay Supabase, no hay fila activa o falla, devuelve DEFAULT_BECA (nunca rompe).
 */
export const getBecaConfig = cache(async (): Promise<BecaConfig> => {
  if (!supabaseEnv()) return DEFAULT_BECA;
  try {
    const res = await sb('beca_config?activa=eq.true&select=*&limit=1');
    if (!res.ok) return DEFAULT_BECA;
    const rows = (await res.json()) as BecaRow[];
    return Array.isArray(rows) && rows[0] ? rowToConfig(rows[0]) : DEFAULT_BECA;
  } catch {
    return DEFAULT_BECA;
  }
});

/** Todas las sesiones (para el panel), la más reciente primero. */
export async function getAllBecaConfigs(): Promise<BecaConfig[]> {
  if (!supabaseEnv()) return [];
  try {
    const res = await sb('beca_config?select=*&order=sesion.desc');
    if (!res.ok) return [];
    const rows = (await res.json()) as BecaRow[];
    return Array.isArray(rows) ? rows.map(rowToConfig) : [];
  } catch {
    return [];
  }
}
