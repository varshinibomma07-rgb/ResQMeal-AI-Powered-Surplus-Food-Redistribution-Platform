import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { ArrowLeft, Clock, MapPin, Navigation, User, Phone, CheckCircle2 } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import LeafletMap from '../components/MapContainer';
import api from '../services/api';

export default function LiveTracking() {
  const { donationId } = useParams();
  const navigate = useNavigate();
  const [delivery, setDelivery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch initial tracking data
  useEffect(() => {
    const fetchTracking = async () => {
      try {
        const response = await api.get(`/delivery/track/${donationId}`);
        setDelivery(response.data);
      } catch (err) {
        console.error(err);
        setErrorMsg(err.response?.data?.message || 'Failed to fetch tracking data');
      } finally {
        setLoading(false);
      }
    };
    fetchTracking();
  }, [donationId]);

  // Connect to Socket.IO for real-time updates
  useEffect(() => {
    if (!donationId) return;

    // Connect to backend server running on port 5001
    const socket = io('http://localhost:5001');

    socket.on('connect', () => {
      console.log('Connected to real-time tracking');
      socket.emit('joinDelivery', donationId);
    });

    socket.on('locationUpdate', (data) => {
      console.log('Received location update:', data);
      setDelivery((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          driverCurrentLocation: {
            latitude: data.latitude,
            longitude: data.longitude
          },
          route: data.route || prev.route,
          distance: data.distance || prev.distance,
          estimatedTime: data.estimatedTime || prev.estimatedTime,
          status: data.status || prev.status
        };
      });
    });

    socket.on('statusUpdate', (data) => {
      console.log('Received status update:', data);
      setDelivery((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: data.status,
          pickupTime: data.pickupTime || prev.pickupTime,
          dropTime: data.dropTime || prev.dropTime
        };
      });
    });

    return () => {
      socket.emit('leaveDelivery', donationId);
      socket.disconnect();
    };
  }, [donationId]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center text-gray-400">
        <div className="w-10 h-10 border-4 border-brand-violet border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p>Locating delivery agent...</p>
      </div>
    );
  }

  if (errorMsg || !delivery) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center">
        <GlassCard className="max-w-md mx-auto p-8 border border-brand-rose/30">
          <MapPin className="w-12 h-12 text-brand-rose mx-auto mb-4 opacity-50" />
          <h2 className="text-xl font-bold text-white mb-2">Tracking Unavailable</h2>
          <p className="text-gray-400 text-sm mb-6">{errorMsg || 'No active delivery found for this ID.'}</p>
          <button 
            onClick={() => navigate(-1)}
            className="bg-gray-800 hover:bg-gray-700 text-white font-bold py-2 px-6 rounded-lg transition-colors"
          >
            Go Back
          </button>
        </GlassCard>
      </div>
    );
  }

  const getStatusColor = (status) => {
    const s = String(status).toUpperCase();
    if (s === 'DELIVERED') return 'text-brand-emerald';
    if (s === 'IN_TRANSIT') return 'text-brand-amber';
    return 'text-brand-indigo';
  };

  const getStatusText = (status) => {
    const s = String(status).toUpperCase();
    if (s === 'DELIVERED') return 'Delivered';
    if (s === 'IN_TRANSIT') return 'En Route to Dropoff';
    if (s === 'ACCEPTED') return 'Agent Assigned / Heading to Pickup';
    return status;
  };

  const isDelivered = String(delivery.status).toUpperCase() === 'DELIVERED';

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-6 text-sm font-bold"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Info panel */}
        <div className="lg:col-span-1 space-y-4">
          <GlassCard className="border border-brand-border">
            <h1 className="text-2xl font-extrabold text-white mb-1">Live Tracking</h1>
            <p className="text-xs text-gray-400 font-medium">Order ID: {delivery.donationId.substring(0, 8).toUpperCase()}</p>
            
            <div className={`mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${
              isDelivered 
                ? 'bg-brand-emerald/10 border-brand-emerald/30 text-brand-emerald' 
                : 'bg-brand-amber/10 border-brand-amber/30 text-brand-amber animate-pulse'
            }`}>
              {isDelivered ? <CheckCircle2 className="w-4 h-4" /> : <Navigation className="w-4 h-4" />}
              <span className="text-xs font-bold uppercase tracking-wider">{getStatusText(delivery.status)}</span>
            </div>
          </GlassCard>

          <GlassCard className="border border-brand-border space-y-4">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Delivery Details</h3>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-xs">Food/Order</span>
                <span className="text-white font-semibold text-sm">{delivery.foodName}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-xs flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> ETA</span>
                <span className="text-white font-semibold text-sm">{isDelivered ? 'Arrived' : delivery.estimatedTime || 'Calculating...'}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-xs flex items-center gap-1"><Navigation className="w-3.5 h-3.5" /> Distance</span>
                <span className="text-white font-semibold text-sm">{delivery.distance || '--'}</span>
              </div>
            </div>
            
            <div className="border-t border-gray-800 pt-4 mt-4">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Delivery Partner</h3>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-brand-violet/20 flex items-center justify-center text-brand-violet shrink-0 border border-brand-violet/30">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-white font-bold text-sm">{delivery.driverName}</p>
                  {delivery.driverPhone && (
                    <p className="text-xs text-brand-emerald flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3" /> {delivery.driverPhone}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Right Column: Map */}
        <div className="lg:col-span-2">
          <GlassCard className="p-2 border border-brand-border h-full min-h-[500px]">
            <LeafletMap 
              pickupCoords={delivery.pickupLocation}
              dropCoords={delivery.dropLocation}
              driverCoords={delivery.driverCurrentLocation}
              routePath={delivery.route || []}
              height="100%"
            />
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
