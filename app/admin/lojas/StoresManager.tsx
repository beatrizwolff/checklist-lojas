'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Store } from '@/lib/types';

interface SupervisorOption {
  id: string;
  name: string;
}

const emptyForm = {
  id: '',
  name: '',
  address: '',
  city: '',
  supervisor_id: '',
  alert_email: '',
  active: true,
};

export default function StoresManager({
  initialStores,
  supervisors,
}: {
  initialStores: Store[];
  supervisors: SupervisorOption[];
}) {
  const supabase = createClient();
  const router = useRouter();
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openNew() {
    setForm(emptyForm);
    setEditing(true);
    setError(null);
  }

  function openEdit(store: Store) {
    setForm({
      id: store.id,
      name: store.name,
      address: store.address ?? '',
      city: store.city ?? '',
      supervisor_id: store.supervisor_id ?? '',
      alert_email: store.alert_email ?? '',
      active: store.active,
    });
    setEditing(true);
    setError(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      name: form.name,
      address: form.address || null,
      city: form.city || null,
      supervisor_id: form.supervisor_id || null,
      alert_email: form.alert_email || null,
      active: form.active,
    };

    const { error } = form.id
      ? await supabase.from('stores').update(payload).eq('id', form.id)
      : await supabase.from('stores').insert(payload);

    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    setEditing(false);
    router.refresh();
  }

  async function handleToggleActive(store: Store) {
    await supabase.from('stores').update({ active: !store.active }).eq('id', store.id);
    router.refresh();
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={openNew}>
          + Nova loja
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="card mb-6 space-y-3">
          <h2 className="font-bold">{form.id ? 'Editar loja' : 'Nova loja'}</h2>

          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Nome da loja *</label>
              <input
                required
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Cidade</label>
              <input
                className="input-field"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Endereço</label>
            <input
              className="input-field"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Supervisor responsável</label>
              <select
                className="input-field"
                value={form.supervisor_id}
                onChange={(e) => setForm({ ...form, supervisor_id: e.target.value })}
              >
                <option value="">Sem supervisor definido</option>
                {supervisors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                E-mail para alertas de pendência
              </label>
              <input
                type="email"
                className="input-field"
                placeholder="supervisor@cyclone.com"
                value={form.alert_email}
                onChange={(e) => setForm({ ...form, alert_email: e.target.value })}
              />
            </div>
          </div>

          {error && <p className="text-cyclone-red text-sm">{error}</p>}

          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left border-b border-gray-200">
              <th className="py-2 pr-4">Loja</th>
              <th className="py-2 pr-4">Cidade</th>
              <th className="py-2 pr-4">Supervisor</th>
              <th className="py-2 pr-4">E-mail de alerta</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4"></th>
            </tr>
          </thead>
          <tbody>
            {initialStores.map((store) => (
              <tr key={store.id} className="border-b border-gray-100 last:border-0">
                <td className="py-2 pr-4 font-medium">{store.name}</td>
                <td className="py-2 pr-4">{store.city || '-'}</td>
                <td className="py-2 pr-4">{store.profiles?.name || '-'}</td>
                <td className="py-2 pr-4">{store.alert_email || '-'}</td>
                <td className="py-2 pr-4">
                  <span className={store.active ? 'badge-ok' : 'badge-not-ok'}>
                    {store.active ? 'Ativa' : 'Inativa'}
                  </span>
                </td>
                <td className="py-2 pr-4 text-right whitespace-nowrap">
                  <button
                    className="text-cyclone-red font-medium mr-3"
                    onClick={() => openEdit(store)}
                  >
                    Editar
                  </button>
                  <button className="text-gray-500" onClick={() => handleToggleActive(store)}>
                    {store.active ? 'Desativar' : 'Ativar'}
                  </button>
                </td>
              </tr>
            ))}
            {initialStores.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-gray-400">
                  Nenhuma loja cadastrada ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
