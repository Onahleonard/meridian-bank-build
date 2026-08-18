import React, { useState, useEffect } from 'react';
import { SupportTicket, SupportMessage, User } from '../../types.ts';
import { fetchTickets, fetchTicketMessages, sendTicketMessage, updateTicketStatus } from '../../lib/api.ts';
import {
  HelpCircle,
  MessageSquare,
  Send,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UserCheck,
} from 'lucide-react';

interface Props {
  adminUser: User;
}

export const AdminSupportView: React.FC<Props> = ({ adminUser }) => {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [replyText, setReplyText] = useState('');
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

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicketId || !replyText.trim()) return;

    try {
      setLoading(true);
      const res = await sendTicketMessage(activeTicketId, replyText.trim());
      setMessages((prev) => [...prev, res.message]);
      setReplyText('');
      await loadTickets();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED') => {
    if (!activeTicketId) return;
    try {
      await updateTicketStatus(activeTicketId, newStatus);
      await loadTickets();
    } catch (e) {
      console.error(e);
    }
  };

  const activeTicket = tickets.find((t) => t.id === activeTicketId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-indigo-600" /> Customer Inquiries & Dispute Resolution Desk
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Review customer inquiries, investigate transaction claims, and send official bank resolutions
        </p>
      </div>

      {/* Support Inbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ticket List */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Inbox Tickets</span>
            <span className="text-xs font-mono font-bold text-indigo-600">{tickets.length} total</span>
          </div>

          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {tickets.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">No support tickets in inbox.</div>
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
                  <p className="font-bold text-slate-800 line-clamp-1">{t.subject}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-semibold text-slate-600">{t.userName}</span>
                    <span>{new Date(t.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Message Thread & Resolution Controls */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[650px]">
          {activeTicket ? (
            <>
              {/* Header */}
              <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60 rounded-t-2xl">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{activeTicket.subject}</span>
                    <span className="font-mono text-xs text-slate-500 font-bold">({activeTicket.ticketNumber})</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Customer: <strong className="text-slate-800">{activeTicket.userName}</strong> • Category: <strong className="text-slate-700">{activeTicket.category}</strong>
                    {activeTicket.transactionReference && (
                      <span className="ml-2 font-mono text-indigo-600 font-semibold">Ref: {activeTicket.transactionReference}</span>
                    )}
                  </p>
                </div>

                {/* Status Dropdown */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">Status:</span>
                  <select
                    value={activeTicket.status}
                    onChange={(e) => handleStatusChange(e.target.value as any)}
                    className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-800"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </div>
              </div>

              {/* Message List */}
              <div className="flex-1 p-5 overflow-y-auto space-y-4">
                {messages.map((m) => {
                  const isAdmin = m.senderRole === 'admin';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mb-1">
                        <span className="font-semibold text-slate-700">{m.senderName}</span>
                        {isAdmin && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 text-[9px] font-extrabold uppercase">
                            Bank Operator
                          </span>
                        )}
                        <span>•</span>
                        <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div
                        className={`max-w-md p-3.5 rounded-2xl text-xs leading-relaxed ${
                          isAdmin
                            ? 'bg-slate-900 text-white rounded-tr-xs shadow-xs'
                            : 'bg-slate-100 text-slate-900 rounded-tl-xs border border-slate-200'
                        }`}
                      >
                        {m.message}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Message Reply Box */}
              <form onSubmit={handleSendReply} className="p-4 border-t border-slate-200 flex items-center gap-2 bg-white rounded-b-2xl">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Enter official bank response to client..."
                  className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || loading}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 text-xs">
              <MessageSquare className="w-10 h-10 text-slate-300 mb-2" />
              <p className="font-semibold text-slate-700">Select an inquiry to view communications</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
