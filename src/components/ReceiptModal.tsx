import React from 'react';
import { TransactionReceipt } from '../types.ts';
import { CheckCircle2, AlertTriangle, ShieldCheck, Printer, X, Download, Building2 } from 'lucide-react';

interface Props {
  receipt: TransactionReceipt | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<Props> = ({ receipt, onClose }) => {
  if (!receipt) return null;

  const handlePrint = () => {
    window.print();
  };

  const getStatusBadge = () => {
    switch (receipt.status) {
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" /> Settled / Completed
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300">
            <AlertTriangle className="w-3.5 h-3.5" /> Pending Compliance Authorization
          </span>
        );
      case 'FROZEN':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-300">
            <ShieldCheck className="w-3.5 h-3.5" /> Security Compliance Hold
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-300">
            <X className="w-3.5 h-3.5" /> Transaction Rejected
          </span>
        );
    }
  };

  return (
    <div id="receipt-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div id="receipt-modal-card" className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header toolbar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-700" />
            <span className="font-semibold text-slate-800 tracking-tight">Official Transaction Voucher</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              id="receipt-print-btn"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 shadow-2xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" /> Print Receipt
            </button>
            <button
              id="receipt-close-btn"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Receipt Document Body */}
        <div className="p-6 md:p-8 overflow-y-auto space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-slate-200 gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-slate-900">MERIDIAN BANK N.A.</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">MEMBER FDIC</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">100 Wall Street, Floor 28, New York, NY • Wire Desk: +1 (800) 555-MERIDIAN</p>
            </div>
            <div className="text-left md:text-right">
              {getStatusBadge()}
              <p className="text-xs text-slate-400 font-mono mt-1.5">{receipt.receiptNumber}</p>
            </div>
          </div>

          {/* Amount Display */}
          <div className="bg-slate-50/80 rounded-xl p-5 border border-slate-200 text-center">
            <p className="text-xs uppercase tracking-wider font-semibold text-slate-500">Transferred Amount</p>
            <div className="text-3xl font-extrabold text-slate-900 mt-1">
              ${receipt.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {receipt.currency}
            </div>
            <p className="text-xs text-slate-500 mt-1">Zero Fee Electronic Transfer • Authorized Clearing</p>
          </div>

          {/* Transaction Metadata Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Sender (Origin)</p>
              <p className="font-semibold text-slate-900">{receipt.senderInfo.name}</p>
              <p className="text-xs text-slate-600 font-mono">Account: {receipt.senderInfo.accountNumber}</p>
              <p className="text-xs text-slate-500">{receipt.senderInfo.bankName}</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Beneficiary (Destination)</p>
              <p className="font-semibold text-slate-900">{receipt.receiverInfo.name}</p>
              <p className="text-xs text-slate-600 font-mono">Account: {receipt.receiverInfo.accountNumber}</p>
              <p className="text-xs text-slate-500">{receipt.receiverInfo.bankName}</p>
            </div>
          </div>

          {/* Key-Value Breakdown */}
          <div className="border-t border-slate-100 pt-4 space-y-2.5 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Transaction Reference</span>
              <span className="font-mono font-semibold text-slate-800">{receipt.reference}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Timestamp</span>
              <span className="font-medium text-slate-800">{new Date(receipt.generatedAt).toLocaleString()}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Narration / Memo</span>
              <span className="font-medium text-slate-800 max-w-[280px] truncate text-right">{receipt.narration}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Settlement Network</span>
              <span className="font-medium text-slate-800">Meridian Interbank RTGS / Fedwire Protocol</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Total Debited</span>
              <span className="font-bold text-slate-900 font-mono">${receipt.totalDebited.toFixed(2)} USD</span>
            </div>
          </div>

          {/* Security & Verification Disclaimer */}
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-[11px] text-emerald-800">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
            <p>
              This electronic voucher has been generated from the immutable core banking ledger. Any disputes must be lodged within 30 days quoting reference <strong>{receipt.reference}</strong>.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            id="receipt-close-footer-btn"
            onClick={onClose}
            className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors shadow-xs"
          >
            Close Receipt
          </button>
        </div>
      </div>
    </div>
  );
};
