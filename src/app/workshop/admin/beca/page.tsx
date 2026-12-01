import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/beca/admin';
import { getAllBecaConfigs, supabaseEnv } from '@/lib/beca/db';
import BecaAdmin from '@/components/beca/BecaAdmin';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Panel · Beca Prospecta sin Rogar',
  robots: { index: false, follow: false },
};

export default async function BecaAdminPage() {
  if (!(await isAdmin())) redirect('/workshop/admin/login');
  const sesiones = await getAllBecaConfigs();
  return <BecaAdmin sesiones={sesiones} supabaseOk={!!supabaseEnv()} />;
}
