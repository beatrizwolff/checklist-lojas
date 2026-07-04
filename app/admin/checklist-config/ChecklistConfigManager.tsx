'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { ChecklistSection } from '@/lib/types';

export default function ChecklistConfigManager({
  initialSections,
}: {
  initialSections: ChecklistSection[];
}) {
  const supabase = createClient();
  const router = useRouter();
  const [newSectionName, setNewSectionName] = useState('');
  const [newItemText, setNewItemText] = useState<Record<string, string>>({});

  async function addSection(e: React.FormEvent) {
    e.preventDefault();
    if (!newSectionName.trim()) return;
    const maxOrder = Math.max(0, ...initialSections.map((s) => s.sort_order));
    await supabase
      .from('checklist_sections')
      .insert({ name: newSectionName.trim(), sort_order: maxOrder + 1 });
    setNewSectionName('');
    router.refresh();
  }

  async function renameSection(id: string, name: string) {
    await supabase.from('checklist_sections').update({ name }).eq('id', id);
    router.refresh();
  }

  async function removeSection(id: string) {
    if (!confirm('Remover esta seção e todas as perguntas dela? Isso não apaga o histórico de visitas já feitas.')) return;
    await supabase.from('checklist_sections').update({ active: false }).eq('id', id);
    router.refresh();
  }

  async function addItem(sectionId: string) {
    const text = (newItemText[sectionId] || '').trim();
    if (!text) return;
    const section = initialSections.find((s) => s.id === sectionId);
    const maxOrder = Math.max(0, ...(section?.checklist_items?.map((i) => i.sort_order) ?? [0]));
    await supabase
      .from('checklist_items')
      .insert({ section_id: sectionId, question: text, sort_order: maxOrder + 1 });
    setNewItemText({ ...newItemText, [sectionId]: '' });
    router.refresh();
  }

  async function renameItem(id: string, question: string) {
    await supabase.from('checklist_items').update({ question }).eq('id', id);
    router.refresh();
  }

  async function removeItem(id: string) {
    if (!confirm('Remover esta pergunta do checklist?')) return;
    await supabase.from('checklist_items').update({ active: false }).eq('id', id);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={addSection} className="card flex gap-2">
        <input
          className="input-field"
          placeholder="Nome da nova seção (ex: Arrumação vitrine)"
          value={newSectionName}
          onChange={(e) => setNewSectionName(e.target.value)}
        />
        <button className="btn-primary whitespace-nowrap">+ Seção</button>
      </form>

      {initialSections
        .filter((s) => s.active)
        .map((section) => (
          <div key={section.id} className="card">
            <div className="flex items-center justify-between mb-3">
              <input
                className="font-bold text-lg border-none focus:outline-none focus:ring-1 focus:ring-cyclone-red rounded px-1 -ml-1"
                defaultValue={section.name}
                onBlur={(e) => e.target.value !== section.name && renameSection(section.id, e.target.value)}
              />
              <button
                className="text-xs text-gray-400 hover:text-cyclone-red"
                onClick={() => removeSection(section.id)}
              >
                remover seção
              </button>
            </div>

            <ul className="space-y-2 mb-3">
              {(section.checklist_items ?? [])
                .filter((i) => i.active)
                .map((item) => (
                  <li key={item.id} className="flex items-center gap-2">
                    <input
                      className="input-field flex-1"
                      defaultValue={item.question}
                      onBlur={(e) =>
                        e.target.value !== item.question && renameItem(item.id, e.target.value)
                      }
                    />
                    <button
                      className="text-xs text-gray-400 hover:text-cyclone-red"
                      onClick={() => removeItem(item.id)}
                    >
                      remover
                    </button>
                  </li>
                ))}
            </ul>

            <div className="flex gap-2">
              <input
                className="input-field flex-1"
                placeholder="Nova pergunta..."
                value={newItemText[section.id] || ''}
                onChange={(e) => setNewItemText({ ...newItemText, [section.id]: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addItem(section.id))}
              />
              <button className="btn-secondary whitespace-nowrap" onClick={() => addItem(section.id)}>
                + Pergunta
              </button>
            </div>
          </div>
        ))}
    </div>
  );
}
