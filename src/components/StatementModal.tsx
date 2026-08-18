import React from 'react';
import { Account, Transaction, User, BankContactDetails } from '../types.ts';
import { Building2, Printer, X, FileText, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

interface Props {
  data: {
    account: Account;
    user: User;
    transactions: Transaction[];
    generatedAt: string;
    bankInfo: BankContactDetails;
  } | null;
  onClose: () => void;
}

export const StatementModal: React.FC<Props> = ({ data, onClose }) => {
  if (!data) return null;

  const { account, user, transactions, generatedAt, bankInfo } = data;

  const totalCredits = transactions
    .filter((t) => (t.receiverAccountId === account.id || t.receiverAccountNumber === account.accountNumber) && t.status === 'COMPLETED')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalDebits = transactions
    .filter((t) => (t.senderAccountId === account.id || t.senderAccountNumber === account.accountNumber) && t.status === 'COMPLETED')
    .reduce((sum, t) => sum + t.amount, 0);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div id="statement-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div id="statement-modal-card" className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-700" />
            <span className="font-semibold text-slate-800">Official Account Statement</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              id="statement-print-btn"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 shadow-2xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" /> Print Statement
            </button>
            <button
              id="statement-close-btn"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 md:p-8 overflow-y-auto space-y-6">
          {/* Institution & Client Info Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-slate-200 gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold tracking-tight text-slate-900">{bankInfo.institutionName}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">FDIC INSURED</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{bankInfo.headquartersAddress}</p>
              <p className="text-xs text-slate-500">Routing (ABA): <span className="font-mono font-medium">{bankInfo.routingNumber}</span> • SWIFT/BIC: <span className="font-mono font-medium">{bankInfo.swiftBic}</span></p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-left md:text-right text-xs space-y-1">
              <p className="font-bold text-slate-800">{user.fullName}</p>
              <p className="text-slate-500">{user.email}</p>
              <p className="text-slate-500 font-mono">Statement Date: {new Date(generatedAt).toLocaleDateString()}</p>
            </div>
          </div>

          {/* Account Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Account Type & No.</span>
              <p className="text-base font-bold text-slate-900 mt-1">{account.accountType} ACCOUNT</p>
              <p className="text-xs font-mono text-slate-600">•••• {account.accountNumber}</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Inflows (Credits)</span>
              <p className="text-base font-bold text-emerald-700 mt-1">+${totalCredits.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
              <p className="text-xs text-slate-500">Deposits & incoming wires</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Closing Ledger Balance</span>
              <p className="text-xl font-extrabold text-slate-900 mt-1">${account.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })} {account.currency}</p>
              <p className="text-xs text-slate-500">Status: <span className="font-semibold text-slate-700">{account.status}</span></p>
            </div>
          </div>

          {/* Transactions Ledger */}
          <div>
            <h4 className="text-sm font-bold text-slate-900 mb-3 uppercase tracking-wider">Transaction Activity Breakdown</h4>
            {transactions.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 text-slate-500 text-sm">
                No recorded transactions for this accounting period.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100/75 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Reference</th>
                      <th className="px-4 py-3">Description / Narration</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Amount (USD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {transactions.map((tx) => {
                      const isCredit = tx.receiverAccountId === account.id || tx.receiverAccountNumber === account.accountNumber;
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                            {new Date(tx.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 font-mono font-medium text-slate-800 whitespace-nowrap">
                            {tx.reference}
                          </td>
                          <td className="px-4 py-3 text-slate-800 max-w-xs truncate">
                            <span className="font-medium">{tx.narration}</span>
                            <span className="block text-[11px] text-slate-400">
                              {isCredit ? `From: ${tx.senderName}` : `To: ${tx.receiverName}`}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                              {tx.transactionType}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              tx.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                              tx.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                              tx.status === 'FROZEN' ? 'bg-blue-100 text-blue-800' : 'bg-rose-100 text-rose-800'
                            }`}>
                              {tx.status}
                            </span>
                          </td>
                          <td className={`px-4 py-3 text-right font-mono font-bold whitespace-nowrap ${
                            isCredit ? 'text-emerald-700' : 'text-slate-900'
                          }`}>
                            {isCredit ? '+' : '-'}${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Statement Footer */}
          <div className="border-t border-slate-200 pt-4 text-[11px] text-slate-400 text-center">
            Meridian Bank N.A. • Regulated by the Office of the Comptroller of the Currency (OCC) • Equal Housing Lender
          </div>
        </div>

        {/* Action */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            id="statement-dismiss-btn"
            onClick={onClose}
            className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors shadow-xs"
          >
            Close Statement
          </button>
        </div>
      </div>
    </div>
  );
};
