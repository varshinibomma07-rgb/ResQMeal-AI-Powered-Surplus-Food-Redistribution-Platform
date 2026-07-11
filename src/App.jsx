import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import DonorDashboard from './pages/DonorDashboard';
import NgoDashboard from './pages/NgoDashboard';
import DeliveryDashboard from './pages/DeliveryDashboard';
import CustomerMarketplace from './pages/CustomerMarketplace';
import ImpactDashboard from './pages/ImpactDashboard';
import LiveTracking from './pages/LiveTracking';
import DeliveryTracking from './pages/DeliveryTracking';

// Route Guard Component
function ProtectedRoute({ children, allowedRoles = [] }) {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  if (!token) {
    return <Navigate to="/auth" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    // If authenticated but unauthorized role, redirect to appropriate role dashboard
    switch (user.role) {
      case 'donor': return <Navigate to="/donor-dashboard" replace />;
      case 'ngo': return <Navigate to="/ngo-dashboard" replace />;
      case 'delivery': return <Navigate to="/delivery-dashboard" replace />;
      case 'customer': return <Navigate to="/customer-marketplace" replace />;
      default: return <Navigate to="/" replace />;
    }
  }

  return children;
}

export default function App() {
  return (
    <Router>
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-grow">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />

            {/* Protected Role-Based Routes */}
            <Route 
              path="/donor-dashboard" 
              element={
                <ProtectedRoute allowedRoles={['donor']}>
                  <DonorDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/ngo-dashboard" 
              element={
                <ProtectedRoute allowedRoles={['ngo']}>
                  <NgoDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/delivery-dashboard" 
              element={
                <ProtectedRoute allowedRoles={['delivery']}>
                  <DeliveryDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/customer-marketplace" 
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerMarketplace />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/impact-dashboard" 
              element={
                <ProtectedRoute>
                  <ImpactDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/track/:donationId" 
              element={
                <ProtectedRoute allowedRoles={['donor', 'ngo', 'customer']}>
                  <LiveTracking />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/delivery/:orderId" 
              element={
                <ProtectedRoute>
                  <DeliveryTracking />
                </ProtectedRoute>
              } 
            />

            {/* Fallback route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
