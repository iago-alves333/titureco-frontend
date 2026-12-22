import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  getConsent,
  hasConsentDecision,
  OPEN_COOKIE_SETTINGS_EVENT,
  saveConsent,
} from '@/lib/consent';

export default function CookieConsentBanner() {
  const [showBanner, setShowBanner] = useState(() => !hasConsentDecision());
  const [showModal, setShowModal] = useState(false);
  const [preferencesEnabled, setPreferencesEnabled] = useState(
    () => getConsent()?.preferences ?? false,
  );

  useEffect(() => {
    function handleOpen() {
      setPreferencesEnabled(getConsent()?.preferences ?? false);
      setShowModal(true);
    }
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpen);
  }, []);

  function handleSave(allowPreferences: boolean) {
    saveConsent(allowPreferences);
    setPreferencesEnabled(allowPreferences);
    setShowBanner(false);
    setShowModal(false);
  }

  return (
    <>
      {showBanner && !showModal && (
        <section
          aria-label="Preferências de cookies e armazenamento local"
          className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 backdrop-blur-sm shadow-lg"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 sm:px-6 py-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1 text-sm text-foreground">
              <p className="font-medium">Cookies e armazenamento local</p>
              <p className="text-xs text-muted-foreground max-w-2xl">
                Usamos armazenamento estritamente necessário para autenticação e tema. Nenhum cookie de
                anúncio ou rastreamento de terceiros é carregado. Veja os detalhes em{' '}
                <Link to="/cookies" className="underline underline-offset-2 hover:text-primary">
                  Política de Cookies
                </Link>{' '}
                e{' '}
                <Link to="/privacidade" className="underline underline-offset-2 hover:text-primary">
                  Privacidade
                </Link>
                .
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 px-3.5"
                onClick={() => handleSave(false)}
              >
                Usar apenas essenciais
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-9 px-3.5"
                onClick={() => handleSave(true)}
              >
                Aceitar opcionais
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 px-3 text-muted-foreground"
                onClick={() => setShowModal(true)}
              >
                Personalizar
              </Button>
            </div>
          </div>
        </section>
      )}

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl font-normal">
              Preferências de cookies
            </DialogTitle>
            <DialogDescription>
              Você pode revisar ou revogar seu consentimento a qualquer momento (LGPD, Art. 8º, §5º).
            </DialogDescription>
          </DialogHeader>

          <div className="divide-y divide-border/70 py-2">
            <div className="flex items-start justify-between gap-4 py-3 first:pt-0">
              <div className="space-y-0.5">
                <Label htmlFor="cookie-essential" className="text-sm font-medium text-foreground">
                  Estritamente necessários
                </Label>
                <p className="text-xs text-muted-foreground">
                  Sessão (`accessToken`, `refreshToken`), tema (`theme`) e registro desta escolha
                  (`titureco_consent_v1`). Sempre ativos.
                </p>
              </div>
              <input
                id="cookie-essential"
                type="checkbox"
                role="switch"
                checked
                disabled
                aria-checked="true"
                className="mt-0.5 h-5 w-5 shrink-0 accent-primary opacity-60"
              />
            </div>

            <div className="flex items-start justify-between gap-4 py-3 last:pb-0">
              <div className="space-y-0.5">
                <Label htmlFor="cookie-preferences" className="text-sm font-medium text-foreground">
                  Preferências de experiência
                </Label>
                <p className="text-xs text-muted-foreground">
                  Lembra localmente o último raio de busca escolhido no mapa em `/nearby`
                  (`titureco_nearby_radius`). Desativado por padrão.
                </p>
              </div>
              <input
                id="cookie-preferences"
                type="checkbox"
                role="switch"
                checked={preferencesEnabled}
                aria-checked={preferencesEnabled}
                onChange={(e) => setPreferencesEnabled(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-primary"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleSave(false)}
            >
              Usar apenas essenciais
            </Button>
            <Button
              type="button"
              onClick={() => handleSave(preferencesEnabled)}
            >
              Salvar preferências
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
