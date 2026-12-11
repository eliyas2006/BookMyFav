import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AdminLayout from './components/AdminLayout';
import AdminRoute from './components/AdminRoute';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ExploreSportsPage from './pages/ExploreSportsPage';
import EventDetailsPage from './pages/EventDetailsPage';
import BookingSummaryPage from './pages/BookingSummaryPage';
import BookingConfirmationPage from './pages/BookingConfirmationPage';
import MyBookingsPage from './pages/MyBookingsPage';
import AuthPage from './pages/AuthPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminEventsPage from './pages/admin/AdminEventsPage';
import AdminVenuesPage from './pages/admin/AdminVenuesPage';
import AdminBookingsPage from './pages/admin/AdminBookingsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function CustomerLayout({ selectedCity, onSelectCity }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#070b14] text-slate-100">
      <Navbar selectedCity={selectedCity} onSelectCity={onSelectCity} />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  const [selectedCity, setSelectedCity] = useState('all');

  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Separate Admin Portal Routes */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="events" element={<AdminEventsPage />} />
            <Route path="venues" element={<AdminVenuesPage />} />
            <Route path="bookings" element={<AdminBookingsPage />} />
            <Route path="users" element={<AdminUsersPage />} />
          </Route>

          {/* Customer-Facing Routes */}
          <Route
            element={
              <CustomerLayout
                selectedCity={selectedCity}
                onSelectCity={setSelectedCity}
              />
            }
          >
            <Route
              path="/"
              element={
                <HomePage
                  selectedCity={selectedCity}
                  onSelectCity={setSelectedCity}
                />
              }
            />
            <Route
              path="/explore"
              element={
                <ExploreSportsPage
                  selectedCity={selectedCity}
                  onSelectCity={setSelectedCity}
                />
              }
            />
            <Route path="/events/:id" element={<EventDetailsPage />} />
            <Route
              path="/booking/summary"
              element={
                <ProtectedRoute>
                  <BookingSummaryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/booking/confirmation/:reference"
              element={
                <ProtectedRoute>
                  <BookingConfirmationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings"
              element={
                <ProtectedRoute>
                  <MyBookingsPage />
                </ProtectedRoute>
              }
            />
            <Route path="/auth" element={<AuthPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
