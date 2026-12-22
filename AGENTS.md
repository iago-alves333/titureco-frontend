---
description: Contexto arquitetural, contratos de API, sistema visual, comandos de build/teste e gotchas do frontend React do Titureco Pro.
---

# AGENTS.md — Titureco Pro Frontend (`titureco-frontend`)

> **Padrão de contexto para agentes de IA** (Antigravity, Orchestrator, Codex, Cursor, Copilot).
> Mantenha este arquivo enxuto (< 24 KB) e atualizado sempre que rotas, contratos ou padrões de UI mudarem.

## 1. Visão Geral & Ecossistema Multi-Repo

SPA do **Titureco Pro** para descoberta de passeios (feed + mapa PostGIS), reserva por horário com hold de 15 min, pagamento em sandbox, histórico de reservas, gestão operacional do guia e administração de usuários.

| Repositório | Caminho local | Papel |
| :--- | :--- | :--- |
| **Frontend (este repo)** | `/home/iago/IdeaProjects/titureco-frontend` | React 19 + TypeScript + Vite 8 + Tailwind v4 + TanStack Query v5 + Leaflet (`http://localhost:5173`) |
| **Backend** | `/home/iago/IdeaProjects/backend_atracao_turisticas` | Spring Boot 3.3.2 API (`/api/v1/**`, `http://localhost:8080`) |
| **API Gateway** | `/home/iago/GolandProjects/api_gateway` | Go reverse proxy + rate limit Redis + HMAC |

## 2. Evolução Histórica (Por que o código está assim)

1. **Refatoração de Copy & Design (`unslop` + `design-taste-frontend`):** Paleta *linen-harbour* com suporte completo a tema claro/escuro (`useIsDark` / `.dark`), tipografia `Newsreader` (display) + `Geist` (UI/body), textos diretos sem clichês de IA.
2. **Titureco Pro (Fase 5):** Seleção de horários (`AttractionSlotResponse`), stepper `-`/`+` de quantidade baseado em `remainingSpots`, redirecionamento para checkout com `Idempotency-Key`, tela de retorno (`/reservations/:id/payment-return`), diálogo de histórico (`ReservationHistoryDialog`), KPIs financeiros no painel do guia, gestão de horários (`Slots.tsx`) e lista de participantes (`Participants.tsx`).
3. **Opção A (Strict Slot-Only):** Removido o fallback legado de data/hora livre em `AttractionDetail.tsx`; atrações sem horários abertos exibem estado explícito (e CTA para o guia cadastrar horários).
4. **QA E2E & DevSecOps:** Suíte Playwright local (`tests/e2e/`, gitignored) validando todas as rotas em Desktop/Mobile; pipeline DevSecOps com Gitleaks, Semgrep, `npm audit`, Trivy e GitHub Actions pinadas por SHA.
5. **Privacidade, Cookies & LGPD (Portfólio):** Central de consentimento de `localStorage` sem dark patterns (`CookieConsentBanner`), páginas legais (`/privacidade`, `/termos`, `/cookies`), rodapé institucional (`Footer`), checkbox de aceite versionado em `/register` e autoatendimento LGPD em `/profile` (exportação JSON + anonimização de conta).

## 3. Mapa de Rotas & Arquivos Principais

- **Rotas públicas (`src/App.tsx`, todas com `React.lazy`/`Suspense`):**
  - `/`, `/nearby`, `/attractions/:id`, `/login`, `/register`, `/privacidade`, `/termos`, `/cookies`
- **Rotas autenticadas:**
  - Turista/Admin: `/reservations`, `/reservations/:id/payment-return`
  - Qualquer autenticado: `/profile`
  - Guia/Admin: `/guide/dashboard`, `/guide/map`, `/guide/attractions/:id/slots`, `/guide/attractions/:id/participants`
  - Admin: `/admin/users`
- **Camada de dados & utilitários:**
  - `src/services/api.ts`: instância Axios, interceptor Bearer, fila de refresh token em 401
  - `src/types/api.ts`: contratos TypeScript espelhando DTOs do backend
  - `src/contexts/AuthContext.tsx`: estado de sessão, limpeza do cache TanStack Query no logout
  - `src/lib/utils.ts`: `formatBRL`, `STATUS_LABELS`, `PAYMENT_STATUS_LABELS`, `EVENT_TYPE_LABELS`, `createIdempotencyKey`, `formatRemainingHold`, `getAttractionImage` (usa `Map` sobre `src/data/attraction-images.json`), `redirectToCheckout` (valida protocolo `http:`/`https:`)
  - `src/lib/leaflet.ts`: configuração de ícones Leaflet para Vite + `MarkerClusterGroup`
  - `src/lib/consent.ts`: consentimento de armazenamento local (`titureco_consent_v1`) + opt-in para `titureco_nearby_radius`
  - `src/components/CookieConsentBanner.tsx`: banner/modal sem dark patterns (revogável a qualquer momento)
  - `src/components/Footer.tsx`: links legais e botão para reabrir preferências de cookies

## 4. Comandos de Build, Teste & Verificação

```bash
# Servidor de desenvolvimento (http://localhost:5173)
npm run dev

# Testes unitários e de componentes (Vitest — rodar em src/ para não incluir tests/e2e locais)
npm test -- --run src/

# Linter (Oxlint)
npm run lint

# Type-check + build de produção
npm run build

# Auditoria de dependências de produção (igual ao CI)
npm audit --omit=dev --audit-level=high
```

## 5. Invariantes & Regras Obrigatórias

- **Não quebrar integração com backend:** Preserve endpoints `/api/v1/...`, fila de refresh token em `src/services/api.ts`, `AuthContext`, `ProtectedRoute`, debounce de busca, sincronização de query params na URL e chaves de cache do TanStack Query (sempre escopadas por `user?.id` quando privadas).
- **Contrato de slots:** O campo de vagas disponíveis em `AttractionSlotResponse` é `remainingSpots` (**nunca** `availableSpots`).
- **Redirecionamento seguro:** Sempre use `redirectToCheckout(url, navigate)` de `src/lib/utils.ts` ao redirecionar para `checkoutUrl` (bloqueia `javascript:` e `data:`).
- **Tema claro/escuro:** Todo componente novo ou editado deve manter contraste adequado em light e `.dark` usando tokens semânticos do Tailwind (`bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`).
- **Copy & Domínio:** Textos em `pt-BR` diretos e claros (sem clichês de IA). Preserve rótulos de status (`PENDING_PAYMENT`, `PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`, `EXPIRED`) e a regra de avaliação apenas após reserva concluída.
- **CI / DevSecOps:**
  - Todas as GitHub Actions em `.github/workflows/*.yml` devem estar pinadas por **commit SHA de 40 caracteres**.
  - `.semgrepignore` ignora `scripts/` (gerador de screenshots do README, fora do runtime).
  - `tests/e2e/` e `playwright.config.ts` ficam no `.gitignore` (não commitar artefatos de QA local).
