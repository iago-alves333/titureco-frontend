import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, CreditCard, History } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/services/api';
import type { PaymentResponse, ReservationResponse, SpringPage, Status } from '@/types/api';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import ReservationHistoryDialog from '@/components/ReservationHistoryDialog';
import {
  cn,
  createIdempotencyKey,
  formatBRL,
  formatRemainingHold,
  getErrorMessage,
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
} from '@/lib/utils';
import { usePageTitle } from '@/lib/hooks';
import { useAuth } from '@/contexts/AuthContext';

const FILTER_STATUSES: ('ALL' | Status)[] = [
  'ALL',
  'PENDING_PAYMENT',
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
];

export default function MyReservations() {
  usePageTitle('Minhas Reservas');
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | Status>('ALL');
  const [historyTarget, setHistoryTarget] = useState<ReservationResponse | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const { data: reservations = [], isLoading } = useQuery({
    queryKey: ['reservations', 'mine', user?.id],
    queryFn: async () => {
      const { data } = await api.get<SpringPage<ReservationResponse>>('/api/v1/reservations', {
        params: { size: 100 },
      });
      return data.content ?? [];
    },
  });

  const hasPendingPayment = reservations.some((r) => r.status === 'PENDING_PAYMENT');
  useEffect(() => {
    if (!hasPendingPayment) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [hasPendingPayment]);

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.patch(`/api/v1/reservations/${id}/cancel`);
    },
    onSuccess: () => {
      toast.success('Reserva cancelada com sucesso.');
      queryClient.invalidateQueries({ queryKey: ['reservations', 'mine', user?.id] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível cancelar a reserva.'));
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post<PaymentResponse>(
        `/api/v1/reservations/${id}/checkout`,
        {},
        { headers: { 'Idempotency-Key': createIdempotencyKey() } },
      );
      return data;
    },
    onSuccess: (payment) => {
      if (!payment.checkoutUrl) {
        toast.error('URL de checkout indisponível.');
        return;
      }
      if (payment.checkoutUrl.startsWith(window.location.origin)) {
        navigate(payment.checkoutUrl.slice(window.location.origin.length));
      } else if (payment.checkoutUrl.startsWith('/')) {
        navigate(payment.checkoutUrl);
      } else {
        window.location.assign(payment.checkoutUrl);
      }
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível iniciar o checkout.'));
    },
  });

  const filtered =
    filter === 'ALL' ? reservations : reservations.filter((r) => r.status === filter);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 pb-16 space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-border/80 pb-6">
        <div className="space-y-1.5">
          <h1 className="font-heading text-3xl sm:text-4xl font-normal tracking-tight text-foreground">
            Minhas reservas
          </h1>
          <p className="text-sm text-muted-foreground">
            Conclua pagamentos pendentes, acompanhe o histórico ou cancele (reembolso automático com 24h de antecedência).
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por status">
          {FILTER_STATUSES.map((st) => (
            <Button
              key={st}
              size="sm"
              className="h-9 px-3"
              variant={filter === st ? 'default' : 'outline'}
              onClick={() => setFilter(st)}
            >
              {st === 'ALL' ? 'Todas' : STATUS_LABELS[st]}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-14 rounded-xl bg-muted" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-border bg-card px-6 py-16 text-center space-y-3">
          <p className="text-base font-medium text-foreground">Nenhuma reserva encontrada.</p>
          <div>
            <Link
              to="/"
              className={cn(buttonVariants({ variant: 'outline', size: 'default' }), 'h-10 px-4')}
            >
              Explorar atrações disponíveis
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Atração</TableHead>
                <TableHead>Data reservada</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r) => {
                const remaining =
                  r.status === 'PENDING_PAYMENT'
                    ? formatRemainingHold(r.expiresAt, nowMs)
                    : null;
                const holdExpired = remaining === 'Expirado';
                const canCancel =
                  r.status === 'PENDING' ||
                  r.status === 'PENDING_PAYMENT' ||
                  r.status === 'CONFIRMED';

                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">
                      <Link
                        to={`/attractions/${r.attractionId}`}
                        className="text-foreground hover:text-primary hover:underline"
                      >
                        {r.attractionTitle || 'Ver atração'}
                      </Link>
                      {r.quantity && r.quantity > 1 && (
                        <span className="ml-2 text-xs text-muted-foreground tabular-nums">
                          ({r.quantity} vagas)
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground whitespace-nowrap">
                      {new Date(r.reservedFor).toLocaleString('pt-BR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </TableCell>
                    <TableCell className="tabular-nums whitespace-nowrap">
                      {r.totalAmount != null ? formatBRL(r.totalAmount) : '—'}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <Badge variant="outline" className={STATUS_BADGE_CLASSES[r.status] || ''}>
                          {STATUS_LABELS[r.status] ?? r.status}
                        </Badge>
                        {remaining && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-orange-700 dark:text-orange-300 tabular-nums">
                            <Clock className="size-3" aria-hidden="true" />
                            {holdExpired ? 'Hold expirado' : `Expira em ${remaining}`}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
                        {r.status === 'PENDING_PAYMENT' && !holdExpired && (
                          <Button
                            size="sm"
                            className="gap-1.5"
                            disabled={checkoutMutation.isPending}
                            onClick={() => checkoutMutation.mutate(r.id)}
                          >
                            <CreditCard className="size-3.5" aria-hidden="true" />
                            Pagar agora
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1.5"
                          onClick={() => setHistoryTarget(r)}
                        >
                          <History className="size-3.5" aria-hidden="true" />
                          Histórico
                        </Button>
                        {canCancel && (
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={cancelMutation.isPending}
                            onClick={() => cancelMutation.mutate(r.id)}
                          >
                            Cancelar
                          </Button>
                        )}
                        {r.status === 'COMPLETED' && (
                          <Link
                            to={`/attractions/${r.attractionId}`}
                            className="text-sm font-medium text-primary hover:underline"
                          >
                            Avaliar passeio
                          </Link>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <ReservationHistoryDialog
        reservation={historyTarget}
        onClose={() => setHistoryTarget(null)}
      />
    </div>
  );
}
