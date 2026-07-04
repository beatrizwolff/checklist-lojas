import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export default async function MinhasLojasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: stores } = await supabase
    .from('stores')
    .select('*')
    .eq('supervisor_id', user!.id)
    .eq('active', true)
    .order('name');

  return (
    <div>
      <h1 className="text-xl font-bold mb-6">Minhas lojas</h1>
      <div className="grid md:grid-cols-2 gap-4">
        {(stores ?? []).map((store) => (
          <div key={store.id} className="card flex items-center justify-between">
            <div>
              <p className="font-bold">{store.name}</p>
              <p className="text-sm text-gray-500">{store.city}</p>
            </div>
            <Link href={`/supervisor/visita/${store.id}`} className="btn-primary whitespace-nowrap">
              Fazer visita
            </Link>
          </div>
        ))}
        {(stores ?? []).length === 0 && (
          <p className="text-gray-500">Nenhuma loja atribuída a você ainda. Fale com a administração.</p>
        )}
      </div>
    </div>
  );
}
