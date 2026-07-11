import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Heart, Truck, Store, BarChart3, LogOut, ShieldAlert, Sparkles } from 'lucide-react';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const getDashboardPath = (role) => {
    switch (role) {
      case 'donor': return '/donor-dashboard';
      case 'ngo': return '/ngo-dashboard';
      case 'delivery': return '/delivery-dashboard';
      case 'customer': return '/customer-marketplace';
      default: return '/';
    }
  };

  const roleColors = {
    donor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    ngo: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
    delivery: 'bg-violet-500/20 text-violet-300 border-violet-500/30',
    customer: 'bg-amber-500/20 text-amber-300 border-amber-500/30'
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-50 w-full bg-brand-bg/85 backdrop-blur-md border-b border-brand-border py-4 px-6 md:px-12 flex justify-between items-center transition-all duration-300">
      {/* Brand Logo */}
      <Link to="/" className="flex items-center gap-2 group">
        <div className="bg-gradient-to-tr from-brand-emerald to-brand-indigo p-2 rounded-lg group-hover:scale-105 transition-transform">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <span className="text-xl font-bold tracking-wider text-white font-sans">
          ResQ<span className="text-brand-emerald">Meal</span>
        </span>
      </Link>

      {/* Nav Actions */}
      <div className="flex items-center gap-4 md:gap-6">
        {token ? (
          <>
            {/* Dashboard Link */}
            <Link 
              to={getDashboardPath(user.role)}
              className={`text-sm font-medium tracking-wide transition-colors ${
                isActive(getDashboardPath(user.role)) 
                  ? 'text-brand-emerald font-semibold' 
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              Dashboard
            </Link>

            {/* Special Meal Marketplace (always visible for customers, optional reference for others) */}
            {user.role === 'customer' && (
              <Link 
                to="/customer-marketplace"
                className={`flex items-center gap-1 text-sm font-medium transition-colors ${
                  isActive('/customer-marketplace') 
                    ? 'text-brand-amber font-semibold' 
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                <Store className="w-4 h-4" />
                Marketplace
              </Link>
            )}

            {/* Impact Dashboard Link */}
            <Link 
              to="/impact-dashboard"
              className={`flex items-center gap-1 text-sm font-medium transition-colors ${
                isActive('/impact-dashboard') 
                  ? 'text-brand-indigo font-semibold' 
                  : 'text-gray-300 hover:text-white'
                }`}
            >
              <BarChart3 className="w-4 h-4" />
              Impact
            </Link>

            {/* User Profile Badge */}
            <div className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold uppercase tracking-wide ${roleColors[user.role]}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span>
              {user.role} ({user.name?.split(' ')[0]})
            </div>

            {/* Logout Button */}
            <button 
              onClick={handleLogout}
              className="flex items-center gap-1 text-xs md:text-sm text-gray-400 hover:text-brand-rose transition-colors duration-200 border border-brand-border hover:border-brand-rose/40 px-3 py-1.5 rounded-lg"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </>
        ) : (
          <>
            <Link 
              to="/auth" 
              className="text-sm font-medium text-gray-300 hover:text-white"
            >
              Login
            </Link>
            <Link 
              to="/auth?mode=register" 
              className="bg-brand-indigo hover:bg-brand-indigo/90 text-white font-medium text-sm px-4 py-2 rounded-lg transition-all duration-200"
            >
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
