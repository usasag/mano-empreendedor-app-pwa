# Passo a passo — apontar redeprofamilia.com.br

Este checklist cobre a parte de **infra** (DNS, hosting, e-mail, auth) que exige seu acesso.
As mudanças de **código/config** já foram feitas no repositório (ver "Já feito no código" no fim).

Estratégia recomendada: usar o **Cloudflare como gerenciador de DNS** (alinha com a direção "full Cloudflare" da Frente 5) apontando para o **Firebase Hosting** atual. Quando a Frente 5 mover o hosting para Cloudflare Workers, só muda a origem — o DNS continua no Cloudflare.

---

## 1. DNS no Cloudflare
1. Em https://dash.cloudflare.com → **Add a site** → `redeprofamilia.com.br` (plano Free serve).
2. No **registrador** onde você comprou o domínio, troque os **nameservers** pelos dois que o Cloudflare mostrar. (Propagação: minutos a algumas horas.)

## 2. Custom domain no Firebase Hosting
1. Firebase Console → projeto `mercado-profamilia-app` → **Hosting** → **Add custom domain** → `redeprofamilia.com.br` (e repita para `www.redeprofamilia.com.br` se quiser).
2. O Firebase vai pedir:
   - Um registro **TXT** de verificação → adicione no Cloudflare (DNS, **Proxy status: DNS only / nuvem cinza**).
   - Depois de verificado, dois registros **A** (IPs do Firebase, ex.: `199.36.158.100`) para o apex → adicione no Cloudflare **como DNS only (cinza)** para o Firebase conseguir emitir o certificado SSL.
3. Aguarde o status virar **Connected** e o SSL do Firebase provisionar (pode levar até ~24h).
4. (Opcional, depois do SSL ativo) Ligue o **proxy do Cloudflare (nuvem laranja)** e configure **SSL/TLS → Full (strict)** para ganhar CDN/cache do Cloudflare. Se der erro de redirect loop, volte para DNS only.

## 3. Firebase Auth (login Google/e-mail funcionar no domínio novo)
1. Firebase Console → **Authentication → Settings → Authorized domains** → **Add** `redeprofamilia.com.br` (e `www.` se usar).
2. Google Cloud Console → **APIs & Services → Credentials** → cliente OAuth do app → em **Authorized JavaScript origins** e **Authorized redirect URIs**, adicione `https://redeprofamilia.com.br` (o redirect do Firebase costuma ser `https://<authDomain>/__/auth/handler`, que já existe; adicionar o domínio novo como origin cobre o resto).

## 4. E-mail (Resend) — enviar de @redeprofamilia.com.br
1. Resend Dashboard → **Domains → Add Domain** → `redeprofamilia.com.br`.
2. Adicione no Cloudflare os registros que o Resend fornecer: **SPF (TXT)**, **DKIM (CNAME/TXT)** e **DMARC (TXT)**. (Esses podem ficar **proxy DNS only**.)
3. Quando o domínio ficar **Verified** no Resend, defina a env `FROM_EMAIL="Rede Pró-Família <no-reply@redeprofamilia.com.br>"` no deploy das functions. (Enquanto não verificar, o código continua usando `onboarding@resend.dev`, então o e-mail não quebra.)

## 5. Variáveis de ambiente (no deploy)
- Functions: setar `APP_URL=https://redeprofamilia.com.br` (usado nos links de e-mail/notificação). Ex.: `firebase functions:secrets` ou config de env do deploy. Também `FROM_EMAIL` (passo 4).
- App (SSR/hosting): se você tiver `APP_URL`/`NEXT_PUBLIC_*` de URL em algum lugar do ambiente, aponte para o domínio novo. (No código o fallback já é o domínio novo.)

## 6. Deploy
1. **Rebuild das functions** antes de deployar (o `functions/lib/*.js` compilado ainda tem a marca/URL antigas): `npm --prefix functions run build` (ou o script de build das functions).
2. Deploy (com sua aprovação): `firebase deploy` (ou `--only hosting,functions`).

## 7. Verificação
- Abrir `https://redeprofamilia.com.br` → app carrega com SSL válido.
- Login com Google e com e-mail funcionando no domínio novo.
- Disparar uma notificação/e-mail de teste (`npm run test:mail`) e conferir se os links apontam para `redeprofamilia.com.br` e o remetente é o novo (após passo 4).
- `https://redeprofamilia.com.br/robots.txt` e `/manifest.json` corretos; instalar o PWA mostrando "Rede Pró-Família".

---

## Já feito no código (nesta frente)
- `functions/src/helpers/notifications.ts` e `email.ts`: fallback de `APP_URL` → `https://redeprofamilia.com.br`; `FROM_EMAIL` agora configurável por env (default seguro em `resend.dev`).
- `src/app/layout.tsx`: adicionados `metadataBase`, `alternates.canonical` e `openGraph.url` apontando para o domínio novo (antes não existiam).
- `public/robots.txt`: `Sitemap` corrigido de `casadauniao.com.br` → `redeprofamilia.com.br`.

## Follow-ups (opcionais)
- Gerar um sitemap real (`src/app/sitemap.ts`) — hoje o `robots.txt` referencia um `/sitemap.xml` que ainda não existe.
- Se as imagens do R2 usarem `next/image` de um host novo (ex.: `cdn.redeprofamilia.com.br`), adicionar o hostname em `next.config.ts` → `images.remotePatterns`.
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` pode continuar `mercado-profamilia-app.firebaseapp.com` (funciona). Só troque se configurar um domínio de auth customizado.
