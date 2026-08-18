import React from 'react';
import { Transaction, Account, User } from '../../types.ts';
import { ShieldAlert, AlertTriangle, CheckCircle2, XCircle, ArrowRight, Eye, Receipt } from 'lucide-react';
import { approveTransaction, rejectTransaction, freezeTransaction } from '../../lib/api.ts';

interface Props {
  transactions: Transaction[];
  accounts: Account[];
  users: User[];
  onRefresh: () => void;
  onOpenReceipt: (txId: string) => void;
}

export const AdminSuspiciousView: React.FC<Props> = ({
  transactions,
  accounts,
  users,
  onRefresh,
  onOpenReceipt,
}) => {
  // Flag suspicious patterns: High amount >= $10,000, or status === 'FROZEN', or PENDING wire
  const highRiskTxs = transactions.filter(
    (t) => t.amount >= 5000 || t.status === 'FROZEN' || t.transactionType === 'WIRE'
  );

  const frozenAccounts = accounts.filter((a) => a.status === 'FROZEN');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-rose-600" /> AML & Anti-Fraud Security Command Center
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Automated rule screening for high-value wires (≥$5,000.00), velocity anomalies, and security frozen entities
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-800">High Risk Transfers</span>
          <div className="text-2xl font-extrabold text-amber-950 font-mono">{highRiskTxs.length}</div>
          <p className="text-[11px] text-amber-800">Wires & transfers exceeding compliance limits</p>
        </div>

        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-rose-800">Suspended / Frozen Accounts</span>
          <div className="text-2xl font-extrabold text-rose-950 font-mono">{frozenAccounts.length}</div>
          <p className="text-[11px] text-rose-800">Under administrative investigation</p>
        </div>

        <div className="p-5 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-800">AML Screening Protocol</span>
          <div className="text-base font-bold text-indigo-950">Active Automated Screening</div>
          <p className="text-[11px] text-indigo-700">Bank Secrecy Act (BSA) Rules Active</p>
        </div>
      </div>

      {/* High-Risk Queue */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" /> High-Value & Monitored Transactions
        </h2>

        {highRiskTxs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
            No high-risk transactions detected by current security rules.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {highRiskTxs.map((tx) => (
              <div key={tx.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900">{tx.reference}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                      {tx.transactionType}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      tx.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                      tx.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                      tx.status === 'FROZEN' ? 'bg-blue-100 text-blue-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {tx.status}
                    </span>
                  </div>
                  <p className="text-slate-700">
                    <strong>{tx.senderName}</strong> &rarr; <strong>{tx.receiverName}</strong> (Acc: {tx.receiverAccountNumber})
                  </p>
                  <p className="text-[11px] text-slate-500">Memo: "{tx.narration}"</p>
                  {tx.reviewNotes && (
                    <p className="text-[11px] font-mono text-rose-700">Security Note: {tx.reviewNotes}</p>
                  )}
                </div>

                <div className="flex items-center justify-between md:justify-end gap-3">
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Transaction Value</span>
                    <span className="font-mono font-extrabold text-base text-slate-900">
                      ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} USD
                    </span>
                  </div>

                  <button
                    onClick={() => onOpenReceipt(tx.id)}
                    className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    title="View Receipt"
                  >
                    <Receipt className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
