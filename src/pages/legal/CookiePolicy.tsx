import { Button } from '@/components/ui/button';
import { openCookieSettings } from '@/lib/consent';
import { usePageTitle } from '@/lib/hooks';

export default function CookiePolicy() {
  usePageTitle('Política de Cookies');

  return (
    <article className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-8 text-foreground">
      <header className="space-y-2 border-b border-border/80 pb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Projeto de portfólio · Versão 1.0
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-normal tracking-tight">
          Política de Cookies e Armazenamento Local
        </h1>
        <p className="text-sm text-muted-foreground">
          O Titureco Pro <strong>não utiliza cookies de rastreamento, anúncios ou analytics de terceiros</strong>.
          Abaixo está o inventário completo das chaves gravadas no <code>localStorage</code> do navegador.
        </p>
      </header>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">Chave</th>
              <th className="px-4 py-2.5 font-medium">Categoria</th>
              <th className="px-4 py-2.5 font-medium">Finalidade</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70 text-xs sm:text-sm">
            <tr>
              <td className="px-4 py-2.5 font-mono text-xs">accessToken</td>
              <td className="px-4 py-2.5 text-muted-foreground">Essencial</td>
              <td className="px-4 py-2.5 text-muted-foreground">JWT de curta duração (15 min) para autenticar chamadas à API.</td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-mono text-xs">refreshToken</td>
              <td className="px-4 py-2.5 text-muted-foreground">Essencial</td>
              <td className="px-4 py-2.5 text-muted-foreground">Token de renovação de sessão (7 dias), revogado no logout.</td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-mono text-xs">theme</td>
              <td className="px-4 py-2.5 text-muted-foreground">Essencial</td>
              <td className="px-4 py-2.5 text-muted-foreground">Mantém o tema claro ou escuro escolhido pelo usuário.</td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-mono text-xs">titureco_consent_v1</td>
              <td className="px-4 py-2.5 text-muted-foreground">Essencial</td>
              <td className="px-4 py-2.5 text-muted-foreground">Guarda sua escolha de privacidade para não exibir o aviso novamente.</td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-mono text-xs">titureco_nearby_radius</td>
              <td className="px-4 py-2.5 text-muted-foreground">Opcional (opt-in)</td>
              <td className="px-4 py-2.5 text-muted-foreground">Salva o último raio de busca selecionado em <code>/nearby</code>. Removida ao revogar consentimento.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-5">
        <div className="space-y-1">
          <h2 className="text-sm font-medium text-foreground">Alterar ou revogar consentimento</h2>
          <p className="text-xs text-muted-foreground">
            Você pode desativar a categoria opcional a qualquer momento — as chaves correspondentes são apagadas imediatamente.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={openCookieSettings}>
          Gerenciar preferências de cookies
        </Button>
      </section>
    </article>
  );
}
