import React, { useState, useEffect } from 'react';
import { Leaf, Award, Users, ShieldAlert, Sparkles, BarChart3, Recycle, CheckSquare } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

export default function ImpactDashboard() {
  const [stats, setStats] = useState({
    totalMealsSaved: 0,
    peopleServed: 0,
    co2Offset: 0.0,
    deliveriesCompleted: 0
  });
  const [summary, setSummary] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchImpactStats = async () => {
    try {
      setLoading(true);
      const response = await api.get('/impact');
      setStats(response.data.stats);
      setSummary(response.data.summary);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load impact stats.');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchImpactStats();
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      
      {/* Page Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white flex items-center gap-2">
            <BarChart3 className="w-8 h-8 text-brand-emerald" />
            Impact & Sustainability
          </h1>
          <p className="text-sm text-gray-400 mt-1">Real-time carbon offset logs and meal rescue metrics.</p>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-brand-rose/10 border border-brand-rose/30 text-rose-300 rounded-lg p-4 mb-6 text-sm flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="text-center py-20 text-gray-400">Aggregating platform impact telemetry...</div>
      ) : (
        <div className="space-y-8">
          
          {/* Main Grid: 4 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* 1. Meals Distributed */}
            <GlassCard className="flex flex-col justify-between p-6 border-l-4 border-l-brand-indigo">
              <div className="flex justify-between items-start">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Meals Rescued</span>
                <div className="p-2 rounded-lg bg-brand-indigo/10 text-brand-indigo">
                  <Recycle className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-3xl font-extrabold text-white">{stats.totalMealsSaved}</div>
                <p className="text-xs text-gray-500 mt-1">Total portions saved from landfill</p>
              </div>
            </GlassCard>

            {/* 2. Carbon Offset */}
            <GlassCard className="flex flex-col justify-between p-6 border-l-4 border-l-brand-emerald">
              <div className="flex justify-between items-start">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">CO2 Prevented</span>
                <div className="p-2 rounded-lg bg-brand-emerald/10 text-brand-emerald">
                  <Leaf className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-3xl font-extrabold text-white">{stats.co2Offset} kg</div>
                <p className="text-xs text-gray-500 mt-1">Greenhouse gas emission avoided</p>
              </div>
            </GlassCard>

            {/* 3. People Helped */}
            <GlassCard className="flex flex-col justify-between p-6 border-l-4 border-l-brand-violet">
              <div className="flex justify-between items-start">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">People Helped</span>
                <div className="p-2 rounded-lg bg-brand-violet/10 text-brand-violet">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-3xl font-extrabold text-white">{stats.peopleServed}</div>
                <p className="text-xs text-gray-500 mt-1">Shelter residents fed</p>
              </div>
            </GlassCard>

            {/* 4. Deliveries Completed */}
            <GlassCard className="flex flex-col justify-between p-6 border-l-4 border-l-brand-amber">
              <div className="flex justify-between items-start">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Dispatches Completed</span>
                <div className="p-2 rounded-lg bg-brand-amber/10 text-brand-amber">
                  <CheckSquare className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-3xl font-extrabold text-white">{stats.deliveriesCompleted}</div>
                <p className="text-xs text-gray-500 mt-1">Logistics routes completed</p>
              </div>
            </GlassCard>

          </div>

          {/* AI Gemini Impact Briefing Card */}
          <GlassCard className="border border-brand-emerald/25 relative overflow-hidden bg-gradient-to-tr from-slate-900/90 to-brand-emerald/5 p-6 md:p-8">
            <div className="absolute top-0 right-0 bg-brand-emerald text-slate-950 text-[10px] font-extrabold px-3 py-1 uppercase tracking-wider rounded-bl">
              AI Sustainability Review
            </div>
            
            <div className="flex items-start gap-4">
              <div className="p-3 bg-brand-emerald/10 border border-brand-emerald/20 rounded-xl text-brand-emerald mt-1 shrink-0 animate-pulse">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-3">
                <h3 className="text-xl font-bold text-white tracking-wide">Gemini Sustainability Brief</h3>
                <p className="text-sm text-gray-200 leading-relaxed font-sans font-light">
                  {summary || "Calculating environmental analytics..."}
                </p>
                <div className="flex items-center gap-2 pt-2 text-[11px] text-gray-400">
                  <Award className="w-4 h-4 text-brand-amber" />
                  <span>Calculations comply with standard food-waste EPA greenhouse conversions (2.5kg CO2e per kg saved).</span>
                </div>
              </div>
            </div>
          </GlassCard>

        </div>
      )}

    </div>
  );
}
