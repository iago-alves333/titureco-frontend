import { useQuery } from '@tanstack/react-query';
import api from '@/services/api';
import type {
  PaymentResponse,
  ReservationEventResponse,
  ReservationResponse,
} from '@/types/api';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  EVENT_TYPE_LABELS,
  formatBRL,
  PAYMENT_STATUS_BADGE_CLASSES,
  PAYMENT_STATUS_LABELS,
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
} from '@/lib/utils';

interface ReservationHistoryDialogProps {
  reservation: ReservationResponse | null;
  onClose: () => void;
}

export default function ReservationHistoryDialog({
  reservation,
  onClose,
}: ReservationHistoryDialogProps) {
  const reservationId = reservation?.id;

  const { data: events = [], isLoading: eventsLoading } = useQuery({
    queryKey: ['reservations', reservationId, 'events'],
    enabled: Boolean(reservationId),
    queryFn: async () => {
      const { data } = await api.get<ReservationEventResponse[]>(
        `/api/v1/reservations/${reservationId}/events`,
      );
      return data ?? [];
    },
  });

  const { data: payments = [], isLoading: paymentsLoading } = useQuery({
    queryKey: ['reservations', reservationId, 'payments'],
    enabled: Boolean(reservationId),
    queryFn: async () => {
      const { data } = await api.get<PaymentResponse[]>(
        `/api/v1/reservations/${reservationId}/payments`,
      );
      return data ?? [];
    },
  });

  return (
    <Dialog open={Boolean(reservation)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-normal">
            Histórico da reserva
          </DialogTitle>
        </DialogHeader>

        {reservation && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-sm">
              <div>
                <p className="font-medium text-foreground">
                  {reservation.attractionTitle}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {new Date(reservation.reservedFor).toLocaleString('pt-BR', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
                  {reservation.quantity ? ` · ${reservation.quantity} vaga(s)` : ''}
                  {reservation.totalAmount != null
                    ? ` · ${formatBRL(reservation.totalAmount)}`
                    : ''}
                </p>
              </div>
              <Badge
                variant="outline"
                className={STATUS_BADGE_CLASSES[reservation.status] || ''}
              >
                {STATUS_LABELS[reservation.status] ?? reservation.status}
              </Badge>
            </div>

            {/* Pagamentos */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Pagamentos
              </h3>
              {paymentsLoading ? (
                <div className="h-12 rounded-lg bg-muted animate-pulse" />
              ) : payments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhum pagamento registrado para esta reserva.
                </p>
              ) : (
                <div className="space-y-2">
                  {payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm"
                    >
                      <div className="space-y-0.5">
                        <p className="font-medium tabular-nums text-foreground">
                          {formatBRL(p.amount)} · {p.provider}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          Criado em{' '}
                          {new Date(p.createdAt).toLocaleString('pt-BR', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                          {p.refundId ? ` · Reembolso #${p.refundId}` : ''}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={PAYMENT_STATUS_BADGE_CLASSES[p.status] || ''}
                      >
                        {PAYMENT_STATUS_LABELS[p.status] ?? p.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <Separator />

            {/* Linha do tempo de auditoria */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Linha do tempo
              </h3>
              {eventsLoading ? (
                <div className="space-y-2 animate-pulse">
                  <div className="h-10 rounded-lg bg-muted" />
                  <div className="h-10 rounded-lg bg-muted" />
                </div>
              ) : events.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhum evento de auditoria registrado.
                </p>
              ) : (
                <ol className="relative border-l border-border ml-2 pl-4 space-y-3.5">
                  {events.map((ev) => (
                    <li key={ev.id} className="relative space-y-0.5">
                      <span
                        className="absolute -left-[21px] top-1.5 size-2.5 rounded-full bg-primary ring-4 ring-background"
                        aria-hidden="true"
                      />
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-medium text-foreground">
                          {EVENT_TYPE_LABELS[ev.eventType] ?? ev.eventType}
                        </p>
                        <time className="text-xs text-muted-foreground tabular-nums">
                          {new Date(ev.createdAt).toLocaleString('pt-BR', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </time>
                      </div>
                      {ev.reason && (
                        <p className="text-xs text-muted-foreground">{ev.reason}</p>
                      )}
                      <p className="text-[11px] text-muted-foreground/80">
                        Origem: {ev.actorType}
                        {ev.fromStatus && ev.toStatus && ev.fromStatus !== ev.toStatus
                          ? ` · ${STATUS_LABELS[ev.fromStatus] ?? ev.fromStatus} → ${STATUS_LABELS[ev.toStatus] ?? ev.toStatus}`
                          : ''}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
