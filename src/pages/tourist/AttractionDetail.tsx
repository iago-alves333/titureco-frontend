import { useState } from 'react';
import type { FormEvent, ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Calendar, CreditCard, Minus, Plus, Star, Users } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/services/api';
import type {
  AttractionResponse,
  AttractionSlotResponse,
  PaymentResponse,
  ReviewResponse,
  ReservationResponse,
  SpringPage,
  ReservationRequest,
} from '@/types/api';
import { useAuth } from '@/contexts/AuthContext';
import { Button, buttonVariants } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { TILE_ATTRIBUTION, TILE_URL } from '@/lib/leaflet';
import {
  cn,
  createIdempotencyKey,
  formatBRL,
  formatPlural,
  getAttractionImage,
  getErrorMessage,
} from '@/lib/utils';
import { usePageTitle } from '@/lib/hooks';

export default function AttractionDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);

  const { data: attraction, isLoading } = useQuery({
    queryKey: ['attraction', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<AttractionResponse>(`/api/v1/attractions/${id}`);
      return data;
    },
  });

  const { data: slots = [], isLoading: slotsLoading } = useQuery({
    queryKey: ['slots', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<AttractionSlotResponse[]>(`/api/v1/attractions/${id}/slots`);
      return (data ?? []).filter((s) => s.status === 'OPEN');
    },
  });

  usePageTitle(attraction?.title ?? 'Detalhes do passeio');

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', 'attraction', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<SpringPage<ReviewResponse>>(
        `/api/v1/reviews/attraction/${id}`,
        { params: { size: 50 } },
      );
      return data.content ?? [];
    },
  });

  // Fetch tourist's reservations to check if they completed a visit to this attraction
  const { data: myReservations = [] } = useQuery({
    queryKey: ['reservations', 'mine', user?.id],
    enabled: user?.role === 'TOURIST',
    queryFn: async () => {
      const { data } = await api.get<SpringPage<ReservationResponse>>('/api/v1/reservations', {
        params: { size: 100 },
      });
      return data.content ?? [];
    },
  });

  const myReview = user ? reviews.find((r) => r.touristId === user.id) : undefined;
  const hasCompletedReservation = myReservations.some(
    (r) => r.attractionId === id && r.status === 'COMPLETED',
  );
  const selectedSlot = slots.find((s) => s.id === selectedSlotId) ?? null;

  const reserveMutation = useMutation({
    mutationFn: async () => {
      if (!id || !selectedSlot) return null;
      const body: ReservationRequest = {
        attractionId: id,
        slotId: selectedSlot.id,
        quantity,
      };

      const { data: reservation } = await api.post<ReservationResponse>(
        '/api/v1/reservations',
        body,
        { headers: { 'Idempotency-Key': createIdempotencyKey() } },
      );

      if (reservation.status === 'PENDING_PAYMENT') {
        const { data: payment } = await api.post<PaymentResponse>(
          `/api/v1/reservations/${reservation.id}/checkout`,
          {},
          { headers: { 'Idempotency-Key': createIdempotencyKey() } },
        );
        return { reservation, payment };
      }
      return { reservation, payment: null };
    },
    onSuccess: (result) => {
      if (!result) return;
      queryClient.invalidateQueries({ queryKey: ['reservations', 'mine', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['slots', id] });
      queryClient.invalidateQueries({ queryKey: ['attraction', id] });

      if (result.payment?.checkoutUrl) {
        const url = result.payment.checkoutUrl;
        toast.success('Vagas reservadas por 15 minutos. Redirecionando para pagamento…');
        if (url.startsWith(window.location.origin)) {
          navigate(url.slice(window.location.origin.length));
        } else if (url.startsWith('/')) {
          navigate(url);
        } else {
          window.location.assign(url);
        }
        return;
      }

      toast.success(
        result.reservation.status === 'CONFIRMED'
          ? 'Reserva confirmada!'
          : 'Reserva criada.',
      );
      setSelectedSlotId('');
      setQuantity(1);
      navigate('/reservations');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível concluir a reserva. Verifique a disponibilidade e tente novamente.'));
    },
  });

  const saveReviewMutation = useMutation({
    mutationFn: async () => {
      if (!id) return;
      const payload = { attractionId: id, rating, comment: comment.trim() || undefined };
      if (editingReviewId) {
        await api.put(`/api/v1/reviews/${editingReviewId}`, payload);
      } else {
        await api.post('/api/v1/reviews', payload);
      }
    },
    onSuccess: () => {
      toast.success(editingReviewId ? 'Avaliação atualizada.' : 'Avaliação publicada.');
      setEditingReviewId(null);
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['reviews', 'attraction', id] });
      queryClient.invalidateQueries({ queryKey: ['attraction', id] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível salvar a avaliação.'));
    },
  });

  const deleteReviewMutation = useMutation({
    mutationFn: async (reviewId: string) => {
      await api.delete(`/api/v1/reviews/${reviewId}`);
    },
    onSuccess: () => {
      toast.success('Avaliação excluída.');
      setEditingReviewId(null);
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['reviews', 'attraction', id] });
      queryClient.invalidateQueries({ queryKey: ['attraction', id] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível excluir a avaliação.'));
    },
  });

  function handleReserve(e: FormEvent) {
    e.preventDefault();
    if (!selectedSlot) {
      toast.error('Selecione um horário disponível.');
      return;
    }
    reserveMutation.mutate();
  }

  function handleReview(e: FormEvent) {
    e.preventDefault();
    saveReviewMutation.mutate();
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6 animate-pulse">
        <div className="h-5 w-36 rounded bg-muted" />
        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-[16/10] rounded-xl bg-muted" />
            <div className="h-8 w-2/3 rounded bg-muted" />
            <div className="h-20 rounded bg-muted" />
          </div>
          <div className="lg:col-span-5">
            <div className="h-72 rounded-xl bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (!attraction) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center space-y-4">
        <h1 className="font-heading text-2xl font-normal text-foreground">
          Passeio não encontrado
        </h1>
        <p className="text-sm text-muted-foreground">
          O passeio informado não existe ou foi removido pelo guia.
        </p>
        <Link to="/" className={cn(buttonVariants({ variant: 'outline' }), 'h-10 px-4')}>
          Voltar para passeios
        </Link>
      </div>
    );
  }

  const a = attraction;
  const imageUrl = getAttractionImage(a.id, 1200, 800);
  const avgRating = Number(a.ratingAverage || 0).toFixed(1);
  const reviewCount = a.reviewCount || 0;
  const spots = a.availableSpots || 0;
  const canManageSlots = user?.role === 'ADMIN' || (user?.role === 'GUIDE' && user.id === a.guideId);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-16 space-y-10">
      <Link
        to="/"
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'default' }),
          '-ml-2 h-10 px-2.5 text-muted-foreground hover:text-foreground',
        )}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Voltar para passeios
      </Link>

      {/* ── Main 12-Col Editorial Split ──────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="overflow-hidden rounded-xl border border-border bg-muted aspect-[16/10]">
            <img
              src={imageUrl}
              alt={a.title}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span>Guia: <strong className="font-medium text-foreground">{a.guideName}</strong></span>
              <span
                className="inline-flex items-center gap-1 tabular-nums"
                aria-label={`Nota média ${avgRating} de 5 em ${formatPlural(reviewCount, 'avaliação', 'avaliações')}`}
              >
                <Star className="size-4 fill-amber-500 text-amber-500" aria-hidden="true" />
                <strong className="font-medium text-foreground">{avgRating}</strong>
                <span>({formatPlural(reviewCount, 'avaliação', 'avaliações')})</span>
              </span>
            </div>

            <h1 className="font-heading text-3xl sm:text-4xl font-normal leading-tight tracking-tight text-foreground">
              {a.title}
            </h1>

            <p className="text-base leading-relaxed text-muted-foreground">
              {a.description || 'Sem descrição cadastrada pelo guia.'}
            </p>
          </div>

          <div className="space-y-2.5">
            <h2 className="font-heading text-xl font-normal text-foreground">
              Localização no mapa
            </h2>
            <div className="h-56 sm:h-64 rounded-xl overflow-hidden border border-border">
              <MapContainer
                center={[a.latitude, a.longitude]}
                zoom={14}
                className="h-full w-full"
                zoomControl={false}
                dragging={false}
                scrollWheelZoom={false}
              >
                <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} />
                <Marker position={[a.latitude, a.longitude]} />
              </MapContainer>
            </div>
          </div>
        </div>

        {/* ── Sticky Booking Panel ───────────────────────────── */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6 space-y-5 shadow-sm">
            <div className="flex items-baseline justify-between gap-4 border-b border-border/80 pb-4">
              <div>
                <p className="text-xs text-muted-foreground">Preço por pessoa</p>
                <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                  {formatBRL(a.price)}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground tabular-nums">
                <Users className="size-3.5" aria-hidden="true" />
                {slots.length > 0
                  ? formatPlural(slots.length, 'horário aberto', 'horários abertos')
                  : formatPlural(spots, 'vaga/dia', 'vagas/dia')}
              </span>
            </div>

            {user?.role === 'TOURIST' && (
              <form onSubmit={handleReserve} className="space-y-4">
                <h2 className="font-heading text-xl font-normal text-foreground">
                  Reservar passeio
                </h2>

                {slotsLoading ? (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-16 rounded-lg bg-muted" />
                    <div className="h-16 rounded-lg bg-muted" />
                  </div>
                ) : slots.length > 0 ? (
                  <>
                    <div className="space-y-2">
                      <Label>Escolha um horário</Label>
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {slots.map((slot) => {
                          const remainingSpots =
                            slot.remainingSpots ?? Math.max(0, slot.capacity - slot.bookedSpots);
                          const soldOut = remainingSpots <= 0;
                          const isSelected = selectedSlotId === slot.id;
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              disabled={soldOut}
                              onClick={() => {
                                setSelectedSlotId(slot.id);
                                setQuantity((q) =>
                                  Math.min(Number.isFinite(q) ? q : 1, Math.max(1, remainingSpots)),
                                );
                              }}
                              className={cn(
                                'w-full rounded-lg border px-3.5 py-2.5 text-left transition-colors flex items-center justify-between gap-2',
                                soldOut
                                  ? 'border-border/60 bg-muted/50 text-muted-foreground cursor-not-allowed opacity-60'
                                  : isSelected
                                    ? 'border-primary bg-primary/5 ring-2 ring-primary/20 cursor-pointer'
                                    : 'border-border bg-background hover:border-primary/50 cursor-pointer',
                              )}
                            >
                              <div className="space-y-0.5">
                                <p className="text-sm font-medium text-foreground tabular-nums">
                                  {new Date(slot.startAt).toLocaleString('pt-BR', {
                                    dateStyle: 'short',
                                    timeStyle: 'short',
                                  })}
                                  {' – '}
                                  {new Date(slot.endAt).toLocaleTimeString('pt-BR', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </p>
                                <p className="text-xs text-muted-foreground tabular-nums">
                                  {soldOut
                                    ? 'Esgotado'
                                    : formatPlural(remainingSpots, 'vaga disponível', 'vagas disponíveis')}
                                </p>
                              </div>
                              <span className="text-sm font-semibold text-foreground tabular-nums">
                                {Number(slot.effectivePrice) === 0
                                  ? 'Gratuito'
                                  : formatBRL(slot.effectivePrice)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {selectedSlot && (() => {
                      const selectedRemaining =
                        selectedSlot.remainingSpots ??
                        Math.max(0, selectedSlot.capacity - selectedSlot.bookedSpots);
                      const maxQty = Math.max(1, Math.min(selectedRemaining, 20));
                      return (
                      <div className="space-y-3 rounded-lg border border-border bg-background p-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <Label htmlFor="slot-qty" className="text-sm">
                            Quantidade de vagas
                          </Label>
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="size-9"
                              aria-label="Diminuir quantidade de vagas"
                              disabled={quantity <= 1}
                              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                            >
                              <Minus className="size-4" aria-hidden="true" />
                            </Button>
                            <span
                              id="slot-qty"
                              aria-live="polite"
                              className="w-10 text-center text-sm font-semibold tabular-nums text-foreground"
                            >
                              {quantity}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="size-9"
                              aria-label="Aumentar quantidade de vagas"
                              disabled={quantity >= maxQty}
                              onClick={() => setQuantity((q) => Math.min(q + 1, maxQty))}
                            >
                              <Plus className="size-4" aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-baseline justify-between border-t border-border/70 pt-2.5 text-sm">
                          <span className="text-muted-foreground">Subtotal</span>
                          <span className="text-base font-semibold text-foreground tabular-nums">
                            {Number(selectedSlot.effectivePrice) * quantity === 0
                              ? 'Gratuito'
                              : formatBRL(Number(selectedSlot.effectivePrice) * quantity)}
                          </span>
                        </div>
                      </div>
                      );
                    })()}

                    <Button
                      type="submit"
                      className="h-11 w-full gap-2"
                      disabled={!selectedSlot || reserveMutation.isPending}
                    >
                      {selectedSlot && Number(selectedSlot.effectivePrice) > 0 ? (
                        <CreditCard className="size-4" aria-hidden="true" />
                      ) : (
                        <Calendar className="size-4" aria-hidden="true" />
                      )}
                      {reserveMutation.isPending
                        ? 'Processando…'
                        : selectedSlot && Number(selectedSlot.effectivePrice) > 0
                          ? 'Reservar e ir para pagamento'
                          : 'Confirmar reserva'}
                    </Button>
                    {selectedSlot && Number(selectedSlot.effectivePrice) > 0 && (
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Suas vagas ficam reservadas por 15 minutos para conclusão do pagamento. Cancelamentos com 24h de antecedência têm reembolso automático.
                      </p>
                    )}
                  </>
                ) : (
                  <div className="rounded-lg border border-border bg-background p-4 space-y-3">
                    <p className="text-sm font-medium text-foreground">
                      Sem horários disponíveis no momento
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      O guia ainda não abriu novas turmas futuras para este passeio.
                    </p>
                    <Link
                      to="/"
                      className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-9 w-full')}
                    >
                      Explorar outros passeios
                    </Link>
                  </div>
                )}
              </form>
            )}

            {!user && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Entre com uma conta de turista para escolher um horário, reservar vagas e pagar com segurança.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Link
                    to="/login"
                    className={cn(buttonVariants({ size: 'default' }), 'h-11 flex-1')}
                  >
                    Entrar para reservar
                  </Link>
                  <Link
                    to="/register"
                    className={cn(buttonVariants({ variant: 'outline', size: 'default' }), 'h-11 flex-1')}
                  >
                    Criar conta
                  </Link>
                </div>
              </div>
            )}

            {user && user.role !== 'TOURIST' && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Agendamentos de passeio estão disponíveis para contas de turista.
                </p>
                {canManageSlots && (
                  <Link
                    to={`/guide/attractions/${a.id}/slots`}
                    className={cn(buttonVariants({ variant: 'outline', size: 'default' }), 'h-10 w-full')}
                  >
                    {slots.length === 0 ? 'Cadastrar horários' : 'Gerenciar horários'}
                  </Link>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      <Separator />

      {/* ── Reviews ────────────────────────────────────────── */}
      <section className="max-w-3xl space-y-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-heading text-2xl font-normal text-foreground">
            Avaliações
          </h2>
          <span className="text-sm text-muted-foreground tabular-nums">
            {formatPlural(reviews.length, 'avaliação', 'avaliações')}
          </span>
        </div>

        {user?.role === 'TOURIST' && !hasCompletedReservation && !myReview && (
          <p className="text-sm text-muted-foreground rounded-xl border border-border bg-card px-4 py-3">
            A avaliação é liberada após a conclusão de uma reserva neste passeio.
          </p>
        )}

        {user?.role === 'TOURIST' && (hasCompletedReservation || editingReviewId) && (!myReview || editingReviewId) && (
          <form
            onSubmit={handleReview}
            className="space-y-4 p-5 rounded-xl border border-border bg-card"
          >
            <div className="flex flex-wrap items-center gap-3">
              <Label>Nota</Label>
              <div className="flex gap-1" role="radiogroup" aria-label="Nota de 1 a 5 estrelas">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${n} de 5 estrelas`}
                    aria-pressed={n === rating}
                    onClick={() => setRating(n)}
                    className={cn(
                      'inline-flex size-11 items-center justify-center rounded-lg text-2xl transition-colors cursor-pointer hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      n <= rating ? 'text-amber-500' : 'text-muted-foreground/30',
                    )}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
            <Textarea
              aria-label="Comentário da avaliação"
              placeholder="Escreva como foi o passeio (opcional, máx. 500 caracteres)"
              value={comment}
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setComment(e.target.value)}
              maxLength={500}
              rows={3}
              className="bg-background"
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" className="h-10 px-4" disabled={saveReviewMutation.isPending}>
                {saveReviewMutation.isPending
                  ? 'Salvando…'
                  : editingReviewId
                    ? 'Salvar alterações'
                    : 'Publicar avaliação'}
              </Button>
              {editingReviewId && (
                <Button
                  type="button"
                  variant="ghost"
                  className="h-10 px-4"
                  onClick={() => setEditingReviewId(null)}
                >
                  Cancelar
                </Button>
              )}
            </div>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ainda não há avaliações para este passeio.</p>
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => {
              const isMine = user?.id === r.touristId;
              return (
                <article
                  key={r.id}
                  className="p-4 rounded-xl border border-border bg-card space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-foreground">{r.touristName}</span>
                    <span
                      className="text-amber-500 text-sm tracking-tight"
                      aria-label={`${r.rating} de 5 estrelas`}
                    >
                      {'★'.repeat(r.rating)}
                      {'☆'.repeat(5 - r.rating)}
                    </span>
                  </div>
                  {r.comment && (
                    <p className="text-sm leading-relaxed text-muted-foreground">{r.comment}</p>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <time className="text-xs text-muted-foreground/80 tabular-nums">
                      {new Date(r.createdAt).toLocaleDateString('pt-BR')}
                    </time>
                    {isMine && (
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingReviewId(r.id);
                            setRating(r.rating);
                            setComment(r.comment ?? '');
                          }}
                        >
                          Editar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={deleteReviewMutation.isPending}
                          onClick={() => deleteReviewMutation.mutate(r.id)}
                        >
                          Excluir
                        </Button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
