# Publicar o app (antes da final)

## 1. Banco (Supabase)
1. Em supabase.com, crie um projeto (região São Paulo).
2. SQL Editor: cole todo o `supabase/INSTALAR.sql` e toque em Run.
3. Authentication > Sign In / Providers: ative **Anonymous sign-ins**.
4. Authentication > Rate Limits: aumente o limite de **anonymous sign-ins** (padrão: 30 por hora por IP; use 300 no dia do jogo). Se o painel não deixar alterar, avise quem está cuidando do app.
5. Authentication > Users > Add user: crie o seu e-mail e senha. Depois, no SQL Editor:
   `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'SEU_EMAIL');`

## 2. Site (GitHub + Vercel)
1. Envie a pasta do projeto para um repositório **privado** no GitHub.
2. Em vercel.com, importe o repositório.
3. Cadastre as variáveis do `.env.example` (as duas primeiras são obrigatórias; as de push ligam as notificações).

## 3. Ensaio (obrigatório, com dois celulares)
1. Em Cadastros > Jogos, crie um **amistoso de teste** (não use a final).
2. Celular 1: `/admin` > Mesa. Celular 2: o app como torcedor.
3. Inicie o jogo, marque um gol de cada lado, um cartão, intervalo e encerre.
4. Confira no celular 2: placar, animação, som, notificação, bolão e voto de melhor jogador.
5. Apague o amistoso em Cadastros > Jogos.

## 4. No dia da final
- Mesa > Escalação: titulares e reservas.
- Cadastros > Campos e Jogos: local da final.
- Atleta que faltar: Cadastros > Elenco e depois Atletas inscritos.
- Mesário com o celular carregado.
