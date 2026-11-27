import React, { useState, useEffect } from 'react';
import { productAPI, companyAPI, registrationAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Package, 
  Layers, 
  PlusCircle, 
  CheckCircle2, 
  AlertCircle, 
  XCircle, 
  Search, 
  Filter, 
  ExternalLink, 
  Building2, 
  FileText, 
  Calendar, 
  Check, 
  Flag,
  HelpCircle,
  Clock,
  Eye
} from 'lucide-react';

export const CatalogueManagement = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('registrations'); // 'registrations' | 'products'
  
  // Products State
  const [products, setProducts] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  
  // Registrations Queue State
  const [registrations, setRegistrations] = useState([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(true);
  const [verificationFilter, setVerificationFilter] = useState('ALL');
  const [companyFilter, setCompanyFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Add Product Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCompanyId, setNewCompanyId] = useState('');
  const [newModelName, setNewModelName] = useState('');
  const [newModelNumber, setNewModelNumber] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newWarrantyMonths, setNewWarrantyMonths] = useState(12);
  const [newReturnDays, setNewReturnDays] = useState(14);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [modalError, setModalError] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  // Verification Action Modal / State
  const [selectedReg, setSelectedReg] = useState(null);
  const [actionNotes, setActionNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchCatalogueData = async () => {
    try {
      setLoadingProducts(true);
      const [prodRes, compRes] = await Promise.all([
        productAPI.getProducts(),
        companyAPI.getCompanies(),
      ]);
      if (prodRes.success) setProducts(prodRes.data || []);
      if (compRes.success) {
        setCompanies(compRes.data || []);
        if (compRes.data?.length > 0) setNewCompanyId(compRes.data[0].id.toString());
      }
    } catch (err) {
      console.error('Error fetching catalogue:', err);
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchRegistrationsQueue = async () => {
    try {
      setLoadingRegistrations(true);
      const params = {};
      if (verificationFilter !== 'ALL') params.status = verificationFilter;
      if (companyFilter !== 'ALL') params.company_id = companyFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await registrationAPI.getAllRegistrations(params);
      if (res.success) {
        setRegistrations(res.data || []);
      }
    } catch (err) {
      console.error('Error fetching registration queue:', err);
    } finally {
      setLoadingRegistrations(false);
    }
  };

  useEffect(() => {
    fetchCatalogueData();
  }, []);

  useEffect(() => {
    fetchRegistrationsQueue();
  }, [verificationFilter, companyFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchRegistrationsQueue();
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setModalError('');

    try {
      setModalLoading(true);
      const res = await productAPI.createProduct({
        company_id: newCompanyId,
        model_name: newModelName,
        model_number: newModelNumber,
        category: newCategory,
        description: newDescription,
        default_warranty_months: newWarrantyMonths,
        return_window_days: newReturnDays,
        image_url: newImageUrl,
      });

      if (res.success) {
        setShowAddModal(false);
        setNewModelName('');
        setNewModelNumber('');
        setNewCategory('');
        setNewDescription('');
        setNewImageUrl('');
        fetchCatalogueData();
      }
    } catch (err) {
      setModalError(err.message || 'Failed to create product');
    } finally {
      setModalLoading(false);
    }
  };

  const handleStatusUpdate = async (status) => {
    if (!selectedReg) return;
    try {
      setActionLoading(true);
      const res = await registrationAPI.verifyRegistration(selectedReg.id, {
        status,
        notes: actionNotes,
      });
      if (res.success) {
        setSelectedReg(null);
        setActionNotes('');
        fetchRegistrationsQueue();
      }
    } catch (err) {
      alert(err.message || 'Verification update failed');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 flex items-center gap-2.5">
              <Layers className="w-6 h-6 text-indigo-600" /> Registrations & Catalogue Auditing
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Verify customer purchase proofs, audit warranty ledgers, and manage official brand model definitions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm shadow-indigo-600/20 transition-all"
            >
              <PlusCircle className="w-4 h-4" /> Add Catalogue Product
            </button>
          </div>
        </div>

        {/* Tab Toggle */}
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveTab('registrations')}
            className={`pb-3 px-5 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-2.5 ${
              activeTab === 'registrations'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <span>Warranty Registrations Queue</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              activeTab === 'registrations' ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-slate-100 text-slate-600'
            }`}>
              {registrations.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`pb-3 px-5 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-2.5 ${
              activeTab === 'products'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <span>Product Master Catalogue</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              activeTab === 'products' ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-slate-100 text-slate-600'
            }`}>
              {products.length}
            </span>
          </button>
        </div>

        {/* TAB 1: REGISTRATIONS VERIFICATION QUEUE */}
        {activeTab === 'registrations' && (
          <div className="space-y-4">
            {/* Filter and Search Bar */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                <span className="text-xs text-slate-500 font-semibold px-1">Audit Status:</span>
                {['ALL', 'pending_verification', 'verified', 'flagged'].map((state) => (
                  <button
                    key={state}
                    onClick={() => setVerificationFilter(state)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      verificationFilter === state
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 border border-slate-200'
                    }`}
                  >
                    {state.replace('_', ' ').toUpperCase()}
                  </button>
                ))}

                {user?.role === 'admin' && companies.length > 0 && (
                  <select
                    value={companyFilter}
                    onChange={(e) => setCompanyFilter(e.target.value)}
                    className="ml-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="ALL">All Companies</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>{c.company_name}</option>
                    ))}
                  </select>
                )}
              </div>

              <form onSubmit={handleSearchSubmit} className="relative w-full md:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search serial, model, user..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
              </form>
            </div>

            {loadingRegistrations ? (
              <div className="p-16 text-center text-xs text-slate-500">Loading registrations queue...</div>
            ) : registrations.length === 0 ? (
              <div className="p-12 rounded-2xl bg-white border border-dashed border-slate-300 text-center text-slate-500 text-xs">
                No customer registrations match the selected filter.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Product Details</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Serial Number</th>
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Warranty Expiry</th>
                      <th className="py-3 px-4">Invoice Proof</th>
                      <th className="py-3 px-4">Audit Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {registrations.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                              {r.product_image ? (
                                <img src={r.product_image} alt={r.model_name} className="w-full h-full object-cover" />
                              ) : (
                                <Package className="w-5 h-5 text-slate-400" />
                              )}
                            </div>
                            <div>
                              <span className="font-semibold text-slate-900 block">{r.model_name}</span>
                              <span className="text-[10px] text-indigo-600 uppercase font-bold tracking-wider">{r.company_name}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-800 block">{r.customer_name}</span>
                          <span className="text-[11px] text-slate-500 block">{r.customer_email}</span>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-800">{r.serial_number}</td>
                        <td className="py-3 px-4 font-mono text-slate-500">{r.order_id}</td>
                        <td className="py-3 px-4">
                          <span className="text-slate-800 block font-medium">{new Date(r.warranty_end_date).toLocaleDateString()}</span>
                          <span className={`text-[10px] font-bold ${r.days_remaining >= 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                            {r.days_remaining >= 0 ? `${r.days_remaining}d remaining` : 'Expired'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <a
                            href={r.invoice_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-indigo-700 border border-slate-200 text-[11px] font-semibold transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5" /> View Proof
                          </a>
                        </td>
                        <td className="py-3 px-4">
                          {r.verification_status === 'verified' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" /> Verified
                            </span>
                          )}
                          {r.verification_status === 'pending_verification' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              <HelpCircle className="w-3 h-3" /> Pending Audit
                            </span>
                          )}
                          {r.verification_status === 'flagged' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              <AlertCircle className="w-3 h-3" /> Flagged
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => setSelectedReg(r)}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-700 font-semibold text-xs border border-slate-200 transition-colors"
                          >
                            Activity History
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PRODUCT CATALOGUE */}
        {activeTab === 'products' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="h-48 bg-slate-100 overflow-hidden relative border-b border-slate-100 flex items-center justify-center">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.model_name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Package className="w-12 h-12" />
                      </div>
                    )}
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white/90 backdrop-blur-md text-slate-800 border border-slate-200 shadow-xs">
                      {p.company_name}
                    </span>
                  </div>

                  <div className="p-5 space-y-2">
                    <span className="text-[10px] font-mono text-indigo-600 uppercase font-bold">{p.model_number}</span>
                    <h3 className="text-base font-bold text-slate-900 line-clamp-1">{p.model_name}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2">{p.description || 'No description provided.'}</p>
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs">
                  <span className="text-emerald-700 font-bold">{p.default_warranty_months} Mos Factory Warranty</span>
                  <span className="text-slate-600 font-semibold">{p.return_window_days} Days Policy</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Audit / Verify Modal */}
        {selectedReg && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl relative">
              <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                    {selectedReg.product_image ? (
                      <img src={selectedReg.product_image} alt={selectedReg.model_name} className="w-full h-full object-cover" />
                    ) : (
                      <Package className="w-6 h-6 text-slate-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900">{selectedReg.model_name}</h3>
                    <p className="text-xs text-slate-500">Registration #{selectedReg.id} • {selectedReg.company_name}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedReg(null)}
                  className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors"
                >
                  ✕
                </button>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer:</span>
                  <span className="font-semibold text-slate-900">{selectedReg.customer_name} ({selectedReg.customer_email})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Serial Number:</span>
                  <span className="font-mono text-indigo-700 font-bold">{selectedReg.serial_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Order ID:</span>
                  <span className="font-mono text-slate-800">{selectedReg.order_id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Purchase Date:</span>
                  <span className="text-slate-800 font-medium">{new Date(selectedReg.purchase_date).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-slate-200">
                  <span className="text-slate-500">Invoice Proof:</span>
                  <a
                    href={selectedReg.invoice_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-600 text-white font-semibold text-xs hover:bg-indigo-700 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> View Cloudinary Document
                  </a>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Auditor Evaluation Notes</label>
                <textarea
                  value={actionNotes}
                  onChange={(e) => setActionNotes(e.target.value)}
                  placeholder="Record verification findings or specific reasons for flagging this serial..."
                  rows={3}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => handleStatusUpdate('verified')}
                  disabled={actionLoading}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                >
                  <Check className="w-4 h-4" /> Verify Warranty Ledger
                </button>
                <button
                  onClick={() => handleStatusUpdate('flagged')}
                  disabled={actionLoading}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                >
                  <Flag className="w-4 h-4" /> Flag Serial
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Product Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl relative max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-lg font-black text-slate-900">Add Catalogue Product</h3>
                  <p className="text-xs text-slate-500">Define a new brand product and its baseline warranty rules.</p>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              {modalError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {modalError}
                </div>
              )}

              <form onSubmit={handleCreateProduct} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Company / Manufacturer</label>
                  <select
                    value={newCompanyId}
                    onChange={(e) => setNewCompanyId(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.company_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Model Name</label>
                    <input
                      type="text"
                      value={newModelName}
                      onChange={(e) => setNewModelName(e.target.value)}
                      placeholder="e.g. Sony Bravia 65 OLED"
                      required
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Model Number</label>
                    <input
                      type="text"
                      value={newModelNumber}
                      onChange={(e) => setNewModelNumber(e.target.value)}
                      placeholder="e.g. XR-65A80L"
                      required
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Category</label>
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="e.g. Televisions, Audio, Computing"
                    required
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Warranty Duration (Months)</label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      value={newWarrantyMonths}
                      onChange={(e) => setNewWarrantyMonths(Number(e.target.value))}
                      required
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Return Window (Days)</label>
                    <input
                      type="number"
                      min="0"
                      max="90"
                      value={newReturnDays}
                      onChange={(e) => setNewReturnDays(Number(e.target.value))}
                      required
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Image URL (Optional)</label>
                  <input
                    type="url"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Description</label>
                  <textarea
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Product specifications and warranty terms..."
                    rows={2}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm transition-colors"
                  >
                    {modalLoading ? 'Creating Product...' : 'Add to Catalogue'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="py-2.5 px-4 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
