import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import ChecklistForm from './ChecklistForm';

export default async function VisitaPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();

  const { data: store } = await supabase.from('stores').select('*').eq('id', storeId).single();
  if (!store) notFound();

  const { data: sections } = await supabase
    .from('checklist_sections')
    .select('*, checklist_items(*)')
    .eq('active', true)
    .order('sort_order');

  const cleanSections = (sections ?? []).map((s) => ({
    ...s,
    checklist_items: (s.checklist_items ?? [])
      .filter((i: any) => i.active)
      .sort((a: any, b: any) => a.sort_order - b.sort_order),
  }));

  return (
    <div>
      <h1 className="text-xl font-bold mb-1">Visita: {store.name}</h1>
      <p className="text-sm text-gray-500 mb-6">{store.city}</p>
      <ChecklistForm storeId={store.id} sections={cleanSections} />
    </div>
  );
}
