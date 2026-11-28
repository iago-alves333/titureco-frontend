import { Link } from 'react-router-dom';
import { ArrowUpRight, Star, Users } from 'lucide-react';
import type { AttractionResponse } from '@/types/api';
import { cn, formatBRL, formatPlural, getAttractionImage } from '@/lib/utils';

interface Props {
  attraction: AttractionResponse;
  featured?: boolean;
}

export default function AttractionCard({ attraction: a, featured = false }: Props) {
  const imageUrl = getAttractionImage(a.id, featured ? 1200 : 800, featured ? 760 : 540);
  const rating = Number(a.ratingAverage || 0).toFixed(1);
  const reviews = a.reviewCount || 0;
  const spots = a.availableSpots || 0;

  if (featured) {
    return (
      <Link
        to={`/attractions/${a.id}`}
        className="group grid grid-cols-1 md:grid-cols-12 overflow-hidden rounded-xl border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div className="relative aspect-[16/10] md:aspect-auto md:col-span-7 md:min-h-[320px] overflow-hidden bg-muted">
          <img
            src={imageUrl}
            alt={a.title || 'Passeio'}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.025]"
          />
        </div>

        <div className="flex flex-col justify-between p-5 sm:p-7 md:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>Guia: {a.guideName || 'Local'}</span>
              <span
                className="inline-flex items-center gap-1 font-medium text-foreground tabular-nums"
                aria-label={`Nota ${rating} de 5 em ${formatPlural(reviews, 'avaliação', 'avaliações')}`}
              >
                <Star className="size-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
                {rating} <span className="font-normal text-muted-foreground">({reviews})</span>
              </span>
            </div>

            <h2 className="font-heading text-2xl sm:text-[1.75rem] font-normal leading-snug tracking-tight text-foreground group-hover:text-primary transition-colors">
              {a.title || 'Sem título'}
            </h2>

            {a.description && (
              <p className="text-sm leading-relaxed text-muted-foreground line-clamp-3">
                {a.description}
              </p>
            )}
          </div>

          <div className="mt-6 flex items-end justify-between gap-4 border-t border-border/70 pt-4">
            <div>
              <p className="text-xs text-muted-foreground">Por pessoa</p>
              <p className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                {formatBRL(a.price)}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                <Users className="size-3.5" aria-hidden="true" />
                {formatPlural(spots, 'vaga/dia', 'vagas/dia')}
              </span>
              <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                Ver horários
                <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/attractions/${a.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <img
          src={imageUrl}
          alt={a.title || 'Passeio'}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.025]"
        />
      </div>
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="truncate">{a.guideName || 'Guia local'}</span>
            <span
              className="inline-flex shrink-0 items-center gap-1 font-medium text-foreground tabular-nums"
              aria-label={`Nota ${rating} de 5 em ${formatPlural(reviews, 'avaliação', 'avaliações')}`}
            >
              <Star className="size-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
              {rating} <span className="font-normal text-muted-foreground">({reviews})</span>
            </span>
          </div>

          <h3 className="font-heading text-lg font-normal leading-snug text-foreground line-clamp-2 group-hover:text-primary transition-colors">
            {a.title || 'Sem título'}
          </h3>
        </div>

        <div className="mt-4 flex items-baseline justify-between gap-2 border-t border-border/70 pt-3">
          <span className="text-base font-semibold text-foreground tabular-nums">
            {formatBRL(a.price)}
          </span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {formatPlural(spots, 'vaga/dia', 'vagas/dia')}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function AttractionCardSkeleton({ featured = false }: { featured?: boolean }) {
  if (featured) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-12 overflow-hidden rounded-xl border border-border bg-card animate-pulse">
        <div className="aspect-[16/10] md:aspect-auto md:col-span-7 md:min-h-[320px] bg-muted" />
        <div className="flex flex-col justify-between p-5 sm:p-7 md:col-span-5 space-y-4">
          <div className="space-y-3">
            <div className="h-3.5 w-1/3 rounded bg-muted" />
            <div className="h-7 w-4/5 rounded bg-muted" />
            <div className="h-14 w-full rounded bg-muted" />
          </div>
          <div className="flex justify-between border-t border-border/70 pt-4">
            <div className="h-7 w-24 rounded bg-muted" />
            <div className="h-5 w-24 rounded bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('rounded-xl border border-border bg-card overflow-hidden animate-pulse')}>
      <div className="aspect-[4/3] bg-muted" />
      <div className="p-4 sm:p-5 space-y-3">
        <div className="flex justify-between">
          <div className="h-3 w-24 rounded bg-muted" />
          <div className="h-3 w-12 rounded bg-muted" />
        </div>
        <div className="h-5 w-4/5 rounded bg-muted" />
        <div className="flex justify-between border-t border-border/70 pt-3">
          <div className="h-4 w-20 rounded bg-muted" />
          <div className="h-3.5 w-16 rounded bg-muted" />
        </div>
      </div>
    </div>
  );
}
