import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getResend, buildPendingEmailHtml } from '@/lib/resend';

const FOUR_DAYS_MS = 4 * 24 * 60 * 60 * 1000;

// Este endpoint é chamado automaticamente todo dia pelo Vercel Cron (ver vercel.json).
// Ele mesmo decide, loja por loja, se já passaram 4 dias desde o último e-mail enviado.
export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  const supabase = createAdminClient();
  const resend = getResend();

  // 1. busca todos os itens pendentes (NÃO OK) com dados da loja e do item
  const { data: pending, error } = await supabase
    .from('store_item_status')
    .select(
      '*, stores(id, name, alert_email, active), checklist_items(question, checklist_sections(name))'
    )
    .eq('status', 'not_ok');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const byStore = new Map<string, { store: any; items: any[] }>();
  (pending ?? []).forEach((p: any) => {
    if (!p.stores?.active || !p.stores?.alert_email) return;
    const key = p.stores.id;
    if (!byStore.has(key)) byStore.set(key, { store: p.stores, items: [] });
    byStore.get(key)!.items.push(p);
  });

  const results: { store: string; sent: boolean; reason?: string }[] = [];

  for (const [storeId, { store, items }] of byStore.entries()) {
    // 2. vê quando foi o último e-mail enviado para esta loja
    const { data: lastLog } = await supabase
      .from('email_logs')
      .select('sent_at')
      .eq('store_id', storeId)
      .order('sent_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const shouldSend =
      !lastLog || Date.now() - new Date(lastLog.sent_at).getTime() >= FOUR_DAYS_MS;

    if (!shouldSend) {
      results.push({ store: store.name, sent: false, reason: 'Ainda dentro dos 4 dias.' });
      continue;
    }

    const emailItems = items.map((i) => ({
      section: i.checklist_items?.checklist_sections?.name ?? '-',
      question: i.checklist_items?.question ?? '-',
      observation: i.observation,
      days: i.first_flagged_at
        ? Math.max(0, Math.floor((Date.now() - new Date(i.first_flagged_at).getTime()) / (24 * 60 * 60 * 1000)))
        : 0,
    }));

    try {
      await resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL!,
        to: store.alert_email,
        subject: `Cyclone Checklist - Pendências em aberto: ${store.name}`,
        html: buildPendingEmailHtml(store.name, emailItems),
      });

      await supabase.from('email_logs').insert({
        store_id: storeId,
        sent_to: store.alert_email,
        pending_count: items.length,
      });

      results.push({ store: store.name, sent: true });
    } catch (e: any) {
      results.push({ store: store.name, sent: false, reason: e.message });
    }
  }

  return NextResponse.json({ processed: byStore.size, results });
}
