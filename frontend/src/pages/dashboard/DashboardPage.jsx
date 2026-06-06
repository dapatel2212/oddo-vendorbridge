import { useAuthStore } from '../../store/authStore';
import { useDashboardStats } from '../../hooks/useDashboard';
import { formatIndianNumber } from '../../lib/formatters';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Plus, FileText, CheckCircle, CreditCard, Activity } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const StatCard = ({ title, value, icon: Icon, color, isLoading }) => (
  <div className="bg-white rounded-xl border p-6 shadow-sm">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
        {isLoading ? (
          <div className="h-8 w-24 bg-slate-200 animate-pulse rounded"></div>
        ) : (
          <h3 className="text-3xl font-bold text-slate-900">{value}</h3>
        )}
      </div>
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
    </div>
  </div>
);

export default function DashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const isVendor = user?.role === 'vendor';
  const { data: stats, isLoading } = useDashboardStats();

  if (isVendor) {
    const myQuotes = stats?.my_quotations || 0;
    const myPOs = stats?.my_pos || 0;
    const myInvoices = stats?.my_invoices || 0;

    return (
      <div>
        <PageHeader
          title={`Welcome, ${user?.first_name}!`}
          description="Vendor Portal — Track your quotations, POs and invoices."
          actions={
            <Button onClick={() => navigate('/rfqs')}>
              <Plus className="w-4 h-4 mr-2" /> Browse Open RFQs
            </Button>
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatCard title="My Quotations" value={myQuotes} icon={FileText} color="bg-blue-100 text-blue-600" isLoading={isLoading} />
          <StatCard title="Purchase Orders" value={myPOs} icon={CheckCircle} color="bg-amber-100 text-amber-600" isLoading={isLoading} />
          <StatCard title="Invoices" value={myInvoices} icon={CreditCard} color="bg-emerald-100 text-emerald-600" isLoading={isLoading} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <h3 className="font-semibold text-slate-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              {[
                { label: 'Browse Open RFQs', sub: 'Find and respond to procurement requests', to: '/rfqs', btn: 'Browse' },
                { label: 'My Quotations', sub: 'Track your submitted quotes', to: '/my-quotations', btn: 'View' },
                { label: 'My POs & Invoices', sub: 'Download invoices and track payments', to: '/my-pos', btn: 'View' },
              ].map(item => (
                <div key={item.to} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border">
                  <div>
                    <h4 className="font-medium text-slate-900">{item.label}</h4>
                    <p className="text-sm text-slate-500">{item.sub}</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => navigate(item.to)}>{item.btn}</Button>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-xl p-6 text-white shadow-sm">
            <h3 className="font-semibold text-xl mb-2">How it works</h3>
            <ol className="space-y-3 text-sm text-emerald-50">
              <li className="flex gap-3"><span className="bg-white/20 rounded-full w-6 h-6 flex items-center justify-center font-bold shrink-0">1</span>Browse open RFQs and click "Submit Quotation"</li>
              <li className="flex gap-3"><span className="bg-white/20 rounded-full w-6 h-6 flex items-center justify-center font-bold shrink-0">2</span>Fill in your unit prices and delivery timeline</li>
              <li className="flex gap-3"><span className="bg-white/20 rounded-full w-6 h-6 flex items-center justify-center font-bold shrink-0">3</span>Wait for the procurement officer to compare and select</li>
              <li className="flex gap-3"><span className="bg-white/20 rounded-full w-6 h-6 flex items-center justify-center font-bold shrink-0">4</span>If approved, a PO is issued and invoice is generated</li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  // Officer / Admin Dashboard
  const activityCols = [
    { header: 'Action', accessorKey: 'action_display', cell: (row) => <span className="font-medium">{row.action_display}</span> },
    { header: 'Entity', accessorKey: 'entity_type_display' },
    { header: 'Details', accessorKey: 'description', cell: (row) => <span className="text-xs text-slate-500">{row.description}</span> },
    { header: 'User', accessorKey: 'user_name' },
    { header: 'Time', accessorKey: 'timestamp', cell: (row) => format(new Date(row.timestamp), 'MMM d, h:mm a') },
  ];

  return (
    <div>
      <PageHeader 
        title="Dashboard overview" 
        description="Monitor your procurement workflows and spend at a glance."
        actions={
          <>
            <Button variant="secondary" className="bg-white shadow-sm" onClick={() => navigate('/vendors')}>Add Vendor</Button>
            <Button className="shadow-sm" onClick={() => navigate('/rfqs/create')}>
              <Plus className="w-4 h-4 mr-2" />
              New RFQ
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard 
          title="Active RFQs" 
          value={stats?.active_rfqs || 0} 
          icon={FileText} 
          color="bg-blue-100 text-blue-600" 
          isLoading={isLoading} 
        />
        <StatCard 
          title="Pending Approvals" 
          value={stats?.pending_approvals || 0} 
          icon={CheckCircle} 
          color="bg-amber-100 text-amber-600" 
          isLoading={isLoading} 
        />
        <StatCard 
          title="Spend This Month" 
          value={formatIndianNumber(stats?.spend_this_month || 0)} 
          icon={CreditCard} 
          color="bg-emerald-100 text-emerald-600" 
          isLoading={isLoading} 
        />
        <StatCard 
          title="Recent Activity" 
          value={stats?.recent_activity?.length || 0} 
          icon={Activity} 
          color="bg-purple-100 text-purple-600" 
          isLoading={isLoading} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent System Activity</h3>
          <DataTable 
            columns={activityCols} 
            data={stats?.recent_activity || []} 
            isLoading={isLoading}
            emptyMessage="No recent activity found."
          />
        </div>
        
        <div>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Quick Actions</h3>
          <div className="bg-white rounded-xl border p-6 shadow-sm">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border">
                <div>
                  <h4 className="font-medium text-slate-900">Review Pending Approvals</h4>
                  <p className="text-sm text-slate-500">You have {stats?.pending_approvals || 0} quotes awaiting decision.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => navigate('/approvals')}>Review</Button>
              </div>
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border">
                <div>
                  <h4 className="font-medium text-slate-900">View Spend Reports</h4>
                  <p className="text-sm text-slate-500">Analyze procurement spend by category.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => navigate('/reports')}>View Reports</Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
