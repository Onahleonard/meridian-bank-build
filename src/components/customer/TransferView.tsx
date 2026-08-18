import React, { useState } from 'react';
import { Account, Beneficiary, User } from '../../types.ts';
import { sendTransfer, generateOtp } from '../../lib/api.ts';
import { OtpModal } from '../OtpModal.tsx';
import {
  Send,
  Building2,
  UserCheck,
  ShieldCheck,
  AlertTriangle,
  Info,
  CheckCircle2,
  Clock,
  ArrowRight,
  Receipt,
  Wallet,
} from 'lucide-react';

interface Props {
  user: User;
  accounts: Account[];
  beneficiaries: Beneficiary[];
  onTransferSuccess: (txId: string) => void;
  onOpenReceipt: (txId: string) => void;
}

export const TransferView: React.FC<Props> = ({
  user,
  accounts,
  beneficiaries,
  onTransferSuccess,
  onOpenReceipt,
}) => {
  const [sourceAccountId, setSourceAccountId] = useState(accounts[0]?.id || '');
  const [recipientType, setRecipientType] = useState<'BENEFICIARY' | 'CUSTOM'>('BENEFICIARY');
  const [selectedBenId, setSelectedBenId] = useState(beneficiaries[0]?.id || '');

  // Custom recipient fields
  const [customName, setCustomName] = useState('');
  const [customAccountNumber, setCustomAccountNumber] = useState('');
  const [customBankName, setCustomBankName] = useState('Meridian Bank N.A.');
  const [customRoutingNumber, setCustomRoutingNumber] = useState('122000496');

  const [amount, setAmount] = useState('');
  const [transactionType, setTransactionType] = useState<'TRANSFER' | 'WIRE'>('TRANSFER');
  const [narration, setNarration] = useState('');

  // States
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successInfo, setSuccessInfo] = useState<{ txId: string; requiresApproval: boolean; message: string } | null>(null);

  // OTP Modal
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [generatedOtpCode, setGeneratedOtpCode] = useState('');

  const selectedSourceAccount = accounts.find((a) => a.id === sourceAccountId);
  const parsedAmount = parseFloat(amount) || 0;

  const isHighValue = parsedAmount >= 5000 || transactionType === 'WIRE';

  const handleInitiateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessInfo(null);

    if (!selectedSourceAccount) {
      setErrorMessage('Please select a valid originating account.');
      return;
    }

    if (selectedSourceAccount.status === 'FROZEN') {
      setErrorMessage(`Originating account ${selectedSourceAccount.accountNumber} is FROZEN by Bank Compliance. Outbound transfers are blocked.`);
      return;
    }

    if (parsedAmount <= 0) {
      setErrorMessage('Please specify an amount greater than $0.00.');
      return;
    }

    if (parsedAmount > selectedSourceAccount.balance) {
      setErrorMessage(`Insufficient funds. Your available balance is $${selectedSourceAccount.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}.`);
      return;
    }

    // Trigger OTP generation
    try {
      setLoading(true);
      const otpRes = await generateOtp('TRANSFER');
      setGeneratedOtpCode(otpRes.code);
      setShowOtpModal(true);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to initialize security verification.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpVerified = async (code: string) => {
    setShowOtpModal(false);
    setLoading(true);
    setErrorMessage('');

    let receiverName = customName;
    let receiverAccountNumber = customAccountNumber;
    let receiverBankName = customBankName;

    if (recipientType === 'BENEFICIARY') {
      const ben = beneficiaries.find((b) => b.id === selectedBenId);
      if (ben) {
        receiverName = ben.name;
        receiverAccountNumber = ben.accountNumber;
        receiverBankName = ben.bankName;
      }
    }

    try {
      const res = await sendTransfer({
        senderAccountId: sourceAccountId,
        receiverAccountNumber,
        receiverName,
        receiverBankName,
        amount: parsedAmount,
        transactionType,
        narration: narration || 'Electronic funds transfer',
        otpCode: code,
      });

      setSuccessInfo({
        txId: res.transaction.id,
        requiresApproval: res.requiresApproval,
        message: res.message,
      });
      onTransferSuccess(res.transaction.id);
    } catch (err: any) {
      setErrorMessage(err.message || 'Transfer failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Send className="w-5 h-5 text-blue-600" /> Send & Transfer Funds
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Interbank RTGS, Wire & Internal Customer-to-Customer Settlement
          </p>
        </div>
        <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-full border border-blue-200">
          256-bit Encrypted
        </span>
      </div>

      {/* Success Banner */}
      {successInfo && (
        <div className="p-6 rounded-xl bg-white border border-green-200 shadow-xs space-y-4">
          <div className="flex items-start gap-3">
            <div className={`p-2 rounded-lg ${successInfo.requiresApproval ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}`}>
              {successInfo.requiresApproval ? <Clock className="w-6 h-6" /> : <CheckCircle2 className="w-6 h-6" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {successInfo.requiresApproval ? 'Transfer Sent for Compliance Approval' : 'Transfer Settled Successfully!'}
              </h3>
              <p className="text-xs text-slate-600 mt-1">{successInfo.message}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => onOpenReceipt(successInfo.txId)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
            >
              <Receipt className="w-4 h-4" /> View & Print Receipt
            </button>
            <button
              onClick={() => {
                setSuccessInfo(null);
                setAmount('');
                setNarration('');
              }}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Send Another Transfer
            </button>
          </div>
        </div>
      )}

      {/* Transfer Form */}
      <form onSubmit={handleInitiateTransfer} className="bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-xs space-y-6">
        {errorMessage && (
          <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* 1. Originating Account */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
            1. Debit Source Account
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                onClick={() => setSourceAccountId(acc.id)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  sourceAccountId === acc.id
                    ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900">{acc.accountType} ACCOUNT</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    acc.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {acc.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-mono mt-1">•••• {acc.accountNumber}</p>
                <p className="text-base font-extrabold text-slate-900 font-mono mt-2">
                  ${acc.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })} USD
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Recipient Mode */}
        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
            2. Choose Beneficiary or Recipient
          </label>
          <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl w-full sm:w-80 text-xs">
            <button
              type="button"
              onClick={() => setRecipientType('BENEFICIARY')}
              className={`flex-1 py-1.5 font-bold rounded-lg transition-all cursor-pointer ${
                recipientType === 'BENEFICIARY' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Saved Beneficiaries
            </button>
            <button
              type="button"
              onClick={() => setRecipientType('CUSTOM')}
              className={`flex-1 py-1.5 font-bold rounded-lg transition-all cursor-pointer ${
                recipientType === 'CUSTOM' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              New Recipient / Bank
            </button>
          </div>

          {recipientType === 'BENEFICIARY' ? (
            <div>
              {beneficiaries.length === 0 ? (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
                  No saved recipients found. Switch to "New Recipient / Bank" above.
                </div>
              ) : (
                <select
                  value={selectedBenId}
                  onChange={(e) => setSelectedBenId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500"
                >
                  {beneficiaries.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.nickname || b.bankName}) — Acc: {b.accountNumber}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Beneficiary Legal Name</label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g. Eleanor Vance or Acme Corp"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Account Number / IBAN</label>
                <input
                  type="text"
                  required
                  value={customAccountNumber}
                  onChange={(e) => setCustomAccountNumber(e.target.value)}
                  placeholder="1008492019"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Bank Name</label>
                <input
                  type="text"
                  required
                  value={customBankName}
                  onChange={(e) => setCustomBankName(e.target.value)}
                  placeholder="Meridian Bank N.A."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Routing Number (ABA)</label>
                <input
                  type="text"
                  value={customRoutingNumber}
                  onChange={(e) => setCustomRoutingNumber(e.target.value)}
                  placeholder="122000496"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* 3. Amount & Settlement Type */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              3. Transfer Amount (USD)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-base">$</span>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-base font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            {selectedSourceAccount && (
              <p className="text-[11px] text-slate-500">
                Max Daily Limit: ${selectedSourceAccount.dailyTransferLimit.toLocaleString()} USD
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Transfer Protocol
            </label>
            <select
              value={transactionType}
              onChange={(e) => setTransactionType(e.target.value as any)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500"
            >
              <option value="TRANSFER">Standard ACH / Account Transfer</option>
              <option value="WIRE">Fedwire Priority Real-Time Wire Settlement</option>
            </select>
          </div>
        </div>

        {/* 4. Narration */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
            4. Narration / Payment Reference Note
          </label>
          <input
            type="text"
            value={narration}
            onChange={(e) => setNarration(e.target.value)}
            placeholder="e.g. Monthly vendor retainer invoice #2049"
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* High Value Notice */}
        {isHighValue && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              <strong>Security Clearance Notice:</strong> Transfers exceeding $5,000.00 or Priority Wires undergo automated risk & security verification before final Fedwire clearing.
            </p>
          </div>
        )}

        {/* Submit */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-xs transition-all cursor-pointer"
          >
            {loading ? 'Processing Security Clearance...' : 'Review & Authorize Transfer'} <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* OTP Challenge Modal */}
      <OtpModal
        isOpen={showOtpModal}
        generatedCode={generatedOtpCode}
        onVerify={handleOtpVerified}
        onClose={() => setShowOtpModal(false)}
        actionTitle="Transfer Authorization"
        amount={parsedAmount}
      />
    </div>
  );
};
