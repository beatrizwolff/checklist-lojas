import { createClient } from '@/lib/supabase/server';
import SupervisorsManager from './SupervisorsManager';

export default async function SupervisoresPage() {
  const supabase = await createClient();

  const [{ data: supervisors }, { data: stores }] = await Promise.all([
    supabase.from('profiles').select('*').eq('role', 'supervisor').order('name'),
    supabase.from('stores').select('id, name, supervisor_id'),
  ]);

  return (
    <div>
      <h1 className="text-xl font-bold mb-6">Supervisores</h1>
      <SupervisorsManager initialSupervisors={supervisors ?? []} stores={stores ?? []} />
    </div>
  );
}
