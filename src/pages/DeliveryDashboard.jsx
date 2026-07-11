import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, User, MapPin, Clock, Package, CheckCircle2, Loader2, AlertCircle, Navigation, RefreshCw, PlayCircle } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

const STATUSES = [
  { key: 'Assigned',     label: 'Assigned',     icon: '📋', color: 'text-indigo-400  bg-indigo-500/10  border-indigo-500/30' },
  { key: 'Picked Up',   label: 'Picked Up',    icon: '📦', color: 'text-amber-400   bg-amber-500/10   border-amber-500/30'  },
  { key: 'On The Way',  label: 'On The Way',   icon: '🚚', color: 'text-blue-400    bg-blue-500/10    border-blue-500/30'   },
  { key: 'Reaching NGO',label: 'Reaching NGO', icon: '⏳', color: 'text-violet-400  bg-violet-500/10  border-violet-500/30' },
  { key: 'Delivered',   label: 'Delivered',    icon: '✅', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
];

function getStatusBadge(status) {
  const found = STATUSES.find(s => s.key === status);
  return found
    ? found
    : { key: status, label: status, icon: '📋', color: 'text-gray-400 bg-gray-500/10 border-gray-500/30' };
}

function getNextStatuses(currentStatus) {
  const idx = STATUSES.findIndex(s => s.key === currentStatus);
  if (idx === -1) return STATUSES.slice(0, 2);
  return STATUSES.slice(idx + 1);
}

export default function DeliveryDashboard() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const res = await api.get('/delivery/tasks');
      setTasks(res.data || []);
      setLoading(false);
    } catch (err) {
      console.error('Fetch delivery tasks error:', err);
      setError('Failed to load deliveries. Please try again.');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
    const interval = setInterval(fetchTasks, 20000);
    return () => clearInterval(interval);
  }, []);

  const handleStatusUpdate = async (donationId, newStatus) => {
    setUpdatingId(donationId + newStatus);
    setSuccessMsg('');
    try {
      await api.put('/delivery/status', { donationId, status: newStatus });
      setSuccessMsg(`Status updated to "${newStatus}" successfully!`);
      // Refresh tasks
      await fetchTasks();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error('Status update error:', err);
      setError('Failed to update status. Please try again.');
      setTimeout(() => setError(''), 3000);
    }
    setUpdatingId(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <Truck className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white">Delivery Dashboard</h1>
            <p className="text-sm text-gray-400">Manage and update all active delivery assignments</p>
          </div>
        </div>
        <button
          onClick={fetchTasks}
          className="flex items-center gap-2 border border-white/10 hover:bg-white/5 text-gray-300 font-semibold px-4 py-2 rounded-xl text-sm transition-all"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-xl p-4 mb-6 flex items-center gap-2 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          {error}
        </div>
      )}
      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-xl p-4 mb-6 flex items-center gap-2 text-sm animate-pulse">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          {successMsg}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center gap-4 py-24 text-gray-400">
          <Loader2 className="w-10 h-10 animate-spin text-emerald-400" />
          <p className="text-sm">Loading deliveries...</p>
        </div>
      ) : tasks.length === 0 ? (
        <GlassCard className="text-center py-20">
          <Truck className="w-14 h-14 text-gray-700 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No Active Deliveries</h3>
          <p className="text-sm text-gray-500">When NGOs accept donations, delivery tasks will appear here automatically.</p>
        </GlassCard>
      ) : (
        <div className="space-y-6">
          <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">{tasks.length} Active Assignment{tasks.length > 1 ? 's' : ''}</p>
          {tasks.map((task) => {
            const badge = getStatusBadge(task.agentStatus || task.status);
            const nextStatuses = getNextStatuses(task.agentStatus || 'Assigned');

            return (
              <GlassCard key={task._id} className="space-y-5 border border-white/5 hover:border-white/10 transition-colors">

                {/* Task Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0 text-xl">
                      🍱
                    </div>
                    <div>
                      <h3 className="font-extrabold text-white text-base">{task.foodName || 'Food Donation'}</h3>
                      <p className="text-xs text-gray-400 mt-0.5">Order ID: <span className="text-gray-300 font-mono">{task._id?.slice(-8)}</span></p>
                    </div>
                  </div>
                  {/* Status Badge */}
                  <span className={`text-xs font-extrabold px-3 py-1.5 rounded-full border shrink-0 ${badge.color}`}>
                    {badge.icon} {badge.label}
                  </span>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-gray-900/50 rounded-xl p-3 border border-white/5">
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider flex items-center gap-1">
                      <User className="w-3 h-3" /> Donor
                    </p>
                    <p className="text-sm font-semibold text-white mt-1 truncate">{task.donorName || '—'}</p>
                  </div>
                  <div className="bg-gray-900/50 rounded-xl p-3 border border-white/5">
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider flex items-center gap-1">
                      <Package className="w-3 h-3" /> NGO / Recipient
                    </p>
                    <p className="text-sm font-semibold text-white mt-1 truncate">{task.ngoName || '—'}</p>
                  </div>
                  <div className="bg-gray-900/50 rounded-xl p-3 border border-white/5">
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider flex items-center gap-1">
                      <Clock className="w-3 h-3" /> ETA
                    </p>
                    <p className="text-sm font-semibold text-amber-400 mt-1">{task.eta || '25 minutes'}</p>
                  </div>
                  <div className="bg-gray-900/50 rounded-xl p-3 border border-white/5">
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Location
                    </p>
                    <p className="text-sm font-semibold text-white mt-1">{task.currentLocation || 'Hyderabad'}</p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/5">
                  <span className="text-[10px] text-gray-600 font-bold uppercase tracking-wider mr-1">Update Status:</span>

                  {nextStatuses.map((s) => (
                    <button
                      key={s.key}
                      onClick={() => handleStatusUpdate(task._id, s.key)}
                      disabled={updatingId === task._id + s.key}
                      className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border transition-all ${s.color} hover:opacity-80 disabled:opacity-50`}
                    >
                      {updatingId === task._id + s.key
                        ? <Loader2 className="w-3 h-3 animate-spin" />
                        : <PlayCircle className="w-3 h-3" />
                      }
                      {s.icon} {s.label}
                    </button>
                  ))}

                  {/* Track Button */}
                  <button
                    onClick={() => navigate(`/delivery/${task._id}`)}
                    className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 transition-all ml-auto"
                  >
                    <Navigation className="w-3 h-3" />
                    View Tracking
                  </button>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
