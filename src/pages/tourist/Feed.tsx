import { useState, useEffect } from 'react';
import type { ChangeEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import { MapPin, Search } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/services/api';
import type { AttractionResponse, SpringPage } from '@/types/api';
import { Input } from '@/components/ui/input';
import { Button, buttonVariants } from '@/components/ui/button';
import AttractionCard, { AttractionCardSkeleton } from '@/components/AttractionCard';
import { cn, formatPlural, getErrorMessage } from '@/lib/utils';
import { useDebouncedValue, usePageTitle } from '@/lib/hooks';

const PAGE_SIZE = 12;

const SORT_OPTIONS = [
  { value: 'title,asc', label: 'Nome (A–Z)' },
  { value: 'price,asc', label: 'Menor preço' },
  { value: 'price,desc', label: 'Maior preço' },
  { value: 'ratingAverage,desc', label: 'Melhor avaliação' },
] as const;

export default function Feed() {
  usePageTitle('Passeios com guias locais');
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') ?? '';
  const sort = searchParams.get('sort') ?? 'title,asc';

  const [keyword, setKeyword] = useState(initialQ);
  const debouncedKeyword = useDebouncedValue(keyword.trim(), 350);

  // Sync debounced keyword to URL query params
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (debouncedKeyword) {
      next.set('q', debouncedKeyword);
    } else {
      next.delete('q');
    }
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [debouncedKeyword, searchParams, setSearchParams]);

  function handleSortChange(newSort: string) {
    const next = new URLSearchParams(searchParams);
    if (newSort && newSort !== 'title,asc') {
      next.set('sort', newSort);
    } else {
      next.delete('sort');
    }
    setSearchParams(next, { replace: true });
  }

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['attractions', 'feed', debouncedKeyword, sort],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const endpoint = debouncedKeyword ? '/api/v1/attractions/search' : '/api/v1/attractions';
      const params: Record<string, string | number> = {
        page: pageParam,
        size: PAGE_SIZE,
        sort,
      };
      if (debouncedKeyword) params.keyword = debouncedKeyword;
      const res = await api.get<SpringPage<AttractionResponse>>(endpoint, { params });
      return res.data;
    },
    getNextPageParam: (lastPage) => (lastPage.last ? undefined : lastPage.currentPage + 1),
  });

  useEffect(() => {
    if (isError) {
      toast.error(getErrorMessage(error, 'Não foi possível carregar os passeios.'));
    }
  }, [isError, error]);

  const attractions = data?.pages.flatMap((p) => p.content ?? []) ?? [];
  const totalElements = data?.pages[0]?.totalElements ?? attractions.length;
  const showFeaturedLead = !debouncedKeyword && attractions.length > 3;
  const leadAttraction = showFeaturedLead ? attractions[0] : null;
  const gridAttractions = showFeaturedLead ? attractions.slice(1) : attractions;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-8 pb-16 space-y-8">
      {/* ── Editorial Header & Search Controls ───────────────── */}
      <section className="space-y-6 border-b border-border/80 pb-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-[2.75rem] font-normal leading-[1.12] tracking-tight text-foreground">
              Passeios com guias locais
            </h1>
            <p className="text-base text-muted-foreground">
              Consulte preço por pessoa, vagas diárias e reserve por data e horário.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!isLoading && totalElements > 0 && (
              <span className="text-sm text-muted-foreground tabular-nums">
                {formatPlural(totalElements, 'passeio disponível', 'passeios disponíveis')}
              </span>
            )}
            <Link
              to="/nearby"
              className={cn(
                buttonVariants({ variant: 'default', size: 'default' }),
                'h-11 px-4 gap-2',
              )}
            >
              <MapPin className="size-4" aria-hidden="true" />
              Ver no mapa
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-8 lg:col-span-9">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Buscar passeios por nome ou descrição"
              placeholder="Buscar por passeio, praia ou ponto turístico…"
              value={keyword}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setKeyword(e.target.value)}
              className="h-11 bg-card pl-10 pr-3.5 text-sm"
            />
          </div>

          <div className="sm:col-span-4 lg:col-span-3">
            <select
              aria-label="Ordenar passeios"
              value={sort}
              onChange={(e) => handleSortChange(e.target.value)}
              className="h-11 w-full rounded-lg border border-input bg-card px-3.5 text-sm text-foreground transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* ── Results ──────────────────────────────────────────── */}
      <section aria-label="Lista de passeios" className="space-y-6">
        {isLoading ? (
          <div className="space-y-6">
            <AttractionCardSkeleton featured />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }, (_, i) => (
                <AttractionCardSkeleton key={i} />
              ))}
            </div>
          </div>
        ) : isError && attractions.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-6 py-16 text-center space-y-3">
            <p className="text-base font-medium text-foreground">
              Não foi possível carregar os passeios.
            </p>
            <p className="text-sm text-muted-foreground">
              Verifique a conexão com a API e tente novamente.
            </p>
            <div className="pt-2">
              <Button type="button" variant="outline" className="h-10 px-4" onClick={() => refetch()}>
                Tentar novamente
              </Button>
            </div>
          </div>
        ) : attractions.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-6 py-16 text-center space-y-3">
            <p className="text-base font-medium text-foreground">
              {debouncedKeyword
                ? `Nenhum passeio encontrado para "${debouncedKeyword}".`
                : 'Nenhum passeio cadastrado no momento.'}
            </p>
            <p className="text-sm text-muted-foreground">
              {debouncedKeyword
                ? 'Tente outro termo ou explore os passeios pelo mapa por raio.'
                : 'Volte em breve ou verifique a região no mapa.'}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              {debouncedKeyword && (
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 px-4"
                  onClick={() => setKeyword('')}
                >
                  Limpar busca
                </Button>
              )}
              <Link
                to="/nearby"
                className={cn(buttonVariants({ variant: 'secondary', size: 'default' }), 'h-10 px-4')}
              >
                Abrir mapa por raio
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {leadAttraction && <AttractionCard attraction={leadAttraction} featured />}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {gridAttractions.map((a) => (
                <AttractionCard key={a.id} attraction={a} />
              ))}
            </div>
          </div>
        )}

        {hasNextPage && (
          <div className="pt-4 text-center">
            <Button
              variant="outline"
              className="h-11 px-6 bg-card"
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
            >
              {isFetchingNextPage ? 'Carregando…' : 'Carregar mais passeios'}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
