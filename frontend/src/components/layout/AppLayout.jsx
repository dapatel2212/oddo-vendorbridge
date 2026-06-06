import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { LayoutDashboard, Users, FileText, Settings, LogOut, Package, Menu, X, Activity, BarChart2, CheckCircle, ShieldCheck } from 'lucide-react';
import clsx from 'clsx';
import NotificationsPanel from './NotificationsPanel';

const Sidebar = ({ isMobileOpen, setIsMobileOpen }) => {
  const { pathname } = useLocation();
  const logout = useAuthStore(state => state.logout);
  const user = useAuthStore(state => state.user);

  const links = user?.role === 'vendor'
    ? [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/rfqs', label: 'Browse RFQs', icon: FileText },
        { to: '/my-quotations', label: 'My Quotations', icon: CheckCircle },
        { to: '/my-pos', label: 'My POs & Invoices', icon: Activity },
      ]
    : [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/rfqs', label: 'RFQs', icon: FileText },
        { to: '/vendors', label: 'Vendors', icon: Users },
        { to: '/approvals', label: 'Approvals', icon: CheckCircle },
        { to: '/activity', label: 'Activity Logs', icon: Activity },
        { to: '/reports', label: 'Reports', icon: BarChart2 },
        ...(user?.role === 'admin' ? [{ to: '/admin/users', label: 'User Management', icon: ShieldCheck }] : []),
      ];

  return (
    <>
      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-20 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <div className={clsx(
        "bg-slate-900 text-slate-300 flex flex-col h-screen fixed left-0 top-0 z-30 w-64 transition-transform duration-300 lg:translate-x-0",
        isMobileOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-xl">
            <Package className="w-6 h-6" />
            VendorBridge
          </div>
          <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setIsMobileOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>
      <nav className="flex-1 py-4">
        {links.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className={clsx(
              "flex items-center gap-3 px-4 py-3 hover:bg-slate-800 hover:text-white transition-colors",
              pathname.startsWith(to) && "bg-slate-800 text-emerald-400 border-r-2 border-emerald-400"
            )}
          >
            <Icon className="w-5 h-5" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="p-4 border-t border-slate-800">
        <div className="mb-4 flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-emerald-900 text-emerald-400 flex items-center justify-center font-bold uppercase">
            {user?.first_name?.[0] || 'U'}
          </div>
          <div className="text-sm truncate">
            <div className="text-white">{user?.first_name} {user?.last_name}</div>
            <div className="text-xs text-slate-500 capitalize">{user?.role}</div>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 px-2 py-2 text-red-400 hover:bg-slate-800 rounded transition-colors"
        >
          <LogOut className="w-5 h-5" />
          Logout
        </button>
      </div>
      </div>
    </>
  );
};

const TopBar = ({ toggleMobile }) => {
  return (
    <header className="h-16 bg-white border-b flex items-center px-4 lg:px-6 sticky top-0 z-10">
      <button 
        onClick={toggleMobile}
        className="lg:hidden p-2 -ml-2 mr-2 text-slate-600 hover:bg-slate-100 rounded-lg"
      >
        <Menu className="w-5 h-5" />
      </button>
      <div className="text-sm text-slate-500 font-medium flex-1">
        VendorBridge ERP
      </div>
      <div className="flex items-center gap-2">
        <NotificationsPanel />
      </div>
    </header>
  );
};

export default function AppLayout({ children }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar isMobileOpen={isMobileOpen} setIsMobileOpen={setIsMobileOpen} />
      <div className="lg:pl-64 flex flex-col min-h-screen transition-all">
        <TopBar toggleMobile={() => setIsMobileOpen(true)} />
        <main className="flex-1 p-4 lg:p-6 max-w-full overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
