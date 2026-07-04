import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export default async function HistoricoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: visits } = await supabase
    .from('visits')
    .select('*, stores(name, city)')
    .eq('supervisor_id', user!.id)
    .order('visit_date', { ascending: false })
    .limit(100);

  return (
    <div>
      <h1 className="text-xl font-bold mb-6">Histórico de visitas</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left border-b border-gray-200">
              <th className="py-2 pr-4">Data</th>
              <th className="py-2 pr-4">Loja</th>
              <th className="py-2 pr-4"></th>
            </tr>
          </thead>
          <tbody>
            {(visits ?? []).map((v: any) => (
              <tr key={v.id} className="border-b border-gray-100 last:border-0">
                <td className="py-2 pr-4">
                  {new Date(v.visit_date).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </td>
                <td className="py-2 pr-4 font-medium">{v.stores?.name}</td>
                <td className="py-2 pr-4 text-right">
                  <Link href={`/supervisor/historico/${v.id}`} className="text-cyclone-red font-medium">
                    Ver detalhes
                  </Link>
                </td>
              </tr>
            ))}
            {(visits ?? []).length === 0 && (
              <tr>
                <td colSpan={3} className="py-6 text-center text-gray-400">
                  Você ainda não registrou nenhuma visita.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
