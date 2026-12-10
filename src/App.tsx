/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { VerificationBanner } from './components/layout/VerificationBanner';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { HomestaysPage } from './pages/HomestaysPage';
import { HomestayDetailPage } from './pages/HomestayDetailPage';
import { DestinationsPage } from './pages/DestinationsPage';
import { DestinationDetailPage } from './pages/DestinationDetailPage';
import { ExperiencesPage } from './pages/ExperiencesPage';
import { CuisinePage } from './pages/CuisinePage';
import { OurStoryPage } from './pages/OurStoryPage';
import { BecomeHostPage } from './pages/BecomeHostPage';
import { WishlistPage } from './pages/WishlistPage';
import { TravellerDashboardPage } from './pages/TravellerDashboardPage';
import { HostDashboardPage } from './pages/HostDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <div className="min-h-screen flex flex-col bg-[#F9F8F5] text-[#1E2420]">
              <Navbar />
              <VerificationBanner />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/homestays" element={<HomestaysPage />} />
                  <Route path="/homestays/:id" element={<HomestayDetailPage />} />
                  <Route path="/destinations" element={<DestinationsPage />} />
                  <Route path="/destinations/:slug" element={<DestinationDetailPage />} />
                  <Route path="/experiences" element={<ExperiencesPage />} />
                  <Route path="/cuisine" element={<CuisinePage />} />
                  <Route path="/our-story" element={<OurStoryPage />} />
                  <Route path="/become-a-host" element={<BecomeHostPage />} />
                  <Route path="/wishlist" element={<WishlistPage />} />
                  <Route path="/dashboard" element={<TravellerDashboardPage />} />
                  <Route path="/host" element={<HostDashboardPage />} />
                  <Route path="/admin" element={<AdminDashboardPage />} />
                  <Route path="*" element={<HomePage />} />
                </Routes>
              </main>
              <Footer />
            </div>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
