import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { analyticsAPI } from '../services/api';
import {
  ShieldCheck,
  Package,
  Clock,
  AlertTriangle,
  PlusCircle,
  CheckCircle2,
  ArrowRight,
  FileText,
  Calendar,
  Building2,
  Wrench,
  ClipboardList,
  RotateCcw,
  DollarSign,
  AlertCircle,
  ExternalLink,
  Activity,
  Layers,
  Download,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';

export const CustomerDashboard = () => {
  const { user, updateProfile } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Profile modal / edit
  const [editingProfile, setEditingProfile] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || '');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    try {
      setExportingPdf(true);
      await analyticsAPI.downloadPdfReport();
    } catch (err) {
      alert('Failed to download PDF summary: ' + err.message);
    } finally {
      setExportingPdf(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await analyticsAPI.getCustomerAnalytics();
      if (res.success) {
        setAnalytics(res.data);
      }
    } catch (err) {
      console.error('Customer analytics fetch error:', err);
      setError(err.message || 'Failed to load live analytics');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({ full_name: fullName, phone_number: phoneNumber });
      setEditingProfile(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const kpis = analytics?.kpis || {};
  const upcomingExpiries = analytics?.upcoming_expiries || [];
  const recentActivity = analytics?.recent_activity || [];
  const claimStatusDist = analytics?.claim_status_distribution || [];

  // Colors for charts
  const STATUS_COLORS = {
    submitted: '#3b82f6',
    under_review: '#8b5cf6',
    more_info_required: '#f59e0b',
    approved: '#10b981',
    in_repair: '#4f46e5',
    replacement_dispatched: '#06b6d4',
    resolved: '#10b981',
    rejected: '#ef4444',
    closed: '#64748b',
  };

  const warrantyChartData = [
    { name: 'Active', value: kpis.active_warranties || 0, color: '#10b981' },
    { name: 'Expiring Soon', value: kpis.expiring_warranties || 0, color: '#f59e0b' },
    { name: 'Expired', value: kpis.expired_warranties || 0, color: '#ef4444' },
  ].filter((d) => d.value > 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Banner */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight text-slate-900">
                Welcome back, {user?.full_name}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Customer Vault
              </span>
            </div>
            <p className="text-slate-500 text-xs">
              Your registered devices, real-time warranty coverage, claims, and return disbursals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-300 transition-all disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-indigo-600" />
              {exportingPdf ? 'Exporting...' : 'Export Vault PDF'}
            </button>
            <Link
              to="/request-return"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-300 transition-all"
            >
              <RotateCcw className="w-4 h-4 text-emerald-600" /> Request Return
            </Link>
            <Link
              to="/submit-claim"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm shadow-indigo-600/20 transition-all"
            >
              <Wrench className="w-4 h-4" /> File Warranty Claim
            </Link>
          </div>
        </header>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        )}

        {/* Live Metric Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <Link
            to="/my-products"
            className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-indigo-400 transition-colors space-y-1 group"
          >
            <div className="flex items-center justify-between text-indigo-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Products</span>
              <Package className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-slate-900">{kpis.total_registrations || 0}</p>
            <p className="text-[11px] text-slate-500 group-hover:text-indigo-600 font-medium">In Digital Vault →</p>
          </Link>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-emerald-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Active Warranties</span>
              <ShieldCheck className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-emerald-600">{kpis.active_warranties || 0}</p>
            <p className="text-[11px] text-slate-500">Claim Eligible</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-amber-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Expiring Soon</span>
              <Clock className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-amber-600">{kpis.expiring_warranties || 0}</p>
            <p className="text-[11px] text-slate-500">Within 30 Days</p>
          </div>

          <Link
            to="/claims"
            className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-indigo-400 transition-colors space-y-1 group"
          >
            <div className="flex items-center justify-between text-purple-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Warranty Claims</span>
              <Wrench className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-slate-900">{kpis.total_claims || 0}</p>
            <p className="text-[11px] text-slate-500 group-hover:text-indigo-600 font-medium">Awaiting: {kpis.claims_awaiting_action || 0} →</p>
          </Link>

          <Link
            to="/returns"
            className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-cyan-400 transition-colors space-y-1 group"
          >
            <div className="flex items-center justify-between text-cyan-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Returns Filed</span>
              <RotateCcw className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-slate-900">{kpis.total_returns || 0}</p>
            <p className="text-[11px] text-slate-500 group-hover:text-cyan-600 font-medium">In Flight: {kpis.returns_in_progress || 0} →</p>
          </Link>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-emerald-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Refunds Received</span>
              <DollarSign className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-emerald-700">${Number(kpis.total_refunded_amount || 0).toFixed(2)}</p>
            <p className="text-[11px] text-slate-500">{kpis.refunded_returns || 0} refunds authorized</p>
          </div>
        </div>

        {/* Visualizations & Upcoming Expiries Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart 1: Warranty Coverage Breakdown */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Warranty Coverage Status
            </h3>

            {warrantyChartData.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-slate-500 italic">
                No registered devices recorded yet.
              </div>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={warrantyChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={75}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {warrantyChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '0.75rem', fontSize: '11px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ color: '#0f172a' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-4 text-xs mt-2">
                  {warrantyChartData.map((d) => (
                    <div key={d.name} className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                      <span className="text-slate-600 font-medium">{d.name} ({d.value})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Chart 2: Claim Status Distribution */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-purple-600" />
              Claim Status Breakdown
            </h3>

            {claimStatusDist.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-slate-500 italic">
                No warranty claims submitted yet.
              </div>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={claimStatusDist} margin={{ top: 10, right: 10, left: -25, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis
                      dataKey="status"
                      stroke="#94a3b8"
                      fontSize={9}
                      tickFormatter={(val) => val.replace('_', ' ')}
                      angle={-20}
                      textAnchor="end"
                    />
                    <YAxis stroke="#94a3b8" fontSize={10} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '0.75rem', fontSize: '11px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ color: '#0f172a' }}
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {claimStatusDist.map((entry, index) => (
                        <Cell key={`bar-${index}`} fill={STATUS_COLORS[entry.status] || '#4f46e5'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Alert List: Expiring Soon Warranties */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Expiring Soon Alerts
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                &lt; 30 Days
              </span>
            </div>

            {upcomingExpiries.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center p-4 space-y-2 text-slate-500 text-xs">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                <p>All your device warranties have healthy validity terms.</p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {upcomingExpiries.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {item.product_image ? (
                          <img src={item.product_image} alt={item.model_name} className="w-full h-full object-cover" />
                        ) : (
                          <Package className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 line-clamp-1">{item.model_name}</h4>
                        <p className="text-[10px] text-slate-500 font-mono">SN: {item.serial_number}</p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className="text-amber-700 font-bold block">{item.days_remaining}d left</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(item.warranty_end_date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity & Profile Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activity Feed */}
          <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-600" />
                Recent Product & Claim Activity
              </h3>
              <Link to="/my-products" className="text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-1 font-semibold">
                View All Vault Items &rarr;
              </Link>
            </div>

            {recentActivity.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 italic">
                No recent activity recorded. Register a product to begin tracking.
              </div>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((act, idx) => (
                  <div
                    key={`${act.activity_type}-${act.id}-${idx}`}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 text-xs hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-white border border-slate-200 shadow-xs">
                        {act.activity_type === 'registration' && <Package className="w-4 h-4 text-indigo-600" />}
                        {act.activity_type === 'claim' && <Wrench className="w-4 h-4 text-purple-600" />}
                        {act.activity_type === 'return' && <RotateCcw className="w-4 h-4 text-cyan-600" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                            {act.activity_type}
                          </span>
                          <span className="text-slate-300">•</span>
                          <h4 className="font-bold text-slate-900">{act.title}</h4>
                        </div>
                        <p className="text-[11px] text-slate-500 capitalize mt-0.5">Status: {act.status?.replace('_', ' ')}</p>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-500 whitespace-nowrap font-medium">
                      {new Date(act.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* User Profile Card */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">Account Profile</h3>
              {saveSuccess && <span className="text-xs text-emerald-600 font-bold">Saved!</span>}
            </div>

            {!editingProfile ? (
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Full Name</span>
                  <span className="font-bold text-slate-900 text-sm">{user?.full_name}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Email Address</span>
                  <span className="font-medium text-slate-800">{user?.email}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Phone Number</span>
                  <span className="font-medium text-slate-800">{user?.phone_number || 'Not provided'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Account Role</span>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 mt-0.5">
                    {user?.role}
                  </span>
                </div>
                <button
                  onClick={() => setEditingProfile(true)}
                  className="w-full mt-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 border border-slate-200 transition-colors"
                >
                  Edit Profile
                </button>
              </div>
            ) : (
              <form onSubmit={handleProfileSave} className="space-y-3 text-xs">
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    required
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-xs"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProfile(false)}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
