import { useState } from 'react';
import { useDashboardStats } from '../../hooks/useDashboard';
import { useSpendByCategory, useTopVendors, useMonthlyTrend } from '../../hooks/useReports';
import { PageHeader } from '../../components/ui/PageHeader';
import { LoadingPage } from '../../components/ui/LoadingPage';
import { DataTable } from '../../components/ui/DataTable';
import { formatIndianNumber } from '../../lib/formatters';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Download } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export default function ReportsPage() {
  const [year, setYear] = useState(new Date().getFullYear());
  
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: spendData, isLoading: spendLoading } = useSpendByCategory();
  const { data: vendorsData, isLoading: vendorsLoading } = useTopVendors();
  const { data: trendData, isLoading: trendLoading } = useMonthlyTrend(year);

  if (statsLoading || spendLoading || vendorsLoading || trendLoading) return <LoadingPage />;

  const handleExport = () => {
    // Caveman CSV export
    let csv = 'Month,Total Spend\n';
    trendData?.forEach(row => { csv += `${row.month},${row.total}\n`; });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spend_report_${year}.csv`;
    a.click();
  };

  const vendorCols = [
    { header: 'Vendor Name', accessorKey: 'company_name', cell: (row) => <span className="font-semibold text-slate-900">{row.company_name}</span> },
    { header: 'Total Spend', accessorKey: 'total_spend', cell: (row) => <span className="text-emerald-600 font-medium">{formatIndianNumber(row.total_spend)}</span> },
    { header: 'Vendor ID', accessorKey: 'vendor_id', cell: (row) => <span className="text-slate-400 text-xs font-mono">#{row.vendor_id}</span> },
  ];

  return (
    <div className="max-w-7xl mx-auto pb-12">
      <PageHeader 
        title="Analytics & Reports" 
        description="Deep dive into procurement spending and vendor performance."
        actions={
          <Button variant="secondary" onClick={handleExport}>
            <Download className="w-4 h-4 mr-2" /> Export CSV
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Spend Trend */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-semibold text-slate-900">Monthly Spend Trend</h3>
            <select value={year} onChange={(e) => setYear(e.target.value)} className="text-sm border-slate-300 rounded-md">
              <option value="2024">2024</option>
              <option value="2025">2025</option>
              <option value="2026">2026</option>
            </select>
          </div>
          <div className="w-full" style={{ height: 320 }}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={trendData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(val) => `₹${val/100000}L`} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => formatIndianNumber(value)} cursor={{fill: '#f1f5f9'}} />
                <Bar dataKey="total" fill="#059669" radius={[4, 4, 0, 0]} name="Total Spend" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Distribution */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="font-semibold text-slate-900 mb-6">Spend by Category</h3>
          <div className="w-full" style={{ height: 320 }}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={spendData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tickFormatter={(val) => `₹${val/100000}L`} axisLine={false} tickLine={false} />
                <YAxis dataKey="category_display" type="category" width={130} axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => formatIndianNumber(value)} cursor={{fill: '#f1f5f9'}} />
                <Bar dataKey="total" fill="#6366f1" radius={[0, 4, 4, 0]} name="Category Spend" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="p-6 border-b">
          <h3 className="font-semibold text-slate-900">Top Vendors by Spend</h3>
        </div>
        <DataTable columns={vendorCols} data={vendorsData} />
      </div>
    </div>
  );
}
