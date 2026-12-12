<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/4f0781d6-d618-4d18-ab74-c97151bfa89b

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Configuração do servidor (API + Firestore)

As rotas de IA (`/api/ai/*`) e a assinatura de upload (`/api/cloudinary-signature`)
exigem login: o frontend envia o Firebase ID Token no header
`Authorization: Bearer <token>`. Sem token válido, a API responde `401`.

Variáveis de ambiente (Vercel → Settings → Environment Variables):

| Variável | Obrigatória | Para quê |
|---|---|---|
| `GEMINI_API_KEY` | sim | Chamadas ao Gemini nas rotas de IA. |
| `FIREBASE_SERVICE_ACCOUNT` | sim | JSON da chave da conta de serviço do Firebase (Console do Firebase → Configurações do projeto → Contas de serviço → Gerar nova chave privada). Sem ela, as rotas protegidas respondem `503`. |
| `CLOUDINARY_CLOUD_NAME` | não | Cloud name do Cloudinary (padrão atual: `nfesd7vi`). |
| `CLOUDINARY_UPLOAD_PRESET` | não | Preset de upload (padrão atual: `planejamento_pedagogico`). |
| `CLOUDINARY_API_KEY` | sim, para uploads | Chave da API do Cloudinary, usada na assinatura. |
| `CLOUDINARY_API_SECRET` | sim, para uploads | Segredo da API do Cloudinary — nunca vai para o cliente. Sem ele, `/api/cloudinary-signature` responde `503`. |

Limites da API: 20 req/hora por usuária nas rotas de IA e 60 req/hora por
usuária na assinatura do Cloudinary (em memória, por instância do servidor).

### Regras do Firestore

As regras estão em `firestore.rules` (isolamento por dono + e-mail verificado
+ validação de formato). Elas **não** são publicadas automaticamente: publique
com o Firebase CLI depois de revisar:

```bash
firebase deploy --only firestore:rules
```

`firebase.json` já aponta para `firestore.rules` (deploy das regras + hosting
estático do `dist`; a API continua na Vercel, conforme o `vercel.json`).

### Cloudinary — passo manual

No painel do Cloudinary, restrinja o upload preset (`planejamento_pedagogico`
ou o configurado em `CLOUDINARY_UPLOAD_PRESET`): pasta
`planejamento-pedagogico/<uid>`, só formatos de imagem e tamanho máximo.
Enquanto o preset for *unsigned*, qualquer pessoa pode subir imagens sem
passar pela assinatura do servidor.
