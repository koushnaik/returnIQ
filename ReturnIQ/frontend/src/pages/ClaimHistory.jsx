import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { claimAPI, escalationAPI } from '../services/api';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Clock, 
  Search, 
  ExternalLink, 
  FileText, 
  Building2, 
  CheckCircle2, 
  XCircle, 
  HelpCircle,
  MessageSquare,
  Wrench,
  Truck,
  RotateCcw,
  PlusCircle,
  Send,
  X
} from 'lucide-react';

export const ClaimHistory = () => {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Details Modal
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Clarification Reply Modal
  const [replyClaim, setReplyClaim] = useState(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [replying, setReplying] = useState(false);

  // Escalate Dispute Modal
  const [escalateClaim, setEscalateClaim] = useState(null);
  const [escalationReason, setEscalationReason] = useState('');
  const [submittingEscalation, setSubmittingEscalation] = useState(false);
  const [escalationSuccess, setEscalationSuccess] = useState('');

  const fetchClaims = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await claimAPI.getMyClaims(params);
      if (res.success) {
        setClaims(res.data || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load claims history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchClaims();
  };

  const openClaimDetails = async (claimId) => {
    try {
      setModalLoading(true);
      const res = await claimAPI.getClaimById(claimId);
      if (res.success) {
        setSelectedClaim(res.data);
      }
    } catch (err) {
      alert('Error fetching claim details: ' + err.message);
    } finally {
      setModalLoading(false);
    }
  };

  const handlePostReply = async (e) => {
    e.preventDefault();
    if (!replyMessage.trim() || !replyClaim) return;

    try {
      setReplying(true);
      const res = await claimAPI.postClaimMessage(replyClaim.id, {
        message_body: replyMessage.trim(),
      });
      if (res.success) {
        setReplyClaim(null);
        setReplyMessage('');
        fetchClaims();
        if (selectedClaim && selectedClaim.id === replyClaim.id) {
          openClaimDetails(replyClaim.id);
        }
      }
    } catch (err) {
      alert('Failed to send clarification: ' + err.message);
    } finally {
      setReplying(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'submitted':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3 h-3" /> Submitted
          </span>
        );
      case 'under_review':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <Wrench className="w-3 h-3" /> Under Review
          </span>
        );
      case 'more_info_required':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
            <MessageSquare className="w-3 h-3" /> Info Required
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> Claim Approved
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3" /> Claim Rejected
          </span>
        );
      case 'in_repair':
      case 'replacement_dispatched':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200">
            <Truck className="w-3 h-3" /> In Fulfillment
          </span>
        );
      case 'resolved':
      case 'closed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Resolved
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-6 h-6 text-indigo-600" /> Warranty Claims & Tracking
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Track active repair orders, company evaluation milestones, and defect evidence history.
            </p>
          </div>
          <Link
            to="/submit-claim"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-all"
          >
            <PlusCircle className="w-4 h-4" /> File New Claim
          </Link>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
            {['ALL', 'submitted', 'under_review', 'more_info_required', 'approved', 'in_repair', 'resolved', 'rejected'].map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  statusFilter === tab
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tab.replace('_', ' ').toUpperCase()}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search claim ID, product, defect..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
            />
          </form>
        </div>

        {/* Claims Table / List */}
        {loading ? (
          <div className="p-16 text-center text-xs text-slate-500">Loading your warranty claims...</div>
        ) : claims.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white border border-dashed border-slate-300 text-center space-y-4 shadow-xs">
            <ShieldCheck className="w-10 h-10 text-slate-400 mx-auto" />
            <div className="max-w-md mx-auto space-y-1">
              <h3 className="text-base font-semibold text-slate-900">No Warranty Claims Found</h3>
              <p className="text-xs text-slate-500">
                You currently have no submitted claims in this view. If you experience a hardware defect, you can file a claim against any active registered device.
              </p>
            </div>
            <Link
              to="/submit-claim"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs"
            >
              <PlusCircle className="w-4 h-4" /> File Warranty Claim
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Claim ID</th>
                  <th className="py-3 px-4">Product / Brand</th>
                  <th className="py-3 px-4">Defect Summary</th>
                  <th className="py-3 px-4">Evidence</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4">Current Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {claims.map((claim) => (
                  <tr key={claim.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-600">{claim.claim_number}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 block">{claim.model_name}</span>
                      <span className="text-[10px] text-slate-500 block">SN: {claim.serial_number}</span>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <span className="font-medium text-slate-800 block truncate">{claim.defect_title}</span>
                      <span className="text-[10px] text-indigo-600 block">{claim.defect_category}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-slate-600 text-[11px]">
                        <FileText className="w-3.5 h-3.5 text-indigo-600" />
                        {claim.evidence_count} Assets
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 text-[11px]">
                      {new Date(claim.submitted_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">{getStatusBadge(claim.status)}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {claim.status === 'rejected' && (
                        <button
                          onClick={() => setEscalateClaim(claim)}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 font-semibold text-xs border border-amber-200 transition-colors inline-flex items-center gap-1"
                        >
                          <ShieldAlert className="w-3 h-3" /> Escalate
                        </button>
                      )}
                      {claim.status === 'more_info_required' && (
                        <button
                          onClick={() => setReplyClaim(claim)}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 font-semibold text-xs border border-amber-200 transition-colors"
                        >
                          Respond
                        </button>
                      )}
                      <button
                        onClick={() => openClaimDetails(claim.id)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors border border-slate-200"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Claim Details Modal */}
        {selectedClaim && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono font-bold text-indigo-600 uppercase tracking-wider">
                    {selectedClaim.claim_number}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5">{selectedClaim.defect_title}</h2>
                  <p className="text-xs text-slate-500">
                    {selectedClaim.company_name} — {selectedClaim.model_name} (SN: {selectedClaim.serial_number})
                  </p>
                </div>
                <button
                  onClick={() => setSelectedClaim(null)}
                  className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Status & Resolution Banner */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Claim Status</span>
                  <div className="mt-1">{getStatusBadge(selectedClaim.status)}</div>
                </div>
                {selectedClaim.resolution_type !== 'none' && (
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Authorized Resolution</span>
                    <span className="text-emerald-700 font-bold uppercase text-xs">
                      {selectedClaim.resolution_type.replace('_', ' ')}
                    </span>
                  </div>
                )}
                {selectedClaim.current_logistics_status && (
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Logistics Milestone</span>
                    <span className="font-mono text-cyan-700 text-xs font-semibold">
                      {selectedClaim.current_logistics_status}
                    </span>
                  </div>
                )}
              </div>

              {/* Decision Notes (if any) */}
              {selectedClaim.decision_notes && (
                <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs space-y-1">
                  <span className="font-semibold text-indigo-800 block">Company Decision Note:</span>
                  <p className="text-slate-700 leading-relaxed">{selectedClaim.decision_notes}</p>
                </div>
              )}

              {/* Defect Description */}
              <div className="space-y-1 text-xs">
                <span className="text-slate-600 font-semibold block">Defect Description:</span>
                <p className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 leading-relaxed">
                  {selectedClaim.defect_description}
                </p>
              </div>

              {/* Cloudinary Evidence Gallery */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-600 block">
                  Uploaded Defect Evidence ({selectedClaim.evidences?.length || 0})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {selectedClaim.evidences?.map((ev) => (
                    <a
                      key={ev.id}
                      href={ev.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-300 transition-colors block text-center text-xs group shadow-xs"
                    >
                      {ev.file_type === 'image' ? (
                        <img src={ev.file_url} alt="Proof" className="h-24 w-full object-cover rounded-lg mb-1" />
                      ) : (
                        <div className="h-24 w-full bg-slate-100 rounded-lg flex items-center justify-center text-indigo-600 mb-1">
                          <FileText className="w-6 h-6" />
                        </div>
                      )}
                      <span className="text-[11px] text-indigo-600 group-hover:underline flex items-center justify-center gap-1">
                        View Asset <ExternalLink className="w-3 h-3" />
                      </span>
                    </a>
                  ))}
                </div>
              </div>

              {/* Status Audit Trail */}
              {selectedClaim.history?.length > 0 && (
                <div className="space-y-2 text-xs">
                  <span className="text-slate-600 font-semibold block">Claim Status History & Milestones</span>
                  <div className="space-y-2">
                    {selectedClaim.history.map((h) => (
                      <div
                        key={h.id}
                        className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center text-[11px]"
                      >
                        <div>
                          <span className="font-semibold text-slate-900 uppercase">{h.new_status}</span>
                          <span className="text-slate-500 block text-[10px]">{h.notes}</span>
                        </div>
                        <span className="text-slate-400 text-[10px]">
                          {new Date(h.created_at).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Threaded Messaging */}
              <div className="space-y-2 text-xs border-t border-slate-200 pt-4">
                <span className="text-slate-600 font-semibold block">Company Communication Thread</span>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {selectedClaim.messages?.length === 0 ? (
                    <p className="text-slate-400 text-[11px]">No messages in this thread yet.</p>
                  ) : (
                    selectedClaim.messages?.map((m) => (
                      <div
                        key={m.id}
                        className={`p-2.5 rounded-xl text-xs space-y-1 ${
                          m.sender_role === 'customer'
                            ? 'bg-indigo-50 border border-indigo-200 text-slate-800'
                            : 'bg-purple-50 border border-purple-200 text-slate-800'
                        }`}
                      >
                        <div className="flex justify-between text-[10px] text-slate-500 font-semibold">
                          <span>{m.sender_name} ({m.sender_role})</span>
                          <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p>{m.message_body}</p>
                      </div>
                    ))
                  )}
                </div>

                {/* Quick Reply Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setReplyClaim(selectedClaim);
                  }}
                  className="flex gap-2 pt-2"
                >
                  <button
                    type="submit"
                    className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs"
                  >
                    Send Clarification / Message
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Customer Reply Modal */}
        {replyClaim && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Reply to Company Inquiry</h3>
                  <p className="text-xs text-slate-500">Claim: {replyClaim.claim_number}</p>
                </div>
                <button
                  onClick={() => setReplyClaim(null)}
                  className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {replyClaim.action_required_notes && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  <span className="font-bold block">Company Asked:</span>
                  <p className="mt-1">{replyClaim.action_required_notes}</p>
                </div>
              )}

              <form onSubmit={handlePostReply} className="space-y-3">
                <textarea
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Provide the requested details or answers for the company engineers..."
                  rows={4}
                  required
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={replying}
                    className="flex-1 py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" /> {replying ? 'Sending...' : 'Send Clarification'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplyClaim(null)}
                    className="py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs border border-slate-200"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Dispute Escalation Modal */}
        {escalateClaim && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Escalate Rejected Claim to Arbitration</h3>
                  <p className="text-xs text-slate-500">Claim Ref: {escalateClaim.claim_number}</p>
                </div>
              </div>

              {escalationSuccess ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                  {escalationSuccess}
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (escalationReason.trim().length < 15) return;
                    try {
                      setSubmittingEscalation(true);
                      const res = await escalationAPI.createEscalation({
                        dispute_type: 'warranty_claim',
                        claim_id: escalateClaim.id,
                        escalation_reason: escalationReason.trim(),
                      });
                      setEscalationSuccess(`Dispute submitted to ReturnIQ Platform Arbitration! Ref: ${res.data.escalation_number}`);
                      setTimeout(() => {
                        setEscalateClaim(null);
                        setEscalationReason('');
                        setEscalationSuccess('');
                      }, 2000);
                    } catch (err) {
                      alert('Failed to escalate: ' + err.message);
                    } finally {
                      setSubmittingEscalation(false);
                    }
                  }}
                  className="space-y-4"
                >
                  <p className="text-xs text-slate-600">
                    If you believe your warranty claim was unfairly denied by the manufacturer, explain your grievance. An independent ReturnIQ platform administrator will examine your evidence files and render a binding arbitration ruling.
                  </p>

                  <textarea
                    rows={4}
                    required
                    value={escalationReason}
                    onChange={(e) => setEscalationReason(e.target.value)}
                    placeholder="Provide specific details why you dispute the company's rejection (minimum 15 characters)..."
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                  />

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEscalateClaim(null)}
                      className="px-4 py-2 text-xs text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingEscalation || escalationReason.trim().length < 15}
                      className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50"
                    >
                      {submittingEscalation ? 'Submitting...' : 'Submit to Arbitration'}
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
