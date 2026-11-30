import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { getErrorMessage } from '@/lib/utils';
import { usePageTitle } from '@/lib/hooks';

const loginSchema = z.object({
  email: z.email('Informe um e-mail válido'),
  password: z.string().min(1, 'A senha é obrigatória'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function Login() {
  usePageTitle('Entrar');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: LoginFormValues) {
    try {
      const data = await login(values.email, values.password);
      toast.success(`Bem-vindo(a), ${data.name}!`);
      const fallback =
        data.role === 'ADMIN'
          ? '/admin/users'
          : data.role === 'GUIDE'
            ? '/guide/dashboard'
            : '/';
      navigate(from || fallback, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Credenciais inválidas. Tente novamente.'));
    }
  }

  return (
    <main className="min-h-screen bg-background px-4 sm:px-6 py-10 flex items-center">
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <section className="lg:col-span-6 space-y-5">
          <Link
            to="/"
            className="inline-block font-heading text-2xl font-medium tracking-tight text-foreground hover:text-primary transition-colors"
          >
            Titureco
          </Link>
          <div className="space-y-3">
            <h1 className="font-heading text-3xl sm:text-4xl font-normal leading-tight tracking-tight text-foreground">
              Entre para reservar passeios e acompanhar sua agenda
            </h1>
            <p className="text-base text-muted-foreground max-w-md">
              Turistas acompanham reservas e avaliações; guias gerenciam passeios no mapa e confirmam participantes.
            </p>
          </div>
          <ul className="hidden lg:block space-y-2 border-t border-border/80 pt-5 text-sm text-muted-foreground">
            <li>• Reserva por data e horário com preço por pessoa</li>
            <li>• Busca por raio no mapa com geolocalização</li>
            <li>• Avaliações abertas após conclusão da reserva</li>
          </ul>
        </section>

        <Card className="lg:col-span-6 w-full max-w-md lg:justify-self-end border border-border bg-card shadow-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="font-heading text-2xl font-normal text-foreground">
              Entrar
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Use o e-mail e a senha cadastrados na plataforma.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="voce@exemplo.com"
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
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••"
                  autoComplete="current-password"
                  className="h-11 bg-background"
                  aria-invalid={Boolean(errors.password)}
                  {...register('password')}
                />
                {errors.password && (
                  <p className="text-xs text-destructive">{errors.password.message}</p>
                )}
              </div>
              <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Entrando…' : 'Entrar'}
              </Button>
              <p className="pt-1 text-center text-sm text-muted-foreground">
                Não tem conta?{' '}
                <Link to="/register" className="font-medium text-primary underline underline-offset-4">
                  Criar conta
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
