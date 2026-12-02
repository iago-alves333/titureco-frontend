import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CalendarPlus, Layers } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/services/api';
import type {
  AttractionResponse,
  AttractionSlotRequest,
  AttractionSlotResponse,
  BatchSlotRequest,
} from '@/types/api';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn, formatBRL, getErrorMessage, toLocalDateISO } from '@/lib/utils';
import { usePageTitle } from '@/lib/hooks';

const WEEKDAYS = [
  { key: 'MONDAY', label: 'Seg' },
  { key: 'TUESDAY', label: 'Ter' },
  { key: 'WEDNESDAY', label: 'Qua' },
  { key: 'THURSDAY', label: 'Qui' },
  { key: 'FRIDAY', label: 'Sex' },
  { key: 'SATURDAY', label: 'Sáb' },
  { key: 'SUNDAY', label: 'Dom' },
] as const;

export default function GuideSlots() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [mode, setMode] = useState<'single' | 'batch'>('single');

  const tomorrow = toLocalDateISO(new Date(Date.now() + 86_400_000));
  const nextWeek = toLocalDateISO(new Date(Date.now() + 7 * 86_400_000));

  // Single slot form
  const [singleDate, setSingleDate] = useState(tomorrow);
  const [singleStart, setSingleStart] = useState('09:00');
  const [singleEnd, setSingleEnd] = useState('11:00');
  const [singleCapacity, setSingleCapacity] = useState(10);
  const [singlePriceOverride, setSinglePriceOverride] = useState('');

  // Batch slot form
  const [startDate, setStartDate] = useState(tomorrow);
  const [endDate, setEndDate] = useState(nextWeek);
  const [daysOfWeek, setDaysOfWeek] = useState<string[]>(['SATURDAY', 'SUNDAY']);
  const [batchStartTime, setBatchStartTime] = useState('09:00');
  const [durationMinutes, setDurationMinutes] = useState(120);
  const [batchCapacity, setBatchCapacity] = useState(10);
  const [batchPriceOverride, setBatchPriceOverride] = useState('');

  const { data: attraction } = useQuery({
    queryKey: ['attraction', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<AttractionResponse>(`/api/v1/attractions/${id}`);
      return data;
    },
  });

  usePageTitle(attraction ? `Horários · ${attraction.title}` : 'Horários do passeio');

  const { data: slots = [], isLoading } = useQuery({
    queryKey: ['slots', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<AttractionSlotResponse[]>(`/api/v1/attractions/${id}/slots`);
      return data ?? [];
    },
  });

  const createSingleMutation = useMutation({
    mutationFn: async () => {
      if (!id) return;
      const body: AttractionSlotRequest = {
        startAt: `${singleDate}T${singleStart}:00`,
        endAt: `${singleDate}T${singleEnd}:00`,
        capacity: Number(singleCapacity),
        priceOverride: singlePriceOverride.trim() !== '' ? Number(singlePriceOverride) : null,
      };
      await api.post(`/api/v1/attractions/${id}/slots`, body);
    },
    onSuccess: () => {
      toast.success('Horário criado com sucesso.');
      setSinglePriceOverride('');
      queryClient.invalidateQueries({ queryKey: ['slots', id] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível criar o horário.'));
    },
  });

  const createBatchMutation = useMutation({
    mutationFn: async () => {
      if (!id) return;
      const body: BatchSlotRequest = {
        startDate,
        endDate,
        daysOfWeek,
        startTime: batchStartTime,
        durationMinutes: Number(durationMinutes),
        capacity: Number(batchCapacity),
        priceOverride: batchPriceOverride.trim() !== '' ? Number(batchPriceOverride) : null,
      };
      const { data } = await api.post<AttractionSlotResponse[]>(
        `/api/v1/attractions/${id}/slots/batch`,
        body,
      );
      return data?.length ?? 0;
    },
    onSuccess: (count) => {
      toast.success(`${count} horário(s) criado(s) em lote.`);
      setBatchPriceOverride('');
      queryClient.invalidateQueries({ queryKey: ['slots', id] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível criar os horários em lote.'));
    },
  });

  const cancelSlotMutation = useMutation({
    mutationFn: async (slotId: string) => {
      await api.patch(`/api/v1/attractions/${id}/slots/${slotId}/cancel`);
    },
    onSuccess: () => {
      toast.success('Horário cancelado. Reservas confirmadas foram reembolsadas automaticamente.');
      queryClient.invalidateQueries({ queryKey: ['slots', id] });
      queryClient.invalidateQueries({ queryKey: ['guide', 'analytics'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível cancelar o horário.'));
    },
  });

  function toggleWeekday(day: string) {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  }

  function handleSingleSubmit(e: FormEvent) {
    e.preventDefault();
    createSingleMutation.mutate();
  }

  function handleBatchSubmit(e: FormEvent) {
    e.preventDefault();
    if (daysOfWeek.length === 0) {
      toast.error('Selecione ao menos um dia da semana.');
      return;
    }
    createBatchMutation.mutate();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-16 space-y-8">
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
            to={`/guide/attractions/${id}/participants`}
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-9')}
          >
            Ver participantes
          </Link>
        )}
      </div>

      <div className="border-b border-border/80 pb-6 space-y-1.5">
        <h1 className="font-heading text-3xl sm:text-4xl font-normal tracking-tight text-foreground">
          Horários · {attraction?.title || 'Passeio'}
        </h1>
        <p className="text-sm text-muted-foreground">
          Defina turmas avulsas ou recorrentes com controle de capacidade. Preço padrão do passeio:{' '}
          <strong className="font-medium text-foreground">
            {formatBRL(attraction?.price)}
          </strong>
          .
        </p>
      </div>

      {/* Formulário de criação */}
      <section className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Modo de criação">
          <Button
            type="button"
            size="sm"
            variant={mode === 'single' ? 'default' : 'outline'}
            className="gap-1.5"
            onClick={() => setMode('single')}
          >
            <CalendarPlus className="size-4" aria-hidden="true" />
            Horário avulso
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === 'batch' ? 'default' : 'outline'}
            className="gap-1.5"
            onClick={() => setMode('batch')}
          >
            <Layers className="size-4" aria-hidden="true" />
            Criar em lote
          </Button>
        </div>

        {mode === 'single' ? (
          <form onSubmit={handleSingleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div className="space-y-1.5">
              <Label htmlFor="slot-date">Data</Label>
              <Input
                id="slot-date"
                type="date"
                min={tomorrow}
                value={singleDate}
                onChange={(e) => setSingleDate(e.target.value)}
                className="h-10 bg-background"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="slot-start">Início</Label>
              <Input
                id="slot-start"
                type="time"
                value={singleStart}
                onChange={(e) => setSingleStart(e.target.value)}
                className="h-10 bg-background"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="slot-end">Término</Label>
              <Input
                id="slot-end"
                type="time"
                value={singleEnd}
                onChange={(e) => setSingleEnd(e.target.value)}
                className="h-10 bg-background"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="slot-cap">Vagas</Label>
              <Input
                id="slot-cap"
                type="number"
                min={1}
                max={500}
                value={singleCapacity}
                onChange={(e) => setSingleCapacity(Number(e.target.value))}
                className="h-10 bg-background"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="slot-price">Preço opcional (R$)</Label>
              <Input
                id="slot-price"
                type="number"
                step="0.01"
                min={0}
                placeholder="Padrão"
                value={singlePriceOverride}
                onChange={(e) => setSinglePriceOverride(e.target.value)}
                className="h-10 bg-background"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-5">
              <Button type="submit" className="h-10 px-5" disabled={createSingleMutation.isPending}>
                {createSingleMutation.isPending ? 'Criando…' : 'Adicionar horário'}
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleBatchSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="batch-start-date">De</Label>
                <Input
                  id="batch-start-date"
                  type="date"
                  min={tomorrow}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-10 bg-background"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="batch-end-date">Até</Label>
                <Input
                  id="batch-end-date"
                  type="date"
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-10 bg-background"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="batch-time">Início</Label>
                <Input
                  id="batch-time"
                  type="time"
                  value={batchStartTime}
                  onChange={(e) => setBatchStartTime(e.target.value)}
                  className="h-10 bg-background"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="batch-duration">Duração (min)</Label>
                <Input
                  id="batch-duration"
                  type="number"
                  min={15}
                  max={1440}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="h-10 bg-background"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="batch-cap">Vagas / Preço (R$)</Label>
                <div className="flex gap-2">
                  <Input
                    id="batch-cap"
                    type="number"
                    min={1}
                    max={500}
                    aria-label="Capacidade do lote"
                    value={batchCapacity}
                    onChange={(e) => setBatchCapacity(Number(e.target.value))}
                    className="h-10 bg-background"
                    required
                  />
                  <Input
                    type="number"
                    step="0.01"
                    min={0}
                    aria-label="Preço opcional do lote"
                    placeholder="R$"
                    value={batchPriceOverride}
                    onChange={(e) => setBatchPriceOverride(e.target.value)}
                    className="h-10 bg-background"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Dias da semana</Label>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => {
                  const active = daysOfWeek.includes(day.key);
                  return (
                    <Button
                      key={day.key}
                      type="button"
                      size="sm"
                      variant={active ? 'default' : 'outline'}
                      onClick={() => toggleWeekday(day.key)}
                    >
                      {day.label}
                    </Button>
                  );
                })}
              </div>
            </div>

            <Button type="submit" className="h-10 px-5" disabled={createBatchMutation.isPending}>
              {createBatchMutation.isPending ? 'Gerando horários…' : 'Criar horários em lote'}
            </Button>
          </form>
        )}
      </section>

      {/* Lista de horários */}
      <section className="space-y-3">
        <h2 className="font-heading text-2xl font-normal text-foreground">
          Horários futuros ({slots.length})
        </h2>

        {isLoading ? (
          <div className="space-y-2 animate-pulse">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="h-14 rounded-xl bg-muted" />
            ))}
          </div>
        ) : slots.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-6 py-14 text-center">
            <p className="text-sm text-muted-foreground">
              Nenhum horário futuro cadastrado para este passeio ainda.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card shadow-sm overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Início</TableHead>
                  <TableHead>Término</TableHead>
                  <TableHead>Ocupação</TableHead>
                  <TableHead>Preço</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {slots.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="tabular-nums font-medium text-foreground whitespace-nowrap">
                      {new Date(s.startAt).toLocaleString('pt-BR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground whitespace-nowrap">
                      {new Date(s.endAt).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      <span className="font-medium text-foreground">{s.bookedSpots}</span>
                      <span className="text-muted-foreground"> / {s.capacity}</span>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatBRL(s.effectivePrice)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          s.status === 'OPEN'
                            ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30'
                            : 'bg-red-500/15 text-red-800 dark:text-red-300 border-red-500/30'
                        }
                      >
                        {s.status === 'OPEN' ? 'Aberto' : 'Cancelado'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {s.status === 'OPEN' && (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={cancelSlotMutation.isPending}
                          onClick={() => cancelSlotMutation.mutate(s.id)}
                          title="Cancela o horário e reembolsa reservas confirmadas automaticamente"
                        >
                          Cancelar horário
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}
