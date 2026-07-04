import { createClient } from '@/lib/supabase/server';
import { differenceInCalendarDays } from 'date-fns';

export default async function PendingList({ supervisorId }: { supervisorId?: string }) {
  const supabase = await createClient();

  let query = supabase
    .from('store_item_status')
    .select(
      '*, stores(id, name, city, supervisor_id), checklist_items(question, checklist_sections(name))'
    )
    .eq('status', 'not_ok')
    .order('first_flagged_at', { ascending: true });

  const { data: pending } = await query;

  const filtered = supervisorId
    ? (pending ?? []).filter((p: any) => p.stores?.supervisor_id === supervisorId)
    : pending ?? [];

  const byStore = new Map<string, { name: string; city: string; items: any[] }>();
  filtered.forEach((p: any) => {
    const key = p.stores?.id;
    if (!byStore.has(key)) byStore.set(key, { name: p.stores?.name, city: p.stores?.city, items: [] });
    byStore.get(key)!.items.push(p);
  });

  if (byStore.size === 0) {
    return (
      <div className="card text-center py-10">
        <p className="text-gray-500">Nenhuma pendência em aberto. 🎉</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {[...byStore.entries()].map(([storeId, store]) => (
        <div key={storeId} className="card">
          <h2 className="font-bold mb-3">
            {store.name} <span className="text-gray-400 font-normal">• {store.city}</span>
          </h2>
          <ul className="space-y-3">
            {store.items.map((item: any) => {
              const days = item.first_flagged_at
                ? differenceInCalendarDays(new Date(), new Date(item.first_flagged_at))
                : 0;
              return (
                <li key={item.checklist_item_id} className="border-b border-gray-100 last:border-0 pb-3 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-gray-400">
                        {item.checklist_items?.checklist_sections?.name}
                      </p>
                      <p className="text-sm font-medium">{item.checklist_items?.question}</p>
                    </div>
                    <span className="badge-not-ok whitespace-nowrap">
                      {days === 0 ? 'hoje' : `há ${days} dia${days > 1 ? 's' : ''}`}
                    </span>
                  </div>
                  {item.observation && (
                    <p className="text-sm text-gray-600 mt-1">Obs: {item.observation}</p>
                  )}
                  {item.photo_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.photo_url}
                      alt="Foto da pendência"
                      className="mt-2 rounded-md max-h-48 border border-gray-200"
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
