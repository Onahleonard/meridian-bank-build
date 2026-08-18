import React, { useState } from 'react';
import { BankContactDetails } from '../../types.ts';
import { Settings, Building2, Shield, Save, CheckCircle2 } from 'lucide-react';

interface Props {
  bankInfo: BankContactDetails;
  onUpdateBankInfo?: (info: BankContactDetails) => void;
}

export const AdminSettingsView: React.FC<Props> = ({ bankInfo }) => {
  const [threshold, setThreshold] = useState('5000');
  const [institutionName, setInstitutionName] = useState(bankInfo.institutionName);
  const [routingNumber, setRoutingNumber] = useState(bankInfo.routingNumber);
  const [swiftBic, setSwiftBic] = useState(bankInfo.swiftBic);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-600" /> Bank Parameters & Operational Policies
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure automated approval thresholds, routing protocols, and institution compliance metadata
          </p>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Operational parameters updated successfully in core engine.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        {/* Compliance Threshold */}
        <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-3">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-700" />
            <h3 className="font-bold text-slate-900 text-sm">Automated Compliance Approval Threshold</h3>
          </div>
          <p className="text-xs text-slate-600">
            Transfers or wire requests exceeding this USD value require mandatory manual clearance from the Compliance & Risk desk before final ledger balance deduction.
          </p>
          <div className="max-w-xs">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Threshold Amount (USD)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
              <input
                type="number"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-sm font-bold text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Institution Coordinates */}
        <div className="space-y-4">
          <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-600" /> Institution Identity & Clearance Codes
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Institution Legal Name</label>
              <input
                type="text"
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Fedwire / ACH Routing (ABA)</label>
              <input
                type="text"
                value={routingNumber}
                onChange={(e) => setRoutingNumber(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-indigo-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">SWIFT / BIC</label>
              <input
                type="text"
                value={swiftBic}
                onChange={(e) => setSwiftBic(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-indigo-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Charter ID</label>
              <input
                type="text"
                disabled
                value="FDIC-489201-US"
                className="w-full px-3 py-2 bg-slate-100 border border-slate-300 rounded-xl font-mono text-slate-500"
              />
            </div>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save Configuration
          </button>
        </div>
      </form>
    </div>
  );
};
