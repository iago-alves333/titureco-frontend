import { lazy, Suspense } from 'react';
import type { ReactNode } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import { useIsDark } from '@/lib/theme';

// Code-split pages (keeps Leaflet & route chunks out of initial bundle)
const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const Feed = lazy(() => import('@/pages/tourist/Feed'));
const NearbyMap = lazy(() => import('@/pages/tourist/NearbyMap'));
const AttractionDetail = lazy(() => import('@/pages/tourist/AttractionDetail'));
const MyReservations = lazy(() => import('@/pages/tourist/MyReservations'));
const PaymentReturn = lazy(() => import('@/pages/tourist/PaymentReturn'));
const Profile = lazy(() => import('@/pages/Profile'));
const GuideDashboard = lazy(() => import('@/pages/guide/Dashboard'));
const GuideParticipants = lazy(() => import('@/pages/guide/Participants'));
const GuideSlots = lazy(() => import('@/pages/guide/Slots'));
const GuideMapRegister = lazy(() => import('@/pages/guide/MapRegister'));
const AdminUsers = lazy(() => import('@/pages/admin/AdminUsers'));
const PrivacyPolicy = lazy(() => import('@/pages/legal/PrivacyPolicy'));
const TermsOfUse = lazy(() => import('@/pages/legal/TermsOfUse'));
const CookiePolicy = lazy(() => import('@/pages/legal/CookiePolicy'));
const NotFound = lazy(() => import('@/pages/NotFound'));

function PageFallback() {
  return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
    </div>
  );
}

function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-md focus:outline-none focus:ring-3 focus:ring-ring/50"
      >
        Pular para o conteúdo
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  const isDark = useIsDark();

  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          richColors
          position="top-right"
          theme={isDark ? 'dark' : 'light'}
        />
        <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* Public (no Layout — full-bleed auth pages) */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Public (with Layout) */}
            <Route path="/" element={<Layout><Feed /></Layout>} />
            <Route path="/nearby" element={<Layout><NearbyMap /></Layout>} />
            <Route path="/attractions/:id" element={<Layout><AttractionDetail /></Layout>} />
            <Route path="/privacidade" element={<Layout><PrivacyPolicy /></Layout>} />
            <Route path="/termos" element={<Layout><TermsOfUse /></Layout>} />
            <Route path="/cookies" element={<Layout><CookiePolicy /></Layout>} />

            {/* Authenticated Tourist / Admin */}
            <Route
              path="/reservations"
              element={
                <ProtectedRoute allowedRoles={['TOURIST', 'ADMIN']}>
                  <Layout><MyReservations /></Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/reservations/:id/payment-return"
              element={
                <ProtectedRoute allowedRoles={['TOURIST', 'ADMIN']}>
                  <Layout><PaymentReturn /></Layout>
                </ProtectedRoute>
              }
            />

            {/* Authenticated Profile (any role) */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute allowedRoles={['TOURIST', 'GUIDE', 'ADMIN']}>
                  <Layout><Profile /></Layout>
                </ProtectedRoute>
              }
            />

            {/* Guide / Admin */}
            <Route
              path="/guide/dashboard"
              element={
                <ProtectedRoute allowedRoles={['GUIDE', 'ADMIN']}>
                  <Layout><GuideDashboard /></Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/guide/map"
              element={
                <ProtectedRoute allowedRoles={['GUIDE', 'ADMIN']}>
                  <Layout><GuideMapRegister /></Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/guide/attractions/:id/participants"
              element={
                <ProtectedRoute allowedRoles={['GUIDE', 'ADMIN']}>
                  <Layout><GuideParticipants /></Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/guide/attractions/:id/slots"
              element={
                <ProtectedRoute allowedRoles={['GUIDE', 'ADMIN']}>
                  <Layout><GuideSlots /></Layout>
                </ProtectedRoute>
              }
            />

            {/* Admin */}
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Layout><AdminUsers /></Layout>
                </ProtectedRoute>
              }
            />

            {/* 404 */}
            <Route path="*" element={<Layout><NotFound /></Layout>} />
          </Routes>
        </Suspense>
        <CookieConsentBanner />
      </AuthProvider>
    </BrowserRouter>
  );
}
