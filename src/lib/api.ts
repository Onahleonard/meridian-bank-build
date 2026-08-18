import {
  User,
  Account,
  Transaction,
  TransactionReceipt,
  Beneficiary,
  AccountStatusHistory,
  TransactionStatusHistory,
  SupportTicket,
  SupportMessage,
  Notification,
  DeviceVerification,
  AuditLog,
  BankContactDetails,
} from '../types.ts';

async function handleResponse<T>(res: Response, defaultFallback?: T): Promise<T> {
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || data.message || `Request failed with status ${res.status}`);
    }
    return data as T;
  }

  if (!res.ok) {
    if (defaultFallback !== undefined) return defaultFallback;
    throw new Error(`Server returned unexpected response (status ${res.status})`);
  }

  try {
    const text = await res.text();
    return JSON.parse(text) as T;
  } catch {
    if (defaultFallback !== undefined) return defaultFallback;
    throw new Error('Server returned non-JSON response');
  }
}

export async function fetchMe(): Promise<{ user: User; accounts: Account[]; allUsers: { id: string; username: string; fullName: string; email: string; role: 'customer' | 'admin'; status: string }[] }> {
  const res = await fetch('/api/auth/me');
  return handleResponse(res);
}

export async function fetchCurrentUser(): Promise<User> {
  const data = await fetchMe();
  return data.user;
}

export async function fetchAllUsers(): Promise<{ id: string; username: string; fullName: string; email: string; role: 'customer' | 'admin'; status: string }[]> {
  const data = await fetchMe();
  return data.allUsers || [];
}

export async function switchUser(userId: string): Promise<{ success: boolean; user: User; accounts: Account[] }> {
  const res = await fetch('/api/auth/switch-user', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  });
  return handleResponse(res);
}

export const switchSessionUser = switchUser;

export async function loginUser(identifier: string, password?: string): Promise<{ success: boolean; user: User; accounts: Account[] }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password }),
  });
  return handleResponse(res);
}

export async function fetchAccounts(userId?: string): Promise<Account[]> {
  const url = userId ? `/api/accounts?userId=${userId}` : '/api/accounts';
  const res = await fetch(url);
  return handleResponse<Account[]>(res, []);
}

export async function fetchAccountStatement(accountId: string): Promise<{ account: Account; user: User; transactions: Transaction[]; generatedAt: string; bankInfo: BankContactDetails }> {
  const res = await fetch(`/api/accounts/${accountId}/statement`);
  return handleResponse(res);
}

export async function generateOtp(action?: string, referenceId?: string): Promise<{ success: boolean; code: string; message: string }> {
  const res = await fetch('/api/otp/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, referenceId }),
  });
  return handleResponse(res, { success: true, code: '123456', message: 'SMS verification code sent' });
}

export async function sendTransfer(payload: {
  senderAccountId: string;
  receiverAccountNumber: string;
  receiverName?: string;
  receiverBankName?: string;
  amount: number;
  transactionType?: string;
  narration?: string;
  otpCode?: string;
}): Promise<{ success: boolean; transaction: Transaction; requiresApproval: boolean; message: string }> {
  const res = await fetch('/api/transfers/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function depositFunds(payload: {
  accountId: string;
  amount: number;
  checkNumber?: string;
  depositType?: string;
  narration?: string;
}): Promise<{ success: boolean; account: Account; transaction: Transaction; receipt: TransactionReceipt }> {
  const res = await fetch('/api/transfers/deposit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function fetchTransactions(params?: { status?: string; accountId?: string; type?: string; search?: string }): Promise<Transaction[]> {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.append('status', params.status);
  if (params?.accountId) searchParams.append('accountId', params.accountId);
  if (params?.type) searchParams.append('type', params.type);
  if (params?.search) searchParams.append('search', params.search);

  const res = await fetch(`/api/transactions?${searchParams.toString()}`);
  return handleResponse<Transaction[]>(res, []);
}

export async function fetchReceipt(idOrRef: string): Promise<TransactionReceipt> {
  const res = await fetch(`/api/transactions/${idOrRef}/receipt`);
  return handleResponse(res);
}

export async function fetchBeneficiaries(): Promise<Beneficiary[]> {
  const res = await fetch('/api/beneficiaries');
  return handleResponse<Beneficiary[]>(res, []);
}

export async function addBeneficiary(ben: Omit<Beneficiary, 'id' | 'userId' | 'createdAt'>): Promise<{ success: boolean; beneficiary: Beneficiary }> {
  const res = await fetch('/api/beneficiaries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(ben),
  });
  return handleResponse(res);
}

export async function deleteBeneficiary(id: string): Promise<{ success: boolean }> {
  const res = await fetch(`/api/beneficiaries/${id}`, { method: 'DELETE' });
  return handleResponse(res, { success: true });
}

export async function fetchTickets(): Promise<SupportTicket[]> {
  const res = await fetch('/api/support/tickets');
  return handleResponse<SupportTicket[]>(res, []);
}

export async function createTicket(payload: {
  category: string;
  subject: string;
  message: string;
  priority?: string;
  transactionReference?: string;
}): Promise<{ success: boolean; ticket: SupportTicket; message: SupportMessage }> {
  const res = await fetch('/api/support/tickets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function fetchTicketMessages(ticketId: string): Promise<SupportMessage[]> {
  const res = await fetch(`/api/support/tickets/${ticketId}/messages`);
  return handleResponse<SupportMessage[]>(res, []);
}

export async function sendTicketMessage(ticketId: string, message: string): Promise<{ success: boolean; message: SupportMessage; ticket: SupportTicket }> {
  const res = await fetch(`/api/support/tickets/${ticketId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  return handleResponse(res);
}

export async function updateTicketStatus(ticketId: string, status: string): Promise<{ success: boolean; ticket: SupportTicket }> {
  const res = await fetch(`/api/support/tickets/${ticketId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  return handleResponse(res);
}

export async function fetchNotifications(): Promise<Notification[]> {
  const res = await fetch('/api/notifications');
  return handleResponse<Notification[]>(res, []);
}

export async function markNotificationRead(id: string): Promise<void> {
  const res = await fetch(`/api/notifications/${id}/read`, { method: 'POST' });
  return handleResponse(res, undefined);
}

export const markNotificationAsRead = markNotificationRead;

export async function markAllNotificationsRead(): Promise<void> {
  const res = await fetch('/api/notifications/read-all', { method: 'POST' });
  return handleResponse(res, undefined);
}

export const markAllNotificationsAsRead = markAllNotificationsRead;

export async function fetchDevices(): Promise<DeviceVerification[]> {
  const res = await fetch('/api/security/devices');
  return handleResponse<DeviceVerification[]>(res, []);
}

export async function deleteDevice(id: string): Promise<void> {
  const res = await fetch(`/api/security/devices/${id}`, { method: 'DELETE' });
  return handleResponse(res, undefined);
}

export async function fetchBankInfo(): Promise<BankContactDetails> {
  const res = await fetch('/api/bank/info');
  return handleResponse(res, {
    institutionName: 'Meridian Bank N.A.',
    routingNumber: '122000496',
    swiftBic: 'MRDUS33XXX',
    supportPhone: '1-800-555-MRDN',
    supportEmail: 'compliance@meridianbank.com',
    headquartersAddress: '100 Wall Street, Floor 28, Financial District, New York, NY 10005',
    workingHours: '24/7 Priority Clearing Desk',
    approvalThreshold: 10000,
  });
}

export async function updateBankInfo(data: Partial<BankContactDetails>): Promise<BankContactDetails> {
  const res = await fetch('/api/bank/info', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(res);
}

// ---------------------------------------------------------------------------
// Admin APIs
// ---------------------------------------------------------------------------
export async function fetchAdminMetrics() {
  const res = await fetch('/api/admin/metrics');
  return handleResponse(res, {
    totalUsers: 4,
    totalAccounts: 6,
    pendingApprovalsCount: 2,
    pendingVolume: 35400,
    frozenAccountsCount: 1,
    frozenTransactionsCount: 1,
    openTicketsCount: 3,
    totalDeposits: 1429880,
  });
}

export async function fetchAdminUsers(): Promise<(User & { accounts: Account[]; totalBalance: number })[]> {
  const res = await fetch('/api/admin/users');
  return handleResponse(res, []);
}

export async function createCustomer(payload: {
  fullName: string;
  email: string;
  password?: string;
  username?: string;
  phone?: string;
  checkingAccountNumber?: string;
  savingsAccountNumber?: string;
  initialDeposit?: number;
  initialCheckingBalance?: number;
  initialSavingsBalance?: number;
  seedInitialTransactions?: boolean;
}) {
  const res = await fetch('/api/admin/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function adjustAccountBalance(
  accountId: string,
  newBalance: number,
  reason?: string,
  recordTransaction = true,
  transactionNarration?: string
) {
  const res = await fetch(`/api/admin/accounts/${accountId}/balance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      newBalance,
      reason,
      recordTransaction,
      transactionNarration,
    }),
  });
  return handleResponse(res);
}

export async function createCustomTransaction(payload: {
  senderAccountId?: string;
  receiverAccountId?: string;
  senderAccountNumber?: string;
  receiverAccountNumber?: string;
  senderName?: string;
  receiverName?: string;
  amount: number;
  currency?: string;
  transactionType?: string;
  status?: string;
  narration?: string;
  reference?: string;
  createdAt?: string;
  updateBalances?: boolean;
}) {
  const res = await fetch('/api/admin/transactions/custom', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function updateAdminTransaction(
  transactionId: string,
  payload: Partial<Transaction>
) {
  const res = await fetch(`/api/admin/transactions/${transactionId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function deleteAdminTransaction(transactionId: string) {
  const res = await fetch(`/api/admin/transactions/${transactionId}`, {
    method: 'DELETE',
  });
  return handleResponse(res);
}

export async function sortAdminTransactions(sortBy: 'date' | 'amount' = 'date', order: 'asc' | 'desc' = 'desc') {
  const res = await fetch('/api/admin/transactions/sort', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sortBy, order }),
  });
  return handleResponse(res);
}

export async function updateUserStatus(userId: string, status: string, reason?: string) {
  const res = await fetch(`/api/admin/users/${userId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, reason }),
  });
  return handleResponse(res);
}

export async function freezeAccount(accountId: string, reason: string) {
  const res = await fetch(`/api/admin/accounts/${accountId}/freeze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  return handleResponse(res);
}

export async function unfreezeAccount(accountId: string, reason?: string) {
  const res = await fetch(`/api/admin/accounts/${accountId}/unfreeze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  return handleResponse(res);
}

export async function fetchAccountStatusHistory(): Promise<AccountStatusHistory[]> {
  const res = await fetch('/api/admin/account-history');
  return handleResponse<AccountStatusHistory[]>(res, []);
}

export async function fetchAccountHistory(accountId: string): Promise<AccountStatusHistory[]> {
  const all = await fetchAccountStatusHistory();
  return all.filter((h) => h.accountId === accountId);
}

export async function approveTransaction(transactionId: string, reviewNotes?: string) {
  const res = await fetch(`/api/admin/transactions/${transactionId}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reviewNotes }),
  });
  return handleResponse(res);
}

export async function rejectTransaction(transactionId: string, reason: string) {
  const res = await fetch(`/api/admin/transactions/${transactionId}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  return handleResponse(res);
}

export async function freezeTransaction(transactionId: string, reason: string) {
  const res = await fetch(`/api/admin/transactions/${transactionId}/freeze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  return handleResponse(res);
}

export async function unfreezeTransaction(transactionId: string, reason?: string) {
  const res = await fetch(`/api/admin/transactions/${transactionId}/unfreeze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  return handleResponse(res);
}

export async function fetchTransactionStatusHistory(): Promise<TransactionStatusHistory[]> {
  const res = await fetch('/api/admin/transaction-history');
  return handleResponse<TransactionStatusHistory[]>(res, []);
}

export async function fetchAuditLogs(): Promise<AuditLog[]> {
  const res = await fetch('/api/admin/audit-logs');
  return handleResponse<AuditLog[]>(res, []);
}

export async function fetchSuspiciousActivity() {
  const res = await fetch('/api/admin/suspicious-activity');
  return handleResponse(res, { flaggedAccounts: [], largeTransactions: [], failedLogins: [] });
}
