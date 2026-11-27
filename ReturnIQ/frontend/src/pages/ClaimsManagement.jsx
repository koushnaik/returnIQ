import React, { useState, useEffect } from 'react';
import { claimAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  ShieldAlert, 
  Search, 
  ExternalLink, 
  CheckCircle2, 
  XCircle, 
  Wrench, 
  Truck, 
  MessageSquare, 
  FileText, 
  Check, 
  X,
  Clock,
  Send,
  Building2
} from 'lucide-react';

export const ClaimsManagement = () => {
  const { user } = useAuth();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Review & Decision Modal State
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [decisionNotes, setDecisionNotes] = useState('');
  const [resolutionType, setResolutionType] = useState('repair');
  const [logisticsMilestone, setLogisticsMilestone] = useState('WAITING_FOR_SHIPMENT');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchClaims = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await claimAPI.getCompanyClaims(params);
      if (res.success) {
        setClaims(res.data || []);
      }
    } catch (err) {
      console.error('Error fetching claims queue:', err);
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

  const openClaimModal = async (claimId) => {
    try {
      const res = await claimAPI.getClaimById(claimId);
      if (res.success) {
        setSelectedClaim(res.data);
        setDecisionNotes(res.data.decision_notes || '');
        setResolutionType(res.data.resolution_type !== 'none' ? res.data.resolution_type : 'repair');
        setLogisticsMilestone(res.data.current_logistics_status || 'WAITING_FOR_SHIPMENT');
      }
    } catch (err) {
      alert('Error fetching claim details: ' + err.message);
    }
  };

  const handleStatusUpdate = async (status) => {
    if (!selectedClaim) return;

    if (['approved', 'rejected', 'more_info_required'].includes(status) && !decisionNotes.trim()) {
      alert('Decision notes are mandatory when approving, rejecting, or requesting additional information.');
      return;
    }

    try {
      setActionLoading(true);
      const payload = {
        status,
        notes: decisionNotes.trim(),
        resolution_type: status === 'approved' ? resolutionType : undefined,
      };

      const res = await claimAPI.updateClaimStatus(selectedClaim.id, payload);
      if (res.success) {
        setSelectedClaim(null);
        setDecisionNotes('');
        fetchClaims();
      }
    } catch (err) {
      alert('Failed to update claim status: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleLogisticsUpdate = async () => {
    if (!selectedClaim) return;
    try {
      setActionLoading(true);
      const res = await claimAPI.updateLogisticsStatus(selectedClaim.id, {
        logistics_status: logisticsMilestone,
        notes: decisionNotes.trim(),
      });
      if (res.success) {
        alert('Logistics status updated to: ' + logisticsMilestone);
        openClaimModal(selectedClaim.id);
        fetchClaims();
      }
    } catch (err) {
      alert('Failed to update logistics milestone: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Wrench className="w-6 h-6 text-purple-600" /> Warranty Claims Adjudication & Fulfillment
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Review customer defect evidence, authorize factory repair resolutions, and manage logistics milestones.
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
            {['ALL', 'submitted', 'under_review', 'more_info_required', 'approved', 'in_repair', 'resolved', 'rejected'].map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  statusFilter === tab
                    ? 'bg-purple-600 text-white shadow-xs'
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
              placeholder="Search claim ID, serial, customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 transition-all"
            />
          </form>
        </div>

        {/* Claims Table */}
        {loading ? (
          <div className="p-16 text-center text-xs text-slate-500">Loading claims adjudication queue...</div>
        ) : claims.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white border border-dashed border-slate-300 text-center text-xs text-slate-500 shadow-xs">
            No claims match the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Claim ID</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Product / Brand</th>
                  <th className="py-3 px-4">Defect Category</th>
                  <th className="py-3 px-4">Evidence</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {claims.map((claim) => (
                  <tr key={claim.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-purple-600">{claim.claim_number}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 block">{claim.customer_name}</span>
                      <span className="text-[10px] text-slate-500 block">{claim.customer_email}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-medium text-slate-800 block">{claim.model_name}</span>
                      <span className="text-[10px] text-slate-500 font-mono block">SN: {claim.serial_number}</span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">{claim.defect_category}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-slate-600 text-[11px]">
                        <FileText className="w-3.5 h-3.5 text-purple-600" />
                        {claim.evidence_count} Assets
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{new Date(claim.submitted_at).toLocaleDateString()}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-slate-100 text-purple-700 border border-slate-200">
                        {claim.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => openClaimModal(claim.id)}
                        className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs transition-colors shadow-xs"
                      >
                        Review Claim
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Adjudication Modal */}
        {selectedClaim && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl relative max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono font-bold text-purple-600 uppercase">
                    {selectedClaim.claim_number}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5">{selectedClaim.defect_title}</h2>
                  <p className="text-xs text-slate-500">
                    Customer: {selectedClaim.customer_name} ({selectedClaim.customer_email}) • Serial: {selectedClaim.serial_number}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedClaim(null)}
                  className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Defect Description */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <span className="font-semibold text-slate-700 block">Reported Defect Symptoms:</span>
                <p className="text-slate-800 leading-relaxed">{selectedClaim.defect_description}</p>
                {selectedClaim.troubleshooting_attempted && (
                  <p className="text-slate-600 text-[11px] mt-1 pt-1 border-t border-slate-200">
                    <strong>Troubleshooting attempted:</strong> {selectedClaim.troubleshooting_attempted}
                  </p>
                )}
              </div>

              {/* Uploaded Evidence Gallery */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-600 block">
                  Customer Multimedia Proof ({selectedClaim.evidences?.length || 0})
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
                        <div className="h-24 w-full bg-slate-100 rounded-lg flex items-center justify-center text-purple-600 mb-1">
                          <FileText className="w-6 h-6" />
                        </div>
                      )}
                      <span className="text-[11px] text-purple-600 group-hover:underline flex items-center justify-center gap-1">
                        Inspect Asset <ExternalLink className="w-3 h-3" />
                      </span>
                    </a>
                  ))}
                </div>
              </div>

              {/* Decision Notes Input */}
              <div className="space-y-1.5 text-xs">
                <label className="block text-slate-700 font-semibold">
                  Engineering Decision Notes (Mandatory for Approval / Rejection / Info Request)
                </label>
                <textarea
                  value={decisionNotes}
                  onChange={(e) => setDecisionNotes(e.target.value)}
                  placeholder="Record formal justification or specific questions required from the customer..."
                  rows={3}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                />
              </div>

              {/* Resolution Type (if approving) */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4 text-xs">
                <div>
                  <span className="font-semibold text-slate-900 block">Authorized Resolution Pathway:</span>
                  <span className="text-slate-500 text-[11px]">Choose resolution action if approving</span>
                </div>
                <select
                  value={resolutionType}
                  onChange={(e) => setResolutionType(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
                >
                  <option value="repair">Factory Repair & Calibration</option>
                  <option value="replacement">New Replacement Unit</option>
                  <option value="refund_store_credit">Store Credit / Refund</option>
                </select>
              </div>

              {/* Actions Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleStatusUpdate('under_review')}
                  disabled={actionLoading}
                  className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 border border-slate-200 transition-colors"
                >
                  Mark Under Review
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate('more_info_required')}
                  disabled={actionLoading}
                  className="py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-xs font-semibold text-white shadow-xs transition-colors"
                >
                  Request Info
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate('approved')}
                  disabled={actionLoading}
                  className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white shadow-xs transition-colors"
                >
                  Approve Claim
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate('rejected')}
                  disabled={actionLoading}
                  className="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white shadow-xs transition-colors"
                >
                  Reject Claim
                </button>
              </div>

              {/* Logistics Milestone Update (if approved or in fulfillment) */}
              {['approved', 'in_repair', 'replacement_dispatched'].includes(selectedClaim.status) && (
                <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 space-y-2 text-xs">
                  <span className="font-semibold text-purple-900 block">Update Fulfillment Milestone:</span>
                  <div className="flex gap-2">
                    <select
                      value={logisticsMilestone}
                      onChange={(e) => setLogisticsMilestone(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
                    >
                      <option value="WAITING_FOR_SHIPMENT">Waiting for Customer Shipment</option>
                      <option value="ITEM_SHIPPED_TO_CENTER">Item Shipped to Repair Center</option>
                      <option value="RECEIVED_AT_LAB">Received at Engineering Lab</option>
                      <option value="DIAGNOSTICS_COMPLETED">Diagnostics Completed</option>
                      <option value="REPAIR_IN_PROGRESS">Repair in Progress</option>
                      <option value="REPLACEMENT_DISPATCHED">Replacement Dispatched</option>
                      <option value="RETURN_SHIPPED">Return Shipped to Customer</option>
                      <option value="DELIVERED">Delivered to Customer</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleLogisticsUpdate}
                      disabled={actionLoading}
                      className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs shadow-xs"
                    >
                      Update Milestone
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
