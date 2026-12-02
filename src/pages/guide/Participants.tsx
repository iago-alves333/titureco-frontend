import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/services/api';
import type {
  ReservationResponse,
  AttractionResponse,
  SpringPage,
} from '@/types/api';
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
import { ArrowLeft, History } from 'lucide-react';
import { cn, formatBRL, getErrorMessage, STATUS_BADGE_CLASSES, STATUS_LABELS } from '@/lib/utils';
import { usePageTitle } from '@/lib/hooks';

export default function Participants() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [historyTarget, setHistoryTarget] = useState<ReservationResponse | null>(null);

  const { data: attraction } = useQuery({
    queryKey: ['attraction', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<AttractionResponse>(`/api/v1/attractions/${id}`);
      return data;
    },
  });

  usePageTitle(
    attraction ? `Participantes · ${attraction.title}` : 'Participantes do passeio',
  );

  const { data: reservations = [], isLoading } = useQuery({
    queryKey: ['reservations', 'attraction', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<SpringPage<ReservationResponse>>(
        `/api/v1/reservations/guide/attractions/${id}`,
        { params: { size: 100 } },
      );
      return data.content ?? [];
    },
  });

  const actionMutation = useMutation({
    mutationFn: async ({
      resId,
      action,
    }: {
      resId: string;
      action: 'confirm' | 'complete';
    }) => {
      await api.patch(`/api/v1/reservations/${resId}/${action}`);
      return action;
    },
    onSuccess: (action) => {
      toast.success(
        action === 'confirm' ? 'Reserva confirmada.' : 'Reserva marcada como concluída.',
      );
      queryClient.invalidateQueries({ queryKey: ['reservations', 'attraction', id] });
      queryClient.invalidateQueries({ queryKey: ['reservations', 'guide'] });
      queryClient.invalidateQueries({ queryKey: ['guide', 'analytics'] });
    },
    onError: (err, { action }) => {
      toast.error(
        getErrorMessage(
          err,
          `Não foi possível ${action === 'confirm' ? 'confirmar' : 'concluir'} a reserva.`,
        ),
      );
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-16 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/guide/dashboard"
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'default' }),
            '-ml-2 h-10 px-2.5 text-muted-foreground hover:text-foreground',
          )}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar ao painel
        </Link>
        {id && (
          <Link
            to={`/guide/attractions/${id}/slots`}
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-9')}
          >
            Gerenciar horários
          </Link>
        )}
      </div>

      <div className="border-b border-border/80 pb-6 space-y-1.5">
        <h1 className="font-heading text-3xl sm:text-4xl font-normal tracking-tight text-foreground">
          {attraction?.title || 'Participantes'}
        </h1>
        <p className="text-sm text-muted-foreground">
          Acompanhe reservas, valores, pagamentos e conclua passeios para liberar avaliações.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-14 rounded-xl bg-muted" />
          ))}
        </div>
      ) : reservations.length === 0 ? (
        <div className="rounded-xl border border-border bg-card px-6 py-16 text-center">
          <p className="text-base font-medium text-foreground">
            Nenhuma reserva para este passeio.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Turista</TableHead>
                <TableHead>Data reservada</TableHead>
                <TableHead>Vagas / Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reservations.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium text-foreground">
                    {r.touristName || r.touristId}
                  </TableCell>
                  <TableCell className="tabular-nums text-muted-foreground whitespace-nowrap">
                    {new Date(r.reservedFor).toLocaleString('pt-BR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </TableCell>
                  <TableCell className="tabular-nums whitespace-nowrap">
                    {r.quantity ?? 1}x · {r.totalAmount != null ? formatBRL(r.totalAmount) : '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_BADGE_CLASSES[r.status] || ''}>
                      {STATUS_LABELS[r.status] ?? r.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-2 whitespace-nowrap">
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      onClick={() => setHistoryTarget(r)}
                    >
                      <History className="size-3.5" aria-hidden="true" />
                      Histórico
                    </Button>
                    {r.status === 'PENDING' && (
                      <Button
                        size="sm"
                        disabled={actionMutation.isPending}
                        onClick={() =>
                          actionMutation.mutate({ resId: r.id, action: 'confirm' })
                        }
                      >
                        Confirmar
                      </Button>
                    )}
                    {r.status === 'CONFIRMED' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={actionMutation.isPending}
                        onClick={() =>
                          actionMutation.mutate({ resId: r.id, action: 'complete' })
                        }
                      >
                        Concluir
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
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
