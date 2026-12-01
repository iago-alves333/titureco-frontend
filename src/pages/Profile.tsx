import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/services/api';
import type { UserResponse, UpdateProfileRequest } from '@/types/api';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getErrorMessage, ROLE_LABELS } from '@/lib/utils';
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

export default function Profile() {
  usePageTitle('Meu Perfil');
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();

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
    </div>
  );
}
