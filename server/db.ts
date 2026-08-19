import fs from 'fs';
import path from 'path';
import type {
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
} from '../src/types.ts';

const DB_FILE = path.join(process.cwd(), 'bank_state.json');

export interface DatabaseState {
  users: User[];
  accounts: Account[];
  transactions: Transaction[];
  transactionReceipts: TransactionReceipt[];
  beneficiaries: Beneficiary[];
  accountStatusHistory: AccountStatusHistory[];
  transactionStatusHistory: TransactionStatusHistory[];
  supportTickets: SupportTicket[];
  supportMessages: SupportMessage[];
  notifications: Notification[];
  deviceVerifications: DeviceVerification[];
  auditLogs: AuditLog[];
  bankContactDetails: BankContactDetails;
  otps: { id: string; userId: string; code: string; action: string; referenceId?: string; expiresAt: string; isUsed: boolean }[];
}

function getInitialState(): DatabaseState {
  const now = new Date().toISOString();
  const pastDate1 = new Date(Date.now() - 3600 * 1000 * 48).toISOString();
  const pastDate2 = new Date(Date.now() - 3600 * 1000 * 24).toISOString();
  const pastDate3 = new Date(Date.now() - 3600 * 1000 * 6).toISOString();

  const users: User[] = [
    {
      id: 'usr-admin-01',
      username: 'admin_onahtobechukwuleo',
      email: 'onahtobechukwuleo@gmail.com',
      fullName: 'Leo Onah (Admin)',
      password: 'CGSPPS2026',
      phone: '+1 (555) 019-2834',
      role: 'admin',
      status: 'active',
      twoFactorEnabled: true,
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
      createdAt: pastDate1,
      updatedAt: now,
    },
    {
      id: 'usr-cust-01',
      username: 'trevor_kele',
      email: 'officialtrevorkele@gmail.com',
      fullName: 'Trevor Kele',
      phone: '+1 (555) 234-5678',
      role: 'customer',
      status: 'active',
      twoFactorEnabled: true,
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      createdAt: pastDate1,
      updatedAt: now,
    },
    {
      id: 'usr-cust-02',
      username: 'eleanor_vance',
      email: 'eleanor.vance@acmecorp.com',
      fullName: 'Eleanor Vance',
      phone: '+1 (555) 876-5432',
      role: 'customer',
      status: 'active',
      twoFactorEnabled: true,
      avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
      createdAt: pastDate1,
      updatedAt: now,
    },
    {
      id: 'usr-cust-03',
      username: 'marcus_reed',
      email: 'm.reed@vanguardtech.io',
      fullName: 'Marcus Reed',
      phone: '+1 (555) 345-6789',
      role: 'customer',
      status: 'active',
      twoFactorEnabled: true,
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      createdAt: pastDate1,
      updatedAt: now,
    },
  ];

  const accounts: Account[] = [
    {
      id: 'acc-trevor-chk',
      userId: 'usr-cust-01',
      accountNumber: '1004829101',
      accountType: 'CHECKING',
      currency: 'USD',
      balance: 48250.0,
      status: 'ACTIVE',
      dailyTransferLimit: 50000.0,
      createdAt: pastDate1,
      updatedAt: now,
    },
    {
      id: 'acc-trevor-sav',
      userId: 'usr-cust-01',
      accountNumber: '2004829102',
      accountType: 'SAVINGS',
      currency: 'USD',
      balance: 125000.0,
      status: 'ACTIVE',
      dailyTransferLimit: 25000.0,
      createdAt: pastDate1,
      updatedAt: now,
    },
    {
      id: 'acc-eleanor-chk',
      userId: 'usr-cust-02',
      accountNumber: '1008492019',
      accountType: 'CHECKING',
      currency: 'USD',
      balance: 19450.5,
      status: 'ACTIVE',
      dailyTransferLimit: 30000.0,
      createdAt: pastDate1,
      updatedAt: now,
    },
    {
      id: 'acc-eleanor-sav',
      userId: 'usr-cust-02',
      accountNumber: '2008492020',
      accountType: 'SAVINGS',
      currency: 'USD',
      balance: 78300.0,
      status: 'ACTIVE',
      dailyTransferLimit: 15000.0,
      createdAt: pastDate1,
      updatedAt: now,
    },
    {
      id: 'acc-marcus-chk',
      userId: 'usr-cust-03',
      accountNumber: '1009948201',
      accountType: 'CHECKING',
      currency: 'USD',
      balance: 5100.0,
      status: 'FROZEN',
      dailyTransferLimit: 10000.0,
      frozenReason: 'Flagged for multiple rapid wire attempts from unrecognized IP',
      frozenBy: 'Sarah Jenkins',
      frozenAt: pastDate2,
      createdAt: pastDate1,
      updatedAt: pastDate2,
    },
  ];

  const transactions: Transaction[] = [
    {
      id: 'tx-001',
      reference: 'TXN-LEO-849201',
      senderAccountId: 'acc-trevor-chk',
      receiverAccountId: 'acc-eleanor-chk',
      senderAccountNumber: '1004829101',
      receiverAccountNumber: '1008492019',
      senderName: 'Trevor Kele',
      receiverName: 'Eleanor Vance',
      amount: 3200.0,
      currency: 'USD',
      transactionType: 'TRANSFER',
      status: 'COMPLETED',
      narration: 'Consulting services fee invoice #4092',
      otpVerified: true,
      requiresAdminApproval: false,
      createdAt: pastDate2,
      updatedAt: pastDate2,
    },
    {
      id: 'tx-002',
      reference: 'TXN-LEO-849202',
      senderAccountId: 'acc-trevor-chk',
      receiverAccountNumber: '9840291039',
      senderAccountNumber: '1004829101',
      senderName: 'Trevor Kele',
      receiverName: 'Global Cloud Infrastructure LLC',
      amount: 14500.0,
      currency: 'USD',
      transactionType: 'WIRE',
      status: 'PENDING',
      narration: 'Annual Server Infrastructure Retainer',
      otpVerified: true,
      requiresAdminApproval: true,
      createdAt: pastDate3,
      updatedAt: pastDate3,
    },
    {
      id: 'tx-003',
      reference: 'TXN-LEO-849203',
      senderAccountId: 'acc-marcus-chk',
      receiverAccountNumber: '4920194820',
      senderAccountNumber: '1009948201',
      senderName: 'Marcus Reed',
      receiverName: 'Offshore Ventures Corp',
      amount: 22000.0,
      currency: 'USD',
      transactionType: 'WIRE',
      status: 'FROZEN',
      narration: 'International rapid investment wire',
      otpVerified: false,
      requiresAdminApproval: true,
      reviewedBy: 'Sarah Jenkins',
      reviewedAt: pastDate2,
      reviewNotes: 'Frozen during fraud mitigation sweep. KYC verification required.',
      createdAt: pastDate2,
      updatedAt: pastDate2,
    },
    {
      id: 'tx-004',
      reference: 'TXN-LEO-849204',
      receiverAccountId: 'acc-trevor-chk',
      receiverAccountNumber: '1004829101',
      senderName: 'Apex Enterprise Payroll Direct',
      receiverName: 'Trevor Kele',
      amount: 12500.0,
      currency: 'USD',
      transactionType: 'DEPOSIT',
      status: 'COMPLETED',
      narration: 'Monthly Executive Compensation Direct Deposit',
      otpVerified: true,
      requiresAdminApproval: false,
      createdAt: pastDate1,
      updatedAt: pastDate1,
    },
  ];

  const transactionReceipts: TransactionReceipt[] = [
    {
      id: 'rcpt-001',
      transactionId: 'tx-001',
      reference: 'TXN-LEO-849201',
      receiptNumber: 'RCPT-2026-849201',
      senderInfo: {
        name: 'Trevor Kele',
        accountNumber: '1004829101',
        bankName: 'Meridian Bank N.A.',
      },
      receiverInfo: {
        name: 'Eleanor Vance',
        accountNumber: '1008492019',
        bankName: 'Meridian Bank N.A.',
      },
      amount: 3200.0,
      currency: 'USD',
      fee: 0.0,
      totalDebited: 3200.0,
      status: 'COMPLETED',
      narration: 'Consulting services fee invoice #4092',
      generatedAt: pastDate2,
    },
    {
      id: 'rcpt-004',
      transactionId: 'tx-004',
      reference: 'TXN-LEO-849204',
      receiptNumber: 'RCPT-2026-849204',
      senderInfo: {
        name: 'Apex Enterprise Payroll Direct',
        accountNumber: 'ACH-DIRECT-PAY',
        bankName: 'Federal Reserve Wire',
      },
      receiverInfo: {
        name: 'Trevor Kele',
        accountNumber: '1004829101',
        bankName: 'Meridian Bank N.A.',
      },
      amount: 12500.0,
      currency: 'USD',
      fee: 0.0,
      totalDebited: 12500.0,
      status: 'COMPLETED',
      narration: 'Monthly Executive Compensation Direct Deposit',
      generatedAt: pastDate1,
    },
  ];

  const beneficiaries: Beneficiary[] = [
    {
      id: 'ben-001',
      userId: 'usr-cust-01',
      name: 'Eleanor Vance',
      accountNumber: '1008492019',
      bankName: 'Meridian Bank N.A.',
      routingNumber: '122000496',
      email: 'eleanor.vance@acmecorp.com',
      nickname: 'Eleanor (Consulting Partner)',
      createdAt: pastDate1,
    },
    {
      id: 'ben-002',
      userId: 'usr-cust-01',
      name: 'Global Cloud Infrastructure LLC',
      accountNumber: '9840291039',
      bankName: 'JPMorgan Chase Bank N.A.',
      routingNumber: '021000021',
      email: 'billing@globalcloud.net',
      nickname: 'Cloud Hosting Services',
      createdAt: pastDate1,
    },
  ];

  const accountStatusHistory: AccountStatusHistory[] = [
    {
      id: 'ash-001',
      accountId: 'acc-marcus-chk',
      accountNumber: '1009948201',
      previousStatus: 'ACTIVE',
      newStatus: 'FROZEN',
      reason: 'Flagged for multiple rapid wire attempts from unrecognized IP',
      performedByUserId: 'usr-admin-01',
      performedByName: 'Sarah Jenkins',
      createdAt: pastDate2,
    },
  ];

  const transactionStatusHistory: TransactionStatusHistory[] = [
    {
      id: 'tsh-001',
      transactionId: 'tx-003',
      transactionReference: 'TXN-LEO-849203',
      previousStatus: 'PENDING',
      newStatus: 'FROZEN',
      reason: 'Automated AML rule trigger: High velocity wire to unverified offshore entity',
      performedByUserId: 'usr-admin-01',
      performedByName: 'Sarah Jenkins',
      createdAt: pastDate2,
    },
  ];

  const supportTickets: SupportTicket[] = [
    {
      id: 'tkt-001',
      userId: 'usr-cust-01',
      userName: 'Trevor Kele',
      userEmail: 'officialtrevorkele@gmail.com',
      ticketNumber: 'SUP-2026-9041',
      category: 'TRANSFER_ISSUE',
      subject: 'Inquiry regarding pending wire transfer TXN-LEO-849202',
      status: 'OPEN',
      priority: 'HIGH',
      transactionReference: 'TXN-LEO-849202',
      createdAt: pastDate3,
      updatedAt: pastDate3,
    },
  ];

  const supportMessages: SupportMessage[] = [
    {
      id: 'msg-001',
      ticketId: 'tkt-001',
      senderUserId: 'usr-cust-01',
      senderName: 'Trevor Kele',
      senderRole: 'customer',
      message: 'Hello Support Team, I initiated a wire transfer of $14,500 for our server infrastructure retainer (TXN-LEO-849202). Could you kindly confirm the estimated approval and settlement window?',
      createdAt: pastDate3,
    },
    {
      id: 'msg-002',
      ticketId: 'tkt-001',
      senderUserId: 'usr-admin-01',
      senderName: 'Sarah Jenkins (Risk & Compliance)',
      senderRole: 'admin',
      message: 'Hello Trevor, thank you for reaching out. Transfers above $5,000 undergo standard manual verification at our compliance desk. Your transaction is currently queued for final authorization and will be processed promptly.',
      createdAt: new Date(Date.now() - 3600 * 1000 * 3).toISOString(),
    },
  ];

  const notifications: Notification[] = [
    {
      id: 'notif-001',
      userId: 'usr-cust-01',
      title: 'Wire Transfer Under Review',
      message: 'Your transfer of $14,500.00 (Ref: TXN-LEO-849202) is pending compliance verification.',
      type: 'TRANSACTION',
      isRead: false,
      link: '/transactions',
      createdAt: pastDate3,
    },
    {
      id: 'notif-002',
      userId: 'usr-cust-01',
      title: 'Direct Deposit Received',
      message: '$12,500.00 was successfully credited to Checking Account (...9101).',
      type: 'TRANSACTION',
      isRead: true,
      link: '/transactions',
      createdAt: pastDate1,
    },
    {
      id: 'notif-003',
      userId: 'usr-admin-01',
      title: 'Action Required: Pending Wire Approval',
      message: 'High-value transaction TXN-LEO-849202 ($14,500.00) awaits administrator review.',
      type: 'ADMIN',
      isRead: false,
      link: '/admin/transactions',
      createdAt: pastDate3,
    },
  ];

  const deviceVerifications: DeviceVerification[] = [
    {
      id: 'dev-001',
      userId: 'usr-cust-01',
      deviceName: 'MacBook Pro 16" (Sonoma)',
      ipAddress: '198.51.100.42',
      browser: 'Chrome 128.0 (macOS)',
      location: 'New York, United States',
      isTrusted: true,
      lastActiveAt: now,
      createdAt: pastDate1,
    },
    {
      id: 'dev-002',
      userId: 'usr-cust-01',
      deviceName: 'iPhone 15 Pro Max',
      ipAddress: '172.56.21.99',
      browser: 'Safari Mobile 17.4',
      location: 'New York, United States',
      isTrusted: true,
      lastActiveAt: pastDate2,
      createdAt: pastDate1,
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'aud-001',
      action: 'ACCOUNT_FROZEN',
      actorUserId: 'usr-admin-01',
      actorName: 'Sarah Jenkins',
      actorRole: 'admin',
      targetType: 'ACCOUNT',
      targetId: 'acc-marcus-chk',
      targetReference: '1009948201',
      details: 'Account frozen due to unusual velocity and risk heuristic flags.',
      ipAddress: '10.0.4.12',
      createdAt: pastDate2,
    },
    {
      id: 'aud-002',
      action: 'TRANSACTION_FROZEN',
      actorUserId: 'usr-admin-01',
      actorName: 'Sarah Jenkins',
      actorRole: 'admin',
      targetType: 'TRANSACTION',
      targetId: 'tx-003',
      targetReference: 'TXN-LEO-849203',
      details: 'Wire transfer $22,000.00 frozen pending customer identity re-verification.',
      ipAddress: '10.0.4.12',
      createdAt: pastDate2,
    },
    {
      id: 'aud-003',
      action: 'TRANSACTION_INITIATED',
      actorUserId: 'usr-cust-01',
      actorName: 'Trevor Kele',
      actorRole: 'customer',
      targetType: 'TRANSACTION',
      targetId: 'tx-002',
      targetReference: 'TXN-LEO-849202',
      details: 'Wire transfer $14,500.00 submitted with valid 2FA OTP.',
      ipAddress: '198.51.100.42',
      createdAt: pastDate3,
    },
  ];

  const bankContactDetails: BankContactDetails = {
    institutionName: 'Meridian Bank N.A.',
    swiftBic: 'MRDUS33XXX',
    routingNumber: '122000496',
    supportEmail: 'support@meridianbank.com',
    supportPhone: '+1 (800) 555-MRDN',
    headquartersAddress: '100 Wall Street, Floor 28, Financial District, New York, NY 10005',
    workingHours: '24/7 Security Operations & Priority Wire Desk',
    approvalThreshold: 5000.0,
  };

  return {
    users,
    accounts,
    transactions,
    transactionReceipts,
    beneficiaries,
    accountStatusHistory,
    transactionStatusHistory,
    supportTickets,
    supportMessages,
    notifications,
    deviceVerifications,
    auditLogs,
    bankContactDetails,
    otps: [],
  };
}

class DatabaseService {
  private state: DatabaseState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): DatabaseState {
    try {
      if (fs.existsSync(DB_FILE)) {
        const data = fs.readFileSync(DB_FILE, 'utf-8');
        return JSON.parse(data);
      }
    } catch (e) {
      console.error('Failed to read bank_state.json, initializing default state', e);
    }
    const initial = getInitialState();
    this.saveState(initial);
    return initial;
  }

  private saveState(stateToSave?: DatabaseState) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(stateToSave || this.state, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to write bank_state.json', e);
    }
  }

  public getState(): DatabaseState {
    return this.state;
  }

  public persist() {
    this.saveState();
  }

  public logAudit(log: Omit<AuditLog, 'id' | 'createdAt'>) {
    const newLog: AuditLog = {
      ...log,
      id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.state.auditLogs.unshift(newLog);
    this.persist();
    return newLog;
  }

  public addNotification(notif: Omit<Notification, 'id' | 'createdAt' | 'isRead'>) {
    const newNotif: Notification = {
      ...notif,
      id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    this.state.notifications.unshift(newNotif);
    this.persist();
    return newNotif;
  }
}

export const db = new DatabaseService();
