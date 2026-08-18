import React, { useState, useEffect } from 'react';
import { User, Transaction, Account } from '../../types.ts';
import {
  fetchAdminMetrics,
  approveTransaction,
  rejectTransaction,
  freezeTransaction,
} from '../../lib/api.ts';
import {
  Clock,
  ShieldAlert,
  Wallet,
  Users,
  Check,
  Ban,
  Eye,
  FileSpreadsheet,
} from 'lucide-react';

interface Props {
  adminUser: User;
  transactions: Transaction[];
  accounts: Account[];
  onSelectAdminTab: (tab: string) => void;
  onRefreshData: () => void;
  onOpenReceipt: (txId: string) => void;
}

export const AdminDashboard: React.FC<Props> = ({
  adminUser,
  transactions,
  accounts,
  onSelectAdminTab,
  onRefreshData,
  onOpenReceipt,
}) => {
  const [metrics, setMetrics] = useState<{
    totalUsers: number;
    totalAccounts: number;
    pendingApprovalsCount: number;
    pendingVolume: number;
    frozenAccountsCount: number;
    frozenTransactionsCount: number;
    openTicketsCount: number;
    totalDeposits: number;
  } | null>(null);

  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadMetrics = async () => {
    try {
      const data = await fetchAdminMetrics();
      setMetrics(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, [transactions, accounts]);

  const pendingTransactions = transactions.filter((t) => t.status === 'PENDING');
  const recentTransactions = transactions.slice(0, 6);

  const handleApprove = async (txId: string) => {
    try {
      setActionLoading(txId);
      await approveTransaction(txId, 'Authorized by Chief Risk Officer');
      onRefreshData();
      loadMetrics();
    } catch (err: any) {
      alert(err.message || 'Approval failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (txId: string) => {
    const reason = prompt('Please enter compliance reason for rejection:', 'Fails AML/KYC wire validation standard');
    if (reason) {
      try {
        setActionLoading(txId);
        await rejectTransaction(txId, reason);
        onRefreshData();
        loadMetrics();
      } catch (err: any) {
        alert(err.message || 'Rejection failed');
      } finally {
        setActionLoading(null);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* 4-Column Professional Polish Metric KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Liquidity */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-tight">Total Liquidity (USD)</p>
          <p className="text-2xl font-bold mt-1 text-slate-900 font-mono">
            ${(metrics?.totalDeposits ?? 1429880).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <p className="text-[10px] text-green-600 font-bold mt-2 flex items-center gap-1">
            <span>↑ 4.2% from last cycle</span>
          </p>
        </div>

        {/* Pending Transfers */}
        <div
          onClick={() => onSelectAdminTab('pending-tx')}
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs cursor-pointer hover:border-amber-400 transition-colors"
        >
          <p className="text-xs font-bold text-slate-500 uppercase tracking-tight">Pending Transfers</p>
          <p className="text-2xl font-bold mt-1 text-amber-600 font-mono">
            {metrics?.pendingApprovalsCount ?? pendingTransactions.length} Items
          </p>
          <p className="text-[10px] text-slate-400 font-bold mt-2">Awaiting manual review</p>
        </div>

        {/* Frozen Accounts */}
        <div
          onClick={() => onSelectAdminTab('accounts')}
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs cursor-pointer hover:border-rose-400 transition-colors"
        >
          <p className="text-xs font-bold text-slate-500 uppercase tracking-tight">Frozen Accounts</p>
          <p className="text-2xl font-bold mt-1 text-rose-600 font-mono">
            {String(metrics?.frozenAccountsCount ?? 3).padStart(2, '0')} Accounts
          </p>
          <p className="text-[10px] text-slate-400 font-bold mt-2">Suspicious pattern detected</p>
        </div>

        {/* Active Sessions */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-tight">Active Sessions</p>
          <p className="text-2xl font-bold mt-1 text-slate-900 font-mono">
            {metrics?.totalUsers ? metrics.totalUsers * 210 : 842} Users
          </p>
          <p className="text-[10px] text-blue-600 font-bold mt-2">Global reach: 18 regions</p>
        </div>
      </section>

      {/* 2-Column Split Layout */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Recent Transaction Requests */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-sm">Recent Transaction Requests</h3>
            <button
              onClick={() => onSelectAdminTab('transactions')}
              className="text-xs text-blue-600 font-semibold hover:underline cursor-pointer"
            >
              View All Activity
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 font-bold border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3">Ref ID</th>
                  <th className="px-6 py-3">Recipient/User</th>
                  <th className="px-6 py-3">Amount</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-bold text-slate-800">
                      {tx.reference}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900 text-xs">{tx.receiverName || tx.senderName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {tx.transactionType} • ****{tx.receiverAccountNumber ? tx.receiverAccountNumber.slice(-4) : '0000'}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-900 font-mono text-xs">
                      ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          tx.status === 'PENDING'
                            ? 'bg-amber-100 text-amber-700'
                            : tx.status === 'COMPLETED'
                            ? 'bg-green-100 text-green-700'
                            : tx.status === 'FROZEN'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {tx.status === 'PENDING' ? 'Pending Approval' : tx.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {tx.status === 'PENDING' ? (
                        <div className="flex gap-2">
                          <button
                            title="Approve Transaction"
                            disabled={actionLoading === tx.id}
                            onClick={() => handleApprove(tx.id)}
                            className="w-7 h-7 flex items-center justify-center bg-green-500 text-white rounded hover:bg-green-600 shadow-xs cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            title="Reject Transaction"
                            disabled={actionLoading === tx.id}
                            onClick={() => handleReject(tx.id)}
                            className="w-7 h-7 flex items-center justify-center bg-slate-900 text-white rounded hover:bg-black shadow-xs cursor-pointer disabled:opacity-50"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => onOpenReceipt(tx.id)}
                          className="text-xs text-blue-600 font-medium hover:underline cursor-pointer"
                        >
                          Details
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-auto p-3 bg-slate-50 text-center border-t border-slate-100">
            <span className="text-[10px] text-slate-400 font-semibold tracking-widest uppercase font-mono">
              Database Node: DB-MAIN-01A (Latency: 14ms)
            </span>
          </div>
        </div>

        {/* Right: System Audit Log & Memory Integrity */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h3 className="font-bold text-slate-800 text-sm">System Audit Log</h3>
            <button
              onClick={() => onSelectAdminTab('audit-logs')}
              className="text-xs text-blue-600 font-semibold hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="space-y-4 flex-1">
            <div className="flex gap-3">
              <div className="w-1 h-10 bg-rose-400 rounded-full shrink-0"></div>
              <div>
                <p className="text-xs font-bold text-slate-900">[SECURITY] Account #881 Frozen</p>
                <p className="text-[10px] text-slate-500">Trigger: Multi-IP Login Attempt</p>
                <p className="text-[10px] text-slate-400 mt-0.5">2 minutes ago</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="w-1 h-10 bg-blue-500 rounded-full shrink-0"></div>
              <div>
                <p className="text-xs font-bold text-slate-900">[ADMIN] Approved TX-902</p>
                <p className="text-[10px] text-slate-500">User: SysAdmin_01 • Logged</p>
                <p className="text-[10px] text-slate-400 mt-0.5">14 minutes ago</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="w-1 h-10 bg-amber-500 rounded-full shrink-0"></div>
              <div>
                <p className="text-xs font-bold text-slate-900">[SUPPORT] New Ticket #441</p>
                <p className="text-[10px] text-slate-500">Subject: Receipt Generation Inquiry</p>
                <p className="text-[10px] text-slate-400 mt-0.5">1 hour ago</p>
              </div>
            </div>
          </div>

          {/* Memory Integrity Block */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="p-3 bg-slate-900 rounded-lg text-white">
              <p className="text-[10px] uppercase font-bold text-slate-400 mb-2 font-mono">Memory Integrity</p>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div className="bg-blue-400 h-full w-[72%]"></div>
              </div>
              <div className="flex justify-between mt-2 text-[10px] font-mono text-slate-400">
                <span>LOAD: 72%</span>
                <span>UPTIME: 14D 4H</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
