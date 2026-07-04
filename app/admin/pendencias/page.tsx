import PendingList from '@/components/PendingList';

export default function AdminPendenciasPage() {
  return (
    <div>
      <h1 className="text-xl font-bold mb-6">Pendências (todas as lojas)</h1>
      <PendingList />
    </div>
  );
}
