import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { analyticsAPI, registrationAPI } from '../services/api';
import {
  Cpu,
  ShieldCheck,
  CheckCircle2,
  ClipboardList,
  AlertCircle,
  FileCheck,
  Layers,
  ArrowRight,
  Wrench,
  Clock,
  RotateCcw,
  DollarSign,
  Download,
  Filter,
  Package,
  Calendar,
  Eye,
  Building,
  TrendingUp,
  FileText,
  HelpCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export const StaffDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [recentRegistrations, setRecentRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [dateRange, setDateRange] = useState('all');
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    fetchIntelligence();
  }, [dateRange]);

  const fetchIntelligence = async () => {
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

      const [intelRes, regRes] = await Promise.all([
        analyticsAPI.getCompanyIntelligence(params),
        registrationAPI.getAllRegistrations({ status: 'ALL' }).catch(() => ({ success: false, data: [] })),
      ]);

      if (intelRes.success) {
        setData(intelRes.data);
      }
      if (regRes.success) {
        setRecentRegistrations(regRes.data?.slice(0, 5) || []);
      }
    } catch (err) {
      console.error('Failed to load company intelligence:', err);
      setError(err.message || 'Failed to load company analytics');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setExportingPdf(true);
      const params = {};
      if (dateRange !== 'all') {
        const d = new Date();
        d.setDate(d.getDate() - Number(dateRange));
        params.startDate = d.toISOString().slice(0, 10);
      }
      await analyticsAPI.downloadPdfReport(params);
    } catch (err) {
      alert('Failed to download PDF report: ' + err.message);
    } finally {
      setExportingPdf(false);
    }
  };

  const company = data?.company || {};
  const kpis = data?.kpis || {};
  const defectCategories = data?.defect_categories || [];
  const topDefectModels = data?.top_defect_models || [];
  const returnReasons = data?.return_reasons || [];
  const monthlyTrends = data?.monthly_trends || [];

  const PIE_COLORS = ['#4f46e5', '#06b6d4', '#f59e0b', '#ec4899', '#8b5cf6', '#10b981'];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Banner */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 overflow-hidden shadow-xs">
              {company.logo_url ? (
                <img src={company.logo_url} alt={company.company_name} className="w-full h-full object-contain p-1" />
              ) : (
                <Cpu className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-slate-900">{company.company_name || 'Brand Intelligence'}</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                  Staff Console
                </span>
              </div>
              <p className="text-slate-500 text-xs mt-0.5">
                Real-time defect intelligence, resolution analytics, return rates, and financial disbursals.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            >
              <option value="all">All Time History</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
              <option value="180">Last 6 Months</option>
            </select>

            <button
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs transition-all disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              <span>{exportingPdf ? 'Exporting...' : 'Export PDF Audit'}</span>
            </button>
          </div>
        </header>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        {/* 6 High-Impact Operational KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Link
            to="/catalogue-management"
            className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-indigo-400 transition-colors space-y-1 group"
          >
            <div className="flex items-center justify-between text-indigo-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Ledger Serials</span>
              <Package className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-slate-900">{kpis.total_registrations || 0}</p>
            <p className="text-[11px] text-slate-500 group-hover:text-indigo-600 font-medium">Verified: {kpis.verified_registrations || 0} →</p>
          </Link>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-purple-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Warranty Claims</span>
              <Wrench className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-slate-900">{kpis.total_claims || 0}</p>
            <p className="text-[11px] text-slate-500">Pending Review: {kpis.pending_claims || 0}</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-emerald-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Approval Ratio</span>
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-slate-900">{kpis.approval_ratio || 0}%</p>
            <p className="text-[11px] text-slate-500">{kpis.approved_claims || 0} authorized</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-amber-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Avg Resolution</span>
              <Clock className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-slate-900">{kpis.avg_resolution_days || 0}d</p>
            <p className="text-[11px] text-slate-500">{kpis.resolved_claims || 0} completed</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-cyan-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Product Returns</span>
              <RotateCcw className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-slate-900">{kpis.total_returns || 0}</p>
            <p className="text-[11px] text-slate-500">{kpis.approved_returns || 0} approved</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-emerald-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Refunds Recorded</span>
              <DollarSign className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-emerald-700">
              ${Number(kpis.total_refunds_recorded || 0).toFixed(0)}
            </p>
            <p className="text-[11px] text-slate-500">{kpis.refund_processed_returns || 0} paid</p>
          </div>
        </div>

        {/* Section: Live Product Registrations & Warranty Ledgers Queue */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-indigo-600" />
                Recent Registered Devices in Your Brand's Jurisdiction
              </h3>
              <p className="text-xs text-slate-500">Customer serial ledger entries awaiting audit or active under warranty</p>
            </div>
            <Link
              to="/catalogue-management"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              <span>View Full Ledger Queue ({kpis.total_registrations || 0})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentRegistrations.length === 0 ? (
            <div className="p-8 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
              No registered products recorded for this brand yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-700 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">Product</th>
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
                          <span className="font-semibold text-slate-900">{r.model_name}</span>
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

        {/* Trajectory Area Chart */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                Monthly Volume Trajectory
              </h3>
              <p className="text-xs text-slate-500">Warranty defect claims vs. product return requests</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <div className="flex items-center gap-1.5 text-indigo-600">
                <div className="w-3 h-3 rounded-full bg-indigo-600" /> Claims
              </div>
              <div className="flex items-center gap-1.5 text-cyan-600">
                <div className="w-3 h-3 rounded-full bg-cyan-600" /> Returns
              </div>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="staffClaims" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="staffReturns" x1="0" y1="0" x2="0" y2="1">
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
                <Area type="monotone" dataKey="claims" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#staffClaims)" />
                <Area type="monotone" dataKey="returns" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#staffReturns)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3 Analytics Breakdowns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Defect Categories Pie */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
              Defect Category Breakdown
            </h3>

            {defectCategories.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-xs text-slate-500 italic">
                No defect claims filed.
              </div>
            ) : (
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={defectCategories}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={65}
                      paddingAngle={4}
                      dataKey="count"
                      nameKey="defect_category"
                    >
                      {defectCategories.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '0.75rem', fontSize: '11px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ color: '#0f172a' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap justify-center gap-2 text-[10px] mt-1">
                  {defectCategories.slice(0, 4).map((d, i) => (
                    <div key={d.defect_category} className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="text-slate-600 capitalize font-medium">{d.defect_category} ({d.count})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Top Defective Product Models */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
              Models with Highest Claims
            </h3>

            {topDefectModels.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-xs text-slate-500 italic">
                No models recorded.
              </div>
            ) : (
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topDefectModels} layout="vertical" margin={{ top: 5, right: 15, left: 35, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis type="number" stroke="#94a3b8" fontSize={10} allowDecimals={false} />
                    <YAxis
                      dataKey="model_name"
                      type="category"
                      stroke="#94a3b8"
                      fontSize={10}
                      tickFormatter={(val) => (val.length > 10 ? val.slice(0, 10) + '..' : val)}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '0.75rem', fontSize: '11px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ color: '#0f172a' }}
                    />
                    <Bar dataKey="defect_count" fill="#ec4899" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Return Reasons Breakdown */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
              Top Return Reasons
            </h3>

            {returnReasons.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-xs text-slate-500 italic">
                No returns filed.
              </div>
            ) : (
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={returnReasons} margin={{ top: 10, right: 10, left: -25, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis
                      dataKey="return_reason"
                      stroke="#94a3b8"
                      fontSize={9}
                      tickFormatter={(val) => (val.length > 8 ? val.slice(0, 8) + '..' : val)}
                      angle={-25}
                      textAnchor="end"
                    />
                    <YAxis stroke="#94a3b8" fontSize={10} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '0.75rem', fontSize: '11px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ color: '#0f172a' }}
                    />
                    <Bar dataKey="count" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Quick Worklist Navigation Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            to="/claims-management"
            className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-indigo-400 transition-colors flex items-center justify-between group"
          >
            <div>
              <h4 className="font-bold text-slate-900 text-sm group-hover:text-indigo-600 transition-colors">Adjudicate Defect Claims</h4>
              <p className="text-xs text-slate-500 mt-0.5">Review customer proof files, authorize repairs, update logistics milestones.</p>
            </div>
            <ArrowRight className="w-5 h-5 text-indigo-600 group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            to="/returns-management"
            className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-cyan-400 transition-colors flex items-center justify-between group"
          >
            <div>
              <h4 className="font-bold text-slate-900 text-sm group-hover:text-cyan-600 transition-colors">Manage Returns & Refunds Queue</h4>
              <p className="text-xs text-slate-500 mt-0.5">Inspect physical units, approve return requests, and authorize payment refunds.</p>
            </div>
            <ArrowRight className="w-5 h-5 text-cyan-600 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
};
