# Jovem Plan Live

## Instalar o banco (Supabase)

Num projeto novo: SQL Editor, cole `supabase/INSTALAR.sql` inteiro e rode **uma vez**.
Os outros arquivos da pasta são o histórico; não precisa rodar. O passo a passo completo está em `PUBLICAR.md`.

## Rodar no computador (Node 22 ou mais novo)

1. `npm install`
2. Copie `.env.example` para `.env.local` e preencha URL e chave pública.
3. `npm run dev` e abra http://localhost:3000

## Publicar (para usar no celular)

Suba a pasta no GitHub, importe na Vercel e cadastre as variáveis do `.env.example`.
Instalar: Android, menu do Chrome > Instalar app; iPhone, Safari > Compartilhar > Adicionar à Tela de Início.

## Área do clube: `/admin`

| Tela | Quem usa | Para quê |
|---|---|---|
| Mesa | admin, mesário | Escalação, relógio, gols, cartões, estatísticas, transmissão |
| Cadastros | admin | Elenco, jogos, times, campeonatos, inscritos, campos, desfalques |
| Redação | admin, redator | Notícias e galeria |
| Equipe | admin | Dar ou tirar acesso |

Primeira vez: Cadastros (times > campeonato > inscritos > elenco > campo > jogo), depois Mesa > Escalação.

## Alertas do jogo (opcional)

Preencha as quatro variáveis de push do `.env.example`. Os alertas saem quando o mesário registra o lance.
No iPhone, só funcionam com o app instalado na Tela de Início.

## Limitações

- Sem sinal, os **lances** ficam guardados no aparelho e são reenviados; relógio e estatísticas precisam de conexão.
- Torcedor se identifica só por apelido: limpar o navegador permite votar de novo.

## Personalizar

- Cores: `src/app/globals.css` e `src/lib/brand.ts`
- Som de gol: `public/gol.mp3` (trecho do vídeo "Soccer SFX"; confirme que o clube tem licença para usar antes de publicar)
- Escudo: `public/escudo.png` · Ícones do app: `public/icons/`
