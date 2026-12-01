import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/services/api';
import type { UserResponse, SpringPage } from '@/types/api';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getErrorMessage, ROLE_LABELS } from '@/lib/utils';
import { usePageTitle } from '@/lib/hooks';

export default function AdminUsers() {
  usePageTitle('Administração · Usuários');
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users', page],
    queryFn: async () => {
      const res = await api.get<SpringPage<UserResponse>>('/api/v1/users', {
        params: { page, size: 15, sort: 'name,asc' },
      });
      return res.data;
    },
  });

  const promoteMutation = useMutation({
    mutationFn: async (userId: string) => {
      await api.patch(`/api/v1/users/${userId}/promote-guide`);
    },
    onSuccess: () => {
      toast.success('Usuário promovido a guia.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Não foi possível promover o usuário.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (userId: string) => {
      await api.delete(`/api/v1/users/${userId}`);
    },
    onSuccess: () => {
      toast.success('Usuário removido.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (err) => {
      toast.error(
        getErrorMessage(
          err,
          'Não foi possível excluir o usuário. Verifique se há passeios ou reservas vinculados.',
        ),
      );
    },
  });

  const users = data?.content ?? [];
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 pb-16 space-y-6">
      <div className="border-b border-border/80 pb-6 space-y-1.5">
        <h1 className="font-heading text-3xl sm:text-4xl font-normal tracking-tight text-foreground">
          Usuários
        </h1>
        <p className="text-sm text-muted-foreground">
          Promova turistas a guias e remova contas sem passeios ou reservas vinculados.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="h-14 rounded-xl bg-muted" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-xl border border-border bg-card px-6 py-16 text-center">
          <p className="text-base font-medium text-foreground">Nenhum usuário encontrado.</p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-border bg-card shadow-sm overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Papel</TableHead>
                  <TableHead>Criado em</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium text-foreground">{u.name}</TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {u.email || '—'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={u.role === 'ADMIN' ? 'default' : 'secondary'}>
                          {ROLE_LABELS[u.role] ?? u.role}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs tabular-nums whitespace-nowrap">
                        {u.createdAt
                          ? new Date(u.createdAt).toLocaleDateString('pt-BR')
                          : '—'}
                      </TableCell>
                      <TableCell className="text-right space-x-2 whitespace-nowrap">
                        {u.role === 'TOURIST' && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={promoteMutation.isPending}
                            onClick={() => promoteMutation.mutate(u.id)}
                          >
                            Promover a guia
                          </Button>
                        )}
                        {!isSelf && u.role !== 'ADMIN' && (
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={deleteMutation.isPending}
                            onClick={() => deleteMutation.mutate(u.id)}
                          >
                            Excluir
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground tabular-nums">
              <span>
                Página {page + 1} de {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 px-3 bg-card"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Anterior
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 px-3 bg-card"
                  disabled={Boolean(data?.last)}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Próxima
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
