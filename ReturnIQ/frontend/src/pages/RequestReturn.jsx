import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { returnAPI } from '../services/api';
import {
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  Upload,
  ArrowRight,
  Package,
  FileText,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';

export const RequestReturn = () => {
  const [searchParams] = useSearchParams();
  const preselectedRegId = searchParams.get('registration_id');
  const navigate = useNavigate();

  const [registrations, setRegistrations] = useState([]);
  const [selectedReg, setSelectedReg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form states
  const [returnReason, setReturnReason] = useState('Defective upon arrival');
  const [detailedExplanation, setDetailedExplanation] = useState('');
  const [itemCondition, setItemCondition] = useState('opened_defective');
  const [photoFile, setPhotoFile] = useState(null);

  useEffect(() => {
    fetchEligibleProducts();
  }, []);

  const fetchEligibleProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await returnAPI.getEligibleRegistrations();
      const list = res.data || [];
      setRegistrations(list);

      if (preselectedRegId) {
        const found = list.find((r) => r.id === Number(preselectedRegId));
        if (found) setSelectedReg(found);
      } else if (list.length > 0) {
        const firstEligible = list.find((r) => r.is_eligible_for_return) || list[0];
        setSelectedReg(firstEligible);
      }
    } catch (err) {
      console.error('Failed to load return registrations:', err);
      setError(err.message || 'Failed to load eligible products.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectProduct = (reg) => {
    setSelectedReg(reg);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedReg) {
      setError('Please select a registered product to return.');
      return;
    }

    if (!selectedReg.is_eligible_for_return) {
      setError(selectedReg.ineligibility_reason || 'This product is not eligible for a return request.');
      return;
    }

    if (!returnReason) {
      setError('Please choose a return reason.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');

      const formData = new FormData();
      formData.append('registration_id', selectedReg.id);
      formData.append('return_reason', returnReason);
      formData.append('detailed_explanation', detailedExplanation);
      formData.append('item_condition', itemCondition);

      if (photoFile) {
        formData.append('photo', photoFile);
      }

      const res = await returnAPI.requestReturn(formData);
      setSuccess(`Return request created successfully! Reference: ${res.data.return_number}`);

      setTimeout(() => {
        navigate('/returns');
      }, 1500);
    } catch (err) {
      console.error('Failed to submit return request:', err);
      setError(err.message || 'Failed to submit return request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Request a Product Return</h1>
              <p className="text-slate-500 text-sm">
                Return eligible purchases within the configured brand policy window. For older products with hardware defects, please file a warranty claim.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-700 text-xs">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Unable to process return request</p>
              <p className="text-rose-600">{error}</p>
            </div>
          </div>
        )}

        {success && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-emerald-700 text-xs">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Return Submitted</p>
              <p className="text-emerald-600">{success}</p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs">
            <div className="w-8 h-8 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-500 text-xs">Checking product return window eligibility...</p>
          </div>
        ) : registrations.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs">
            <Package className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">No Registered Products Found</h3>
            <p className="text-slate-500 text-xs max-w-md mx-auto mb-6">
              You have not registered any products yet. Register your purchase receipt first to check return and warranty eligibility.
            </p>
            <Link
              to="/register-product"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs transition-colors shadow-xs"
            >
              Register a Product <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Select Product */}
            <div className="lg:col-span-1 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                1. Select Purchased Product
              </h2>
              <div className="space-y-3">
                {registrations.map((reg) => {
                  const isSelected = selectedReg?.id === reg.id;
                  const isEligible = reg.is_eligible_for_return;

                  return (
                    <div
                      key={reg.id}
                      onClick={() => handleSelectProduct(reg)}
                      className={`cursor-pointer rounded-xl border p-4 transition-all shadow-xs ${
                        isSelected
                          ? 'bg-indigo-50/60 border-indigo-500 ring-2 ring-indigo-500/20'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {reg.product_image ? (
                            <img src={reg.product_image} alt={reg.model_name} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-6 h-6 text-slate-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-xs font-semibold text-indigo-600 truncate">{reg.company_name}</span>
                            {isEligible ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                <Clock className="w-3 h-3" /> {reg.days_remaining_in_window}d left
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                                <AlertTriangle className="w-3 h-3" /> Ineligible
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm font-semibold text-slate-900 truncate">{reg.model_name}</h4>
                          <p className="text-xs text-slate-500 truncate">Serial: {reg.serial_number}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Return Details & Form */}
            <div className="lg:col-span-2">
              {selectedReg ? (
                <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs">
                  {/* Product Summary & Eligibility Header */}
                  <div className="border-b border-slate-100 pb-6 mb-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
                          {selectedReg.company_name} • {selectedReg.category}
                        </span>
                        <h3 className="text-xl font-bold text-slate-900 mt-1">{selectedReg.model_name}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Model: {selectedReg.model_number || 'N/A'} • Serial: <span className="font-mono text-slate-800">{selectedReg.serial_number}</span>
                        </p>
                      </div>

                      <div className="text-left sm:text-right bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <div className="text-xs text-slate-500">Return Policy Window</div>
                        <div className="text-sm font-bold text-slate-900">
                          {selectedReg.return_window_days} Days Policy
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Elapsed: <span className="text-indigo-600 font-semibold">{selectedReg.days_elapsed} days</span>
                        </div>
                      </div>
                    </div>

                    {!selectedReg.is_eligible_for_return && (
                      <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm flex items-start gap-3">
                        <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold">Product Ineligible for Return</p>
                          <p className="text-xs text-amber-700 mt-0.5">
                            {selectedReg.ineligibility_reason}
                          </p>
                          <div className="mt-2.5">
                            <Link
                              to={`/submit-claim?regId=${selectedReg.id}`}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 underline"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" /> File a Warranty Claim instead &rarr;
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Return Form */}
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Reason for Return <span className="text-rose-600">*</span>
                      </label>
                      <select
                        value={returnReason}
                        onChange={(e) => setReturnReason(e.target.value)}
                        disabled={!selectedReg.is_eligible_for_return}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 disabled:opacity-50"
                      >
                        <option value="Defective upon arrival">Defective upon arrival / Dead on arrival (DOA)</option>
                        <option value="Wrong item delivered">Wrong item or specification received</option>
                        <option value="Missing parts or accessories">Missing essential accessories or parts</option>
                        <option value="Item not as described">Item does not match website specifications</option>
                        <option value="Changed mind / Unopened">Changed mind (Unopened original packaging)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Item Physical Condition <span className="text-rose-600">*</span>
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[
                          { id: 'unopened', label: 'Unopened', desc: 'Seals intact' },
                          { id: 'like_new', label: 'Like New', desc: 'Opened, unused' },
                          { id: 'opened_defective', label: 'Defective', desc: 'Hardware issue' },
                          { id: 'damaged', label: 'Damaged', desc: 'Transit impact' },
                        ].map((cond) => (
                          <button
                            key={cond.id}
                            type="button"
                            disabled={!selectedReg.is_eligible_for_return}
                            onClick={() => setItemCondition(cond.id)}
                            className={`p-3 rounded-xl border text-left transition-all ${
                              itemCondition === cond.id
                                ? 'bg-indigo-50 border-indigo-500 text-slate-900 ring-2 ring-indigo-500/20'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                            } disabled:opacity-50`}
                          >
                            <div className="text-xs font-semibold">{cond.label}</div>
                            <div className="text-[10px] text-slate-500 mt-0.5">{cond.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Detailed Explanation (Optional)
                      </label>
                      <textarea
                        rows={3}
                        value={detailedExplanation}
                        onChange={(e) => setDetailedExplanation(e.target.value)}
                        disabled={!selectedReg.is_eligible_for_return}
                        placeholder="Please explain the reason for return in detail so the company staff can inspect and verify..."
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Supporting Photograph (Optional)
                      </label>
                      <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center hover:border-indigo-400 transition-colors bg-slate-50">
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          id="returnPhotoInput"
                          className="hidden"
                          onChange={(e) => setPhotoFile(e.target.files[0] || null)}
                          disabled={!selectedReg.is_eligible_for_return}
                        />
                        <label
                          htmlFor="returnPhotoInput"
                          className="cursor-pointer flex flex-col items-center justify-center gap-2"
                        >
                          <Upload className="w-6 h-6 text-indigo-600" />
                          {photoFile ? (
                            <span className="text-xs text-emerald-700 font-medium">
                              Selected: {photoFile.name} ({(photoFile.size / 1024 / 1024).toFixed(2)} MB)
                            </span>
                          ) : (
                            <>
                              <span className="text-xs text-slate-700 font-medium">Upload photo of product condition or defect</span>
                              <span className="text-[10px] text-slate-500">JPEG, PNG, or WEBP up to 15MB</span>
                            </>
                          )}
                        </label>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                      <Link
                        to="/my-products"
                        className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
                      >
                        Cancel & Return
                      </Link>

                      <button
                        type="submit"
                        disabled={submitting || !selectedReg.is_eligible_for_return}
                        className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-all shadow-xs disabled:opacity-50 flex items-center gap-2"
                      >
                        {submitting ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            <span>Submitting...</span>
                          </>
                        ) : (
                          <>
                            <RotateCcw className="w-4 h-4" />
                            <span>Submit Return Request</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
