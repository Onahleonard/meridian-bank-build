import React from 'react';
import { BankContactDetails } from '../../types.ts';
import { Building2, Globe, Mail, Phone, Clock, ShieldCheck, MapPin } from 'lucide-react';

interface Props {
  bankInfo: BankContactDetails;
}

export const BankInfoView: React.FC<Props> = ({ bankInfo }) => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-600" /> Institution Details & Wire Routing
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Official bank identification numbers, correspondent wire coordinates, and customer support channels
          </p>
        </div>
        <span className="px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-full border border-indigo-200">
          FDIC Charter #489201
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Wire & Interbank Coordinates */}
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 pb-2 border-b border-slate-100">
            <Globe className="w-4 h-4 text-indigo-600" /> Incoming Wire Coordinates
          </h3>

          <div className="space-y-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
              <span className="text-slate-500">Legal Institution Name</span>
              <span className="font-bold text-slate-900">{bankInfo.institutionName}</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
              <span className="text-slate-500">Fedwire / ACH Routing (ABA)</span>
              <span className="font-mono font-bold text-indigo-700">{bankInfo.routingNumber}</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
              <span className="text-slate-500">SWIFT / BIC Code</span>
              <span className="font-mono font-bold text-indigo-700">{bankInfo.swiftBic}</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
              <span className="text-slate-500">Jurisdiction & Currency</span>
              <span className="font-bold text-slate-900">United States / USD ($)</span>
            </div>
          </div>
        </div>

        {/* Contact & Support Hotline */}
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 pb-2 border-b border-slate-100">
            <Phone className="w-4 h-4 text-indigo-600" /> Headquarters & Customer Service
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-slate-500 block">Executive Headquarters</span>
                <span className="font-semibold text-slate-900">{bankInfo.headquartersAddress}</span>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" /> Toll-Free Wire Desk
              </span>
              <span className="font-mono font-bold text-slate-900">{bankInfo.supportPhone}</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> Priority Support Email
              </span>
              <span className="font-semibold text-indigo-600">{bankInfo.supportEmail}</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" /> Operational Hours
              </span>
              <span className="font-medium text-slate-700">{bankInfo.workingHours}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
