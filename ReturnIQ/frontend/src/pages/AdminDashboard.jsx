import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { analyticsAPI, adminAPI, registrationAPI } from '../services/api';
import {
  ShieldAlert,
  Users,
  Package,
  Layers,
  ArrowRight,
  TrendingUp,
  Download,
  DollarSign,
  RotateCcw,
  Wrench,
  Gavel,
  Building,
  CheckCircle2,
  AlertCircle,
  Clock,
  RotateCw,
  Trash2,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export const AdminDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [recentRegistrations, setRecentRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Date Filter & PDF export
  const [dateRange, setDateRange] = useState('all');
  const [exportingPdf, setExportingPdf] = useState(false);

  // Reset Demo Data Modal & State
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetFeedback, setResetFeedback] = useState(null);

  useEffect(() => {
    fetchPlatformAnalytics();
  }, [dateRange]);

  const fetchPlatformAnalytics = async () => {
    try {
      setLoading(true);
      setError('');

      const params = {};
      if (dateRange !== 'all') {
        const days = Number(dateRange);
        const d = new Date();
        d.setDate(d.getDate() - days);
        params.startDate = d.toISOString().slice(0, 10);
      }

      const [res, regRes] = await Promise.all([
        analyticsAPI.getAdminPlatformAnalytics(params),
        registrationAPI.getAllRegistrations({ status: 'ALL' }).catch(() => ({ success: false, data: [] })),
      ]);

      if (res.success) {
        setData(res.data);
      }
      if (regRes.success) {
        setRecentRegistrations(regRes.data?.slice(0, 6) || []);
      }
    } catch (err) {
      console.error('Failed to load platform analytics:', err);
      setError(err.message || 'Failed to load platform analytics');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setExportingPdf(true);
      await analyticsAPI.downloadPdfReport();
    } catch (err) {
      alert('Failed to export platform PDF report: ' + err.message);
    } finally {
      setExportingPdf(false);
    }
  };

  const handleConfirmReset = async () => {
    try {
      setResetting(true);
      setResetFeedback(null);
      const res = await adminAPI.resetDemoData();
      if (res.success) {
        setShowResetModal(false);
        setResetFeedback({
          type: 'success',
          message: res.message || 'Demo transaction data safely reset. Master catalogue and staff preserved.',
        });
        fetchPlatformAnalytics();
      }
    } catch (err) {
      setResetFeedback({
        type: 'error',
        message: err.message || 'Failed to reset demo data.',
      });
    } finally {
      setResetting(false);
    }
  };

  const kpis = data?.kpis || {};
  const companyComparisons = data?.company_comparisons || [];
  const monthlyTrends = data?.monthly_trends || [];
  const defectDistribution = data?.defect_distribution || [];
  const rulingDistribution = data?.ruling_distribution || [];

  const PIE_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6'];

  const RULING_COLORS = {
    favor_customer: '#10b981',
    favor_company: '#ef4444',
    compromise: '#a855f7',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Banner */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight text-slate-900">ReturnIQ Platform Command</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                Super Administrator
              </span>
            </div>
            <p className="text-slate-500 text-xs">
              System-wide warranty ledger integrity, manufacturer performance rankings, and dispute mediation tribunals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowResetModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold border border-rose-200 transition-all"
            >
              <RotateCw className="w-3.5 h-3.5 text-rose-600" />
              <span>Reset Demo Data</span>
            </button>

            <button
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs transition-all disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              <span>{exportingPdf ? 'Exporting...' : 'Export Platform PDF Audit'}</span>
            </button>

            <Link
              to="/dispute-management"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-all"
            >
              <Gavel className="w-3.5 h-3.5" />
              <span>Arbitration Tribunal</span>
            </Link>
          </div>
        </header>

        {resetFeedback && (
          <div className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between ${
            resetFeedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}>
            <span>{resetFeedback.message}</span>
            <button onClick={() => setResetFeedback(null)} className="text-slate-400 hover:text-slate-600">✕</button>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        {/* Global KPI Summary Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Brands</span>
            <p className="text-xl font-black text-slate-900">{kpis.total_companies || 0}</p>
            <p className="text-[10px] text-slate-400">OEM Partners</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Catalogue</span>
            <p className="text-xl font-black text-slate-900">{kpis.total_products || 0}</p>
            <p className="text-[10px] text-slate-400">Models Defined</p>
          </div>

          <Link
            to="/catalogue-management"
            className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-indigo-400 transition-colors space-y-1 group"
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Ledger Serials</span>
            <p className="text-xl font-black text-slate-900">{kpis.total_registrations || 0}</p>
            <p className="text-[10px] text-slate-500 group-hover:text-indigo-600 font-medium">View All →</p>
          </Link>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600">Claims</span>
            <p className="text-xl font-black text-slate-900">{kpis.total_claims || 0}</p>
            <p className="text-[10px] text-slate-400">{kpis.pending_claims || 0} in review</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Approval %</span>
            <p className="text-xl font-black text-slate-900">{kpis.approval_ratio || 0}%</p>
            <p className="text-[10px] text-slate-400">{kpis.approved_claims || 0} approved</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-600">Returns</span>
            <p className="text-xl font-black text-slate-900">{kpis.total_returns || 0}</p>
            <p className="text-[10px] text-slate-400">{kpis.approved_returns || 0} accepted</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Refunds</span>
            <p className="text-xl font-black text-emerald-700">${Number(kpis.total_refunds_recorded || 0).toFixed(0)}</p>
            <p className="text-[10px] text-slate-400">Total Authorized</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Disputes</span>
            <p className="text-xl font-black text-amber-700">{kpis.total_disputes || 0}</p>
            <p className="text-[10px] text-slate-400">{kpis.pending_disputes || 0} on docket</p>
          </div>
        </div>

        {/* Section: Platform Registered Products & Warranty Ledgers Queue */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-indigo-600" />
                Live Customer Registered Devices Across All Brands
              </h3>
              <p className="text-xs text-slate-500">Every serial registered by customers in the platform warranty ledger</p>
            </div>
            <Link
              to="/catalogue-management"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              <span>Manage Catalogue & Registrations Queue ({kpis.total_registrations || 0})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentRegistrations.length === 0 ? (
            <div className="p-8 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
              No registered products recorded in the database yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-700 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">Product / Brand</th>
                    <th className="py-2.5 px-4">Customer</th>
                    <th className="py-2.5 px-4">Serial Number</th>
                    <th className="py-2.5 px-4">Order Ref</th>
                    <th className="py-2.5 px-4">Warranty Expiry</th>
                    <th className="py-2.5 px-4">Proof</th>
                    <th className="py-2.5 px-4">Audit State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentRegistrations.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                            {r.product_image ? (
                              <img src={r.product_image} alt={r.model_name} className="w-full h-full object-cover" />
                            ) : (
                              <Package className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-900 block">{r.model_name}</span>
                            <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider">{r.company_name}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-700">{r.customer_name}</td>
                      <td className="py-2.5 px-4 font-mono font-bold text-slate-800">{r.serial_number}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-500">{r.order_id}</td>
                      <td className="py-2.5 px-4 text-slate-700 font-medium">
                        {new Date(r.warranty_end_date).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 px-4">
                        <a
                          href={r.invoice_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                        >
                          <FileText className="w-3.5 h-3.5" /> Invoice
                        </a>
                      </td>
                      <td className="py-2.5 px-4">
                        {r.verification_status === 'verified' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Verified
                          </span>
                        )}
                        {r.verification_status === 'pending_verification' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            Pending
                          </span>
                        )}
                        {r.verification_status === 'flagged' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            Flagged
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Visualizations Row 1: Company Performance Comparison & Trajectory */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Company Comparisons Chart */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                  Brand Warranty & Returns Performance
                </h3>
                <p className="text-xs text-slate-500">Claims submitted vs. returns filed per participating manufacturer</p>
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={companyComparisons} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="company_name" stroke="#94a3b8" fontSize={10} angle={-15} textAnchor="end" />
                  <YAxis stroke="#94a3b8" fontSize={10} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '0.75rem', fontSize: '11px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    itemStyle={{ color: '#0f172a' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Bar dataKey="claim_count" name="Warranty Claims" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="return_count" name="Returns" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Platform Monthly Volume Trajectory */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                  Platform Volume Trajectory
                </h3>
                <p className="text-xs text-slate-500">System claims, returns, and dispute escalations</p>
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adminClaims" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="adminReturns" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={10} />
                  <YAxis stroke="#94a3b8" fontSize={10} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '0.75rem', fontSize: '11px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    itemStyle={{ color: '#0f172a' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Area type="monotone" dataKey="claims" name="Claims" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#adminClaims)" />
                  <Area type="monotone" dataKey="returns" name="Returns" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#adminReturns)" />
                  <Area type="monotone" dataKey="disputes" name="Disputes" stroke="#f59e0b" strokeWidth={2} fillOpacity={0.2} fill="#f59e0b" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Visualizations Row 2: Defect Categories & Dispute Rulings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Defect Distribution */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
              Platform Defect Distribution
            </h3>
            {defectDistribution.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-xs text-slate-500 italic">No defects recorded.</div>
            ) : (
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={defectDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={4}
                      dataKey="count"
                      nameKey="defect_category"
                    >
                      {defectDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '0.75rem', fontSize: '11px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ color: '#0f172a' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap justify-center gap-3 text-xs mt-2">
                  {defectDistribution.slice(0, 5).map((d, i) => (
                    <div key={d.defect_category} className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="text-slate-600 font-medium capitalize">{d.defect_category} ({d.count})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Dispute Rulings Breakdown */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
              Tribunal Rulings Outcome
            </h3>
            {rulingDistribution.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-xs text-slate-500 italic">No rulings published yet.</div>
            ) : (
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={rulingDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={4}
                      dataKey="count"
                      nameKey="ruling_decision"
                    >
                      {rulingDistribution.map((entry, index) => (
                        <Cell key={`ruling-${index}`} fill={RULING_COLORS[entry.ruling_decision] || '#94a3b8'} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '0.75rem', fontSize: '11px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ color: '#0f172a' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-4 text-xs mt-2">
                  {rulingDistribution.map((r) => (
                    <div key={r.ruling_decision} className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: RULING_COLORS[r.ruling_decision] || '#94a3b8' }} />
                      <span className="text-slate-600 font-medium capitalize">{r.ruling_decision?.replace('_', ' ')} ({r.count})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Administration Modules */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            to="/catalogue-management"
            className="p-6 rounded-2xl bg-white border border-slate-200/90 hover:border-indigo-400 space-y-3 shadow-xs hover:shadow-md transition-all block group"
          >
            <div className="flex items-center justify-between text-indigo-600">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5" />
                <h3 className="font-bold text-slate-900">Catalogue & Audits</h3>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Add new product lines, define return periods and factory warranty months, and audit customer warranty registrations.
            </p>
            <div className="p-2.5 rounded-lg bg-slate-50 font-mono text-[11px] text-indigo-700 font-semibold border border-slate-200">
              Module: Active
            </div>
          </Link>

          <Link
            to="/returns-management"
            className="p-6 rounded-2xl bg-white border border-slate-200/90 hover:border-cyan-400 space-y-3 shadow-xs hover:shadow-md transition-all block group"
          >
            <div className="flex items-center justify-between text-cyan-600">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5" />
                <h3 className="font-bold text-slate-900">Returns & Refunds</h3>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-600 group-hover:translate-x-1 transition-all" />
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Supervise brand return queues, inspect returned units, authorize decisions, and audit refund payments.
            </p>
            <div className="p-2.5 rounded-lg bg-slate-50 font-mono text-[11px] text-cyan-700 font-semibold border border-slate-200">
              Module: Active
            </div>
          </Link>

          <Link
            to="/dispute-management"
            className="p-6 rounded-2xl bg-white border border-slate-200/90 hover:border-purple-400 space-y-3 shadow-xs hover:shadow-md transition-all block group"
          >
            <div className="flex items-center justify-between text-purple-600">
              <div className="flex items-center gap-2">
                <Gavel className="w-5 h-5" />
                <h3 className="font-bold text-slate-900">Dispute Arbitration</h3>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-purple-600 group-hover:translate-x-1 transition-all" />
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Escalated customer warranty disputes and return denials. Review evidence files and issue binding rulings.
            </p>
            <div className="p-2.5 rounded-lg bg-slate-50 font-mono text-[11px] text-purple-700 font-semibold border border-slate-200">
              Module: Active
            </div>
          </Link>
        </div>

        {/* Modal: Reset Demo Data Confirmation */}
        {showResetModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl relative">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Reset Demo Data</h3>
                  <p className="text-xs text-slate-500">Super Administrator Diagnostic Action</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-2">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  Warning: Irreversible Transaction Cleanup
                </p>
                <p className="leading-relaxed text-rose-700">
                  This action will permanently delete all demo customer registrations, warranty claims, evidence pointers, return requests, messages, and dispute escalations.
                </p>
                <div className="pt-1 border-t border-rose-200/80 text-[11px] text-slate-700">
                  <p className="font-semibold text-slate-900">What is safely preserved:</p>
                  <ul className="list-disc list-inside mt-0.5 space-y-0.5 text-slate-600">
                    <li>Database schema, tables, and migrations</li>
                    <li>All participating company accounts (Apple, Sony, Dell, Samsung)</li>
                    <li>Company staff and administrator accounts</li>
                    <li>Master product catalogue items</li>
                    <li>Baseline test customer credentials</li>
                  </ul>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleConfirmReset}
                  disabled={resetting}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-colors disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  {resetting ? 'Resetting Data...' : 'Confirm Reset Demo Data'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  disabled={resetting}
                  className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
