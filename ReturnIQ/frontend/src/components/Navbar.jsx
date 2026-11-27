import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  ShieldCheck, 
  LogOut, 
  User, 
  Layers, 
  ShieldAlert, 
  Cpu, 
  Package, 
  Wrench, 
  ClipboardList, 
  RotateCcw, 
  Gavel, 
  Menu, 
  X 
} from 'lucide-react';

export const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
            <ShieldAlert className="w-3 h-3 text-amber-600" /> Admin
          </span>
        );
      case 'company_staff':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
            <Cpu className="w-3 h-3 text-purple-600" /> Staff
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
            <User className="w-3 h-3 text-emerald-600" /> Customer
          </span>
        );
    }
  };

  const isNavActive = (path) => location.pathname === path;

  return (
    <nav className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Navigation Links */}
          <div className="flex items-center gap-6 lg:gap-8">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20 group-hover:bg-indigo-700 transition-colors">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xl font-black tracking-tight text-slate-900 flex items-center gap-0.5">
                  Return<span className="text-indigo-600">IQ</span>
                </span>
                <span className="block text-[9px] text-slate-500 font-semibold -mt-1 tracking-wider uppercase">
                  Warranty Vault
                </span>
              </div>
            </Link>

            {isAuthenticated && (
              <div className="hidden md:flex items-center gap-1 text-xs font-medium">
                {user?.role === 'customer' && (
                  <>
                    <Link
                      to="/customer/dashboard"
                      className={`px-3 py-1.5 rounded-lg transition-colors ${
                        isNavActive('/customer/dashboard')
                          ? 'bg-slate-100 text-slate-900 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      Dashboard
                    </Link>
                    <Link
                      to="/my-products"
                      className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                        isNavActive('/my-products')
                          ? 'bg-slate-100 text-slate-900 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <Package className="w-3.5 h-3.5 text-indigo-600" />
                      <span>My Products</span>
                    </Link>
                    <Link
                      to="/claims"
                      className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                        isNavActive('/claims')
                          ? 'bg-slate-100 text-slate-900 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <ClipboardList className="w-3.5 h-3.5 text-blue-600" />
                      <span>Warranty Claims</span>
                    </Link>
                    <Link
                      to="/returns"
                      className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                        isNavActive('/returns') || isNavActive('/request-return')
                          ? 'bg-slate-100 text-slate-900 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Returns</span>
                    </Link>
                    <Link
                      to="/submit-claim"
                      className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                        isNavActive('/submit-claim')
                          ? 'bg-slate-100 text-slate-900 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <Wrench className="w-3.5 h-3.5 text-amber-600" />
                      <span>File Claim</span>
                    </Link>
                  </>
                )}

                {(user?.role === 'company_staff' || user?.role === 'admin') && (
                  <>
                    <Link
                      to={user?.role === 'admin' ? '/admin/dashboard' : '/staff/dashboard'}
                      className={`px-3 py-1.5 rounded-lg transition-colors ${
                        isNavActive('/admin/dashboard') || isNavActive('/staff/dashboard')
                          ? 'bg-slate-100 text-slate-900 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      Dashboard
                    </Link>
                    <Link
                      to="/catalogue-management"
                      className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                        isNavActive('/catalogue-management')
                          ? 'bg-slate-100 text-slate-900 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Registrations & Catalogue</span>
                    </Link>
                    <Link
                      to="/claims-management"
                      className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                        isNavActive('/claims-management')
                          ? 'bg-slate-100 text-slate-900 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <Wrench className="w-3.5 h-3.5 text-purple-600" />
                      <span>Claims</span>
                    </Link>
                    <Link
                      to="/returns-management"
                      className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                        isNavActive('/returns-management')
                          ? 'bg-slate-100 text-slate-900 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Returns</span>
                    </Link>
                    {user?.role === 'admin' && (
                      <Link
                        to="/dispute-management"
                        className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                          isNavActive('/dispute-management')
                            ? 'bg-slate-100 text-slate-900 font-semibold'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        <Gavel className="w-3.5 h-3.5 text-amber-600" />
                        <span>Arbitration</span>
                      </Link>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right Navigation */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-2.5 pr-2 sm:pr-3 border-r border-slate-200">
                  <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 text-xs font-bold">
                    {user?.full_name ? user.full_name[0].toUpperCase() : 'U'}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-xs font-semibold text-slate-800 truncate max-w-[140px]">{user?.full_name}</p>
                    <div className="mt-0.5">{getRoleBadge(user?.role)}</div>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-rose-600 bg-slate-100 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5 text-slate-500" />
                  <span className="hidden sm:inline">Logout</span>
                </button>

                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="md:hidden p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200"
                  aria-label="Toggle navigation menu"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/login"
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 px-3.5 py-1.5 rounded-lg shadow-sm shadow-indigo-600/20 transition-all"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && isAuthenticated && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-1 shadow-md">
          {user?.role === 'customer' && (
            <>
              <Link
                to="/customer/dashboard"
                className={`block px-3 py-2 rounded-lg text-xs font-medium ${
                  isNavActive('/customer/dashboard') ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600'
                }`}
              >
                Dashboard
              </Link>
              <Link
                to="/my-products"
                className={`block px-3 py-2 rounded-lg text-xs font-medium ${
                  isNavActive('/my-products') ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600'
                }`}
              >
                My Products
              </Link>
              <Link
                to="/claims"
                className={`block px-3 py-2 rounded-lg text-xs font-medium ${
                  isNavActive('/claims') ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600'
                }`}
              >
                Warranty Claims
              </Link>
              <Link
                to="/returns"
                className={`block px-3 py-2 rounded-lg text-xs font-medium ${
                  isNavActive('/returns') ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600'
                }`}
              >
                Returns & Refunds
              </Link>
              <Link
                to="/submit-claim"
                className={`block px-3 py-2 rounded-lg text-xs font-medium ${
                  isNavActive('/submit-claim') ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600'
                }`}
              >
                File Claim
              </Link>
            </>
          )}

          {(user?.role === 'company_staff' || user?.role === 'admin') && (
            <>
              <Link
                to={user?.role === 'admin' ? '/admin/dashboard' : '/staff/dashboard'}
                className={`block px-3 py-2 rounded-lg text-xs font-medium ${
                  isNavActive('/admin/dashboard') || isNavActive('/staff/dashboard')
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-600'
                }`}
              >
                Dashboard
              </Link>
              <Link
                to="/catalogue-management"
                className={`block px-3 py-2 rounded-lg text-xs font-medium ${
                  isNavActive('/catalogue-management') ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600'
                }`}
              >
                Registrations & Catalogue
              </Link>
              <Link
                to="/claims-management"
                className={`block px-3 py-2 rounded-lg text-xs font-medium ${
                  isNavActive('/claims-management') ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600'
                }`}
              >
                Claims Adjudication
              </Link>
              <Link
                to="/returns-management"
                className={`block px-3 py-2 rounded-lg text-xs font-medium ${
                  isNavActive('/returns-management') ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600'
                }`}
              >
                Returns Management
              </Link>
              {user?.role === 'admin' && (
                <Link
                  to="/dispute-management"
                  className={`block px-3 py-2 rounded-lg text-xs font-medium ${
                    isNavActive('/dispute-management') ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600'
                  }`}
                >
                  Dispute Arbitration
                </Link>
              )}
            </>
          )}
        </div>
      )}
    </nav>
  );
};
