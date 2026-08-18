import React, { useState } from 'react';
import { Transaction, User } from '../../types.ts';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Receipt,
  Search,
  CheckCircle2,
  Clock,
  ShieldAlert,
  XCircle,
  HelpCircle,
} from 'lucide-react';

interface Props {
  user: User;
  transactions: Transaction[];
  onOpenReceipt: (txId: string) => void;
  onOpenDispute: (txRef: string) => void;
}

export const TransactionsView: React.FC<Props> = ({
  user,
  transactions,
  onOpenReceipt,
  onOpenDispute,
}) => {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = transactions.filter((tx) => {
    if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false;
    if (typeFilter !== 'ALL' && tx.transactionType !== typeFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const match =
        tx.reference.toLowerCase().includes(q) ||
        tx.senderName.toLowerCase().includes(q) ||
        tx.receiverName.toLowerCase().includes(q) ||
        tx.narration.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Transaction History & Ledger</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete transaction activity with receipts and compliance status tracking
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search reference (e.g. TXN-LEO-...), name, or memo..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800"
            >
              <option value="ALL">All Statuses</option>
              <option value="COMPLETED">Completed / Settled</option>
              <option value="PENDING">Pending Approval</option>
              <option value="FROZEN">Security Hold / Frozen</option>
              <option value="REJECTED">Rejected</option>
            </select>

            {/* Type Filter */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800"
            >
              <option value="ALL">All Types</option>
              <option value="TRANSFER">Transfers</option>
              <option value="DEPOSIT">Deposits</option>
              <option value="WIRE">Wires</option>
            </select>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500 space-y-1">
            <p className="font-semibold text-slate-700">No matching transactions found</p>
            <p>Try resetting the search query or status filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Reference / Date</th>
                  <th className="px-5 py-3.5">Counterparty</th>
                  <th className="px-5 py-3.5">Description</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Amount</th>
                  <th className="px-5 py-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((tx) => {
                  const isCredit = tx.receiverName === user.fullName || tx.transactionType === 'DEPOSIT';
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-slate-900 block">{tx.reference}</span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(tx.createdAt).toLocaleDateString()} {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {isCredit ? tx.senderName : tx.receiverName}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          {isCredit ? (tx.senderAccountNumber || 'ACH') : (tx.receiverAccountNumber || 'N/A')}
                        </p>
                      </td>

                      <td className="px-5 py-4 max-w-xs truncate">
                        <span className="font-medium text-slate-800">{tx.narration}</span>
                        {tx.reviewNotes && (
                          <span className="block text-[10px] text-amber-700 font-mono mt-0.5">
                            Note: {tx.reviewNotes}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                          {tx.transactionType}
                        </span>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        {tx.status === 'COMPLETED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-700">
                            <CheckCircle2 className="w-3 h-3" /> Settled
                          </span>
                        )}
                        {tx.status === 'PENDING' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">
                            <Clock className="w-3 h-3" /> Pending Review
                          </span>
                        )}
                        {tx.status === 'FROZEN' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                            <ShieldAlert className="w-3 h-3" /> Security Hold
                          </span>
                        )}
                        {tx.status === 'REJECTED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                            <XCircle className="w-3 h-3" /> Rejected
                          </span>
                        )}
                      </td>

                      <td className={`px-5 py-4 text-right font-mono font-bold whitespace-nowrap text-sm ${
                        isCredit ? 'text-green-700' : 'text-slate-900'
                      }`}>
                        {isCredit ? '+' : '-'}${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="px-5 py-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => onOpenReceipt(tx.id)}
                            className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="View Official Receipt"
                          >
                            <Receipt className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onOpenDispute(tx.reference)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            title="Dispute / Open Support Ticket"
                          >
                            <HelpCircle className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
