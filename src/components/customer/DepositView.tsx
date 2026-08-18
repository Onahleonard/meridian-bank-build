import React, { useState } from 'react';
import { Account, User } from '../../types.ts';
import { depositFunds } from '../../lib/api.ts';
import { PlusCircle, CheckCircle2, AlertTriangle, ArrowRight, Receipt, Wallet } from 'lucide-react';

interface Props {
  user: User;
  accounts: Account[];
  onDepositSuccess: () => void;
  onOpenReceipt: (txId: string) => void;
}

export const DepositView: React.FC<Props> = ({
  user,
  accounts,
  onDepositSuccess,
  onOpenReceipt,
}) => {
  const [targetAccountId, setTargetAccountId] = useState(accounts[0]?.id || '');
  const [depositAmount, setDepositAmount] = useState('5000');
  const [depositMethod, setDepositMethod] = useState('Electronic Direct Deposit (ACH)');
  const [memo, setMemo] = useState('Consulting Client Direct Deposit');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successTxId, setSuccessTxId] = useState<string | null>(null);

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessTxId(null);

    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount <= 0) {
      setError('Please specify a positive deposit amount.');
      return;
    }

    try {
      setLoading(true);
      const res = await depositFunds({
        accountId: targetAccountId,
        amount,
        narration: `${depositMethod} - ${memo}`,
      });
      setSuccessTxId(res.transaction.id);
      onDepositSuccess();
    } catch (err: any) {
      setError(err.message || 'Deposit failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-emerald-600" /> Receive & Deposit Funds
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Instant Credit Simulation for Payroll, Direct Wire, and Remote Deposit
          </p>
        </div>
      </div>

      {successTxId && (
        <div className="p-6 rounded-xl bg-green-50 border border-green-200 shadow-xs space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-100 text-green-800">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-green-950">Funds Credited Successfully!</h3>
              <p className="text-xs text-green-800">Your account balance has been updated instantly in the core ledger.</p>
            </div>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => onOpenReceipt(successTxId)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
            >
              <Receipt className="w-4 h-4" /> View Deposit Receipt
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleDeposit} className="bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-xs space-y-5">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
            Target Account to Credit
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                onClick={() => setTargetAccountId(acc.id)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  targetAccountId === acc.id
                    ? 'border-emerald-600 bg-emerald-50/40 ring-2 ring-emerald-600/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="font-bold text-xs text-slate-900">{acc.accountType} ACCOUNT</span>
                <p className="text-xs text-slate-500 font-mono mt-0.5">•••• {acc.accountNumber}</p>
                <p className="text-sm font-bold text-slate-900 font-mono mt-1">
                  Balance: ${acc.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
            Deposit Amount (USD)
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-base">$</span>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-base font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
            Deposit Channel
          </label>
          <select
            value={depositMethod}
            onChange={(e) => setDepositMethod(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white"
          >
            <option value="Electronic Direct Deposit (ACH)">Electronic Direct Deposit (ACH)</option>
            <option value="Federal Reserve Wire Inflow">Federal Reserve Wire Inflow</option>
            <option value="Mobile Check Deposit">Mobile Check Deposit</option>
            <option value="Executive Payroll Transfer">Executive Payroll Transfer</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
            Memo / Reference Note
          </label>
          <input
            type="text"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer"
          >
            {loading ? 'Processing Ledger Credit...' : 'Deposit & Settle Immediately'} <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
