import React, { useState } from 'react';
import { Shield, KeyRound, ArrowRight, X, Smartphone } from 'lucide-react';

interface Props {
  isOpen: boolean;
  generatedCode: string;
  onVerify: (code: string) => void;
  onClose: () => void;
  actionTitle?: string;
  amount?: number;
}

export const OtpModal: React.FC<Props> = ({
  isOpen,
  generatedCode,
  onVerify,
  onClose,
  actionTitle = 'Transfer Authorization',
  amount,
}) => {
  const [inputCode, setInputCode] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCode.trim()) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    if (inputCode.trim() !== generatedCode) {
      setError('Invalid security code. Please check and try again.');
      return;
    }
    onVerify(inputCode.trim());
  };

  const handleAutoFill = () => {
    setInputCode(generatedCode);
    setError('');
  };

  return (
    <div id="otp-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div id="otp-modal-card" className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-600" />
            <span className="font-semibold text-slate-800">Two-Factor Security Verification</span>
          </div>
          <button
            id="otp-close-btn"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="text-center space-y-1.5">
            <div className="inline-flex p-3 rounded-full bg-indigo-50 text-indigo-600 mb-1">
              <Smartphone className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">{actionTitle}</h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              A 6-digit one-time authorization code has been dispatched to your trusted registered device.
            </p>
            {amount !== undefined && (
              <div className="inline-block px-3 py-1 mt-2 rounded-full bg-slate-100 font-mono font-bold text-slate-800 text-sm">
                Amount: ${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} USD
              </div>
            )}
          </div>

          {/* Sandbox Simulated SMS Notification Banner */}
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 text-xs text-amber-900 space-y-1.5">
            <div className="flex items-center justify-between font-semibold">
              <span>Simulated SMS/Token Alert</span>
              <button
                type="button"
                onClick={handleAutoFill}
                className="text-[11px] font-bold text-amber-800 underline hover:text-amber-950 cursor-pointer"
              >
                Auto-fill Code
              </button>
            </div>
            <p className="font-mono text-sm tracking-widest font-bold text-amber-950">
              Code: {generatedCode}
            </p>
            <p className="text-[11px] text-amber-800">
              In production, this code is delivered via encrypted SMS and Hardware Push Token.
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Enter 6-Digit One-Time Password (OTP)
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                id="otp-input-field"
                type="text"
                maxLength={6}
                value={inputCode}
                onChange={(e) => {
                  setInputCode(e.target.value.replace(/\D/g, ''));
                  setError('');
                }}
                placeholder="• • • • • •"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-center font-mono text-lg font-bold tracking-widest text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                autoFocus
              />
            </div>
            {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              id="otp-cancel-btn"
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              id="otp-submit-btn"
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-xs"
            >
              Verify & Authorize <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
