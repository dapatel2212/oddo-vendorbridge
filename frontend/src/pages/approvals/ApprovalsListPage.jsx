import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApprovals } from '../../hooks/useApprovals';
import { useAuthStore } from '../../store/authStore';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ArrowRight } from 'lucide-react';
import { formatIndianNumber } from '../../lib/formatters';
import clsx from 'clsx';
import { format } from 'date-fns';

export default function ApprovalsListPage() {
  const [filters, setFilters] = useState({ status: '', page: 1 });
  const navigate = useNavigate();
  const user = useAuthStore(state => state.user);

  const { data, isLoading } = useApprovals(filters);

  const handleStatusTab = (status) => {
    setFilters(prev => ({ ...prev, status, page: 1 }));
  };

  const columns = [
    { 
      header: 'RFQ details', 
      accessorKey: 'rfq_number',
      cell: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.quotation.rfq_number}</p>
          <p className="text-sm text-slate-500 mt-0.5">{row.quotation.rfq_title}</p>
        </div>
      )
    },
    { 
      header: 'Vendor', 
      accessorKey: 'vendor_name',
      cell: (row) => <span className="font-medium text-slate-700">{row.quotation.vendor_name}</span>
    },
    { 
      header: 'Value', 
      accessorKey: 'total_amount',
      cell: (row) => <span className="font-semibold text-emerald-600">{formatIndianNumber(row.quotation.total_amount)}</span>
    },
    { 
      header: 'Status', 
      accessorKey: 'status',
      cell: (row) => <StatusBadge status={row.status} />
    },
    { 
      header: 'Requested On', 
      accessorKey: 'created_at',
      cell: (row) => format(new Date(row.created_at), 'MMM d, yyyy')
    },
    {
      header: 'Actions',
      cell: (row) => (
        <Button variant="ghost" size="sm" onClick={() => navigate(`/approvals/${row.id}`)}>
          Review <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      )
    }
  ];

  return (
    <div>
      <PageHeader 
        title="Pending Approvals" 
        description="Review and approve quotations to generate Purchase Orders."
      />

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="p-4 border-b flex items-center justify-between">
          <div className="flex space-x-1 bg-slate-100 p-1 rounded-lg overflow-x-auto">
            {['', 'pending', 'approved', 'rejected'].map(status => (
              <button
                key={status}
                onClick={() => handleStatusTab(status)}
                className={clsx(
                  "px-4 py-1.5 text-sm font-medium rounded-md capitalize transition-colors whitespace-nowrap",
                  filters.status === status 
                    ? "bg-white text-slate-900 shadow-sm" 
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {status || 'All'}
              </button>
            ))}
          </div>
        </div>

        <DataTable 
          columns={columns} 
          data={data?.results || []} 
          isLoading={isLoading} 
          emptyMessage="No approvals matching your criteria."
        />
        
        {data?.count > 10 && (
          <div className="p-4 border-t flex items-center justify-between bg-slate-50 text-sm">
            <span className="text-slate-500">
              Showing page {filters.page} of {Math.ceil(data.count / 10)}
            </span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={!data.previous} onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}>Previous</Button>
              <Button variant="secondary" size="sm" disabled={!data.next} onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}>Next</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
