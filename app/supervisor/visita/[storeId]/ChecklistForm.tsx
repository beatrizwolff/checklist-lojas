'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { ChecklistSection, ItemStatus } from '@/lib/types';

interface AnswerState {
  status?: ItemStatus;
  observation: string;
  photo?: File;
}

export default function ChecklistForm({
  storeId,
  sections,
}: {
  storeId: string;
  sections: ChecklistSection[];
}) {
  const supabase = createClient();
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allItems = sections.flatMap((s) => s.checklist_items ?? []);
  const answeredCount = allItems.filter((i) => answers[i.id]?.status).length;

  function setStatus(itemId: string, status: ItemStatus) {
    setAnswers((prev) => ({ ...prev, [itemId]: { ...prev[itemId], status, observation: prev[itemId]?.observation ?? '' } }));
  }

  function setObservation(itemId: string, observation: string) {
    setAnswers((prev) => ({ ...prev, [itemId]: { ...prev[itemId], observation, status: prev[itemId]?.status } }));
  }

  function setPhoto(itemId: string, file: File | undefined) {
    setAnswers((prev) => ({ ...prev, [itemId]: { ...prev[itemId], photo: file, status: prev[itemId]?.status, observation: prev[itemId]?.observation ?? '' } }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const missing = allItems.filter((i) => !answers[i.id]?.status);
    if (missing.length > 0) {
      setError(`Faltam ${missing.length} item(ns) para marcar OK ou NÃO OK.`);
      return;
    }

    const notOkMissingObs = allItems.filter(
      (i) => answers[i.id]?.status === 'not_ok' && !answers[i.id]?.observation?.trim()
    );
    if (notOkMissingObs.length > 0) {
      setError('Todo item marcado como NÃO OK precisa de uma observação explicando o motivo.');
      return;
    }

    setSubmitting(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    // 1. cria a visita
    const { data: visit, error: visitError } = await supabase
      .from('visits')
      .insert({ store_id: storeId, supervisor_id: user!.id, notes: notes || null })
      .select()
      .single();

    if (visitError || !visit) {
      setError(visitError?.message || 'Erro ao criar a visita.');
      setSubmitting(false);
      return;
    }

    // 2. sobe as fotos dos itens NÃO OK que tiverem foto
    const rows = [];
    for (const item of allItems) {
      const ans = answers[item.id];
      let photoUrl: string | null = null;

      if (ans.photo) {
        const ext = ans.photo.name.split('.').pop();
        const path = `${storeId}/${visit.id}/${item.id}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('checklist-photos')
          .upload(path, ans.photo, { upsert: true });

        if (!uploadError) {
          const { data: publicUrl } = supabase.storage.from('checklist-photos').getPublicUrl(path);
          photoUrl = publicUrl.publicUrl;
        }
      }

      rows.push({
        visit_id: visit.id,
        checklist_item_id: item.id,
        status: ans.status,
        observation: ans.observation || null,
        photo_url: photoUrl,
      });
    }

    // 3. grava todas as respostas de uma vez
    const { error: answersError } = await supabase.from('visit_answers').insert(rows);

    setSubmitting(false);

    if (answersError) {
      setError(answersError.message);
      return;
    }

    router.push('/supervisor/minhas-lojas');
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-24">
      <div className="sticky top-16 z-[5] bg-cyclone-light/95 backdrop-blur py-2">
        <div className="card !p-3 flex items-center justify-between">
          <span className="text-sm font-medium">
            {answeredCount} / {allItems.length} respondidos
          </span>
          <div className="w-40 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-cyclone-red transition-all"
              style={{ width: `${allItems.length ? (answeredCount / allItems.length) * 100 : 0}%` }}
            />
          </div>
        </div>
      </div>

      {sections.map((section) => (
        <div key={section.id} className="card">
          <h2 className="font-bold mb-4">{section.name}</h2>
          <ul className="space-y-4">
            {(section.checklist_items ?? []).map((item) => {
              const ans = answers[item.id];
              return (
                <li key={item.id} className="border-b border-gray-100 last:border-0 pb-4 last:pb-0">
                  <p className="text-sm font-medium mb-2">{item.question}</p>
                  <div className="flex gap-2 mb-2">
                    <button
                      type="button"
                      onClick={() => setStatus(item.id, 'ok')}
                      className={`flex-1 py-2 rounded-md text-sm font-bold border-2 transition-colors ${
                        ans?.status === 'ok'
                          ? 'bg-green-600 border-green-600 text-white'
                          : 'border-gray-300 text-gray-500 hover:border-green-500'
                      }`}
                    >
                      OK
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus(item.id, 'not_ok')}
                      className={`flex-1 py-2 rounded-md text-sm font-bold border-2 transition-colors ${
                        ans?.status === 'not_ok'
                          ? 'bg-cyclone-red border-cyclone-red text-white'
                          : 'border-gray-300 text-gray-500 hover:border-cyclone-red'
                      }`}
                    >
                      NÃO OK
                    </button>
                  </div>

                  {ans?.status === 'not_ok' && (
                    <div className="space-y-2 bg-red-50 p-3 rounded-md">
                      <textarea
                        required
                        className="input-field"
                        placeholder="Explique o motivo (obrigatório)..."
                        value={ans.observation}
                        onChange={(e) => setObservation(item.id, e.target.value)}
                        rows={2}
                      />
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => setPhoto(item.id, e.target.files?.[0])}
                        className="text-sm"
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      <div className="card">
        <label className="block text-sm font-medium mb-1">Observações gerais da visita (opcional)</label>
        <textarea
          className="input-field"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      {error && <p className="text-cyclone-red text-sm font-medium">{error}</p>}

      <button type="submit" disabled={submitting} className="btn-primary w-full text-base py-3">
        {submitting ? 'Enviando...' : 'Finalizar e enviar checklist'}
      </button>
    </form>
  );
}
