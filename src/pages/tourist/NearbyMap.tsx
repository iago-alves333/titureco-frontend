import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle, CircleMarker, useMap } from 'react-leaflet';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Star } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/services/api';
import type { AttractionResponse, SpringPage } from '@/types/api';
import { buttonVariants } from '@/components/ui/button';
import {
  DEFAULT_CENTER,
  MarkerClusterGroup,
  TILE_ATTRIBUTION,
  TILE_URL,
} from '@/lib/leaflet';
import { cn, formatBRL, formatPlural, getErrorMessage } from '@/lib/utils';
import { canStorePreferences, NEARBY_RADIUS_STORAGE_KEY } from '@/lib/consent';
import { useDebouncedValue, usePageTitle } from '@/lib/hooks';

const DEFAULT_ZOOM = 13;

function FlyTo({ position }: { position: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(position, DEFAULT_ZOOM, { duration: 1.2 });
  }, [map, position]);
  return null;
}

export default function NearbyMap() {
  usePageTitle('Mapa por raio');
  const [userPos, setUserPos] = useState<[number, number]>(DEFAULT_CENTER);
  const [focusPos, setFocusPos] = useState<[number, number]>(DEFAULT_CENTER);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [radiusKm, setRadiusKm] = useState(() => {
    if (canStorePreferences()) {
      const saved = Number(localStorage.getItem(NEARBY_RADIUS_STORAGE_KEY));
      if (Number.isFinite(saved) && saved >= 1 && saved <= 100) return saved;
    }
    return 10;
  });
  const debouncedRadiusKm = useDebouncedValue(radiusKm, 300);

  useEffect(() => {
    if (canStorePreferences()) {
      localStorage.setItem(NEARBY_RADIUS_STORAGE_KEY, String(radiusKm));
    }
  }, [radiusKm]);
  const [geoReady, setGeoReady] = useState(() => !navigator.geolocation);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserPos(coords);
        setFocusPos(coords);
        setGeoReady(true);
      },
      () => {
        setGeoReady(true);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, []);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['attractions', 'nearby', userPos[0], userPos[1], debouncedRadiusKm],
    enabled: geoReady,
    queryFn: async () => {
      const res = await api.get<SpringPage<AttractionResponse>>('/api/v1/attractions/nearby', {
        params: {
          lat: userPos[0],
          lon: userPos[1],
          radiusKm: debouncedRadiusKm,
          size: 50,
        },
      });
      return res.data.content ?? [];
    },
  });

  useEffect(() => {
    if (isError) {
      toast.error(getErrorMessage(error, 'Não foi possível buscar passeios no raio selecionado.'));
    }
  }, [isError, error]);

  const attractions = (data ?? []).filter((a) => a.latitude != null && a.longitude != null);

  return (
    <div className="flex flex-col" style={{ height: 'calc(100dvh - 4rem)' }}>
      {/* ── Controls ─────────────────────────────────────────── */}
      <div className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2.5 px-4 sm:px-6 py-3">
          <div className="flex items-baseline gap-3">
            <h1 className="font-heading text-xl font-normal tracking-tight text-foreground">
              Passeios por raio
            </h1>
            <span className="text-xs sm:text-sm text-muted-foreground tabular-nums">
              {isLoading
                ? 'Buscando…'
                : `${formatPlural(attractions.length, 'passeio', 'passeios')} em até ${debouncedRadiusKm} km`}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <label
              htmlFor="radius-slider"
              className="text-sm font-medium text-foreground whitespace-nowrap tabular-nums"
            >
              Raio: {radiusKm} km
            </label>
            <input
              id="radius-slider"
              type="range"
              min={1}
              max={100}
              value={radiusKm}
              aria-label="Raio de busca em quilômetros"
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="h-6 w-40 sm:w-48 cursor-pointer accent-primary"
            />
          </div>
        </div>
      </div>

      {/* ── Split Sidebar + Map ──────────────────────────────── */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        <aside
          aria-label="Lista de passeios no raio"
          className="w-full md:w-88 lg:w-96 border-b md:border-b-0 md:border-r border-border bg-background overflow-y-auto max-h-56 md:max-h-none p-3 sm:p-4 space-y-2.5"
        >
          {isLoading ? (
            Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
            ))
          ) : attractions.length === 0 ? (
            <div className="rounded-xl border border-border bg-card px-4 py-8 text-center space-y-1.5">
              <p className="text-sm font-medium text-foreground">
                Nenhum passeio em até {debouncedRadiusKm} km.
              </p>
              <p className="text-xs text-muted-foreground">
                Aumente o raio acima para ampliar a área de busca.
              </p>
            </div>
          ) : (
            attractions.map((a) => {
              const selected = selectedId === a.id;
              return (
                <div
                  key={a.id}
                  onClick={() => {
                    setSelectedId(a.id);
                    setFocusPos([a.latitude, a.longitude]);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(a.id);
                      setFocusPos([a.latitude, a.longitude]);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-pressed={selected}
                  className={cn(
                    'rounded-xl border p-3.5 transition-all duration-150 cursor-pointer space-y-2 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    selected
                      ? 'border-primary bg-card shadow-sm ring-1 ring-primary/25'
                      : 'border-border bg-card/70 hover:bg-card hover:border-primary/40',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-heading text-base font-normal leading-snug text-foreground line-clamp-1">
                      {a.title}
                    </p>
                    <span className="text-sm font-semibold text-foreground shrink-0 tabular-nums">
                      {formatBRL(a.price)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{a.guideName}</p>
                  <div className="flex items-center justify-between border-t border-border/60 pt-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                      <Star className="size-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
                      <span className="font-medium text-foreground">
                        {Number(a.ratingAverage || 0).toFixed(1)}
                      </span>
                      <span>·</span>
                      <span>{formatPlural(a.availableSpots || 0, 'vaga/dia', 'vagas/dia')}</span>
                    </span>
                    <Link
                      to={`/attractions/${a.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-0.5 text-xs font-medium text-primary hover:underline"
                    >
                      Ver horários
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </aside>

        <div className="flex-1 min-h-0">
          {geoReady && (
            <MapContainer
              center={userPos}
              zoom={DEFAULT_ZOOM}
              className="h-full w-full"
              zoomControl={false}
            >
              <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} />
              <FlyTo position={focusPos} />

              {/* User location & radius circle */}
              <Circle
                center={userPos}
                radius={debouncedRadiusKm * 1000}
                pathOptions={{ color: '#2c5877', fillColor: '#2c5877', fillOpacity: 0.09, weight: 1.5 }}
              />
              <CircleMarker
                center={userPos}
                radius={8}
                pathOptions={{ color: '#f3f1ec', fillColor: '#2c5877', fillOpacity: 1, weight: 2.5 }}
              >
                <Popup>Você está aqui</Popup>
              </CircleMarker>

              <MarkerClusterGroup>
                {attractions.map((a) => (
                  <Marker
                    key={a.id}
                    position={[a.latitude, a.longitude]}
                    eventHandlers={{
                      click: () => setSelectedId(a.id),
                    }}
                  >
                    <Popup>
                      <div className="space-y-1.5 min-w-[190px]">
                        <p className="font-heading text-base font-normal leading-snug text-card-foreground">
                          {a.title}
                        </p>
                        <p className="text-xs text-muted-foreground">{a.guideName}</p>
                        <div className="flex items-center justify-between text-xs pt-0.5 tabular-nums">
                          <span className="font-semibold text-card-foreground">
                            {formatBRL(a.price)}
                          </span>
                          <span className="text-muted-foreground">
                            ★ {Number(a.ratingAverage || 0).toFixed(1)}
                          </span>
                        </div>
                        <Link
                          to={`/attractions/${a.id}`}
                          className={cn(buttonVariants({ size: 'sm' }), 'w-full mt-1.5')}
                        >
                          Ver passeio
                        </Link>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MarkerClusterGroup>
            </MapContainer>
          )}
        </div>
      </div>
    </div>
  );
}
