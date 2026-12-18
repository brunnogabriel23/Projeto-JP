# Jovem Plan Live — guia completo para o Claude Code

App/PWA estilo Sofascore para o clube amador **Jovem Plan** (Planaltina-DF): placar ao vivo, tabela, agenda, elenco, notícias, notificações, bolão e a mesa de controle do jogo ("Beira de Campo").

> Leia também `AGENTS.md`: esta versão do Next.js tem mudanças em relação ao que você conhece. Consulte `node_modules/next/dist/docs/` antes de mexer em APIs do Next.

---

## 1. Quem é o dono e como trabalhar com ele

- **Brunno** (usa também "Usevint3"). Brasileiro, fala **português**. Vai direto ao ponto, manda mensagens curtas, prints e vídeos de apps de referência. Usa **iPhone** (app instalado na tela inicial) e um **PC com Windows** para publicar.
- **Responda em português, curto e direto, sem jargão.** Mostre o resultado e o próximo passo. Se algo depender dele (SQL, GitHub Desktop, Vercel), dê passo a passo **numerado e simples**.
- **REGRA Nº 1 — mudar só o que for pedido.** Ele já reclamou ("você apenas vai fazer os acréscimos que eu solicitei, mas de resto, não altere em nada"). Não redesenhe, não reorganize, não "melhore" o que não foi pedido. Se for necessário mexer em algo fora do pedido para o pedido funcionar, **avise em uma linha**.
- Ele pede melhorias aos poucos. Entregue cada pedido pronto e testado; agrupe em uma publicação só quando ele disser que a lista fechou.
- Quando ele manda um vídeo/print de referência ("algo como isso"), reproduza o **efeito/comportamento**, adaptado à identidade do app (laranja `#ff4500`, tema escuro). Se algo do original não for possível no navegador (ex.: lente de vidro que distorce), diga em uma frase o que foi adaptado.
- Ele sente "peso" na interface com facilidade: preferir animações curtas, sem exagero, e movimentos que usem `transform`/`translate` (GPU) em vez de mexer em layout.
- Sempre que fizer sentido, mostre como ficou (print do componente real renderizado). **Não use maquete separada como referência do app real** — uma maquete antiga diferiu do app e gerou reclamação. O app real é conferido pelo **Preview da Vercel**.

---

## 2. Stack e comandos

Next.js 16 (App Router, componentes de servidor + cliente) · React 19 · TypeScript · Tailwind 4 (cor primária `#ff4500`, tema escuro, mobile-first) · Supabase (Postgres, RLS, Auth anônima, Realtime, Storage) · `web-push` · `lucide-react` · `@supabase/ssr`.

- `npm install` · `npm run dev` · `npm run build` · `npx tsc --noEmit`
- **Antes de entregar qualquer coisa**: `npx tsc --noEmit` e `npm run build` sem erro.
- Sem as variáveis do Supabase o app abre com telas "não configurado" (`isSupabaseConfigured`); dá para testar layout/componentes sem banco.

---

## 3. Mapa do código

**Páginas públicas** — `src/app/(torcida)/`
- `page.tsx` início (`components/home`: `Overview`, `Rival`, `AutoRefresh`)
- `campeonatos/` abas Jogos / Tabela / Atletas / **Destaques** (Gols, Gols esperados, Assistências, Participações, Craque do Jogo)
- `noticias/` lista com faixa de **Contratações** no topo + abas por categoria; `noticias/[slug]` notícia
- `elenco/` e `elenco/[id]` jogadores · `bolao/` · `jogos/[id]` central do jogo

**Central do jogo** — `src/components/match/`
- `MatchCenter.tsx`: abas **Lances, Escalação, Estatísticas, Bolão, Confrontos**
- **Formato do campeonato**: Liga (uma tabela) ou Copa (tabela por grupo + tabela geral). O mata-mata é cadastrado à mão (jogos com "Fase" e sem contar para a tabela) e aparece na aba **Mata-mata** (`components/content/Knockout.tsx`)
- Escalação de **Fut 9** (Copa Monjolo Veteranos, goleiro + 8): esquemas de 9 vagas em `lib/utils/formations.ts` (aparecem como "· Fut 9" no editor); o `LineupEditor` mostra 9 ou 11 vagas conforme o esquema
- `Lineups.tsx` (campo + reservas, foto do jogador no círculo com número como etiqueta; sem foto = bolinha laranja com número)
- `MatchIcons.tsx`: `PlayerMarks` e `MarksLegend` (bola = gol, bola no gol = pênalti, chuteira = assistência, cartões; **segundo amarelo = amarelo + vermelho com o vermelho em destaque**)
- `Extras.tsx`: `HeadToHead` ("Confronto direto", dentro de Estatísticas, limitado a 5) e `Confrontos` (retrospecto V/E/D, gols, % de aproveitamento, jogos anteriores com link para `/jogos/[id]`)
- `ShareCard.tsx` e `components/fan/PredictionCard.tsx`: card "Meu palpite" para Stories

**Torcedor** — `src/components/fan/` palpite, notas dos jogadores, voto de Craque, ranking de placares exatos, favoritos.

**Conteúdo** — `src/components/content/`: `NewsList`, `Signings` (faixa de contratações), `Athletes`, `PlayerList`, `StandingsTable`, `FavoriteResults`.

**Layout/PWA** — `src/components/layout/BottomNav.tsx` (barra de baixo), `components/pwa/Splash.tsx` (abertura animada, só no app instalado, 1x por sessão), `RegisterServiceWorker`, `public/sw.js` (push + offline), `src/app/manifest.ts`, `src/proxy.ts`.

**Admin ("Beira de Campo")** — `src/app/admin/`
- `(painel)/` mesa (`mesa/[matchId]`), cadastros, redação, equipe, favoritos (parcial só para Admin), login em `admin/login`
- `src/components/admin/`: `MatchDesk` (mesa do jogo), `LineupEditor`, `Team`, `FavoritesPartial`, `Sheet`, e o **admin genérico**: `CrudManager.tsx` + `resources.tsx`
- **Como funciona o admin genérico**: cada tela de cadastro é um `Resource` em `resources.tsx` (campos do tipo text/number/textarea/date/datetime/checkbox/select/image/color; `from` carrega opções de outra tabela; `prepare` ajusta valores antes de salvar; `afterSave` roda depois de salvar). `Newsroom()` = abas Notícias / Contratações / Galeria em `/admin/redacao`; `Registry()` = cadastros (campeonatos, times, campos, jogos, atletas…).
- Para criar um cadastro novo: tabela no Supabase (SQL numerado) + tipo em `src/types/database.ts` + `Resource` em `resources.tsx`. Não precisa de página nova.

**Dados** — `src/lib/data/` (`matches.ts`, `competitions.ts`, `signings.ts`, `staff.ts`), `src/lib/supabase/` (clientes servidor/navegador), `src/lib/utils/` (relógio do jogo, datas, formações, rótulos, som do gol, slug…), `src/hooks/` (`useLiveMatch`, `useEventQueue`, `useNow`).

**Push** — `src/app/api/push/dispatch/route.ts` lê a fila `notification_outbox` e envia Web Push; exige papel Admin, Mesário ou Redator; a URL de destino vem de `note.url` ou, se vazia, de `/jogos/{match_id}`.

---

## 4. Banco de dados (Supabase)

Projeto `SofasCore_JovemPlan`. Papéis (`user_role`): `torcedor`, `redator`, `mesario`, `admin`. Função de segurança `public.has_role(variadic roles)`. RLS ligada em tudo; funções `security definer` com `set search_path = ''`.

Tabelas: `profiles`, `teams`, `competitions` (tem `logo_url` e `is_champion`), `competition_teams`, `competition_players`, `players`, `venues`, `matches`, `match_events`, `match_lineups`, `match_stats`, `match_momentum`, `player_absences`, `standings`, `news`, `media`, `signings`, `predictions`, `player_ratings`, `best_player_votes`, `player_favorites`, `fan_seasons`, `push_subscriptions`, `notification_outbox`.

Tipos de evento (`match_events`): `gol`, `gol_penalti`, `gol_contra` (o `team_id` é o time do jogador que fez o gol contra), `cartao_amarelo`, `cartao_vermelho`, `segundo_amarelo`, `substituicao`.

RPCs importantes: `get_head_to_head` (aceita `p_limit`; o app usa 50), `get_craque_awards`.

Storage (buckets): `escudos`, `jogadores`, `noticias`, `partidas` (Admin envia escudos/jogadores; Admin e Redator enviam notícias/partidas). Escudo do clube: `/escudo.png`.

**Migrações** (`supabase/`, numeradas, aplicadas à mão no SQL Editor — não há CLI do Supabase):
- 01–19: base, equipe, alertas, craque, inicio, favoritos, resultados, bolão, dados da Copa Amazon, alertas com nome do atleta (17), assistências (18), prêmios de Craque (19)
- **20** `20_contratacoes.sql` — tabela `signings` (faixa de contratações)
- **21** `21_avisos_noticias_contratacoes.sql` — `news.featured`, `signings.notify`, `notification_outbox` aceita `url` e jogo nulo, tipos `noticia`/`contratacao`, gatilhos que enfileiram o aviso
- 22 e 23 (elenco e jogos da Copa Monjolo) foram rodados pelo dono e **não estão no repositório**
- **24** `24_copa_e_liga.sql` — `competitions.format` (`liga` | `copa`), `competition_teams.group_name`, `standings_view` com `group_name`, `group_position` e `format` (sem rebaixamento; `qualification_spots` = classificados ao mata-mata na Liga, por grupo na Copa); Grupo B da Copa Monjolo
- `INSTALAR.sql` é para instalação nova do zero e **não inclui 17–24**.
- Novas migrações: criar `22_...sql`, sempre **reexecutáveis (idempotentes)**, e entregar ao dono para colar no SQL Editor. Confirmar com ele se 20 e 21 já foram rodadas antes de depender delas.

---

## 5. Funcionalidades (estado atual)

**No ar (produção):** placar ao vivo e Mesa; classificação, agenda, elenco, notícias; notificações push com **nome do atleta e minuto**; cartão amarelo/vermelho também para reservas e substituídos; abertura animada; aba **Destaques** nos campeonatos; **Confrontos** no jogo; ícones de gol/pênalti/assistência/cartões e **foto do jogador na escalação**; palpite com card para Stories; bolão; faixa de **Contratações** em Notícias (tela cheia, 7 dias).

**Publicado em 17/12 (PR 4; falta confirmar com o dono se o SQL 21 rodou no Supabase):**
- Barra de baixo nova (item 6)
- Segurar o dedo pausa a contratação em tela cheia (como no Instagram)
- Caixinha **"Destaque: avisar os torcedores"** na notícia (publicada + destaque ⇒ push uma vez)
- Caixinha **"Avisar os torcedores"** na contratação (marcada por padrão ⇒ push uma vez)

Como os avisos funcionam: gatilhos SQL (`news_notify`, `signings_notify`) inserem em `notification_outbox` com `dedupe_key` (`noticia:{id}` / `contratacao:{id}`) — editar de novo **não repete**. O admin chama `POST /api/push/dispatch` no `afterSave` do Resource. Itens já existentes não notificam retroativamente.

### Contratações (faixa estilo stories em /noticias)
`src/components/content/Signings.tsx` + `src/lib/data/signings.ts`. Círculo com foto e anel laranja (cinza depois de visto, `localStorage` em try/catch); embaixo uma pílula com **escudo da Jovem Plan + aperto de mão + logo do campeonato** (`competitions.logo_url`; sem logo mostra troféu). Toque abre tela cheia: foto grande, nome, posição, campeonato, texto curto; toque à esquerda/direita troca; avanço automático em 6 s pela barra de progresso (`.jp-story-bar` em `globals.css`); **segurar pausa**; Esc fecha. Some da faixa 7 dias depois de `signed_at` (regra na consulta **e** na RLS). Cadastro: `/admin` → Redação → Contratações (foto no bucket `noticias`). Para a logo aparecer: Cadastros → Campeonato → "Logo do torneio".

---

## 6. Barra de baixo (`BottomNav.tsx`)

Barra flutuante preta arredondada com **uma pílula laranja** (`#ff4500`) na aba ativa; só a aba ativa (ou a que está sob o dedo) mostra o nome. Segurar a barra levanta a pílula (cresce e brilha), arrastar faz ela seguir o dedo, soltar encaixa na aba mais próxima e navega com `router.push`; toque simples também funciona; quando a aba muda, ela se estica como uma gota.

Decisões que importam (o dono pediu "bem fluido"):
- A pílula se move **só com `translate` e `scale`** (GPU, sem recalcular layout) e, durante o arrasto, a posição é **escrita direto no elemento via ref**, 1:1 com o dedo, sem passar pelo React a cada movimento (`setHover` só renderiza quando troca de aba).
- Estica com a **velocidade** do dedo (efeito de gota). Medidas da barra são lidas **uma vez** ao encostar o dedo.
- Texto fica **branco enquanto arrasta** e preto em repouso (preto sobre preto sumia na passagem).
- Toque e mouse navegam pelo gesto da barra (`onClick` faz `preventDefault` quando `e.detail > 0`); **teclado e leitor de tela usam o link normal**. `prefers-reduced-motion` respeitado.
- Abas: Início (`/`, também ativa em `/jogos`), Campeonatos, Notícias, Elenco.

---

## 7. Publicação (fluxo combinado)

1. Mudanças numa **branch nova** (nome **sem acento**: um nome com acento gera aviso de "hidden characters" no GitHub) → a Vercel cria um link de **Preview** com dados reais.
2. O dono confere o Preview **no celular** → **merge do Pull Request** no GitHub → produção atualiza em ~1 minuto.
3. Se a mudança tiver SQL, o dono roda **antes** no Supabase (SQL Editor → Run → "Success").
4. Com o Claude Code você pode usar `git` direto (branch, commit, push) e, se o `gh` estiver logado, abrir o PR. O dono ainda faz o **merge** e confere o Preview.
5. Antes de pedir o merge, depois de entrar no Preview, o dono testa e **apaga os dados de teste** (notícias/contratações/jogos de teste).

Repositório: `brunnogabriel23/Projeto-JP` (atualmente **Public**; ele pode preferir privado: Settings → Danger Zone → Change visibility). Site: https://projeto-jp.vercel.app · admin: `/admin`. Vercel: projeto **projeto-jp** (plano Hobby). Pasta local dele: `C:\Users\BG\Documents\jovem-plan-live-completo\Projeto JP`.

---

## 8. Regras de segurança (obrigatórias)

- **Nunca** colocar no código, no chat, no GitHub ou em prints: `SUPABASE_SECRET_KEY` (`sb_secret_...`) e `VAPID_PRIVATE_KEY`. Nunca commitar `.env*` nem `chaves-notificacao.txt`.
- Variáveis na Vercel (só os nomes): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. Veja `.env.example`.
- Torcedor entra com **login anônimo** (limite de taxa do Supabase já aumentado para 300).
- Parcialidade dos favoritos: só o Admin vê.
- Antes de usar a Mesa num jogo real, testar com um **amistoso de teste** e apagar depois.
- Dados de adversários/assistências só refletem o que está registrado no app (jogos antigos têm campos `past_*` preenchidos no admin).

---

## 9. Cuidados e problemas que já aconteceram

- **Ícone do app "continua igual"** = cache do iPhone: remover o app da tela inicial e adicionar de novo. O ícone atual (escudo sobre fundo preto, `public/icons/`) já está como ele quer; só refazer se pedir.
- **App instalado mostrando versão antiga**: fechar e abrir de novo; se persistir, remover e adicionar de novo.
- **Colar arquivos no projeto**: extrair o zip na raiz do `Projeto JP` (não deixar pasta/zip extra dentro do projeto). No GitHub Desktop devem aparecer só os arquivos alterados.
- **Windows/PowerShell**: `npm.ps1` bloqueado → `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`; `claude` fora do PATH → adicionar `C:\Users\BG\.local\bin` ao PATH do usuário.
- **GitHub Desktop "Could not resolve host: github.com"**: problema de internet/DNS passageiro; tentar de novo.
- **Pull Request não existe sozinho**: publicar a branch só gera o Preview; é preciso clicar em **Create pull request** e depois **Merge**.
- **Sem testar com dados reais ainda**: aba Destaques, Confrontos, selos de Craque, ícones/fotos na escalação, botão de compartilhar o palpite no celular, push em produção. Peça ao dono para conferir no Preview.
- **Testes de interface**: se um teste de interface depende de rotas/dados que não existem localmente, teste dentro do app real (`npm run dev`) e navegue entre as páginas de verdade.

---

### Desempenho (o app precisa continuar leve)
- **Fotos sempre por `components/ui/Photo.tsx`** (nunca `<img>` direto): baixa no tamanho em que aparece e, se a versão reduzida falhar, usa a original. Antes disso, Notícias baixava 33 MB.
- O painel diminui a foto antes do envio (`lib/utils/shrinkImage.ts`, até 1600 px).
- `(torcida)/loading.tsx` é o esqueleto que aparece na hora ao trocar de aba. Notícias e Elenco ficam guardadas 30 s (`unstable_dynamicStaleTime`); Início e Campeonatos não, por causa do placar.
- Consultas independentes vão juntas em `Promise.all`.

---

### Tema claro/escuro e Configurações
- Engrenagem no cabeçalho abre `/configuracoes`: Notificações (`PushButton`) e Aparência (Automático/Claro/Escuro, `components/settings/ThemeSelector.tsx`).
- **Claro é o padrão**; o escuro vem de `html[data-theme="dark"]` em `globals.css`. A escolha fica em `localStorage["jp-mode"]`; o script no `<head>` (`lib/theme.ts`, `themeScript`) aplica antes da página aparecer e segue o celular no modo Automático.
- A troca usa a animação de líquido (View Transitions, `changeMode` em `lib/theme.ts`).
- Continuam pretos nos dois temas: barra de baixo, abertura, comemoração de gol, contratação em tela cheia e a faixa da barra de status do iPhone. Neles use cores fixas (`text-white`, `text-[#c4c4c4]`), não `text-fg`/`text-muted`.

---

## 10. Custos e crescimento (conversa de 14/12)

Hoje tudo roda nos planos gratuitos. Para mais torcedores: **Supabase Pro ≈ US$ 25/mês** (≈ R$ 139 com dólar a R$ 5,55) é o primeiro passo — evita pausa do banco por inatividade, dá backup diário, 250 GB de tráfego, 8 GB de banco. **Vercel Pro ≈ US$ 20/mês** só se o app virar comercial (o Hobby é para uso não comercial) ou aparecerem limites. O tráfego (fotos de jogadores, notícias, escudos) é o que mais consome. Domínio próprio `.com.br` ≈ R$ 40/ano (estimativa). Valores mudam; conferir nas páginas oficiais antes de assinar.

---

## 11. Pendências e ideias em aberto

1. Confirmar com o dono se o SQL 21 (avisos) já rodou no Supabase.
2. O dono precisa cadastrar as **fotos dos atletas** (Cadastros → Atletas → Foto) e a **logo dos campeonatos** para os efeitos aparecerem completos.
3. Tornar o repositório privado (escolha dele).
4. Testar tudo com dados reais num amistoso de teste e apagar depois.
5. Ideia futura citada: mais animações no estilo "liquid glass" do iOS. A lente de vidro com distorção não é viável no navegador; mantemos a pílula laranja com arrasto fluido.

---

## 12. Como trabalhar aqui (checklist)

1. Ler o pedido e **fazer só ele**. Em dúvida real, uma pergunta curta.
2. Mexer no mínimo de arquivos; seguir os padrões existentes (`Resource` no admin, `components/<área>/`, dados em `lib/data/`).
3. `npx tsc --noEmit` e `npm run build` limpos.
4. Interface: conferir o componente **real** renderizado (print mobile, ~390 px de largura) e, para gestos, simular arrasto/toque.
5. SQL novo: idempotente, numerado, entregue ao dono para rodar **antes** do deploy.
6. Entregar: branch → Preview → merge. Dar o passo a passo numerado.
7. Atualizar **este arquivo** quando algo importante mudar (migração nova, decisão de design, regra nova).
