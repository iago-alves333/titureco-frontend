import { Link } from 'react-router-dom';
import { usePageTitle } from '@/lib/hooks';

export default function PrivacyPolicy() {
  usePageTitle('Política de Privacidade (LGPD)');

  return (
    <article className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-8 text-foreground">
      <header className="space-y-2 border-b border-border/80 pb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Projeto de portfólio · Versão 1.0
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-normal tracking-tight">
          Política de Privacidade
        </h1>
        <p className="text-sm text-muted-foreground">
          Este ambiente demonstra boas práticas de conformidade com a Lei Geral de Proteção de Dados
          (LGPD — Lei nº 13.709/2018) em um sistema de reservas em modo sandbox. Não insira dados
          pessoais ou financeiros reais.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="font-heading text-2xl font-normal">1. Dados coletados e bases legais</h2>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">Dado</th>
                <th className="px-4 py-2.5 font-medium">Finalidade</th>
                <th className="px-4 py-2.5 font-medium">Base legal (LGPD)</th>
                <th className="px-4 py-2.5 font-medium">Retenção</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70 text-xs sm:text-sm">
              <tr>
                <td className="px-4 py-2.5 font-medium">Nome, e-mail e senha (BCrypt)</td>
                <td className="px-4 py-2.5 text-muted-foreground">Autenticação e gestão de conta</td>
                <td className="px-4 py-2.5 text-muted-foreground">Execução de contrato (Art. 7º, V)</td>
                <td className="px-4 py-2.5 text-muted-foreground">Enquanto ativa ou até anonimização</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">Reservas e pagamentos</td>
                <td className="px-4 py-2.5 text-muted-foreground">Controle de vagas, checkout sandbox e reembolsos (sem cartão)</td>
                <td className="px-4 py-2.5 text-muted-foreground">Execução de contrato / Obrigação legal</td>
                <td className="px-4 py-2.5 text-muted-foreground">5 anos (referência fiscal)</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">Aceite de termos (`terms_version`, data)</td>
                <td className="px-4 py-2.5 text-muted-foreground">Comprovação auditável de ciência</td>
                <td className="px-4 py-2.5 text-muted-foreground">Obrigação legal / Exercício regular</td>
                <td className="px-4 py-2.5 text-muted-foreground">5 anos após encerramento</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">Geolocalização no navegador</td>
                <td className="px-4 py-2.5 text-muted-foreground">Busca por raio em `/nearby` (não salva no perfil)</td>
                <td className="px-4 py-2.5 text-muted-foreground">Consentimento (Art. 7º, I)</td>
                <td className="px-4 py-2.5 text-muted-foreground">Apenas durante a sessão</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">Endereço IP e logs de borda</td>
                <td className="px-4 py-2.5 text-muted-foreground">Rate limit distribuído e prevenção de abuso</td>
                <td className="px-4 py-2.5 text-muted-foreground">Legítimo interesse / Marco Civil</td>
                <td className="px-4 py-2.5 text-muted-foreground">Mínimo de 6 meses em produção</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-2xl font-normal">2. Compartilhamento com terceiros</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
          <li><strong>Mercado Pago (Sandbox):</strong> redirecionamento externo via Checkout Pro; nenhum número de cartão trafega ou é armazenado no Titureco.</li>
          <li><strong>OpenStreetMap:</strong> carregamento de tiles de mapa na interface Leaflet.</li>
          <li><strong>Google Fonts:</strong> carregamento da fonte de títulos (`Newsreader`); a fonte de corpo (`Geist`) é servida localmente.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-2xl font-normal">3. Seus direitos (Art. 18 da LGPD)</h2>
        <p className="text-sm text-muted-foreground">
          No seu{' '}
          <Link to="/profile" className="underline underline-offset-2 text-foreground hover:text-primary">
            perfil
          </Link>
          , você pode exercer de forma direta:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
          <li><strong>Acesso e correção:</strong> editar nome, e-mail e senha.</li>
          <li><strong>Preferências de comunicação:</strong> ativar ou silenciar e-mails de confirmação, pagamento e cancelamento.</li>
          <li><strong>Portabilidade:</strong> baixar um arquivo JSON com todos os dados vinculados à sua conta.</li>
          <li><strong>Eliminação por anonimização:</strong> remover seus dados pessoais mantendo a integridade estatística e de auditoria das reservas.</li>
        </ul>
      </section>
    </article>
  );
}
