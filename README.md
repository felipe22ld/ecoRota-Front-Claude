# EcoRota Web (Angular + Bootstrap)

Frontend do EcoRota feito com **Angular 21** e **Bootstrap 5.3**, seguindo as telas do Figma.
Ele conversa com a API do repositório **EcoRota-Backend-TCC-2026** (`src/EcoRota.Api`).
A conversão entre os DTOs da API (em português) e os tipos das telas fica em `src/app/core/api.mappers.ts`.

## Como rodar

1. Suba a API (porta 5134, perfil `http`), na pasta do backend:

   ```bash
   dotnet run --project src/EcoRota.Api --launch-profile http
   ```

2. Na pasta `frontend`, instale as dependências (só na primeira vez) e suba o app:

   ```bash
   npm install
   npm start
   ```

3. Abra http://localhost:4200

O `proxy.conf.json` encaminha `/api` e `/uploads` para `http://localhost:5134`, então não é preciso mexer em CORS durante o desenvolvimento.

## Estrutura

```
src/app/
  core/        modelos (espelham os DTOs da API), ApiService, AuthService (JWT no localStorage),
               interceptor do token, guards de perfil e textos/formatadores em português
  shared/      logo, badges de status e material, tabela de solicitações, campos de endereço (com ViaCEP)
  layout/      cabeçalho das áreas logadas (logo, sino, menu do usuário)
  features/
    auth/      login e cadastro em 4 etapas (perfil → dados → endereço/região → confirmação do telefone por SMS)
    generator/ painel, pedir retirada (+ sucesso), minhas solicitações, detalhes, prestadores próximos, pontos de descarte
    collector/ painel com resumo do dia, pedidos próximos, detalhes/aceite, minhas coletas
    profile/   meu perfil (os dois perfis)
```

Rotas: `/login`, `/cadastro`, `/gerador/...` (Quero descartar) e `/prestador/...` (Quero recolher).
Cada área só abre para o perfil certo; quem entra é levado para a própria área.

O tema (cores, fonte Inter, botões, chips, badges de status) fica em `src/styles.scss`, sobrescrevendo as variáveis do Bootstrap.
As cores e o logo foram extraídos do export do Figma.

## Confirmação do telefone

Na etapa 4 do cadastro, a pessoa digita o código de 6 dígitos enviado por SMS (`POST /api/auth/confirmar-telefone`, com e-mail + código).
Com `SmsSettings:Provider = Console` (padrão em dev), o código aparece no console da API.
Depois de confirmar, o app faz login automaticamente. Se o cadastro foi retomado em outra visita, a pessoa é levada ao login
(a senha nunca é salva no navegador).

## O que a API ainda não tem

As telas abaixo ficam desligadas pelas flags `API_FEATURES` em `src/app/core/api.service.ts` (troque para `true` quando o backend ganhar o endpoint e ajuste a chamada):

- cancelar solicitação e enviar foto;
- prestadores próximos e pontos de descarte (as páginas mostram um aviso);


## Build de produção

```bash
npm run build
```

Os arquivos saem em `dist/frontend/browser`. Em produção, sirva-os atrás do mesmo domínio da API (ou configure `Cors:Origins` na API).

## Publicar na Vercel (API no seu Mac, via túnel)

O site fica na Vercel e a API continua no seu Mac, exposta por um túnel gratuito da Cloudflare
(`brew install cloudflared`, sem conta). A Vercel encaminha `/api` e `/uploads` para o túnel
(veja `vercel.json`), então não é preciso configurar CORS.

1. Suba a API e, em outro terminal, abra o túnel (deixe-o aberto):

   ```bash
   ./scripts/tunnel.sh
   ```

   O script grava o endereço do túnel no `vercel.json`.

2. Publique (na primeira vez a CLI pede login e cria o projeto; aceite as configurações do `vercel.json`):

   ```bash
   npx vercel --prod
   ```

O endereço do túnel muda toda vez que ele é reaberto. Nesse caso, rode o passo 2 de novo.
O site só funciona enquanto o Mac estiver ligado com a API e o túnel rodando.

## Limitações

- Distância em km ("1,2 km") não aparece: a API ainda agrupa por cidade e bairro.
- O sino de notificações é só visual por enquanto.
