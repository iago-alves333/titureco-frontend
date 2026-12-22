// Enums matching Java Role, Status, SlotStatus, PaymentStatus, ActorType
export type Role = 'ADMIN' | 'TOURIST' | 'GUIDE';
export type Status =
  | 'PENDING'
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'COMPLETED'
  | 'EXPIRED';
export type SlotStatus = 'OPEN' | 'CANCELLED';
export type PaymentProviderType = 'MERCADO_PAGO' | 'MOCK';
export type PaymentStatus =
  | 'CREATED'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'EXPIRED';
export type ActorType = 'TOURIST' | 'GUIDE' | 'ADMIN' | 'SYSTEM' | 'WEBHOOK';

// ──── Auth ────────────────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  userId: string;
  name: string;
  role: Role;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  acceptedTerms?: boolean;
  termsVersion?: string;
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  termsVersion?: string | null;
  termsAcceptedAt?: string | null;
}

export interface UpdateProfileRequest {
  name?: string;
  email?: string;
  password?: string;
}

// ──── Attractions & Slots ─────────────────────────────────────────────────────

export interface AttractionRequest {
  title: string;
  description: string;
  price: number;
  availableSpots: number;
  latitude: number;
  longitude: number;
}

export interface AttractionResponse {
  id: string;
  guideId: string;
  guideName: string;
  title: string;
  description: string;
  price: number;
  availableSpots: number;
  latitude: number;
  longitude: number;
  ratingAverage: number;
  reviewCount: number;
}

export interface AttractionSlotRequest {
  startAt: string; // ISO-8601 LocalDateTime
  endAt: string;
  capacity: number;
  priceOverride?: number | null;
}

export interface BatchSlotRequest {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  daysOfWeek: string[]; // MONDAY..SUNDAY
  startTime: string; // HH:mm
  durationMinutes: number;
  capacity: number;
  priceOverride?: number | null;
}

export interface AttractionSlotResponse {
  id: string;
  attractionId: string;
  startAt: string;
  endAt: string;
  capacity: number;
  bookedSpots: number;
  remainingSpots: number;
  priceOverride: number | null;
  effectivePrice: number;
  status: SlotStatus;
}

// ──── Reviews ─────────────────────────────────────────────────────────────────

export interface ReviewRequest {
  attractionId: string;
  rating: number;
  comment?: string;
}

export interface ReviewResponse {
  id: string;
  attractionId: string;
  touristId: string;
  touristName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

// ──── Reservations, Payments & Events ─────────────────────────────────────────

export interface ReservationRequest {
  attractionId?: string;
  reservedFor?: string; // ISO-8601 LocalDateTime (legacy)
  slotId?: string;
  quantity?: number;
}

export interface ReservationResponse {
  id: string;
  touristId: string;
  touristName: string;
  attractionId: string;
  attractionTitle: string;
  slotId?: string | null;
  quantity?: number;
  unitPrice?: number | null;
  totalAmount?: number | null;
  status: Status;
  reservedFor: string;
  expiresAt?: string | null;
  cancelledAt?: string | null;
  createdAt: string;
}

export interface PaymentResponse {
  id: string;
  reservationId: string;
  provider: PaymentProviderType;
  providerPreferenceId?: string | null;
  providerPaymentId?: string | null;
  status: PaymentStatus;
  amount: number;
  currency: string;
  checkoutUrl?: string | null;
  refundId?: string | null;
  paidAt?: string | null;
  refundedAt?: string | null;
  createdAt: string;
}

export interface ReservationEventResponse {
  id: string;
  reservationId: string;
  eventType: string;
  fromStatus?: Status | null;
  toStatus?: Status | null;
  actorType: ActorType;
  actorId?: string | null;
  reason?: string | null;
  metadata?: string | null;
  createdAt: string;
}

export interface GuideSummaryResponse {
  confirmedRevenue: number;
  pendingRevenue: number;
  refundedAmount: number;
  totalSlots: number;
  upcomingOpenSlots: number;
  averageOccupancyRate: number;
  totalReservations: number;
  confirmedReservations: number;
  pendingPaymentReservations: number;
  cancelledReservations: number;
  expiredReservations: number;
}

export type NotificationStatus = 'SENT' | 'SKIPPED_BY_PREFERENCE' | 'FAILED';

export interface NotificationPreferenceResponse {
  emailBookingConfirmed: boolean;
  emailPaymentUpdates: boolean;
  emailCancellations: boolean;
  updatedAt: string | null;
}

export interface UpdateNotificationPreferenceRequest {
  emailBookingConfirmed: boolean;
  emailPaymentUpdates: boolean;
  emailCancellations: boolean;
}

export interface NotificationLogResponse {
  id: string;
  reservationId: string | null;
  eventType: string;
  channel: 'EMAIL';
  subject: string;
  bodyPreview: string;
  status: NotificationStatus;
  provider: string;
  createdAt: string;
}

// ──── Page DTO ───────────────────────────────────────────────────────────────

export interface PageDTO<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  currentPage: number;
  last: boolean;
}

export type SpringPage<T> = PageDTO<T>;
