import { createClient } from '@/lib/supabase/server';

export default async function VisitDetail({ visitId }: { visitId: string }) {
  const supabase = await createClient();

  const { data: visit } = await supabase
    .from('visits')
    .select('*, stores(name, city), profiles:supervisor_id(name)')
    .eq('id', visitId)
    .single();

  if (!visit) {
    return <p className="text-gray-500">Visita não encontrada.</p>;
  }

  const { data: answers } = await supabase
    .from('visit_answers')
    .select('*, checklist_items(question, section_id, checklist_sections(name, sort_order))')
    .eq('visit_id', visitId);

  const bySection = new Map<string, { name: string; order: number; items: any[] }>();
  (answers ?? []).forEach((a: any) => {
    const sec = a.checklist_items?.checklist_sections;
    const key = sec?.name ?? 'Outros';
    if (!bySection.has(key)) bySection.set(key, { name: key, order: sec?.sort_order ?? 999, items: [] });
    bySection.get(key)!.items.push(a);
  });
  const sections = [...bySection.values()].sort((a, b) => a.order - b.order);

  return (
    <div>
      <div className="card mb-6">
        <h1 className="text-xl font-bold">{visit.stores?.name}</h1>
        <p className="text-sm text-gray-500">
          {visit.stores?.city} • Supervisor: {visit.profiles?.name} •{' '}
          {new Date(visit.visit_date).toLocaleString('pt-BR')}
        </p>
        {visit.notes && <p className="text-sm mt-2 italic">"{visit.notes}"</p>}
      </div>

      <div className="space-y-6">
        {sections.map((section) => (
          <div key={section.name} className="card">
            <h2 className="font-bold mb-3">{section.name}</h2>
            <ul className="space-y-3">
              {section.items.map((a) => (
                <li key={a.id} className="border-b border-gray-100 last:border-0 pb-3 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm">{a.checklist_items?.question}</p>
                    <span className={a.status === 'ok' ? 'badge-ok' : 'badge-not-ok'}>
                      {a.status === 'ok' ? 'OK' : 'NÃO OK'}
                    </span>
                  </div>
                  {a.observation && (
                    <p className="text-sm text-gray-600 mt-1">Obs: {a.observation}</p>
                  )}
                  {a.photo_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={a.photo_url}
                      alt="Foto da pendência"
                      className="mt-2 rounded-md max-h-56 border border-gray-200"
                    />
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
