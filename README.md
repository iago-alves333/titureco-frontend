# Titureco — Frontend

[![React](https://img.shields.io/badge/React-19.2-blue?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.2-purple?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![TanStack Query](https://img.shields.io/badge/TanStack_Query-v5-ff4154?logo=react-query&logoColor=white)](https://tanstack.com/query)
[![Leaflet](https://img.shields.io/badge/Leaflet-v1.9-green?logo=leaflet&logoColor=white)](https://leafletjs.com/)

Interface web da plataforma **Titureco** para busca de passeios com guias locais por palavra-chave ou raio geoespacial (**PostGIS**), agendamento por data e horário, gestão operacional de participantes e avaliações liberadas após reserva concluída.

![Titureco Hero Banner](docs/screenshots/hero-banner.png)

---

## Sumário

1. [Visão Geral da Arquitetura](#1-visão-geral-da-arquitetura)
2. [Fluxos Principais & Telas](#2-fluxos-principais--telas)
   - [Fluxo 1: Descoberta & Filtros de Busca (Turista)](#fluxo-1-descoberta--filtros-de-busca-turista)
   - [Fluxo 2: Exploração Geoespacial "Mapa por Raio"](#fluxo-2-exploração-geoespacial-mapa-por-raio)
   - [Fluxo 3: Painel Operacional do Guia](#fluxo-3-painel-operacional-do-guia)
   - [Fluxo 4: Gestão de Reservas & Avaliações](#fluxo-4-gestão-de-reservas--avaliações)
   - [Fluxo 5: Administração de Usuários](#fluxo-5-administração-de-usuários)
3. [Destaques de Engenharia](#3-destaques-de-engenharia)
   - [TanStack Query v5 vs. useEffect Manual](#-tanstack-query-v5-vs-useeffect-manual)
   - [Interceptor Axios com Fila Concorrente de Refresh Token](#-interceptor-axios-com-fila-concorrente-de-refresh-token)
   - [Code-Splitting e Otimização do Bundle](#-code-splitting-e-otimização-do-bundle)
   - [Sistema Visual, Acessibilidade (A11y) e Semântica](#-sistema-visual-acessibilidade-a11y-e-semântica)
4. [Estrutura do Projeto](#4-estrutura-do-projeto)
5. [Como Executar Localmente](#5-como-executar-localmente)
6. [Credenciais de Teste](#6-credenciais-de-teste)

---

## 1. Visão Geral da Arquitetura

O frontend é uma **Single Page Application (SPA)** desacoplada com divisão de código por rota (`React.lazy`), cache de servidor gerenciado pelo **TanStack Query**, interface construída com **Base UI / Shadcn + Tailwind CSS v4** (paleta `linen-harbour` em OKLCH nos modos claro e escuro, tipografia **Newsreader** + **Geist Variable**) e mapas interativos via **React Leaflet v5**.

### Diagrama de Camadas da Aplicação

```mermaid
flowchart TD
    subgraph Client["🖥️ Camada do Cliente (Navegador)"]
        UI["UI / Componentes Shadcn + Tailwind v4"]
        Theme["Tema Claro / Escuro (useSyncExternalStore)"]
        Forms["React Hook Form + Validação Zod"]
    end

    subgraph Router["🧭 Roteamento & Divisão de Código"]
        RR["React Router v7"]
        Lazy["React.lazy + Suspense (Code-Splitting)"]
        Guard["ProtectedRoute (RBAC: TOURIST, GUIDE, ADMIN)"]
    end

    subgraph State["⚡ Camada de Estado & Dados"]
        AuthCtx["AuthContext (Sessão, Login, Logout)"]
        RQ["TanStack Query Client (Cache, Invalidação, Infinite Scroll)"]
        LeafletLib["Leaflet v1.9 + MarkerClusterGroup"]
    end

    subgraph Network["🌐 Camada de Comunicação HTTP"]
        Axios["Instância Axios (baseURL, Headers)"]
        ReqInterceptor["Request Interceptor (Bearer JWT)"]
        ResInterceptor["Response Interceptor 401 (Refresh Token Concorrente)"]
    end

    subgraph Backend["⚙️ Backend API (Spring Boot 3.3)"]
        SecFilter["Spring Security + RateLimitFilter (Bucket4j)"]
        REST["Controllers REST (/api/v1/...)"]
        DB[(PostgreSQL 15 + PostGIS)]
        RedisCache[(Redis Cache & JWT Blacklist)]
    end

    UI --> Forms
    UI --> Theme
    UI --> RR
    RR --> Guard
    Guard --> Lazy
    Lazy --> RQ
    Lazy --> LeafletLib
    RQ --> Axios
    AuthCtx --> Axios
    Axios --> ReqInterceptor
    ReqInterceptor --> ResInterceptor
    ResInterceptor <-->|JSON REST| SecFilter
    SecFilter --> REST
    REST --> DB
    REST --> RedisCache
```

---

## 2. Fluxos Principais & Telas

### Fluxo 1: Descoberta & Filtros de Busca (Turista)

A tela inicial combina **busca com debounce** (`350 ms`), ordenação persistida na URL (`?q=&sort=`) e paginação incremental (`useInfiniteQuery`).

![Explorar e Buscar Atrações](docs/screenshots/feed-search.png)

- **Composição do catálogo:** card editorial em destaque para o primeiro passeio quando não há filtro ativo, seguido da grade responsiva de 3 colunas.
- **Filtros e resiliência:** ordenação por nome, menor preço, maior preço ou melhor avaliação; skeletons de carregamento e estado explícito de erro de conexão com botão de nova tentativa.
- **Acessibilidade:** cards envoltos por `<Link>` semânticos, permitindo navegação por teclado e abertura em novas abas.

---

### Fluxo 2: Exploração Geoespacial "Mapa por Raio"

Usa a API de Geolocalização do navegador e consulta os endpoints espaciais **PostGIS** da API (`/api/v1/attractions/nearby`), filtrando distância com `ST_DWithin`.

![Mapa Perto de Mim com Raio e Marcadores](docs/screenshots/nearby-map.png)

- **Controle de alcance:** slider de raio em quilômetros (`1` a `100 km`) com debounce (`300 ms`) para reduzir requisições durante o arraste.
- **Geometria no mapa:** círculo de alcance e marcador `"Você está aqui"` alinhados à paleta azul-porto (`#2c5877`), com popups adaptados aos modos claro e escuro.
- **Clustering:** agrupamento automático de marcadores próximos via `leaflet.markercluster`.
- **Sidebar sincronizada:** ao selecionar um cartão lateral, o mapa centraliza no passeio escolhido (`useMap().flyTo`).

---

### Fluxo 3: Painel Operacional do Guia

Painel para guias acompanharem indicadores de reservas e gerenciarem seus passeios cadastrados.

![Dashboard do Guia com Métricas e Gestão](docs/screenshots/guide-dashboard.png)

- **Indicadores operacionais (KPIs):** faixa única com total de passeios cadastrados, total de reservas, confirmadas/concluídas e nota média geral em algarismos tabulares (`tabular-nums`).
- **Distribuição por status:** barra percentual segmentada por status (`CONFIRMED`, `COMPLETED`, `PENDING`, `CANCELLED`).
- **Ações por passeio:** barra dedicada abaixo de cada card para acessar participantes, editar dados via modal ou excluir o passeio.

---

### Fluxo 4: Gestão de Reservas & Avaliações

Tela para turistas acompanharem passeios agendados, cancelarem reservas futuras e avaliarem passeios concluídos.

![Minhas Reservas do Turista](docs/screenshots/tourist-reservations.png)

- **Filtros por status:** botões para filtragem rápida entre `PENDING`, `CONFIRMED`, `COMPLETED` e `CANCELLED` usando mapa único de rótulos e estilos (`STATUS_LABELS` / `STATUS_BADGE_CLASSES`).
- **Regra de elegibilidade na UI:** o formulário de avaliação só é liberado quando o turista possui uma reserva `COMPLETED` no passeio, espelhando a validação da API.
- **CRUD de avaliações:** nota de 1 a 5 estrelas (com alvos de toque de `44px`), comentário opcional, edição e exclusão da própria avaliação.

---

### Fluxo 5: Administração de Usuários

Rota restrita a administradores (`/admin/users`) para gestão de contas cadastradas.

- **Listagem paginada:** sincronizada com o `PageDTO` da API com controles de página anterior e próxima.
- **Promoção para guia:** promove turistas via `PATCH /api/v1/users/{id}/promote-guide`.
- **Exclusão segura:** exibe a mensagem de conflito (`409 Conflict`) quando a conta possui passeios ou reservas vinculados.

---

## 3. Destaques de Engenharia

### ⚡ TanStack Query v5 vs. useEffect Manual

Anteriormente, 6 páginas mantinham estados manuais de `useEffect`, `useState`, `loading` e `error`, gerando múltiplos re-renders e inconsistências de cache. A migração para **TanStack Query**:
- Centralizou o cache de requisições com `staleTime: 30s`.
- Aplicou invalidação cirúrgica de cache após mutações (`queryClient.invalidateQueries`).
- Eliminou mais de 200 linhas de código repetitivo de data fetching imperativo.

### 🛡️ Interceptor Axios com Fila Concorrente de Refresh Token

O access token possui TTL curto (15 minutos). Quando o token expira, múltiplas requisições paralelas podem falhar simultaneamente com `401 Unauthorized`.

Para evitar múltiplas chamadas concorrentes ao endpoint de refresh, o interceptor implementa um padrão de **Promise Singleton**:

```mermaid
sequenceDiagram
    autonumber
    actor User as Turista
    participant UI as Página Feed / Reservas
    participant Axios as Interceptor Axios
    participant API as Backend (/auth/refresh)

    User->>UI: Dispara requisições simultâneas
    UI->>Axios: Request A + Request B
    Axios->>API: Request A (Token expirado)
    API-->>Axios: 401 Unauthorized
    Note over Axios: refreshPromise == null?<br/>Cria Promise Singleton
    Axios->>API: POST /api/v1/auth/refresh { refreshToken }
    UI->>Axios: Request B recebe 401
    Note over Axios: Enfileira Request B<br/>aguardando mesma refreshPromise
    API-->>Axios: 200 OK { novoAccessToken, novoRefreshToken }
    Note over Axios: Salva novos tokens no localStorage<br/>e reexecuta Request A e B
    Axios->>API: Retry Request A com novo Token
    Axios->>API: Retry Request B com novo Token
    API-->>UI: Respostas 200 OK com dados atualizados
```

Se o `refreshToken` estiver expirado ou revogado no banco (`refresh_tokens`), o interceptor dispara `window.dispatchEvent(new Event('auth:logout'))`, limpando a sessão e o cache do `QueryClient` (`queryClient.clear()`) no `AuthContext` e redirecionando para a tela de login.

---

### 📦 Code-Splitting e Otimização do Bundle

O mapa do Leaflet e seus assets representam mais de 190 KB de código minificado. Com `React.lazy` e `Suspense`, as rotas pesadas só são baixadas quando o usuário navega até elas:

```
dist/assets/index-0rrZLRrV.js              311.45 kB │ gzip: 96.94 kB  (Bundle inicial da SPA)
dist/assets/leaflet-wmXNGrBE.js            193.69 kB │ gzip: 58.51 kB  (Carregado apenas em /nearby, /attractions/:id e /guide/map)
dist/assets/dialog-BSh7cf-Q.js              52.26 kB │ gzip: 17.64 kB  (Carregado sob demanda em modais)
```

O bundle principal caiu de **604 KB em arquivo único** para **311 KB**.

---

### 🎨 Sistema Visual, Acessibilidade (A11y) e Semântica

- **Paleta e tipografia:** tokens OKLCH da paleta `linen-harbour` em [`src/index.css`](src/index.css) para temas claro (`#f3f1ec` / `#2c5877`) e escuro (`.dark`), combinando **Newsreader** nos títulos e **Geist Variable** (`@fontsource-variable/geist`) na interface.
- **Navegação por teclado:** skip-link (`Pular para o conteúdo`) apontando para `<main id="main-content">`, `aria-current="page"` na navbar e uso estrito de `<Link>` em cards e listagens.
- **Controles e toque:** botões móveis, barra de filtros e seletor de estrelas (`aria-label="N de 5 estrelas"` + `aria-pressed`) dimensionados para toque confortável (`44px` nos controles principais).
- **SEO e tema inicial:** `index.html` com `lang="pt-BR"`, `theme-color`, Open Graph tags e aplicação do tema salvo antes do primeiro paint para evitar flash claro (*FOUC*).

---

## 4. Estrutura do Projeto

```
titureco-frontend/
├── docs/
│   └── screenshots/         # Screenshots e mockups dos fluxos para documentação
├── public/
│   ├── favicon.svg          # Ícone da aplicação
│   └── og-image.png         # Imagem de prévia para redes sociais (1200x630)
├── scripts/
│   └── generate_screenshots.py # Script gerador de mockups em alta resolução
├── src/
│   ├── assets/              # Estilos e ícones
│   ├── components/
│   │   ├── ui/              # Componentes base (Button, Card, Dialog, Table, Badge, etc.)
│   │   ├── AttractionCard.tsx  # Card do passeio (variantes padrão e featured + skeletons)
│   │   ├── Navbar.tsx       # Barra de navegação com menu mobile, papéis em pt-BR e dark mode
│   │   ├── ProtectedRoute.tsx # Guardião de rotas com preservação de rota de retorno
│   │   └── ErrorBoundary.tsx # Captura de erros de runtime do React
│   ├── contexts/
│   │   └── AuthContext.tsx  # Sessão do usuário autenticado e limpeza de cache no logout
│   ├── data/
│   │   └── attraction-images.json # Mapeamento estático de fotos por ID de atração
│   ├── lib/
│   │   ├── hooks.ts         # usePageTitle, useDebouncedValue, useMyAttractions (?guideId=)
│   │   ├── leaflet.ts       # Setup de ícones, MarkerClusterGroup e constantes OSM
│   │   ├── theme.ts         # Hook useIsDark e sincronização de tema sem re-render
│   │   ├── utils.ts         # cn, formatBRL, formatPlural, STATUS_LABELS, ROLE_LABELS, getAttractionImage, attractionSchema e getErrorMessage
│   │   └── utils.test.ts    # Testes unitários de utilitários, labels e schemas (Vitest)
│   ├── pages/
│   │   ├── admin/
│   │   │   └── AdminUsers.tsx      # Gestão de usuários (nome, e-mail, role), promoção e exclusão
│   │   ├── guide/
│   │   │   ├── Dashboard.tsx       # Métricas, distribuição de status e ações
│   │   │   ├── MapRegister.tsx     # Cadastro/edição de atração direto no mapa
│   │   │   └── Participants.tsx    # Confirmação e conclusão de reservas
│   │   ├── tourist/
│   │   │   ├── AttractionDetail.tsx # Detalhes, agendamento de passeio e reviews
│   │   │   ├── Feed.tsx            # Feed infinito com busca debounced e ordenação
│   │   │   ├── MyReservations.tsx  # Minhas reservas e cancelamento
│   │   │   ├── MyReservations.test.tsx # Testes de integração da tela de reservas (Vitest + RTL)
│   │   │   └── NearbyMap.tsx       # Mapa de atrações próximas com raio PostGIS
│   │   ├── Login.tsx        # Formulário com React Hook Form + Zod
│   │   ├── Login.test.tsx   # Testes do fluxo de login, redirecionamento por role e erro 429
│   │   ├── Register.tsx     # Cadastro com validação espelhada da API
│   │   ├── Profile.tsx      # Visualização e edição de perfil (nome, e-mail, senha)
│   │   └── NotFound.tsx     # Página 404 personalizada
│   ├── services/
│   │   └── api.ts           # Cliente Axios configurado com fila de Refresh Token
│   ├── types/
│   │   └── api.ts           # Interfaces TypeScript sincronizadas com os DTOs Java
│   ├── App.tsx              # Definição de rotas com lazy loading e Toaster
│   ├── main.tsx             # Bootstrap da aplicação com StrictMode e QueryClient
│   └── index.css            # Variáveis CSS para temas claro e escuro (.dark)
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 5. Como Executar Localmente

### Pré-requisitos
- **Node.js** >= 22.0.0
- **npm** >= 10.0.0
- Backend Titureco rodando em `http://localhost:8080` (consulte o repositório do backend)

### Passo a Passo

1. **Clone o repositório e acesse a pasta:**
   ```bash
   git clone https://github.com/iago-alves333/titureco-frontend.git
   cd titureco-frontend
   ```

2. **Configure as variáveis de ambiente:**
   ```bash
   cp .env.example .env
   ```
   *(O arquivo `.env.example` já aponta para `VITE_API_URL=http://localhost:8080`)*

3. **Instale as dependências:**
   ```bash
   npm install
   ```

4. **Inicie o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```
   A aplicação estará acessível em `http://localhost:5173`.

5. **Executar verificação de tipos e build de produção:**
   ```bash
   npm run build
   ```

6. **Executar testes (Vitest + Testing Library):**
   ```bash
   npm test
   ```

7. **Executar linting (Oxlint):**
   ```bash
   npm run lint
   ```

---

## 6. Credenciais de Teste

Quando o backend é iniciado com o profile `dev` (`--spring.profiles.active=dev`), a migration `V2__Insert_Initial_Data.sql` cria automaticamente as seguintes contas de demonstração:

| Perfil | E-mail | Senha | Acessos |
|---|---|---|---|
| 👑 **Administrador** | `admin@titureco.com` | `senha123` | Painel Admin (`/admin/users`), todas as atrações e reservas |
| 🗺️ **Guia** | `guia1@titureco.com` ou `guia2@titureco.com` | `senha123` | Dashboard (`/guide/dashboard`), cadastro no mapa e participantes |
| 🎒 **Turista** | `turista1@titureco.com` ou `turista2@titureco.com` | `senha123` | Explorar (`/`), mapa próximo (`/nearby`), reservas e avaliações |

> **Nota:** Fora do profile `dev`, o `AdminSeeder` do backend cria o administrador `admin@admin.com` usando a senha definida na variável de ambiente `ADMIN_SEED_PASSWORD`.
