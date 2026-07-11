import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera, MapPin, Sparkles, CheckCircle2, RotateCcw,
  AlertTriangle, ArrowRight, Loader2, Brain, Radio,
  MessageSquare, Trophy, Users, Clock, Zap, ChevronDown, ChevronUp, Navigation
} from 'lucide-react';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

// ─── AI Pipeline Step Indicator ──────────────────────────────────────────────
function PipelineStep({ icon: Icon, label, status }) {
  // status: 'pending' | 'active' | 'done'
  const colors = {
    pending: 'text-gray-600 border-gray-700',
    active:  'text-brand-indigo border-brand-indigo animate-pulse',
    done:    'text-brand-emerald border-brand-emerald'
  };
  return (
    <div className={`flex flex-col items-center gap-1.5`}>
      <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all ${colors[status]}`}>
        {status === 'done'
          ? <CheckCircle2 className="w-5 h-5" />
          : status === 'active'
            ? <Loader2 className="w-5 h-5 animate-spin" />
            : <Icon className="w-5 h-5" />
        }
      </div>
      <span className={`text-[10px] font-bold uppercase tracking-wider text-center ${
        status === 'done' ? 'text-brand-emerald' : status === 'active' ? 'text-brand-indigo' : 'text-gray-600'
      }`}>{label}</span>
    </div>
  );
}

// ─── NGO Match Card ───────────────────────────────────────────────────────────
function NgoMatchCard({ ngo, isBest, rank }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className={`rounded-xl border p-4 transition-all ${
      isBest
        ? 'border-brand-emerald/50 bg-brand-emerald/5 shadow-lg shadow-brand-emerald/10'
        : 'border-brand-border bg-gray-900/40'
    }`}>
      <div className="flex justify-between items-start gap-3">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-sm shrink-0 ${
            isBest ? 'bg-brand-emerald text-white' : 'bg-gray-800 text-gray-400'
          }`}>#{rank}</div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-white text-sm">{ngo.ngoName}</h4>
              {isBest && (
                <span className="bg-brand-emerald/20 text-brand-emerald border border-brand-emerald/30 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase">
                  Best Match
                </span>
              )}
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">{ngo.location?.address}</p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className={`text-lg font-extrabold ${isBest ? 'text-brand-emerald' : 'text-gray-300'}`}>
            {ngo.allocationScore ?? '—'}
          </div>
          <div className="text-[10px] text-gray-500 font-bold">FIT SCORE</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-3 text-center text-xs">
        <div className="bg-gray-950/60 rounded-lg py-1.5">
          <div className="font-bold text-white">{ngo.distance} km</div>
          <div className="text-[10px] text-gray-500">Distance</div>
        </div>
        <div className="bg-gray-950/60 rounded-lg py-1.5">
          <div className="font-bold text-white">{ngo.capacity}</div>
          <div className="text-[10px] text-gray-500">Capacity</div>
        </div>
        <div className="bg-gray-950/60 rounded-lg py-1.5">
          <div className="font-bold text-white">{ngo.contact?.slice(-4) || 'N/A'}</div>
          <div className="text-[10px] text-gray-500">Contact</div>
        </div>
      </div>

      {ngo.matchReason && (
        <div className="mt-3">
          <button
            onClick={() => setExpanded(e => !e)}
            className="flex items-center gap-1 text-[11px] text-brand-indigo font-semibold"
          >
            AI Reason {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          {expanded && (
            <p className="text-[11px] text-gray-400 mt-1.5 leading-relaxed italic">
              "{ngo.matchReason}"
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function DonorDashboard() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const navigate = useNavigate();

  // Steps: 'form' | 'pipeline' | 'result'
  const [step, setStep] = useState('form');

  // Pipeline progress tracking (each stage: pending|active|done)
  const [pipelineStages, setPipelineStages] = useState({
    vision: 'pending', discovery: 'pending', allocation: 'pending', communication: 'pending', saving: 'pending'
  });
  const [pipelineMsg, setPipelineMsg] = useState('');

  // Form fields
  const [foodName, setFoodName]   = useState('');
  const [quantity, setQuantity]   = useState('');
  const [foodType, setFoodType]   = useState('Veg');
  const [prepTime, setPrepTime]   = useState('Today, 12:00 PM');
  const [expiryTime, setExpiryTime] = useState('In 8 hours');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  // GPS
  const [latitude,  setLatitude]  = useState(user.location?.latitude  || 12.9715);
  const [longitude, setLongitude] = useState(user.location?.longitude || 77.5946);
  const [address,   setAddress]   = useState(user.location?.address   || 'Richmond Road, Bengaluru');
  const [gpsLoading, setGpsLoading] = useState(false);

  // Pipeline results
  const [pipelineResult, setPipelineResult] = useState(null);

  const [errorMsg, setErrorMsg] = useState('');

  // ── Helpers ────────────────────────────────────────────────────────────────
  const setStage = (stage, status) =>
    setPipelineStages(prev => ({ ...prev, [stage]: status }));

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) { setImageFile(file); setImagePreview(URL.createObjectURL(file)); }
  };

  const handleGrabGps = () => {
    if (!navigator.geolocation) { setErrorMsg('Geolocation not supported.'); return; }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setAddress(`Location: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        setGpsLoading(false);
      },
      () => { setGpsLoading(false); setErrorMsg('Location denied — using profile default.'); }
    );
  };

  // ── Full AI Pipeline Submission ────────────────────────────────────────────
  const handleSubmitFullPipeline = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!imageFile) { setErrorMsg('Please upload a food photo for AI analysis.'); return; }

    setStep('pipeline');
    setPipelineStages({ vision: 'active', discovery: 'pending', allocation: 'pending', communication: 'pending', saving: 'pending' });

    const formData = new FormData();
    formData.append('foodImage',      imageFile);
    formData.append('foodName',       foodName);
    formData.append('quantity',       quantity);
    formData.append('foodType',       foodType);
    formData.append('preparationTime', prepTime);
    formData.append('expiryTime',     expiryTime);
    formData.append('latitude',       String(latitude));
    formData.append('longitude',      String(longitude));
    formData.append('address',        address);

    // Simulate stage progression alongside the actual request
    const stageTimings = [
      { delay: 800,  stage: 'vision',        next: 'discovery',     msg: '🔍 Vision Agent analyzing food image...' },
      { delay: 2200, stage: 'discovery',     next: 'allocation',    msg: '📡 Need Discovery Agent scanning NGOs...' },
      { delay: 3600, stage: 'allocation',    next: 'communication', msg: '🧠 Allocation Agent ranking best matches...' },
      { delay: 5000, stage: 'communication', next: 'saving',        msg: '💬 Communication Agent drafting messages...' },
      { delay: 6200, stage: 'saving',        next: null,            msg: '💾 Saving donation to database...' },
    ];

    let stageTimers = [];
    stageTimings.forEach(({ delay, stage, next, msg }) => {
      const t = setTimeout(() => {
        setStage(stage, 'done');
        if (next) setStage(next, 'active');
        setPipelineMsg(msg);
      }, delay);
      stageTimers.push(t);
    });

    try {
      const response = await api.post('/food/donate-full', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      stageTimers.forEach(clearTimeout);

      // Mark all done
      setPipelineStages({ vision: 'done', discovery: 'done', allocation: 'done', communication: 'done', saving: 'done' });
      setPipelineMsg('✅ All agents complete!');

      setTimeout(() => {
        setPipelineResult(response.data);
        setStep('result');
      }, 700);

    } catch (err) {
      stageTimers.forEach(clearTimeout);
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Pipeline failed. Please retry.');
      setStep('form');
    }
  };

  const handleReset = () => {
    setStep('form');
    setFoodName(''); setQuantity('');
    setImageFile(null); setImagePreview(null);
    setPipelineResult(null);
    setErrorMsg('');
    setPipelineStages({ vision: 'pending', discovery: 'pending', allocation: 'pending', communication: 'pending', saving: 'pending' });
  };

  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div className="max-w-5xl mx-auto px-6 py-10">

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-white">Food Donation Portal</h1>
        <p className="text-sm text-gray-400 mt-1">Hello, <span className="text-brand-emerald font-semibold">{user.name}</span>. Upload surplus food — our AI handles the rest.</p>
      </div>

      {errorMsg && (
        <div className="bg-red-900/20 border border-red-500/30 text-red-300 rounded-xl p-4 flex items-center gap-2 mb-6 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0" /> {errorMsg}
        </div>
      )}

      {/* ── STEP 1: FORM ───────────────────────────────────────────────────── */}
      {step === 'form' && (
        <form onSubmit={handleSubmitFullPipeline} className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* Left: Image */}
          <div className="md:col-span-1 space-y-3">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">① Food Photo</p>
            <GlassCard className="relative flex flex-col items-center justify-center min-h-[260px] overflow-hidden border-dashed border-2 group cursor-pointer">
              {imagePreview ? (
                <>
                  <img src={imagePreview} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <label className="bg-white text-slate-900 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer">
                      Change Photo
                      <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                    </label>
                  </div>
                </>
              ) : (
                <>
                  <Camera className="w-14 h-14 text-brand-emerald/60 mb-3 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-semibold text-gray-300">Upload Food Image</span>
                  <span className="text-xs text-gray-500 mt-1">JPG · PNG · WebP</span>
                  <label className="absolute inset-0 cursor-pointer">
                    <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                  </label>
                </>
              )}
            </GlassCard>

            {/* Pipeline preview badge */}
            <div className="glass-panel rounded-xl p-3 text-center">
              <p className="text-[10px] text-brand-indigo font-extrabold uppercase tracking-wider mb-1">AI Pipeline</p>
              <div className="flex justify-center gap-1 text-[9px] text-gray-500 flex-wrap">
                {['Vision', 'Discovery', 'Allocation', 'Comms', 'Save'].map(s => (
                  <span key={s} className="bg-gray-800 px-1.5 py-0.5 rounded">{s}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Details */}
          <div className="md:col-span-2 space-y-4">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">② Food Details</p>
            <GlassCard className="space-y-4">

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase">Food Name</label>
                  <input type="text" placeholder="Biryani, Dal Rice, Sandwiches…" value={foodName}
                    onChange={e => setFoodName(e.target.value)} className="glass-input text-sm" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase">Quantity</label>
                  <input type="text" placeholder="5 kg · 20 packs · 3 trays" value={quantity}
                    onChange={e => setQuantity(e.target.value)} className="glass-input text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase">Food Type</label>
                  <select value={foodType} onChange={e => setFoodType(e.target.value)}
                    className="glass-input text-sm text-white bg-slate-900">
                    <option value="Veg">Vegetarian</option>
                    <option value="Non-Veg">Non-Vegetarian</option>
                    <option value="Dessert">Dessert</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase">Prepared At</label>
                  <input type="text" placeholder="Today, 12:00 PM" value={prepTime}
                    onChange={e => setPrepTime(e.target.value)} className="glass-input text-sm" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase">Expires In</label>
                  <input type="text" placeholder="In 6 hours" value={expiryTime}
                    onChange={e => setExpiryTime(e.target.value)} className="glass-input text-sm" />
                </div>
              </div>

              {/* GPS Section */}
              <div className="rounded-lg bg-gray-950/60 border border-brand-border p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">③ Pickup Location</span>
                  <button type="button" onClick={handleGrabGps} disabled={gpsLoading}
                    className="flex items-center gap-1 bg-brand-emerald/10 text-brand-emerald border border-brand-emerald/25 hover:border-brand-emerald/50 text-xs font-bold px-3 py-1.5 rounded-lg transition-all">
                    <MapPin className="w-3.5 h-3.5" />
                    {gpsLoading ? 'Acquiring…' : 'Use My Location'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-gray-500">Latitude</label>
                    <input type="number" step="any" value={latitude} onChange={e => setLatitude(Number(e.target.value))}
                      className="glass-input text-xs py-1.5 mt-1 w-full" />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-gray-500">Longitude</label>
                    <input type="number" step="any" value={longitude} onChange={e => setLongitude(Number(e.target.value))}
                      className="glass-input text-xs py-1.5 mt-1 w-full" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-500">Address</label>
                  <input type="text" value={address} onChange={e => setAddress(e.target.value)}
                    className="glass-input text-xs py-1.5 mt-1 w-full" required />
                </div>
              </div>

              <button type="submit"
                className="w-full bg-gradient-to-r from-brand-emerald to-teal-500 hover:opacity-90 text-white font-extrabold py-3.5 rounded-xl flex justify-center items-center gap-2 transition-all shadow-lg shadow-brand-emerald/20 text-base">
                <Sparkles className="w-5 h-5" />
                Launch AI Pipeline
                <ArrowRight className="w-4 h-4" />
              </button>

            </GlassCard>
          </div>
        </form>
      )}

      {/* ── STEP 2: PIPELINE LOADING ─────────────────────────────────────────── */}
      {step === 'pipeline' && (
        <div className="max-w-2xl mx-auto space-y-10 py-10">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold text-white mb-2">AI Agents Working…</h2>
            <p className="text-gray-400 text-sm">{pipelineMsg || 'Initializing pipeline…'}</p>
          </div>

          {/* Stage Tracker */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex justify-between items-start relative">
              {/* Connecting line */}
              <div className="absolute top-5 left-10 right-10 h-0.5 bg-gray-800 -z-0" />

              <PipelineStep icon={Camera}       label="Vision"      status={pipelineStages.vision} />
              <PipelineStep icon={Radio}        label="Discovery"   status={pipelineStages.discovery} />
              <PipelineStep icon={Brain}        label="Allocation"  status={pipelineStages.allocation} />
              <PipelineStep icon={MessageSquare} label="Comms"      status={pipelineStages.communication} />
              <PipelineStep icon={Zap}          label="Saving"      status={pipelineStages.saving} />
            </div>
          </div>

          {/* Live agent descriptions */}
          <div className="space-y-3 text-sm">
            {[
              { stage: 'vision',        icon: Camera,        label: 'Gemini Vision Agent', desc: 'Analyzing food image — detecting items, freshness, quantity & expiry.' },
              { stage: 'discovery',     icon: Radio,         label: 'Need Discovery Agent', desc: 'Querying NGO database, computing Haversine distances, ranking by proximity.' },
              { stage: 'allocation',    icon: Brain,         label: 'Allocation Agent', desc: 'Scoring capacity fit, expiry urgency, and distance. Selecting optimal receiver.' },
              { stage: 'communication', icon: MessageSquare, label: 'Communication Agent', desc: 'Drafting personalized donor confirmation via Gemini LLM.' },
              { stage: 'saving',        icon: Zap,           label: 'Database Save', desc: 'Persisting donation record with full AI analysis metadata.' },
            ].map(({ stage, icon: Icon, label, desc }) => (
              <div key={stage} className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${
                pipelineStages[stage] === 'done'   ? 'border-brand-emerald/30 bg-brand-emerald/5' :
                pipelineStages[stage] === 'active' ? 'border-brand-indigo/40 bg-brand-indigo/5' :
                'border-brand-border opacity-40'
              }`}>
                <div className={`p-1.5 rounded-lg shrink-0 ${
                  pipelineStages[stage] === 'done' ? 'bg-brand-emerald/10 text-brand-emerald' :
                  pipelineStages[stage] === 'active' ? 'bg-brand-indigo/10 text-brand-indigo' :
                  'bg-gray-800 text-gray-600'
                }`}>
                  {pipelineStages[stage] === 'done' ? <CheckCircle2 className="w-4 h-4" /> :
                   pipelineStages[stage] === 'active' ? <Loader2 className="w-4 h-4 animate-spin" /> :
                   <Icon className="w-4 h-4" />}
                </div>
                <div>
                  <p className="font-bold text-white text-xs">{label}</p>
                  <p className="text-gray-400 text-xs mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── STEP 3: FULL RESULT ──────────────────────────────────────────────── */}
      {step === 'result' && pipelineResult && (
        <div className="space-y-6">

          {/* Success banner */}
          <div className="bg-brand-emerald/10 border border-brand-emerald/30 rounded-2xl p-5 flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-brand-emerald/15 border border-brand-emerald/30 flex items-center justify-center text-brand-emerald shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-white">Donation Submitted Successfully!</h2>
              <p className="text-sm text-gray-300 mt-1">{pipelineResult.donorMessage}</p>
            </div>
          </div>

          {/* 3-column grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Column 1: Vision Analysis */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-brand-indigo" />
                <h3 className="text-xs font-extrabold text-gray-300 uppercase tracking-wider">Vision Analysis</h3>
              </div>
              <GlassCard className="space-y-3 border border-brand-indigo/20">
                {pipelineResult.donation.foodImage && (
                  <img
                    src={`http://localhost:5001${pipelineResult.donation.foodImage}`}
                    alt="Donated food"
                    className="w-full h-40 object-cover rounded-lg border border-brand-border"
                  />
                )}
                <div className="space-y-2.5 text-sm">
                  {[
                    { label: 'Detected Food', value: pipelineResult.visionAnalysis?.foodName || pipelineResult.donation.foodName },
                    { label: 'Quantity',       value: pipelineResult.visionAnalysis?.quantity || pipelineResult.donation.quantity },
                    { label: 'Est. Servings',  value: `${pipelineResult.visionAnalysis?.servings || pipelineResult.donation.servings} people` },
                    { label: 'Freshness',      value: pipelineResult.visionAnalysis?.freshness || 'Good' },
                    { label: 'Expiry Est.',    value: pipelineResult.visionAnalysis?.expiryEstimate || pipelineResult.donation.expiryTime },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between items-center">
                      <span className="text-gray-400 text-xs">{label}</span>
                      <span className="text-white font-semibold text-xs">{value}</span>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>

            {/* Column 2: Allocation result */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-brand-amber" />
                <h3 className="text-xs font-extrabold text-gray-300 uppercase tracking-wider">Allocation Decision</h3>
              </div>

              {pipelineResult.allocation?.bestMatch ? (
                <GlassCard className="space-y-4 border border-brand-amber/20">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-brand-amber/10 border border-brand-amber/30 flex items-center justify-center text-brand-amber shrink-0">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs text-brand-amber font-extrabold uppercase tracking-wider">Selected NGO</p>
                      <h4 className="text-base font-extrabold text-white mt-0.5">
                        {pipelineResult.allocation.bestMatch.ngoName}
                      </h4>
                      <p className="text-[11px] text-gray-400">{pipelineResult.allocation.bestMatch.location?.address}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-center text-xs">
                    <div className="bg-gray-950/60 rounded-lg py-2">
                      <div className="font-extrabold text-brand-amber text-lg">
                        {pipelineResult.allocation.bestMatch.allocationScore}
                      </div>
                      <div className="text-[10px] text-gray-500">Fit Score / 100</div>
                    </div>
                    <div className="bg-gray-950/60 rounded-lg py-2">
                      <div className="font-extrabold text-white text-lg">
                        {pipelineResult.allocation.bestMatch.distance} km
                      </div>
                      <div className="text-[10px] text-gray-500">Distance</div>
                    </div>
                  </div>

                  {pipelineResult.allocation.bestMatch.allocationBrief && (
                    <div className="bg-brand-indigo/10 border border-brand-indigo/20 rounded-xl p-3">
                      <p className="text-[11px] text-brand-indigo font-extrabold uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Gemini Reasoning
                      </p>
                      <p className="text-xs text-gray-300 leading-relaxed italic">
                        "{pipelineResult.allocation.bestMatch.allocationBrief}"
                      </p>
                    </div>
                  )}
                </GlassCard>
              ) : (
                <GlassCard className="text-center py-8 text-gray-400 border border-brand-border">
                  <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No NGOs matched nearby. Donation moved to marketplace queue.</p>
                </GlassCard>
              )}
            </div>

            {/* Column 3: NGO Match Rankings */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-brand-violet" />
                <h3 className="text-xs font-extrabold text-gray-300 uppercase tracking-wider">
                  NGO Rankings ({pipelineResult.ngoMatches?.length || 0})
                </h3>
              </div>
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                {(pipelineResult.ngoMatches || []).map((ngo, idx) => (
                  <NgoMatchCard
                    key={ngo._id || idx}
                    ngo={ngo}
                    rank={idx + 1}
                    isBest={ngo._id?.toString() === pipelineResult.allocation?.bestMatch?._id?.toString()}
                  />
                ))}
                {(!pipelineResult.ngoMatches || pipelineResult.ngoMatches.length === 0) && (
                  <div className="text-center py-10 text-gray-500 text-sm">
                    No NGOs found in the database yet.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-4 pt-4">
            <button onClick={handleReset}
              className="flex items-center gap-2 border border-brand-border hover:bg-gray-800 text-gray-300 font-semibold px-6 py-3 rounded-xl transition-all">
              <RotateCcw className="w-4 h-4" /> Donate More Food
            </button>
            <button 
              onClick={() => navigate(`/delivery/${pipelineResult.donation._id}`)}
              className="flex items-center gap-2 bg-brand-indigo hover:bg-brand-indigo/90 text-white font-semibold px-6 py-3 rounded-xl transition-all shadow-md shadow-brand-indigo/20">
              <Navigation className="w-4 h-4" /> Track Live Delivery
            </button>
          </div>

        </div>
      )}

    </div>
  );
}
