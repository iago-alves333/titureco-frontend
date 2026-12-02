import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import api from '@/services/api';
import type { PaymentResponse, ReservationResponse } from '@/types/api';
import { buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  cn,
  formatBRL,
  PAYMENT_STATUS_BADGE_CLASSES,
  PAYMENT_STATUS_LABELS,
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
} from '@/lib/utils';
import { usePageTitle } from '@/lib/hooks';

export default function PaymentReturn() {
  usePageTitle('Retorno do pagamento');
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const isMockCheckout = searchParams.get('mock') === 'true';

  const { data: reservation, isLoading } = useQuery({
    queryKey: ['reservation', id],
    enabled: Boolean(id),
    refetchInterval: (query) =>
      query.state.data?.status === 'PENDING_PAYMENT' ? 3000 : false,
    queryFn: async () => {
      const { data } = await api.get<ReservationResponse>(`/api/v1/reservations/${id}`);
      return data;
    },
  });

  const { data: payments = [] } = useQuery({
    queryKey: ['reservations', id, 'payments'],
    enabled: Boolean(id),
    refetchInterval: reservation?.status === 'PENDING_PAYMENT' ? 3000 : false,
    queryFn: async () => {
      const { data } = await api.get<PaymentResponse[]>(`/api/v1/reservations/${id}/payments`);
      return data ?? [];
    },
  });

  const latestPayment = payments[0];

  if (isLoading) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">Verificando status do pagamento…</p>
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
        <h1 className="font-heading text-2xl font-normal text-foreground">
          Reserva não encontrada
        </h1>
        <Link to="/reservations" className={cn(buttonVariants({ variant: 'outline' }), 'h-10 px-4')}>
          Ir para minhas reservas
        </Link>
      </div>
    );
  }

  const isConfirmed = reservation.status === 'CONFIRMED' || reservation.status === 'COMPLETED';
  const isPending = reservation.status === 'PENDING_PAYMENT';

  return (
    <div className="mx-auto max-w-xl px-4 sm:px-6 pt-12 pb-20">
      <div className="rounded-xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-6 text-center">
        <div className="flex justify-center">
          {isConfirmed ? (
            <CheckCircle2 className="size-12 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          ) : isPending ? (
            <Clock className="size-12 text-amber-600 dark:text-amber-400 animate-pulse" aria-hidden="true" />
          ) : (
            <XCircle className="size-12 text-destructive" aria-hidden="true" />
          )}
        </div>

        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-normal tracking-tight text-foreground">
            {isConfirmed
              ? 'Pagamento confirmado!'
              : isPending
                ? 'Aguardando confirmação do pagamento'
                : 'Reserva não concluída'}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {isConfirmed
              ? 'Suas vagas estão garantidas. Você pode acompanhar os detalhes e o histórico em Minhas Reservas.'
              : isPending
                ? isMockCheckout
                  ? 'Ambiente de pagamento simulado (mock). Assim que o webhook de aprovação for enviado, esta tela atualizará automaticamente.'
                  : 'Estamos aguardando a confirmação do provedor de pagamento. Esta página atualiza automaticamente.'
                : 'O prazo de pagamento expirou ou a reserva foi cancelada e as vagas foram liberadas.'}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-background p-4 text-left space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Passeio</span>
            <span className="font-medium text-foreground">{reservation.attractionTitle}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Data</span>
            <span className="tabular-nums text-foreground">
              {new Date(reservation.reservedFor).toLocaleString('pt-BR', {
                dateStyle: 'short',
                timeStyle: 'short',
              })}
            </span>
          </div>
          {reservation.quantity != null && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Vagas</span>
              <span className="tabular-nums text-foreground">{reservation.quantity}</span>
            </div>
          )}
          {reservation.totalAmount != null && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Total</span>
              <span className="font-semibold tabular-nums text-foreground">
                {formatBRL(reservation.totalAmount)}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Status da reserva</span>
            <Badge variant="outline" className={STATUS_BADGE_CLASSES[reservation.status] || ''}>
              {STATUS_LABELS[reservation.status] ?? reservation.status}
            </Badge>
          </div>
          {latestPayment && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Status do pagamento</span>
              <Badge
                variant="outline"
                className={PAYMENT_STATUS_BADGE_CLASSES[latestPayment.status] || ''}
              >
                {PAYMENT_STATUS_LABELS[latestPayment.status] ?? latestPayment.status}
              </Badge>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <Link to="/reservations" className={cn(buttonVariants({ size: 'default' }), 'h-11 flex-1')}>
            Ver minhas reservas
          </Link>
          <Link
            to={`/attractions/${reservation.attractionId}`}
            className={cn(buttonVariants({ variant: 'outline', size: 'default' }), 'h-11 flex-1')}
          >
            Voltar ao passeio
          </Link>
        </div>
      </div>
    </div>
  );
}
