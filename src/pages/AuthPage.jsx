import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MapPin, KeyRound, Mail, User, Phone, Briefcase, AlertCircle, CheckCircle } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

export default function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isRegister, setIsRegister] = useState(false);
  
  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('donor');
  
  // Geolocation fields
  const [latitude, setLatitude] = useState(12.9715);
  const [longitude, setLongitude] = useState(77.5946);
  const [address, setAddress] = useState('M.G. Road, Bengaluru');
  const [locLoading, setLocLoading] = useState(false);
  
  // Feedback states
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const mode = searchParams.get('mode');
    setIsRegister(mode === 'register');
    setError('');
    setSuccess('');
  }, [searchParams]);

  const handleGrabLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }

    setLocLoading(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(Number(position.coords.latitude.toFixed(6)));
        setLongitude(Number(position.coords.longitude.toFixed(6)));
        setAddress(`Coordinates: ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`);
        setLocLoading(false);
        setSuccess('Coordinates grabbed successfully from browser!');
        setTimeout(() => setSuccess(''), 3000);
      },
      (err) => {
        console.error(err);
        setLocLoading(false);
        setError('Failed to fetch location. Please allow location permissions.');
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email || !password) {
      setError('Email and password are required');
      return;
    }

    try {
      if (isRegister) {
        if (!name || !phone || !address) {
          setError('Please fill in all registration fields');
          return;
        }

        const response = await api.post('/auth/register', {
          name,
          email,
          password,
          role,
          phone,
          location: { latitude, longitude, address }
        });

        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        
        setSuccess('Registration successful! Redirecting...');
        setTimeout(() => {
          navigateByRole(response.data.user.role);
        }, 1500);

      } else {
        const response = await api.post('/auth/login', { email, password });
        
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        
        setSuccess('Login successful! Redirecting...');
        setTimeout(() => {
          navigateByRole(response.data.user.role);
        }, 1000);
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Authentication failed. Please verify credentials.');
    }
  };

  const navigateByRole = (role) => {
    switch (role) {
      case 'donor': navigate('/donor-dashboard'); break;
      case 'ngo': navigate('/ngo-dashboard'); break;
      case 'delivery': navigate('/delivery-dashboard'); break;
      case 'customer': navigate('/customer-marketplace'); break;
      default: navigate('/');
    }
  };

  return (
    <div className="min-h-[calc(100vh-73px)] flex justify-center items-center px-4 py-12 relative">
      <div className="absolute top-1/4 left-1/3 w-64 h-64 bg-brand-indigo/10 rounded-full blur-3xl -z-10 animate-pulse"></div>

      <GlassCard className="w-full max-w-lg shadow-2xl relative">
        <h2 className="text-2xl md:text-3xl font-extrabold text-white text-center mb-2">
          {isRegister ? 'Create an Account' : 'Welcome Back'}
        </h2>
        <p className="text-sm text-gray-400 text-center mb-8">
          {isRegister 
            ? 'Join our network to minimize food waste' 
            : 'Sign in to access your platform dashboard'}
        </p>

        {error && (
          <div className="bg-brand-rose/10 border border-brand-rose/30 text-rose-300 rounded-lg p-3 flex items-center gap-2 mb-6 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div className="bg-brand-emerald/10 border border-brand-emerald/30 text-emerald-300 rounded-lg p-3 flex items-center gap-2 mb-6 text-sm animate-pulse">
            <CheckCircle className="w-4 h-4 shrink-0" />
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {isRegister && (
            <>
              {/* Name */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-300">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                  <input 
                    type="text" 
                    placeholder="Enter name"
                    value={name} 
                    onChange={e => setName(e.target.value)} 
                    className="glass-input pl-10 w-full"
                    required
                  />
                </div>
              </div>

              {/* Phone */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-300">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                  <input 
                    type="tel" 
                    placeholder="+1 555-0100"
                    value={phone} 
                    onChange={e => setPhone(e.target.value)} 
                    className="glass-input pl-10 w-full"
                    required
                  />
                </div>
              </div>

              {/* Role Select */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-300">Choose Profile Role</label>
                <div className="relative">
                  <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                  <select 
                    value={role} 
                    onChange={e => setRole(e.target.value)} 
                    className="glass-input pl-10 w-full appearance-none cursor-pointer text-white bg-slate-900"
                  >
                    <option value="donor">Food Donor (Restaurant / Individual)</option>
                    <option value="ngo">NGO (Charity / Shelter)</option>
                    <option value="delivery">Delivery Partner (Driver / Courier)</option>
                    <option value="customer">Community Customer (Marketplace)</option>
                  </select>
                </div>
              </div>

              {/* Geolocation Section */}
              <div className="p-4 rounded-lg bg-gray-900/60 border border-brand-border space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">Device Location Coordinates</span>
                  <button 
                    type="button"
                    onClick={handleGrabLocation}
                    disabled={locLoading}
                    className="bg-brand-indigo/20 hover:bg-brand-indigo/35 text-brand-indigo text-xs border border-brand-indigo/30 hover:border-brand-indigo/50 font-semibold px-3 py-1.5 rounded-md transition-colors"
                  >
                    {locLoading ? 'Fetching GPS...' : 'Grab Current GPS'}
                  </button>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-gray-500">Latitude</label>
                    <input 
                      type="number" 
                      step="any"
                      value={latitude}
                      onChange={e => setLatitude(Number(e.target.value))}
                      className="glass-input text-xs py-1.5 w-full mt-1" 
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-gray-500">Longitude</label>
                    <input 
                      type="number" 
                      step="any"
                      value={longitude}
                      onChange={e => setLongitude(Number(e.target.value))}
                      className="glass-input text-xs py-1.5 w-full mt-1" 
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-500">Physical Address / Landmark</label>
                  <div className="relative mt-1">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-3.5 h-3.5" />
                    <input 
                      type="text" 
                      placeholder="e.g. Richmond Road, Bengaluru"
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      className="glass-input text-xs pl-8 py-1.5 w-full"
                      required
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-300">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
              <input 
                type="email" 
                placeholder="Enter email"
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                className="glass-input pl-10 w-full"
                required
              />
            </div>
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-300">Security Password</label>
            <div className="relative">
              <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
              <input 
                type="password" 
                placeholder="••••••••"
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                className="glass-input pl-10 w-full"
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="w-full bg-gradient-to-r from-brand-indigo to-brand-violet hover:from-brand-indigo/90 hover:to-brand-violet/90 text-white font-semibold py-3 rounded-lg shadow-lg shadow-brand-indigo/25 hover:shadow-brand-indigo/35 transition-all duration-200 mt-2"
          >
            {isRegister ? 'Complete Sign Up' : 'Access Account'}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-brand-border text-center">
          <p className="text-sm text-gray-400">
            {isRegister ? 'Already have a profile?' : 'New to ResQMeal?'}
            <button 
              onClick={() => {
                setIsRegister(!isRegister);
                setError('');
                setSuccess('');
              }}
              className="text-brand-indigo hover:text-brand-indigo/80 font-bold ml-1 transition-colors focus:outline-none"
            >
              {isRegister ? 'Log In' : 'Register Profile'}
            </button>
          </p>
        </div>
      </GlassCard>
    </div>
  );
}
