import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { registrationAPI } from '../services/api';
import { 
  Package, 
  ShieldCheck, 
  ShieldAlert, 
  Clock, 
  Search, 
  ExternalLink, 
  PlusCircle, 
  AlertCircle, 
  Calendar,
  FileText,
  Building2,
  CheckCircle2,
  XCircle,
  HelpCircle,
  X
} from 'lucide-react';

export const MyProducts = () => {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedReg, setSelectedReg] = useState(null);

  const fetchRegistrations = async () => {
    try {
      setLoading(true);
      const params = {};
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (statusFilter !== 'ALL') params.status = statusFilter;

      const res = await registrationAPI.getMyRegistrations(params);
      if (res.success) {
        setRegistrations(res.data || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load your registered products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchRegistrations();
  };

  const getWarrantyBadge = (item) => {
    const status = item.warranty_status;
    const days = item.days_remaining;

    if (item.verification_status === 'flagged') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          <XCircle className="w-3 h-3" /> Flagged Registration
        </span>
      );
    }

    if (status === 'EXPIRED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
          <Clock className="w-3 h-3" /> Warranty Expired
        </span>
      );
    }

    if (status === 'EXPIRING_SOON') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
          <ShieldAlert className="w-3 h-3" /> Expiring Soon ({days}d left)
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <ShieldCheck className="w-3 h-3" /> Active Warranty ({days}d left)
      </span>
    );
  };

  const getVerificationBadge = (verificationStatus) => {
    switch (verificationStatus) {
      case 'verified':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
            <CheckCircle2 className="w-3.5 h-3.5" /> Verified Ledger
          </span>
        );
      case 'flagged':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600">
            <AlertCircle className="w-3.5 h-3.5" /> Under Audit
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600">
            <HelpCircle className="w-3.5 h-3.5" /> Pending Verification
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Package className="w-6 h-6 text-indigo-600" /> My Registered Products
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Your centralized digital warranty vault with real-time expiration monitoring and invoice proofs.
            </p>
          </div>
          <Link
            to="/register-product"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-all"
          >
            <PlusCircle className="w-4 h-4" /> Register New Product
          </Link>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
            {['ALL', 'ACTIVE', 'EXPIRING_SOON', 'EXPIRED', 'PENDING', 'FLAGGED'].map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  statusFilter === tab
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tab.replace('_', ' ')}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search serial, model, company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
            />
          </form>
        </div>

        {/* Content State */}
        {loading ? (
          <div className="p-16 text-center space-y-3">
            <div className="w-8 h-8 border-3 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-500">Loading warranty registrations...</p>
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs text-center font-medium">
            {error}
          </div>
        ) : registrations.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white border border-dashed border-slate-300 text-center space-y-4 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto border border-indigo-100">
              <Package className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h3 className="text-base font-semibold text-slate-900">No Registered Products Found</h3>
              <p className="text-xs text-slate-500">
                {statusFilter !== 'ALL' || searchQuery
                  ? 'No registrations match your active search and filter criteria.'
                  : "You haven't registered any purchases yet. Register a product to unlock warranty tracking and claim support."}
              </p>
            </div>
            <Link
              to="/register-product"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors shadow-xs"
            >
              <PlusCircle className="w-4 h-4" /> Register First Product
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {registrations.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden hover:border-slate-300 transition-all flex flex-col justify-between group shadow-xs hover:shadow-md"
              >
                {/* Card Top Banner */}
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {item.product_image ? (
                          <img src={item.product_image} alt={item.model_name} className="w-full h-full object-cover" />
                        ) : item.company_logo ? (
                          <img src={item.company_logo} alt={item.company_name} className="w-full h-full object-cover" />
                        ) : (
                          <Building2 className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-indigo-600 tracking-wide uppercase">
                          {item.company_name}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-indigo-600 transition-colors">
                          {item.model_name}
                        </h3>
                      </div>
                    </div>
                    <div>{getWarrantyBadge(item)}</div>
                  </div>

                  {/* Serial & Order Specs */}
                  <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase font-medium">Serial Number</span>
                      <span className="font-mono text-slate-800 font-semibold">{item.serial_number}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase font-medium">Order ID</span>
                      <span className="font-mono text-slate-700">{item.order_id}</span>
                    </div>
                  </div>

                  {/* Warranty Expiry Timeline */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" /> Purchased:
                      </span>
                      <span className="text-slate-700 font-medium">
                        {new Date(item.purchase_date).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" /> Warranty Expiry:
                      </span>
                      <span className="text-slate-900 font-semibold">
                        {new Date(item.warranty_end_date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-200/80 flex items-center justify-between">
                  <div>{getVerificationBadge(item.verification_status)}</div>
                  <div className="flex items-center gap-2">
                    <a
                      href={item.invoice_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-200 transition-colors"
                      title="View Cloudinary Invoice Proof"
                    >
                      <FileText className="w-4 h-4" />
                    </a>
                    <button
                      onClick={() => setSelectedReg(item)}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                    >
                      View Details →
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal: Product Registration Details */}
        {selectedReg && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-2xl relative">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
                    {selectedReg.company_name}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5">{selectedReg.model_name}</h2>
                  <p className="text-xs text-slate-500">Model: {selectedReg.model_number}</p>
                </div>
                <button
                  onClick={() => setSelectedReg(null)}
                  className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Status Banner */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase font-medium">Warranty Status</span>
                  <div className="mt-1">{getWarrantyBadge(selectedReg)}</div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 block uppercase font-medium">Ledger State</span>
                  <div className="mt-1">{getVerificationBadge(selectedReg.verification_status)}</div>
                </div>
              </div>

              {/* Ledger Details */}
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Serial Number:</span>
                  <span className="font-mono font-semibold text-slate-900">{selectedReg.serial_number}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Order ID:</span>
                  <span className="font-mono text-slate-800">{selectedReg.order_id}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Purchase Date:</span>
                  <span className="text-slate-800">{new Date(selectedReg.purchase_date).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Warranty Term:</span>
                  <span className="text-slate-800">{selectedReg.default_warranty_months} Months</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Warranty Expiration:</span>
                  <span className="font-semibold text-indigo-600">
                    {new Date(selectedReg.warranty_end_date).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Days Remaining:</span>
                  <span className={`font-semibold ${selectedReg.days_remaining >= 0 ? 'text-emerald-600' : 'text-slate-500'}`}>
                    {selectedReg.days_remaining >= 0 ? `${selectedReg.days_remaining} Days Active` : 'Expired'}
                  </span>
                </div>
              </div>

              {/* Cloudinary Invoice Proof */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-xs text-slate-700">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <span>Verified Purchase Invoice</span>
                </div>
                <a
                  href={selectedReg.invoice_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  View Cloudinary Asset <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Footer */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedReg(null)}
                  className="flex-1 py-2 px-4 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
                >
                  Close
                </button>
                <Link
                  to={`/submit-claim?regId=${selectedReg.id}`}
                  className="flex-1 py-2 px-4 rounded-xl bg-indigo-600 text-white text-xs font-semibold text-center hover:bg-indigo-700 transition-colors shadow-xs"
                >
                  Claim Warranty
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
