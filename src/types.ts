export type UserRole = 'customer' | 'admin';

export type UserStatus = 'active' | 'deactivated' | 'suspended' | 'ACTIVE' | 'DEACTIVATED' | 'SUSPENDED';

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phone: string;
  password?: string;
  role: UserRole;
  status: UserStatus;
  avatarUrl?: string;
  twoFactorEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AccountType = 'CHECKING' | 'SAVINGS';
export type AccountStatus = 'ACTIVE' | 'FROZEN' | 'DORMANT' | 'CLOSED';

export interface Account {
  id: string;
  userId: string;
  accountNumber: string;
  accountType: AccountType;
  currency: string;
  balance: number;
  status: AccountStatus;
  dailyTransferLimit: number;
  frozenReason?: string;
  frozenBy?: string;
  frozenAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type TransactionType = 'TRANSFER' | 'DEPOSIT' | 'WIRE' | 'PAYMENT' | 'WITHDRAWAL';
export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'REJECTED' | 'FROZEN';

export interface Transaction {
  id: string;
  reference: string;
  senderAccountId?: string;
  receiverAccountId?: string;
  senderAccountNumber?: string;
  receiverAccountNumber?: string;
  senderName: string;
  receiverName: string;
  amount: number;
  currency: string;
  transactionType: TransactionType;
  status: TransactionStatus;
  narration: string;
  otpVerified: boolean;
  requiresAdminApproval: boolean;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionReceipt {
  id: string;
  transactionId: string;
  reference: string;
  receiptNumber: string;
  senderInfo: {
    name: string;
    accountNumber: string;
    bankName: string;
  };
  receiverInfo: {
    name: string;
    accountNumber: string;
    bankName: string;
  };
  amount: number;
  currency: string;
  fee: number;
  totalDebited: number;
  status: TransactionStatus;
  narration: string;
  generatedAt: string;
}

export interface Beneficiary {
  id: string;
  userId: string;
  name: string;
  accountNumber: string;
  bankName: string;
  routingNumber?: string;
  email?: string;
  nickname?: string;
  createdAt: string;
}

export interface AccountStatusHistory {
  id: string;
  accountId: string;
  accountNumber: string;
  previousStatus: AccountStatus;
  newStatus: AccountStatus;
  reason: string;
  performedByUserId: string;
  performedByName: string;
  createdAt: string;
}

export interface TransactionStatusHistory {
  id: string;
  transactionId: string;
  transactionReference: string;
  previousStatus: TransactionStatus;
  newStatus: TransactionStatus;
  reason: string;
  performedByUserId: string;
  performedByName: string;
  createdAt: string;
}

export type TicketCategory = 'TRANSACTION' | 'ACCOUNT_SECURITY' | 'TRANSFER_ISSUE' | 'CARD_SERVICES' | 'GENERAL';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  ticketNumber: string;
  category: TicketCategory;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  transactionReference?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupportMessage {
  id: string;
  ticketId: string;
  senderUserId: string;
  senderName: string;
  senderRole: UserRole;
  message: string;
  createdAt: string;
}

export type NotificationType = 'TRANSACTION' | 'SECURITY' | 'ADMIN' | 'SUPPORT' | 'ACCOUNT';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface DeviceVerification {
  id: string;
  userId: string;
  deviceName: string;
  ipAddress: string;
  browser: string;
  location: string;
  isTrusted: boolean;
  lastActiveAt: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  action: string;
  actorUserId: string;
  actorName: string;
  actorRole: UserRole;
  targetType: 'USER' | 'ACCOUNT' | 'TRANSACTION' | 'TICKET' | 'SECURITY' | 'SYSTEM';
  targetId?: string;
  targetReference?: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

export interface BankContactDetails {
  institutionName: string;
  swiftBic: string;
  routingNumber: string;
  supportEmail: string;
  supportPhone: string;
  headquartersAddress: string;
  workingHours: string;
  approvalThreshold: number;
}
