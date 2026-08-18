import React, { useState, useEffect } from 'react';
import { User, DeviceVerification } from '../../types.ts';
import { fetchDevices, deleteDevice } from '../../lib/api.ts';
import { Shield, Smartphone, KeyRound, Lock, Trash2, CheckCircle2, AlertTriangle, Monitor } from 'lucide-react';

interface Props {
  user: User;
}

export const SecurityView: React.FC<Props> = ({ user }) => {
  const [devices, setDevices] = useState<DeviceVerification[]>([]);
  const [twoFaActive, setTwoFaActive] = useState(user.twoFactorEnabled);

  const loadDevices = async () => {
    const data = await fetchDevices();
    setDevices(data);
  };

  useEffect(() => {
    loadDevices();
  }, []);

  const handleRevoke = async (id: string) => {
    if (confirm('Revoke access token for this trusted device?')) {
      await deleteDevice(id);
      loadDevices();
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Shield className="w-5 h-5 text-indigo-600" /> Security & Device Authorization
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Multi-factor authentication settings, active device sessions, and login security credentials
        </p>
      </div>

      {/* 2FA Card */}
      <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-700 rounded-2xl">
            <KeyRound className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-900 text-sm">Two-Factor OTP Security Challenge</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                ACTIVE
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-lg">
              Required for all outbound transfers and wire requests. One-time authentication codes are generated and dispatched in real-time.
            </p>
          </div>
        </div>
      </div>

      {/* Authorized Devices */}
      <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Trusted Active Devices</h3>
            <p className="text-xs text-slate-500">Hardware tokens and browser fingerprints authorized to access your accounts</p>
          </div>
          <span className="text-xs font-mono font-bold text-indigo-600">{devices.length} verified devices</span>
        </div>

        <div className="divide-y divide-slate-100">
          {devices.map((d) => (
            <div key={d.id} className="py-4 flex items-center justify-between text-xs">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700">
                  {d.deviceName.toLowerCase().includes('phone') ? <Smartphone className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
                </div>
                <div>
                  <p className="font-bold text-slate-900">{d.deviceName}</p>
                  <p className="text-slate-500 font-mono text-[11px]">IP: {d.ipAddress} • {d.location}</p>
                  <p className="text-slate-400 text-[10px]">Browser: {d.browser} • Last active: {new Date(d.lastActiveAt).toLocaleString()}</p>
                </div>
              </div>

              <button
                onClick={() => handleRevoke(d.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Revoke
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
