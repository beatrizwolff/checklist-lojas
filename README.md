# Cyclone Checklist — App de Visitas dos Supervisores

App para os supervisores da Cyclone registrarem o checklist de visita em cada loja, com alertas
automáticos de pendências e e-mails recorrentes a cada 4 dias.

- **Frontend + Backend:** Next.js 14 (hospedado na Vercel)
- **Banco de dados + Autenticação + Armazenamento de fotos:** Supabase
- **E-mails automáticos:** Resend
- **Código-fonte:** GitHub

Este guia assume que você **nunca usou** nenhuma dessas ferramentas. Siga na ordem.

---

## Parte 1 — Criar o projeto no Supabase

1. Acesse https://supabase.com e crie uma conta gratuita (pode entrar com GitHub).
2. Clique em **New Project**.
   - Nome: `cyclone-checklist`
   - Senha do banco: gere uma senha forte e **guarde em local seguro** (não é a mesma coisa das
     chaves de API que usaremos depois).
   - Região: escolha `South America (São Paulo)`.
3. Aguarde uns 2 minutos até o projeto ficar pronto.
4. No menu lateral, vá em **SQL Editor** → **New query**.
5. Abra o arquivo `supabase/schema.sql` deste projeto, copie **todo o conteúdo** e cole no editor.
6. Clique em **Run**. Isso cria todas as tabelas, regras de segurança e já cadastra o checklist
   inicial da Cyclone (você poderá editar tudo depois, dentro do app).
7. Vá em **Project Settings** (ícone de engrenagem) → **API**. Anote 3 valores, você vai precisar
   deles daqui a pouco:
   - **Project URL** → vai virar `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → vai virar `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** (clique em "Reveal") → vai virar `SUPABASE_SERVICE_ROLE_KEY`
     ⚠️ Essa chave é secreta, tem acesso total ao banco. Nunca a compartilhe nem coloque no
     código do GitHub.

### Criar o seu usuário administrador

1. No menu lateral do Supabase, vá em **Authentication** → **Users** → **Add user** → **Create new user**.
2. Preencha seu e-mail e uma senha. Marque **Auto Confirm User**.
3. Depois de criado, vá em **Table Editor** → tabela `profiles`. Vai aparecer uma linha criada
   automaticamente com seu usuário. Clique nela e mude a coluna `role` de `supervisor` para
   `admin`. Salve.

Pronto, esse é o login que você (administradora) vai usar no app.

---

## Parte 2 — Criar o projeto no Resend (envio de e-mails)

1. Acesse https://resend.com e crie uma conta gratuita.
2. Vá em **API Keys** → **Create API Key**. Copie a chave (começa com `re_`) → vai virar
   `RESEND_API_KEY`.
3. Vá em **Domains** → **Add Domain** e siga as instruções para verificar um domínio seu (ex:
   `cyclone.com.br`), adicionando os registros DNS que o Resend pedir.
   - **Não tem um domínio próprio ainda?** Você pode usar o domínio de testes do Resend
     temporariamente, mas ele só envia e-mails para o seu próprio e-mail cadastrado — ótimo para
     testar, mas para os supervisores receberem de verdade, você vai precisar verificar um
     domínio próprio (recomendo assim que possível).
4. Depois do domínio verificado, defina o e-mail remetente, por exemplo
   `alertas@cyclone.com.br` → vai virar `RESEND_FROM_EMAIL`.

---

## Parte 3 — Subir o código no GitHub

1. Crie uma conta em https://github.com se ainda não tiver.
2. Clique em **New repository**. Nome: `cyclone-checklist`. Deixe como **Private**. Não marque
   nenhuma opção de inicialização (README, .gitignore etc — já vêm no projeto).
3. No seu computador, extraia o arquivo `.zip` deste projeto em uma pasta.
4. Abra o **Terminal** (Mac/Linux) ou **PowerShell/Git Bash** (Windows) dentro dessa pasta e rode,
   um comando de cada vez:

```bash
git init
git add .
git commit -m "Primeira versão do app Cyclone Checklist"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/cyclone-checklist.git
git push -u origin main
```

   (troque `SEU-USUARIO` pelo seu nome de usuário do GitHub). Se pedir login, use seu usuário e um
   **Personal Access Token** (o GitHub explica como gerar um, em vez da senha normal).

> Não tem o Git instalado ou prefere não usar terminal? O GitHub Desktop
> (https://desktop.github.com) faz o mesmo processo de forma visual: abra o app, "Add local
> repository", selecione a pasta do projeto, e use os botões "Commit" e "Publish repository".

---

## Parte 4 — Deploy na Vercel

1. Acesse https://vercel.com e crie uma conta (entre com GitHub para facilitar).
2. Clique em **Add New** → **Project**.
3. Selecione o repositório `cyclone-checklist` que você acabou de subir no GitHub e clique em
   **Import**.
4. Antes de clicar em "Deploy", abra a seção **Environment Variables** e adicione, uma por vez
   (nome à esquerda, valor à direita):

| Nome                            | Valor                                             |
|----------------------------------|----------------------------------------------------|
| `NEXT_PUBLIC_SUPABASE_URL`       | a Project URL do Supabase (Parte 1)                |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`  | a anon public key do Supabase (Parte 1)            |
| `SUPABASE_SERVICE_ROLE_KEY`      | a service_role key do Supabase (Parte 1)           |
| `RESEND_API_KEY`                 | a API key do Resend (Parte 2)                      |
| `RESEND_FROM_EMAIL`              | o e-mail remetente configurado no Resend (Parte 2) |
| `CRON_SECRET`                    | invente uma senha aleatória qualquer (ex: use https://1password.com/password-generator) |
| `NEXT_PUBLIC_APP_URL`            | deixe em branco por enquanto, você edita depois    |

5. Clique em **Deploy**. Em 1–2 minutos o app estará no ar, em uma URL parecida com
   `https://cyclone-checklist-xxxx.vercel.app`.
6. Copie essa URL e volte em **Settings** → **Environment Variables** do projeto na Vercel,
   edite `NEXT_PUBLIC_APP_URL` colocando essa URL, e clique em **Redeploy** (menu "..." na aba
   Deployments → Redeploy) para aplicar.

O **cron job automático** (que confere as pendências e dispara os e-mails) já está configurado no
arquivo `vercel.json` para rodar **todos os dias às 9h (horário de Brasília)**. A Vercel envia
automaticamente o cabeçalho de autorização com o valor de `CRON_SECRET`, então não precisa
configurar mais nada — ele decide sozinho, loja por loja, se já passaram os 4 dias desde o último
e-mail.

> Planos gratuitos da Vercel rodam cron jobs no máximo 1x por dia, o que é exatamente o que
> configuramos.

---

## Parte 5 — Configurar o Storage de fotos no Supabase

O script SQL já cria o "bucket" (pasta) `checklist-photos` para guardar as fotos das pendências.
Não precisa fazer nada a mais aqui — já está pronto para uso.

---

## Parte 6 — Primeiro uso do app

1. Acesse a URL do seu app na Vercel.
2. Faça login com o e-mail/senha de administrador que você criou na Parte 1.
3. Vá em **Supervisores** → **+ Novo supervisor** e crie o login de cada um dos 2 supervisores
   (nome, e-mail, senha provisória). Avise a eles a senha para o primeiro acesso.
4. Vá em **Lojas** → **+ Nova loja** e cadastre cada loja, escolhendo o supervisor responsável e
   o e-mail que deve receber os alertas de pendência daquela loja.
5. Vá em **Checklist** para conferir/editar as perguntas (já vêm todas as que você passou,
   organizadas em seções). Você pode adicionar, renomear ou remover perguntas quando quiser.
6. Peça para os supervisores acessarem o app com o login deles — eles verão só as lojas
   atribuídas a eles, e poderão preencher o checklist de cada visita.

---

## Como funciona o dia a dia

- Cada pergunta do checklist é marcada como **OK** ou **NÃO OK** pelo supervisor durante a visita.
- Se for **NÃO OK**, é obrigatório escrever uma observação, e opcionalmente anexar uma foto
  (tirada na hora pelo celular).
- Todo item **NÃO OK** aparece automaticamente na página **Pendências** — tanto para o
  supervisor daquela loja quanto para você (administradora, que vê de todas as lojas) — e some
  de lá sozinho assim que, em uma próxima visita, o mesmo item for marcado como OK.
- A cada 4 dias em que uma loja continuar com pendências em aberto, o e-mail cadastrado para
  aquela loja recebe automaticamente um resumo do que ainda falta resolver.
- Você pode editar o checklist (seções e perguntas), as lojas, o supervisor de cada loja e o
  e-mail de alerta a qualquer momento, direto pelo app.

---

## Manutenção e próximos passos possíveis

Coisas que podem ser adicionadas depois, se fizer sentido para o negócio:
- Gráficos/relatórios de desempenho por loja ao longo do tempo.
- Reordenar seções/perguntas do checklist por arrastar e soltar.
- Notificação por WhatsApp além do e-mail.
- App em formato PWA (instalável na tela do celular do supervisor).

Qualquer ajuste no código, é só me pedir com a alteração desejada.
