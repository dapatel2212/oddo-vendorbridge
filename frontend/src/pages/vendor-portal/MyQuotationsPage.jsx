import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuotations } from '../../hooks/useQuotations';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button } from '../../components/ui/Button';
import { formatIndianNumber } from '../../lib/formatters';
import { format } from 'date-fns';
import { Eye, Plus } from 'lucide-react';
import clsx from 'clsx';

export default function MyQuotationsPage() {
  const [filters, setFilters] = useState({ status: '', page: 1 });
  const navigate = useNavigate();
  const { data, isLoading } = useQuotations(filters);

  const columns = [
    {
      header: 'RFQ',
      accessorKey: 'rfq_number',
      cell: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.rfq_number}</p>
          <p className="text-xs text-slate-500 mt-0.5">{row.rfq_title}</p>
        </div>
      )
    },
    {
      header: 'Total Value',
      accessorKey: 'total_amount',
      cell: (row) => (
        <span className="font-bold text-emerald-600 text-base">
          {formatIndianNumber(row.total_amount || 0)}
        </span>
      )
    },
    {
      header: 'Delivery',
      accessorKey: 'delivery_days',
      cell: (row) => row.delivery_days ? `${row.delivery_days} days` : '—'
    },
    {
      header: 'Submitted',
      accessorKey: 'submitted_at',
      cell: (row) => row.submitted_at
        ? format(new Date(row.submitted_at), 'MMM d, yyyy')
        : <span className="text-slate-400 italic">Draft</span>
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: (row) => <StatusBadge status={row.status} />
    },
    {
      header: 'Actions',
      cell: (row) => (
        <Button
          variant="ghost" size="sm"
          onClick={() => navigate(`/rfqs/${row.rfq}`)}
          className="h-8 px-2"
        >
          <Eye className="w-4 h-4 text-slate-500" />
        </Button>
      )
    }
  ];

  const tabs = ['', 'draft', 'submitted', 'selected', 'rejected'];

  return (
    <div>
      <PageHeader
        title="My Quotations"
        description="Track all quotations you have submitted or drafted."
        actions={
          <Button onClick={() => navigate('/rfqs')}>
            <Plus className="w-4 h-4 mr-2" /> Browse Open RFQs
          </Button>
        }
      />

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="p-4 border-b">
          <div className="flex space-x-1 bg-slate-100 p-1 rounded-lg overflow-x-auto">
            {tabs.map(tab => (
              <button
                key={tab}
                onClick={() => setFilters(prev => ({ ...prev, status: tab, page: 1 }))}
                className={clsx(
                  'px-4 py-1.5 text-sm font-medium rounded-md capitalize transition-colors whitespace-nowrap',
                  filters.status === tab
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                {tab || 'All'}
              </button>
            ))}
          </div>
        </div>

        <DataTable
          columns={columns}
          data={data?.results || []}
          isLoading={isLoading}
          emptyMessage="No quotations yet. Browse open RFQs to submit your first quote."
        />

        {data?.count > 10 && (
          <div className="p-4 border-t flex items-center justify-between bg-slate-50 text-sm">
            <span className="text-slate-500">Showing page {filters.page}</span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={!data.previous} onClick={() => setFilters(p => ({ ...p, page: p.page - 1 }))}>Prev</Button>
              <Button variant="secondary" size="sm" disabled={!data.next} onClick={() => setFilters(p => ({ ...p, page: p.page + 1 }))}>Next</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
