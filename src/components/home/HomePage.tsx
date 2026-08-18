import React, { useState } from 'react';
import {
  Building2,
  Lock,
  ArrowRight,
  TrendingUp,
  CreditCard,
  Smartphone,
  CheckCircle2,
  Wallet,
  Users,
  Send,
  Sparkles,
  Award,
  Globe,
  Headphones,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react';

interface Props {
  onNavigateToLogin: () => void;
}

export const HomePage: React.FC<Props> = ({
  onNavigateToLogin,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const customerUsers: Array<{ id: string; username: string; fullName: string; email: string }> = [];

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-blue-600 selection:text-white flex flex-col">
      {/* Public Header Navigation */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center font-bold text-xl text-white shadow-md shadow-blue-500/20">
                M
              </div>
              <div>
                <span className="text-xl font-bold tracking-tight text-slate-900 uppercase">
                  MERIDIAN
                </span>
                <span className="text-xs font-semibold text-blue-600 tracking-widest block font-mono -mt-1">
                  BANK N.A.
                </span>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
              <a href="#checking-savings" className="hover:text-blue-600 transition-colors">
                Personal Banking
              </a>
              <a href="#commercial" className="hover:text-blue-600 transition-colors">
                Commercial & Treasury
              </a>
              <a href="#security" className="hover:text-blue-600 transition-colors">
                Security & FDIC
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onNavigateToLogin}
              className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-blue-600 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              onClick={onNavigateToLogin}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-xl shadow-md shadow-blue-600/20 transition-all cursor-pointer hover:scale-[1.02]"
            >
              Online Banking
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer"
              aria-label="Toggle navigation"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <nav className="md:hidden px-4 pb-4 flex flex-col gap-1 text-sm font-semibold text-slate-600">
            <a onClick={() => setMobileMenuOpen(false)} href="#checking-savings" className="py-2 hover:text-blue-600">Personal Banking</a>
            <a onClick={() => setMobileMenuOpen(false)} href="#commercial" className="py-2 hover:text-blue-600">Commercial & Treasury</a>
            <a onClick={() => setMobileMenuOpen(false)} href="#security" className="py-2 hover:text-blue-600">Security & FDIC</a>
          </nav>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 bg-gradient-to-b from-slate-50/80 via-white to-slate-50/50 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Headlines & Call to Actions */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200/60 text-blue-700 text-xs font-bold tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>Next-Generation Digital Retail & Commercial Banking</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.12]">
                Intuitive Banking. <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
                  Precision & Total Security.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                Experience high-yield savings growth, real-time domestic & international wire settlement, zero maintenance fees, and complete peace of mind with full FDIC insurance backing.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  onClick={onNavigateToLogin}
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-600/25 transition-all cursor-pointer hover:scale-[1.02]"
                >
                  <Lock className="w-4 h-4" /> Sign In to Online Banking
                </button>

                <button
                  onClick={onNavigateToLogin}
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm rounded-xl border border-slate-200 shadow-xs transition-all cursor-pointer"
                >
                  <Lock className="w-4 h-4 text-slate-500" /> Secure Sign In
                </button>
              </div>

              {/* Trust Indicators */}
              <div className="pt-6 border-t border-slate-200/80 grid grid-cols-3 gap-4 text-xs font-semibold text-slate-500">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>FDIC Insured to $250K</span>
                </div>
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>256-Bit SSL Encryption</span>
                </div>
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>24/7 Wire Clearing</span>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Digital Card & Live Preview */}
            <div className="lg:col-span-5">
              <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 rounded-3xl p-6 sm:p-8 text-white shadow-2xl border border-slate-800 relative overflow-hidden">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <span className="text-[10px] tracking-widest font-mono text-blue-300 uppercase block">
                      MERIDIAN PRIVATE WEALTH
                    </span>
                    <span className="font-bold text-lg text-white">Premier Checking</span>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center font-bold text-white">
                    M
                  </div>
                </div>

                <div className="space-y-4 my-6">
                  <div className="text-xs text-slate-400 font-mono">TOTAL AVAILABLE BALANCE</div>
                  <div className="text-3xl sm:text-4xl font-extrabold font-mono tracking-tight text-white">
                    $128,450.00 <span className="text-sm font-normal text-blue-300">USD</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-emerald-400 font-mono">
                    <TrendingUp className="w-4 h-4" /> +4.85% APY High-Yield Savings Active
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
                  <div>
                    <span className="block text-[10px] text-slate-500 uppercase">Account Holder</span>
                    <span className="text-slate-200 font-semibold">Meridian Customer</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[10px] text-slate-500 uppercase">Routing Number</span>
                    <span className="text-slate-200 font-semibold">122000496</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Account Types Feature Section */}
      <section id="checking-savings" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Personal & Commercial Banking Products
            </h2>
            <p className="text-sm text-slate-600">
              High-yield returns, zero surprise fees, and instantaneous fund transfers across all linked accounts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Premier Checking */}
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-all space-y-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                <Wallet className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Premier Checking</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Unlimited domestic wire transfers, zero monthly maintenance fees with qualifying balance, and instant debit card provisioning.
              </p>
              <ul className="space-y-2 text-xs text-slate-700 font-medium pt-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> $0 Domestic Wire Transfer Fees
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Instant Debit Card Lock/Unlock
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Real-Time SMS & Email Alerts
                </li>
              </ul>
            </div>

            {/* High-Yield Savings */}
            <div className="bg-gradient-to-b from-blue-50/70 to-indigo-50/30 rounded-2xl p-6 border border-blue-200 shadow-xs hover:shadow-md transition-all space-y-4 relative">
              <div className="absolute top-5 right-5 px-2.5 py-0.5 bg-blue-600 text-white font-mono font-bold text-[10px] rounded-full uppercase">
                4.85% APY
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">High-Yield Savings</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Maximize interest returns on reserve liquidity with compounding daily growth and flexible withdrawal liquidity.
              </p>
              <ul className="space-y-2 text-xs text-slate-700 font-medium pt-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" /> 4.85% Annual Percentage Yield
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" /> Interest Compounded Daily
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" /> Automatic Savings Rules
                </li>
              </ul>
            </div>

            {/* Treasury & Commercial */}
            <div id="commercial" className="bg-slate-50 rounded-2xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-all space-y-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-800 flex items-center justify-center">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Treasury & Commercial</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Dedicated wire clearing desk, high daily transfer limits, multi-beneficiary bulk routing, and corporate treasury management.
              </p>
              <ul className="space-y-2 text-xs text-slate-700 font-medium pt-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Up to $250,000 Daily Limit
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> SWIFT & Fedwire Support
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Priority Account Representative
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Quick-Access Showcase */}
      <section id="quick-access" className="hidden" aria-hidden="true">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-widest text-blue-400 font-mono">
              Online Banking Access
            </span>
            <h2 className="text-3xl font-extrabold text-white tracking-tight">
              Customer Online Banking
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Sign in securely to access Escrow Online Banking.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {customerUsers.map((u) => {
              return (
                <div
                  key={u.id}
                  onClick={onNavigateToLogin}
                  className="p-6 rounded-2xl border bg-slate-800/90 border-slate-700 hover:border-blue-400 transition-all cursor-pointer flex flex-col justify-between space-y-4 hover:scale-[1.02]"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider bg-blue-400/20 text-blue-300 border border-blue-400/30">
                        👤 Customer Account
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">@{u.username}</span>
                    </div>

                    <h4 className="text-lg font-bold text-white">{u.fullName}</h4>
                    <p className="text-xs text-slate-400">{u.email}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-700/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">Click to Login</span>
                    <span className="text-blue-400 font-bold flex items-center gap-1">
                      Open Dashboard <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-400 text-xs py-12 border-t border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white">
                M
              </div>
              <span className="font-bold text-white text-sm">Meridian Bank N.A.</span>
            </div>
            <div className="flex items-center gap-6 text-slate-400 text-xs">
              <span>Routing Number: <strong className="font-mono text-slate-200">122000496</strong></span>
              <span>Swift BIC: <strong className="font-mono text-slate-200">MRDNUS33XXX</strong></span>
              <span>Member FDIC</span>
              <button
                onClick={onNavigateToLogin}
                className="text-slate-600 hover:text-slate-400 transition-colors text-[10px] cursor-pointer"
              >
                Sign In
              </button>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed border-t border-slate-800/80 pt-4">
            © {new Date().getFullYear()} Meridian Bank N.A. All rights reserved. Accounts insured up to $250,000 per depositor by the Federal Deposit Insurance Corporation (FDIC). Equal Housing Lender.
          </p>
        </div>
      </footer>
    </div>
  );
};
