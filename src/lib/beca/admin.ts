import { cookies } from 'next/headers';
import { isValidToken, COOKIE_NAME } from '@/lib/workshop/auth';

// El panel de la beca usa la MISMA sesión que /workshop/admin.
export async function isAdmin() {
  const c = await cookies();
  return isValidToken(c.get(COOKIE_NAME)?.value);
}

export const unauthorized = () => Response.json({ ok: false, error: 'no autorizado' }, { status: 401 });
