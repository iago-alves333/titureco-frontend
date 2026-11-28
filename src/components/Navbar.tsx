import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button, buttonVariants } from '@/components/ui/button';
import { toggleTheme, useIsDark } from '@/lib/theme';
import { cn, ROLE_LABELS } from '@/lib/utils';

interface NavLinkItem {
  to: string;
  label: string;
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const isDark = useIsDark();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links: NavLinkItem[] = [
    { to: '/', label: 'Explorar' },
    { to: '/nearby', label: 'Mapa' },
  ];

  if (user?.role === 'TOURIST' || user?.role === 'ADMIN') {
    links.push({ to: '/reservations', label: 'Minhas Reservas' });
  }
  if (user?.role === 'GUIDE' || user?.role === 'ADMIN') {
    links.push(
      { to: '/guide/dashboard', label: 'Dashboard' },
      { to: '/guide/map', label: 'Mapa do Guia' },
    );
  }
  if (user?.role === 'ADMIN') {
    links.push({ to: '/admin/users', label: 'Admin' });
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="font-heading text-2xl font-medium tracking-tight text-foreground select-none rounded-md px-1 -ml-1 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Titureco
          </Link>

          <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-1">
            {links.map((l) => {
              const active = location.pathname === l.to;
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    buttonVariants({
                      variant: active ? 'secondary' : 'ghost',
                      size: 'default',
                    }),
                    'h-9 px-3 text-sm',
                    active && 'font-medium text-foreground',
                  )}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10 md:size-9"
            onClick={toggleTheme}
            aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
            title={isDark ? 'Modo claro' : 'Modo escuro'}
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>

          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <>
                <Link
                  to="/profile"
                  aria-current={location.pathname === '/profile' ? 'page' : undefined}
                  className={cn(
                    buttonVariants({
                      variant: location.pathname === '/profile' ? 'secondary' : 'ghost',
                      size: 'default',
                    }),
                    'h-9 px-3 text-sm',
                  )}
                >
                  <span>{user.name}</span>
                  <span className="ml-1.5 rounded bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-primary">
                    {ROLE_LABELS[user.role]}
                  </span>
                </Link>
                <Button variant="ghost" size="default" className="h-9 px-3" onClick={logout}>
                  Sair
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className={cn(buttonVariants({ variant: 'ghost', size: 'default' }), 'h-9 px-3.5')}
                >
                  Entrar
                </Link>
                <Link
                  to="/register"
                  className={cn(buttonVariants({ size: 'default' }), 'h-9 px-4')}
                >
                  Criar conta
                </Link>
              </>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 md:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Menu mobile"
          className="md:hidden border-t border-border bg-background px-4 py-3 space-y-1.5"
        >
          {links.map((l) => {
            const active = location.pathname === l.to;
            return (
              <Link
                key={l.to}
                to={l.to}
                aria-current={active ? 'page' : undefined}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  buttonVariants({
                    variant: active ? 'secondary' : 'ghost',
                    size: 'default',
                  }),
                  'h-11 w-full justify-start px-3 text-base',
                )}
              >
                {l.label}
              </Link>
            );
          })}
          <div className="pt-2.5 mt-2 border-t border-border flex flex-col gap-1.5">
            {user ? (
              <>
                <Link
                  to="/profile"
                  aria-current={location.pathname === '/profile' ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    buttonVariants({
                      variant: location.pathname === '/profile' ? 'secondary' : 'ghost',
                      size: 'default',
                    }),
                    'h-11 w-full justify-start px-3 text-base',
                  )}
                >
                  {user.name} · {ROLE_LABELS[user.role]}
                </Link>
                <Button
                  variant="ghost"
                  size="default"
                  className="h-11 w-full justify-start px-3 text-base"
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                >
                  Sair
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    buttonVariants({ variant: 'ghost', size: 'default' }),
                    'h-11 w-full justify-start px-3 text-base',
                  )}
                >
                  Entrar
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className={cn(buttonVariants({ size: 'default' }), 'h-11 w-full justify-center text-base')}
                >
                  Criar conta
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
