import React, { useState } from 'react';
import { Transaction, Account, User } from '../../types.ts';
import {
  approveTransaction,
  rejectTransaction,
  freezeTransaction,
  unfreezeTransaction,
  createCustomTransaction,
  updateAdminTransaction,
  deleteAdminTransaction,
  sortAdminTransactions,
} from '../../lib/api.ts';
import {
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Clock,
  Receipt,
  Unlock,
  Eye,
  AlertTriangle,
  Plus,
  Edit2,
  Trash2,
  ArrowUpDown,
  Calendar,
  Layers,
  Sparkles,
} from 'lucide-react';

interface Props {
  transactions: Transaction[];
  accounts?: Account[];
  users?: User[];
  onRefresh: () => void;
  onOpenReceipt: (txId: string) => void;
  initialFilter?: string;
}

export const AdminTransactionsView: React.FC<Props> = ({
  transactions,
  accounts = [],
  users = [],
  onRefresh,
  onOpenReceipt,
  initialFilter = 'ALL',
}) => {
  const [statusFilter, setStatusFilter] = useState(initialFilter);
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingTxId, setLoadingTxId] = useState<string | null>(null);

  // Selected Tx Detail Modal
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  // Custom Transaction Modal State
  const [showCreateTxModal, setShowCreateTxModal] = useState(false);
  const [txSenderAccId, setTxSenderAccId] = useState('');
  const [txReceiverAccId, setTxReceiverAccId] = useState('');
  const [txSenderName, setTxSenderName] = useState('');
  const [txReceiverName, setTxReceiverName] = useState('');
  const [txAmount, setTxAmount] = useState('5000');
  const [txType, setTxType] = useState('TRANSFER');
  const [txStatus, setTxStatus] = useState('COMPLETED');
  const [txReference, setTxReference] = useState('');
  const [txNarration, setTxNarration] = useState('');
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 16));
  const [txUpdateBalances, setTxUpdateBalances] = useState(true);
  const [createTxLoading, setCreateTxLoading] = useState(false);
  const [createTxError, setCreateTxError] = useState('');

  // Edit Transaction Modal State
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editSenderName, setEditSenderName] = useState('');
  const [editReceiverName, setEditReceiverName] = useState('');
  const [editNarration, setEditNarration] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [editType, setEditType] = useState('');
  const [editReference, setEditReference] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');

  const filtered = transactions.filter((t) => {
    if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const match =
        t.reference.toLowerCase().includes(q) ||
        t.senderName.toLowerCase().includes(q) ||
        t.receiverName.toLowerCase().includes(q) ||
        t.narration.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const handleApprove = async (id: string) => {
    const note = prompt('Enter compliance authorization note:', 'Verified via AML threshold rules');
    if (note !== null) {
      try {
        setLoadingTxId(id);
        await approveTransaction(id, note);
        onRefresh();
        if (selectedTx?.id === id) setSelectedTx(null);
      } catch (err: any) {
        alert(err.message || 'Approval failed');
      } finally {
        setLoadingTxId(null);
      }
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Enter reason for administrative rejection:', 'Failed compliance & recipient verification');
    if (reason) {
      try {
        setLoadingTxId(id);
        await rejectTransaction(id, reason);
        onRefresh();
        if (selectedTx?.id === id) setSelectedTx(null);
      } catch (err: any) {
        alert(err.message || 'Rejection failed');
      } finally {
        setLoadingTxId(null);
      }
    }
  };

  const handleFreeze = async (id: string) => {
    const reason = prompt('Enter reason for transaction freeze hold:', 'AML Suspicious Activity Hold');
    if (reason) {
      try {
        setLoadingTxId(id);
        await freezeTransaction(id, reason);
        onRefresh();
        if (selectedTx?.id === id) setSelectedTx(null);
      } catch (err: any) {
        alert(err.message || 'Freeze failed');
      } finally {
        setLoadingTxId(null);
      }
    }
  };

  const handleUnfreeze = async (id: string) => {
    const reason = prompt('Enter reason for releasing transaction hold:', 'Customer KYC re-verified');
    if (reason !== null) {
      try {
        setLoadingTxId(id);
        await unfreezeTransaction(id, reason);
        onRefresh();
        if (selectedTx?.id === id) setSelectedTx(null);
      } catch (err: any) {
        alert(err.message || 'Unfreeze failed');
      } finally {
        setLoadingTxId(null);
      }
    }
  };

  const handleOpenCreateModal = () => {
    setShowCreateTxModal(true);
    setTxReference(`TXN-LEO-${Math.floor(100000 + Math.random() * 900000)}`);
    setTxDate(new Date().toISOString().slice(0, 16));
    setTxNarration('Treasury Wire Credit & Settlement');
    setCreateTxError('');
  };

  const handleCreateCustomTx = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateTxError('');
    try {
      setCreateTxLoading(true);
      const parsedAmount = parseFloat(txAmount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        setCreateTxError('Please enter a valid positive amount.');
        return;
      }

      await createCustomTransaction({
        senderAccountId: txSenderAccId || undefined,
        receiverAccountId: txReceiverAccId || undefined,
        senderName: txSenderName || 'Federal Clearing Desk',
        receiverName: txReceiverName || 'Beneficiary Account',
        amount: parsedAmount,
        currency: 'USD',
        transactionType: txType,
        status: txStatus,
        reference: txReference,
        narration: txNarration,
        createdAt: new Date(txDate).toISOString(),
        updateBalances: txUpdateBalances,
      });

      setShowCreateTxModal(false);
      onRefresh();
    } catch (err: any) {
      setCreateTxError(err.message || 'Failed to create transaction');
    } finally {
      setCreateTxLoading(false);
    }
  };

  const handleOpenEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setEditAmount(tx.amount.toString());
    setEditSenderName(tx.senderName);
    setEditReceiverName(tx.receiverName);
    setEditNarration(tx.narration);
    setEditStatus(tx.status);
    setEditType(tx.transactionType);
    setEditReference(tx.reference);
    setEditDate(new Date(tx.createdAt).toISOString().slice(0, 16));
    setEditError('');
  };

  const handleSaveEditTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx) return;
    setEditError('');
    try {
      setEditLoading(true);
      const parsedAmount = parseFloat(editAmount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        setEditError('Please enter a valid positive amount.');
        return;
      }

      await updateAdminTransaction(editingTx.id, {
        amount: parsedAmount,
        senderName: editSenderName,
        receiverName: editReceiverName,
        narration: editNarration,
        status: editStatus as any,
        transactionType: editType as any,
        reference: editReference,
        createdAt: new Date(editDate).toISOString(),
      });

      setEditingTx(null);
      onRefresh();
    } catch (err: any) {
      setEditError(err.message || 'Failed to update transaction');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteTx = async (tx: Transaction) => {
    if (confirm(`Are you sure you want to permanently delete transaction ${tx.reference} ($${tx.amount.toLocaleString()}) from the ledger?`)) {
      try {
        await deleteAdminTransaction(tx.id);
        onRefresh();
      } catch (err: any) {
        alert(err.message || 'Failed to delete transaction');
      }
    }
  };

  const handleSort = async (sortBy: 'date' | 'amount', order: 'asc' | 'desc') => {
    try {
      await sortAdminTransactions(sortBy, order);
      onRefresh();
    } catch (err: any) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Transaction History & Ledger Management
              </h1>
              <p className="text-xs text-slate-500">
                Arrange history records, insert custom/backdated transactions, and manage approvals
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Custom Transaction
          </button>
        </div>
      </div>

      {/* Filter Tabs, Sort Controls & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto w-full md:w-auto">
            {['ALL', 'PENDING', 'COMPLETED', 'FROZEN', 'REJECTED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {st === 'ALL' ? 'All Transactions' : st}
              </button>
            ))}
          </div>

          {/* Quick Sort / Arrange Buttons */}
          <div className="flex items-center gap-1.5 w-full md:w-auto justify-end">
            <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider mr-1">
              Arrange:
            </span>
            <button
              onClick={() => handleSort('date', 'desc')}
              className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
              title="Newest transactions first"
            >
              Date ↓
            </button>
            <button
              onClick={() => handleSort('date', 'asc')}
              className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
              title="Oldest transactions first"
            >
              Date ↑
            </button>
            <button
              onClick={() => handleSort('amount', 'desc')}
              className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
              title="Highest amount first"
            >
              Amount ↓
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search reference, sender, recipient, or memo..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden transition-all"
          />
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-5 py-3.5">Reference / Date</th>
                <th className="px-5 py-3.5">Sender & Recipient</th>
                <th className="px-5 py-3.5">Type & Narration</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions & Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400">
                    No transactions match the selected criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((t) => {
                  const isPending = t.status === 'PENDING';
                  const isFrozen = t.status === 'FROZEN';
                  const isCompleted = t.status === 'COMPLETED';

                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900">{t.reference}</div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 font-mono">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {new Date(t.createdAt).toLocaleDateString()} {new Date(t.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="space-y-0.5">
                          <p className="text-slate-900 font-semibold">
                            <span className="text-slate-400 font-normal">From:</span> {t.senderName}
                          </p>
                          <p className="text-slate-600 text-[11px]">
                            <span className="text-slate-400">To:</span> {t.receiverName}
                          </p>
                        </div>
                      </td>

                      <td className="px-5 py-4 max-w-xs">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-700">
                          {t.transactionType}
                        </span>
                        <p className="text-slate-600 text-[11px] mt-1 truncate" title={t.narration}>
                          {t.narration || 'No memo provided'}
                        </p>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-slate-900 text-sm">
                          ${t.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                        <span className="text-[10px] text-slate-400 ml-1 font-mono">{t.currency}</span>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isCompleted
                              ? 'bg-emerald-50 text-emerald-700'
                              : isPending
                              ? 'bg-amber-50 text-amber-700'
                              : isFrozen
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {isCompleted && <CheckCircle2 className="w-3 h-3" />}
                          {isPending && <Clock className="w-3 h-3" />}
                          {isFrozen && <ShieldAlert className="w-3 h-3" />}
                          {isPending ? 'Awaiting Approval' : t.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Approval / Rejection buttons for pending */}
                          {isPending && (
                            <>
                              <button
                                onClick={() => handleApprove(t.id)}
                                disabled={loadingTxId === t.id}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-lg shadow-2xs transition-colors cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleReject(t.id)}
                                disabled={loadingTxId === t.id}
                                className="px-2.5 py-1 bg-slate-200 hover:bg-rose-100 hover:text-rose-700 text-slate-700 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {/* Edit Transaction */}
                          <button
                            onClick={() => handleOpenEditModal(t)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Transaction Details & Date"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* View Receipt */}
                          <button
                            onClick={() => onOpenReceipt(t.id)}
                            className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="View Official Receipt"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete Transaction */}
                          <button
                            onClick={() => handleDeleteTx(t)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Transaction from Ledger"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Custom Transaction Modal */}
      {showCreateTxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-blue-600" /> Insert Custom Transaction Record
                </h3>
                <p className="text-xs text-slate-500">
                  Inject deposits, historical transfers, or backdated clearing ledger records
                </p>
              </div>
            </div>

            {createTxError && (
              <div className="p-3 bg-rose-50 text-rose-900 text-xs rounded-xl border border-rose-200">
                {createTxError}
              </div>
            )}

            <form onSubmit={handleCreateCustomTx} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Transaction Reference</label>
                  <input
                    type="text"
                    required
                    value={txReference}
                    onChange={(e) => setTxReference(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Transaction Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sender Name</label>
                  <input
                    type="text"
                    required
                    value={txSenderName}
                    onChange={(e) => setTxSenderName(e.target.value)}
                    placeholder="e.g. Federal Clearing Desk"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Recipient Name</label>
                  <input
                    type="text"
                    required
                    value={txReceiverName}
                    onChange={(e) => setTxReceiverName(e.target.value)}
                    placeholder="e.g. Trevor Kele"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {accounts.length > 0 && (
                <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Link Sender Account</label>
                    <select
                      value={txSenderAccId}
                      onChange={(e) => setTxSenderAccId(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                    >
                      <option value="">External / Treasury Source</option>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.accountNumber} ({a.accountType}) - ${a.balance.toLocaleString()}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Link Recipient Account</label>
                    <select
                      value={txReceiverAccId}
                      onChange={(e) => setTxReceiverAccId(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                    >
                      <option value="">External Recipient</option>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.accountNumber} ({a.accountType}) - ${a.balance.toLocaleString()}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount ($ USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-sm font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Type</label>
                  <select
                    value={txType}
                    onChange={(e) => setTxType(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                  >
                    <option value="DEPOSIT">DEPOSIT</option>
                    <option value="TRANSFER">TRANSFER</option>
                    <option value="WIRE">WIRE</option>
                    <option value="CHECK_DEPOSIT">CHECK DEPOSIT</option>
                    <option value="CARD_PURCHASE">CARD PURCHASE</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={txStatus}
                    onChange={(e) => setTxStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                  >
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="PENDING">PENDING</option>
                    <option value="FROZEN">FROZEN</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Transaction Narration / Memo</label>
                <input
                  type="text"
                  required
                  value={txNarration}
                  onChange={(e) => setTxNarration(e.target.value)}
                  placeholder="e.g. Treasury Wire Settlement"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={txUpdateBalances}
                  onChange={(e) => setTxUpdateBalances(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
                <span className="text-[11px] text-slate-700 font-medium">
                  Automatically adjust sender/receiver account balances on completion
                </span>
              </label>

              <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateTxModal(false)}
                  className="flex-1 py-2.5 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTxLoading}
                  className="flex-1 py-2.5 font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {createTxLoading ? 'Injecting...' : 'Insert Transaction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Transaction Modal */}
      {editingTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Edit2 className="w-4 h-4 text-blue-600" /> Edit Transaction Record
                </h3>
                <p className="text-xs text-slate-500 font-mono">Reference: {editingTx.reference}</p>
              </div>
            </div>

            {editError && (
              <div className="p-3 bg-rose-50 text-rose-900 text-xs rounded-xl border border-rose-200">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEditTx} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Reference</label>
                  <input
                    type="text"
                    required
                    value={editReference}
                    onChange={(e) => setEditReference(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Timestamp / Date</label>
                  <input
                    type="datetime-local"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sender Name</label>
                  <input
                    type="text"
                    required
                    value={editSenderName}
                    onChange={(e) => setEditSenderName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Recipient Name</label>
                  <input
                    type="text"
                    required
                    value={editReceiverName}
                    onChange={(e) => setEditReceiverName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount ($ USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-sm font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Type</label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                  >
                    <option value="DEPOSIT">DEPOSIT</option>
                    <option value="TRANSFER">TRANSFER</option>
                    <option value="WIRE">WIRE</option>
                    <option value="CHECK_DEPOSIT">CHECK DEPOSIT</option>
                    <option value="CARD_PURCHASE">CARD PURCHASE</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                  >
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="PENDING">PENDING</option>
                    <option value="FROZEN">FROZEN</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Narration / Memo</label>
                <input
                  type="text"
                  required
                  value={editNarration}
                  onChange={(e) => setEditNarration(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingTx(null)}
                  className="flex-1 py-2.5 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="flex-1 py-2.5 font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {editLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
