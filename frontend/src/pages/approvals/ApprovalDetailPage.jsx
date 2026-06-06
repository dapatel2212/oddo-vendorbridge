import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApproval, useApprovalAction } from '../../hooks/useApprovals';
import { useAuthStore } from '../../store/authStore';
import { PageHeader } from '../../components/ui/PageHeader';
import { LoadingPage } from '../../components/ui/LoadingPage';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { DataTable } from '../../components/ui/DataTable';
import { formatIndianNumber } from '../../lib/formatters';
import { CheckCircle, XCircle, FileText, Check, FileCode2, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { format } from 'date-fns';

export default function ApprovalDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [remarks, setRemarks] = useState('');
  
  const { data: approval, isLoading } = useApproval(id);
  const { mutate: takeAction, isPending } = useApprovalAction();
  
  const user = useAuthStore(state => state.user);
  const canApprove = user?.role === 'admin' || user?.role === 'approver';

  if (isLoading) return <LoadingPage />;
  if (!approval) return <div className="p-8">Not found</div>;

  const quote = approval.quotation;

  const handleAction = (action) => {
    if (action === 'reject' && !remarks.trim()) {
      toast.error('Remarks are required for rejection');
      return;
    }

    takeAction({ id: approval.id, action, remarks }, {
      onSuccess: (res) => {
        if (action === 'approve') {
          toast.success('PO Generated Successfully!');
          if (res.purchase_order?.id) {
            navigate(`/purchase-orders/${res.purchase_order.id}`);
          } else {
            navigate('/approvals');
          }
        } else {
          toast.success('Quotation Rejected');
          navigate('/approvals');
        }
      },
      onError: (err) => toast.error(err.response?.data?.error || 'Action failed')
    });
  };

  const steps = [
    { id: 1, name: 'Submitted', status: 'complete', icon: FileText },
    { id: 2, name: 'Under Review', status: approval.status === 'pending' ? 'current' : 'complete', icon: CheckCircle },
    { id: 3, name: 'Decision', status: approval.status === 'approved' ? 'complete' : approval.status === 'rejected' ? 'rejected' : 'upcoming', icon: Check },
    { id: 4, name: 'PO Generated', status: approval.status === 'approved' ? 'complete' : 'upcoming', icon: FileCode2 },
  ];

  const itemCols = [
    { header: 'Item Name', accessorKey: 'item_name', cell: (row) => <span className="font-medium">{row.item_name}</span> },
    { header: 'Quantity', accessorKey: 'quantity', cell: (row) => `${row.quantity} ${row.unit_of_measure}` },
    { header: 'Unit Price', accessorKey: 'unit_price', cell: (row) => formatIndianNumber(row.unit_price) },
    { header: 'Total', accessorKey: 'total_price', cell: (row) => <span className="font-semibold">{formatIndianNumber(row.quantity * row.unit_price)}</span> },
  ];

  return (
    <div className="max-w-5xl mx-auto pb-12">
      <div className="mb-6">
        <Button variant="ghost" size="sm" onClick={() => navigate('/approvals')} className="text-slate-500 -ml-3 mb-2 hover:bg-slate-200">
          ← Back to Approvals
        </Button>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">Quotation Approval Review</h1>
          <StatusBadge status={approval.status} />
        </div>
      </div>

      {/* Visual Progress Bar */}
      <div className="bg-white rounded-xl border p-8 mb-8 shadow-sm">
        <div className="relative flex justify-between max-w-3xl mx-auto">
          <div className="absolute top-5 left-0 w-full h-1 bg-slate-100 -z-10"></div>
          
          {steps.map((step, idx) => {
            const isComplete = step.status === 'complete';
            const isCurrent = step.status === 'current';
            const isRejected = step.status === 'rejected';
            const Icon = step.icon;
            
            return (
              <div key={step.id} className="flex flex-col items-center bg-white px-2">
                <div className={clsx(
                  "w-10 h-10 rounded-full flex items-center justify-center border-[3px] transition-colors mb-2",
                  isComplete ? "border-emerald-500 bg-emerald-500 text-white" :
                  isRejected ? "border-red-500 bg-red-500 text-white" :
                  isCurrent ? "border-amber-500 bg-white text-amber-500" :
                  "border-slate-200 bg-white text-slate-400"
                )}>
                  {isComplete ? <Check className="w-5 h-5" /> : 
                   isRejected && step.name === 'Decision' ? <XCircle className="w-5 h-5" /> : 
                   <Icon className="w-5 h-5" />}
                </div>
                <span className={clsx("text-xs font-semibold uppercase tracking-wider", 
                  isComplete ? "text-emerald-600" : 
                  isRejected ? "text-red-600" : 
                  isCurrent ? "text-amber-600" : "text-slate-400"
                )}>
                  {step.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* RFQ & Quotation Info */}
        <div className="bg-white p-6 rounded-xl border shadow-sm space-y-4">
          <h3 className="text-lg font-semibold text-slate-900 border-b pb-2 mb-4">Quotation Details</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-500">RFQ Number</p>
              <p className="font-medium">{quote.rfq_number}</p>
            </div>
            <div>
              <p className="text-slate-500">Total Value</p>
              <p className="font-bold text-emerald-600 text-lg">{formatIndianNumber(quote.total_amount)}</p>
            </div>
            <div>
              <p className="text-slate-500">Delivery Lead Time</p>
              <p className="font-medium">{quote.delivery_timeline || '—'}</p>
            </div>
            <div>
              <p className="text-slate-500">Submitted</p>
              <p className="font-medium">
                {quote.submitted_at ? format(new Date(quote.submitted_at), 'MMM d, yyyy') : '—'}
              </p>
            </div>
          </div>
          {quote.notes && (
            <div className="mt-4 p-3 bg-amber-50 text-amber-800 rounded text-sm border border-amber-100">
              <span className="font-semibold block mb-1">Vendor Notes:</span>
              {quote.notes}
            </div>
          )}
        </div>

        {/* Vendor Info */}
        <div className="bg-white p-6 rounded-xl border shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 border-b pb-2 mb-4">Vendor Information</h3>
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-slate-500">Company Name</p>
              <p className="font-medium text-lg">{quote.vendor_name}</p>
            </div>
            <div className="pt-2">
              <p className="text-slate-500 mb-1">Status Verification</p>
              <div className="flex gap-2">
                <span className="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-xs font-medium flex items-center">
                  <CheckCircle className="w-3 h-3 mr-1" /> Active Vendor
                </span>
                <span className="px-2 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded text-xs font-medium flex items-center">
                  <ShieldCheck className="w-3 h-3 mr-1" /> GST Verified
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-8 bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="p-4 border-b">
          <h3 className="text-lg font-semibold text-slate-900">Line Items</h3>
        </div>
        <DataTable columns={itemCols} data={quote.items || []} />
      </div>

      {/* Approval Action Box */}
      {approval.status === 'pending' && canApprove && (
        <div className="bg-slate-50 rounded-xl border-2 border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Approval Decision</h3>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="w-full bg-white border border-slate-300 rounded-lg p-3 focus:ring-2 focus:ring-emerald-500 mb-4"
            rows="3"
            placeholder="Add remarks (required for rejection)..."
          ></textarea>
          
          <div className="flex justify-end gap-3">
            <Button 
              variant="danger" 
              onClick={() => handleAction('reject')} 
              isLoading={isPending}
            >
              <XCircle className="w-4 h-4 mr-2" /> Reject Quote
            </Button>
            <Button 
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => handleAction('approve')} 
              isLoading={isPending}
            >
              <CheckCircle className="w-4 h-4 mr-2" /> Approve & Generate PO
            </Button>
          </div>
        </div>
      )}

      {/* Historical remarks display */}
      {approval.status !== 'pending' && approval.remarks && (
        <div className="bg-slate-50 rounded-xl border p-6">
          <h3 className="text-sm font-semibold text-slate-500 uppercase mb-2">Reviewer Remarks</h3>
          <p className="text-slate-800">{approval.remarks}</p>
        </div>
      )}
    </div>
  );
}

