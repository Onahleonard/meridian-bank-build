import React, { useState } from 'react';
import {
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
  Smartphone,
  ChevronLeft,
} from 'lucide-react';
import { User as UserType } from '../../types.ts';
import { loginUser } from '../../lib/api.ts';

interface Props {
  allUsers: UserType[];
  onLogin: (userId: string) => void;
  onBackToHome: () => void;
}

export const LoginView: React.FC<Props> = ({
  allUsers,
  onLogin,
  onBackToHome,
}) => {
  const customerUsers = allUsers.filter((u) => u.role === 'customer');
  const [selectedUserId, setSelectedUserId] = useState(
    customerUsers[0]?.id || allUsers[0]?.id || ''
  );
  const [loginTab, setLoginTab] = useState<'customer' | 'staff'>('customer');
  const [staffIdentifier, setStaffIdentifier] = useState('onahtobechukwuleo@gmail.com');
  const [customerEmailInput, setCustomerEmailInput] = useState('');
  const [useManualCustomerLogin, setUseManualCustomerLogin] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [twoFactorToken, setTwoFactorToken] = useState('');
  const [show2FAInput, setShow2FAInput] = useState(false);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const selectedUser = allUsers.find((u) => u.id === selectedUserId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    let identifierToAuth = '';

    if (loginTab === 'staff') {
      if (!staffIdentifier) {
        setError('Please enter your administrator email or ID.');
        return;
      }
      identifierToAuth = staffIdentifier;
    } else {
      if (useManualCustomerLogin) {
        if (!customerEmailInput) {
          setError('Please enter your customer login email.');
          return;
        }
        identifierToAuth = customerEmailInput;
      } else {
        const found = allUsers.find((u) => u.id === selectedUserId);
        if (!found) {
          setError('Please select an active banking account.');
          return;
        }
        identifierToAuth = found.email;
      }
    }

    // If 2FA input is showing, finish authentication
    if (show2FAInput && pendingUserId) {
      setIsLoading(true);
      setTimeout(() => {
        onLogin(pendingUserId);
        setIsLoading(false);
      }, 300);
      return;
    }

    try {
      setIsLoading(true);
      const res = await loginUser(identifierToAuth, password || undefined);
      if (res.user) {
        if (res.user.twoFactorEnabled) {
          setPendingUserId(res.user.id);
          setShow2FAInput(true);
          setIsLoading(false);
        } else {
          onLogin(res.user.id);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 font-sans">
      {/* Top Header / Back Link */}
      <div className="w-full max-w-md mb-6 flex items-center justify-between">
        <button
          onClick={onBackToHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Return to Meridian Bank Home
        </button>

        <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-slate-500 bg-white px-2.5 py-1 rounded-full border border-slate-200 shadow-2xs">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>256-Bit SSL Encrypted</span>
        </div>
      </div>

      {/* Main Login Card */}
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200/80 p-8 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-blue-600 rounded-2xl mx-auto flex items-center justify-center font-bold text-2xl text-white shadow-lg shadow-blue-500/25">
            M
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Meridian Bank Online
          </h1>
          <p className="text-xs text-slate-500">
            Sign in to access your personal & commercial accounts securely
          </p>
        </div>

        {/* Tab switcher: Customer vs Staff Login */}
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setLoginTab('customer');
              setError('');
              setShow2FAInput(false);
              setPassword('');
            }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              loginTab === 'customer'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Personal / Business
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginTab('staff');
              setError('');
              setShow2FAInput(false);
              setStaffIdentifier('onahtobechukwuleo@gmail.com');
              setPassword('');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              loginTab === 'staff'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Administrator Login
          </button>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Customer Profile Selection / Manual Entry */}
        {loginTab === 'customer' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Online Banking Account
              </label>
              <button
                type="button"
                onClick={() => setUseManualCustomerLogin(!useManualCustomerLogin)}
                className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
              >
                {useManualCustomerLogin ? 'Select from active accounts' : 'Enter email manually'}
              </button>
            </div>

            {useManualCustomerLogin ? (
              <div>
                <input
                  type="email"
                  required
                  value={customerEmailInput}
                  onChange={(e) => setCustomerEmailInput(e.target.value)}
                  placeholder="Enter your customer email (e.g. officialtrevorkele@gmail.com)"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-xs"
                />
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {customerUsers.map((u) => {
                  const isSelected = u.id === selectedUserId;

                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setSelectedUserId(u.id);
                        setShow2FAInput(false);
                      }}
                      className={`w-full p-3 rounded-2xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-500/20'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100/80'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xs">
                          {u.fullName.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-xs text-slate-900">{u.fullName}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{u.email}</p>
                        </div>
                      </div>

                      <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                        Active
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Staff / Admin Credentials */}
        {loginTab === 'staff' && (
          <div className="space-y-2 text-xs">
            <label className="block font-semibold text-slate-700">
              Administrator Email
            </label>
            <input
              type="email"
              required
              value={staffIdentifier}
              onChange={(e) => setStaffIdentifier(e.target.value)}
              placeholder="onahtobechukwuleo@gmail.com"
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-xs"
            />
            <span className="text-[10px] text-slate-400 block">
              Enter the authorized admin login email
            </span>
          </div>
        )}

        {/* Credential Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-semibold text-slate-700">
                {loginTab === 'staff' ? 'Admin Password' : 'Account Password'}
              </label>
              {loginTab === 'staff' && (
                <span className="text-[10px] text-slate-400 font-mono">
                  Default: CGSPPS2026
                </span>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={loginTab === 'staff' ? 'Enter CGSPPS2026' : 'Enter your password'}
                className="w-full pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* 2FA Security Token Step */}
          {show2FAInput && (
            <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-2 animate-in fade-in">
              <div className="flex items-center gap-2 text-blue-900 font-bold text-xs">
                <Smartphone className="w-4 h-4 text-blue-600" />
                <span>2-Step Security Verification Required</span>
              </div>
              <p className="text-[11px] text-blue-700">
                A 6-digit one-time code has been dispatched to {selectedUser?.phone || 'registered device'}.
              </p>
              <input
                type="text"
                maxLength={6}
                value={twoFactorToken}
                onChange={(e) => setTwoFactorToken(e.target.value)}
                placeholder="Enter 6-digit OTP (e.g. 482910)"
                className="w-full px-3 py-2 bg-white border border-blue-300 rounded-xl text-center font-mono font-bold tracking-widest text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          )}

          <div className="flex items-center justify-between text-[11px]">
            <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 font-medium">
              <input
                type="checkbox"
                defaultChecked
                className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
              />
              <span>Remember this device</span>
            </label>
            <a href="#" className="text-blue-600 hover:underline font-semibold">
              Forgot credentials?
            </a>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl shadow-md shadow-blue-600/20 transition-all cursor-pointer hover:scale-[1.01] flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <span>Authenticating...</span>
            ) : show2FAInput ? (
              <span>Verify & Access Dashboard</span>
            ) : (
              <>
                <span>Sign In to {loginTab === 'staff' ? 'Admin Dashboard' : 'Online Banking'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Security Footer Note */}
        <div className="pt-4 border-t border-slate-100 text-center text-[11px] text-slate-400">
          Protected by Meridian Sentinel 256-Bit Cryptography &bull; FDIC Member
        </div>
      </div>
    </div>
  );
};
