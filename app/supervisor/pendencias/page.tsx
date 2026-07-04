import { createClient } from '@/lib/supabase/server';
import PendingList from '@/components/PendingList';

export default async function SupervisorPendenciasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div>
      <h1 className="text-xl font-bold mb-6">Minhas pendências</h1>
      <PendingList supervisorId={user!.id} />
    </div>
  );
}
