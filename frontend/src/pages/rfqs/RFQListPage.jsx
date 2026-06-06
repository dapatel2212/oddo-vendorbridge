import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useRFQs, useSendRFQ } from '../../hooks/useRFQs';
import { useAuthStore } from '../../store/authStore';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Plus, Eye, Send, BarChart2 } from 'lucide-react';
import clsx from 'clsx';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function RFQListPage() {
  const [filters, setFilters] = useState({ status: '', page: 1 });
  const navigate = useNavigate();
  const user = useAuthStore(state => state.user);
  const isVendor = user?.role === 'vendor';

  const { data, isLoading } = useRFQs(filters);
  const { mutate: sendRFQ } = useSendRFQ();

  const handleStatusTab = (status) => {
    setFilters(prev => ({ ...prev, status, page: 1 }));
  };

  const onSend = (id) => {
    sendRFQ(id, {
      onSuccess: () => toast.success('RFQ sent to vendors'),
      onError: () => toast.error('Failed to send RFQ')
    });
  };

  const columns = [
    { 
      header: 'RFQ details', 
      accessorKey: 'rfq_number',
      cell: (row) => (
        <div>
          <Link to={`/rfqs/${row.id}`} className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline">
            {row.rfq_number}
          </Link>
          <p className="text-sm text-slate-900 mt-0.5">{row.title}</p>
        </div>
      )
    },
    { 
      header: 'Category', 
      accessorKey: 'category_display',
      cell: (row) => <span className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded border">{row.category_display}</span>
    },
    { 
      header: 'Status', 
      accessorKey: 'status',
      cell: (row) => <StatusBadge status={row.status} />
    },
    { 
      header: 'Deadline', 
      accessorKey: 'deadline',
      cell: (row) => format(new Date(row.deadline), 'MMM d, yyyy')
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => navigate(`/rfqs/${row.id}`)} className="h-8 px-2" title="View Details">
            <Eye className="w-4 h-4 text-slate-500" />
          </Button>
          {!isVendor && row.status === 'draft' && (
            <Button variant="ghost" size="sm" onClick={() => onSend(row.id)} className="h-8 px-2" title="Send to Vendors">
              <Send className="w-4 h-4 text-blue-500" />
            </Button>
          )}
          {!isVendor && row.status === 'closed' && (
            <Button variant="ghost" size="sm" onClick={() => navigate(`/rfqs/${row.id}/compare`)} className="h-8 px-2" title="Compare Quotations">
              <BarChart2 className="w-4 h-4 text-purple-500" />
            </Button>
          )}
          {isVendor && row.status === 'published' && (
            <Button size="sm" onClick={() => navigate(`/quotations/submit/${row.id}`)} className="h-8 px-3 text-xs bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border border-emerald-200">
              Submit Quote
            </Button>
          )}
        </div>
      )
    }
  ];

  const statuses = isVendor 
    ? ['', 'published', 'closed'] 
    : ['', 'draft', 'published', 'closed'];

  return (
    <div>
      <PageHeader 
        title="Requests for Quotation" 
        description={isVendor ? "Browse and respond to RFQs." : "Manage your procurement requests."}
        actions={
          !isVendor && (
            <Button onClick={() => navigate('/rfqs/create')}>
              <Plus className="w-4 h-4 mr-2" />
              New RFQ
            </Button>
          )
        }
      />

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="p-4 border-b flex items-center justify-between">
          <div className="flex space-x-1 bg-slate-100 p-1 rounded-lg overflow-x-auto">
            {statuses.map(status => (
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
