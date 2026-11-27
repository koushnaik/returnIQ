import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { StaffDashboard } from './pages/StaffDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { MyProducts } from './pages/MyProducts';
import { RegisterProduct } from './pages/RegisterProduct';
import { CatalogueManagement } from './pages/CatalogueManagement';
import { SubmitClaim } from './pages/SubmitClaim';
import { ClaimHistory } from './pages/ClaimHistory';
import { ClaimsManagement } from './pages/ClaimsManagement';
import { MyReturns } from './pages/MyReturns';
import { RequestReturn } from './pages/RequestReturn';
import { ReturnsManagement } from './pages/ReturnsManagement';
import { DisputeManagement } from './pages/DisputeManagement';

const RootRedirect = () => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center text-slate-800">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-500 text-sm font-medium">Loading ReturnIQ...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  if (user.role === 'company_staff') return <Navigate to="/staff/dashboard" replace />;
  return <Navigate to="/customer/dashboard" replace />;
};

const AppLayout = () => {
  const { user, isAuthenticated } = useAuth();

  const getRoleBackgroundColor = () => {
    if (!isAuthenticated || !user) return '#f8fafc'; // Default slate-50
    switch (user.role) {
      case 'customer':
        return '#EAF7F0'; // Light Mint Green
      case 'company_staff':
        return '#F3ECFA'; // Light Lavender Purple
      case 'admin':
        return '#FCF7E3'; // Light Golden Cream
      default:
        return '#f8fafc';
    }
  };

  return (
    <div
      className="min-h-screen text-slate-900 flex flex-col antialiased selection:bg-indigo-100 selection:text-indigo-900"
      style={{ backgroundColor: getRoleBackgroundColor() }}
    >
      <Navbar />
      <main className="flex-1">
        <Routes>
          {/* Home & Auth */}
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Role Dashboards */}
          <Route
            path="/customer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['customer', 'admin']}>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/dashboard"
            element={
              <ProtectedRoute allowedRoles={['company_staff', 'admin']}>
                <StaffDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Milestone 2: Product & Warranty Registration */}
          <Route
            path="/my-products"
            element={
              <ProtectedRoute allowedRoles={['customer', 'admin']}>
                <MyProducts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/register-product"
            element={
              <ProtectedRoute allowedRoles={['customer', 'admin']}>
                <RegisterProduct />
              </ProtectedRoute>
            }
          />
          <Route
            path="/catalogue-management"
            element={
              <ProtectedRoute allowedRoles={['company_staff', 'admin']}>
                <CatalogueManagement />
              </ProtectedRoute>
            }
          />

          {/* Milestone 3: Defect Reporting & Warranty Claim Pipeline */}
          <Route
            path="/claims"
            element={
              <ProtectedRoute allowedRoles={['customer', 'admin']}>
                <ClaimHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/submit-claim"
            element={
              <ProtectedRoute allowedRoles={['customer', 'admin']}>
                <SubmitClaim />
              </ProtectedRoute>
            }
          />
          <Route
            path="/claims-management"
            element={
              <ProtectedRoute allowedRoles={['company_staff', 'admin']}>
                <ClaimsManagement />
              </ProtectedRoute>
            }
          />

          {/* Milestone 4: Returns, Refunds & Dispute Escalation */}
          <Route
            path="/returns"
            element={
              <ProtectedRoute allowedRoles={['customer', 'admin']}>
                <MyReturns />
              </ProtectedRoute>
            }
          />
          <Route
            path="/request-return"
            element={
              <ProtectedRoute allowedRoles={['customer', 'admin']}>
                <RequestReturn />
              </ProtectedRoute>
            }
          />
          <Route
            path="/returns-management"
            element={
              <ProtectedRoute allowedRoles={['company_staff', 'admin']}>
                <ReturnsManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dispute-management"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <DisputeManagement />
              </ProtectedRoute>
            }
          />

          {/* Catch-all 404 */}
          <Route
            path="*"
            element={
              <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-6 space-y-4">
                <h1 className="text-6xl font-black text-indigo-600">404</h1>
                <h2 className="text-2xl font-bold text-slate-900">Page Not Found</h2>
                <p className="text-slate-500 text-sm max-w-sm">
                  The requested route does not exist in ReturnIQ.
                </p>
                <a
                  href="/"
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-colors"
                >
                  Return Home
                </a>
              </div>
            }
          />
        </Routes>
      </main>
    </div>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppLayout />
      </AuthProvider>
    </BrowserRouter>
  );
}
