import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { productAPI, registrationAPI, sellerAPI } from '../services/api';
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
  Info,
  ShoppingCart,
  Store,
  DollarSign,
  Receipt,
  Globe,
  Mail,
  Phone,
  MapPin
} from 'lucide-react';

export const RegisterProduct = () => {
  const [products, setProducts] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  
  // Registration Type
  const [registrationMode, setRegistrationMode] = useState('catalogue'); // 'catalogue' | 'custom'

  // Step 1: Product Selection or Custom Entry
  const [selectedProductId, setSelectedProductId] = useState('');
  const [customBrandName, setCustomBrandName] = useState('');
  const [customModelName, setCustomModelName] = useState('');
  const [customCategory, setCustomCategory] = useState('Electronics');
  const [customWarrantyMonths, setCustomWarrantyMonths] = useState(12);

  // Step 2: Serial & Purchase Information
  const [serialNumber, setSerialNumber] = useState('');
  const [orderId, setOrderId] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [purchasePlatform, setPurchasePlatform] = useState('Amazon');
  const [otherPlatform, setOtherPlatform] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Credit / Debit Card');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');

  // Step 3: Seller Information
  const [selectedSellerId, setSelectedSellerId] = useState('');
  const [isNewSeller, setIsNewSeller] = useState(false);
  const [sellerName, setSellerName] = useState('');
  const [sellerType, setSellerType] = useState('online_marketplace');
  const [sellerEmail, setSellerEmail] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [sellerAddress, setSellerAddress] = useState('');
  const [sellerGstin, setSellerGstin] = useState('');
  const [sellerWebsite, setSellerWebsite] = useState('');

  // Step 4: Invoice Upload
  const [invoiceFile, setInvoiceFile] = useState(null);
  const [invoicePreview, setInvoicePreview] = useState(null);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      productAPI.getProducts(),
      sellerAPI.getSellers().catch(() => ({ success: true, data: [] }))
    ])
      .then(([prodRes, sellerRes]) => {
        if (prodRes.success) {
          // Exclude the generic placeholder from direct catalogue dropdown
          const validProds = (prodRes.data || []).filter(p => p.model_number !== 'CUSTOM-MODEL');
          setProducts(validProds);
          if (validProds.length > 0) {
            setSelectedProductId(validProds[0].id.toString());
          }
        }
        if (sellerRes.success) {
          setSellers(sellerRes.data || []);
        }
      })
      .catch((err) => setError('Failed to load catalogue. ' + err.message))
      .finally(() => setLoadingProducts(false));
  }, []);

  const selectedProduct = products.find((p) => p.id.toString() === selectedProductId);

  // Dynamic Warranty Term Calculator Preview
  const calculateEstimatedExpiry = () => {
    if (!purchaseDate) return null;
    const pDate = new Date(purchaseDate);
    if (isNaN(pDate.getTime())) return null;

    const months = registrationMode === 'catalogue' 
      ? Number(selectedProduct?.default_warranty_months || 12)
      : Number(customWarrantyMonths || 12);

    const expiryDate = new Date(pDate);
    expiryDate.setMonth(expiryDate.getMonth() + months);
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

  const handleSellerSelect = (id) => {
    setSelectedSellerId(id);
    if (id === 'custom' || id === 'other') {
      setIsNewSeller(true);
      setSellerName('');
      setSellerEmail('');
      setSellerPhone('');
      setSellerAddress('');
      setSellerGstin('');
      setSellerWebsite('');
    } else {
      setIsNewSeller(false);
      const match = sellers.find(s => s.id.toString() === id);
      if (match) {
        setSellerName(match.seller_name);
        setSellerEmail(match.business_email || '');
        setSellerPhone(match.contact_number || '');
        setSellerAddress(match.business_address || '');
        setSellerGstin(match.gstin || '');
        setSellerWebsite(match.website_url || '');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (registrationMode === 'catalogue' && !selectedProductId) {
      setError('Please select a product from the catalogue or switch to unlisted product mode.');
      return;
    }

    if (registrationMode === 'custom' && (!customBrandName.trim() || !customModelName.trim())) {
      setError('Brand name and model name are required for unlisted product registration.');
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
      setError('A purchase invoice document (PDF or Image) is required for warranty verification.');
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('serial_number', serialNumber.trim().toUpperCase());
      formData.append('order_id', orderId.trim());
      formData.append('purchase_date', purchaseDate);
      if (deliveryDate) formData.append('delivery_date', deliveryDate);
      
      // Enhanced purchase details
      const actualPlatform = purchasePlatform === 'Other' ? (otherPlatform.trim() || 'Other') : purchasePlatform;
      formData.append('purchase_platform', actualPlatform);
      if (invoiceNumber.trim()) formData.append('invoice_number', invoiceNumber.trim());
      if (purchasePrice) formData.append('purchase_price', purchasePrice);
      if (paymentMethod) formData.append('payment_method', paymentMethod);

      // Registration Mode & Custom Product Info
      if (registrationMode === 'custom') {
        formData.append('is_custom_product', 'true');
        formData.append('custom_brand_name', customBrandName.trim());
        formData.append('custom_model_name', customModelName.trim());
        formData.append('custom_category', customCategory);
        formData.append('custom_warranty_months', customWarrantyMonths.toString());
      } else {
        formData.append('product_id', selectedProductId);
        formData.append('is_custom_product', 'false');
      }

      // Seller Information
      if (selectedSellerId && selectedSellerId !== 'custom' && selectedSellerId !== 'other') {
        formData.append('seller_id', selectedSellerId);
      } else if (sellerName.trim()) {
        formData.append('seller_name', sellerName.trim());
        formData.append('seller_type', sellerType);
        if (sellerEmail.trim()) formData.append('seller_email', sellerEmail.trim());
        if (sellerPhone.trim()) formData.append('seller_phone', sellerPhone.trim());
        if (sellerAddress.trim()) formData.append('seller_address', sellerAddress.trim());
        if (sellerGstin.trim()) formData.append('seller_gstin', sellerGstin.trim());
        if (sellerWebsite.trim()) formData.append('seller_website', sellerWebsite.trim());
      }

      formData.append('invoice', invoiceFile);

      const res = await registrationAPI.registerProduct(formData);
      if (res.success) {
        setSuccessData(res.data);
      } else {
        setError(res.message || 'Registration failed.');
      }
    } catch (err) {
      setError(err.message || 'Error occurred while registering your product.');
    } finally {
      setSubmitting(false);
    }
  };

  if (successData) {
    return (
      <div className="min-h-screen text-slate-900 flex items-center justify-center p-4">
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
              <span className="text-slate-500">Brand / Manufacturer:</span>
              <span className="font-semibold text-slate-800">{successData.company_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Serial Number:</span>
              <span className="font-mono text-indigo-600 font-semibold">{successData.serial_number}</span>
            </div>
            {successData.purchase_platform && (
              <div className="flex justify-between">
                <span className="text-slate-500">Purchased From:</span>
                <span className="text-slate-800 font-medium">{successData.purchase_platform}</span>
              </div>
            )}
            {successData.seller_name && (
              <div className="flex justify-between">
                <span className="text-slate-500">Seller:</span>
                <span className="text-slate-800">{successData.seller_name}</span>
              </div>
            )}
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
                setInvoiceNumber('');
                setPurchasePrice('');
                setSellerName('');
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
    <div className="min-h-screen text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-indigo-600" /> Universal Product & Warranty Registration
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Register products purchased from Amazon, Flipkart, Croma, Reliance Digital, official brand stores, or any offline retailer.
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
            
            {/* Step 1: Mode Switch & Product Details */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider">
                  <span>Step 1</span> • Product Information
                </div>
                <div className="flex rounded-lg bg-slate-100 p-1 border border-slate-200 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setRegistrationMode('catalogue')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      registrationMode === 'catalogue' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Verified Catalogue
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegistrationMode('custom')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      registrationMode === 'custom' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Unlisted / Custom Item
                  </button>
                </div>
              </div>

              {registrationMode === 'catalogue' ? (
                loadingProducts ? (
                  <div className="py-4 text-xs text-slate-500 text-center">Loading catalogue...</div>
                ) : (
                  <div className="space-y-3">
                    <label className="block text-xs font-medium text-slate-700">Select Verified Product Model</label>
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
                          <span className="text-slate-500 block mt-0.5">{selectedProduct.category} • Model: {selectedProduct.model_number}</span>
                          <span className="text-emerald-600 font-medium block mt-0.5">
                            {selectedProduct.default_warranty_months} Months Factory Warranty Included
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )
              ) : (
                /* Custom / Unlisted Product Fields */
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] leading-relaxed flex items-start gap-2">
                    <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <span>
                      Products outside our partner catalogue can be registered for personal warranty ledger tracking and will be submitted for administrative verification.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-700">
                        Brand / Manufacturer Name <span className="text-indigo-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={customBrandName}
                        onChange={(e) => setCustomBrandName(e.target.value)}
                        placeholder="e.g. Sony, LG, OnePlus, Bose, Anker"
                        required
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-700">
                        Product Model & Name <span className="text-indigo-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={customModelName}
                        onChange={(e) => setCustomModelName(e.target.value)}
                        placeholder="e.g. WH-1000XM5 Wireless Headphones"
                        required
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-700">Product Category</label>
                      <select
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                      >
                        <option value="Electronics">Electronics & Computers</option>
                        <option value="Smartphones & Tablets">Smartphones & Tablets</option>
                        <option value="Home Appliances">Home & Kitchen Appliances</option>
                        <option value="Audio & Entertainment">Audio & Entertainment</option>
                        <option value="Wearables & Watches">Wearables & Smartwatches</option>
                        <option value="General / Other">Other Consumer Goods</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-700">Warranty Term (Months)</label>
                      <input
                        type="number"
                        min="1"
                        max="120"
                        value={customWarrantyMonths}
                        onChange={(e) => setCustomWarrantyMonths(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Purchase Source & Transaction Details */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider">
                <span>Step 2</span> • Purchase Source & Order Details
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Platform / Website */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 flex items-center gap-1">
                    <ShoppingCart className="w-3.5 h-3.5 text-slate-400" /> Purchase Platform / Channel
                  </label>
                  <select
                    value={purchasePlatform}
                    onChange={(e) => setPurchasePlatform(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  >
                    <option value="Amazon">Amazon India</option>
                    <option value="Flipkart">Flipkart</option>
                    <option value="Croma">Croma (Online / Retail Store)</option>
                    <option value="Reliance Digital">Reliance Digital</option>
                    <option value="Official Brand Website">Official Manufacturer Website</option>
                    <option value="Offline Retail Store">Offline Retail / Electronic Store</option>
                    <option value="Other">Other Website or Shopping Outlet</option>
                  </select>
                </div>

                {/* If Other Platform */}
                {purchasePlatform === 'Other' && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">Enter Website / Store Name</label>
                    <input
                      type="text"
                      value={otherPlatform}
                      onChange={(e) => setOtherPlatform(e.target.value)}
                      placeholder="e.g. Vijay Sales, Tata CLiQ, Local Retailer"
                      required
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    />
                  </div>
                )}

                {/* Serial Number */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Product Serial Number <span className="text-indigo-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="e.g. SN-MBP-98412-X"
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                  <span className="text-[10px] text-slate-500 block">Printed on device label or retail packaging</span>
                </div>

                {/* Order ID */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Order / Reference ID <span className="text-indigo-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="e.g. 402-9812456-1123491"
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                  <span className="text-[10px] text-slate-500 block">From order confirmation or receipt</span>
                </div>

                {/* Invoice Number */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 flex items-center gap-1">
                    <Receipt className="w-3.5 h-3.5 text-slate-400" /> Invoice Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="e.g. INV-2026-90214"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>

                {/* Purchase Price */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-slate-400" /> Purchase Price (INR, Optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    placeholder="e.g. 89999.00"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>

                {/* Payment Method */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Payment Mode (Optional)</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  >
                    <option value="Credit / Debit Card">Credit / Debit Card</option>
                    <option value="UPI / QR Payment">UPI / Net Banking</option>
                    <option value="Cash on Delivery">Cash on Delivery (COD)</option>
                    <option value="Store Credit / Gift Card">Store Credit / Gift Card</option>
                    <option value="EMI / Financing">Consumer Loan / No-cost EMI</option>
                    <option value="Other">Other</option>
                  </select>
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

            {/* Step 3: Seller Information */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider">
                  <span>Step 3</span> • Retailer / Seller Information
                </div>
                <span className="text-[11px] text-slate-500">Optional details from invoice</span>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Select or Record Seller</label>
                  <select
                    value={selectedSellerId}
                    onChange={(e) => handleSellerSelect(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  >
                    <option value="">-- Choose verified seller or enter manually --</option>
                    {sellers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.seller_name} ({s.platform_name || s.seller_type})
                      </option>
                    ))}
                    <option value="custom">+ Enter New / Other Seller Details</option>
                  </select>
                </div>

                {/* Seller Detail Inputs (if custom or selected) */}
                {(isNewSeller || selectedSellerId) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50/70 border border-slate-200 text-xs">
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="block font-medium text-slate-700">Seller / Business Name</label>
                      <input
                        type="text"
                        value={sellerName}
                        onChange={(e) => setSellerName(e.target.value)}
                        placeholder="e.g. Appario Retail, Electronics Hub, or Local Store Name"
                        disabled={!isNewSeller && selectedSellerId}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 disabled:bg-slate-100"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-medium text-slate-700 flex items-center gap-1">
                        <Mail className="w-3 h-3 text-slate-400" /> Business Email
                      </label>
                      <input
                        type="email"
                        value={sellerEmail}
                        onChange={(e) => setSellerEmail(e.target.value)}
                        placeholder="seller@domain.com"
                        disabled={!isNewSeller && selectedSellerId}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 disabled:bg-slate-100"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-medium text-slate-700 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400" /> Contact Phone
                      </label>
                      <input
                        type="text"
                        value={sellerPhone}
                        onChange={(e) => setSellerPhone(e.target.value)}
                        placeholder="+91 ..."
                        disabled={!isNewSeller && selectedSellerId}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 disabled:bg-slate-100"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-medium text-slate-700">GSTIN / Tax ID</label>
                      <input
                        type="text"
                        value={sellerGstin}
                        onChange={(e) => setSellerGstin(e.target.value)}
                        placeholder="e.g. 29AABCA1234D1Z5"
                        disabled={!isNewSeller && selectedSellerId}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-900 disabled:bg-slate-100"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-medium text-slate-700 flex items-center gap-1">
                        <Globe className="w-3 h-3 text-slate-400" /> Seller Website / URL
                      </label>
                      <input
                        type="url"
                        value={sellerWebsite}
                        onChange={(e) => setSellerWebsite(e.target.value)}
                        placeholder="https://..."
                        disabled={!isNewSeller && selectedSellerId}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 disabled:bg-slate-100"
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="block font-medium text-slate-700 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" /> Business Address
                      </label>
                      <input
                        type="text"
                        value={sellerAddress}
                        onChange={(e) => setSellerAddress(e.target.value)}
                        placeholder="Store or warehouse address from invoice"
                        disabled={!isNewSeller && selectedSellerId}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Step 4: Purchase Invoice Upload (Cloudinary) */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider">
                <span>Step 4</span> • Upload Purchase Invoice (Cloudinary)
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
                  <span className="text-slate-500">Channel:</span>
                  <span className="text-slate-900 font-medium">{purchasePlatform}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Brand / Manufacturer:</span>
                  <span className="text-slate-900 font-medium">
                    {registrationMode === 'catalogue' 
                      ? (selectedProduct?.company_name || '—') 
                      : (customBrandName || 'Unlisted Brand')}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Warranty Term:</span>
                  <span className="text-emerald-600 font-semibold">
                    {registrationMode === 'catalogue'
                      ? `${selectedProduct?.default_warranty_months || 12} Months`
                      : `${customWarrantyMonths || 12} Months`}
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
                  <span className="text-indigo-600 font-medium">Pending Verification</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 leading-relaxed flex items-start gap-2">
                <Info className="w-4 h-4 text-indigo-600 flex-shrink-0 mt-0.5" />
                <span>
                  ReturnIQ records and timestamps the warranty ledger with your uploaded proof. Participating brand staff verify claims directly, while unlisted items are tracked for personal warranty assistance.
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
