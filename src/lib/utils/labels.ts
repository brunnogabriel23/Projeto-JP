import type { Enums } from "@/types/database";

export const positionLabel: Record<Enums<"player_position">, string> = {
  goleiro: "Goleiro", zagueiro: "Zagueiro", lateral: "Lateral", volante: "Volante", meia: "Meia", atacante: "Atacante",
};

export const categoryLabel: Record<Enums<"news_category">, string> = {
  pre_jogo: "Pré-Jogo", pos_jogo: "Pós-Jogo", reforcos: "Reforços", base_peneira: "Base/Peneira", comunicado_oficial: "Comunicado Oficial",
};
