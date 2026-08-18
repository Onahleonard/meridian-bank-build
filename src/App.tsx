import React, { useState, useEffect, useCallback } from 'react';
import {
  User,
  Account,
  Transaction,
  Beneficiary,
  Notification,
  BankContactDetails,
} from './types.ts';
import {
  fetchCurrentUser,
  fetchAllUsers,
  fetchAccounts,
  fetchTransactions,
  fetchBeneficiaries,
  fetchNotifications,
  fetchBankInfo,
  switchSessionUser,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from './lib/api.ts';
import { Navbar } from './components/Navbar.tsx';
import { ReceiptModal } from './components/ReceiptModal.tsx';
import { StatementModal } from './components/StatementModal.tsx';

// Public Home & Auth Views
import { HomePage } from './components/home/HomePage.tsx';
import { LoginView } from './components/auth/LoginView.tsx';

// Customer Views
import { DashboardOverview } from './components/customer/DashboardOverview.tsx';
import { AccountsView } from './components/customer/AccountsView.tsx';
import { TransferView } from './components/customer/TransferView.tsx';
import { DepositView } from './components/customer/DepositView.tsx';
import { TransactionsView } from './components/customer/TransactionsView.tsx';
import { BeneficiariesView } from './components/customer/BeneficiariesView.tsx';
import { SupportView } from './components/customer/SupportView.tsx';
import { SecurityView } from './components/customer/SecurityView.tsx';
import { BankInfoView } from './components/customer/BankInfoView.tsx';

// Admin Views
import { AdminDashboard } from './components/admin/AdminDashboard.tsx';
import { AdminTransactionsView } from './components/admin/AdminTransactionsView.tsx';
import { AdminCustomersView } from './components/admin/AdminCustomersView.tsx';
import { AdminAccountsView } from './components/admin/AdminAccountsView.tsx';
import { AdminSuspiciousView } from './components/admin/AdminSuspiciousView.tsx';
import { AdminSupportView } from './components/admin/AdminSupportView.tsx';
import { AdminAuditLogsView } from './components/admin/AdminAuditLogsView.tsx';
import { AdminSettingsView } from './components/admin/AdminSettingsView.tsx';

import {
  LayoutDashboard,
  Wallet,
  Send,
  PlusCircle,
  History,
  Users,
  HelpCircle,
  Shield,
  Building2,
  Clock,
  ShieldAlert,
  Settings,
  FileText,
  Home,
  LogOut,
  Sparkles,
  Menu,
  X,
} from 'lucide-react';

export default function App() {
  const [viewMode, setViewMode] = useState<'app' | 'home' | 'login'>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [bankInfo, setBankInfo] = useState<BankContactDetails>({
    institutionName: 'Meridian Bank N.A.',
    routingNumber: '122000496',
    swiftBic: 'MRDNUS33XXX',
    supportPhone: '1-800-555-MERIDIAN',
    supportEmail: 'compliance@meridianbank.internal',
    headquartersAddress: '742 Financial Boulevard, Suite 1900, New York, NY 10005',
    workingHours: '24/7 Priority Clearing Desk',
    approvalThreshold: 10000,
  });

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [loading, setLoading] = useState(true);

  // Modals
  const [receiptTxId, setReceiptTxId] = useState<string | null>(null);
  const [statementAccId, setStatementAccId] = useState<string | null>(null);
  const [disputeTxRef, setDisputeTxRef] = useState<string | undefined>(undefined);

  const loadData = useCallback(async () => {
    try {
      const [user, users, accs, txs, bens, notifs, bInfo] = await Promise.all([
        fetchCurrentUser().catch(() => null),
        fetchAllUsers().catch(() => []),
        fetchAccounts().catch(() => []),
        fetchTransactions().catch(() => []),
        fetchBeneficiaries().catch(() => []),
        fetchNotifications().catch(() => []),
        fetchBankInfo().catch(() => ({
          institutionName: 'Meridian Bank N.A.',
          routingNumber: '122000496',
          swiftBic: 'MRDNUS33XXX',
          supportPhone: '1-800-555-MERIDIAN',
          supportEmail: 'compliance@meridianbank.internal',
          headquartersAddress: '742 Financial Boulevard, Suite 1900, New York, NY 10005',
          workingHours: '24/7 Priority Clearing Desk',
          approvalThreshold: 10000,
        })),
      ]);

      if (user) {
        setCurrentUser(user);
      } else if (!currentUser) {
        // Safe default active customer session if server is initializing
        setCurrentUser({
          id: 'usr-cust-01',
          username: 'trevor_kele',
          email: 'trevor.kele@gmail.com',
          fullName: 'Trevor Kele',
          phone: '+1 (555) 438-9021',
          role: 'customer',
          status: 'active',
          twoFactorEnabled: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }

      if (users.length > 0) setAllUsers(users);
      setAccounts(accs);
      setTransactions(txs);
      setBeneficiaries(bens);
      setNotifications(notifs);
      setBankInfo(bInfo);
    } catch (err) {
      console.error('Failed to load bank state:', err);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadData();
    const timer = setInterval(() => {
      loadData();
    }, 15000);
    return () => clearInterval(timer);
  }, [loadData]);

  const handleSwitchUser = async (userId: string) => {
    try {
      setLoading(true);
      await switchSessionUser(userId);
      setViewMode('app');
      setActiveTab('dashboard');
      await loadData();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    await markNotificationAsRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleOpenDispute = (txRef: string) => {
    setDisputeTxRef(txRef);
    setActiveTab('support');
  };

  const handleSendToBeneficiary = (ben: Beneficiary) => {
    setActiveTab('transfer');
  };

  if (loading && !currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white space-y-4 font-sans">
        <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center font-bold text-xl text-white shadow-lg shadow-blue-500/30 animate-pulse">
          M
        </div>
        <p className="text-xs font-mono tracking-widest uppercase text-slate-400">
          Initializing Meridian Bank Central Core...
        </p>
      </div>
    );
  }

  // 1. PUBLIC HOME PAGE VIEW
  if (viewMode === 'home') {
    return (
      <HomePage
        onNavigateToLogin={() => setViewMode('login')}
      />
    );
  }

  // 2. AUTH / LOGIN VIEW
  if (viewMode === 'login') {
    return (
      <LoginView
        onLogin={(userId) => {
          handleSwitchUser(userId);
        }}
        onBackToHome={() => setViewMode('home')}
      />
    );
  }

  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'admin';
  const pendingCount = transactions.filter((t) => t.status === 'PENDING').length;
  const unreadTickets = 3;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 antialiased selection:bg-blue-600 selection:text-white">
      {/* Top Main Navigation Bar */}
      <Navbar
        currentUser={currentUser}
        allUsers={allUsers}
        notifications={notifications}
        onSwitchUser={handleSwitchUser}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllRead}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenStatement={() => accounts.length > 0 && setStatementAccId(accounts[0].id)}
        onNavigateHome={() => setViewMode('home')}
        onSignOut={() => setViewMode('login')}
      />

      {/* Main Framework Layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col md:flex-row">
        {/* Dark Sidebar in Professional Polish Aesthetic */}
        <aside className="w-full md:w-64 bg-slate-900 flex flex-col shrink-0 text-slate-300 md:min-h-[calc(100vh-4rem)] border-r border-slate-800">
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center font-bold text-white shadow-xs">
                M
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight text-white uppercase leading-none">
                  MERIDIAN <span className="text-blue-400">BANK</span>
                </h1>
                <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-widest font-mono">
                  {isAdmin ? 'Central Administration' : 'Escrow Online Banking'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Toggle navigation"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          <nav onClick={() => setMobileMenuOpen(false)} className={`${mobileMenuOpen ? 'block' : 'hidden'} md:block flex-1 p-3 space-y-1 overflow-y-auto`}>
            {isAdmin && (
              <button
                onClick={() => setViewMode('home')}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-xs text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer mb-2 border border-slate-800"
              >
                <Home className="w-4 h-4 text-blue-400" />
                <span>Bank Home</span>
              </button>
            )}

            {/* Admin Sidebar Navigation */}
            {isAdmin ? (
              <>
                <div className="text-[11px] uppercase text-slate-500 font-semibold px-3 py-2 tracking-wider">
                  Administration
                </div>

                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'dashboard'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>Executive Dashboard</span>
                </button>

                <button
                  onClick={() => setActiveTab('pending-tx')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'pending-tx'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>Pending Approvals</span>
                  </div>
                  {pendingCount > 0 && (
                    <span className="bg-amber-500 text-slate-950 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                      {pendingCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('customers')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'customers'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>Customer Accounts</span>
                </button>

                <button
                  onClick={() => setActiveTab('accounts')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'accounts'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Wallet className="w-4 h-4 shrink-0" />
                  <span>Account Balances & Holds</span>
                </button>

                <button
                  onClick={() => setActiveTab('transactions')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'transactions'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <History className="w-4 h-4 shrink-0" />
                  <span>Ledger & History</span>
                </button>

                <button
                  onClick={() => setActiveTab('suspicious')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'suspicious'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400" />
                  <span>AML & Fraud Monitor</span>
                </button>

                <button
                  onClick={() => setActiveTab('audit-logs')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'audit-logs'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>Audit Logs</span>
                </button>

                <button
                  onClick={() => setActiveTab('support')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'support'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <HelpCircle className="w-4 h-4 shrink-0" />
                    <span>Support Inbox</span>
                  </div>
                  <span className="bg-amber-500 text-slate-900 text-[10px] px-1.5 rounded-full font-bold">
                    {unreadTickets}
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('settings')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'settings'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Settings className="w-4 h-4 shrink-0" />
                  <span>Bank Parameters</span>
                </button>
              </>
            ) : (
              /* Customer Sidebar Navigation */
              <>
                <div className="text-[11px] uppercase text-slate-500 font-semibold px-3 py-2 tracking-wider">
                  Customer Accounts
                </div>

                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'dashboard'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>Customer Dashboard</span>
                </button>

                <button
                  onClick={() => setActiveTab('accounts')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'accounts'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Wallet className="w-4 h-4 shrink-0" />
                  <span>Checking & Savings</span>
                </button>

                <div className="pt-3 text-[11px] uppercase text-slate-500 font-semibold px-3 py-2 tracking-wider">
                  Money Movements
                </div>

                <button
                  onClick={() => setActiveTab('transfer')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'transfer'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>Send Money / Wire</span>
                </button>

                <button
                  onClick={() => setActiveTab('deposit')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'deposit'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <PlusCircle className="w-4 h-4 shrink-0" />
                  <span>Deposit Funds</span>
                </button>

                <button
                  onClick={() => setActiveTab('transactions')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'transactions'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <History className="w-4 h-4 shrink-0" />
                  <span>Transaction Ledger</span>
                </button>

                <button
                  onClick={() => setActiveTab('beneficiaries')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'beneficiaries'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>Saved Beneficiaries</span>
                </button>

                <div className="pt-3 text-[11px] uppercase text-slate-500 font-semibold px-3 py-2 tracking-wider">
                  Support & Security
                </div>

                <button
                  onClick={() => setActiveTab('support')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'support'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <HelpCircle className="w-4 h-4 shrink-0" />
                  <span>Support & Disputes</span>
                </button>

                <button
                  onClick={() => setActiveTab('security')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'security'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Shield className="w-4 h-4 shrink-0" />
                  <span>Security & 2FA</span>
                </button>

                <button
                  onClick={() => setActiveTab('bank-info')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
                    activeTab === 'bank-info'
                      ? 'bg-blue-600/10 text-blue-400 border-l-4 border-blue-500'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>Wire Coordinates</span>
                </button>
              </>
            )}
          </nav>

          {/* User Tag Footer & Sign Out */}
          <div className={`${mobileMenuOpen ? 'flex' : 'hidden'} md:flex p-4 mt-auto border-t border-slate-800 bg-slate-950/50 items-center justify-between`}>
            <div className="flex items-center gap-3 truncate">
              <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center font-bold text-xs text-white shrink-0">
                {currentUser.fullName.charAt(0)}
              </div>
              <div className="truncate">
                <p className="text-xs font-medium text-white truncate">{currentUser.fullName}</p>
                <p className="text-[10px] text-slate-400 font-mono">
                  {isAdmin ? 'Admin • Backoffice' : 'Customer • FDIC Insured'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setViewMode('login')}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Sign Out to Login Portal"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 bg-slate-50 p-6 sm:p-8 space-y-6">
          {/* CUSTOMER PORTAL VIEWS */}
          {!isAdmin && (
            <>
              {activeTab === 'dashboard' && (
                <DashboardOverview
                  user={currentUser}
                  accounts={accounts}
                  transactions={transactions}
                  beneficiaries={beneficiaries}
                  onSelectTab={setActiveTab}
                  onOpenReceipt={(id) => setReceiptTxId(id)}
                  onOpenStatement={(accId) => setStatementAccId(accId)}
                />
              )}

              {activeTab === 'accounts' && (
                <AccountsView
                  user={currentUser}
                  accounts={accounts}
                  bankInfo={bankInfo}
                  onOpenStatement={(accId) => setStatementAccId(accId)}
                  onSelectTab={setActiveTab}
                />
              )}

              {activeTab === 'transfer' && (
                <TransferView
                  user={currentUser}
                  accounts={accounts}
                  beneficiaries={beneficiaries}
                  onTransferSuccess={() => loadData()}
                  onOpenReceipt={(id) => setReceiptTxId(id)}
                />
              )}

              {activeTab === 'deposit' && (
                <DepositView
                  user={currentUser}
                  accounts={accounts}
                  onDepositSuccess={() => loadData()}
                  onOpenReceipt={(id) => setReceiptTxId(id)}
                />
              )}

              {activeTab === 'transactions' && (
                <TransactionsView
                  user={currentUser}
                  transactions={transactions}
                  onOpenReceipt={(id) => setReceiptTxId(id)}
                  onOpenDispute={handleOpenDispute}
                />
              )}

              {activeTab === 'beneficiaries' && (
                <BeneficiariesView
                  beneficiaries={beneficiaries}
                  onRefresh={loadData}
                  onSendToBeneficiary={handleSendToBeneficiary}
                />
              )}

              {activeTab === 'support' && (
                <SupportView
                  user={currentUser}
                  initialTransactionRef={disputeTxRef}
                />
              )}

              {activeTab === 'security' && <SecurityView user={currentUser} />}

              {activeTab === 'bank-info' && <BankInfoView bankInfo={bankInfo} />}
            </>
          )}

          {/* ADMIN VIEWS */}
          {isAdmin && (
            <>
              {activeTab === 'dashboard' && (
                <AdminDashboard
                  adminUser={currentUser}
                  transactions={transactions}
                  accounts={accounts}
                  onSelectAdminTab={setActiveTab}
                  onRefreshData={loadData}
                  onOpenReceipt={(id) => setReceiptTxId(id)}
                />
              )}

              {activeTab === 'pending-tx' && (
                <AdminTransactionsView
                  transactions={transactions}
                  accounts={accounts}
                  users={allUsers}
                  onRefresh={loadData}
                  onOpenReceipt={(id) => setReceiptTxId(id)}
                  initialFilter="PENDING"
                />
              )}

              {activeTab === 'transactions' && (
                <AdminTransactionsView
                  transactions={transactions}
                  accounts={accounts}
                  users={allUsers}
                  onRefresh={loadData}
                  onOpenReceipt={(id) => setReceiptTxId(id)}
                  initialFilter="ALL"
                />
              )}

              {activeTab === 'customers' && (
                <AdminCustomersView
                  users={allUsers}
                  accounts={accounts}
                  onRefresh={loadData}
                  onOpenStatement={(accId) => setStatementAccId(accId)}
                />
              )}

              {activeTab === 'accounts' && (
                <AdminAccountsView
                  accounts={accounts}
                  users={allUsers}
                  onRefresh={loadData}
                  onOpenStatement={(accId) => setStatementAccId(accId)}
                />
              )}

              {activeTab === 'suspicious' && (
                <AdminSuspiciousView
                  transactions={transactions}
                  accounts={accounts}
                  users={allUsers}
                  onRefresh={loadData}
                  onOpenReceipt={(id) => setReceiptTxId(id)}
                />
              )}

              {activeTab === 'support' && <AdminSupportView adminUser={currentUser} />}

              {activeTab === 'audit-logs' && <AdminAuditLogsView />}

              {activeTab === 'settings' && (
                <AdminSettingsView
                  bankInfo={bankInfo}
                  onUpdateBankInfo={(info) => setBankInfo(info)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Global Official Modals */}
      <ReceiptModal
        isOpen={!!receiptTxId}
        transactionId={receiptTxId}
        onClose={() => setReceiptTxId(null)}
      />

      <StatementModal
        isOpen={!!statementAccId}
        accountId={statementAccId}
        onClose={() => setStatementAccId(null)}
      />
    </div>
  );
}
