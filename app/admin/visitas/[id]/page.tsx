import VisitDetail from '@/components/VisitDetail';

export default async function VisitaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VisitDetail visitId={id} />;
}
