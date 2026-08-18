import React, { useState, useEffect } from 'react';
import { SupportTicket, SupportMessage, User } from '../../types.ts';
import { fetchTickets, createTicket, fetchTicketMessages, sendTicketMessage } from '../../lib/api.ts';
import {
  HelpCircle,
  Plus,
  Send,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Paperclip,
} from 'lucide-react';

interface Props {
  user: User;
  initialTransactionRef?: string;
}

export const SupportView: React.FC<Props> = ({ user, initialTransactionRef }) => {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [newMessageText, setNewMessageText] = useState('');

  // Create ticket state
  const [showCreateModal, setShowCreateModal] = useState(!!initialTransactionRef);
  const [category, setCategory] = useState<'TRANSACTION' | 'ACCOUNT_SECURITY' | 'TRANSFER_ISSUE' | 'CARD_SERVICES' | 'GENERAL'>('TRANSFER_ISSUE');
  const [subject, setSubject] = useState(initialTransactionRef ? `Inquiry regarding transaction ${initialTransactionRef}` : '');
  const [initialMessage, setInitialMessage] = useState('');
  const [txRef, setTxRef] = useState(initialTransactionRef || '');
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [loading, setLoading] = useState(false);

  const loadTickets = async () => {
    try {
      const data = await fetchTickets();
      setTickets(data);
      if (data.length > 0 && !activeTicketId) {
        setActiveTicketId(data[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  useEffect(() => {
    if (activeTicketId) {
      fetchTicketMessages(activeTicketId).then(setMessages);
    }
  }, [activeTicketId]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await createTicket({
        category,
        subject,
        message: initialMessage,
        priority,
        transactionReference: txRef || undefined,
      });
      setShowCreateModal(false);
      setSubject('');
      setInitialMessage('');
      setTxRef('');
      await loadTickets();
      setActiveTicketId(res.ticket.id);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicketId || !newMessageText.trim()) return;

    try {
      const res = await sendTicketMessage(activeTicketId, newMessageText.trim());
      setMessages((prev) => [...prev, res.message]);
      setNewMessageText('');
    } catch (e) {
      console.error(e);
    }
  };

  const activeTicket = tickets.find((t) => t.id === activeTicketId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-indigo-600" /> Customer Support & Compliance Desk
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            24/7 direct communication with bank operators and dispute resolution specialists
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Open New Support Ticket
        </button>
      </div>

      {/* Main Support Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tickets Sidebar */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Your Tickets</span>
            <span className="text-[11px] font-bold text-indigo-600 font-mono">{tickets.length} total</span>
          </div>

          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {tickets.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">No support tickets found.</div>
            ) : (
              tickets.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setActiveTicketId(t.id)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all text-xs space-y-1.5 ${
                    activeTicketId === t.id
                      ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600/30'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-900">{t.ticketNumber}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      t.status === 'OPEN' ? 'bg-amber-100 text-amber-800' :
                      t.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {t.status}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-800 line-clamp-1">{t.subject}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>{t.category}</span>
                    <span>{new Date(t.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Active Ticket Chat */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[650px]">
          {activeTicket ? (
            <>
              {/* Ticket Header */}
              <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/60 rounded-t-2xl">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{activeTicket.subject}</span>
                    <span className="font-mono text-xs text-slate-500 font-bold">({activeTicket.ticketNumber})</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Category: <strong className="text-slate-700">{activeTicket.category}</strong>
                    {activeTicket.transactionReference && (
                      <span className="ml-2 font-mono text-indigo-600 font-semibold">Ref: {activeTicket.transactionReference}</span>
                    )}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  activeTicket.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {activeTicket.status}
                </span>
              </div>

              {/* Messages Thread */}
              <div className="flex-1 p-5 overflow-y-auto space-y-4">
                {messages.map((m) => {
                  const isAdmin = m.senderRole === 'admin';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isAdmin ? 'items-start' : 'items-end'}`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mb-1">
                        <span className="font-semibold text-slate-700">{m.senderName}</span>
                        {isAdmin && (
                          <span className="px-1.5 py-0.2 rounded bg-blue-100 text-blue-800 text-[9px] font-extrabold uppercase">
                            Support Specialist
                          </span>
                        )}
                        <span>•</span>
                        <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div
                        className={`max-w-md p-3.5 rounded-2xl text-xs leading-relaxed ${
                          isAdmin
                            ? 'bg-slate-100 text-slate-900 rounded-tl-xs border border-slate-200'
                            : 'bg-indigo-600 text-white rounded-tr-xs shadow-xs'
                        }`}
                      >
                        {m.message}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Message Input Box */}
              <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-200 flex items-center gap-2 bg-white rounded-b-2xl">
                <input
                  type="text"
                  value={newMessageText}
                  onChange={(e) => setNewMessageText(e.target.value)}
                  placeholder="Type your message to bank support..."
                  className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!newMessageText.trim()}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 text-xs">
              <MessageSquare className="w-10 h-10 text-slate-300 mb-2" />
              <p className="font-semibold text-slate-700">Select a ticket from the left panel</p>
              <p>or click "Open New Support Ticket" to start an inquiry.</p>
            </div>
          )}
        </div>
      </div>

      {/* New Ticket Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Open Customer Support Ticket</h3>
            <form onSubmit={handleCreateTicket} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Issue Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                >
                  <option value="TRANSFER_ISSUE">Transfer & Wire Issue</option>
                  <option value="ACCOUNT_SECURITY">Account Security & Freeze Resolution</option>
                  <option value="TRANSACTION">Transaction Verification / Dispute</option>
                  <option value="CARD_SERVICES">Debit Card & Account Services</option>
                  <option value="GENERAL">General Banking Inquiry</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Wire transfer verification status request"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Linked Transaction Reference (Optional)</label>
                <input
                  type="text"
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                  placeholder="e.g. TXN-LEO-849202"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Detailed Explanation</label>
                <textarea
                  required
                  rows={4}
                  value={initialMessage}
                  onChange={(e) => setInitialMessage(e.target.value)}
                  placeholder="Please describe your inquiry, issue, or request in detail..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl resize-none"
                ></textarea>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2 font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-xs"
                >
                  {loading ? 'Submitting...' : 'Submit Support Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
