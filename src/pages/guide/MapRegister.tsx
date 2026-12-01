import { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/services/api';
import type { AttractionResponse } from '@/types/api';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DEFAULT_CENTER,
  MarkerClusterGroup,
  TILE_ATTRIBUTION,
  TILE_URL,
} from '@/lib/leaflet';
import { attractionSchema, formatBRL, formatPlural, getErrorMessage, type AttractionFormValues } from '@/lib/utils';
import { useMyAttractions, usePageTitle } from '@/lib/hooks';

const INITIAL_VALUES: AttractionFormValues = {
  title: '',
  description: '',
  price: 0,
  availableSpots: 10,
  latitude: DEFAULT_CENTER[0],
  longitude: DEFAULT_CENTER[1],
};

function LocationPicker({
  position,
  onChange,
}: {
  position: [number, number];
  onChange: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onChange(e.latlng.lat, e.latlng.lng);
    },
  });
  return <Marker position={position} />;
}

export default function MapRegister() {
  usePageTitle('Mapa do Guia');
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const { data: attractions = [] } = useMyAttractions(
    user?.id,
    user?.role === 'ADMIN',
  );

  const [coords, setCoords] = useState<[number, number]>(DEFAULT_CENTER);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<AttractionFormValues>({
    resolver: zodResolver(attractionSchema),
    defaultValues: INITIAL_VALUES,
  });

  function openNewDialog() {
    setEditingId(null);
    setCoords(DEFAULT_CENTER);
    reset(INITIAL_VALUES);
    setDialogOpen(true);
  }

  function openEditDialog(a: AttractionResponse) {
    setEditingId(a.id);
    setCoords([a.latitude, a.longitude]);
    reset({
      title: a.title,
      description: a.description ?? '',
      price: Number(a.price ?? 0),
      availableSpots: Number(a.availableSpots ?? 0),
      latitude: a.latitude,
      longitude: a.longitude,
    });
    setDialogOpen(true);
  }

  const saveMutation = useMutation({
    mutationFn: async (values: AttractionFormValues) => {
      if (editingId) {
        await api.put<AttractionResponse>(`/api/v1/attractions/${editingId}`, values);
      } else {
        await api.post<AttractionResponse>('/api/v1/attractions', values);
      }
    },
    onSuccess: () => {
      toast.success(editingId ? 'Passeio atualizado.' : 'Passeio cadastrado.');
      setDialogOpen(false);
      setEditingId(null);
      reset(INITIAL_VALUES);
      queryClient.invalidateQueries({ queryKey: ['attractions'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível salvar o passeio. Verifique os campos.'));
    },
  });

  return (
    <div className="flex flex-col" style={{ height: 'calc(100dvh - 4rem)' }}>
      {/* ── Controls ─────────────────────────────────────────── */}
      <div className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3">
          <div className="flex items-baseline gap-3">
            <h1 className="font-heading text-xl font-normal tracking-tight text-foreground">
              Mapa do guia
            </h1>
            <span className="text-xs sm:text-sm text-muted-foreground tabular-nums">
              {formatPlural(attractions.length, 'passeio no mapa', 'passeios no mapa')}
            </span>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger
              render={
                <Button size="default" className="h-10 px-4" onClick={openNewDialog}>
                  + Novo passeio
                </Button>
              }
            />
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-heading text-2xl font-normal">
                  {editingId ? 'Editar passeio' : 'Cadastrar passeio'}
                </DialogTitle>
              </DialogHeader>
              <form
                onSubmit={handleSubmit((vals) => saveMutation.mutate(vals))}
                className="space-y-4"
                noValidate
              >
                <div className="space-y-1.5">
                  <Label htmlFor="title">Título</Label>
                  <Input
                    id="title"
                    maxLength={150}
                    className="h-10 bg-background"
                    aria-invalid={Boolean(errors.title)}
                    {...register('title')}
                  />
                  {errors.title && (
                    <p className="text-xs text-destructive">{errors.title.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="description">Descrição</Label>
                  <Textarea
                    id="description"
                    maxLength={2000}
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
                    <Label htmlFor="price">Preço (R$)</Label>
                    <Input
                      id="price"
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
                    <Label htmlFor="spots">Vagas por dia</Label>
                    <Input
                      id="spots"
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

                <div className="space-y-2">
                  <Label>Localização (clique no mapa para marcar o ponto)</Label>
                  <p className="text-xs text-muted-foreground font-mono tabular-nums">
                    Lat: {coords[0].toFixed(5)} · Lng: {coords[1].toFixed(5)}
                  </p>
                  <div className="h-52 w-full rounded-lg overflow-hidden border border-border">
                    <MapContainer
                      center={coords}
                      zoom={13}
                      className="h-full w-full"
                      zoomControl={false}
                    >
                      <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} />
                      <LocationPicker
                        position={coords}
                        onChange={(newLat, newLng) => {
                          setCoords([newLat, newLng]);
                          setValue('latitude', newLat, { shouldValidate: true });
                          setValue('longitude', newLng, { shouldValidate: true });
                        }}
                      />
                    </MapContainer>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="h-11 w-full"
                  disabled={saveMutation.isPending}
                >
                  {saveMutation.isPending ? 'Salvando…' : 'Salvar passeio'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* ── Fullscreen Map ───────────────────────────────────── */}
      <div className="flex-1 min-h-0">
        <MapContainer
          center={DEFAULT_CENTER}
          zoom={13}
          className="h-full w-full"
          zoomControl={false}
        >
          <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} />
          <MarkerClusterGroup>
            {attractions
              .filter((a) => a.latitude != null && a.longitude != null)
              .map((a) => (
                <Marker key={a.id} position={[a.latitude, a.longitude]}>
                  <Popup>
                    <div className="space-y-1.5 min-w-[180px]">
                      <p className="font-heading text-base font-normal leading-snug text-card-foreground">
                        {a.title}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {formatBRL(a.price)} · {formatPlural(a.availableSpots || 0, 'vaga/dia', 'vagas/dia')}
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="w-full mt-1"
                        onClick={() => openEditDialog(a)}
                      >
                        Editar
                      </Button>
                    </div>
                  </Popup>
                </Marker>
              ))}
          </MarkerClusterGroup>
        </MapContainer>
      </div>
    </div>
  );
}
