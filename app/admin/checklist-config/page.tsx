import { createClient } from '@/lib/supabase/server';
import ChecklistConfigManager from './ChecklistConfigManager';

export default async function ChecklistConfigPage() {
  const supabase = await createClient();

  const { data: sections } = await supabase
    .from('checklist_sections')
    .select('*, checklist_items(*)')
    .order('sort_order');

  const sorted = (sections ?? []).map((s) => ({
    ...s,
    checklist_items: (s.checklist_items ?? []).sort((a: any, b: any) => a.sort_order - b.sort_order),
  }));

  return (
    <div>
      <h1 className="text-xl font-bold mb-2">Configuração do checklist</h1>
      <p className="text-sm text-gray-500 mb-6">
        Edite aqui as seções e perguntas que os supervisores respondem em cada visita. Alterações
        valem para as próximas visitas.
      </p>
      <ChecklistConfigManager initialSections={sorted} />
    </div>
  );
}
