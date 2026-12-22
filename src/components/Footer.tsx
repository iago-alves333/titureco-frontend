import { Link } from 'react-router-dom';
import { openCookieSettings } from '@/lib/consent';

export default function Footer() {
  return (
    <footer className="border-t border-border/80 bg-card/60">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 sm:px-6 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          Titureco Pro · Projeto de portfólio (UFPB) em ambiente sandbox — dados e pagamentos fictícios.
        </p>
        <nav aria-label="Links legais" className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link to="/privacidade" className="hover:text-foreground transition-colors">
            Privacidade (LGPD)
          </Link>
          <Link to="/termos" className="hover:text-foreground transition-colors">
            Termos de Uso
          </Link>
          <Link to="/cookies" className="hover:text-foreground transition-colors">
            Cookies
          </Link>
          <button
            type="button"
            onClick={openCookieSettings}
            className="cursor-pointer hover:text-foreground transition-colors underline underline-offset-2"
          >
            Preferências de cookies
          </button>
        </nav>
      </div>
    </footer>
  );
}
