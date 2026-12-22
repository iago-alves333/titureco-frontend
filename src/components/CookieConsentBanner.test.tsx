import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import CookieConsentBanner from './CookieConsentBanner';
import {
  CONSENT_STORAGE_KEY,
  NEARBY_RADIUS_STORAGE_KEY,
  openCookieSettings,
} from '@/lib/consent';

describe('CookieConsentBanner', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders banner on first visit and saves essential-only choice clearing optional keys', async () => {
    const user = userEvent.setup();
    localStorage.setItem(NEARBY_RADIUS_STORAGE_KEY, '25');

    render(
      <MemoryRouter>
        <CookieConsentBanner />
      </MemoryRouter>,
    );

    expect(screen.getByText('Cookies e armazenamento local')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Usar apenas essenciais' }));

    const saved = JSON.parse(localStorage.getItem(CONSENT_STORAGE_KEY) || '{}');
    expect(saved.essential).toBe(true);
    expect(saved.preferences).toBe(false);
    expect(localStorage.getItem(NEARBY_RADIUS_STORAGE_KEY)).toBeNull();
    expect(screen.queryByText('Cookies e armazenamento local')).not.toBeInTheDocument();
  });

  it('saves optional preferences consent and reopens modal via custom event', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <CookieConsentBanner />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Aceitar opcionais' }));
    const saved = JSON.parse(localStorage.getItem(CONSENT_STORAGE_KEY) || '{}');
    expect(saved.preferences).toBe(true);

    openCookieSettings();
    expect(await screen.findByText('Preferências de cookies')).toBeInTheDocument();
  });
});
