import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import AppShell from '@/components/AppShell';

const navItems = [
  { href: '/supervisor/minhas-lojas', label: 'Minhas lojas' },
  { href: '/supervisor/pendencias', label: 'Pendências' },
  { href: '/supervisor/historico', label: 'Histórico' },
];

export default async function SupervisorLayout({ children }: { children: React.ReactNode }) {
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

  if (profile?.role === 'admin') redirect('/admin/dashboard');

  return (
    <AppShell navItems={navItems} userName={profile?.name ?? ''}>
      {children}
    </AppShell>
  );
}
