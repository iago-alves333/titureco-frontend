import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { z } from 'zod'
import attractionImages from '@/data/attraction-images.json'
import type { NotificationStatus, PaymentStatus, Role, Status } from '@/types/api'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function formatBRL(value: number | string | null | undefined): string {
  return brl.format(Number(value) || 0)
}

export function formatPlural(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}

export const STATUS_LABELS: Record<Status, string> = {
  PENDING: 'Pendente',
  PENDING_PAYMENT: 'Aguardando pagamento',
  CONFIRMED: 'Confirmada',
  COMPLETED: 'Concluída',
  CANCELLED: 'Cancelada',
  EXPIRED: 'Expirada',
}

export const STATUS_BADGE_CLASSES: Record<Status, string> = {
  PENDING: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  PENDING_PAYMENT: 'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/30',
  CONFIRMED: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
  COMPLETED: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30',
  CANCELLED: 'bg-red-500/15 text-red-800 dark:text-red-300 border-red-500/30',
  EXPIRED: 'bg-muted text-muted-foreground border-border',
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  CREATED: 'Checkout iniciado',
  PENDING: 'Em processamento',
  APPROVED: 'Aprovado',
  REJECTED: 'Recusado',
  CANCELLED: 'Cancelado',
  REFUNDED: 'Reembolsado',
  EXPIRED: 'Expirado',
}

export const PAYMENT_STATUS_BADGE_CLASSES: Record<PaymentStatus, string> = {
  CREATED: 'bg-muted text-muted-foreground border-border',
  PENDING: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  APPROVED: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
  REJECTED: 'bg-red-500/15 text-red-800 dark:text-red-300 border-red-500/30',
  CANCELLED: 'bg-red-500/15 text-red-800 dark:text-red-300 border-red-500/30',
  REFUNDED: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30',
  EXPIRED: 'bg-muted text-muted-foreground border-border',
}

export const EVENT_TYPE_LABELS: Record<string, string> = {
  HOLD_CREATED: 'Vagas reservadas (hold)',
  RESERVATION_CONFIRMED_FREE: 'Reserva gratuita confirmada',
  CHECKOUT_CREATED: 'Sessão de pagamento criada',
  PAYMENT_APPROVED: 'Pagamento aprovado',
  PAYMENT_REJECTED: 'Pagamento recusado',
  HOLD_EXPIRED: 'Tempo de pagamento expirado',
  CANCELLED_BY_TOURIST: 'Cancelada pelo turista',
  CANCELLED_NO_REFUND: 'Cancelada fora da janela de reembolso',
  CANCELLED_BY_GUIDE_SLOT: 'Horário cancelado pelo guia',
  REFUND_EXECUTED: 'Reembolso processado',
  LATE_PAYMENT_REFUNDED: 'Pagamento tardio reembolsado',
  RESERVATION_CONFIRMED: 'Confirmada pelo guia',
  RESERVATION_COMPLETED: 'Passeio concluído',
}

export const NOTIFICATION_STATUS_LABELS: Record<NotificationStatus, string> = {
  SENT: 'Enviada',
  SKIPPED_BY_PREFERENCE: 'Silenciada',
  FAILED: 'Falha no envio',
}

export const NOTIFICATION_STATUS_BADGE_CLASSES: Record<NotificationStatus, string> = {
  SENT: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
  SKIPPED_BY_PREFERENCE: 'bg-muted text-muted-foreground border-border',
  FAILED: 'bg-red-500/15 text-red-800 dark:text-red-300 border-red-500/30',
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
}

export function formatRemainingHold(expiresAt?: string | null, nowMs: number = Date.now()): string | null {
  if (!expiresAt) return null
  const diffSec = Math.floor((new Date(expiresAt).getTime() - nowMs) / 1000)
  if (Number.isNaN(diffSec)) return null
  if (diffSec <= 0) return 'Expirado'
  const mins = Math.floor(diffSec / 60)
  const secs = diffSec % 60
  return `${mins}m ${String(secs).padStart(2, '0')}s`
}

export const ROLE_LABELS: Record<Role, string> = {
  TOURIST: 'Turista',
  GUIDE: 'Guia',
  ADMIN: 'Admin',
}

const ATTRACTION_IMAGE_MAP = new Map<string, string>(Object.entries(attractionImages))

export function getAttractionImage(id: string, width = 800, height = 600): string {
  return (
    ATTRACTION_IMAGE_MAP.get(id) ??
    `https://picsum.photos/seed/${encodeURIComponent(id)}/${width}/${height}`
  )
}

/** Validates checkout URL protocol (http/https only) before navigating internally or externally. */
export function redirectToCheckout(url: string, navigate: (to: string) => void): boolean {
  try {
    const parsed = new URL(url, window.location.origin)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false
    }
    if (parsed.origin === window.location.origin) {
      navigate(`${parsed.pathname}${parsed.search}${parsed.hash}`)
    } else {
      window.location.assign(parsed.href)
    }
    return true
  } catch {
    return false
  }
}

export function toLocalDateISO(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const attractionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'O título é obrigatório')
    .max(150, 'O título não pode ter mais de 150 caracteres'),
  description: z
    .string()
    .max(2000, 'A descrição não pode ter mais de 2000 caracteres'),
  price: z.number().min(0, 'O preço não pode ser negativo'),
  availableSpots: z.number().int().min(0, 'A quantidade de vagas não pode ser negativa'),
  latitude: z.number().min(-90, 'Latitude inválida').max(90, 'Latitude inválida'),
  longitude: z.number().min(-180, 'Longitude inválida').max(180, 'Longitude inválida'),
})

export type AttractionFormValues = z.infer<typeof attractionSchema>

/** Extracts the `message` the API sends in ErrorResponse; falls back when there is none (network error, etc). */
export function getErrorMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: { message?: unknown; fieldErrors?: Record<string, string> } } })?.response?.data
  const fieldErrors = data?.fieldErrors && Object.values(data.fieldErrors)
  if (fieldErrors?.length) return fieldErrors.join(' · ')
  return typeof data?.message === 'string' && data.message ? data.message : fallback
}
