export const CONSENT_STORAGE_KEY = 'titureco_consent_v1';
export const NEARBY_RADIUS_STORAGE_KEY = 'titureco_nearby_radius';
export const CONSENT_VERSION = '1.0';
export const OPEN_COOKIE_SETTINGS_EVENT = 'titureco:open-cookie-settings';

export interface CookieConsent {
  version: string;
  essential: true;
  preferences: boolean;
  decidedAt: string;
}

export function getConsent(): CookieConsent | null {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsent>;
    if (typeof parsed.preferences !== 'boolean' || typeof parsed.decidedAt !== 'string') {
      return null;
    }
    return {
      version: parsed.version || CONSENT_VERSION,
      essential: true,
      preferences: parsed.preferences,
      decidedAt: parsed.decidedAt,
    };
  } catch {
    return null;
  }
}

export function hasConsentDecision(): boolean {
  return getConsent() !== null;
}

export function canStorePreferences(): boolean {
  return getConsent()?.preferences === true;
}

export function saveConsent(preferences: boolean): CookieConsent {
  const consent: CookieConsent = {
    version: CONSENT_VERSION,
    essential: true,
    preferences,
    decidedAt: new Date().toISOString(),
  };
  localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
  if (!preferences) {
    localStorage.removeItem(NEARBY_RADIUS_STORAGE_KEY);
  }
  return consent;
}

export function openCookieSettings(): void {
  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
}
