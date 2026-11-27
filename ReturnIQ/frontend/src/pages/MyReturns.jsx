import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { returnAPI, escalationAPI } from '../services/api';
import {
  RotateCcw,
  Clock,
  CheckCircle2,
  AlertCircle,
  Truck,
  Check,
  Send,
  Eye,
  AlertTriangle,
  FileText,
  DollarSign,
  Package,
  PlusCircle,
  ShieldAlert,
  ArrowRight,
  ExternalLink,
  X
} from 'lucide-react';

export const MyReturns = () => {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  // Detail Modal State
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  // Ship Item Modal State
  const [shipModalReturn, setShipModalReturn] = useState(null);
  const [shippingNotes, setShippingNotes] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Escalate Dispute Modal State
  const [escalateModalReturn, setEscalateModalReturn] = useState(null);
  const [escalationReason, setEscationReason] = useState('');
  const [submittingEscalation, setSubmittingEscalation] = useState(false);
  const [escalationSuccess, setEscalationSuccess] = useState('');

  useEffect(() => {
    fetchReturns();
  }, []);

  const fetchReturns = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await returnAPI.getMyReturns();
      setReturns(res.data || []);
    } catch (err) {
      console.error('Failed to load customer returns:', err);
      setError(err.message || 'Failed to load returns');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetails = async (returnId) => {
    try {
      setDetailLoading(true);
      const res = await returnAPI.getReturnById(returnId);
      setSelectedReturn(res.data);
    } catch (err) {
      console.error('Failed to load return details:', err);
      alert('Failed to load return details: ' + err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageInput.trim() || !selectedReturn) return;

    try {
      setSendingMessage(true);
      await returnAPI.postReturnMessage(selectedReturn.id, { message_body: messageInput.trim() });
      setMessageInput('');
      const refreshed = await returnAPI.getReturnById(selectedReturn.id);
      setSelectedReturn(refreshed.data);
    } catch (err) {
      alert('Failed to send message: ' + err.message);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleMarkShipped = async (e) => {
    e.preventDefault();
    if (!shipModalReturn) return;

    try {
      setUpdatingStatus(true);
      await returnAPI.updateReturnStatus(shipModalReturn.id, {
        status: 'item_shipped',
        notes: shippingNotes || 'Customer shipped item back for inspection.',
      });
      setShipModalReturn(null);
      setShippingNotes('');
      fetchReturns();
      if (selectedReturn && selectedReturn.id === shipModalReturn.id) {
        handleOpenDetails(shipModalReturn.id);
      }
    } catch (err) {
      alert('Failed to update status to shipped: ' + err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleEscalateDispute = async (e) => {
    e.preventDefault();
    if (!escalateModalReturn || !escalationReason.trim()) return;

    try {
      setSubmittingEscalation(true);
      const res = await escalationAPI.createEscalation({
        dispute_type: 'return_request',
        return_id: escalateModalReturn.id,
        escalation_reason: escalationReason.trim(),
      });
      setEscalationSuccess(`Dispute submitted to ReturnIQ Platform Arbitration! Reference: ${res.data.escalation_number}`);
      setTimeout(() => {
        setEscalateModalReturn(null);
        setEscationReason('');
        setEscalationSuccess('');
      }, 2000);
    } catch (err) {
      alert('Failed to escalate dispute: ' + err.message);
    } finally {
      setSubmittingEscalation(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'requested':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3.5 h-3.5" /> Requested
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <CheckCircle2 className="w-3.5 h-3.5" /> Return Approved
          </span>
        );
      case 'item_shipped':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <Truck className="w-3.5 h-3.5" /> Item Shipped
          </span>
        );
      case 'item_received':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200">
            <Package className="w-3.5 h-3.5" /> Received at Depot
          </span>
        );
      case 'inspected':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <Eye className="w-3.5 h-3.5" /> Inspected
          </span>
        );
      case 'refund_processed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <DollarSign className="w-3.5 h-3.5" /> Refund Processed
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertCircle className="w-3.5 h-3.5" /> Rejected
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  const getStepProgress = (status) => {
    const steps = [
      { key: 'requested', label: 'Requested' },
      { key: 'approved', label: 'Approved' },
      { key: 'item_shipped', label: 'Shipped' },
      { key: 'inspected', label: 'Inspected' },
      { key: 'refund_processed', label: 'Refunded' },
    ];

    const order = ['requested', 'approved', 'item_shipped', 'item_received', 'inspected', 'refund_processed'];
    const currentIndex = order.indexOf(status);

    if (status === 'rejected' || status === 'cancelled') {
      return (
        <div className="text-xs text-rose-700 flex items-center gap-1.5 font-medium mt-3">
          <AlertCircle className="w-4 h-4" /> Case is {status}
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 mt-4">
        {steps.map((st, idx) => {
          const stepIndex = order.indexOf(st.key);
          const isDone = currentIndex >= stepIndex;
          const isCurrent = currentIndex === stepIndex;

          return (
            <React.Fragment key={st.key}>
              <div className="flex items-center gap-1.5">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 border border-slate-200 text-slate-400'
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                </div>
                <span
                  className={`text-xs ${
                    isCurrent
                      ? 'text-slate-900 font-semibold'
                      : isDone
                      ? 'text-emerald-700'
                      : 'text-slate-400'
                  }`}
                >
                  {st.label}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div
                  className={`flex-1 h-0.5 min-w-[12px] ${
                    currentIndex > stepIndex ? 'bg-emerald-600' : 'bg-slate-200'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  const filteredReturns = returns.filter((ret) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'active') return ['requested', 'approved', 'item_shipped', 'item_received', 'inspected'].includes(ret.status);
    if (activeFilter === 'refunded') return ret.status === 'refund_processed';
    if (activeFilter === 'rejected') return ret.status === 'rejected';
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600">
                <RotateCcw className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Product Returns & Refunds</h1>
                <p className="text-slate-500 text-xs sm:text-sm">
                  Track return requests, shipments, inspection status, and payment refund references.
                </p>
              </div>
            </div>
          </div>

          <Link
            to="/request-return"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-all shadow-xs"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Return Request</span>
          </Link>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 overflow-x-auto">
          {[
            { id: 'all', label: 'All Returns' },
            { id: 'active', label: 'In Progress' },
            { id: 'refunded', label: 'Refunded' },
            { id: 'rejected', label: 'Rejected' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeFilter === tab.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-700 text-xs">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Error Loading Returns</p>
              <p className="text-rose-600">{error}</p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs">
            <div className="w-8 h-8 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-500 text-xs">Loading your return requests...</p>
          </div>
        ) : filteredReturns.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs">
            <RotateCcw className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">No Returns Found</h3>
            <p className="text-slate-500 text-xs max-w-md mx-auto mb-6">
              You don't have any product returns filed under this filter. If you recently purchased a product that has issues, check if it's eligible.
            </p>
            <Link
              to="/request-return"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs transition-colors shadow-xs"
            >
              Start Return Request <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredReturns.map((ret) => (
              <div
                key={ret.id}
                className="bg-white border border-slate-200/90 rounded-2xl p-6 transition-all hover:border-slate-300 shadow-xs hover:shadow-md"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {ret.product_image ? (
                        <img src={ret.product_image} alt={ret.model_name} className="w-full h-full object-cover" />
                      ) : (
                        <Package className="w-7 h-7 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs font-bold text-indigo-600">{ret.return_number}</span>
                        {getStatusBadge(ret.status)}
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{ret.model_name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Brand: <span className="text-slate-800 font-medium">{ret.company_name}</span> • Serial: <span className="font-mono text-slate-800">{ret.serial_number}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {ret.status === 'approved' && (
                      <button
                        onClick={() => setShipModalReturn(ret)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold transition-colors shadow-xs"
                      >
                        <Truck className="w-3.5 h-3.5" /> Mark Item Shipped
                      </button>
                    )}

                    {['rejected'].includes(ret.status) && (
                      <button
                        onClick={() => setEscalateModalReturn(ret)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-semibold transition-colors"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" /> Escalate Dispute
                      </button>
                    )}

                    <button
                      onClick={() => handleOpenDetails(ret.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium border border-slate-200 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Dossier & Chat
                    </button>
                  </div>
                </div>

                {/* Reason & Refund Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 font-medium">Return Reason:</span>{' '}
                    <span className="text-slate-900 font-semibold">{ret.return_reason}</span>
                    <div className="text-slate-500 mt-1">
                      Condition reported: <span className="capitalize text-slate-800 font-medium">{ret.item_condition.replace('_', ' ')}</span>
                    </div>
                  </div>

                  {ret.status === 'refund_processed' ? (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
                      <div className="font-semibold flex items-center gap-1.5">
                        <DollarSign className="w-4 h-4" /> Refund Authorized: ${Number(ret.refund_amount).toFixed(2)}
                      </div>
                      <div className="text-[11px] text-emerald-700 mt-0.5">
                        Payment Gateway Ref: <span className="font-mono font-bold">{ret.refund_reference}</span>
                      </div>
                    </div>
                  ) : ret.decision_notes ? (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
                      <span className="text-slate-500 font-medium block mb-0.5">Company Staff Note:</span>
                      {ret.decision_notes}
                    </div>
                  ) : null}
                </div>

                {/* Progress Stepper */}
                {getStepProgress(ret.status)}
              </div>
            ))}
          </div>
        )}

        {/* DETAIL DOSSIER & MESSAGES MODAL */}
        {selectedReturn && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs overflow-y-auto">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-6">
                <div>
                  <span className="text-xs font-mono text-indigo-600 font-semibold">{selectedReturn.return_number}</span>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5">Return Case Dossier</h2>
                </div>
                <button
                  onClick={() => setSelectedReturn(null)}
                  className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Product & Return Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                <div>
                  <p className="text-slate-500">Product Model:</p>
                  <p className="text-slate-900 font-semibold text-sm">{selectedReturn.model_name}</p>
                  <p className="text-slate-500 mt-2">Brand / Manufacturer:</p>
                  <p className="text-slate-800">{selectedReturn.company_name}</p>
                </div>
                <div>
                  <p className="text-slate-500">Serial Number:</p>
                  <p className="text-slate-900 font-mono font-semibold">{selectedReturn.serial_number}</p>
                  <p className="text-slate-500 mt-2">Current Status:</p>
                  <div className="mt-1">{getStatusBadge(selectedReturn.status)}</div>
                </div>
              </div>

              {/* Evidence Photo if present */}
              {selectedReturn.evidence_photo_url && (
                <div className="mb-6">
                  <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                    Supporting Photo Uploaded
                  </h4>
                  <div className="w-48 h-36 rounded-xl border border-slate-200 overflow-hidden group relative shadow-xs">
                    <img
                      src={selectedReturn.evidence_photo_url}
                      alt="Return Evidence"
                      className="w-full h-full object-cover"
                    />
                    <a
                      href={selectedReturn.evidence_photo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="absolute inset-0 bg-slate-900/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs font-semibold gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Open Full
                    </a>
                  </div>
                </div>
              )}

              {/* Audit History Timeline */}
              <div className="mb-6">
                <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-3">
                  Lifecycle & Inspection Audit Trail
                </h4>
                <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  {selectedReturn.history?.map((h) => (
                    <div key={h.id} className="text-xs border-l-2 border-indigo-600 pl-3 py-1">
                      <div className="flex items-center justify-between text-slate-500">
                        <span className="font-semibold text-slate-900 capitalize">{h.new_status.replace('_', ' ')}</span>
                        <span>{new Date(h.created_at).toLocaleString()}</span>
                      </div>
                      <p className="text-slate-700 mt-1">{h.notes}</p>
                      <span className="text-[10px] text-slate-400">By {h.changed_by_name} ({h.changed_by_role})</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Direct Messages Thread */}
              <div className="mb-6">
                <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-3">
                  Customer & Staff Messaging
                </h4>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 max-h-56 overflow-y-auto space-y-3 mb-3">
                  {selectedReturn.messages?.length === 0 ? (
                    <p className="text-slate-400 text-xs italic text-center py-4">No messages sent yet.</p>
                  ) : (
                    selectedReturn.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`p-3 rounded-xl text-xs max-w-[85%] ${
                          m.sender_role === 'customer'
                            ? 'ml-auto bg-indigo-50 border border-indigo-200 text-indigo-900'
                            : 'mr-auto bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        <div className="font-semibold text-[11px] mb-1 flex items-center justify-between gap-3">
                          <span>{m.sender_name} ({m.sender_role})</span>
                          <span className="text-[9px] text-slate-400">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p>{m.message_body}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="Type a message or response to company staff..."
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-4 py-2 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                  <button
                    type="submit"
                    disabled={sendingMessage || !messageInput.trim()}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> Send
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* MARK ITEM SHIPPED MODAL */}
        {shipModalReturn && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl">
              <h3 className="text-lg font-bold text-slate-900 mb-2">Mark Item Shipped</h3>
              <p className="text-xs text-slate-500 mb-4">
                Return request <span className="font-mono text-indigo-600 font-semibold">{shipModalReturn.return_number}</span> has been approved by the company. Provide your courier tracking number or dispatch note below.
              </p>

              <form onSubmit={handleMarkShipped} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Courier / Shipping Tracking Details
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingNotes}
                    onChange={(e) => setShippingNotes(e.target.value)}
                    placeholder="e.g., FedEx Tracking #123456789012"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShipModalReturn(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updatingStatus}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50"
                  >
                    {updatingStatus ? 'Updating...' : 'Confirm Shipment'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ESCALATE DISPUTE MODAL */}
        {escalateModalReturn && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-2xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Escalate Dispute to Platform Admin</h3>
                  <p className="text-xs text-slate-500">
                    Return reference <span className="font-mono text-amber-700 font-semibold">{escalateModalReturn.return_number}</span>
                  </p>
                </div>
              </div>

              {escalationSuccess ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                  {escalationSuccess}
                </div>
              ) : (
                <form onSubmit={handleEscalateDispute} className="space-y-4">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                    <p className="font-semibold text-slate-900 mb-1">ReturnIQ Arbitration Process</p>
                    <p>
                      If you believe your return was unfairly rejected or delayed by the company, an independent platform administrator will inspect all case logs, courier receipts, and photos to render a binding resolution.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Reason for Escalation <span className="text-rose-600">*</span>
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={escalationReason}
                      onChange={(e) => setEscationReason(e.target.value)}
                      placeholder="Provide specific details why you dispute the company's decision (minimum 15 characters)..."
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEscalateModalReturn(null)}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingEscalation || escalationReason.trim().length < 15}
                      className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50"
                    >
                      {submittingEscalation ? 'Escalating...' : 'Submit to Arbitration'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
