import React, { useState, useEffect } from 'react';
import { escalationAPI } from '../services/api';
import {
  ShieldAlert,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  Eye,
  Gavel,
  ExternalLink,
  MessageSquare,
  FileText,
  User,
  Building,
  RotateCcw,
  Check,
  X
} from 'lucide-react';

export const DisputeManagement = () => {
  const [escalations, setEscalations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  // Dossier Modal
  const [selectedEscalation, setSelectedEscalation] = useState(null);
  const [dossierLoading, setDossierLoading] = useState(false);
  const [arbitrationStatus, setArbitrationStatus] = useState('ruling_issued');
  const [rulingDecision, setRulingDecision] = useState('favor_customer');
  const [adminNotes, setAdminNotes] = useState('');
  const [submittingRuling, setSubmittingRuling] = useState(false);
  const [rulingError, setRulingError] = useState('');

  useEffect(() => {
    fetchEscalations();
  }, [statusFilter, typeFilter]);

  const fetchEscalations = async () => {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (typeFilter !== 'all') params.dispute_type = typeFilter;

      const res = await escalationAPI.getEscalations(params);
      setEscalations(res.data || []);
    } catch (err) {
      console.error('Failed to load dispute escalations:', err);
      setError(err.message || 'Failed to load dispute escalations');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDossier = async (id) => {
    try {
      setDossierLoading(true);
      setRulingError('');
      const res = await escalationAPI.getEscalationById(id);
      setSelectedEscalation(res.data);
      setArbitrationStatus(res.data.status === 'pending_arbitration' ? 'ruling_issued' : res.data.status);
      setRulingDecision(res.data.ruling_decision !== 'none' ? res.data.ruling_decision : 'favor_customer');
      setAdminNotes(res.data.admin_notes || '');
    } catch (err) {
      alert('Failed to load case dossier: ' + err.message);
    } finally {
      setDossierLoading(false);
    }
  };

  const handleArbitrate = async (e) => {
    e.preventDefault();
    if (!selectedEscalation) return;

    if (!adminNotes.trim()) {
      setRulingError('Mandatory administrative arbitration notes and rationale are required.');
      return;
    }

    try {
      setSubmittingRuling(true);
      setRulingError('');

      await escalationAPI.arbitrateEscalation(selectedEscalation.id, {
        status: arbitrationStatus,
        ruling_decision: rulingDecision,
        admin_notes: adminNotes.trim(),
      });

      fetchEscalations();
      const refreshed = await escalationAPI.getEscalationById(selectedEscalation.id);
      setSelectedEscalation(refreshed.data);
      alert('Arbitration ruling rendered and recorded successfully.');
    } catch (err) {
      setRulingError(err.message || 'Failed to arbitrate escalation');
    } finally {
      setSubmittingRuling(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending_arbitration':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3" /> Pending Arbitration
          </span>
        );
      case 'under_investigation':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200">
            <Eye className="w-3 h-3" /> Under Investigation
          </span>
        );
      case 'ruling_issued':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Gavel className="w-3 h-3" /> Ruling Issued
          </span>
        );
      case 'dismissed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            Dismissed
          </span>
        );
      default:
        return <span className="px-2 py-0.5 rounded text-xs bg-slate-100 text-slate-700 border border-slate-200">{status}</span>;
    }
  };

  const getRulingBadge = (ruling) => {
    switch (ruling) {
      case 'favor_customer':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Favor Customer (Overturned)
          </span>
        );
      case 'favor_company':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            Favor Company (Upheld)
          </span>
        );
      case 'compromise':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            Compromise Resolution
          </span>
        );
      default:
        return <span className="text-xs text-slate-400">None</span>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700">
              <Gavel className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Platform Dispute Arbitration</h1>
              <p className="text-slate-500 text-xs sm:text-sm">
                Independent dispute mediation for disputed warranty claims and rejected returns across participating brands.
              </p>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-3 bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
            >
              <option value="all">All Statuses</option>
              <option value="pending_arbitration">Pending Arbitration</option>
              <option value="under_investigation">Under Investigation</option>
              <option value="ruling_issued">Ruling Issued</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
            >
              <option value="all">All Types</option>
              <option value="warranty_claim">Warranty Claims</option>
              <option value="return_request">Return Requests</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-700 text-xs">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Error Loading Disputes</p>
              <p className="text-rose-600">{error}</p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs">
            <div className="w-8 h-8 border-4 border-amber-600/30 border-t-amber-600 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-500 text-xs">Loading dispute escalations...</p>
          </div>
        ) : escalations.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs">
            <ShieldAlert className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">No Disputes Pending</h3>
            <p className="text-slate-500 text-xs max-w-md mx-auto">
              All customer warranty and return disputes are resolved or no cases match the selected filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {escalations.map((esc) => (
              <div
                key={esc.id}
                className="bg-white border border-slate-200/90 rounded-2xl p-6 hover:border-slate-300 transition-colors shadow-xs hover:shadow-md"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-amber-700">{esc.escalation_number}</span>
                      {getStatusBadge(esc.status)}
                      <span className="text-[11px] font-semibold text-slate-600 px-2 py-0.5 rounded-full bg-slate-100 uppercase tracking-wider border border-slate-200">
                        {esc.dispute_type.replace('_', ' ')}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {esc.defect_title || esc.return_reason || 'Product Dispute'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Brand: <span className="text-slate-800 font-medium">{esc.company_name}</span> • Customer: <span className="text-slate-800 font-medium">{esc.customer_name}</span> ({esc.customer_email})
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {esc.ruling_decision !== 'none' && (
                      <div className="text-right">
                        <span className="text-[10px] text-slate-500 uppercase block font-medium">Ruling Decision</span>
                        {getRulingBadge(esc.ruling_decision)}
                      </div>
                    )}

                    <button
                      onClick={() => handleOpenDossier(esc.id)}
                      className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-colors shadow-xs flex items-center gap-1.5"
                    >
                      <Gavel className="w-3.5 h-3.5" />
                      <span>Review Case & Arbitrate</span>
                    </button>
                  </div>
                </div>

                <div className="text-xs bg-slate-50 p-4 rounded-xl border border-slate-200 text-slate-700">
                  <span className="text-amber-800 font-semibold block mb-1">Customer Escalation Grievance:</span>
                  <p className="italic">"{esc.escalation_reason}"</p>
                  {esc.admin_notes && (
                    <div className="mt-3 pt-3 border-t border-slate-200">
                      <span className="text-emerald-700 font-semibold block mb-1">Administrative Ruling Findings:</span>
                      <p>{esc.admin_notes}</p>
                      {esc.assigned_admin_name && (
                        <span className="text-[10px] text-slate-400 mt-1 block">Arbitrated by {esc.assigned_admin_name}</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ARBITRATION DOSSIER MODAL */}
        {selectedEscalation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs overflow-y-auto">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-5xl w-full p-6 sm:p-8 max-h-[92vh] overflow-y-auto shadow-2xl">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-6">
                <div>
                  <span className="text-xs font-mono text-amber-700 font-bold">{selectedEscalation.escalation_number}</span>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5">Platform Arbitration Case Dossier</h2>
                  <p className="text-xs text-slate-500">
                    Customer Grievance vs. Brand Decision Mediation
                  </p>
                </div>
                <button
                  onClick={() => setSelectedEscalation(null)}
                  className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Customer Statement */}
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl mb-6 text-xs text-amber-900">
                <span className="font-bold text-amber-800 uppercase tracking-wider block mb-1">
                  Customer Escalation Statement
                </span>
                <p className="italic text-sm">"{selectedEscalation.escalation_reason}"</p>
                <div className="text-[10px] text-amber-700 mt-2">
                  Filed by: {selectedEscalation.customer_name} ({selectedEscalation.customer_email}, {selectedEscalation.customer_phone || 'No phone'}) on {new Date(selectedEscalation.escalated_at).toLocaleString()}
                </div>
              </div>

              {/* Underlying Case: Warranty Claim Details */}
              {selectedEscalation.claim_details && (
                <div className="mb-6 bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-cyan-600" /> Underlying Warranty Claim Details ({selectedEscalation.claim_details.claim_number})
                    </h4>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200 capitalize">
                      Company Status: {selectedEscalation.claim_details.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">Product:</span>
                      <span className="text-slate-900 font-medium">{selectedEscalation.claim_details.model_name}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Brand:</span>
                      <span className="text-slate-900 font-medium">{selectedEscalation.claim_details.company_name}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Serial Number:</span>
                      <span className="text-slate-900 font-mono">{selectedEscalation.claim_details.serial_number}</span>
                    </div>
                  </div>

                  <div className="text-xs">
                    <span className="text-slate-500 block">Defect Title & Description:</span>
                    <p className="text-slate-900 font-medium mt-0.5">{selectedEscalation.claim_details.defect_title}</p>
                    <p className="text-slate-700 mt-1">{selectedEscalation.claim_details.defect_description}</p>
                  </div>

                  {/* Claim Evidences */}
                  {selectedEscalation.claim_details.evidences?.length > 0 && (
                    <div>
                      <span className="text-slate-500 text-xs font-medium block mb-2">Uploaded Claim Evidence Files:</span>
                      <div className="flex flex-wrap gap-3">
                        {selectedEscalation.claim_details.evidences.map((ev) => (
                          <a
                            key={ev.id}
                            href={ev.file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-indigo-600 text-xs font-medium hover:border-indigo-500 flex items-center gap-1.5 shadow-xs"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> View {ev.file_type} proof
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Underlying Case: Return Request Details */}
              {selectedEscalation.return_details && (
                <div className="mb-6 bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <RotateCcw className="w-4 h-4 text-indigo-600" /> Underlying Return Request Details ({selectedEscalation.return_details.return_number})
                    </h4>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200 capitalize">
                      Company Status: {selectedEscalation.return_details.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">Product:</span>
                      <span className="text-slate-900 font-medium">{selectedEscalation.return_details.model_name}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Brand:</span>
                      <span className="text-slate-900 font-medium">{selectedEscalation.return_details.company_name}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Serial Number:</span>
                      <span className="text-slate-900 font-mono">{selectedEscalation.return_details.serial_number}</span>
                    </div>
                  </div>

                  <div className="text-xs">
                    <span className="text-slate-500 block">Return Reason:</span>
                    <p className="text-slate-900 font-medium mt-0.5">{selectedEscalation.return_details.return_reason}</p>
                    <p className="text-slate-700 mt-1">Condition: <span className="capitalize">{selectedEscalation.return_details.item_condition.replace('_', ' ')}</span></p>
                  </div>

                  {selectedEscalation.return_details.evidence_photo_url && (
                    <div>
                      <span className="text-slate-500 text-xs font-medium block mb-1">Return Supporting Photo:</span>
                      <a
                        href={selectedEscalation.return_details.evidence_photo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-800 underline text-xs font-medium"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> View Uploaded Photo Proof
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* ARBITRATION CONSOLE */}
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-xs mb-3 flex items-center gap-2">
                  <Gavel className="w-4 h-4 text-amber-600" />
                  Render Administrative Binding Ruling
                </h4>

                {rulingError && (
                  <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                    {rulingError}
                  </div>
                )}

                <form onSubmit={handleArbitrate} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Arbitration Status</label>
                      <select
                        value={arbitrationStatus}
                        onChange={(e) => setArbitrationStatus(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                      >
                        <option value="under_investigation">Under Investigation (Audit Ongoing)</option>
                        <option value="ruling_issued">Ruling Issued (Binding Administrative Decision)</option>
                        <option value="dismissed">Dismissed (Grievance Ineligible / Lacks Merit)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Ruling Decision</label>
                      <select
                        value={rulingDecision}
                        onChange={(e) => setRulingDecision(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                      >
                        <option value="favor_customer">Favor Customer (Overturn Company Denial)</option>
                        <option value="favor_company">Favor Company (Uphold Company Decision)</option>
                        <option value="compromise">Compromise (Alternative Resolution)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Arbitration Findings & Rationale <span className="text-rose-600">*</span>
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Provide explicit reasons for this ruling, referencing photographic proof, manufacturer warranty clauses, or diagnostic criteria..."
                      className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-slate-200 text-[11px] text-slate-600 shadow-xs">
                    <p>
                      <strong className="text-slate-800">Legal & Platform Note:</strong> When ruling <span className="text-emerald-700 font-semibold">Favor Customer</span>, ReturnIQ automatically updates the underlying warranty claim or return request to <span className="text-emerald-700 font-semibold">Approved</span>, binding the participating company to honor the resolution.
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={submittingRuling}
                      className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-colors shadow-xs disabled:opacity-50"
                    >
                      {submittingRuling ? 'Rendering Ruling...' : 'Publish Binding Ruling'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
