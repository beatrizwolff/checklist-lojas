import { Resend } from 'resend';

export function getResend() {
  return new Resend(process.env.RESEND_API_KEY);
}

export function buildPendingEmailHtml(storeName: string, items: { section: string; question: string; observation: string | null; days: number }[]) {
  const rows = items
    .map(
      (i) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #eee;font-size:13px;color:#555;">${i.section}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;font-size:13px;"><strong>${i.question}</strong></td>
        <td style="padding:8px;border-bottom:1px solid #eee;font-size:13px;">${i.observation ?? '-'}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;font-size:13px;color:#E30613;font-weight:bold;">${i.days} dia(s)</td>
      </tr>`
    )
    .join('');

  return `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;">
    <div style="background:#0A0A0A;padding:16px 24px;">
      <span style="color:#fff;font-size:18px;font-weight:bold;">CYCLONE</span>
    </div>
    <div style="padding:24px;background:#fff;">
      <h2 style="color:#0A0A0A;">Pendências em aberto — ${storeName}</h2>
      <p style="color:#555;font-size:14px;">
        A loja <strong>${storeName}</strong> possui os itens abaixo marcados como <strong>NÃO OK</strong>
        na última visita do supervisor, ainda sem resolução:
      </p>
      <table style="width:100%;border-collapse:collapse;margin-top:12px;">
        <thead>
          <tr style="background:#f5f5f5;text-align:left;">
            <th style="padding:8px;font-size:12px;color:#888;">Seção</th>
            <th style="padding:8px;font-size:12px;color:#888;">Item</th>
            <th style="padding:8px;font-size:12px;color:#888;">Observação</th>
            <th style="padding:8px;font-size:12px;color:#888;">Em aberto há</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <p style="color:#999;font-size:12px;margin-top:24px;">
        Este e-mail é enviado automaticamente a cada 4 dias enquanto houver pendências em aberto nesta loja.
        Acesse o app Cyclone Checklist para marcar os itens como resolvidos.
      </p>
    </div>
  </div>`;
}
