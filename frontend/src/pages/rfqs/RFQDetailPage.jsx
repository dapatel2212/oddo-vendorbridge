import { useParams, useNavigate } from 'react-router-dom';
import { useRFQ, useSendRFQ } from '../../hooks/useRFQs';
import { useAuthStore } from '../../store/authStore';
import { PageHeader } from '../../components/ui/PageHeader';
import { LoadingPage } from '../../components/ui/LoadingPage';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Send, BarChart2, PackageX, Edit2 } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export default function RFQDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore(state => state.user);
  const isVendor = user?.role === 'vendor';
  const queryClient = useQueryClient();

  const { data: rfq, isLoading } = useRFQ(id);
  const { mutate: sendRFQ, isPending: isSending } = useSendRFQ();

  const closeRFQ = useMutation({
    mutationFn: async () => {
      const { data } = await api.post(`/rfqs/${id}/close/`);
      return data;
    },
    onSuccess: () => {
      toast.success('RFQ closed successfully');
      queryClient.invalidateQueries({ queryKey: ['rfqs', id] });
    }
  });

  if (isLoading) return <LoadingPage />;
  if (!rfq) return <div className="p-8 text-center text-slate-500">RFQ not found.</div>;

  const itemCols = [
    { header: 'Item Name', accessorKey: 'item_name', cell: (row) => <span className="font-medium text-slate-900">{row.item_name}</span> },
    { header: 'Description', accessorKey: 'description' },
    { header: 'Quantity', accessorKey: 'quantity', cell: (row) => `${row.quantity}${row.unit ? ' ' + row.unit : ''}` },
    { header: 'Est. Price', accessorKey: 'target_price', cell: (row) => row.target_price ? `₹${row.target_price}` : '-' },
  ];

  return (
    <div className="max-w-5xl mx-auto pb-12">
      <div className="mb-6">
        <Button variant="ghost" size="sm" onClick={() => navigate('/rfqs')} className="text-slate-500 -ml-3 mb-2 hover:bg-slate-200">
          ← Back to RFQs
        </Button>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-slate-900">{rfq.title}</h1>
              <StatusBadge status={rfq.status} />
            </div>
            <p className="text-sm text-slate-500 font-mono">{rfq.rfq_number}</p>
          </div>
          
          <div className="flex gap-2">
            {!isVendor && rfq.status === 'draft' && (
              <Button onClick={() => sendRFQ(rfq.id)} isLoading={isSending}>
                <Send className="w-4 h-4 mr-2" /> Publish & Send
              </Button>
            )}
            {!isVendor && rfq.status === 'published' && (
              <Button onClick={() => closeRFQ.mutate()} isLoading={closeRFQ.isPending} variant="danger">
                <PackageX className="w-4 h-4 mr-2" /> Close RFQ
              </Button>
            )}
            {!isVendor && (rfq.status === 'published' || rfq.status === 'closed') && (
              <Button onClick={() => navigate(`/rfqs/${rfq.id}/compare`)} className="bg-purple-600 hover:bg-purple-700 text-white">
                <BarChart2 className="w-4 h-4 mr-2" /> Compare Quotes
              </Button>
            )}
            {isVendor && rfq.status === 'published' && (
              <Button onClick={() => navigate(`/quotations/submit/${rfq.id}`)}>
                <Edit2 className="w-4 h-4 mr-2" /> Submit Quotation
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-5 rounded-xl border shadow-sm md:col-span-2">
          <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-3">Details</h3>
          <p className="text-slate-700 whitespace-pre-wrap">{rfq.description || 'No description provided.'}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border shadow-sm space-y-4">
          <div>
            <p className="text-xs text-slate-500 uppercase font-semibold">Category</p>
            <p className="font-medium text-slate-900">{rfq.category_display}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase font-semibold">Deadline</p>
            <p className="font-medium text-red-600">{format(new Date(rfq.deadline), 'MMM d, yyyy h:mm a')}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase font-semibold">Created By</p>
            <p className="font-medium text-slate-900">{rfq.created_by_name}</p>
          </div>
        </div>
      </div>

      <div className="mb-8">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Line Items ({rfq.items?.length || 0})</h3>
        <DataTable columns={itemCols} data={rfq.items || []} />
      </div>

      {!isVendor && (
        <div>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Invited Vendors ({rfq.assigned_vendors?.length || rfq.vendors?.length || 0})</h3>
          <div className="flex flex-wrap gap-2">
            {(rfq.assigned_vendors || rfq.vendors || []).map(v => (
              <div key={v.id} className="bg-white border border-slate-200 shadow-sm rounded-lg px-4 py-2 flex items-center gap-3">
                <span className="font-medium text-slate-700 text-sm">{v.company_name}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
