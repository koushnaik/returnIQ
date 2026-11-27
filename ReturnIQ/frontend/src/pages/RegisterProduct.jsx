import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { productAPI, registrationAPI } from '../services/api';
import { 
  ShieldCheck, 
  Package, 
  Upload, 
  Calendar, 
  FileText, 
  AlertCircle, 
  CheckCircle2, 
  Building2, 
  Sparkles,
  ArrowRight,
  Info
} from 'lucide-react';

export const RegisterProduct = () => {
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  
  // Form State
  const [selectedProductId, setSelectedProductId] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [orderId, setOrderId] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [invoiceFile, setInvoiceFile] = useState(null);
  const [invoicePreview, setInvoicePreview] = useState(null);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    productAPI.getProducts()
      .then((res) => {
        if (res.success) {
          setProducts(res.data || []);
          if (res.data?.length > 0) {
            setSelectedProductId(res.data[0].id.toString());
          }
        }
      })
      .catch((err) => setError('Failed to load product catalogue. ' + err.message))
      .finally(() => setLoadingProducts(false));
  }, []);

  const selectedProduct = products.find((p) => p.id.toString() === selectedProductId);

  // Dynamic Warranty Term Calculator Preview
  const calculateEstimatedExpiry = () => {
    if (!purchaseDate || !selectedProduct) return null;
    const pDate = new Date(purchaseDate);
    if (isNaN(pDate.getTime())) return null;

    const expiryDate = new Date(pDate);
    expiryDate.setMonth(expiryDate.getMonth() + Number(selectedProduct.default_warranty_months));
    return expiryDate.toLocaleDateString();
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setError('Invoice file size exceeds 10MB limit.');
        return;
      }
      setInvoiceFile(file);
      setError('');
      if (file.type.startsWith('image/')) {
        setInvoicePreview(URL.createObjectURL(file));
      } else {
        setInvoicePreview(null);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedProductId) {
      setError('Please select a product from the catalogue.');
      return;
    }

    if (!serialNumber.trim()) {
      setError('Serial number is required.');
      return;
    }

    if (!orderId.trim()) {
      setError('Order ID is required.');
      return;
    }

    if (!purchaseDate) {
      setError('Purchase date is required.');
      return;
    }

    if (!invoiceFile) {
      setError('Please attach your purchase invoice (PDF, JPEG, PNG).');
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();
      formData.append('product_id', selectedProductId);
      formData.append('serial_number', serialNumber.trim());
      formData.append('order_id', orderId.trim());
      formData.append('purchase_date', purchaseDate);
      if (deliveryDate) formData.append('delivery_date', deliveryDate);
      formData.append('invoice', invoiceFile);

      const res = await registrationAPI.registerProduct(formData);
      if (res.success) {
        setSuccessData(res.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to complete registration.');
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
            <h2 className="text-2xl font-bold text-slate-900">Warranty Registered!</h2>
            <p className="text-xs text-slate-500">
              Your product has been registered in the ReturnIQ Digital Ledger under pending verification.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Product:</span>
              <span className="font-semibold text-slate-900">{successData.product_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Serial Number:</span>
              <span className="font-mono text-indigo-600 font-semibold">{successData.serial_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Warranty Expiration:</span>
              <span className="font-semibold text-emerald-600">
                {new Date(successData.warranty_end_date).toLocaleDateString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Ledger State:</span>
              <span className="text-indigo-600 font-medium">Pending Verification</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => navigate('/my-products')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-all"
            >
              View My Products
            </button>
            <button
              onClick={() => {
                setSuccessData(null);
                setSerialNumber('');
                setOrderId('');
                setInvoiceFile(null);
                setInvoicePreview(null);
              }}
              className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all border border-slate-200"
            >
              Register Another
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
            <ShieldCheck className="w-6 h-6 text-indigo-600" /> Register Product & Warranty
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Secure your manufacturer warranty by recording your device serial number and Cloudinary invoice proof.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-700 text-xs leading-relaxed">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form Fields */}
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: Catalogue Product Selector */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider">
                <span>Step 1</span> • Select Product Model
              </div>

              {loadingProducts ? (
                <div className="py-4 text-xs text-slate-500 text-center">Loading catalogue...</div>
              ) : (
                <div className="space-y-3">
                  <label className="block text-xs font-medium text-slate-700">Catalogue Item</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.company_name} — {p.model_name} ({p.model_number})
                      </option>
                    ))}
                  </select>

                  {selectedProduct && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 overflow-hidden flex-shrink-0">
                        {selectedProduct.image_url ? (
                          <img src={selectedProduct.image_url} alt={selectedProduct.model_name} className="w-full h-full object-cover" />
                        ) : (
                          <Package className="w-6 h-6 text-slate-400 m-3" />
                        )}
                      </div>
                      <div className="text-xs">
                        <span className="font-semibold text-slate-900 block">{selectedProduct.model_name}</span>
                        <span className="text-slate-500 block mt-0.5">{selectedProduct.category}</span>
                        <span className="text-emerald-600 font-medium block mt-0.5">
                          {selectedProduct.default_warranty_months} Months Factory Warranty
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Identification & Dates */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider">
                <span>Step 2</span> • Serial & Order Proof
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Serial Number */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Device Serial Number <span className="text-indigo-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="e.g. SN-MBP-98412-X"
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                  <span className="text-[10px] text-slate-500 block">Unique identifier printed on box or device</span>
                </div>

                {/* Order ID */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Retailer Order / Invoice ID <span className="text-indigo-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="e.g. ORD-2026-8812"
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                  <span className="text-[10px] text-slate-500 block">From your retailer or e-commerce receipt</span>
                </div>

                {/* Purchase Date */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Purchase Date <span className="text-indigo-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>

                {/* Delivery Date */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Delivery Date (Optional)</label>
                  <input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>
              </div>
            </div>

            {/* Step 3: Cloudinary Invoice Upload */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider">
                <span>Step 3</span> • Upload Purchase Invoice (Cloudinary)
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-700">
                  Invoice Document (PDF, JPEG, PNG, WEBP — Max 10MB) <span className="text-indigo-600">*</span>
                </label>
                <div className="border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl p-6 text-center space-y-3 bg-slate-50 transition-colors">
                  <Upload className="w-8 h-8 text-indigo-600 mx-auto" />
                  <div className="text-xs text-slate-500">
                    <label className="text-indigo-600 font-semibold cursor-pointer hover:text-indigo-700">
                      Choose Invoice File
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.webp"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>{' '}
                    or drag & drop here
                  </div>
                  {invoiceFile && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs border border-indigo-200">
                      <FileText className="w-3.5 h-3.5" />
                      <span>{invoiceFile.name} ({(invoiceFile.size / 1024).toFixed(0)} KB)</span>
                    </div>
                  )}
                </div>

                {invoicePreview && (
                  <div className="mt-3 p-2 bg-slate-50 rounded-xl border border-slate-200 inline-block">
                    <img src={invoicePreview} alt="Invoice Preview" className="h-28 object-contain rounded-lg" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar Warranty Calculator Preview */}
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-5 sticky top-24">
              <div className="flex items-center gap-2 text-indigo-600">
                <Sparkles className="w-5 h-5" />
                <h3 className="font-semibold text-slate-900 text-sm">Warranty Engine Calculator</h3>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Brand:</span>
                  <span className="text-slate-900 font-medium">{selectedProduct?.company_name || '—'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Warranty Term:</span>
                  <span className="text-emerald-600 font-semibold">
                    {selectedProduct ? `${selectedProduct.default_warranty_months} Months` : '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Calculated Expiry:</span>
                  <span className="text-indigo-600 font-bold">
                    {calculateEstimatedExpiry() || 'Select Purchase Date'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Initial State:</span>
                  <span className="text-slate-700 font-medium">Pending Verification</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 leading-relaxed flex items-start gap-2">
                <Info className="w-4 h-4 text-indigo-600 flex-shrink-0 mt-0.5" />
                <span>
                  Warranty eligibility is algorithmically calculated from the purchase date and catalog terms, then confirmed by company staff.
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed shadow-xs transition-all flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Uploading & Registering...</span>
                  </>
                ) : (
                  <>
                    <span>Submit Product Registration</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
