import { useParams, useNavigate } from 'react-router-dom';
import { useQuotationComparison } from '../../hooks/useQuotations';
import { PageHeader } from '../../components/ui/PageHeader';
import { LoadingPage } from '../../components/ui/LoadingPage';
import { Button } from '../../components/ui/Button';
import { formatIndianNumber } from '../../lib/formatters';
import { Award, CheckCircle, ArrowRight, Star } from 'lucide-react';
import clsx from 'clsx';

// Derive a 1-5 star score from vendor data
const VendorRating = ({ vendor }) => {
  // Score: best_value=5, total_amount lowest gets boost, delivery days shorter = more stars
  const stars = vendor.is_best_value ? 5 : vendor.delivery_days <= 14 ? 4 : 3;
  return (
    <div className="flex items-center gap-1 mb-3">
      {[1,2,3,4,5].map(s => (
        <Star key={s} className={`w-3.5 h-3.5 ${s <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200'}`} />
      ))}
      <span className="text-xs text-slate-400 ml-1">{stars}.0</span>
    </div>
  );
};

export default function QuotationComparisonPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useQuotationComparison(id);

  if (isLoading) return <LoadingPage />;
  if (!data || !data.summary || data.summary.length === 0) {
    return (
      <div className="max-w-5xl mx-auto">
        <PageHeader title="Quotation Comparison" />
        <div className="bg-white p-12 text-center rounded-xl border border-dashed border-slate-300">
          <p className="text-slate-500">No quotations submitted yet for this RFQ.</p>
          <Button variant="secondary" className="mt-4" onClick={() => navigate(`/rfqs/${id}`)}>Back to RFQ</Button>
        </div>
      </div>
    );
  }

  const { rfq, items, summary } = data;

  return (
    <div className="max-w-[1400px] mx-auto pb-12">
      <div className="mb-6">
        <Button variant="ghost" size="sm" onClick={() => navigate(`/rfqs/${rfq.id}`)} className="text-slate-500 -ml-3 mb-2 hover:bg-slate-200">
          ← Back to RFQ
        </Button>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <PageHeader 
            title="Quotation Comparison" 
            description={`Compare responses for ${rfq.rfq_number} - ${rfq.title}`}
          />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
        {summary.map(vendor => (
          <div 
            key={vendor.vendor_id} 
            className={clsx(
              "bg-white rounded-xl p-5 shadow-sm transition-all relative overflow-hidden",
              vendor.is_best_value 
                ? "border-2 border-emerald-500 ring-4 ring-emerald-50" 
                : "border border-slate-200"
            )}
          >
            {vendor.is_best_value && (
              <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-bl-lg flex items-center gap-1">
                <Award className="w-3 h-3" /> Best Value
              </div>
            )}
            
            <h3 className="font-semibold text-slate-900 text-lg mb-1 pr-16 truncate" title={vendor.company_name}>
              {vendor.company_name}
            </h3>
            <VendorRating vendor={vendor} />
            
            <div className="space-y-3 mb-6">
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Total Amount</p>
                <p className="text-2xl font-bold text-emerald-600">{formatIndianNumber(vendor.total_amount)}</p>
              </div>
              <div className="flex justify-between">
                <div>
                  <p className="text-xs text-slate-500 uppercase font-semibold">Delivery</p>
                  <p className="text-sm font-medium text-slate-700">{vendor.delivery_days || vendor.delivery_timeline || '—'}</p>
                </div>
              </div>
            </div>
            
            <Button 
              className="w-full" 
              variant={vendor.is_best_value ? 'primary' : 'secondary'}
              onClick={() => navigate(`/approvals/action/${vendor.quotation_id}`)}
            >
              Select Vendor <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        ))}
      </div>

      {/* Comparison Matrix */}
      <div className="bg-white rounded-xl shadow-sm border overflow-x-auto relative">
        <table className="w-full text-left text-sm text-slate-600 whitespace-nowrap">
          <thead className="bg-slate-50 text-slate-700 font-medium border-b">
            <tr>
              <th className="px-6 py-4 sticky left-0 bg-slate-50 border-r z-10 w-64 min-w-[250px] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                Item Details
              </th>
              {summary.map(vendor => (
                <th key={vendor.vendor_id} className="px-6 py-4 min-w-[200px] border-r border-slate-100 last:border-r-0">
                  <div className="font-bold text-slate-900">{vendor.company_name}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item, idx) => (
              <tr key={item.rfq_item_id} className="hover:bg-slate-50/50">
                <td className="px-6 py-4 sticky left-0 bg-white border-r z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] group-hover:bg-slate-50/50">
                  <p className="font-medium text-slate-900">{item.item_name}</p>
                  <p className="text-xs text-slate-500 mt-1">Qty: {item.quantity}</p>
                </td>
                
                {summary.map(vendor => {
                  // Find the corresponding quote for this item from this vendor
                  const quoteDetail = item.vendors.find(v => v.vendor_id === vendor.vendor_id);
                  
                  if (!quoteDetail) {
                    return <td key={vendor.vendor_id} className="px-6 py-4 border-r border-slate-100 text-slate-400 italic">No bid</td>;
                  }
                  
                  return (
                    <td 
                      key={vendor.vendor_id} 
                      className={clsx(
                        "px-6 py-4 border-r border-slate-100 relative",
                        quoteDetail.is_lowest_unit_price ? "bg-emerald-50/30" : ""
                      )}
                    >
                      {quoteDetail.is_lowest_unit_price && (
                        <div className="absolute top-1 right-2 flex items-center text-emerald-600 text-[10px] font-semibold bg-emerald-100 px-1.5 py-0.5 rounded">
                          <CheckCircle className="w-3 h-3 mr-1" /> Lowest
                        </div>
                      )}
                      <p className="font-medium text-slate-900">{formatIndianNumber(quoteDetail.total_price)}</p>
                      <p className="text-xs text-slate-500 mt-1">@ {formatIndianNumber(quoteDetail.unit_price)}/unit</p>
                    </td>
                  );
                })}
              </tr>
            ))}
            
            {/* Totals Row */}
            <tr className="bg-slate-50 font-bold border-t-2 border-slate-200">
              <td className="px-6 py-5 sticky left-0 bg-slate-50 border-r z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] text-slate-900">
                Grand Total
              </td>
              {summary.map(vendor => (
                <td 
                  key={vendor.vendor_id} 
                  className={clsx(
                    "px-6 py-5 border-r border-slate-200 text-lg",
                    vendor.is_best_value ? "text-emerald-700 bg-emerald-50/50" : "text-slate-900"
                  )}
                >
                  {formatIndianNumber(vendor.total_amount)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
