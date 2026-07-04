import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export default async function VisitasPage() {
  const supabase = await createClient();

  const { data: visits } = await supabase
    .from('visits')
    .select('*, stores(name), profiles:supervisor_id(name)')
    .order('visit_date', { ascending: false })
    .limit(200);

  return (
    <div>
      <h1 className="text-xl font-bold mb-6">Visitas registradas</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left border-b border-gray-200">
              <th className="py-2 pr-4">Data</th>
              <th className="py-2 pr-4">Loja</th>
              <th className="py-2 pr-4">Supervisor</th>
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
                <td className="py-2 pr-4">{v.profiles?.name}</td>
                <td className="py-2 pr-4 text-right">
                  <Link href={`/admin/visitas/${v.id}`} className="text-cyclone-red font-medium">
                    Ver detalhes
                  </Link>
                </td>
              </tr>
            ))}
            {(visits ?? []).length === 0 && (
              <tr>
                <td colSpan={4} className="py-6 text-center text-gray-400">
                  Nenhuma visita registrada ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
