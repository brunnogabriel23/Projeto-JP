"use client";

import { Tabs } from "@/components/ui/Tabs";
import { statusLabel } from "@/lib/utils/clock";
import { slugify } from "@/lib/utils/slug";
import { CrudManager, type Resource } from "./CrudManager";

const s = (v: unknown) => String(v ?? "");
const team = { table: "teams", label: "name" };

const resources: Resource[] = [
  {
    table: "players", title: "Jogador", order: "shirt_number",
    describe: (r, n) => `${s(r.shirt_number)} · ${s(r.nickname)} (${n("team_id", r.team_id)})${r.active ? "" : " · inativo"}`,
    fields: [
      { name: "team_id", label: "Time", from: team, required: true },
      { name: "full_name", label: "Nome completo", required: true },
      { name: "nickname", label: "Apelido", required: true },
      { name: "position", label: "Posição", type: "select", options: [["goleiro", "Goleiro"], ["lateral", "Lateral"], ["zagueiro", "Zagueiro"], ["volante", "Volante"], ["meia", "Meia"], ["atacante", "Atacante"]] },
      { name: "shirt_number", label: "Número da camisa", type: "number" },
      { name: "photo_url", label: "Foto", type: "image", bucket: "jogadores" },
      { name: "active", label: "No elenco atual", type: "checkbox", default: true },
    ],
  },
  {
    table: "matches", title: "Jogo", order: "kickoff_at",
    describe: (r, n) => `${new Date(s(r.kickoff_at)).toLocaleDateString("pt-BR")} · ${n("home_team_id", r.home_team_id)} × ${n("away_team_id", r.away_team_id)}`,
    fields: [
      { name: "competition_id", label: "Campeonato (vazio = amistoso)", from: { table: "competitions", label: "name" } },
      { name: "round", label: "Rodada", type: "number" },
      { name: "stage", label: "Fase (Final, Semifinal...)", type: "text" },
      { name: "home_team_id", label: "Mandante", from: team, required: true },
      { name: "away_team_id", label: "Visitante", from: team, required: true },
      { name: "venue_id", label: "Campo", from: { table: "venues", label: "name" } },
      { name: "kickoff_at", label: "Data e hora", type: "datetime", required: true },
      // para jogos de outros times; os do Jovem Plan são operados na Mesa
      { name: "status", label: "Situação", type: "select", required: true, default: "pre_jogo", options: Object.entries(statusLabel) },
      { name: "home_score", label: "Gols do mandante (jogo sem lance a lance)", type: "number", required: true, default: 0 },
      { name: "away_score", label: "Gols do visitante", type: "number", required: true, default: 0 },
      { name: "counts_for_standings", label: "Conta para a tabela", type: "checkbox", default: true },
    ],
  },
  {
    table: "teams", title: "Time", order: "name",
    describe: (r) => `${s(r.name)} (${s(r.short_name)})`,
    prepare: (v, isNew) => (isNew ? { ...v, slug: slugify(s(v.name)) } : v),
    fields: [
      { name: "name", label: "Nome", required: true },
      { name: "short_name", label: "Sigla (até 5 letras)", required: true },
      { name: "crest_url", label: "Escudo", type: "image", bucket: "escudos" },
      { name: "past_wins", label: "Vitórias antes do app (só o nosso time)", type: "number", required: true, default: 0 },
      { name: "past_draws", label: "Empates antes do app", type: "number", required: true, default: 0 },
      { name: "past_losses", label: "Derrotas antes do app", type: "number", required: true, default: 0 },
    ],
  },
  {
    table: "competitions", title: "Campeonato", order: "name",
    describe: (r) => `${s(r.name)} · ${s(r.season)}`,
    prepare: (v, isNew) => (isNew ? { ...v, slug: slugify(`${v.name} ${v.season}`) } : v),
    fields: [
      { name: "name", label: "Nome", required: true },
      { name: "season", label: "Temporada (ano)", type: "number", required: true, default: new Date().getFullYear() },
      { name: "half_minutes", label: "Minutos por tempo", type: "number", required: true, default: 45 },
      { name: "format", label: "Formato", type: "select", required: true, default: "liga", options: [["liga", "Liga: todos contra todos, depois mata-mata"], ["copa", "Copa: grupos e tabela geral, depois mata-mata"]] },
      { name: "qualification_spots", label: "Classificados ao mata-mata (na Copa: por grupo)", type: "number", required: true, default: 8 },
      { name: "logo_url", label: "Logo do torneio", type: "image", bucket: "escudos" },
      { name: "is_champion", label: "Somos os atuais campeões (borda dourada)", type: "checkbox" },
    ],
  },
  {
    table: "competition_teams", title: "Inscrição", order: "competition_id", keys: ["competition_id", "team_id"],
    prepare: (v) => ({ ...v, group_name: v.group_name ? s(v.group_name).toUpperCase() : null }),
    describe: (r, n) => `${n("team_id", r.team_id)} · ${n("competition_id", r.competition_id)}${r.group_name ? ` · Grupo ${s(r.group_name)}` : ""}${r.points_adjustment ? ` (${s(r.points_adjustment)} pts)` : ""}`,
    fields: [
      { name: "competition_id", label: "Campeonato", from: { table: "competitions", label: "name" }, required: true },
      { name: "team_id", label: "Time", from: team, required: true },
      { name: "group_name", label: "Grupo (só na Copa: A, B, C...)" },
      { name: "points_adjustment", label: "Ajuste de pontos (punição negativa)", type: "number", required: true, default: 0 },
    ],
  },
  {
    table: "competition_players", title: "Atleta no campeonato", order: "competition_id", keys: ["competition_id", "player_id"],
    describe: (r, n) => `${n("player_id", r.player_id)} · ${n("competition_id", r.competition_id)}`,
    fields: [
      { name: "competition_id", label: "Campeonato", from: { table: "competitions", label: "name" }, required: true },
      { name: "player_id", label: "Jogador", from: { table: "players", label: "nickname" }, required: true },
      { name: "past_goals", label: "Gols antes do app", type: "number", required: true, default: 0 },
      { name: "past_games", label: "Jogos antes do app", type: "number", required: true, default: 0 },
      { name: "past_assists", label: "Assistências antes do app", type: "number", required: true, default: 0 },
      { name: "past_mvp", label: "Prêmios de Craque do Jogo antes do app", type: "number", required: true, default: 0 },
    ],
  },
  {
    table: "venues", title: "Campo", order: "name",
    describe: (r) => s(r.name),
    fields: [
      { name: "name", label: "Nome", required: true },
      { name: "address", label: "Endereço" },
      { name: "latitude", label: "Latitude", type: "number" },
      { name: "longitude", label: "Longitude", type: "number" },
      { name: "maps_url", label: "Link do Google Maps (opcional)" },
    ],
  },
  {
    table: "player_absences", title: "Desfalque", order: "starts_on",
    describe: (r, n) => `${n("player_id", r.player_id)} · ${n("reason", r.reason)} desde ${s(r.starts_on).split("-").reverse().join("/")}`,
    fields: [
      { name: "player_id", label: "Jogador", from: { table: "players", label: "nickname" }, required: true },
      { name: "reason", label: "Motivo", type: "select", required: true, options: [["lesao", "Lesão"], ["suspensao", "Suspensão"], ["outro", "Outro"]] },
      { name: "starts_on", label: "De", type: "date", required: true },
      { name: "ends_on", label: "Até (vazio = sem previsão)", type: "date" },
    ],
  },
];

const labels = ["Elenco", "Jogos", "Times", "Campeonatos", "Inscritos", "Atletas inscritos", "Campos", "Desfalques"];

export function Registry() {
  return <Tabs tabs={resources.map((r, i) => ({ id: r.table, label: labels[i], content: <CrudManager key={r.table} resource={r} /> }))} />;
}

const news: Resource = {
  table: "news", title: "Notícia", order: "created_at",
  afterSave: () => { void fetch("/api/push/dispatch", { method: "POST" }).catch(() => {}); },
  describe: (r) => `${r.published ? "" : "[rascunho] "}${s(r.title)}`,
  prepare: (v, isNew) => (isNew ? { ...v, slug: `${slugify(s(v.title))}-${Date.now().toString(36)}` } : v),
  fields: [
    { name: "title", label: "Título", required: true },
    { name: "category", label: "Categoria", type: "select", required: true, options: [["pre_jogo", "Pré-Jogo"], ["pos_jogo", "Pós-Jogo"], ["reforcos", "Reforços"], ["base_peneira", "Base/Peneira"], ["comunicado_oficial", "Comunicado Oficial"]] },
    { name: "summary", label: "Resumo" },
    { name: "content", label: "Texto", type: "textarea", required: true },
    { name: "cover_url", label: "Foto de capa", type: "image", bucket: "noticias" },
    { name: "published", label: "Publicada", type: "checkbox" },
    { name: "featured", label: "Destaque: avisar os torcedores (notificação ao publicar)", type: "checkbox" },
  ],
};

const gallery: Resource = {
  table: "media", title: "Foto", order: "created_at",
  describe: (r, n) => s(r.caption) || n("match_id", r.match_id) || n("news_id", r.news_id) || "Foto",
  fields: [
    { name: "url", label: "Foto", type: "image", bucket: "partidas", required: true },
    { name: "match_id", label: "Jogo", from: { table: "matches", label: "kickoff_at" } },
    { name: "news_id", label: "Ou notícia", from: { table: "news", label: "title" } },
    { name: "caption", label: "Legenda" },
  ],
};

const signings: Resource = {
  table: "signings", title: "Contratação", order: "signed_at",
  afterSave: () => { void fetch("/api/push/dispatch", { method: "POST" }).catch(() => {}); },
  prepare: (v) => {
    if (v.signed_at) return v;
    const rest = { ...v };
    delete rest.signed_at;
    return rest;
  },
  describe: (r, n) => `${s(r.player_name)}${r.competition_id ? ` · ${n("competition_id", r.competition_id)}` : ""}${r.published ? "" : " · oculta"}`,
  fields: [
    { name: "player_name", label: "Nome do atleta", required: true },
    { name: "position", label: "Posição", type: "select", options: [["Goleiro", "Goleiro"], ["Lateral", "Lateral"], ["Zagueiro", "Zagueiro"], ["Volante", "Volante"], ["Meia", "Meia"], ["Atacante", "Atacante"]] },
    { name: "photo_url", label: "Foto", type: "image", bucket: "noticias" },
    { name: "competition_id", label: "Campeonato para o qual foi contratado", from: { table: "competitions", label: "name" } },
    { name: "note", label: "Texto curto (aparece na tela cheia)", type: "textarea" },
    { name: "signed_at", label: "Data do anúncio (vazio = agora; a faixa mostra por 7 dias)", type: "datetime" },
    { name: "published", label: "Mostrar na faixa", type: "checkbox", default: true },
    { name: "notify", label: "Avisar os torcedores (notificação)", type: "checkbox", default: true },
  ],
};

export function Newsroom() {
  return (
    <Tabs
      tabs={[
        { id: "news", label: "Notícias", content: <CrudManager key="news" resource={news} /> },
        { id: "signings", label: "Contratações", content: <CrudManager key="signings" resource={signings} /> },
        { id: "media", label: "Galeria", content: <CrudManager key="media" resource={gallery} /> },
      ]}
    />
  );
}
