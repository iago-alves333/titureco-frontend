import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Profile from './Profile';
import api from '@/services/api';
import { toast } from 'sonner';

const mockLogout = vi.fn().mockResolvedValue(undefined);

vi.mock('@/services/api', () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'tourist-1', name: 'Maria', role: 'TOURIST' },
    refreshUser: vi.fn(),
    logout: mockLogout,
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

  it('downloads personal data JSON on LGPD export click', async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));

    mockApi.get.mockImplementation(async (url: string) => {
      if (url === '/api/v1/auth/me') {
        return { data: { ...mockProfile, termsVersion: '1.0', termsAcceptedAt: '2026-12-20T10:00:00' } };
      }
      if (url === '/api/v1/users/me/notification-preferences') return { data: mockPrefs };
      if (url === '/api/v1/notifications/mine') return { data: { content: [] } };
      if (url === '/api/v1/users/me/data-export') return { data: { profile: mockProfile } };
      return { data: {} };
    });

    renderWithProviders(<Profile />);

    const exportBtn = await screen.findByRole('button', { name: 'Baixar meus dados (JSON)' });
    await user.click(exportBtn);

    await waitFor(() => {
      expect(mockApi.get).toHaveBeenCalledWith('/api/v1/users/me/data-export');
      expect(toast.success).toHaveBeenCalledWith('Exportação LGPD baixada com sucesso.');
    });
  });

  it('anonymizes account after confirmation dialog and calls logout', async () => {
    const user = userEvent.setup();
    mockApi.get.mockImplementation(async (url: string) => {
      if (url === '/api/v1/auth/me') return { data: mockProfile };
      if (url === '/api/v1/users/me/notification-preferences') return { data: mockPrefs };
      if (url === '/api/v1/notifications/mine') return { data: { content: [] } };
      return { data: {} };
    });
    mockApi.post.mockResolvedValueOnce({ data: undefined });

    renderWithProviders(<Profile />);

    await user.click(await screen.findByRole('button', { name: 'Excluir e anonimizar conta' }));
    await user.click(await screen.findByRole('button', { name: 'Confirmar anonimização' }));

    await waitFor(() => {
      expect(mockApi.post).toHaveBeenCalledWith('/api/v1/users/me/anonymize');
      expect(mockLogout).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith('Conta anonimizada e sessão encerrada.');
    });
  });
});
