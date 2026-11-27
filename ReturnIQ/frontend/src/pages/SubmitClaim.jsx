import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { claimAPI } from '../services/api';
import { 
  ShieldAlert, 
  Package, 
  Upload, 
  Calendar, 
  FileText, 
  AlertCircle, 
  CheckCircle2, 
  Building2, 
  Sparkles,
  ArrowRight,
  Info,
  Clock,
  Video,
  Image as ImageIcon,
  X
} from 'lucide-react';

const DEFECT_CATEGORIES = [
  'Display / Screen Malfunction',
  'Battery / Power Failure',
  'Motherboard / Circuitry Defect',
  'Audio / Speaker Malfunction',
  'Keyboard / Trackpad Failure',
  'Connectivity & Wireless Issue',
  'Physical / Structural Component Failure',
  'Overheating / Thermal Shutdown',
  'Firmware / System Boot Defect',
  'Other Hardware Failure',
];

export const SubmitClaim = () => {
  const [eligibleList, setEligibleList] = useState([]);
  const [loadingEligible, setLoadingEligible] = useState(true);

  const [searchParams] = useSearchParams();
  const preselectedRegId = searchParams.get('regId');

  // Form State
  const [selectedRegId, setSelectedRegId] = useState('');
  const [defectCategory, setDefectCategory] = useState(DEFECT_CATEGORIES[0]);
  const [defectTitle, setDefectTitle] = useState('');
  const [defectDescription, setDefectDescription] = useState('');
  const [issueStartedDate, setIssueStartedDate] = useState('');
  const [troubleshooting, setTroubleshooting] = useState('');
  const [evidenceFiles, setEvidenceFiles] = useState([]);
  const [evidencePreviews, setEvidencePreviews] = useState([]);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    claimAPI.getEligibleRegistrations()
      .then((res) => {
        if (res.success) {
          const list = res.data || [];
          setEligibleList(list);

          if (preselectedRegId && list.some((r) => r.id.toString() === preselectedRegId)) {
            setSelectedRegId(preselectedRegId);
          } else if (list.length > 0) {
            const firstEligible = list.find((r) => r.is_eligible_for_claim);
            setSelectedRegId(firstEligible ? firstEligible.id.toString() : list[0].id.toString());
          }
        }
      })
      .catch((err) => setError('Failed to retrieve registered products: ' + err.message))
      .finally(() => setLoadingEligible(false));
  }, [preselectedRegId]);

  const selectedRegistration = eligibleList.find((r) => r.id.toString() === selectedRegId);

  const handleFilesAdded = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    if (evidenceFiles.length + files.length > 5) {
      setError('You can upload a maximum of 5 evidence files per warranty claim.');
      return;
    }

    const validFiles = [];
    const newPreviews = [];

    for (const f of files) {
      if (f.size > 25 * 1024 * 1024) {
        setError(`File ${f.name} exceeds the 25MB maximum limit.`);
        return;
      }
      validFiles.push(f);
      if (f.type.startsWith('image/')) {
        newPreviews.push({ url: URL.createObjectURL(f), type: 'image', name: f.name });
      } else if (f.type.startsWith('video/')) {
        newPreviews.push({ url: URL.createObjectURL(f), type: 'video', name: f.name });
      } else {
        newPreviews.push({ url: null, type: 'document', name: f.name });
      }
    }

    setEvidenceFiles((prev) => [...prev, ...validFiles]);
    setEvidencePreviews((prev) => [...prev, ...newPreviews]);
    setError('');
  };

  const removeFile = (index) => {
    setEvidenceFiles((prev) => prev.filter((_, i) => i !== index));
    setEvidencePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedRegistration) {
      setError('Please select a registered product.');
      return;
    }

    if (!selectedRegistration.is_eligible_for_claim) {
      setError(selectedRegistration.ineligibility_reason || 'This product is not eligible for warranty claims.');
      return;
    }

    if (!defectTitle.trim()) {
      setError('Please provide a concise defect title.');
      return;
    }

    if (!defectDescription.trim() || defectDescription.trim().length < 15) {
      setError('Please provide a detailed defect description (minimum 15 characters).');
      return;
    }

    if (!issueStartedDate) {
      setError('Please specify the date when the issue started.');
      return;
    }

    if (evidenceFiles.length === 0) {
      setError('At least one photo, video, or diagnostic proof is required to submit a warranty claim.');
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();
      formData.append('registration_id', selectedRegId);
      formData.append('defect_category', defectCategory);
      formData.append('defect_title', defectTitle.trim());
      formData.append('defect_description', defectDescription.trim());
      formData.append('issue_started_date', issueStartedDate);
      if (troubleshooting.trim()) {
        formData.append('troubleshooting_attempted', troubleshooting.trim());
      }

      evidenceFiles.forEach((file) => {
        formData.append('evidence', file);
      });

      const res = await claimAPI.submitClaim(formData);
      if (res.success) {
        setSuccessData(res.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to submit warranty claim.');
    } finally {
      setSubmitting(false);
    }
  };

  if (successData) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-6 shadow-xl">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-900">Warranty Claim Submitted!</h2>
            <p className="text-xs text-slate-500">
              Your defect report and evidence files have been routed to the manufacturer warranty department.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Claim Tracking ID:</span>
              <span className="font-mono text-indigo-600 font-bold">{successData.claim_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Defect Title:</span>
              <span className="font-semibold text-slate-900">{successData.defect_title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Evidence Uploads:</span>
              <span className="text-emerald-600 font-semibold">{successData.evidence_count} Assets Saved</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Initial Pipeline State:</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase">
                Submitted
              </span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => navigate('/claims')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-all"
            >
              Track in Claim History
            </button>
            <button
              onClick={() => navigate('/my-products')}
              className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all border border-slate-200"
            >
              My Products
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-indigo-600" /> Report Product Defect & Claim Warranty
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            File a manufacturer warranty claim with diagnostic descriptions and Cloudinary multimedia proof.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-700 text-xs leading-relaxed">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {loadingEligible ? (
          <div className="p-16 text-center text-xs text-slate-500">Loading your eligible products...</div>
        ) : eligibleList.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white border border-dashed border-slate-300 text-center space-y-4 shadow-xs">
            <Package className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-base font-semibold text-slate-900">No Registered Products Available</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              You must have at least one registered product with an active warranty to submit a claim.
            </p>
            <Link
              to="/register-product"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs"
            >
              Register Product First
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Form Fields */}
            <div className="lg:col-span-2 space-y-6">
              {/* Product Selector */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
                <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider block">
                  Select Registered Device
                </span>

                <select
                  value={selectedRegId}
                  onChange={(e) => setSelectedRegId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                >
                  {eligibleList.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.company_name} — {item.model_name} (SN: {item.serial_number}){' '}
                      {!item.is_eligible_for_claim ? '— [NOT ELIGIBLE]' : ''}
                    </option>
                  ))}
                </select>

                {selectedRegistration && (
                  <div
                    className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                      selectedRegistration.is_eligible_for_claim
                        ? 'bg-slate-50 border-slate-200 text-slate-800'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    <div>
                      <span className="font-semibold block">{selectedRegistration.model_name}</span>
                      <span className="font-mono text-slate-500 text-[11px] block">
                        Serial: {selectedRegistration.serial_number} • Order: {selectedRegistration.order_id}
                      </span>
                    </div>
                    <div className="text-right">
                      {selectedRegistration.is_eligible_for_claim ? (
                        <span className="text-emerald-600 font-semibold flex items-center gap-1 justify-end">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Active ({selectedRegistration.days_remaining}d left)
                        </span>
                      ) : (
                        <span className="text-rose-600 font-medium block">
                          {selectedRegistration.ineligibility_reason}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Defect Diagnostics Form */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
                <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider block">
                  Defect Description & Diagnostics
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Category */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">
                      Defect Category <span className="text-indigo-600">*</span>
                    </label>
                    <select
                      value={defectCategory}
                      onChange={(e) => setDefectCategory(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    >
                      {DEFECT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Date issue started */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">
                      Date Issue Started <span className="text-indigo-600">*</span>
                    </label>
                    <input
                      type="date"
                      value={issueStartedDate}
                      onChange={(e) => setIssueStartedDate(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    />
                  </div>
                </div>

                {/* Defect Title */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Defect Summary Title <span className="text-indigo-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={defectTitle}
                    onChange={(e) => setDefectTitle(e.target.value)}
                    placeholder="e.g. Screen flickering and permanent vertical pink line"
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Detailed Defect Description <span className="text-indigo-600">*</span>
                  </label>
                  <textarea
                    value={defectDescription}
                    onChange={(e) => setDefectDescription(e.target.value)}
                    rows={4}
                    placeholder="Describe how and when the malfunction occurs, environmental conditions, and error messages..."
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>

                {/* Troubleshooting */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Troubleshooting Steps Already Attempted (Optional)
                  </label>
                  <textarea
                    value={troubleshooting}
                    onChange={(e) => setTroubleshooting(e.target.value)}
                    rows={2}
                    placeholder="e.g. Performed official factory reset, updated firmware to v15.2, tested on different outlets..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>
              </div>

              {/* Cloudinary Evidence Multi-Upload */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider block">
                    Upload Defect Evidence Proof (Cloudinary)
                  </span>
                  <span className="text-[11px] text-slate-500">{evidenceFiles.length} / 5 files selected</span>
                </div>

                <div className="border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl p-6 text-center space-y-3 bg-slate-50 transition-colors">
                  <Upload className="w-8 h-8 text-indigo-600 mx-auto" />
                  <div className="text-xs text-slate-500">
                    <label className="text-indigo-600 font-semibold cursor-pointer hover:text-indigo-700">
                      Select Photos or Videos
                      <input
                        type="file"
                        multiple
                        accept="image/*,video/*,.pdf"
                        onChange={handleFilesAdded}
                        className="hidden"
                      />
                    </label>{' '}
                    or drag & drop assets here
                  </div>
                  <p className="text-[10px] text-slate-500">
                    Supports Photos (JPEG, PNG, WEBP), Videos (MP4, MOV, WebM), and PDF logs (Max 25MB each).
                  </p>
                </div>

                {/* Evidence Previews List */}
                {evidencePreviews.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                    {evidencePreviews.map((preview, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded-xl bg-slate-50 border border-slate-200 relative group overflow-hidden"
                      >
                        {preview.type === 'image' ? (
                          <img src={preview.url} alt={preview.name} className="h-20 w-full object-cover rounded-lg" />
                        ) : preview.type === 'video' ? (
                          <div className="h-20 w-full bg-slate-100 rounded-lg flex flex-col items-center justify-center text-indigo-600 text-xs">
                            <Video className="w-6 h-6 mb-1" /> Video Proof
                          </div>
                        ) : (
                          <div className="h-20 w-full bg-slate-100 rounded-lg flex flex-col items-center justify-center text-slate-600 text-xs">
                            <FileText className="w-6 h-6 mb-1 text-slate-400" /> Document Proof
                          </div>
                        )}
                        <span className="text-[10px] text-slate-500 truncate block mt-1.5">{preview.name}</span>
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          className="absolute top-1 right-1 w-6 h-6 bg-rose-600 hover:bg-rose-700 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar Guidelines & Submission Card */}
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-5 sticky top-24">
                <div className="flex items-center gap-2 text-indigo-600">
                  <Sparkles className="w-5 h-5" />
                  <h3 className="font-semibold text-slate-900 text-sm">Warranty Claim Rules</h3>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-2 leading-relaxed">
                  <p className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <span>Claims are reviewed directly by the registered brand manufacturer.</span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <span>Resolutions include authorized factory repair, product replacement, or store credit.</span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0 mt-0.5" />
                    <span>Submission does not automatically guarantee warranty fulfillment; evidence is verified by engineers.</span>
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting || (selectedRegistration && !selectedRegistration.is_eligible_for_claim)}
                  className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed shadow-xs transition-all flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Uploading Proof & Routing...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Warranty Claim</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
