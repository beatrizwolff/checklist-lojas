import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export default async function AdminDashboard() {
  const supabase = await createClient();

  const [{ count: storesCount }, { count: supervisorsCount }, { count: pendingCount }, { count: visitsCount }] =
    await Promise.all([
      supabase.from('stores').select('*', { count: 'exact', head: true }).eq('active', true),
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'supervisor'),
      supabase.from('store_item_status').select('*', { count: 'exact', head: true }).eq('status', 'not_ok'),
      supabase.from('visits').select('*', { count: 'exact', head: true }),
    ]);

  const cards = [
    { label: 'Lojas ativas', value: storesCount ?? 0, href: '/admin/lojas' },
    { label: 'Supervisores', value: supervisorsCount ?? 0, href: '/admin/supervisores' },
    { label: 'Pendências abertas', value: pendingCount ?? 0, href: '/admin/pendencias', highlight: true },
    { label: 'Visitas registradas', value: visitsCount ?? 0, href: '/admin/visitas' },
  ];

  return (
    <div>
      <h1 className="text-xl font-bold mb-6">Painel geral</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className={`card hover:shadow-md transition-shadow ${c.highlight && c.value > 0 ? 'border-cyclone-red' : ''}`}
          >
            <p className="text-3xl font-bold">{c.value}</p>
            <p className="text-sm text-gray-500 mt-1">{c.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
