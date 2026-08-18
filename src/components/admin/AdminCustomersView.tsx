import React, { useState } from 'react';
import { User, Account } from '../../types.ts';
import { createCustomer, updateUserStatus, adjustAccountBalance } from '../../lib/api.ts';
import {
  Users,
  Plus,
  Search,
  Wallet,
  Sliders,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

interface Props {
  users: User[];
  accounts: Account[];
  onRefresh: () => void;
  onOpenStatement?: (accountId: string) => void;
}

export const AdminCustomersView: React.FC<Props> = ({
  users,
  accounts,
  onRefresh,
  onOpenStatement,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // New Customer Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [checkingAccountNumber, setCheckingAccountNumber] = useState('');
  const [savingsAccountNumber, setSavingsAccountNumber] = useState('');
  const [initialCheckingBalance, setInitialCheckingBalance] = useState('25000');
  const [initialSavingsBalance, setInitialSavingsBalance] = useState('50000');
  const [seedTransactions, setSeedTransactions] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Quick Balance Adjustment Modal
  const [selectedUserForBalance, setSelectedUserForBalance] = useState<User | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [newBalanceInput, setNewBalanceInput] = useState<string>('');
  const [adjustmentReason, setAdjustmentReason] = useState<string>('Administrative balance override & deposit verification');
  const [recordAdjustmentTx, setRecordAdjustmentTx] = useState<boolean>(true);
  const [adjusting, setAdjusting] = useState(false);
  const [adjustError, setAdjustError] = useState('');

  const generateRandomAccountNumbers = () => {
    setCheckingAccountNumber(`100${Math.floor(1000000 + Math.random() * 9000000)}`);
    setSavingsAccountNumber(`200${Math.floor(1000000 + Math.random() * 9000000)}`);
  };

  const handleOpenCreateModal = () => {
    generateRandomAccountNumbers();
    setShowCreateModal(true);
  };

  const filteredUsers = users.filter((u) => {
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      await createCustomer({
        username: username || email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_'),
        fullName,
        email,
        password: password || undefined,
        phone: phone || '+1 (555) 019-2834',
        checkingAccountNumber: checkingAccountNumber || undefined,
        savingsAccountNumber: savingsAccountNumber || undefined,
        initialCheckingBalance: parseFloat(initialCheckingBalance) || 0,
        initialSavingsBalance: parseFloat(initialSavingsBalance) || 0,
        seedInitialTransactions: seedTransactions,
      });
      setShowCreateModal(false);
      setUsername('');
      setFullName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setCheckingAccountNumber('');
      setSavingsAccountNumber('');
      setInitialCheckingBalance('25000');
      setInitialSavingsBalance('50000');
      onRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to provision customer and accounts');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (user: User) => {
    const newStatus = user.status === 'active' || user.status === 'ACTIVE' ? 'SUSPENDED' : 'active';
    const reason = prompt(
      `Enter compliance reason to set customer ${user.fullName} standing to ${newStatus}:`,
      'Periodic account compliance verification'
    );
    if (reason) {
      await updateUserStatus(user.id, newStatus, reason);
      onRefresh();
    }
  };

  const handleOpenBalanceModal = (user: User) => {
    const userAccs = accounts.filter((a) => a.userId === user.id);
    setSelectedUserForBalance(user);
    if (userAccs.length > 0) {
      setSelectedAccountId(userAccs[0].id);
      setNewBalanceInput(userAccs[0].balance.toString());
    } else {
      setSelectedAccountId('');
      setNewBalanceInput('');
    }
    setAdjustError('');
  };

  const handleSaveBalanceAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccountId) return;
    setAdjustError('');
    try {
      setAdjusting(true);
      const parsed = parseFloat(newBalanceInput);
      if (isNaN(parsed) || parsed < 0) {
        setAdjustError('Please specify a valid non-negative balance.');
        return;
      }
      await adjustAccountBalance(
        selectedAccountId,
        parsed,
        adjustmentReason,
        recordAdjustmentTx,
        `Administrative balance adjustment for ${selectedUserForBalance?.fullName || 'Customer'}`
      );
      setSelectedUserForBalance(null);
      onRefresh();
    } catch (err: any) {
      setAdjustError(err.message || 'Failed to update balance');
    } finally {
      setAdjusting(false);
    }
  };

  const selectedAccObj = accounts.find((a) => a.id === selectedAccountId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Customer & Account Management
              </h1>
              <p className="text-xs text-slate-500">
                Provision new accounts, set checking & savings balances, and adjust ledger histories
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={handleOpenCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Provision New Customer
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search customer by name, username, or email..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden transition-all"
          />
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-5 py-3.5">Customer Profile</th>
                <th className="px-5 py-3.5">Contact Information</th>
                <th className="px-5 py-3.5">Role / Standing</th>
                <th className="px-5 py-3.5">Accounts & Balances</th>
                <th className="px-5 py-3.5 text-right">Actions & Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((u) => {
                const userAccounts = accounts.filter((a) => a.userId === u.id);
                const chkAccount = userAccounts.find((a) => a.accountType === 'CHECKING');
                const savAccount = userAccounts.find((a) => a.accountType === 'SAVINGS');
                const totalBal = userAccounts.reduce((sum, a) => sum + a.balance, 0);

                const isActive = u.status === 'active' || u.status === 'ACTIVE';

                return (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 uppercase">
                          {u.fullName.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{u.fullName}</p>
                          <p className="text-[11px] text-slate-400 font-mono">
                            @{u.username} • <span className="text-slate-400 font-mono text-[10px]">{u.id}</span>
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-slate-800 font-medium">{u.email}</p>
                      <p className="text-[11px] text-slate-400 font-mono">{u.phone}</p>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1 items-start">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            u.role === 'admin'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {u.role}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {isActive ? 'Active' : 'Suspended'}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="space-y-1.5 min-w-[240px]">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                          <span>Total Portfolio:</span>
                          <span className="font-mono font-bold text-blue-600">
                            ${totalBal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-slate-100 font-mono">
                          <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                            <span className="text-slate-400 block text-[9px] uppercase font-sans font-semibold">
                              Checking (
                              <span className="font-mono text-slate-600">
                                {chkAccount ? chkAccount.accountNumber : 'N/A'}
                              </span>
                              )
                            </span>
                            <span className="font-bold text-slate-800">
                              ${(chkAccount?.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                          </div>
                          <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                            <span className="text-slate-400 block text-[9px] uppercase font-sans font-semibold">
                              Savings (
                              <span className="font-mono text-slate-600">
                                {savAccount ? savAccount.accountNumber : 'N/A'}
                              </span>
                              )
                            </span>
                            <span className="font-bold text-slate-800">
                              ${(savAccount?.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenBalanceModal(u)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                          title="Set or Adjust Checking & Savings Balances"
                        >
                          <Sliders className="w-3.5 h-3.5" /> Adjust Balances
                        </button>

                        {u.role !== 'admin' && (
                          <button
                            onClick={() => handleToggleStatus(u)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-700'
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {isActive ? 'Suspend' : 'Reactivate'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Provisioning Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Provision New Customer Account</h3>
                <p className="text-xs text-slate-500">
                  Input customer login email, password, account holder name, and custom account details.
                </p>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 text-rose-900 text-xs rounded-xl border border-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreateCustomer} className="space-y-4 text-xs">
              {/* Primary Identity & Login Credentials */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <span className="font-bold text-slate-900 block text-xs uppercase tracking-wider">
                  Customer Credentials & Identity
                </span>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Account Holder Name (Full Legal Name) *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Eleanor Vance"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-medium text-slate-900"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Login Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="customer@example.com"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Customer Login Password
                    </label>
                    <input
                      type="text"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="e.g. BankPass2026"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono text-slate-900"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">Customer can log in using this password</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Username (Optional)</label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Auto-derived from email"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 019-2834"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Account Numbers Section */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 block text-xs uppercase tracking-wider">
                    Production-Grade Account Numbers
                  </span>
                  <button
                    type="button"
                    onClick={generateRandomAccountNumbers}
                    className="text-[10px] text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
                  >
                    Regenerate 10-Digit Numbers
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Checking Account # (10 Digits)
                    </label>
                    <input
                      type="text"
                      required
                      value={checkingAccountNumber}
                      onChange={(e) => setCheckingAccountNumber(e.target.value)}
                      placeholder="100XXXXXXXX"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">Standard Checking (100-series)</span>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Savings Account # (10 Digits)
                    </label>
                    <input
                      type="text"
                      required
                      value={savingsAccountNumber}
                      onChange={(e) => setSavingsAccountNumber(e.target.value)}
                      placeholder="200XXXXXXXX"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">High-Yield Savings (200-series)</span>
                  </div>
                </div>
              </div>

              {/* Balances Section */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 block text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Wallet className="w-4 h-4 text-blue-600" /> Opening Balances Allocation
                  </span>
                  <span className="text-[10px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded font-mono font-bold">
                    Direct Account Funding
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Checking Account Balance ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={initialCheckingBalance}
                      onChange={(e) => setInitialCheckingBalance(e.target.value)}
                      placeholder="25000"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-sm font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">Commercial Checking Balance</span>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Savings Account Balance ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={initialSavingsBalance}
                      onChange={(e) => setInitialSavingsBalance(e.target.value)}
                      placeholder="50000"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-sm font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">High-Yield Savings Balance</span>
                  </div>
                </div>

                <label className="flex items-center gap-2 pt-2 border-t border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={seedTransactions}
                    onChange={(e) => setSeedTransactions(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                  <span className="text-xs text-slate-700 font-medium">
                    Automatically create opening deposit entries in the transaction history ledger
                  </span>
                </label>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Provisioning...' : 'Provision Customer & Balances'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Balance Modal */}
      {selectedUserForBalance && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-blue-600" /> Set / Adjust Account Balance
                </h3>
                <p className="text-xs text-slate-500">
                  Customer: <span className="font-semibold text-slate-800">{selectedUserForBalance.fullName}</span>
                </p>
              </div>
            </div>

            {adjustError && (
              <div className="p-3 bg-rose-50 text-rose-900 text-xs rounded-xl border border-rose-200">
                {adjustError}
              </div>
            )}

            <form onSubmit={handleSaveBalanceAdjustment} className="space-y-4 text-xs">
              {/* Account Selector Tabs */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Select Target Account</label>
                <div className="grid grid-cols-2 gap-2">
                  {accounts
                    .filter((a) => a.userId === selectedUserForBalance.id)
                    .map((acc) => {
                      const isSelected = selectedAccountId === acc.id;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => {
                            setSelectedAccountId(acc.id);
                            setNewBalanceInput(acc.balance.toString());
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500 text-blue-950'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <div className="font-bold uppercase text-[10px] tracking-wider text-slate-500">
                            {acc.accountType}
                          </div>
                          <div className="font-mono text-xs text-slate-400">...{acc.accountNumber.slice(-4)}</div>
                          <div className="font-mono font-bold text-sm mt-1 text-slate-900">
                            ${acc.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>

              {selectedAccObj && (
                <div className="space-y-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      New Balance ($ USD)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={newBalanceInput}
                      onChange={(e) => setNewBalanceInput(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-base font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    />
                  </div>

                  {newBalanceInput && !isNaN(parseFloat(newBalanceInput)) && (
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
                      <span>Adjustment Difference:</span>
                      <span
                        className={`font-bold ${
                          parseFloat(newBalanceInput) - selectedAccObj.balance >= 0
                            ? 'text-emerald-600'
                            : 'text-rose-600'
                        }`}
                      >
                        {parseFloat(newBalanceInput) - selectedAccObj.balance >= 0 ? '+' : ''}
                        $
                        {(parseFloat(newBalanceInput) - selectedAccObj.balance).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Administrative Audit Reason
                    </label>
                    <input
                      type="text"
                      required
                      value={adjustmentReason}
                      onChange={(e) => setAdjustmentReason(e.target.value)}
                      placeholder="e.g. Treasury deposit clearance"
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
                      Generate transaction record in customer ledger
                    </span>
                  </label>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedUserForBalance(null)}
                  className="flex-1 py-2.5 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting || !selectedAccountId}
                  className="flex-1 py-2.5 font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {adjusting ? 'Updating Balance...' : 'Save New Balance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
