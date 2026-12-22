import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/services/api';
import type {
  NotificationLogResponse,
  NotificationPreferenceResponse,
  PageDTO,
  UpdateNotificationPreferenceRequest,
  UpdateProfileRequest,
  UserResponse,
} from '@/types/api';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  cn,
  EVENT_TYPE_LABELS,
  getErrorMessage,
  NOTIFICATION_STATUS_BADGE_CLASSES,
  NOTIFICATION_STATUS_LABELS,
  ROLE_LABELS,
} from '@/lib/utils';
import { usePageTitle } from '@/lib/hooks';

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'O nome deve ter entre 2 e 100 caracteres')
    .max(100, 'O nome deve ter entre 2 e 100 caracteres'),
  email: z.union([z.literal(''), z.email('Formato de e-mail inválido')]),
  password: z.union([
    z.literal(''),
    z
      .string()
      .min(6, 'A senha deve ter entre 6 e 50 caracteres')
      .max(50, 'A senha deve ter entre 6 e 50 caracteres'),
  ]),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const PREFERENCE_ITEMS: Array<{
  key: keyof UpdateNotificationPreferenceRequest;
  id: string;
  label: string;
  description: string;
}> = [
  {
    key: 'emailBookingConfirmed',
    id: 'pref-booking-confirmed',
    label: 'Confirmações de reserva',
    description: 'Avisos quando uma reserva gratuita ou paga for confirmada.',
  },
  {
    key: 'emailPaymentUpdates',
    id: 'pref-payment-updates',
    label: 'Atualizações de pagamento e reembolso',
    description: 'Avisos de pagamento aprovado, recusado ou reembolsado.',
  },
  {
    key: 'emailCancellations',
    id: 'pref-cancellations',
    label: 'Cancelamentos e expiração de reserva',
    description: 'Avisos de cancelamento pelo turista, pelo guia ou hold expirado.',
  },
];

export default function Profile() {
  usePageTitle('Meu Perfil');
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmAnonymizeOpen, setConfirmAnonymizeOpen] = useState(false);

  const { data: profile, isLoading } = useQuery({
    queryKey: ['auth', 'me', user?.id],
    queryFn: async () => {
      const { data } = await api.get<UserResponse>('/api/v1/auth/me');
      return data;
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? '', email: '', password: '' },
  });

  useEffect(() => {
    if (profile) {
      reset({ name: profile.name, email: '', password: '' });
    }
  }, [profile, reset]);

  const updateMutation = useMutation({
    mutationFn: async (values: ProfileFormValues) => {
      const payload: UpdateProfileRequest = {
        name: values.name.trim(),
      };
      if (values.email.trim()) payload.email = values.email.trim();
      if (values.password) payload.password = values.password;

      const { data } = await api.put<UserResponse>('/api/v1/auth/me', payload);
      return data;
    },
    onSuccess: async () => {
      await refreshUser();
      queryClient.invalidateQueries({ queryKey: ['auth', 'me', user?.id] });
      toast.success('Perfil atualizado.');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível atualizar o perfil.'));
    },
  });

  const { data: preferences, isLoading: isLoadingPrefs } = useQuery({
    queryKey: ['notifications', 'preferences', user?.id],
    queryFn: async () => {
      const { data } = await api.get<NotificationPreferenceResponse>(
        '/api/v1/users/me/notification-preferences',
      );
      return data;
    },
  });

  const updatePreferencesMutation = useMutation({
    mutationFn: async (payload: UpdateNotificationPreferenceRequest) => {
      const { data } = await api.put<NotificationPreferenceResponse>(
        '/api/v1/users/me/notification-preferences',
        payload,
      );
      return data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['notifications', 'preferences', user?.id], updated);
      toast.success('Preferências atualizadas.');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível atualizar as preferências.'));
    },
  });

  const { data: notificationPage, isLoading: isLoadingNotifications } = useQuery({
    queryKey: ['notifications', 'mine', user?.id],
    queryFn: async () => {
      const { data } = await api.get<PageDTO<NotificationLogResponse>>('/api/v1/notifications/mine', {
        params: { size: 10 },
      });
      return data;
    },
  });

  const notifications = notificationPage?.content ?? [];

  function handleTogglePreference(key: keyof UpdateNotificationPreferenceRequest) {
    if (!preferences || updatePreferencesMutation.isPending) return;
    const next: UpdateNotificationPreferenceRequest = {
      emailBookingConfirmed: preferences.emailBookingConfirmed,
      emailPaymentUpdates: preferences.emailPaymentUpdates,
      emailCancellations: preferences.emailCancellations,
      [key]: !preferences[key],
    };
    updatePreferencesMutation.mutate(next);
  }

  const exportDataMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.get('/api/v1/users/me/data-export');
      return data;
    },
    onSuccess: (data) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'titureco-dados-pessoais.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Exportação LGPD baixada com sucesso.');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível exportar seus dados.'));
    },
  });

  const anonymizeMutation = useMutation({
    mutationFn: async () => {
      await api.post('/api/v1/users/me/anonymize');
    },
    onSuccess: async () => {
      setConfirmAnonymizeOpen(false);
      await logout();
      toast.success('Conta anonimizada e sessão encerrada.');
      navigate('/login', { replace: true });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível anonimizar a conta.'));
    },
  });

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 pt-8 pb-16 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-6">
        <div className="space-y-1.5">
          <h1 className="font-heading text-3xl sm:text-4xl font-normal tracking-tight text-foreground">
            Meu perfil
          </h1>
          <p className="text-sm text-muted-foreground">
            Atualize nome, e-mail de acesso ou senha da sua conta.
          </p>
        </div>
        {profile && (
          <Badge variant="secondary" className="px-2.5 py-1 text-xs font-medium text-primary">
            {ROLE_LABELS[profile.role]}
          </Badge>
        )}
      </div>

      <Card className="border border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="font-heading text-xl font-normal">Dados da conta</CardTitle>
          <CardDescription>
            {profile?.createdAt
              ? `Conta criada em ${new Date(profile.createdAt).toLocaleDateString('pt-BR')}`
              : 'Deixe e-mail ou senha em branco para manter os valores atuais.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-11 rounded-lg bg-muted" />
              <div className="h-11 rounded-lg bg-muted" />
              <div className="h-11 rounded-lg bg-muted" />
            </div>
          ) : (
            <form
              onSubmit={handleSubmit((vals) => updateMutation.mutate(vals))}
              className="space-y-4"
              noValidate
            >
              <div className="space-y-1.5">
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  autoComplete="name"
                  className="h-11 bg-background"
                  aria-invalid={Boolean(errors.name)}
                  {...register('name')}
                />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">E-mail</Label>
                {profile?.email && (
                  <p className="text-xs text-muted-foreground">
                    Atual: <span className="font-medium text-foreground">{profile.email}</span>
                  </p>
                )}
                <Input
                  id="email"
                  type="email"
                  placeholder="Novo e-mail (opcional)"
                  autoComplete="email"
                  className="h-11 bg-background"
                  aria-invalid={Boolean(errors.email)}
                  {...register('email')}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Nova senha (opcional)</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Deixe em branco para manter a atual"
                  autoComplete="new-password"
                  className="h-11 bg-background"
                  aria-invalid={Boolean(errors.password)}
                  {...register('password')}
                />
                {errors.password && (
                  <p className="text-xs text-destructive">{errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={updateMutation.isPending}
                className="h-11 w-full sm:w-auto px-6"
              >
                {updateMutation.isPending ? 'Salvando…' : 'Salvar alterações'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card className="border border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="font-heading text-xl font-normal">
            Preferências de notificação
          </CardTitle>
          <CardDescription>
            Escolha quais eventos de reserva você quer receber por e-mail.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingPrefs || !preferences ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-12 rounded-lg bg-muted" />
              <div className="h-12 rounded-lg bg-muted" />
              <div className="h-12 rounded-lg bg-muted" />
            </div>
          ) : (
            <div className="divide-y divide-border/70">
              {PREFERENCE_ITEMS.map((item) => {
                const checked = preferences[item.key];
                return (
                  <div
                    key={item.key}
                    className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="space-y-0.5">
                      <Label htmlFor={item.id} className="text-sm font-medium text-foreground">
                        {item.label}
                      </Label>
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                    </div>
                    <input
                      id={item.id}
                      type="checkbox"
                      role="switch"
                      aria-checked={checked}
                      checked={checked}
                      disabled={updatePreferencesMutation.isPending}
                      onChange={() => handleTogglePreference(item.key)}
                      className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="font-heading text-xl font-normal">
            Histórico de notificações
          </CardTitle>
          <CardDescription>
            Últimas 10 notificações registradas para a sua conta.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingNotifications ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-16 rounded-lg bg-muted" />
              <div className="h-16 rounded-lg bg-muted" />
            </div>
          ) : notifications.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma notificação registrada até o momento.
            </p>
          ) : (
            <ul className="divide-y divide-border/70">
              {notifications.map((item) => (
                <li key={item.id} className="space-y-1.5 py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">{item.subject}</p>
                    <Badge
                      variant="outline"
                      className={cn(
                        'text-[11px] font-medium',
                        NOTIFICATION_STATUS_BADGE_CLASSES[item.status],
                      )}
                    >
                      {NOTIFICATION_STATUS_LABELS[item.status]}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{item.bodyPreview}</p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                    <span>{EVENT_TYPE_LABELS[item.eventType] ?? item.eventType}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Date(item.createdAt).toLocaleString('pt-BR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="border border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="font-heading text-xl font-normal">
            Privacidade e seus dados (LGPD)
          </CardTitle>
          <CardDescription>
            Exerça seus direitos de portabilidade e eliminação por anonimização (Art. 18 da LGPD).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {profile?.termsAcceptedAt && (
            <p className="text-xs text-muted-foreground">
              Termos de Uso e Política de Privacidade{' '}
              <span className="font-medium text-foreground">
                v{profile.termsVersion ?? '1.0'}
              </span>{' '}
              aceitos em{' '}
              {new Date(profile.termsAcceptedAt).toLocaleString('pt-BR', {
                dateStyle: 'short',
                timeStyle: 'short',
              })}
              .
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={exportDataMutation.isPending}
              onClick={() => exportDataMutation.mutate()}
            >
              {exportDataMutation.isPending ? 'Gerando arquivo…' : 'Baixar meus dados (JSON)'}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => setConfirmAnonymizeOpen(true)}
            >
              Excluir e anonimizar conta
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={confirmAnonymizeOpen} onOpenChange={setConfirmAnonymizeOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl font-normal">
              Anonimizar conta?
            </DialogTitle>
            <DialogDescription>
              Seu nome, e-mail e senha serão substituídos de forma irreversível e todos os tokens
              de sessão serão revogados. O histórico estatístico de reservas permanece preservado
              para integridade de auditoria.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmAnonymizeOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={anonymizeMutation.isPending}
              onClick={() => anonymizeMutation.mutate()}
            >
              {anonymizeMutation.isPending ? 'Anonimizando…' : 'Confirmar anonimização'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
