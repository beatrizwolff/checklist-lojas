import { createClient } from '@/lib/supabase/server';
import StoresManager from './StoresManager';

export default async function LojasPage() {
  const supabase = await createClient();

  const [{ data: stores }, { data: supervisors }] = await Promise.all([
    supabase.from('stores').select('*, profiles:supervisor_id(id, name)').order('name'),
    supabase.from('profiles').select('id, name').eq('role', 'supervisor').order('name'),
  ]);

  return (
    <div>
      <h1 className="text-xl font-bold mb-6">Lojas</h1>
      <StoresManager initialStores={stores ?? []} supervisors={supervisors ?? []} />
    </div>
  );
}
