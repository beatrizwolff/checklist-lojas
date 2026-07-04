'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Profile } from '@/lib/types';

interface StoreLite {
  id: string;
  name: string;
  supervisor_id: string | null;
}

export default function SupervisorsManager({
  initialSupervisors,
  stores,
}: {
  initialSupervisors: Profile[];
  stores: StoreLite[];
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [resetTarget, setResetTarget] = useState<Profile | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const res = await fetch('/api/admin/create-supervisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error || 'Erro ao criar supervisor.');
      return;
    }

    setShowForm(false);
    setName('');
    setEmail('');
    setPassword('');
    router.refresh();
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setResetMsg(null);

    const res = await fetch('/api/admin/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: resetTarget.id, newPassword }),
    });
    const data = await res.json();

    if (!res.ok) {
      setResetMsg(data.error || 'Erro ao redefinir senha.');
      return;
    }

    setResetMsg('Senha atualizada com sucesso!');
    setNewPassword('');
  }

  function storesOf(supervisorId: string) {
    return stores.filter((s) => s.supervisor_id === supervisorId).map((s) => s.name);
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          + Novo supervisor
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="card mb-6 space-y-3">
          <h2 className="font-bold">Novo supervisor</h2>
          <div>
            <label className="block text-sm font-medium mb-1">Nome *</label>
            <input required className="input-field" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">E-mail de login *</label>
            <input
              type="email"
              required
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Senha provisória *</label>
            <input
              type="text"
              required
              minLength={6}
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="mínimo 6 caracteres"
            />
          </div>
          {error && <p className="text-cyclone-red text-sm">{error}</p>}
          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Criando...' : 'Criar acesso'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {resetTarget && (
        <form onSubmit={handleResetPassword} className="card mb-6 space-y-3">
          <h2 className="font-bold">Redefinir senha de {resetTarget.name}</h2>
          <input
            type="text"
            required
            minLength={6}
            className="input-field"
            placeholder="Nova senha (mínimo 6 caracteres)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          {resetMsg && <p className="text-sm">{resetMsg}</p>}
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">
              Salvar nova senha
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setResetTarget(null);
                setResetMsg(null);
              }}
            >
              Fechar
            </button>
          </div>
        </form>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left border-b border-gray-200">
              <th className="py-2 pr-4">Nome</th>
              <th className="py-2 pr-4">E-mail de login</th>
              <th className="py-2 pr-4">Lojas responsável</th>
              <th className="py-2 pr-4"></th>
            </tr>
          </thead>
          <tbody>
            {initialSupervisors.map((s) => (
              <tr key={s.id} className="border-b border-gray-100 last:border-0">
                <td className="py-2 pr-4 font-medium">{s.name}</td>
                <td className="py-2 pr-4">{s.email}</td>
                <td className="py-2 pr-4">{storesOf(s.id).join(', ') || '-'}</td>
                <td className="py-2 pr-4 text-right">
                  <button className="text-cyclone-red font-medium" onClick={() => setResetTarget(s)}>
                    Redefinir senha
                  </button>
                </td>
              </tr>
            ))}
            {initialSupervisors.length === 0 && (
              <tr>
                <td colSpan={4} className="py-6 text-center text-gray-400">
                  Nenhum supervisor cadastrado ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-gray-500 mt-3">
        Dica: a atribuição de qual loja cada supervisor cuida é feita na página{' '}
        <strong>Lojas</strong>.
      </p>
    </div>
  );
}
