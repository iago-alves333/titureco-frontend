import { Link } from 'react-router-dom';
import { usePageTitle } from '@/lib/hooks';

export default function TermsOfUse() {
  usePageTitle('Termos de Uso e Cancelamento');

  return (
    <article className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-8 text-foreground">
      <header className="space-y-2 border-b border-border/80 pb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Projeto de portfólio · Versão 1.0
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-normal tracking-tight">
          Termos de Uso e Cancelamento
        </h1>
        <p className="text-sm text-muted-foreground">
          Regras demonstrativas da plataforma Titureco Pro. Todas as atrações, valores e transações
          de pagamento funcionam exclusivamente em ambiente sandbox para fins acadêmicos e de portfólio.
        </p>
      </header>

      <section className="space-y-2">
        <h2 className="font-heading text-2xl font-normal">1. Conta e responsabilidades</h2>
        <p className="text-sm text-muted-foreground">
          O cadastro cria uma conta com perfil <strong className="text-foreground">Turista</strong>. A
          promoção para <strong className="text-foreground">Guia</strong> é realizada pela administração.
          Cada usuário é responsável por manter suas credenciais em sigilo.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-2xl font-normal">2. Reservas por horário e hold de 15 minutos</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
          <li>As reservas são vinculadas a horários abertos com capacidade controlada por lock transacional.</li>
          <li>Em passeios pagos, as vagas ficam bloqueadas em estado <code>PENDING_PAYMENT</code> por <strong>15 minutos</strong>; sem confirmação nesse prazo, a reserva expira automaticamente e as vagas retornam ao horário.</li>
          <li>Nenhum dado de cartão de crédito é solicitado ou armazenado pelo Titureco.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-2xl font-normal">3. Cancelamento e reembolso</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
          <li>Cancelamentos feitos pelo turista com <strong>24 horas ou mais</strong> de antecedência recebem reembolso automático no provedor sandbox.</li>
          <li>Cancelamentos de turma realizados pelo guia reembolsam integralmente os participantes afetados.</li>
          <li>Todas as transições de estado ficam registradas na trilha de auditoria da reserva.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-2xl font-normal">4. Avaliações</h2>
        <p className="text-sm text-muted-foreground">
          Para preservar a confiabilidade dos comentários, somente turistas com reserva no estado{' '}
          <strong>Concluída (COMPLETED)</strong> podem avaliar uma atração. Consulte também nossa{' '}
          <Link to="/privacidade" className="underline underline-offset-2 text-foreground hover:text-primary">
            Política de Privacidade
          </Link>
          .
        </p>
      </section>
    </article>
  );
}
