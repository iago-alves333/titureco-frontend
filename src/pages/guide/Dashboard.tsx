import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/services/api';
import type {
  AttractionResponse,
  GuideSummaryResponse,
  ReservationResponse,
  SpringPage,
  Status,
} from '@/types/api';
import { useAuth } from '@/contexts/AuthContext';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import AttractionCard, { AttractionCardSkeleton } from '@/components/AttractionCard';
import { attractionSchema, cn, formatBRL, getErrorMessage, type AttractionFormValues } from '@/lib/utils';
import { useMyAttractions, usePageTitle } from '@/lib/hooks';

const STATUS_META: { status: Status; label: string; barClass: string }[] = [
  { status: 'PENDING_PAYMENT', label: 'Aguardando pgto', barClass: 'bg-orange-500' },
  { status: 'PENDING', label: 'Pendentes', barClass: 'bg-amber-500' },
  { status: 'CONFIRMED', label: 'Confirmadas', barClass: 'bg-emerald-500' },
  { status: 'COMPLETED', label: 'Concluídas', barClass: 'bg-blue-500' },
  { status: 'CANCELLED', label: 'Canceladas', barClass: 'bg-red-500' },
  { status: 'EXPIRED', label: 'Expiradas', barClass: 'bg-zinc-400' },
];

export default function GuideDashboard() {
  usePageTitle('Dashboard do Guia');
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<AttractionResponse | null>(null);

  const { data: attractions = [], isLoading } = useMyAttractions(
    user?.id,
    user?.role === 'ADMIN',
  );

  const { data: reservations = [] } = useQuery({
    queryKey: ['reservations', 'guide', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await api.get<SpringPage<ReservationResponse>>(
        '/api/v1/reservations/guide',
        { params: { size: 200 } },
      );
      return data.content ?? [];
    },
  });

  const { data: analytics } = useQuery({
    queryKey: ['guide', 'analytics', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await api.get<GuideSummaryResponse>('/api/v1/guide/analytics/summary');
      return data;
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AttractionFormValues>({
    resolver: zodResolver(attractionSchema),
  });

  useEffect(() => {
    if (editing) {
      reset({
        title: editing.title,
        description: editing.description ?? '',
        price: Number(editing.price ?? 0),
        availableSpots: Number(editing.availableSpots ?? 0),
        latitude: editing.latitude,
        longitude: editing.longitude,
      });
    }
  }, [editing, reset]);

  const updateMutation = useMutation({
    mutationFn: async (values: AttractionFormValues) => {
      if (!editing) return;
      await api.put(`/api/v1/attractions/${editing.id}`, values);
    },
    onSuccess: () => {
      toast.success('Atração atualizada com sucesso!');
      setEditing(null);
      queryClient.invalidateQueries({ queryKey: ['attractions'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Erro ao atualizar atração.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/v1/attractions/${id}`);
    },
    onSuccess: () => {
      toast.success('Atração excluída.');
      queryClient.invalidateQueries({ queryKey: ['attractions'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Erro ao excluir atração.'));
    },
  });

  const totalAttractions = attractions.length;
  const totalReservations = reservations.length;
  const avgRating =
    totalAttractions > 0
      ? (
          attractions.reduce((acc, a) => acc + Number(a.ratingAverage || 0), 0) /
          totalAttractions
        ).toFixed(1)
      : '0.0';

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-8 pb-16 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border/80 pb-6">
        <div className="space-y-1.5">
          <h1 className="font-heading text-3xl sm:text-4xl font-normal tracking-tight text-foreground">
            Painel do guia
          </h1>
          <p className="text-sm text-muted-foreground">
            Receita, ocupação de horários, reservas e gestão dos seus passeios cadastrados.
          </p>
        </div>
        <Link
          to="/guide/map"
          className={cn(buttonVariants({ size: 'default' }), 'h-11 px-4 w-full sm:w-auto')}
        >
          + Cadastrar no mapa
        </Link>
      </div>

      {/* ── Financial & Occupancy KPI Strip ──────────────────── */}
      <section
        aria-label="Indicadores financeiros e de ocupação"
        className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border rounded-xl border border-border bg-card shadow-sm overflow-hidden"
      >
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Receita confirmada</p>
          <p className="font-heading text-2xl sm:text-3xl font-normal text-foreground tabular-nums">
            {formatBRL(analytics?.confirmedRevenue ?? 0)}
          </p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Em pagamento (hold)</p>
          <p className="font-heading text-2xl sm:text-3xl font-normal text-foreground tabular-nums">
            {formatBRL(analytics?.pendingRevenue ?? 0)}
          </p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Reembolsos</p>
          <p className="font-heading text-2xl sm:text-3xl font-normal text-foreground tabular-nums">
            {formatBRL(analytics?.refundedAmount ?? 0)}
          </p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Ocupação média</p>
          <p className="font-heading text-2xl sm:text-3xl font-normal text-foreground tabular-nums">
            {(analytics?.averageOccupancyRate ?? 0).toFixed(1)}%
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {analytics?.upcomingOpenSlots ?? 0} horário(s) abertos · ★ {avgRating}
          </p>
        </div>
      </section>

      {totalReservations > 0 && (
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="font-heading text-xl font-normal">
              Reservas por status ({totalReservations})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5">
            <div
              className="flex h-3 w-full overflow-hidden rounded-full bg-muted"
              role="img"
              aria-label="Distribuição de reservas por status"
            >
              {STATUS_META.map(({ status, barClass }) => {
                const count = reservations.filter((r) => r.status === status).length;
                if (count === 0) return null;
                const pct = (count / totalReservations) * 100;
                return (
                  <div
                    key={status}
                    style={{ width: `${pct}%` }}
                    className={barClass}
                    title={`${status}: ${count}`}
                  />
                );
              })}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs tabular-nums">
              {STATUS_META.map(({ status, label, barClass }) => {
                const count = reservations.filter((r) => r.status === status).length;
                return (
                  <div key={status} className="flex items-center gap-2">
                    <span className={cn('size-2.5 rounded-full shrink-0', barClass)} />
                    <span className="text-muted-foreground">{label}:</span>
                    <span className="font-semibold text-foreground">{count}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Attractions Grid ─────────────────────────────────── */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-heading text-2xl font-normal text-foreground">Meus passeios</h2>
          <span className="text-sm text-muted-foreground tabular-nums">
            {totalAttractions} cadastrado(s)
          </span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }, (_, i) => (
              <AttractionCardSkeleton key={i} />
            ))}
          </div>
        ) : attractions.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-6 py-16 text-center space-y-3">
            <p className="text-base font-medium text-foreground">
              Nenhum passeio cadastrado ainda.
            </p>
            <div>
              <Link
                to="/guide/map"
                className={cn(buttonVariants({ variant: 'outline', size: 'default' }), 'h-10 px-4')}
              >
                Cadastrar primeiro passeio no mapa
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {attractions.map((a) => (
              <div key={a.id} className="flex flex-col gap-2">
                <AttractionCard attraction={a} />
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to={`/guide/attractions/${a.id}/slots`}
                    className={cn(buttonVariants({ size: 'sm', variant: 'outline' }), 'h-9 bg-card')}
                  >
                    Horários
                  </Link>
                  <Link
                    to={`/guide/attractions/${a.id}/participants`}
                    className={cn(buttonVariants({ size: 'sm', variant: 'outline' }), 'h-9 bg-card')}
                  >
                    Participantes
                  </Link>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-9 bg-card"
                    onClick={() => setEditing(a)}
                  >
                    Editar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    className="h-9"
                    aria-label={`Excluir ${a.title}`}
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(a.id)}
                  >
                    Excluir
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Edit Modal ───────────────────────────────────────── */}
      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl font-normal">Editar passeio</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={handleSubmit((vals) => updateMutation.mutate(vals))}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="edit-title">Título</Label>
              <Input
                id="edit-title"
                className="h-10 bg-background"
                aria-invalid={Boolean(errors.title)}
                {...register('title')}
              />
              {errors.title && (
                <p className="text-xs text-destructive">{errors.title.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-description">Descrição</Label>
              <Textarea
                id="edit-description"
                rows={3}
                className="bg-background"
                aria-invalid={Boolean(errors.description)}
                {...register('description')}
              />
              {errors.description && (
                <p className="text-xs text-destructive">{errors.description.message}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-price">Preço (R$)</Label>
                <Input
                  id="edit-price"
                  type="number"
                  step="0.01"
                  min={0}
                  className="h-10 bg-background"
                  aria-invalid={Boolean(errors.price)}
                  {...register('price', { valueAsNumber: true })}
                />
                {errors.price && (
                  <p className="text-xs text-destructive">{errors.price.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-spots">Vagas por dia</Label>
                <Input
                  id="edit-spots"
                  type="number"
                  min={0}
                  className="h-10 bg-background"
                  aria-invalid={Boolean(errors.availableSpots)}
                  {...register('availableSpots', { valueAsNumber: true })}
                />
                {errors.availableSpots && (
                  <p className="text-xs text-destructive">{errors.availableSpots.message}</p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-lat">Latitude</Label>
                <Input
                  id="edit-lat"
                  type="number"
                  step="any"
                  className="h-10 bg-background font-mono text-xs"
                  aria-invalid={Boolean(errors.latitude)}
                  {...register('latitude', { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-lng">Longitude</Label>
                <Input
                  id="edit-lng"
                  type="number"
                  step="any"
                  className="h-10 bg-background font-mono text-xs"
                  aria-invalid={Boolean(errors.longitude)}
                  {...register('longitude', { valueAsNumber: true })}
                />
              </div>
            </div>
            <Button
              type="submit"
              className="h-11 w-full"
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? 'Salvando…' : 'Salvar alterações'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
