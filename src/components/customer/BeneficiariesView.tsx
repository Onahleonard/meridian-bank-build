import React, { useState } from 'react';
import { Beneficiary } from '../../types.ts';
import { addBeneficiary, deleteBeneficiary } from '../../lib/api.ts';
import { UserCheck, Plus, Trash2, Send, Building2, AlertTriangle } from 'lucide-react';

interface Props {
  beneficiaries: Beneficiary[];
  onRefresh: () => void;
  onSendToBeneficiary: (ben: Beneficiary) => void;
}

export const BeneficiariesView: React.FC<Props> = ({
  beneficiaries,
  onRefresh,
  onSendToBeneficiary,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [bankName, setBankName] = useState('Meridian Bank N.A.');
  const [routingNumber, setRoutingNumber] = useState('122000496');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      await addBeneficiary({
        name,
        accountNumber,
        bankName,
        routingNumber,
        nickname,
        email,
      });
      setShowAddModal(false);
      setName('');
      setAccountNumber('');
      setNickname('');
      setEmail('');
      onRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to add beneficiary');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to remove this saved recipient?')) {
      await deleteBeneficiary(id);
      onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-indigo-600" /> Beneficiaries & Saved Recipients
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your verified transfer contacts for expedited payments
          </p>
        </div>
        <button
          id="add-beneficiary-modal-btn"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add New Beneficiary
        </button>
      </div>

      {/* Grid of Beneficiaries */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {beneficiaries.map((ben) => (
          <div key={ben.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 hover:border-indigo-200 transition-colors">
            <div>
              <div className="flex items-start justify-between">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-sm">
                  {ben.name.charAt(0)}
                </div>
                <button
                  onClick={() => handleDelete(ben.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                  title="Remove Recipient"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-3">
                <h3 className="font-bold text-sm text-slate-900">{ben.name}</h3>
                {ben.nickname && (
                  <span className="text-[11px] font-semibold text-indigo-600">{ben.nickname}</span>
                )}
                <p className="text-xs text-slate-600 font-mono mt-1">Acc: •••• {ben.accountNumber.slice(-4)} ({ben.accountNumber})</p>
                <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-slate-400" /> {ben.bankName}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-400 font-mono text-[10px]">
                Routing: {ben.routingNumber || 'N/A'}
              </span>
              <button
                onClick={() => onSendToBeneficiary(ben)}
                className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Transfer
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Add New Transfer Beneficiary</h3>
            {error && (
              <div className="p-3 bg-rose-50 text-rose-900 text-xs rounded-xl border border-rose-200">
                {error}
              </div>
            )}
            <form onSubmit={handleAdd} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Legal Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Eleanor Vance"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Number</label>
                <input
                  type="text"
                  required
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="1008492019"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Bank Name</label>
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Routing (ABA)</label>
                  <input
                    type="text"
                    value={routingNumber}
                    onChange={(e) => setRoutingNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nickname (Optional)</label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="e.g. Consulting Partner"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2 font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-colors"
                >
                  {loading ? 'Saving...' : 'Save Beneficiary'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
