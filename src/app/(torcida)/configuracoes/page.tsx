import { PushButton } from "@/components/pwa/PushButton";
import { ThemeSelector } from "@/components/settings/ThemeSelector";
import { Card, PageTitle } from "@/components/ui";

export const metadata = { title: "Configurações" };

export default function ConfiguracoesPage() {
  return (
    <>
      <PageTitle>Configurações</PageTitle>
      <div className="space-y-4">
        <Card className="space-y-3">
          <h2 className="text-lg font-black">Notificações</h2>
          <p className="text-sm text-muted">Receba no celular os gols, as notícias em destaque e as contratações.</p>
          <PushButton />
        </Card>
        <Card className="space-y-3">
          <h2 className="text-lg font-black">Aparência</h2>
          <ThemeSelector />
          <p className="text-sm text-muted">Automático segue o modo do seu celular.</p>
        </Card>
      </div>
    </>
  );
}
