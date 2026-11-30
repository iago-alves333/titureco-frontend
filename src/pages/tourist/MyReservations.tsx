import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/services/api';
import type { ReservationResponse, SpringPage, Status } from '@/types/api';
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
import { cn, getErrorMessage, STATUS_BADGE_CLASSES, STATUS_LABELS } from '@/lib/utils';
import { usePageTitle } from '@/lib/hooks';
import { useAuth } from '@/contexts/AuthContext';

export default function MyReservations() {
  usePageTitle('Minhas Reservas');
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | Status>('ALL');

  const { data: reservations = [], isLoading } = useQuery({
    queryKey: ['reservations', 'mine', user?.id],
    queryFn: async () => {
      const { data } = await api.get<SpringPage<ReservationResponse>>('/api/v1/reservations', {
        params: { size: 100 },
      });
      return data.content ?? [];
    },
  });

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
            Cancele agendamentos pendentes ou confirmados e avalie passeios concluídos.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por status">
          {(['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as const).map((st) => (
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
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">
                    <Link
                      to={`/attractions/${r.attractionId}`}
                      className="text-foreground hover:text-primary hover:underline"
                    >
                      {r.attractionTitle || 'Ver atração'}
                    </Link>
                  </TableCell>
                  <TableCell className="tabular-nums text-muted-foreground whitespace-nowrap">
                    {new Date(r.reservedFor).toLocaleString('pt-BR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_BADGE_CLASSES[r.status] || ''}>
                      {STATUS_LABELS[r.status] ?? r.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {(r.status === 'PENDING' || r.status === 'CONFIRMED') && (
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
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
