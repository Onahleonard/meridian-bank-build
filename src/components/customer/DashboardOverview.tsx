import React, { useState } from 'react';
import { Account, Transaction, User, Beneficiary } from '../../types.ts';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldAlert,
  ShieldCheck,
  FileText,
  Send,
  PlusCircle,
  Clock,
  CheckCircle2,
  XCircle,
  Receipt,
  CreditCard,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Copy,
  TrendingUp,
  Sparkles,
  ChevronRight,
  Smartphone,
  UserPlus,
} from 'lucide-react';

interface Props {
  user: User;
  accounts: Account[];
  transactions: Transaction[];
  beneficiaries?: Beneficiary[];
  onSelectTab: (tab: string) => void;
  onOpenReceipt: (txId: string) => void;
  onOpenStatement: (accountId: string) => void;
}

export const DashboardOverview: React.FC<Props> = ({
  user,
  accounts,
  transactions,
  beneficiaries = [],
  onSelectTab,
  onOpenReceipt,
  onOpenStatement,
}) => {
  const [cardLocked, setCardLocked] = useState(false);
  const [showCardNumber, setShowCardNumber] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const checkingAcc = accounts.find((a) => a.accountType === 'CHECKING') || accounts[0];
  const savingsAcc = accounts.find((a) => a.accountType === 'SAVINGS') || accounts[1];

  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);
  const hasFrozenAccount = accounts.some((a) => a.status === 'FROZEN');

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Calculate monthly stats
  const depositsThisMonth = transactions
    .filter((t) => (t.receiverName === user.fullName || t.transactionType === 'DEPOSIT') && t.status === 'COMPLETED')
    .reduce((sum, t) => sum + t.amount, 0);

  const spentThisMonth = transactions
    .filter((t) => t.senderName === user.fullName && t.transactionType !== 'DEPOSIT' && t.status === 'COMPLETED')
    .reduce((sum, t) => sum + t.amount, 0);

  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="space-y-6">
      {/* Warm Personal Customer Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-2xl p-6 md:p-8 text-white shadow-md relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 right-32 -mb-12 w-48 h-48 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-[11px] font-semibold text-blue-200 border border-white/10">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Personal Online Banking &bull; Private Client Preferred</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {getTimeGreeting()}, {user.fullName.split(' ')[0]} 👋
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
              All accounts and debit cards are active. Real-time FDIC insurance coverage is verified up to $250,000.
            </p>
          </div>

          {/* Quick Primary Money Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              id="customer-hero-send-btn"
              onClick={() => onSelectTab('transfer')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-500 hover:bg-blue-400 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer hover:scale-[1.02]"
            >
              <Send className="w-4 h-4" /> Send Money
            </button>
            <button
              id="customer-hero-deposit-btn"
              onClick={() => onSelectTab('deposit')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl border border-white/20 backdrop-blur-md transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-emerald-400" /> Deposit Check
            </button>
            {checkingAcc && (
              <button
                id="customer-hero-statement-btn"
                onClick={() => onOpenStatement(checkingAcc.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl border border-white/20 backdrop-blur-md transition-all cursor-pointer"
              >
                <FileText className="w-4 h-4" /> Statements
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Account Freeze Banner if Applicable */}
      {hasFrozenAccount && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-3 shadow-xs">
          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-bold text-sm text-rose-950">Security Notice: One or More Accounts are Restricted</p>
            <p className="text-rose-800">
              An account under your profile has been restricted for compliance review. Outbound transfers are blocked until verification is completed.
            </p>
            <button
              onClick={() => onSelectTab('support')}
              className="font-bold text-rose-900 underline hover:text-rose-950 mt-1 cursor-pointer inline-flex items-center gap-1"
            >
              Open Live Ticket with Bank Compliance &rarr;
            </button>
          </div>
        </div>
      )}

      {/* Main Top Grid: Balance Summary + Interactive Virtual Debit Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Total Liquidity & Cashflow Card */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs uppercase font-bold tracking-wider text-slate-500">
                  Total Combined Net Worth
                </span>
                <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 font-mono mt-1">
                  ${totalBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  <span className="text-sm font-sans font-medium text-slate-500 ml-2">USD</span>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 bg-green-50 text-green-700 rounded-full border border-green-200">
                  <ShieldCheck className="w-3.5 h-3.5" /> FDIC Insured
                </span>
                <p className="text-[10px] text-slate-400 mt-1 font-mono">Routing: 122000496</p>
              </div>
            </div>

            {/* Quick Metrics: Checking vs High-Yield vs Monthly In/Out */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5">
              <div
                onClick={() => onSelectTab('accounts')}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 cursor-pointer hover:border-blue-300 transition-colors"
              >
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-tight">Checking</p>
                <p className="text-base font-bold text-blue-600 font-mono mt-0.5">
                  ${checkingAcc?.balance.toLocaleString(undefined, { minimumFractionDigits: 2 }) ?? '0.00'}
                </p>
                <p className="text-[10px] text-slate-400 mt-1 truncate">No. {checkingAcc?.accountNumber.slice(-4) || '0000'}</p>
              </div>

              <div
                onClick={() => onSelectTab('accounts')}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 cursor-pointer hover:border-emerald-300 transition-colors"
              >
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-tight">Savings (4.85%)</p>
                <p className="text-base font-bold text-emerald-600 font-mono mt-0.5">
                  ${savingsAcc?.balance.toLocaleString(undefined, { minimumFractionDigits: 2 }) ?? '0.00'}
                </p>
                <p className="text-[10px] text-green-600 font-medium mt-1">+$527.40/mo est.</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-tight">Money In</p>
                <p className="text-base font-bold text-green-700 font-mono mt-0.5">
                  +${depositsThisMonth.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] text-slate-400 mt-1">This billing cycle</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-tight">Money Out</p>
                <p className="text-base font-bold text-slate-800 font-mono mt-0.5">
                  -${spentThisMonth.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] text-slate-400 mt-1">All debit/transfers</p>
              </div>
            </div>
          </div>

          {/* Quick Transfer Beneficiaries Avatar Bar */}
          <div className="mt-6 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-800">Quick Pay to Contacts</span>
              <button
                onClick={() => onSelectTab('beneficiaries')}
                className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer flex items-center gap-0.5"
              >
                Manage All &rarr;
              </button>
            </div>

            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              <button
                onClick={() => onSelectTab('beneficiaries')}
                className="flex flex-col items-center gap-1 min-w-[64px] group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 group-hover:border-blue-500 group-hover:text-blue-600 transition-colors">
                  <UserPlus className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-medium text-slate-500 group-hover:text-blue-600">Add New</span>
              </button>

              {beneficiaries.slice(0, 5).map((b) => (
                <button
                  key={b.id}
                  onClick={() => onSelectTab('transfer')}
                  className="flex flex-col items-center gap-1 min-w-[68px] group cursor-pointer"
                  title={`Send to ${b.name} (${b.bankName})`}
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-xs group-hover:scale-105 transition-transform">
                    {b.name.charAt(0)}
                  </div>
                  <span className="text-[10px] font-medium text-slate-700 truncate max-w-[68px] group-hover:text-blue-600">
                    {b.name.split(' ')[0]}
                  </span>
                </button>
              ))}

              {beneficiaries.length === 0 && (
                <div className="text-xs text-slate-400 py-1">No saved recipients yet. Click Add New to save friends & partners.</div>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Virtual Debit Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-blue-600" /> Digital Platinum Debit
              </h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                cardLocked ? 'bg-rose-100 text-rose-700' : 'bg-green-100 text-green-700'
              }`}>
                {cardLocked ? 'Locked' : 'Active'}
              </span>
            </div>

            {/* Visual Bank Card */}
            <div className={`relative h-44 rounded-xl p-5 text-white shadow-lg overflow-hidden transition-all duration-300 ${
              cardLocked
                ? 'bg-gradient-to-br from-slate-800 to-slate-900 opacity-75 grayscale'
                : 'bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 ring-1 ring-white/20'
            }`}>
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm tracking-wider uppercase">MERIDIAN BANK</span>
                <span className="text-[10px] font-mono tracking-widest text-slate-300">PLATINUM</span>
              </div>

              {/* EMV Chip & Contactless */}
              <div className="mt-3 flex items-center gap-3">
                <div className="w-8 h-6 rounded bg-amber-300/80 border border-amber-400/50 flex items-center justify-center">
                  <div className="w-6 h-4 border border-amber-600/30 rounded-xs"></div>
                </div>
                <div className="w-3 h-3 text-slate-300">
                  <Smartphone className="w-3.5 h-3.5 opacity-80" />
                </div>
              </div>

              {/* Card Number */}
              <div className="mt-4">
                <p className="font-mono text-sm tracking-widest text-slate-100 font-bold">
                  {showCardNumber ? '4532  8841  9021  8492' : '••••  ••••  ••••  8492'}
                </p>
              </div>

              {/* Card Holder & Expiry */}
              <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-slate-300 uppercase">
                <div>
                  <span className="block text-[8px] text-slate-400">Cardholder</span>
                  <span className="font-bold text-white tracking-wider">{user.fullName}</span>
                </div>
                <div>
                  <span className="block text-[8px] text-slate-400">Expires</span>
                  <span className="font-bold text-white">08/29</span>
                </div>
                <div>
                  <span className="block text-[8px] text-slate-400">CVV</span>
                  <span className="font-bold text-white">{showCardNumber ? '749' : '•••'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card Action Controls */}
          <div className="grid grid-cols-2 gap-2 mt-4">
            <button
              onClick={() => setShowCardNumber(!showCardNumber)}
              className="px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              {showCardNumber ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showCardNumber ? 'Hide Details' : 'Show Details'}
            </button>

            <button
              onClick={() => setCardLocked(!cardLocked)}
              className={`px-3 py-2 border rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                cardLocked
                  ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {cardLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              {cardLocked ? 'Unlock Card' : 'Freeze Card'}
            </button>
          </div>
        </div>
      </div>

      {/* Account Details & Quick Transfer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Everyday Checking Details Card */}
        {checkingAcc && (
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Everyday Checking Account</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-slate-500 font-mono">No. {checkingAcc.accountNumber}</span>
                      <button
                        onClick={() => copyToClipboard(checkingAcc.accountNumber, 'checking')}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                        title="Copy Account Number"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      {copiedField === 'checking' && (
                        <span className="text-[10px] text-green-600 font-bold">Copied!</span>
                      )}
                    </div>
                  </div>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                  checkingAcc.status === 'ACTIVE'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-rose-100 text-rose-700'
                }`}>
                  {checkingAcc.status}
                </span>
              </div>

              <div className="mt-6">
                <span className="text-xs uppercase tracking-wider font-semibold text-slate-500">Available Balance</span>
                <div className="text-3xl font-extrabold text-slate-900 font-mono mt-1">
                  ${checkingAcc.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  <span className="text-sm font-sans font-medium text-slate-500 ml-2">USD</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Daily Limit: <strong className="text-slate-800">${checkingAcc.dailyTransferLimit.toLocaleString()}</strong>
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => onSelectTab('transfer')}
                  className="font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  Transfer Money &rarr;
                </button>
                <button
                  onClick={() => onOpenStatement(checkingAcc.id)}
                  className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> Statement
                </button>
              </div>
            </div>
          </div>
        )}

        {/* High-Yield Treasury Savings Card */}
        {savingsAcc && (
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">High-Yield Treasury Savings</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-slate-500 font-mono">No. {savingsAcc.accountNumber}</span>
                      <button
                        onClick={() => copyToClipboard(savingsAcc.accountNumber, 'savings')}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                        title="Copy Account Number"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      {copiedField === 'savings' && (
                        <span className="text-[10px] text-green-600 font-bold">Copied!</span>
                      )}
                    </div>
                  </div>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                  savingsAcc.status === 'ACTIVE'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-rose-100 text-rose-700'
                }`}>
                  {savingsAcc.status}
                </span>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider font-semibold text-slate-500">
                    Savings Balance
                  </span>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    4.85% APY
                  </span>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 font-mono mt-1">
                  ${savingsAcc.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  <span className="text-sm font-sans font-medium text-slate-500 ml-2">USD</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Routing (ABA): <strong className="text-slate-800">122000496</strong>
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => onSelectTab('deposit')}
                  className="font-bold text-emerald-600 hover:underline cursor-pointer"
                >
                  Deposit &rarr;
                </button>
                <button
                  onClick={() => onOpenStatement(savingsAcc.id)}
                  className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> Statement
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recent Personal Transactions Ledger Feed */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 overflow-hidden">
        <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Account Activity</h2>
            <p className="text-xs text-slate-500">All posted transfers, electronic deposits, and card movements</p>
          </div>
          <button
            onClick={() => onSelectTab('transactions')}
            className="text-xs font-bold text-blue-600 hover:underline cursor-pointer inline-flex items-center gap-1"
          >
            View Full Ledger &rarr;
          </button>
        </div>

        {transactions.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs bg-slate-50 rounded-xl border border-slate-200">
            No transactions found on your account ledger yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {transactions.slice(0, 6).map((tx) => {
              const isCredit = tx.receiverName === user.fullName || tx.transactionType === 'DEPOSIT';
              return (
                <div
                  key={tx.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${
                      isCredit ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-800'
                    }`}>
                      {isCredit ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {isCredit
                          ? (tx.transactionType === 'DEPOSIT' ? 'Mobile Deposit / Funds In' : `Received from ${tx.senderName}`)
                          : `Transfer to ${tx.receiverName}`}
                      </p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <span>{new Date(tx.createdAt).toLocaleDateString()}</span>
                        <span>&bull;</span>
                        <span className="font-mono">{tx.reference}</span>
                        {tx.narration && (
                          <>
                            <span>&bull;</span>
                            <span className="truncate max-w-[140px] sm:max-w-[200px]">{tx.narration}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="text-right">
                      <p className={`text-sm font-mono font-bold ${
                        isCredit ? 'text-green-700' : 'text-slate-900'
                      }`}>
                        {isCredit ? '+' : '-'}${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </p>
                      <div className="mt-0.5">
                        {tx.status === 'COMPLETED' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" /> Settled
                          </span>
                        )}
                        {tx.status === 'PENDING' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                            <Clock className="w-3 h-3" /> Processing
                          </span>
                        )}
                        {tx.status === 'FROZEN' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                            <ShieldAlert className="w-3 h-3" /> Compliance Hold
                          </span>
                        )}
                        {tx.status === 'REJECTED' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                            <XCircle className="w-3 h-3" /> Rejected
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => onOpenReceipt(tx.id)}
                      className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                      title="View Official Receipt"
                    >
                      <Receipt className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
