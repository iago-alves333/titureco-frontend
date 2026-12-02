import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MyReservations from './MyReservations';
import api from '@/services/api';
import { toast } from 'sonner';

vi.mock('@/services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'tourist-1', name: 'Maria', role: 'TOURIST' },
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockApi = vi.mocked(api);

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

const mockReservations = [
  {
    id: 'res-1',
    attractionId: 'attr-1',
    attractionTitle: 'Ponta do Seixas',
    reservedFor: '2026-12-01T10:00:00',
    status: 'PENDING' as const,
    touristId: 'tourist-1',
    touristName: 'Maria',
  },
  {
    id: 'res-2',
    attractionId: 'attr-2',
    attractionTitle: 'Farol do Cabo Branco',
    reservedFor: '2026-12-05T15:00:00',
    status: 'CONFIRMED' as const,
    touristId: 'tourist-1',
    touristName: 'Maria',
  },
];

describe('MyReservations Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders empty state when tourist has no reservations', async () => {
    mockApi.get.mockResolvedValueOnce({ data: { content: [] } });

    renderWithProviders(<MyReservations />);

    expect(await screen.findByText('Nenhuma reserva encontrada.')).toBeInTheDocument();
    expect(screen.getByText('Explorar atrações disponíveis')).toBeInTheDocument();
  });

  it('renders reservation list with attraction titles and status badges', async () => {
    mockApi.get.mockResolvedValueOnce({ data: { content: mockReservations } });

    renderWithProviders(<MyReservations />);

    expect(await screen.findByText('Ponta do Seixas')).toBeInTheDocument();
    expect(screen.getByText('Farol do Cabo Branco')).toBeInTheDocument();
    expect(screen.getAllByText('Pendente').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Confirmada').length).toBeGreaterThanOrEqual(1);
  });

  it('filters reservations when status filter button is clicked', async () => {
    const user = userEvent.setup();
    mockApi.get.mockResolvedValueOnce({ data: { content: mockReservations } });

    renderWithProviders(<MyReservations />);

    expect(await screen.findByText('Ponta do Seixas')).toBeInTheDocument();
    expect(screen.getByText('Farol do Cabo Branco')).toBeInTheDocument();

    // Click filter 'Pendente'
    const pendingFilterBtn = screen.getByRole('button', { name: 'Pendente' });
    await user.click(pendingFilterBtn);

    expect(screen.getByText('Ponta do Seixas')).toBeInTheDocument();
    expect(screen.queryByText('Farol do Cabo Branco')).not.toBeInTheDocument();
  });

  it('cancels a pending reservation on button click and displays success toast', async () => {
    const user = userEvent.setup();
    mockApi.get.mockResolvedValueOnce({ data: { content: mockReservations } });
    mockApi.patch.mockResolvedValueOnce({ data: {} });

    renderWithProviders(<MyReservations />);

    const cancelButtons = await screen.findAllByRole('button', { name: 'Cancelar' });
    expect(cancelButtons.length).toBeGreaterThan(0);

    await user.click(cancelButtons[0]);

    await waitFor(() => {
      expect(mockApi.patch).toHaveBeenCalledWith('/api/v1/reservations/res-1/cancel');
      expect(toast.success).toHaveBeenCalledWith('Reserva cancelada com sucesso.');
    });
  });

  it('requests bounded page size and shows API error message when cancel fails', async () => {
    const user = userEvent.setup();
    mockApi.get.mockResolvedValueOnce({ data: { content: mockReservations } });
    mockApi.patch.mockRejectedValueOnce({
      response: { data: { message: 'Reserva não pode ser cancelada.' } },
    });

    renderWithProviders(<MyReservations />);

    const cancelButtons = await screen.findAllByRole('button', { name: 'Cancelar' });
    await user.click(cancelButtons[0]);

    await waitFor(() => {
      expect(mockApi.get).toHaveBeenCalledWith('/api/v1/reservations', { params: { size: 100 } });
      expect(toast.error).toHaveBeenCalledWith('Reserva não pode ser cancelada.');
    });
  });

  it('starts checkout with Idempotency-Key when Pagar agora is clicked on PENDING_PAYMENT hold', async () => {
    const user = userEvent.setup();
    const futureExpiry = new Date(Date.now() + 10 * 60_000).toISOString();
    mockApi.get.mockResolvedValueOnce({
      data: {
        content: [
          {
            id: 'res-pay-1',
            attractionId: 'attr-1',
            attractionTitle: 'Ilha de Areia Vermelha',
            reservedFor: '2026-12-20T09:00:00',
            status: 'PENDING_PAYMENT',
            quantity: 2,
            totalAmount: 180,
            expiresAt: futureExpiry,
            touristId: 'tourist-1',
            touristName: 'Maria',
          },
        ],
      },
    });
    mockApi.post.mockResolvedValueOnce({
      data: {
        id: 'pay-1',
        checkoutUrl: '/reservations/res-pay-1/payment-return?mock=true',
      },
    });

    renderWithProviders(<MyReservations />);

    const payBtn = await screen.findByRole('button', { name: /Pagar agora/i });
    await user.click(payBtn);

    await waitFor(() => {
      expect(mockApi.post).toHaveBeenCalledWith(
        '/api/v1/reservations/res-pay-1/checkout',
        {},
        expect.objectContaining({
          headers: expect.objectContaining({ 'Idempotency-Key': expect.any(String) }),
        }),
      );
    });
  });

  it('opens reservation history dialog and renders events and payments', async () => {
    const user = userEvent.setup();
    mockApi.get.mockImplementation(async (url: string) => {
      if (url === '/api/v1/reservations') {
        return { data: { content: [mockReservations[1]] } };
      }
      if (url === '/api/v1/reservations/res-2/events') {
        return {
          data: [
            {
              id: 'ev-1',
              reservationId: 'res-2',
              eventType: 'PAYMENT_APPROVED',
              fromStatus: 'PENDING_PAYMENT',
              toStatus: 'CONFIRMED',
              actorType: 'WEBHOOK',
              reason: 'Pagamento aprovado via webhook',
              createdAt: '2026-12-01T10:05:00',
            },
          ],
        };
      }
      if (url === '/api/v1/reservations/res-2/payments') {
        return {
          data: [
            {
              id: 'pay-2',
              reservationId: 'res-2',
              provider: 'MERCADO_PAGO',
              status: 'APPROVED',
              amount: 150,
              currency: 'BRL',
              createdAt: '2026-12-01T10:01:00',
            },
          ],
        };
      }
      return { data: [] };
    });

    renderWithProviders(<MyReservations />);

    const historyBtn = await screen.findByRole('button', { name: /Histórico/i });
    await user.click(historyBtn);

    expect(await screen.findByText('Histórico da reserva')).toBeInTheDocument();
    expect(await screen.findByText('Pagamento aprovado')).toBeInTheDocument();
    expect(await screen.findByText('Aprovado')).toBeInTheDocument();
  });
});
