import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import AppShell from '@/components/AppShell';

const navItems = [
  { href: '/admin/dashboard', label: 'Painel' },
  { href: '/admin/lojas', label: 'Lojas' },
  { href: '/admin/supervisores', label: 'Supervisores' },
  { href: '/admin/checklist-config', label: 'Checklist' },
  { href: '/admin/visitas', label: 'Visitas' },
  { href: '/admin/pendencias', label: 'Pendências' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, name')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') redirect('/supervisor/minhas-lojas');

  return (
    <AppShell navItems={navItems} userName={profile.name}>
      {children}
    </AppShell>
  );
}
