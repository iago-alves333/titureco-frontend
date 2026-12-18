import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Profile from './Profile';
import api from '@/services/api';
import { toast } from 'sonner';

vi.mock('@/services/api', () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'tourist-1', name: 'Maria', role: 'TOURIST' },
    refreshUser: vi.fn(),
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
    </QueryClientProvider>,
  );
}

const mockProfile = {
  id: 'tourist-1',
  name: 'Maria',
  email: 'maria@example.com',
  role: 'TOURIST' as const,
  createdAt: '2026-10-01T12:00:00',
};

const mockPrefs = {
  emailBookingConfirmed: true,
  emailPaymentUpdates: true,
  emailCancellations: true,
  updatedAt: null,
};

describe('Profile Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders notification preferences and calls PUT when toggling confirmations', async () => {
    const user = userEvent.setup();
    mockApi.get.mockImplementation(async (url: string) => {
      if (url === '/api/v1/auth/me') return { data: mockProfile };
      if (url === '/api/v1/users/me/notification-preferences') return { data: mockPrefs };
      if (url === '/api/v1/notifications/mine') return { data: { content: [] } };
      return { data: {} };
    });
    mockApi.put.mockResolvedValueOnce({
      data: {
        ...mockPrefs,
        emailBookingConfirmed: false,
        updatedAt: '2026-12-18T19:00:00',
      },
    });

    renderWithProviders(<Profile />);

    const toggle = await screen.findByRole('switch', { name: 'Confirmações de reserva' });
    expect(toggle).toBeChecked();

    await user.click(toggle);

    await waitFor(() => {
      expect(mockApi.put).toHaveBeenCalledWith('/api/v1/users/me/notification-preferences', {
        emailBookingConfirmed: false,
        emailPaymentUpdates: true,
        emailCancellations: true,
      });
      expect(toast.success).toHaveBeenCalledWith('Preferências atualizadas.');
    });
  });

  it('renders notification history items with subject and status badge', async () => {
    mockApi.get.mockImplementation(async (url: string) => {
      if (url === '/api/v1/auth/me') return { data: mockProfile };
      if (url === '/api/v1/users/me/notification-preferences') return { data: mockPrefs };
      if (url === '/api/v1/notifications/mine') {
        return {
          data: {
            content: [
              {
                id: 'notif-1',
                reservationId: 'res-1',
                eventType: 'PAYMENT_APPROVED',
                channel: 'EMAIL',
                subject: 'Pagamento aprovado — Farol do Cabo Branco',
                bodyPreview: 'Olá, Maria. Pagamento aprovado — Farol do Cabo Branco.',
                status: 'SENT',
                provider: 'mock',
                createdAt: '2026-12-18T15:30:00',
              },
            ],
          },
        };
      }
      return { data: {} };
    });

    renderWithProviders(<Profile />);

    expect(
      await screen.findByText('Pagamento aprovado — Farol do Cabo Branco'),
    ).toBeInTheDocument();
    expect(screen.getByText('Enviada')).toBeInTheDocument();
  });

  it('renders empty state when there are no notifications', async () => {
    mockApi.get.mockImplementation(async (url: string) => {
      if (url === '/api/v1/auth/me') return { data: mockProfile };
      if (url === '/api/v1/users/me/notification-preferences') return { data: mockPrefs };
      if (url === '/api/v1/notifications/mine') return { data: { content: [] } };
      return { data: {} };
    });

    renderWithProviders(<Profile />);

    expect(
      await screen.findByText('Nenhuma notificação registrada até o momento.'),
    ).toBeInTheDocument();
  });
});
