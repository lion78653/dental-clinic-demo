import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useClinic } from '../../context/ClinicContext';
import { Lock, Mail, ArrowRight, ShieldCheck, Sparkles, Key } from 'lucide-react';

export const AdminLogin = () => {
  const { clinicInfo } = useClinic();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/admin/dashboard');
    } catch (err) {
      const msg = err.response?.data?.detail || 'Invalid email or password. Please try again.';
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setLoading(false);
    }
  };

  const handleDemoPrefill = () => {
    setEmail('admin@yourclinic.com');
    setPassword('Admin@Clinic2026!');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12" data-testid="admin-login-page">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 sm:p-10 border border-[#E8E4DA] shadow-xl space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#4A6B5D] text-white flex items-center justify-center font-serif text-2xl font-bold mx-auto shadow-md">
                        {clinicInfo?.name ? clinicInfo.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : 'YC'}
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#1F2937]">Clinic Staff Portal</h1>
          <p className="text-xs text-[#6B7280]">
                        {clinicInfo?.name || 'Your Clinic'} Admin
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B] text-xs font-semibold" data-testid="login-error-alert">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4" data-testid="admin-login-form">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#374151]">
              Staff Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                data-testid="admin-email-input"
                placeholder="admin@yourclinic.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#FAF8F4] border border-[#D5CFBF] pl-10 pr-4 py-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#4A6B5D]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#374151]">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                data-testid="admin-password-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#FAF8F4] border border-[#D5CFBF] pl-10 pr-4 py-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#4A6B5D]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            data-testid="admin-login-btn"
            className="w-full bg-[#4A6B5D] hover:bg-[#3B574B] text-white py-3.5 rounded-xl font-bold text-sm shadow transition-all flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <span>Sign In to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Demo Fast Fill Pill */}
        <div className="pt-4 border-t border-[#E8E4DA] text-center space-y-2">
          <p className="text-[11px] text-[#6B7280]">Demo Presentation Convenience:</p>
          <button
            type="button"
            data-testid="demo-prefill-btn"
            onClick={handleDemoPrefill}
            className="inline-flex items-center gap-1.5 bg-[#E8EFEA] hover:bg-[#D7E6DD] text-[#2F5243] px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
          >
            <Key className="w-3.5 h-3.5" />
            <span>Auto-fill Demo Admin Credentials</span>
          </button>
        </div>

        <div className="text-center">
          <Link to="/" className="text-xs text-[#6B7280] hover:text-[#1F2937] hover:underline">
            ← Back to Public Website
          </Link>
        </div>

      </div>
    </div>
  );
};
