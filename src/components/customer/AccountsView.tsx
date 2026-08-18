import React from 'react';
import { Account, User, BankContactDetails } from '../../types.ts';
import { Wallet, ShieldCheck, ShieldAlert, FileText, Send, PlusCircle, CheckCircle2 } from 'lucide-react';

interface Props {
  user: User;
  accounts: Account[];
  bankInfo: BankContactDetails;
  onOpenStatement: (accountId: string) => void;
  onSelectTab: (tab: string) => void;
}

export const AccountsView: React.FC<Props> = ({
  user,
  accounts,
  bankInfo,
  onOpenStatement,
  onSelectTab,
}) => {
  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-indigo-600" /> Account Portfolio & Statements
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Overview of your checking and high-yield savings accounts with real-time ledger sync
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {accounts.map((acc) => {
          const isChecking = acc.accountType === 'CHECKING';
          const isFrozen = acc.status === 'FROZEN';

          return (
            <div
              key={acc.id}
              className={`p-6 md:p-8 rounded-3xl bg-white border shadow-sm space-y-6 relative overflow-hidden ${
                isFrozen ? 'border-rose-300 ring-2 ring-rose-200/50' : 'border-slate-200'
              }`}
            >
              {/* Top Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-2xl ${isChecking ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700'}`}>
                    {isChecking ? <Wallet className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-lg">
                      {isChecking ? 'Everyday Checking Account' : 'High-Yield Treasury Savings'}
                    </h3>
                    <p className="text-xs text-slate-500 font-mono">
                      Account No: <strong className="text-slate-800">{acc.accountNumber}</strong> • Routing (ABA): <strong className="text-slate-800">{bankInfo.routingNumber}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                    acc.status === 'ACTIVE'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-rose-100 text-rose-800 border border-rose-300'
                  }`}>
                    {acc.status}
                  </span>
                </div>
              </div>

              {/* Frozen Warning if applicable */}
              {isFrozen && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Security Hold Active</p>
                    <p className="text-rose-800 mt-0.5">
                      Reason: {acc.frozenReason || 'Compliance verification required'}. Outbound payments are currently disabled.
                    </p>
                  </div>
                </div>
              )}

              {/* Balance & Account Attributes */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Available Balance</span>
                  <p className="text-2xl font-extrabold text-slate-900 font-mono mt-1">
                    ${acc.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })} {acc.currency}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Daily Transfer Limit</span>
                  <p className="text-xl font-bold text-slate-800 font-mono mt-1">
                    ${acc.dailyTransferLimit.toLocaleString()} USD
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Tier 1 Compliance Standard</p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Interest / Terms</span>
                  <p className="text-xl font-bold text-emerald-700 font-mono mt-1">
                    {isChecking ? '0.25% APY' : '4.85% APY'}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Compounded Monthly</p>
                </div>
              </div>

              {/* Account Controls */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onOpenStatement(acc.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-indigo-600" /> Generate Official Statement
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onSelectTab('transfer')}
                    disabled={isFrozen}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" /> Transfer from Account
                  </button>
                  <button
                    onClick={() => onSelectTab('deposit')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4 text-emerald-400" /> Deposit Funds
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
