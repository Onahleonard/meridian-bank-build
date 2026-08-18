import React, { useState } from 'react';
import { Account, User } from '../../types.ts';
import { freezeAccount, unfreezeAccount, fetchAccountHistory, adjustAccountBalance } from '../../lib/api.ts';
import {
  Wallet,
  ShieldAlert,
  Unlock,
  History,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Search,
  Lock,
  Sliders,
  DollarSign,
} from 'lucide-react';

interface Props {
  accounts: Account[];
  users: User[];
  onRefresh: () => void;
  onOpenStatement: (accountId: string) => void;
  initialFilter?: string;
}

export const AdminAccountsView: React.FC<Props> = ({
  accounts,
  users,
  onRefresh,
  onOpenStatement,
  initialFilter = 'ALL',
}) => {
  const [statusFilter, setStatusFilter] = useState(initialFilter);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAccHistory, setSelectedAccHistory] = useState<{ acc: Account; history: any[] } | null>(null);

  // Freeze Modal State
  const [freezeModalAcc, setFreezeModalAcc] = useState<Account | null>(null);
  const [freezeReason, setFreezeReason] = useState('AML Suspicious Velocity / KYC Review Required');
  const [loading, setLoading] = useState(false);

  // Balance Adjustment Modal State
  const [balanceModalAcc, setBalanceModalAcc] = useState<Account | null>(null);
  const [targetBalanceInput, setTargetBalanceInput] = useState<string>('');
  const [adjustReason, setAdjustReason] = useState<string>('Administrative ledger audit adjustment');
  const [recordAdjustmentTx, setRecordAdjustmentTx] = useState<boolean>(true);
  const [adjusting, setAdjusting] = useState<boolean>(false);
  const [adjustError, setAdjustError] = useState<string>('');

  const filtered = accounts.filter((a) => {
    if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const user = users.find((u) => u.id === a.userId);
      const match =
        a.accountNumber.toLowerCase().includes(q) ||
        (user && user.fullName.toLowerCase().includes(q)) ||
        (a.frozenReason && a.frozenReason.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const handleConfirmFreeze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!freezeModalAcc) return;
    try {
      setLoading(true);
      await freezeAccount(freezeModalAcc.id, freezeReason);
      setFreezeModalAcc(null);
      setFreezeReason('AML Suspicious Velocity / KYC Review Required');
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Freeze failed');
    } finally {
      setLoading(false);
    }
  };

  const handleUnfreeze = async (acc: Account) => {
    const reason = prompt(
      'Enter compliance clearance reason to UNFREEZE account:',
      'Customer identity verification confirmed by compliance officer'
    );
    if (reason !== null) {
      try {
        await unfreezeAccount(acc.id, reason);
        onRefresh();
      } catch (err: any) {
        alert(err.message || 'Unfreeze failed');
      }
    }
  };

  const handleViewHistory = async (acc: Account) => {
    try {
      const history = await fetchAccountHistory(acc.id);
      setSelectedAccHistory({ acc, history });
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenBalanceModal = (acc: Account) => {
    setBalanceModalAcc(acc);
    setTargetBalanceInput(acc.balance.toString());
    setAdjustError('');
  };

  const handleSaveBalanceAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!balanceModalAcc) return;
    setAdjustError('');
    try {
      setAdjusting(true);
      const parsed = parseFloat(targetBalanceInput);
      if (isNaN(parsed) || parsed < 0) {
        setAdjustError('Please enter a valid non-negative balance.');
        return;
      }

      await adjustAccountBalance(
        balanceModalAcc.id,
        parsed,
        adjustReason,
        recordAdjustmentTx,
        `Direct balance adjustment on ${balanceModalAcc.accountType} (${balanceModalAcc.accountNumber})`
      );

      setBalanceModalAcc(null);
      onRefresh();
    } catch (err: any) {
      setAdjustError(err.message || 'Failed to adjust balance');
    } finally {
      setAdjusting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Account Ledger & Balance Controls
              </h1>
              <p className="text-xs text-slate-500">
                Direct balance overrides, security holds, daily limits, and audit history
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {['ALL', 'ACTIVE', 'FROZEN'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? 'All Accounts' : st}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search account no, holder name, or reason..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden transition-all"
          />
        </div>
      </div>

      {/* Accounts Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-5 py-3.5">Account Number / Type</th>
                <th className="px-5 py-3.5">Account Holder</th>
                <th className="px-5 py-3.5">Available Balance</th>
                <th className="px-5 py-3.5">Status & Notes</th>
                <th className="px-5 py-3.5 text-center">Balance & Compliance Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((acc) => {
                const holder = users.find((u) => u.id === acc.userId);
                const isFrozen = acc.status === 'FROZEN';

                return (
                  <tr key={acc.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="font-mono font-bold text-slate-900 block">{acc.accountNumber}</span>
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded ${
                        acc.accountType === 'CHECKING' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {acc.accountType}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{holder?.fullName || 'Unknown'}</p>
                      <p className="text-[11px] text-slate-400">{holder?.email}</p>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <p className="font-mono font-bold text-sm text-slate-900">
                        ${acc.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })} {acc.currency}
                      </p>
                      <p className="text-[10px] text-slate-400">Limit: ${acc.dailyTransferLimit.toLocaleString()}/day</p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isFrozen
                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        }`}
                      >
                        {isFrozen ? <ShieldAlert className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                        {acc.status}
                      </span>
                      {acc.frozenReason && (
                        <p className="text-[11px] text-rose-700 font-mono mt-1 max-w-xs">
                          Reason: {acc.frozenReason}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        {/* Adjust Balance Button */}
                        <button
                          onClick={() => handleOpenBalanceModal(acc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                          title="Override / Set Account Balance"
                        >
                          <Sliders className="w-3.5 h-3.5" /> Adjust Balance
                        </button>

                        {isFrozen ? (
                          <button
                            onClick={() => handleUnfreeze(acc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
                          >
                            <Unlock className="w-3.5 h-3.5" /> Unfreeze
                          </button>
                        ) : (
                          <button
                            onClick={() => setFreezeModalAcc(acc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5" /> Freeze
                          </button>
                        )}

                        <button
                          onClick={() => handleViewHistory(acc)}
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          title="View Status History Audit"
                        >
                          <History className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => onOpenStatement(acc.id)}
                          className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                          title="Generate Statement"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Balance Modal */}
      {balanceModalAcc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-blue-600" /> Set Account Balance
                </h3>
                <p className="text-xs text-slate-500">
                  {balanceModalAcc.accountType} Account • <span className="font-mono">{balanceModalAcc.accountNumber}</span>
                </p>
              </div>
            </div>

            {adjustError && (
              <div className="p-3 bg-rose-50 text-rose-900 text-xs rounded-xl border border-rose-200">
                {adjustError}
              </div>
            )}

            <form onSubmit={handleSaveBalanceAdjustment} className="space-y-4 text-xs">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Current Balance:</span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    ${balanceModalAcc.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })} {balanceModalAcc.currency}
                  </span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    New Available Balance ($ USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={targetBalanceInput}
                    onChange={(e) => setTargetBalanceInput(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-base font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                {targetBalanceInput && !isNaN(parseFloat(targetBalanceInput)) && (
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
                    <span>Balance Delta:</span>
                    <span
                      className={`font-bold ${
                        parseFloat(targetBalanceInput) - balanceModalAcc.balance >= 0
                          ? 'text-emerald-600'
                          : 'text-rose-600'
                      }`}
                    >
                      {parseFloat(targetBalanceInput) - balanceModalAcc.balance >= 0 ? '+' : ''}
                      $
                      {(parseFloat(targetBalanceInput) - balanceModalAcc.balance).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Administrative Reason & Audit Note
                  </label>
                  <input
                    type="text"
                    required
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    placeholder="e.g. Treasury audit deposit clearance"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                  />
                </div>

                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={recordAdjustmentTx}
                    onChange={(e) => setRecordAdjustmentTx(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                  <span className="text-[11px] text-slate-700 font-medium">
                    Record transaction entry in customer history ledger
                  </span>
                </label>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setBalanceModalAcc(null)}
                  className="flex-1 py-2.5 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="flex-1 py-2.5 font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {adjusting ? 'Saving...' : 'Set Balance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Freeze Account Reason Modal */}
      {freezeModalAcc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2 text-rose-600 font-bold text-base">
              <ShieldAlert className="w-5 h-5" /> Enforce Administrative Account Freeze
            </div>
            <p className="text-xs text-slate-600">
              Freezing account <strong className="font-mono text-slate-900">{freezeModalAcc.accountNumber}</strong> will immediately disable all outbound wire transfers, card charges, and customer payments.
            </p>

            <form onSubmit={handleConfirmFreeze} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Mandatory Compliance Reason Note
                </label>
                <textarea
                  required
                  rows={3}
                  value={freezeReason}
                  onChange={(e) => setFreezeReason(e.target.value)}
                  placeholder="State the regulatory AML/KYC or security reason for placing freeze hold..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl resize-none focus:bg-white"
                ></textarea>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFreezeModalAcc(null)}
                  className="flex-1 py-2.5 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl shadow-xs cursor-pointer"
                >
                  {loading ? 'Enforcing...' : 'Enforce Freeze Hold'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Audit Modal */}
      {selectedAccHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Account Status History Audit</h3>
              <span className="font-mono text-xs text-slate-500">{selectedAccHistory.acc.accountNumber}</span>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto text-xs">
              {selectedAccHistory.history.length === 0 ? (
                <div className="text-center p-6 text-slate-400">No status changes recorded.</div>
              ) : (
                selectedAccHistory.history.map((h, i) => (
                  <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">
                        {h.oldStatus} &rarr; <span className={h.newStatus === 'FROZEN' ? 'text-rose-600' : 'text-emerald-600'}>{h.newStatus}</span>
                      </span>
                      <span className="text-[10px] text-slate-400">{new Date(h.changedAt).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-600 text-[11px]">Reason: {h.reason}</p>
                    <p className="text-[10px] text-slate-400 font-mono">Enforced by: {h.changedBy}</p>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedAccHistory(null)}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
