import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShieldAlert, Sparkles, Sprout, ShieldCheck, ArrowRight, UserPlus } from 'lucide-react';
import GlassCard from '../components/GlassCard';

export default function LandingPage() {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const getDashboardPath = (role) => {
    switch (role) {
      case 'donor': return '/donor-dashboard';
      case 'ngo': return '/ngo-dashboard';
      case 'delivery': return '/delivery-dashboard';
      case 'customer': return '/customer-marketplace';
      default: return '/auth';
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-73px)] pb-12">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-brand-indigo/10 rounded-full blur-3xl -z-10 animate-pulse"></div>
      <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-brand-emerald/5 rounded-full blur-3xl -z-10 animate-pulse delay-700"></div>

      {/* Hero Section */}
      <section className="px-6 md:px-12 pt-16 md:pt-24 max-w-6xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-brand-indigo/30 bg-brand-indigo/10 text-xs font-semibold text-brand-indigo uppercase tracking-wider mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          AI-Powered Redistribution
        </div>
        
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6">
          Divert Surplus Food to <br />
          <span className="bg-gradient-to-r from-brand-emerald via-teal-400 to-brand-indigo bg-clip-text text-transparent">
            Communities in Need
          </span>
        </h1>
        
        <p className="text-base md:text-xl text-gray-300 max-w-2xl mx-auto mb-10 leading-relaxed font-sans font-light">
          ResQMeal uses Gemini Vision & Allocation Agents to instantly analyze leftover food, pair it with local NGOs, coordinate routes, and prevent waste.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          {token ? (
            <Link 
              to={getDashboardPath(user.role)}
              className="group bg-brand-indigo hover:bg-brand-indigo/90 text-white font-medium px-8 py-3.5 rounded-xl flex items-center gap-2 transition-all duration-300 shadow-lg shadow-brand-indigo/25 hover:shadow-brand-indigo/40"
            >
              Go to Dashboard
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          ) : (
            <>
              <Link 
                to="/auth?mode=register" 
                className="group bg-brand-emerald hover:bg-brand-emerald/90 text-white font-semibold px-8 py-3.5 rounded-xl flex items-center gap-2 transition-all duration-300 shadow-lg shadow-brand-emerald/25 hover:shadow-brand-emerald/40"
              >
                Get Started
                <UserPlus className="w-4 h-4" />
              </Link>
              <Link 
                to="/auth" 
                className="bg-gray-800/80 hover:bg-gray-800 text-gray-300 font-semibold px-8 py-3.5 rounded-xl border border-brand-border hover:border-gray-600 transition-all duration-200"
              >
                Log In
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Statistics Cards */}
      <section className="px-6 md:px-12 mt-20 max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard className="text-center">
          <div className="text-4xl font-extrabold text-brand-emerald mb-2">1.3B Tons</div>
          <h3 className="font-semibold text-lg text-white mb-1">Global Food Waste</h3>
          <p className="text-sm text-gray-400">Roughly 1/3 of all food produced goes directly into landfills annually, emitting greenhouse gases.</p>
        </GlassCard>
        <GlassCard className="text-center">
          <div className="text-4xl font-extrabold text-brand-indigo mb-2">800M+</div>
          <h3 className="font-semibold text-lg text-white mb-1">People Insecure</h3>
          <p className="text-sm text-gray-400">Over eight hundred million individuals globally suffer from undernourishment, despite food abundance.</p>
        </GlassCard>
        <GlassCard className="text-center">
          <div className="text-4xl font-extrabold text-brand-violet mb-2">&lt; 1 Hour</div>
          <h3 className="font-semibold text-lg text-white mb-1">Redistribution Time</h3>
          <p className="text-sm text-gray-400">Our real-time allocation and route matching helps divert fresh meals to tables inside sixty minutes.</p>
        </GlassCard>
      </section>

      {/* How it Works Section */}
      <section className="px-6 md:px-12 mt-24 max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-12 text-white">How ResQMeal Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
          
          <div className="flex flex-col items-center text-center">
            <div className="bg-brand-emerald/10 border border-brand-emerald/30 p-4 rounded-full text-brand-emerald mb-4">
              <Sprout className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-white mb-2">1. Donate Food</h4>
            <p className="text-xs text-gray-400 px-4">Donors take a photo of leftover food and submit coordinates. The platform tracks availability.</p>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="bg-brand-indigo/10 border border-brand-indigo/30 p-4 rounded-full text-brand-indigo mb-4">
              <Sparkles className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-white mb-2">2. AI Image Vision</h4>
            <p className="text-xs text-gray-400 px-4">Gemini Vision estimates meals, predicts freshness, and gauges expiration times instantly.</p>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="bg-brand-violet/10 border border-brand-violet/30 p-4 rounded-full text-brand-violet mb-4">
              <Heart className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-white mb-2">3. NGO Match & Dispatch</h4>
            <p className="text-xs text-gray-400 px-4">System alerts local NGOs and dispatches delivery riders. Straightforward pickup and drop routing maps load.</p>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="bg-brand-amber/10 border border-brand-amber/30 p-4 rounded-full text-brand-amber mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-white mb-2">4. Zero Waste Marketplace</h4>
            <p className="text-xs text-gray-400 px-4">Unclaimed items go to the Special Meal Marketplace where community customers checkout cheap meals.</p>
          </div>
          
        </div>
      </section>
    </div>
  );
}
