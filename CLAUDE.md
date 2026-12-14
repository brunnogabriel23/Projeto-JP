# Jovem Plan Live — guia para o Claude Code

App/PWA estilo Sofascore para o clube amador **Jovem Plan** (Planaltina-DF). O dono (Brunno) fala português e usa o celular; responda em português, com passos curtos e simples.

> Leia também `AGENTS.md`: esta versão do Next.js tem mudanças em relação ao que você conhece. Consulte `node_modules/next/dist/docs/` antes de mexer em APIs do Next.

## Stack
Next.js 16 (App Router) + React 19 + TypeScript + Tailwind 4 (cor primária `#ff4500`, tema escuro, mobile-first), Supabase (Postgres, RLS, Auth anônima, Realtime), `web-push` para notificações, `lucide-react`.

## Comandos
- `npm install` · `npm run dev` · `npm run build` · `npx tsc --noEmit`
- Sempre rode `npx tsc --noEmit` e `npm run build` antes de entregar.

## Mapa do código
- `src/app/(torcida)/` páginas públicas: início, campeonatos (abas Jogos/Tabela/Atletas/Destaques), notícias, elenco, jogo `/jogos/[id]`
- `src/app/admin/` painel "Beira de Campo" (Mesa) e cadastros; perfis Admin / Mesário / Redator
- `src/app/api/push/dispatch` envia push a partir da tabela `notification_outbox`
- `src/components/match/` central do jogo (`MatchCenter.tsx` com abas Lances, Escalação, Estatísticas, Bolão, Confrontos), `Lineups.tsx`, `MatchIcons.tsx` (ícones de gol/pênalti/assistência/cartões), `ShareCard.tsx`
- `src/components/fan/` palpite (`Prediction`, `PredictionCard` = card para Stories), notas, voto de Craque
- `src/components/pwa/Splash.tsx` abertura animada (só no app instalado, 1x por sessão)
- `src/lib/data/` consultas ao Supabase (`matches.ts`, `competitions.ts`)
- `supabase/` migrações SQL numeradas; `INSTALAR.sql` é para instalação nova do zero e **não inclui 17–19** (aplicar à parte numa instalação nova)

## Banco (Supabase)
Projeto `SofasCore_JovemPlan`. Migrações já aplicadas: 01 a 19 (a 20, `20_contratacoes.sql`, entregue em 14/12: confirmar com o dono se já rodou). Novas migrações: criar `21_...sql`, sempre reexecutáveis (idempotentes), e entregar ao dono para colar no SQL Editor. Não há CLI do Supabase configurada.

## Publicação (fluxo combinado)
1. Alterações → nova branch no GitHub (ex.: `novidades`) → Vercel cria link de **Preview** com dados reais.
2. Dono confere o Preview → merge na `main` (pull request no GitHub) → produção atualiza em ~1 min.
Repositório: `brunnogabriel23/Projeto-JP`. Site: https://projeto-jp.vercel.app · admin: `/admin`.

## Regras importantes
- **Segredos**: nunca colocar no código, no chat, no GitHub nem em prints: `SUPABASE_SECRET_KEY` (`sb_secret_...`) e `VAPID_PRIVATE_KEY`. Variáveis na Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. Nunca commitar `.env*` nem `chaves-notificacao.txt`.
- **Mudar só o que for pedido.** O dono já reclamou de alterações fora do escopo; não redesenhe nem reorganize o que não foi solicitado.
- Dados de adversários/assistências só refletem o que está registrado no app (jogos antigos têm campos `past_*` preenchidos no admin).
- Torcedor entra com login anônimo (limite de taxa do Supabase já aumentado para 300).
- Parcialidade dos favoritos: só o Admin vê.
- Antes de usar a Mesa num jogo real, testar com um amistoso de teste e apagar depois.
- Não testado com dados reais ainda: aba Destaques, Confrontos, selos de Craque, botão de compartilhar o palpite em celular.

## Contratações (faixa estilo stories em /noticias)
Tabela `signings` (SQL 20), cadastro no admin em Redação → Contratações, `src/components/content/Signings.tsx` e `src/lib/data/signings.ts`. Mostra escudo da Jovem Plan + aperto de mão + logo do campeonato (`competitions.logo_url`); some após 7 dias.

## Pendências (próxima atualização)
1. Ícone do app: já é o escudo sobre fundo preto (`public/icons/`). Se o dono disser que "continua igual", é cache do iPhone: apagar o app da tela inicial e adicionar de novo. Só refazer se ele pedir um visual diferente.
2. Foto do jogador na escalação: **feito** em `Lineups.tsx` (foto no círculo, número como etiqueta; sem foto mantém a bolinha). Falta o dono cadastrar as fotos no admin (Atletas → Foto) e conferir no preview.
3. O repositório está **Public**; o dono pode preferir privado (Settings → Danger Zone → Change visibility).
4. O dono vai enviando novos ajustes; juntar e entregar numa atualização só quando ele disser que a lista fechou.

## Estilo de resposta
Curta e direta, sem jargão. Mostrar o resultado e o próximo passo; se algo depender do dono (SQL, GitHub Desktop, Vercel), dar passo a passo numerado.
