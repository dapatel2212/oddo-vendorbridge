import { useParams, useNavigate } from 'react-router-dom';
import { usePO, useGenerateInvoice, useSendInvoiceEmail } from '../../hooks/usePO';
import { PageHeader } from '../../components/ui/PageHeader';
import { LoadingPage } from '../../components/ui/LoadingPage';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { DataTable } from '../../components/ui/DataTable';
import { formatIndianNumber } from '../../lib/formatters';
import { FileText, Printer, Download, Mail, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import api from '../../lib/api';

export default function PODetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const { data: po, isLoading } = usePO(id);
  const { mutate: generateInvoice, isPending: isGenerating } = useGenerateInvoice();
  const { mutate: sendEmail, isPending: isSending } = useSendInvoiceEmail();

  if (isLoading) return <LoadingPage />;
  if (!po) return <div className="p-8">PO not found</div>;

  const handleDownloadPDF = async () => {
    if (!po.invoice?.id) return;
    try {
      const response = await api.get(`/invoices/${po.invoice.id}/pdf/`, {
        responseType: 'blob'
      });
      // Check if it's a real PDF or dummy fallback
      const text = await response.data.text();
      if (text.includes('Fallback dummy PDF')) {
        toast('PDF engine not available on this server — using print instead', { icon: '🖨️' });
        window.print();
        return;
      }
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${po.invoice.invoice_number}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      toast('Using print instead of PDF download', { icon: '🖨️' });
      window.print();
    }
  };

  const handleSendEmail = () => {
    if (!po.invoice?.id) return;
    sendEmail(po.invoice.id, {
      onSuccess: () => toast.success('Invoice emailed to vendor!'),
      onError: () => toast.error('Failed to send email')
    });
  };

  const itemCols = [
    { header: 'Item Description', accessorKey: 'item_name' },
    { header: 'Qty', accessorKey: 'quantity', cell: (row) => `${row.quantity} ${row.unit_of_measure}` },
    { header: 'Unit Price', accessorKey: 'unit_price', cell: (row) => formatIndianNumber(row.unit_price) },
    { header: 'Total', accessorKey: 'total_price', cell: (row) => <span className="font-semibold">{formatIndianNumber(row.quantity * row.unit_price)}</span> },
  ];

  return (
    <div className="max-w-5xl mx-auto pb-12 print:max-w-full print:p-0">
      {/* Non-printable header actions */}
      <div className="mb-6 print:hidden flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="text-slate-500 -ml-3 mb-2">
            ← Back
          </Button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">Purchase Order</h1>
            <StatusBadge status={po.status} />
          </div>
        </div>
        <div className="flex gap-2">
          {!po.invoice && (
            <Button onClick={() => generateInvoice(po.id)} isLoading={isGenerating} className="bg-blue-600 hover:bg-blue-700">
              <FileText className="w-4 h-4 mr-2" /> Generate Invoice
            </Button>
          )}
          {po.invoice && (
            <>
              <Button variant="secondary" onClick={() => window.print()}>
                <Printer className="w-4 h-4 mr-2" /> Print
              </Button>
              <Button variant="secondary" onClick={handleDownloadPDF}>
                <Download className="w-4 h-4 mr-2" /> PDF
              </Button>
              <Button onClick={handleSendEmail} isLoading={isSending} className="bg-emerald-600 hover:bg-emerald-700">
                <Mail className="w-4 h-4 mr-2" /> Send via Email
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Printable PO Document */}
      <div className="bg-white p-8 md:p-12 rounded-xl shadow-sm border print:shadow-none print:border-none print:p-0">
        <div className="flex justify-between items-start mb-12 pb-8 border-b">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 mb-1">PURCHASE ORDER</h2>
            <p className="text-slate-500 text-lg">{po.po_number}</p>
          </div>
          <div className="text-right">
            <h3 className="font-bold text-slate-900 text-xl">VendorBridge ERP</h3>
            <p className="text-slate-500 text-sm mt-1">123 Tech Park, Phase 2<br/>Bangalore, KA 560100</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-12 mb-12">
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Vendor (Bill To)</h4>
            <p className="font-bold text-slate-900 text-lg mb-1">{po.vendor_name}</p>
            <p className="text-slate-600 text-sm whitespace-pre-wrap">{po.vendor_address || 'Address not provided'}</p>
          </div>
          <div className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-slate-400 uppercase text-xs font-semibold mb-1">Date Issued</p>
              <p className="font-medium text-slate-900">{format(new Date(po.created_at), 'MMM dd, yyyy')}</p>
            </div>
            <div>
              <p className="text-slate-400 uppercase text-xs font-semibold mb-1">Approval Ref</p>
              <p className="font-medium text-slate-900">#APP-{po.approval}</p>
            </div>
            {po.invoice && (
              <div className="col-span-2 p-3 bg-emerald-50 border border-emerald-100 rounded-lg mt-2">
                <p className="text-emerald-600 text-xs font-semibold uppercase mb-1">Linked Invoice Generated</p>
                <div className="flex items-center justify-between">
                  <p className="font-bold text-emerald-800">{po.invoice.invoice_number}</p>
                  <StatusBadge status={po.invoice.status} className="bg-emerald-200 text-emerald-800" />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mb-8">
          <DataTable columns={itemCols} data={po.items} />
        </div>

        <div className="flex justify-end pt-4">
          <div className="w-72">
            <div className="flex justify-between py-2 text-sm text-slate-600">
              <span>Subtotal</span>
              <span>{formatIndianNumber(po.total_amount)}</span>
            </div>
            <div className="flex justify-between py-2 text-sm text-slate-600 border-b">
              <span>GST (18%)</span>
              <span>{formatIndianNumber(po.total_amount * 0.18)}</span>
            </div>
            <div className="flex justify-between py-3 text-lg font-bold text-slate-900">
              <span>Grand Total</span>
              <span>{formatIndianNumber(po.total_amount * 1.18)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
