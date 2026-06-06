import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button } from '../../components/ui/Button';
import { LoadingPage } from '../../components/ui/LoadingPage';
import { formatIndianNumber } from '../../lib/formatters';
import { format } from 'date-fns';
import { Download, Mail, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const useMyPOs = (filters) => useQuery({
  queryKey: ['myPOs', filters],
  queryFn: async () => {
    const { data } = await api.get('/purchase-orders/', { params: filters });
    return data;
  },
});

const useMyInvoices = (filters) => useQuery({
  queryKey: ['myInvoices', filters],
  queryFn: async () => {
    const { data } = await api.get('/invoices/', { params: filters });
    return data;
  },
});

export default function MyPOsPage() {
  const [activeTab, setActiveTab] = useState('pos');
  const [poFilters, setPoFilters] = useState({ page: 1 });
  const [invFilters, setInvFilters] = useState({ page: 1 });

  const { data: posData, isLoading: posLoading } = useMyPOs(poFilters);
  const { data: invData, isLoading: invLoading } = useMyInvoices(invFilters);

  const handleDownloadPDF = async (invoiceId, invoiceNumber) => {
    try {
      const response = await api.get(`/invoices/${invoiceId}/pdf/`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.parentNode.removeChild(a);
    } catch {
      toast.error('PDF not available yet');
    }
  };

  const poCols = [
    {
      header: 'PO Number',
      accessorKey: 'po_number',
      cell: (row) => <span className="font-mono font-semibold text-slate-900">{row.po_number}</span>
    },
    {
      header: 'RFQ',
      accessorKey: 'rfq_title',
      cell: (row) => <span className="text-sm">{row.rfq_title || '—'}</span>
    },
    {
      header: 'Total Value',
      accessorKey: 'total_amount',
      cell: (row) => <span className="font-bold text-emerald-600">{formatIndianNumber(row.total_amount)}</span>
    },
    {
      header: 'Date Issued',
      accessorKey: 'created_at',
      cell: (row) => row.created_at ? format(new Date(row.created_at), 'MMM d, yyyy') : '—'
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />
    },
  ];

  const invCols = [
    {
      header: 'Invoice Number',
      accessorKey: 'invoice_number',
      cell: (row) => <span className="font-mono font-semibold text-slate-900">{row.invoice_number}</span>
    },
    {
      header: 'Amount',
      accessorKey: 'total_amount',
      cell: (row) => <span className="font-bold text-emerald-600">{formatIndianNumber(row.total_amount)}</span>
    },
    {
      header: 'GST (18%)',
      accessorKey: 'gst_amount',
      cell: (row) => formatIndianNumber(row.gst_amount || 0)
    },
    {
      header: 'Due Date',
      accessorKey: 'due_date',
      cell: (row) => row.due_date
        ? <span className={clsx('font-medium', new Date(row.due_date) < new Date() && row.status !== 'paid' ? 'text-red-600' : 'text-slate-700')}>
            {format(new Date(row.due_date), 'MMM d, yyyy')}
          </span>
        : '—'
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />
    },
    {
      header: 'Actions',
      cell: (row) => (
        <Button
          variant="ghost" size="sm"
          onClick={() => handleDownloadPDF(row.id, row.invoice_number)}
          className="h-8 px-2" title="Download PDF"
        >
          <Download className="w-4 h-4 text-slate-500" />
        </Button>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="My Purchase Orders & Invoices"
        description="Track POs issued to you and download your invoices."
      />

      <div className="flex space-x-1 bg-white border rounded-xl p-1 mb-6 w-fit shadow-sm">
        {[{ id: 'pos', label: '📦 Purchase Orders' }, { id: 'invoices', label: '🧾 Invoices' }].map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={clsx(
              'px-5 py-2 text-sm font-medium rounded-lg transition-colors',
              activeTab === t.id
                ? 'bg-slate-900 text-white shadow'
                : 'text-slate-600 hover:bg-slate-50'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'pos' && (
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <DataTable
            columns={poCols}
            data={posData?.results || []}
            isLoading={posLoading}
            emptyMessage="No purchase orders issued yet."
          />
        </div>
      )}

      {activeTab === 'invoices' && (
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <DataTable
            columns={invCols}
            data={invData?.results || []}
            isLoading={invLoading}
            emptyMessage="No invoices generated yet."
          />
        </div>
      )}
    </div>
  );
}
