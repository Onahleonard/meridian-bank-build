import nodemailer from 'nodemailer';
import { Router } from 'express';
import crypto from 'crypto';
import type { Request, Response } from 'express';
import { db } from './db.js';
import type {
  Account,
  Transaction,
  TransactionReceipt,
  SupportTicket,
  SupportMessage,
  Beneficiary,
  User,
} from '../src/types.ts';

export const apiRouter = Router();

// Default simulated customer remains unchanged for requests without a session.
const DEFAULT_SESSION_USER_ID = 'usr-cust-01';
const SESSION_COOKIE_NAME = 'meridian_session_user';

function getSessionSecret(): string {
  const configuredSecret = process.env.SESSION_SECRET;

  if (configuredSecret && configuredSecret.length >= 32) {
    return configuredSecret;
  }

  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    throw new Error(
      'SESSION_SECRET must be configured with at least 32 characters in production.'
    );
  }

  return 'meridian-local-development-session-secret-only';
}

function signSessionUserId(userId: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(userId)
    .digest('base64url');
}

function createSessionCookieValue(userId: string): string {
  const signature = signSessionUserId(userId);
  return `${encodeURIComponent(userId)}.${signature}`;
}

function getSessionUserId(req: Request): string {
  const cookieHeader = req.headers.cookie;

  if (!cookieHeader) {
    return DEFAULT_SESSION_USER_ID;
  }

  const prefix = `${SESSION_COOKIE_NAME}=`;

  const sessionCookie = cookieHeader
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(prefix));

  if (!sessionCookie) {
    return DEFAULT_SESSION_USER_ID;
  }

  const rawValue = sessionCookie.slice(prefix.length);
  const separatorIndex = rawValue.lastIndexOf('.');

  if (separatorIndex <= 0) {
    return DEFAULT_SESSION_USER_ID;
  }

  const encodedUserId = rawValue.slice(0, separatorIndex);
  const suppliedSignature = rawValue.slice(separatorIndex + 1);

  let userId: string;

  try {
    userId = decodeURIComponent(encodedUserId);
  } catch {
    return DEFAULT_SESSION_USER_ID;
  }

  const expectedSignature = signSessionUserId(userId);

  const suppliedBuffer = Buffer.from(suppliedSignature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (
    suppliedBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)
  ) {
    return DEFAULT_SESSION_USER_ID;
  }

  return userId;
}

function setSessionCookie(res: Response, userId: string): void {
  res.cookie(SESSION_COOKIE_NAME, createSessionCookieValue(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL),
    sameSite: 'lax',
    path: '/',
    maxAge: 1000 * 60 * 60 * 12,
  });
}

// Helper to get active user from the current request session.
function sanitizeUser(user: User): Omit<User, 'password'> {
  const { password: _password, ...safeUser } = user;
  return safeUser;
}

function getActiveUser(req: Request): User {
  const state = db.getState();
  const sessionUserId = getSessionUserId(req);

  const user = state.users.find((u) => u.id === sessionUserId);

  if (user) {
    return user;
  }

  return (
    state.users.find((u) => u.id === DEFAULT_SESSION_USER_ID) ||
    state.users.find((u) => u.role === 'customer') ||
    state.users[0]
  );
}

// ---------------------------------------------------------------------------
// Authentication & Session Simulation
// ---------------------------------------------------------------------------
apiRouter.get('/auth/me', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  const accounts = state.accounts.filter((a) => a.userId === user.id);
  res.json({
    user,
    accounts,
    allUsers: state.users.map((u) => ({
      id: u.id,
      username: u.username,
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      status: u.status,
    })),
  });
});

apiRouter.post('/auth/switch-user', (req: Request, res: Response) => {
  const { userId } = req.body;
  const state = db.getState();
  const targetUser = state.users.find((u) => u.id === userId);
  if (!targetUser) {
    return res.status(404).json({ error: 'User not found' });
  }
  // Administrative accounts must use the authenticated login flow.
  if (targetUser.role === 'admin') {
    return res.status(403).json({
      error: 'Administrator accounts must sign in through the secure login flow.',
    });
  }

  setSessionCookie(res, targetUser.id);

  db.logAudit({
    action: 'USER_SESSION_SWITCH',
    actorUserId: targetUser.id,
    actorName: targetUser.fullName,
    actorRole: targetUser.role,
    targetType: 'USER',
    targetId: targetUser.id,
    details: `Session switched to ${targetUser.fullName} (${targetUser.role})`,
    ipAddress: req.ip || '127.0.0.1',
  });

  res.json({
    success: true,
    user: targetUser,
    accounts: state.accounts.filter((a) => a.userId === targetUser.id),
  });
});

apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const { identifier, password } = req.body;
  const state = db.getState();
  const user = state.users.find(
    (u) =>
      u.email.toLowerCase() === identifier?.toLowerCase() ||
      u.username.toLowerCase() === identifier?.toLowerCase()
  );

  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  // If the user has a specific configured password (e.g. admin or custom password), verify it
  if (user.password && user.password !== password) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  if (user.status !== 'active') {
    return res.status(403).json({ error: `Account is currently ${user.status}. Please contact bank compliance.` });
  }

  setSessionCookie(res, user.id);

  db.logAudit({
    action: 'USER_LOGIN',
    actorUserId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    targetType: 'USER',
    targetId: user.id,
    details: `User ${user.fullName} logged in successfully`,
    ipAddress: req.ip || '127.0.0.1',
  });

  res.json({
    success: true,
    user: sanitizeUser(user),
    accounts: state.accounts.filter((a) => a.userId === user.id),
  });
});

// ---------------------------------------------------------------------------
// Accounts API
// ---------------------------------------------------------------------------
apiRouter.get('/accounts', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  if (user.role === 'admin') {
    const userIdQuery = req.query.userId as string;
    if (userIdQuery) {
      return res.json(state.accounts.filter((a) => a.userId === userIdQuery));
    }
    return res.json(state.accounts);
  }
  const userAccounts = state.accounts.filter((a) => a.userId === user.id);
  res.json(userAccounts);
});

apiRouter.get('/accounts/:id/statement', (req: Request, res: Response) => {
  const { id } = req.params;
  const state = db.getState();
  const account = state.accounts.find((a) => a.id === id);
  if (!account) {
    return res.status(404).json({ error: 'Account not found' });
  }

  const user = state.users.find((u) => u.id === account.userId);
  const relevantTransactions = state.transactions.filter(
    (tx) => tx.senderAccountId === account.id || tx.receiverAccountId === account.id
  );

  res.json({
    account,
    user,
    transactions: relevantTransactions,
    generatedAt: new Date().toISOString(),
    bankInfo: state.bankContactDetails,
  });
});

// ---------------------------------------------------------------------------
// Transfers & Payments
// ---------------------------------------------------------------------------
apiRouter.post('/otp/generate', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const { action, referenceId } = req.body;
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const state = db.getState();

  const otpEntry = {
    id: `otp-${Date.now()}`,
    userId: user.id,
    code,
    action: action || 'TRANSFER',
    referenceId,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    isUsed: false,
  };

  state.otps.push(otpEntry);
  db.persist();

  // Create notification for customer visibility
  db.addNotification({
    userId: user.id,
    title: 'Security Verification Code (OTP)',
    message: `Your one-time authorization code is ${code}. Valid for 10 minutes. Do not share this code.`,
    type: 'SECURITY',
  });

  res.json({
    success: true,
    code, // Returned for sandbox convenience
    message: `Security code sent to ${user.phone}`,
  });
});

apiRouter.post('/transfers/send', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  const {
    senderAccountId,
    receiverAccountNumber,
    receiverName,
    receiverBankName,
    amount,
    transactionType = 'TRANSFER',
    narration,
    otpCode,
  } = req.body;

  const numAmount = parseFloat(amount);
  if (isNaN(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'Please enter a valid positive transfer amount.' });
  }

  // Find and validate sender account
  const senderAccount = state.accounts.find((a) => a.id === senderAccountId);
  if (!senderAccount) {
    return res.status(404).json({ error: 'Source account not found.' });
  }

  if (senderAccount.userId !== user.id && user.role !== 'admin') {
    return res.status(403).json({ error: 'Unauthorized account access.' });
  }

  // Strict Account Freezing Rule
  if (senderAccount.status === 'FROZEN') {
    return res.status(403).json({
      error: `Account ${senderAccount.accountNumber} is FROZEN by Bank Compliance. Reason: ${
        senderAccount.frozenReason || 'Security review in progress'
      }. Outbound transactions are blocked.`,
    });
  }

  if (senderAccount.balance < numAmount) {
    return res.status(400).json({
      error: `Insufficient funds. Available balance: $${senderAccount.balance.toLocaleString(undefined, {
        minimumFractionDigits: 2,
      })}`,
    });
  }

  if (numAmount > senderAccount.dailyTransferLimit) {
    return res.status(400).json({
      error: `Transfer exceeds daily account limit of $${senderAccount.dailyTransferLimit.toLocaleString()}`,
    });
  }

  // Check internal receiver account if exists
  const internalReceiver = state.accounts.find((a) => a.accountNumber === receiverAccountNumber);
  const now = new Date().toISOString();
  const reference = `TXN-LEO-${Math.floor(100000 + Math.random() * 900000)}`;

  // Determine if requires admin approval:
  // Wire transfers or transfers >= approval threshold require admin review
  const threshold = state.bankContactDetails.approvalThreshold || 5000;
  const requiresApproval = numAmount >= threshold || transactionType === 'WIRE';

  const newTx: Transaction = {
    id: `tx-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
    reference,
    senderAccountId: senderAccount.id,
    receiverAccountId: internalReceiver ? internalReceiver.id : undefined,
    senderAccountNumber: senderAccount.accountNumber,
    receiverAccountNumber,
    senderName: user.fullName,
    receiverName: receiverName || (internalReceiver ? state.users.find((u) => u.id === internalReceiver.userId)?.fullName || 'Internal Account' : 'External Recipient'),
    amount: numAmount,
    currency: 'USD',
    transactionType,
    status: requiresApproval ? 'PENDING' : 'COMPLETED',
    narration: narration || 'Funds Transfer',
    otpVerified: !!otpCode,
    requiresAdminApproval: requiresApproval,
    createdAt: now,
    updatedAt: now,
  };

  if (!requiresApproval) {
    // Immediate execution: Atomic balance update
    senderAccount.balance -= numAmount;
    senderAccount.updatedAt = now;

    if (internalReceiver) {
      internalReceiver.balance += numAmount;
      internalReceiver.updatedAt = now;
      // Notify receiver
      db.addNotification({
        userId: internalReceiver.userId,
        title: 'Incoming Funds Received',
        message: `You received $${numAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} from ${user.fullName}.`,
        type: 'TRANSACTION',
        link: '/transactions',
      });
    }

    // Generate receipt
    const receipt: TransactionReceipt = {
      id: `rcpt-${Date.now().toString(36)}`,
      transactionId: newTx.id,
      reference: newTx.reference,
      receiptNumber: `RCPT-${new Date().getFullYear()}-${newTx.reference.replace('TXN-LEO-', '')}`,
      senderInfo: {
        name: user.fullName,
        accountNumber: senderAccount.accountNumber,
        bankName: state.bankContactDetails.institutionName,
      },
      receiverInfo: {
        name: newTx.receiverName,
        accountNumber: receiverAccountNumber,
        bankName: receiverBankName || (internalReceiver ? state.bankContactDetails.institutionName : 'External Financial Institution'),
      },
      amount: numAmount,
      currency: 'USD',
      fee: 0.0,
      totalDebited: numAmount,
      status: 'COMPLETED',
      narration: newTx.narration,
      generatedAt: now,
    };
    state.transactionReceipts.push(receipt);
  } else {
    // Notify Admin of pending transaction
    const admins = state.users.filter((u) => u.role === 'admin');
    for (const admin of admins) {
      db.addNotification({
        userId: admin.id,
        title: 'Transaction Approval Required',
        message: `Transfer of $${numAmount.toLocaleString()} (${newTx.reference}) from ${user.fullName} requires verification.`,
        type: 'ADMIN',
        link: '/admin/transactions',
      });
    }
  }

  state.transactions.unshift(newTx);

  // Status history
  state.transactionStatusHistory.unshift({
    id: `tsh-${Date.now().toString(36)}`,
    transactionId: newTx.id,
    transactionReference: newTx.reference,
    previousStatus: 'PENDING',
    newStatus: newTx.status,
    reason: requiresApproval ? 'High value / wire compliance review trigger' : 'Standard instant settlement',
    performedByUserId: user.id,
    performedByName: user.fullName,
    createdAt: now,
  });

  // Audit log
  db.logAudit({
    action: requiresApproval ? 'TRANSACTION_QUEUED_PENDING' : 'TRANSACTION_EXECUTED',
    actorUserId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    targetType: 'TRANSACTION',
    targetId: newTx.id,
    targetReference: newTx.reference,
    details: `Transfer of $${numAmount.toFixed(2)} to ${newTx.receiverName} (${receiverAccountNumber}). Status: ${newTx.status}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  // Notification for sender
  db.addNotification({
    userId: user.id,
    title: requiresApproval ? 'Transfer Submitted for Review' : 'Transfer Completed',
    message: requiresApproval
      ? `Your transfer of $${numAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} (${newTx.reference}) is pending bank compliance authorization.`
      : `Your transfer of $${numAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} (${newTx.reference}) has settled successfully.`,
    type: 'TRANSACTION',
    link: '/transactions',
  });

  db.persist();

  res.json({
    success: true,
    transaction: newTx,
    requiresApproval,
    message: requiresApproval
      ? 'Transfer submitted. Transactions exceeding bank threshold require Compliance Desk approval.'
      : 'Transfer executed successfully.',
  });
});

apiRouter.post('/transfers/deposit', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  const { accountId, amount, narration = 'Electronic Deposit' } = req.body;
  const numAmount = parseFloat(amount);

  if (isNaN(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'Please specify a valid positive deposit amount.' });
  }

  const account = state.accounts.find((a) => a.id === accountId);
  if (!account) {
    return res.status(404).json({ error: 'Target account not found.' });
  }

  if (account.userId !== user.id && user.role !== 'admin') {
    return res.status(403).json({ error: 'Unauthorized.' });
  }

  const now = new Date().toISOString();
  const reference = `TXN-LEO-${Math.floor(100000 + Math.random() * 900000)}`;

  account.balance += numAmount;
  account.updatedAt = now;

  const newTx: Transaction = {
    id: `tx-${Date.now().toString(36)}`,
    reference,
    receiverAccountId: account.id,
    receiverAccountNumber: account.accountNumber,
    senderName: 'Direct Deposit / ACH Network',
    receiverName: user.fullName,
    amount: numAmount,
    currency: 'USD',
    transactionType: 'DEPOSIT',
    status: 'COMPLETED',
    narration,
    otpVerified: true,
    requiresAdminApproval: false,
    createdAt: now,
    updatedAt: now,
  };

  const receipt: TransactionReceipt = {
    id: `rcpt-${Date.now().toString(36)}`,
    transactionId: newTx.id,
    reference: newTx.reference,
    receiptNumber: `RCPT-${new Date().getFullYear()}-${reference.replace('TXN-LEO-', '')}`,
    senderInfo: {
      name: 'Direct Deposit / Federal Reserve Wire',
      accountNumber: 'FED-ACH-DIRECT',
      bankName: 'Federal Reserve Bank',
    },
    receiverInfo: {
      name: user.fullName,
      accountNumber: account.accountNumber,
      bankName: state.bankContactDetails.institutionName,
    },
    amount: numAmount,
    currency: 'USD',
    fee: 0.0,
    totalDebited: numAmount,
    status: 'COMPLETED',
    narration,
    generatedAt: now,
  };

  state.transactions.unshift(newTx);
  state.transactionReceipts.unshift(receipt);

  db.logAudit({
    action: 'DEPOSIT_CREDITED',
    actorUserId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    targetType: 'ACCOUNT',
    targetId: account.id,
    targetReference: account.accountNumber,
    details: `Deposit of $${numAmount.toFixed(2)} credited to account ${account.accountNumber}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  db.addNotification({
    userId: user.id,
    title: 'Deposit Credited',
    message: `$${numAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} has been credited to your ${account.accountType} account.`,
    type: 'TRANSACTION',
    link: '/transactions',
  });

  db.persist();

  res.json({
    success: true,
    account,
    transaction: newTx,
    receipt,
  });
});

// ---------------------------------------------------------------------------
// Transactions List & Receipts
// ---------------------------------------------------------------------------
apiRouter.get('/transactions', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  const { status, accountId, type, search } = req.query;

  let list = state.transactions;

  if (user.role !== 'admin') {
    const userAccountIds = state.accounts.filter((a) => a.userId === user.id).map((a) => a.id);
    const userAccountNumbers = state.accounts.filter((a) => a.userId === user.id).map((a) => a.accountNumber);
    list = list.filter(
      (tx) =>
        (tx.senderAccountId && userAccountIds.includes(tx.senderAccountId)) ||
        (tx.receiverAccountId && userAccountIds.includes(tx.receiverAccountId)) ||
        (tx.senderAccountNumber && userAccountNumbers.includes(tx.senderAccountNumber)) ||
        (tx.receiverAccountNumber && userAccountNumbers.includes(tx.receiverAccountNumber))
    );
  }

  if (status && status !== 'ALL') {
    list = list.filter((tx) => tx.status === status);
  }

  if (accountId && accountId !== 'ALL') {
    list = list.filter((tx) => tx.senderAccountId === accountId || tx.receiverAccountId === accountId);
  }

  if (type && type !== 'ALL') {
    list = list.filter((tx) => tx.transactionType === type);
  }

  if (search) {
    const q = (search as string).toLowerCase();
    list = list.filter(
      (tx) =>
        tx.reference.toLowerCase().includes(q) ||
        tx.senderName.toLowerCase().includes(q) ||
        tx.receiverName.toLowerCase().includes(q) ||
        tx.narration.toLowerCase().includes(q)
    );
  }

  res.json(list);
});

apiRouter.get('/transactions/:id/receipt', (req: Request, res: Response) => {
  const { id } = req.params;
  const state = db.getState();
  let receipt = state.transactionReceipts.find((r) => r.transactionId === id || r.reference === id);

  if (!receipt) {
    const tx = state.transactions.find((t) => t.id === id || t.reference === id);
    if (!tx) {
      return res.status(404).json({ error: 'Receipt not found.' });
    }
    // Generate on demand if completed
    receipt = {
      id: `rcpt-${Date.now().toString(36)}`,
      transactionId: tx.id,
      reference: tx.reference,
      receiptNumber: `RCPT-${new Date().getFullYear()}-${tx.reference.replace('TXN-LEO-', '')}`,
      senderInfo: {
        name: tx.senderName,
        accountNumber: tx.senderAccountNumber || 'N/A',
        bankName: state.bankContactDetails.institutionName,
      },
      receiverInfo: {
        name: tx.receiverName,
        accountNumber: tx.receiverAccountNumber || 'N/A',
        bankName: state.bankContactDetails.institutionName,
      },
      amount: tx.amount,
      currency: tx.currency,
      fee: 0.0,
      totalDebited: tx.amount,
      status: tx.status,
      narration: tx.narration,
      generatedAt: tx.createdAt,
    };
  }

  res.json(receipt);
});

// ---------------------------------------------------------------------------
// Beneficiaries
// ---------------------------------------------------------------------------
apiRouter.get('/beneficiaries', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  const list = state.beneficiaries.filter((b) => b.userId === user.id);
  res.json(list);
});

apiRouter.post('/beneficiaries', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  const { name, accountNumber, bankName, routingNumber, email, nickname } = req.body;

  if (!name || !accountNumber || !bankName) {
    return res.status(400).json({ error: 'Name, account number, and bank name are required.' });
  }

  const newBen: Beneficiary = {
    id: `ben-${Date.now().toString(36)}`,
    userId: user.id,
    name,
    accountNumber,
    bankName,
    routingNumber,
    email,
    nickname,
    createdAt: new Date().toISOString(),
  };

  state.beneficiaries.push(newBen);
  db.persist();

  res.json({ success: true, beneficiary: newBen });
});

apiRouter.delete('/beneficiaries/:id', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  const index = state.beneficiaries.findIndex((b) => b.id === req.params.id && b.userId === user.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Beneficiary not found' });
  }
  state.beneficiaries.splice(index, 1);
  db.persist();
  res.json({ success: true });
});

// ---------------------------------------------------------------------------
// Support Ticketing System
// ---------------------------------------------------------------------------
apiRouter.get('/support/tickets', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  if (user.role === 'admin') {
    return res.json(state.supportTickets);
  }
  const tickets = state.supportTickets.filter((t) => t.userId === user.id);
  res.json(tickets);
});

apiRouter.post('/support/tickets', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  const { category, subject, message, priority = 'MEDIUM', transactionReference } = req.body;

  if (!category || !subject || !message) {
    return res.status(400).json({ error: 'Category, subject, and message are required.' });
  }

  const now = new Date().toISOString();
  const ticketNumber = `SUP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const newTicket: SupportTicket = {
    id: `tkt-${Date.now().toString(36)}`,
    userId: user.id,
    userName: user.fullName,
    userEmail: user.email,
    ticketNumber,
    category,
    subject,
    status: 'OPEN',
    priority,
    transactionReference,
    createdAt: now,
    updatedAt: now,
  };

  const initialMessage: SupportMessage = {
    id: `msg-${Date.now().toString(36)}`,
    ticketId: newTicket.id,
    senderUserId: user.id,
    senderName: user.fullName,
    senderRole: user.role,
    message,
    createdAt: now,
  };

  state.supportTickets.unshift(newTicket);
  state.supportMessages.push(initialMessage);

  // Notify admins
  const admins = state.users.filter((u) => u.role === 'admin');
  for (const admin of admins) {
    db.addNotification({
      userId: admin.id,
      title: 'New Customer Support Ticket',
      message: `${user.fullName} opened ticket ${ticketNumber}: "${subject}"`,
      type: 'SUPPORT',
      link: '/admin/support',
    });
  }

  db.logAudit({
    action: 'SUPPORT_TICKET_CREATED',
    actorUserId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    targetType: 'TICKET',
    targetId: newTicket.id,
    targetReference: ticketNumber,
    details: `Ticket ${ticketNumber} (${category}) opened by ${user.fullName}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  db.persist();

  res.json({ success: true, ticket: newTicket, message: initialMessage });
});

apiRouter.get('/support/tickets/:id/messages', (req: Request, res: Response) => {
  const { id } = req.params;
  const state = db.getState();
  const messages = state.supportMessages.filter((m) => m.ticketId === id);
  res.json(messages);
});

apiRouter.post('/support/tickets/:id/messages', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const { id } = req.params;
  const { message } = req.body;
  const state = db.getState();

  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }

  const ticket = state.supportTickets.find((t) => t.id === id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket not found.' });
  }

  const now = new Date().toISOString();
  const newMessage: SupportMessage = {
    id: `msg-${Date.now().toString(36)}`,
    ticketId: ticket.id,
    senderUserId: user.id,
    senderName: user.role === 'admin' ? `${user.fullName} (Support Specialist)` : user.fullName,
    senderRole: user.role,
    message,
    createdAt: now,
  };

  ticket.updatedAt = now;
  if (user.role === 'admin' && ticket.status === 'OPEN') {
    ticket.status = 'IN_PROGRESS';
  }

  state.supportMessages.push(newMessage);

  // Notify opposite party
  if (user.role === 'admin') {
    db.addNotification({
      userId: ticket.userId,
      title: 'Response on Support Ticket',
      message: `Bank Support replied to your ticket ${ticket.ticketNumber}`,
      type: 'SUPPORT',
      link: '/support',
    });
  }

  db.persist();
  res.json({ success: true, message: newMessage, ticket });
});

apiRouter.patch('/support/tickets/:id/status', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const { id } = req.params;
  const { status } = req.body;
  const state = db.getState();

  const ticket = state.supportTickets.find((t) => t.id === id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket not found.' });
  }

  ticket.status = status;
  ticket.updatedAt = new Date().toISOString();

  db.logAudit({
    action: 'SUPPORT_TICKET_STATUS_UPDATE',
    actorUserId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    targetType: 'TICKET',
    targetId: ticket.id,
    targetReference: ticket.ticketNumber,
    details: `Ticket status changed to ${status} by ${user.fullName}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  db.persist();
  res.json({ success: true, ticket });
});

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
apiRouter.get('/notifications', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  const userNotifs = state.notifications.filter((n) => n.userId === user.id);
  res.json(userNotifs);
});

apiRouter.post('/notifications/:id/read', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  const notif = state.notifications.find((n) => n.id === req.params.id && n.userId === user.id);
  if (notif) {
    notif.isRead = true;
    db.persist();
  }
  res.json({ success: true });
});

apiRouter.post('/notifications/read-all', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  state.notifications.filter((n) => n.userId === user.id).forEach((n) => (n.isRead = true));
  db.persist();
  res.json({ success: true });
});

// ---------------------------------------------------------------------------
// Security & Devices
// ---------------------------------------------------------------------------
apiRouter.get('/security/devices', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  const devices = state.deviceVerifications.filter((d) => d.userId === user.id);
  res.json(devices);
});

apiRouter.delete('/security/devices/:id', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  const state = db.getState();
  const idx = state.deviceVerifications.findIndex((d) => d.id === req.params.id && d.userId === user.id);
  if (idx !== -1) {
    state.deviceVerifications.splice(idx, 1);
    db.logAudit({
      action: 'DEVICE_REVOKED',
      actorUserId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      targetType: 'SECURITY',
      details: 'Device verification token revoked by user',
      ipAddress: req.ip || '127.0.0.1',
    });
    db.persist();
  }
  res.json({ success: true });
});

// ---------------------------------------------------------------------------
// Bank Information
// ---------------------------------------------------------------------------
apiRouter.get('/bank/info', (req: Request, res: Response) => {
  const state = db.getState();
  res.json(state.bankContactDetails);
});

apiRouter.patch('/bank/info', (req: Request, res: Response) => {
  const user = getActiveUser(req);
  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin authority required.' });
  }
  const state = db.getState();
  state.bankContactDetails = {
    ...state.bankContactDetails,
    ...req.body,
  };
  db.logAudit({
    action: 'BANK_SETTINGS_UPDATED',
    actorUserId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    targetType: 'SYSTEM',
    details: 'Bank parameters and approval threshold updated',
    ipAddress: req.ip || '127.0.0.1',
  });
  db.persist();
  res.json(state.bankContactDetails);
});

// ===========================================================================
// ADMIN AUTHORITY ENDPOINTS (Strict Server-Side Validation)
// ===========================================================================
function requireAdmin(req: Request, res: Response, next: () => void) {
  const user = getActiveUser(req);
  if (user.role !== 'admin') {
    return res.status(403).json({
      error: 'CRITICAL: Access Denied. Administrative authority required for this banking operation.',
    });
  }
  next();
}

apiRouter.get('/admin/metrics', requireAdmin, (req: Request, res: Response) => {
  const state = db.getState();
  const totalUsers = state.users.filter((u) => u.role === 'customer').length;
  const pendingTransactions = state.transactions.filter((t) => t.status === 'PENDING');
  const frozenAccounts = state.accounts.filter((a) => a.status === 'FROZEN');
  const frozenTransactions = state.transactions.filter((t) => t.status === 'FROZEN');
  const openTickets = state.supportTickets.filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS');

  const totalDeposits = state.accounts.reduce((acc, curr) => acc + curr.balance, 0);
  const pendingVolume = pendingTransactions.reduce((acc, curr) => acc + curr.amount, 0);

  res.json({
    totalUsers,
    totalAccounts: state.accounts.length,
    pendingApprovalsCount: pendingTransactions.length,
    pendingVolume,
    frozenAccountsCount: frozenAccounts.length,
    frozenTransactionsCount: frozenTransactions.length,
    openTicketsCount: openTickets.length,
    totalDeposits,
  });
});

apiRouter.get('/admin/users', requireAdmin, (req: Request, res: Response) => {
  const state = db.getState();
  const usersWithAccounts = state.users.map((u) => {
    const userAccounts = state.accounts.filter((a) => a.userId === u.id);
    const totalBalance = userAccounts.reduce((sum, a) => sum + a.balance, 0);
    return {
      ...u,
      accounts: userAccounts,
      totalBalance,
    };
  });
  res.json(usersWithAccounts);
});

apiRouter.post('/admin/users', requireAdmin, (req: Request, res: Response) => {
  const admin = getActiveUser(req);
  const state = db.getState();
  const {
    fullName,
    email,
    password,
    username,
    phone,
    checkingAccountNumber,
    savingsAccountNumber,
    initialCheckingBalance,
    initialSavingsBalance,
    initialDeposit = 10000,
    seedInitialTransactions = true,
  } = req.body;

  if (!fullName || !email) {
    return res.status(400).json({ error: 'Full name and email are required.' });
  }

  // Derive clean username if not explicitly passed
  const cleanUsername = (username || email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_')).toLowerCase();

  const existing = state.users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() || u.username.toLowerCase() === cleanUsername
  );
  if (existing) {
    return res.status(400).json({ error: 'A customer account with this email or username already exists.' });
  }

  const now = new Date().toISOString();
  const userId = `usr-cust-${Date.now().toString(36)}`;
  const newUser: User = {
    id: userId,
    username: cleanUsername,
    email: email.toLowerCase(),
    fullName,
    password: password || undefined,
    phone: phone || '+1 (555) 000-0000',
    role: 'customer',
    status: 'active',
    twoFactorEnabled: true,
    createdAt: now,
    updatedAt: now,
  };

  // Production-grade 10-digit account numbers (Checking begins with 100, Savings begins with 200)
  const chkAccNumber =
    checkingAccountNumber && checkingAccountNumber.trim().length >= 8
      ? checkingAccountNumber.trim()
      : `100${Math.floor(1000000 + Math.random() * 9000000)}`;

  const savAccNumber =
    savingsAccountNumber && savingsAccountNumber.trim().length >= 8
      ? savingsAccountNumber.trim()
      : `200${Math.floor(1000000 + Math.random() * 9000000)}`;

  const checkingBal =
    initialCheckingBalance !== undefined && initialCheckingBalance !== ''
      ? parseFloat(initialCheckingBalance.toString())
      : parseFloat(initialDeposit.toString()) || 10000;

  const savingsBal =
    initialSavingsBalance !== undefined && initialSavingsBalance !== ''
      ? parseFloat(initialSavingsBalance.toString())
      : 25000;

  const checkingAcc: Account = {
    id: `acc-${Date.now().toString(36)}-chk`,
    userId,
    accountNumber: chkAccNumber,
    accountType: 'CHECKING',
    currency: 'USD',
    balance: checkingBal,
    status: 'ACTIVE',
    dailyTransferLimit: 50000,
    createdAt: now,
    updatedAt: now,
  };

  const savingsAcc: Account = {
    id: `acc-${Date.now().toString(36)}-sav`,
    userId,
    accountNumber: savAccNumber,
    accountType: 'SAVINGS',
    currency: 'USD',
    balance: savingsBal,
    status: 'ACTIVE',
    dailyTransferLimit: 25000,
    createdAt: now,
    updatedAt: now,
  };

  state.users.push(newUser);
  state.accounts.push(checkingAcc, savingsAcc);

  // Seed initial ledger transactions for transaction history if funded
  if (seedInitialTransactions) {
    if (checkingBal > 0) {
      const chkTxRef = `TXN-MRD-DEP-${Math.floor(100000 + Math.random() * 900000)}`;
      const chkTx: Transaction = {
        id: `tx-${Date.now().toString(36)}-chkdep`,
        reference: chkTxRef,
        receiverAccountId: checkingAcc.id,
        senderAccountNumber: 'CENTRAL-TREASURY-01',
        receiverAccountNumber: chkAccNumber,
        senderName: 'Federal Clearing & Treasury Desk',
        receiverName: fullName,
        amount: checkingBal,
        currency: 'USD',
        transactionType: 'DEPOSIT',
        status: 'COMPLETED',
        narration: 'Account Opening Initial Deposit - Commercial Checking',
        requiresAdminApproval: false,
        otpVerified: true,
        reviewedBy: admin.fullName,
        reviewedAt: now,
        reviewNotes: 'Initial account provisioning deposit funded upon customer onboarding',
        createdAt: now,
        updatedAt: now,
      };
      state.transactions.unshift(chkTx);
    }

    if (savingsBal > 0) {
      const savTxRef = `TXN-MRD-DEP-${Math.floor(100000 + Math.random() * 900000)}`;
      const savTx: Transaction = {
        id: `tx-${Date.now().toString(36)}-savdep`,
        reference: savTxRef,
        receiverAccountId: savingsAcc.id,
        senderAccountNumber: 'CENTRAL-TREASURY-01',
        receiverAccountNumber: savAccNumber,
        senderName: 'High-Yield Reserve Desk',
        receiverName: fullName,
        amount: savingsBal,
        currency: 'USD',
        transactionType: 'DEPOSIT',
        status: 'COMPLETED',
        narration: 'Treasury High-Yield Reserve Allocation - Savings Account',
        requiresAdminApproval: false,
        otpVerified: true,
        reviewedBy: admin.fullName,
        reviewedAt: now,
        reviewNotes: 'Initial high-yield savings allocation funded upon customer onboarding',
        createdAt: new Date(Date.now() - 60000).toISOString(),
        updatedAt: now,
      };
      state.transactions.unshift(savTx);
    }
  }

  db.logAudit({
    action: 'CUSTOMER_ACCOUNT_CREATED',
    actorUserId: admin.id,
    actorName: admin.fullName,
    actorRole: 'admin',
    targetType: 'USER',
    targetId: userId,
    targetReference: fullName,
    details: `Customer ${fullName} provisioned with Checking #${chkAccNumber} ($${checkingBal.toLocaleString()}) and Savings #${savAccNumber} ($${savingsBal.toLocaleString()})`,
    ipAddress: req.ip || '127.0.0.1',
  });

  db.persist();

  res.json({ success: true, user: newUser, accounts: [checkingAcc, savingsAcc] });
});

apiRouter.patch('/admin/users/:id/status', requireAdmin, (req: Request, res: Response) => {
  const admin = getActiveUser(req);
  const { id } = req.params;
  const { status, reason } = req.body;
  const state = db.getState();

  const user = state.users.find((u) => u.id === id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const prevStatus = user.status;
  user.status = status;
  user.updatedAt = new Date().toISOString();

  db.logAudit({
    action: 'USER_STATUS_CHANGE',
    actorUserId: admin.id,
    actorName: admin.fullName,
    actorRole: 'admin',
    targetType: 'USER',
    targetId: user.id,
    targetReference: user.username,
    details: `Customer status updated from ${prevStatus} to ${status}. Reason: ${reason || 'Administrative action'}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  db.persist();
  res.json({ success: true, user });
});

apiRouter.post('/admin/accounts/:id/freeze', requireAdmin, (req: Request, res: Response) => {
  const admin = getActiveUser(req);
  const { id } = req.params;
  const { reason } = req.body;
  const state = db.getState();

  if (!reason || !reason.trim()) {
    return res.status(400).json({ error: 'A valid reason is required to freeze a customer account.' });
  }

  const account = state.accounts.find((a) => a.id === id);
  if (!account) {
    return res.status(404).json({ error: 'Account not found' });
  }

  if (account.status === 'FROZEN') {
    return res.status(400).json({ error: 'Account is already frozen.' });
  }

  const now = new Date().toISOString();
  const prevStatus = account.status;
  account.status = 'FROZEN';
  account.frozenReason = reason;
  account.frozenBy = admin.fullName;
  account.frozenAt = now;
  account.updatedAt = now;

  state.accountStatusHistory.unshift({
    id: `ash-${Date.now().toString(36)}`,
    accountId: account.id,
    accountNumber: account.accountNumber,
    previousStatus: prevStatus,
    newStatus: 'FROZEN',
    reason,
    performedByUserId: admin.id,
    performedByName: admin.fullName,
    createdAt: now,
  });

  db.logAudit({
    action: 'ACCOUNT_FROZEN',
    actorUserId: admin.id,
    actorName: admin.fullName,
    actorRole: 'admin',
    targetType: 'ACCOUNT',
    targetId: account.id,
    targetReference: account.accountNumber,
    details: `Account ${account.accountNumber} FROZEN. Reason: ${reason}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  // Notify customer
  db.addNotification({
    userId: account.userId,
    title: 'Account Security Freeze Alert',
    message: `Account ${account.accountNumber} has been temporarily frozen by compliance. Outbound transfers are suspended. Reason: ${reason}`,
    type: 'SECURITY',
    link: '/support',
  });

  db.persist();

  res.json({ success: true, account, message: `Account ${account.accountNumber} has been frozen.` });
});

apiRouter.post('/admin/accounts/:id/unfreeze', requireAdmin, (req: Request, res: Response) => {
  const admin = getActiveUser(req);
  const { id } = req.params;
  const { reason = 'Compliance verification resolved' } = req.body;
  const state = db.getState();

  const account = state.accounts.find((a) => a.id === id);
  if (!account) {
    return res.status(404).json({ error: 'Account not found' });
  }

  if (account.status !== 'FROZEN') {
    return res.status(400).json({ error: 'Account is not currently frozen.' });
  }

  const now = new Date().toISOString();
  const prevStatus = account.status;
  account.status = 'ACTIVE';
  account.frozenReason = undefined;
  account.frozenBy = undefined;
  account.frozenAt = undefined;
  account.updatedAt = now;

  state.accountStatusHistory.unshift({
    id: `ash-${Date.now().toString(36)}`,
    accountId: account.id,
    accountNumber: account.accountNumber,
    previousStatus: prevStatus,
    newStatus: 'ACTIVE',
    reason,
    performedByUserId: admin.id,
    performedByName: admin.fullName,
    createdAt: now,
  });

  db.logAudit({
    action: 'ACCOUNT_UNFROZEN',
    actorUserId: admin.id,
    actorName: admin.fullName,
    actorRole: 'admin',
    targetType: 'ACCOUNT',
    targetId: account.id,
    targetReference: account.accountNumber,
    details: `Account ${account.accountNumber} unfrozen and restored to ACTIVE. Reason: ${reason}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  // Notify customer
  db.addNotification({
    userId: account.userId,
    title: 'Account Restored to Active Status',
    message: `Account ${account.accountNumber} has been unfrozen. Full banking access is restored.`,
    type: 'ACCOUNT',
    link: '/accounts',
  });

  db.persist();

  res.json({ success: true, account, message: `Account ${account.accountNumber} has been successfully unfrozen.` });
});

apiRouter.get('/admin/account-history', requireAdmin, (req: Request, res: Response) => {
  const state = db.getState();
  res.json(state.accountStatusHistory);
});

// ---------------------------------------------------------------------------
// Admin Transaction Approvals & State Management
// ---------------------------------------------------------------------------
apiRouter.post('/admin/transactions/:id/approve', requireAdmin, (req: Request, res: Response) => {
  const admin = getActiveUser(req);
  const { id } = req.params;
  const { reviewNotes = 'Approved following standard verification' } = req.body;
  const state = db.getState();

  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  if (tx.status !== 'PENDING' && tx.status !== 'FROZEN') {
    return res.status(400).json({ error: `Cannot approve transaction with current status ${tx.status}` });
  }

  // Check sender account
  const senderAccount = state.accounts.find((a) => a.id === tx.senderAccountId);
  if (!senderAccount) {
    return res.status(400).json({ error: 'Originating account no longer exists.' });
  }

  if (senderAccount.status === 'FROZEN') {
    return res.status(400).json({ error: 'Cannot approve transfer from a FROZEN account. Unfreeze the account first.' });
  }

  if (senderAccount.balance < tx.amount) {
    return res.status(400).json({
      error: `Insufficient funds in sender account (Balance: $${senderAccount.balance.toFixed(2)}, Required: $${tx.amount.toFixed(2)})`,
    });
  }

  const now = new Date().toISOString();
  const prevStatus = tx.status;

  // Execute atomic transfer deduction and credit
  senderAccount.balance -= tx.amount;
  senderAccount.updatedAt = now;

  if (tx.receiverAccountId) {
    const receiverAccount = state.accounts.find((a) => a.id === tx.receiverAccountId);
    if (receiverAccount) {
      receiverAccount.balance += tx.amount;
      receiverAccount.updatedAt = now;
      db.addNotification({
        userId: receiverAccount.userId,
        title: 'Incoming Transfer Received',
        message: `Approved transfer of $${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} from ${tx.senderName} has been deposited.`,
        type: 'TRANSACTION',
      });
    }
  }

  tx.status = 'COMPLETED';
  tx.reviewedBy = admin.fullName;
  tx.reviewedAt = now;
  tx.reviewNotes = reviewNotes;
  tx.updatedAt = now;

  // Generate / Update receipt
  let receipt = state.transactionReceipts.find((r) => r.transactionId === tx.id);
  if (!receipt) {
    receipt = {
      id: `rcpt-${Date.now().toString(36)}`,
      transactionId: tx.id,
      reference: tx.reference,
      receiptNumber: `RCPT-${new Date().getFullYear()}-${tx.reference.replace('TXN-LEO-', '')}`,
      senderInfo: {
        name: tx.senderName,
        accountNumber: senderAccount.accountNumber,
        bankName: state.bankContactDetails.institutionName,
      },
      receiverInfo: {
        name: tx.receiverName,
        accountNumber: tx.receiverAccountNumber || 'N/A',
        bankName: state.bankContactDetails.institutionName,
      },
      amount: tx.amount,
      currency: tx.currency,
      fee: 0.0,
      totalDebited: tx.amount,
      status: 'COMPLETED',
      narration: tx.narration,
      generatedAt: now,
    };
    state.transactionReceipts.push(receipt);
  } else {
    receipt.status = 'COMPLETED';
  }

  state.transactionStatusHistory.unshift({
    id: `tsh-${Date.now().toString(36)}`,
    transactionId: tx.id,
    transactionReference: tx.reference,
    previousStatus: prevStatus,
    newStatus: 'COMPLETED',
    reason: reviewNotes,
    performedByUserId: admin.id,
    performedByName: admin.fullName,
    createdAt: now,
  });

  db.logAudit({
    action: 'TRANSACTION_APPROVED',
    actorUserId: admin.id,
    actorName: admin.fullName,
    actorRole: 'admin',
    targetType: 'TRANSACTION',
    targetId: tx.id,
    targetReference: tx.reference,
    details: `Transaction ${tx.reference} ($${tx.amount.toFixed(2)}) APPROVED and settled by ${admin.fullName}. Note: ${reviewNotes}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  // Notify customer
  db.addNotification({
    userId: senderAccount.userId,
    title: 'Transfer Approved & Processed',
    message: `Your transfer of $${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} (${tx.reference}) has been authorized and completed.`,
    type: 'TRANSACTION',
    link: '/transactions',
  });

  db.persist();

  res.json({ success: true, transaction: tx, receipt, message: `Transaction ${tx.reference} approved and settled.` });
});

apiRouter.post('/admin/transactions/:id/reject', requireAdmin, (req: Request, res: Response) => {
  const admin = getActiveUser(req);
  const { id } = req.params;
  const { reason = 'Transaction failed compliance review' } = req.body;
  const state = db.getState();

  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  if (tx.status === 'COMPLETED') {
    return res.status(400).json({ error: 'Cannot reject an already completed transaction.' });
  }

  const now = new Date().toISOString();
  const prevStatus = tx.status;
  tx.status = 'REJECTED';
  tx.reviewedBy = admin.fullName;
  tx.reviewedAt = now;
  tx.reviewNotes = reason;
  tx.updatedAt = now;

  state.transactionStatusHistory.unshift({
    id: `tsh-${Date.now().toString(36)}`,
    transactionId: tx.id,
    transactionReference: tx.reference,
    previousStatus: prevStatus,
    newStatus: 'REJECTED',
    reason,
    performedByUserId: admin.id,
    performedByName: admin.fullName,
    createdAt: now,
  });

  db.logAudit({
    action: 'TRANSACTION_REJECTED',
    actorUserId: admin.id,
    actorName: admin.fullName,
    actorRole: 'admin',
    targetType: 'TRANSACTION',
    targetId: tx.id,
    targetReference: tx.reference,
    details: `Transaction ${tx.reference} ($${tx.amount.toFixed(2)}) REJECTED by ${admin.fullName}. Reason: ${reason}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  // Notify sender
  if (tx.senderAccountId) {
    const senderAccount = state.accounts.find((a) => a.id === tx.senderAccountId);
    if (senderAccount) {
      db.addNotification({
        userId: senderAccount.userId,
        title: 'Transfer Request Rejected',
        message: `Your transfer of $${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} (${tx.reference}) was rejected by Compliance. Reason: ${reason}`,
        type: 'TRANSACTION',
        link: '/support',
      });
    }
  }

  db.persist();

  res.json({ success: true, transaction: tx, message: `Transaction ${tx.reference} has been rejected.` });
});

apiRouter.post('/admin/transactions/:id/freeze', requireAdmin, (req: Request, res: Response) => {
  const admin = getActiveUser(req);
  const { id } = req.params;
  const { reason = 'Flagged for security and anti-fraud investigation' } = req.body;
  const state = db.getState();

  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  const now = new Date().toISOString();
  const prevStatus = tx.status;
  tx.status = 'FROZEN';
  tx.reviewedBy = admin.fullName;
  tx.reviewedAt = now;
  tx.reviewNotes = reason;
  tx.updatedAt = now;

  state.transactionStatusHistory.unshift({
    id: `tsh-${Date.now().toString(36)}`,
    transactionId: tx.id,
    transactionReference: tx.reference,
    previousStatus: prevStatus,
    newStatus: 'FROZEN',
    reason,
    performedByUserId: admin.id,
    performedByName: admin.fullName,
    createdAt: now,
  });

  db.logAudit({
    action: 'TRANSACTION_FROZEN',
    actorUserId: admin.id,
    actorName: admin.fullName,
    actorRole: 'admin',
    targetType: 'TRANSACTION',
    targetId: tx.id,
    targetReference: tx.reference,
    details: `Transaction ${tx.reference} FROZEN for fraud review by ${admin.fullName}. Reason: ${reason}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  if (tx.senderAccountId) {
    const senderAccount = state.accounts.find((a) => a.id === tx.senderAccountId);
    if (senderAccount) {
      db.addNotification({
        userId: senderAccount.userId,
        title: 'Transaction Frozen for Investigation',
        message: `Transaction ${tx.reference} ($${tx.amount.toLocaleString()}) has been placed on security hold.`,
        type: 'SECURITY',
        link: '/support',
      });
    }
  }

  db.persist();

  res.json({ success: true, transaction: tx, message: `Transaction ${tx.reference} is now FROZEN.` });
});

apiRouter.post('/admin/transactions/:id/unfreeze', requireAdmin, (req: Request, res: Response) => {
  const admin = getActiveUser(req);
  const { id } = req.params;
  const { reason = 'Fraud investigation cleared' } = req.body;
  const state = db.getState();

  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  if (tx.status !== 'FROZEN') {
    return res.status(400).json({ error: 'Transaction is not currently frozen.' });
  }

  const now = new Date().toISOString();
  const prevStatus = tx.status;
  tx.status = 'PENDING';
  tx.reviewNotes = `Unfrozen by ${admin.fullName}: ${reason}`;
  tx.updatedAt = now;

  state.transactionStatusHistory.unshift({
    id: `tsh-${Date.now().toString(36)}`,
    transactionId: tx.id,
    transactionReference: tx.reference,
    previousStatus: prevStatus,
    newStatus: 'PENDING',
    reason,
    performedByUserId: admin.id,
    performedByName: admin.fullName,
    createdAt: now,
  });

  db.logAudit({
    action: 'TRANSACTION_UNFROZEN',
    actorUserId: admin.id,
    actorName: admin.fullName,
    actorRole: 'admin',
    targetType: 'TRANSACTION',
    targetId: tx.id,
    targetReference: tx.reference,
    details: `Transaction ${tx.reference} released from FROZEN back to PENDING. Reason: ${reason}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  db.persist();

  res.json({ success: true, transaction: tx, message: `Transaction ${tx.reference} released back to pending queue.` });
});

apiRouter.get('/admin/transaction-history', requireAdmin, (req: Request, res: Response) => {
  const state = db.getState();
  res.json(state.transactionStatusHistory);
});

apiRouter.get('/admin/audit-logs', requireAdmin, (req: Request, res: Response) => {
  const state = db.getState();
  res.json(state.auditLogs);
});

apiRouter.get('/admin/suspicious-activity', requireAdmin, (req: Request, res: Response) => {
  const state = db.getState();
  const highValue = state.transactions.filter((t) => t.amount >= 10000);
  const frozenTxs = state.transactions.filter((t) => t.status === 'FROZEN');
  const frozenAccs = state.accounts.filter((a) => a.status === 'FROZEN');

  res.json({
    highValueTransactions: highValue,
    frozenTransactions: frozenTxs,
    frozenAccounts: frozenAccs,
    totalFlagged: highValue.length + frozenTxs.length + frozenAccs.length,
  });
});

// ---------------------------------------------------------------------------
// Admin Direct Balance Adjustments
// ---------------------------------------------------------------------------
apiRouter.post('/admin/accounts/:id/balance', requireAdmin, (req: Request, res: Response) => {
  const admin = getActiveUser(req);
  const { id } = req.params;
  const { newBalance, reason, recordTransaction = true, transactionNarration } = req.body;
  const state = db.getState();

  const account = state.accounts.find((a) => a.id === id);
  if (!account) {
    return res.status(404).json({ error: 'Account not found' });
  }

  const numBalance = parseFloat(newBalance);
  if (isNaN(numBalance) || numBalance < 0) {
    return res.status(400).json({ error: 'Please enter a valid non-negative balance.' });
  }

  const oldBalance = account.balance;
  const diff = numBalance - oldBalance;
  const now = new Date().toISOString();
  account.balance = numBalance;
  account.updatedAt = now;

  const user = state.users.find((u) => u.id === account.userId);

  if (recordTransaction && Math.abs(diff) > 0.001) {
    const isCredit = diff > 0;
    const reference = `TXN-LEO-ADJ-${Math.floor(100000 + Math.random() * 900000)}`;
    const tx: Transaction = {
      id: `tx-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      reference,
      senderAccountId: !isCredit ? account.id : undefined,
      receiverAccountId: isCredit ? account.id : undefined,
      senderAccountNumber: !isCredit ? account.accountNumber : 'CENTRAL-TREASURY',
      receiverAccountNumber: isCredit ? account.accountNumber : 'CENTRAL-TREASURY',
      senderName: isCredit ? 'Central Treasury Reserve' : (user?.fullName || 'Account Holder'),
      receiverName: isCredit ? (user?.fullName || 'Account Holder') : 'Central Treasury Adjustment',
      amount: Math.abs(diff),
      currency: account.currency || 'USD',
      transactionType: isCredit ? 'DEPOSIT' : 'TRANSFER',
      status: 'COMPLETED',
      narration:
        transactionNarration ||
        reason ||
        `Administrative ledger balance adjustment (${isCredit ? '+' : '-'}$${Math.abs(diff).toLocaleString(undefined, { minimumFractionDigits: 2 })})`,
      requiresAdminApproval: false,
      otpVerified: true,
      reviewedBy: admin.fullName,
      reviewedAt: now,
      reviewNotes: reason || 'Direct balance adjustment by administration',
      createdAt: now,
      updatedAt: now,
    };
    state.transactions.unshift(tx);
  }

  db.logAudit({
    action: 'ACCOUNT_BALANCE_ADJUSTED',
    actorUserId: admin.id,
    actorName: admin.fullName,
    actorRole: 'admin',
    targetType: 'ACCOUNT',
    targetId: account.id,
    targetReference: account.accountNumber,
    details: `Account ${account.accountNumber} (${account.accountType}) balance adjusted from $${oldBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })} to $${numBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}. Reason: ${reason || 'Admin modification'}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  db.persist();
  res.json({
    success: true,
    account,
    message: `Account ${account.accountNumber} balance set to $${numBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
  });
});

// ---------------------------------------------------------------------------
// Admin Custom Transaction Injection, Modification & History Arranging
// ---------------------------------------------------------------------------
apiRouter.post('/admin/transactions/custom', requireAdmin, (req: Request, res: Response) => {
  const admin = getActiveUser(req);
  const state = db.getState();
  const {
    senderAccountId,
    receiverAccountId,
    senderAccountNumber,
    receiverAccountNumber,
    senderName,
    receiverName,
    amount,
    currency = 'USD',
    transactionType = 'TRANSFER',
    status = 'COMPLETED',
    narration,
    reference,
    createdAt,
    updateBalances = false,
  } = req.body;

  const numAmount = parseFloat(amount);
  if (isNaN(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'Valid positive transaction amount is required.' });
  }

  const now = new Date().toISOString();
  const txDate = createdAt ? new Date(createdAt).toISOString() : now;
  const txRef = reference || `TXN-LEO-${Math.floor(100000 + Math.random() * 900000)}`;

  const senderAcc = senderAccountId ? state.accounts.find((a) => a.id === senderAccountId) : undefined;
  const receiverAcc = receiverAccountId ? state.accounts.find((a) => a.id === receiverAccountId) : undefined;

  // Optionally adjust balances if requested and completed
  if (updateBalances && status === 'COMPLETED') {
    if (senderAcc) {
      senderAcc.balance -= numAmount;
      senderAcc.updatedAt = now;
    }
    if (receiverAcc) {
      receiverAcc.balance += numAmount;
      receiverAcc.updatedAt = now;
    }
  }

  const newTx: Transaction = {
    id: `tx-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
    reference: txRef,
    senderAccountId: senderAcc?.id || senderAccountId,
    receiverAccountId: receiverAcc?.id || receiverAccountId,
    senderAccountNumber: senderAcc?.accountNumber || senderAccountNumber || 'EXTERNAL-FEDWIRE',
    receiverAccountNumber: receiverAcc?.accountNumber || receiverAccountNumber || 'EXTERNAL-BENEFICIARY',
    senderName:
      senderName ||
      (senderAcc ? state.users.find((u) => u.id === senderAcc.userId)?.fullName || 'Sender' : 'Treasury Wire Desk'),
    receiverName:
      receiverName ||
      (receiverAcc ? state.users.find((u) => u.id === receiverAcc.userId)?.fullName || 'Receiver' : 'Beneficiary Entity'),
    amount: numAmount,
    currency,
    transactionType,
    status,
    narration: narration || 'Custom administrative ledger entry',
    requiresAdminApproval: false,
    otpVerified: true,
    reviewedBy: admin.fullName,
    reviewedAt: now,
    reviewNotes: 'Created via Administrative Transaction Console',
    createdAt: txDate,
    updatedAt: now,
  };

  state.transactions.unshift(newTx);

  db.logAudit({
    action: 'CUSTOM_TRANSACTION_CREATED',
    actorUserId: admin.id,
    actorName: admin.fullName,
    actorRole: 'admin',
    targetType: 'TRANSACTION',
    targetId: newTx.id,
    targetReference: newTx.reference,
    details: `Administrative transaction ${newTx.reference} created ($${numAmount.toLocaleString()} ${currency}, status: ${status}, date: ${txDate})`,
    ipAddress: req.ip || '127.0.0.1',
  });

  db.persist();
  res.json({ success: true, transaction: newTx });
});

apiRouter.patch('/admin/transactions/:id', requireAdmin, (req: Request, res: Response) => {
  const admin = getActiveUser(req);
  const { id } = req.params;
  const state = db.getState();
  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  const {
    reference,
    senderName,
    receiverName,
    senderAccountNumber,
    receiverAccountNumber,
    amount,
    currency,
    transactionType,
    status,
    narration,
    createdAt,
    reviewNotes,
  } = req.body;

  if (reference !== undefined) tx.reference = reference;
  if (senderName !== undefined) tx.senderName = senderName;
  if (receiverName !== undefined) tx.receiverName = receiverName;
  if (senderAccountNumber !== undefined) tx.senderAccountNumber = senderAccountNumber;
  if (receiverAccountNumber !== undefined) tx.receiverAccountNumber = receiverAccountNumber;
  if (amount !== undefined) tx.amount = parseFloat(amount);
  if (currency !== undefined) tx.currency = currency;
  if (transactionType !== undefined) tx.transactionType = transactionType;
  if (status !== undefined) tx.status = status;
  if (narration !== undefined) tx.narration = narration;
  if (createdAt !== undefined) tx.createdAt = new Date(createdAt).toISOString();
  if (reviewNotes !== undefined) tx.reviewNotes = reviewNotes;
  tx.updatedAt = new Date().toISOString();

  db.logAudit({
    action: 'TRANSACTION_MODIFIED',
    actorUserId: admin.id,
    actorName: admin.fullName,
    actorRole: 'admin',
    targetType: 'TRANSACTION',
    targetId: tx.id,
    targetReference: tx.reference,
    details: `Transaction ${tx.reference} updated by ${admin.fullName}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  db.persist();
  res.json({ success: true, transaction: tx });
});

apiRouter.delete('/admin/transactions/:id', requireAdmin, (req: Request, res: Response) => {
  const admin = getActiveUser(req);
  const { id } = req.params;
  const state = db.getState();
  const idx = state.transactions.findIndex((t) => t.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  const deleted = state.transactions.splice(idx, 1)[0];

  db.logAudit({
    action: 'TRANSACTION_DELETED',
    actorUserId: admin.id,
    actorName: admin.fullName,
    actorRole: 'admin',
    targetType: 'TRANSACTION',
    targetId: deleted.id,
    targetReference: deleted.reference,
    details: `Transaction ${deleted.reference} ($${deleted.amount.toLocaleString()}) purged from ledger by ${admin.fullName}`,
    ipAddress: req.ip || '127.0.0.1',
  });

  db.persist();
  res.json({ success: true, message: `Transaction ${deleted.reference} deleted.` });
});

apiRouter.post('/admin/transactions/sort', requireAdmin, (req: Request, res: Response) => {
  const admin = getActiveUser(req);
  const { sortBy = 'date', order = 'desc' } = req.body;
  const state = db.getState();

  if (sortBy === 'date') {
    state.transactions.sort((a, b) => {
      const tA = new Date(a.createdAt).getTime();
      const tB = new Date(b.createdAt).getTime();
      return order === 'asc' ? tA - tB : tB - tA;
    });
  } else if (sortBy === 'amount') {
    state.transactions.sort((a, b) => {
      return order === 'asc' ? a.amount - b.amount : b.amount - a.amount;
    });
  }

  db.persist();
  res.json({ success: true, transactions: state.transactions });
});




// --- EMAIL TRANSPORTER CONFIGURATION ---
const mailTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
});

// In-Memory OTP Store
const otpStore = new Map<string, { code: string; expires: number }>();

apiRouter.post('/auth/login', async (req: Request, res: Response) => {
  const { identifier, password, twoFactorCode } = req.body;

  // Extract IP & Geolocation
  const rawIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
  const clientIp = rawIp.split(',')[0].trim();
  let locationString = 'Lagos, Nigeria';

  try {
    const geoRes = await fetch(`http://ip-api.com/json/${clientIp}?fields=status,city,regionName,country`);
    const geoData = await geoRes.json();
    if (geoData.status === 'success') {
      locationString = `${geoData.city}, ${geoData.regionName}, ${geoData.country}`;
    }
  } catch (err) {
    console.error('IP Geolocation error:', err);
  }

  const state = db.getState();
  const user = state.users.find((u) => u.email === identifier || u.id === identifier);

  if (!user) {
    return res.status(401).json({ error: 'Invalid user credentials.' });
  }

  // Phase 1: Initial Login Request -> Generate & Dispatch Email OTP
  if (!twoFactorCode) {
    const generatedCode = Math.floor(100000 + Math.random() * 900000).toString();
    otpStore.set(user.id, { code: generatedCode, expires: Date.now() + 10 * 60 * 1000 });

    const mailOptions = {
      from: '"Meridian Bank Online" <no-reply@meridianbank.com>',
      to: user.email,
      subject: `Your Security Verification Code: ${generatedCode}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f8fafc; color: #0f172a;">
          <div style="max-width: 500px; margin: 0 auto; background: #ffffff; padding: 30px; border-radius: 12px; border: 1px solid #e2e8f0;">
            <h2 style="color: #2563eb; margin-top: 0;">Meridian Security Alert</h2>
            <p>A sign-in request was received for account: <strong>${user.email}</strong></p>
            <div style="background: #eff6ff; padding: 15px; border-radius: 8px; margin: 20px 0; font-size: 13px;">
              <p style="margin: 3px 0;"><strong>IP Address:</strong> ${clientIp}</p>
              <p style="margin: 3px 0;"><strong>Access Location:</strong> ${locationString}</p>
              <p style="margin: 3px 0;"><strong>Time:</strong> ${new Date().toUTCString()}</p>
            </div>
            <p>Enter the following code to complete your verification:</p>
            <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #1e3a8a; text-align: center; background: #f1f5f9; padding: 12px; border-radius: 8px;">
              ${generatedCode}
            </div>
          </div>
        </div>
      `,
    };

    try {
      if (process.env.SMTP_USER) {
        await mailTransporter.sendMail(mailOptions);
      }
      console.log(`[SECURITY DISPATCH] Sent OTP ${generatedCode} to ${user.email} from ${locationString} [${clientIp}]`);
    } catch (mailErr) {
      console.error('Mail dispatch error:', mailErr);
    }

    return res.json({
      require2FA: true,
      userId: user.id,
      email: user.email,
      location: locationString,
      ip: clientIp,
      message: `Verification code dispatched to ${user.email}`,
    });
  }

  // Phase 2: Validate OTP Code
  const record = otpStore.get(user.id);
  if (!record || record.code !== twoFactorCode || Date.now() > record.expires) {
    return res.status(400).json({ error: 'Invalid or expired 2-step verification code.' });
  }

  otpStore.delete(user.id);
  setSessionCookie(res, user.id);
  return res.json({ success: true, user });
});
