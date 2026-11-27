# Janus Web

Painel web (React + TypeScript + Vite) para operar o sistema Janus: ver os
dispositivos Android registrados, disparar comandos de captura (áudio, vídeo
ou foto) e revisar/baixar as gravações. Fala com o **Janus WebAPI** através
das rotas `/api/frontend/...`, autenticando com `Authorization: Bearer
<FRONTEND_API_KEY>`.

Implantação alvo: **Cloudflare Pages**.

## Rodando localmente

```bash
npm install
npm run dev
```

Abre em `http://localhost:5173`. Na primeira execução, o app pede:

- **URL do backend** — ex.: `https://janus-webapi.<seu-usuario>.workers.dev`
- **Chave de API** — o mesmo valor configurado como `FRONTEND_API_KEY` no
  Worker (`npx wrangler secret put FRONTEND_API_KEY`)

Esses dois valores ficam salvos apenas no `localStorage` do navegador (chave
`janus.connection`) — não há build-time secret embutido no bundle. Use o link
"Trocar conexão" na barra lateral para apagá-los e reconectar.

> Por que não embutir a chave no build? O app é publicado como site estático
> público no Cloudflare Pages; qualquer valor colocado em variáveis de
> ambiente `VITE_*` vai parar no JS do bundle, visível a qualquer visitante.
> Pedir a chave em runtime e guardá-la só no navegador de quem a digitou
> evita vazar a credencial no deploy. Isso é consistente com o MVP do
> backend (chave única compartilhada) — ver "Pontos em aberto" abaixo.

## Build e deploy no Cloudflare Pages

```bash
npm run build        # gera ./dist
npx wrangler pages deploy dist --project-name=janus-web
```

(ou `npm run deploy`, que já encadeia os dois passos). Alternativamente,
conecte o repositório pelo dashboard da Cloudflare com:

- Comando de build: `npm run build`
- Diretório de saída: `dist`

Depois do deploy, lembre de ajustar o CORS no backend
(`source/index.ts` do backend `api`) para restringir `origin` ao domínio real
do Pages, em vez de `"*"`.

## O que o painel faz

- **Dispositivos** (barra lateral): lista todos os dispositivos já
  registrados pelo agente Android, com indicador online/offline (baseado em
  `lastSeenAt`) e atualização automática a cada 10s.
- **Novo comando**: escolhe tipo (Áudio/Vídeo/Foto), duração (quando
  aplicável) e câmera (quando aplicável), e envia via
  `POST /api/frontend/devices/{id}/commands`.
- **Histórico**: lista os comandos do dispositivo selecionado
  (`GET /api/frontend/devices/{id}/commands`), com status ao vivo
  (`pending → dispatched → started → completed/failed`). Enquanto houver
  comando em andamento, a lista é repollada a cada 3s; caso contrário, a cada
  15s.
- **Visualização da gravação**: ao clicar em "Ver" num comando concluído, o
  app baixa o arquivo autenticado de
  `GET /api/frontend/commands/{id}/file` (como blob, com o header
  `Authorization`) e exibe player de áudio/vídeo ou a imagem, com opção de
  download.

## Estrutura

```
source/
  api/client.ts         conexão (localStorage) + chamadas tipadas à API
  types.ts               tipos espelhando o contrato do backend
  components/
    ConfigGate.tsx        tela de conexão inicial
    Sidebar.tsx            lista de dispositivos
    CommandForm.tsx        formulário de novo comando
    CommandHistory.tsx     tabela de histórico com polling
    RecordingModal.tsx     player/visualizador de gravação
  App.tsx
  main.tsx
  styles.css
```

## Pontos em aberto / próximos passos

- Autenticação por chave única compartilhada (mesmo modelo do backend) — sem
  contas de usuário nem logout de sessão real. Adequado para o MVP descrito
  no README do `janus-webapi`.
- Sem paginação na tabela de histórico (usa o `limit` fixo do backend).
- Sem notificação push quando uma gravação termina — depende do polling.
