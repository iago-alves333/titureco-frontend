import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import api from '@/services/api';
import { getErrorMessage } from '@/lib/utils';
import { usePageTitle } from '@/lib/hooks';

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'O nome deve ter entre 2 e 100 caracteres')
    .max(100, 'O nome deve ter entre 2 e 100 caracteres'),
  email: z.email('Formato de e-mail inválido'),
  password: z
    .string()
    .min(6, 'A senha deve ter entre 6 e 50 caracteres')
    .max(50, 'A senha deve ter entre 6 e 50 caracteres'),
  acceptedTerms: z.boolean().refine((val) => val === true, {
    message: 'Você precisa aceitar os Termos de Uso e a Política de Privacidade',
  }),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function Register() {
  usePageTitle('Criar Conta');
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', acceptedTerms: false },
  });

  async function onSubmit(values: RegisterFormValues) {
    try {
      await api.post('/api/v1/auth/register', {
        name: values.name,
        email: values.email,
        password: values.password,
        acceptedTerms: true,
        termsVersion: '1.0',
      });
      toast.success('Conta criada com sucesso! Faça login para continuar.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao criar conta. Verifique os dados.'));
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
              Crie sua conta de turista
            </h1>
            <p className="text-base text-muted-foreground max-w-md">
              Agende passeios com guias locais, acompanhe o status das reservas e avalie os roteiros concluídos.
            </p>
          </div>
          <ul className="hidden lg:block space-y-2 border-t border-border/80 pt-5 text-sm text-muted-foreground">
            <li>• Cancelamento direto para reservas pendentes ou confirmadas</li>
            <li>• Histórico completo de agendamentos em um só lugar</li>
            <li>• Controle de nome, e-mail e senha no seu perfil</li>
          </ul>
        </section>

        <Card className="lg:col-span-6 w-full max-w-md lg:justify-self-end border border-border bg-card shadow-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="font-heading text-2xl font-normal text-foreground">
              Criar conta
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Preencha seus dados básicos para começar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  placeholder="Seu nome completo"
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
                  placeholder="Mínimo 6 caracteres"
                  autoComplete="new-password"
                  className="h-11 bg-background"
                  aria-invalid={Boolean(errors.password)}
                  {...register('password')}
                />
                {errors.password && (
                  <p className="text-xs text-destructive">{errors.password.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <div className="flex items-start gap-2.5 pt-1">
                  <input
                    id="acceptedTerms"
                    type="checkbox"
                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-primary"
                    aria-invalid={Boolean(errors.acceptedTerms)}
                    {...register('acceptedTerms')}
                  />
                  <Label
                    htmlFor="acceptedTerms"
                    className="text-xs leading-relaxed font-normal text-muted-foreground"
                  >
                    Li e concordo com os{' '}
                    <Link to="/termos" className="underline underline-offset-2 text-foreground hover:text-primary">
                      Termos de Uso
                    </Link>{' '}
                    e a{' '}
                    <Link to="/privacidade" className="underline underline-offset-2 text-foreground hover:text-primary">
                      Política de Privacidade (LGPD)
                    </Link>
                    .
                  </Label>
                </div>
                {errors.acceptedTerms && (
                  <p className="text-xs text-destructive">{errors.acceptedTerms.message}</p>
                )}
              </div>
              <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Criando…' : 'Criar conta'}
              </Button>
              <p className="pt-1 text-center text-sm text-muted-foreground">
                Já tem conta?{' '}
                <Link to="/login" className="font-medium text-primary underline underline-offset-4">
                  Entrar
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
