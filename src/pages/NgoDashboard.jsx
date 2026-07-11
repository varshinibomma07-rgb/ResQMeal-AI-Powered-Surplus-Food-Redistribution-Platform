import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MapPin, Calendar, Clock, Sparkles, Check, X, ShieldAlert, Award, Compass, Navigation } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import LeafletMap from '../components/MapContainer';
import api from '../services/api';

export default function NgoDashboard() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const navigate = useNavigate();
  const [donations, setDonations] = useState([]);
  const [activeDonation, setActiveDonation] = useState(null);
  
  const [loading, setLoading] = useState(true);
  const [acceptingId, setAcceptingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [acceptedDonationId, setAcceptedDonationId] = useState(null);

  // Fetch available donations nearby
  const fetchNearbyDonations = async () => {
    try {
      setLoading(true);
      const response = await api.get('/ngo/nearby');
      setDonations(response.data);
      if (response.data.length > 0) {
        setActiveDonation(response.data[0]); // default active card
      } else {
        setActiveDonation(null);
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load nearby food donations.');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNearbyDonations();
    // Poll every 15 seconds for real-time donation updates
    const interval = setInterval(fetchNearbyDonations, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleAccept = async (donationId) => {
    setAcceptingId(donationId);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const response = await api.post('/ngo/accept', { donationId });
      setSuccessMsg(`Donation accepted! Delivery Partner has been dispatched.`);
      setAcceptedDonationId(donationId);
      
      // Remove accepted donation from screen list
      setDonations(prev => prev.filter(d => d._id !== donationId));
      
      // Auto select next donation
      const remaining = donations.filter(d => d._id !== donationId);
      setActiveDonation(remaining.length > 0 ? remaining[0] : null);
      
      setAcceptingId(null);
      // Not clearing the success message so they can click the track link
    } catch (err) {
      console.error(err);
      setErrorMsg('Error accepting donation. It might have been claimed by another NGO.');
      setAcceptingId(null);
    }
  };

  const handleReject = (donationId) => {
    // Simply filter it out for this local session
    setDonations(prev => prev.filter(d => d._id !== donationId));
    
    const remaining = donations.filter(d => d._id !== donationId);
    setActiveDonation(remaining.length > 0 ? remaining[0] : null);
  };

  const getFoodTypeBadge = (type) => {
    switch (type) {
      case 'Veg': return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      case 'Non-Veg': return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
      case 'Dessert': return 'bg-violet-500/20 text-violet-300 border-violet-500/30';
      default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white">NGO Claims Dashboard</h1>
          <p className="text-sm text-gray-400 mt-1">Claim surplus donations nearby and deploy delivery partners.</p>
        </div>
        <div className="flex items-center gap-2 bg-brand-indigo/10 border border-brand-indigo/30 px-4 py-2 rounded-xl text-xs text-brand-indigo font-bold uppercase tracking-wider self-start md:self-auto">
          <Compass className="w-4 h-4 animate-spin" />
          Location: {user.location?.address?.split(',')[0] || 'Bengaluru Hub'}
        </div>
      </div>

      {errorMsg && (
        <div className="bg-brand-rose/10 border border-brand-rose/30 text-rose-300 rounded-lg p-4 mb-6 text-sm flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="bg-brand-emerald/10 border border-brand-emerald/30 text-emerald-300 rounded-lg p-4 mb-6 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2 animate-pulse">
            <Check className="w-5 h-5 shrink-0" />
            {successMsg}
          </div>
          {acceptedDonationId && (
            <button 
              onClick={() => navigate(`/delivery/${acceptedDonationId}`)}
              className="bg-brand-indigo hover:bg-brand-indigo/90 text-white px-4 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all text-xs shadow-md shrink-0"
            >
              <Navigation className="w-3.5 h-3.5" />
              Track Delivery
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="text-center py-20 text-gray-400">Loading nearby donations...</div>
      ) : donations.length === 0 ? (
        <GlassCard className="text-center py-16 max-w-lg mx-auto">
          <Heart className="w-12 h-12 text-brand-indigo/40 mx-auto mb-3" />
          <h3 className="text-xl font-bold text-white">No Surplus Donations Nearby</h3>
          <p className="text-sm text-gray-400 mt-2 px-6">
            All surplus food in your radius has been successfully allocated. Check back shortly as fresh donations publish.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          
          {/* Left panel: Available donation cards list */}
          <div className="lg:col-span-2 space-y-4 max-h-[700px] overflow-y-auto pr-1">
            <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">Available Food Donations ({donations.length})</h3>
            {donations.map(donation => (
              <GlassCard 
                key={donation._id}
                onClick={() => setActiveDonation(donation)}
                className={`border transition-all relative overflow-hidden ${
                  activeDonation?._id === donation._id 
                    ? 'border-brand-indigo bg-brand-indigo/5 shadow-md shadow-brand-indigo/10' 
                    : 'border-brand-border'
                }`}
              >
                {/* Visual score ribbon */}
                {donation.allocationDetails?.allocationScore && (
                  <div className="absolute top-0 right-0 bg-brand-indigo text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-bl">
                    Match: {donation.allocationDetails.allocationScore}%
                  </div>
                )}

                <div className="flex gap-4">
                  {donation.foodImage ? (
                    <img 
                      src={`http://localhost:5001${donation.foodImage}`} 
                      alt={donation.foodName} 
                      className="w-20 h-20 rounded-lg object-cover border border-brand-border shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-lg bg-gray-900 flex items-center justify-center text-2xl shrink-0 border border-brand-border">
                      🥗
                    </div>
                  )}

                  <div className="space-y-1 min-w-0">
                    <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full border ${getFoodTypeBadge(donation.foodType)}`}>
                      {donation.foodType}
                    </span>
                    <h4 className="font-bold text-white text-sm truncate">{donation.foodName}</h4>
                    <p className="text-xs text-gray-400 font-medium">Quantity: {donation.quantity}</p>
                    <p className="text-[10px] text-gray-500 flex items-center gap-0.5">
                      <MapPin className="w-3 h-3" /> {donation.distance} km away
                    </p>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>

          {/* Right panel: Active Card Detail & Map */}
          {activeDonation && (
            <div className="lg:col-span-3 space-y-6">
              <GlassCard className="space-y-6 border border-brand-border">
                {/* Header details */}
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div>
                    <h3 className="text-2xl font-extrabold text-white">{activeDonation.foodName}</h3>
                    <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-emerald" />
                      Pickup point: {activeDonation.pickupLocation.address}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleReject(activeDonation._id)}
                      className="border border-brand-border hover:border-brand-rose/40 text-gray-400 hover:text-brand-rose p-2.5 rounded-lg transition-colors"
                      title="Hide donation"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleAccept(activeDonation._id)}
                      disabled={acceptingId === activeDonation._id}
                      className="bg-brand-emerald hover:bg-brand-emerald/90 text-white font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all text-sm shadow-md"
                    >
                      {acceptingId === activeDonation._id ? 'Accepting...' : (
                        <>
                          <Check className="w-4 h-4" />
                          Accept Donation
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Grid details */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-gray-950/60 border border-brand-border text-center">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-500">Distance</span>
                    <p className="text-sm font-semibold text-white mt-0.5">{activeDonation.distance} km</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-500">Expiry Time</span>
                    <p className="text-sm font-semibold text-brand-amber mt-0.5 flex items-center justify-center gap-0.5">
                      <Clock className="w-3.5 h-3.5" />
                      {activeDonation.expiryTime}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-500">Servings</span>
                    <p className="text-sm font-semibold text-white mt-0.5">{activeDonation.servings} people</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-500">Food Type</span>
                    <p className="text-sm font-semibold text-white mt-0.5">{activeDonation.foodType}</p>
                  </div>
                </div>

                {/* AI Recommendation details */}
                {activeDonation.allocationDetails && (
                  <div className="bg-brand-indigo/10 border border-brand-indigo/25 rounded-xl p-4 space-y-2">
                    <div className="flex items-center gap-1.5 text-brand-indigo text-xs font-bold uppercase tracking-wider">
                      <Sparkles className="w-4 h-4" />
                      Gemini Allocation Justification
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed font-sans font-light">
                      {activeDonation.allocationDetails.allocationBrief}
                    </p>
                  </div>
                )}

                {/* Routing Map */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Logistical Routing Route</span>
                  <LeafletMap 
                    pickupCoords={activeDonation.pickupLocation}
                    dropCoords={user.location}
                    routePath={activeDonation.allocationDetails?.route || []}
                    height="280px"
                  />
                </div>
              </GlassCard>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
