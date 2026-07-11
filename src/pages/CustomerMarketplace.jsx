import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, ShoppingCart, Tag, MapPin, AlertCircle, CheckCircle2, Clock, Info, Navigation } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

export default function CustomerMarketplace() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const navigate = useNavigate();
  const [meals, setMeals] = useState([]);
  const [activeMeal, setActiveMeal] = useState(null);
  
  const [loading, setLoading] = useState(true);
  const [buyingId, setBuyingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [trackDonationId, setTrackDonationId] = useState(null);

  const fetchMeals = async () => {
    try {
      setLoading(true);
      const response = await api.get('/special/meals');
      setMeals(response.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load marketplace meals.');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeals();
    // Poll every 30 seconds for new marketplace listings
    const interval = setInterval(fetchMeals, 30000);
    return () => clearInterval(interval);
  }, []);

  const handlePurchase = async (mealId) => {
    setBuyingId(mealId);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const response = await api.post('/special/order', { mealId });
      setSuccessMsg('Order placed successfully! A delivery rider has been dispatched to transport your meal.');
      if (response.data.meal && response.data.meal.foodId) {
        setTrackDonationId(response.data.meal.foodId);
      }
      
      // Filter out purchased meal from available grid
      setMeals(prev => prev.filter(m => m._id !== mealId));
      setActiveMeal(null);
      setBuyingId(null);
      // Removed the auto-clear timeout for success message so they can click track
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Error processing purchase. Please check connection.');
      setBuyingId(null);
    }
  };

  const getFoodTypeColor = (type) => {
    switch (type) {
      case 'Veg': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'Non-Veg': return 'text-rose-400 bg-rose-500/10 border-rose-500/20';
      default: return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Community Marketplace</h1>
          <p className="text-sm text-gray-400 mt-1">Savor chef-prepared surplus meals at highly discounted rates, preventing food waste.</p>
        </div>
        <div className="flex items-center gap-2 bg-brand-amber/15 border border-brand-amber/30 px-4 py-2 rounded-xl text-xs text-brand-amber font-bold uppercase tracking-wider self-start md:self-auto">
          <Store className="w-4 h-4" />
          Nominal Rate Program
        </div>
      </div>

      {errorMsg && (
        <div className="bg-brand-rose/10 border border-brand-rose/30 text-rose-300 rounded-lg p-4 mb-6 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="bg-brand-emerald/10 border border-brand-emerald/30 text-emerald-300 rounded-lg p-4 mb-6 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2 animate-pulse">
            <CheckCircle2 className="w-5 h-5 shrink-0 animate-bounce" />
            {successMsg}
          </div>
          {trackDonationId && (
            <button 
              onClick={() => navigate(`/delivery/${trackDonationId}`)}
              className="bg-brand-amber hover:bg-brand-amber/90 text-white px-4 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all text-xs shadow-md shrink-0"
            >
              <Navigation className="w-3.5 h-3.5" />
              Track Your Order
            </button>
          )}
        </div>
      )}

      {/* Main Grid View */}
      {loading ? (
        <div className="text-center py-20 text-gray-400">Loading marketplace food logs...</div>
      ) : meals.length === 0 ? (
        <GlassCard className="text-center py-16 max-w-lg mx-auto">
          <ShoppingCart className="w-12 h-12 text-brand-amber/40 mx-auto mb-3" />
          <h3 className="text-xl font-bold text-white">Marketplace is Sold Out</h3>
          <p className="text-sm text-gray-400 mt-2 px-6">
            There are no active Special Meals right now. Food listings transition here automatically if unclaimed by local NGOs. Check back soon!
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {meals.map(meal => (
            <GlassCard key={meal._id} className="flex flex-col justify-between h-full border border-brand-border hover:border-brand-amber/35">
              
              {/* Top part: Image and headers */}
              <div className="space-y-4">
                <div className="relative rounded-lg overflow-hidden h-40 border border-brand-border bg-gray-900">
                {/* SURPRISE MEAL: Show mystery image instead of actual food image */}
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gray-950/80">
                    <span className="text-5xl">{meal.foodType === 'Non-Veg' ? '🍖' : meal.foodType === 'Dessert' ? '🍰' : '🥗'}</span>
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Mystery Meal</span>
                  </div>

                  {/* Price Tag */}
                  <div className="absolute top-3 right-3 bg-brand-amber text-slate-950 font-extrabold px-3 py-1 rounded-full text-sm shadow-md flex items-center gap-0.5">
                    <Tag className="w-3.5 h-3.5" />
                    ₹{meal.price}
                  </div>

                  {/* Category Type */}
                  <div className="absolute bottom-3 left-3 flex gap-1.5 items-center">
                    <span className={`text-[10px] uppercase font-bold border px-2.5 py-0.5 rounded backdrop-blur-md ${getFoodTypeColor(meal.foodType)}`}>
                      {meal.foodType}
                    </span>
                    {meal.priorityBadge && (
                      <span className="bg-brand-rose text-white text-[9px] uppercase font-extrabold px-2 py-0.5 rounded shadow">
                        {meal.priorityBadge}
                      </span>
                    )}
                  </div>
                </div>

              <div className="space-y-1">
                  {/* SURPRISE MEAL: Show only category name, hide exact food name */}
                  <h3 className="text-lg font-bold text-white truncate">{meal.surpriseName || '🥗 Surprise Combo'}</h3>
                  {/* HIDDEN: do NOT show restaurantName - it's intentionally null */}
                  <p className="text-xs text-brand-amber/70 italic">🎁 It's a Surprise — Category only!</p>
                  {meal.description && (
                    <p className="text-xs text-gray-400 line-clamp-2 mt-1 italic">
                      "{meal.description}"
                    </p>
                  )}
                </div>

                <div className="text-xs text-gray-300 space-y-2 pt-2 border-t border-brand-border">
                  <div className="flex flex-col gap-1 text-gray-400">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-brand-amber shrink-0" />
                      <span>Expiry: <span className="font-semibold text-white">{meal.expiryTime}</span></span>
                    </div>
                    {meal.expiryWarning && (
                      <span className="text-[10px] text-brand-rose font-bold pl-5">
                        ⚠️ {meal.expiryWarning}
                      </span>
                    )}
                  </div>
                  <div className="flex items-start gap-1.5 text-gray-400">
                    <MapPin className="w-3.5 h-3.5 text-brand-emerald shrink-0 mt-0.5" />
                    {/* Only show area, not exact address */}
                    <span className="truncate">Area: {meal.pickupArea || 'Nearby Location'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-400">
                    <Info className="w-3.5 h-3.5 text-brand-indigo shrink-0" />
                    <span>Freshness: <span className="text-emerald-400 font-semibold">{meal.freshness || 'Fresh'}</span></span>
                  </div>
                </div>
              </div>

              {/* Bottom part: Action controls */}
              <div className="pt-5 mt-4 border-t border-brand-border flex gap-2">
                <button 
                  onClick={() => setActiveMeal(meal)}
                  className="border border-brand-border hover:border-gray-500 text-gray-400 hover:text-white p-2.5 rounded-lg transition-colors"
                  title="View details"
                >
                  <Info className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => handlePurchase(meal._id)}
                  disabled={buyingId === meal._id}
                  className="flex-1 bg-brand-amber hover:bg-brand-amber/90 text-slate-950 font-extrabold py-2.5 rounded-lg flex justify-center items-center gap-1.5 transition-all text-sm shadow-md shadow-brand-amber/10 hover:shadow-brand-amber/20"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {buyingId === meal._id ? 'Ordering...' : 'Order Meal'}
                </button>
              </div>

            </GlassCard>
          ))}
        </div>
      )}

      {/* Details Modal */}
      {activeMeal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex justify-center items-center p-4">
          <GlassCard className="w-full max-w-md border border-brand-amber/30 space-y-5 shadow-2xl relative">
            <div>
              <h3 className="text-xl font-bold text-white">{activeMeal.surpriseName || '🥗 Surprise Combo'}</h3>
              <p className="text-xs text-brand-amber/70 italic mt-0.5">🎁 The exact food will be revealed on delivery!</p>
            </div>

            {activeMeal.description && (
              <div className="text-xs text-gray-300 italic border-l-2 border-brand-amber pl-3 py-1 bg-brand-amber/5 rounded-r">
                "{activeMeal.description}"
              </div>
            )}

            <div className="space-y-3 p-4 rounded-xl bg-gray-950/60 border border-brand-border text-xs text-gray-300">
              <div className="flex justify-between">
                <span>Special Meal Cost Price:</span>
                <span className="font-bold text-brand-amber text-sm">₹{activeMeal.price}</span>
              </div>
              {activeMeal.suggestedPrice && (
                <div className="flex justify-between">
                  <span>AI Suggested Price:</span>
                  <span className="text-gray-400 line-through">₹{activeMeal.suggestedPrice}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Quantity Available:</span>
                <span className="font-bold text-white">{activeMeal.availableQuantity} servings</span>
              </div>
              <div className="flex justify-between">
                <span>Category:</span>
                <span className="font-bold text-white">{activeMeal.foodType}</span>
              </div>
              <div className="flex justify-between">
                <span>Pickup Area:</span>
                <span className="font-bold text-white">{activeMeal.pickupArea || 'Nearby'}</span>
              </div>
              <div className="flex justify-between">
                <span>Freshness:</span>
                <span className="font-bold text-emerald-400">{activeMeal.freshness || 'Fresh'}</span>
              </div>
              <div className="flex justify-between">
                <span>Expiry Remaining:</span>
                <span className="font-bold text-brand-amber">{activeMeal.expiryTime || 'Limited Time'}</span>
              </div>
              {activeMeal.targetAudience && (
                <div className="flex justify-between flex-col gap-0.5">
                  <span className="text-gray-500">Target Audience Match:</span>
                  <span className="font-bold text-emerald-400">{activeMeal.targetAudience}</span>
                </div>
              )}
              {activeMeal.expiryWarning && (
                <div className="flex justify-between flex-col gap-0.5">
                  <span className="text-gray-500">Handling Alert:</span>
                  <span className="font-bold text-brand-rose">{activeMeal.expiryWarning}</span>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button 
                type="button"
                onClick={() => setActiveMeal(null)}
                className="flex-1 border border-brand-border hover:bg-gray-800 text-gray-300 font-semibold py-2.5 rounded-lg transition-colors"
              >
                Close
              </button>
              <button 
                type="button"
                onClick={() => handlePurchase(activeMeal._id)}
                disabled={buyingId === activeMeal._id}
                className="flex-[2] bg-brand-amber hover:bg-brand-amber/90 text-slate-950 font-bold py-2.5 rounded-lg flex justify-center items-center gap-1.5 transition-all shadow-md"
              >
                <ShoppingCart className="w-4 h-4" />
                {buyingId === activeMeal._id ? 'Processing...' : 'Confirm Checkout'}
              </button>
            </div>
          </GlassCard>
        </div>
      )}

    </div>
  );
}
