import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { usePageTitle } from '@/lib/hooks';

export default function NotFound() {
  usePageTitle('Página não encontrada');

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-28 text-center space-y-3">
      <p className="font-heading text-6xl font-normal text-primary tabular-nums">404</p>
      <h1 className="font-heading text-2xl sm:text-3xl font-normal text-foreground">
        Página não encontrada
      </h1>
      <p className="text-sm text-muted-foreground pb-3">
        O endereço informado não existe ou foi movido.
      </p>
      <Link to="/" className={cn(buttonVariants({ size: 'default' }), 'h-11 px-5')}>
        Voltar para passeios
      </Link>
    </div>
  );
}
