import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import { useRFQ } from '../../hooks/useRFQs';
import { useCreateQuotation } from '../../hooks/useQuotations';
import { LoadingPage } from '../../components/ui/LoadingPage';
import { Button } from '../../components/ui/Button';
import { formatIndianNumber } from '../../lib/formatters';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';

export default function QuotationSubmitPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: rfq, isLoading: isRfqLoading } = useRFQ(id);
  const { mutate: submitQuote, isPending: isSubmitting } = useCreateQuotation();

  const { register, control, handleSubmit, reset } = useForm({
    defaultValues: { rfq: id, delivery_days: 14, notes: '', items: [] }
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  useEffect(() => {
    if (rfq?.items) {
      reset({
        rfq: rfq.id,
        delivery_days: 14,
        notes: '',
        items: rfq.items.map(item => ({
          rfq_item: item.id,
          item_name: item.item_name,
          quantity: item.quantity,
          unit_price: '',
          is_rfq_item: true,   // lock these rows (can't delete)
        }))
      });
    }
  }, [rfq, reset]);

  const watchItems = useWatch({ control, name: 'items' }) || [];
  const grandTotal = watchItems.reduce((acc, item) => {
    return acc + (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0);
  }, 0);

  const addCustomItem = () => {
    append({ rfq_item: null, item_name: '', quantity: 1, unit_price: '', is_rfq_item: false });
  };

  const onSubmit = (data, submitStatus) => {
    const hasAllPrices = data.items.every(item => parseFloat(item.unit_price) > 0);
    if (!hasAllPrices) { toast.error('Enter unit price for all items.'); return; }
    const hasAllNames = data.items.every(item => item.item_name?.trim());
    if (!hasAllNames) { toast.error('Enter item name for all rows.'); return; }

    if (confirm(`${submitStatus === 'submitted' ? 'Submit' : 'Save draft'}?`)) {
      const payload = {
        rfq: parseInt(data.rfq),
        status: submitStatus,
        delivery_timeline: `${data.delivery_days} days`,
        notes: data.notes,
        items: data.items.map(item => ({
          rfq_item: item.rfq_item || null,
          item_name: item.item_name,
          quantity: parseFloat(item.quantity),
          unit_price: parseFloat(item.unit_price),
        }))
      };

      submitQuote(payload, {
        onSuccess: () => {
          toast.success(submitStatus === 'submitted' ? '✅ Quotation Submitted!' : '💾 Draft Saved');
          navigate('/my-quotations');
        },
        onError: (err) => {
          const errData = err.response?.data;
          const msg = typeof errData === 'object'
            ? Object.values(errData).flat().join(', ')
            : 'Failed to submit quotation';
          toast.error(msg);
        }
      });
    }
  };

  if (isRfqLoading) return <LoadingPage />;
  if (!rfq) return <div>RFQ not found</div>;

  return (
    <div className="max-w-5xl mx-auto pb-12">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Submit Quotation</h1>
        <p className="text-slate-500 mt-1">
          <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded">{rfq.rfq_number}</span>
          {' '}{rfq.title}
        </p>
      </div>

      <form className="space-y-6">
        {/* Pricing Matrix */}
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <div className="p-4 bg-slate-50 border-b flex justify-between items-center">
            <div>
              <h3 className="font-semibold text-slate-800">Pricing Matrix</h3>
              <p className="text-xs text-slate-500 mt-0.5">RFQ items are pre-filled. Add extra items below.</p>
            </div>
            <button
              type="button"
              onClick={addCustomItem}
              className="flex items-center gap-2 text-sm font-medium text-emerald-600 border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 rounded-lg px-3 py-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" /> Add Item
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-white border-b text-slate-500 text-xs uppercase font-semibold">
                <tr>
                  <th className="px-4 py-3 w-8">#</th>
                  <th className="px-4 py-3">Item Description</th>
                  <th className="px-4 py-3 w-28">Quantity</th>
                  <th className="px-4 py-3 w-44">Unit Price (₹) *</th>
                  <th className="px-4 py-3 w-40">Total (₹)</th>
                  <th className="px-4 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fields.map((field, index) => {
                  const qty = parseFloat(watchItems[index]?.quantity) || 0;
                  const price = parseFloat(watchItems[index]?.unit_price) || 0;
                  const isRfqItem = field.is_rfq_item;

                  return (
                    <tr key={field.id} className={`hover:bg-slate-50 ${!isRfqItem ? 'bg-blue-50/30' : ''}`}>
                      <td className="px-4 py-3 text-slate-400 text-xs">{index + 1}</td>
                      <td className="px-4 py-3">
                        {isRfqItem ? (
                          <div>
                            <p className="font-medium text-slate-900">{field.item_name}</p>
                            <p className="text-xs text-slate-400">RFQ Item</p>
                          </div>
                        ) : (
                          <input
                            type="text"
                            {...register(`items.${index}.item_name`, { required: true })}
                            className="w-full border border-slate-300 rounded px-2 py-1.5 text-slate-900 focus:ring-2 focus:ring-blue-400 text-sm"
                            placeholder="Item name *"
                          />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isRfqItem ? (
                          <span className="text-slate-700">{field.quantity}</span>
                        ) : (
                          <input
                            type="number"
                            min="1"
                            {...register(`items.${index}.quantity`, { required: true, min: 1 })}
                            className="w-full border border-slate-300 rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-400 text-sm"
                            placeholder="Qty"
                          />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          {...register(`items.${index}.unit_price`, { required: true })}
                          className="w-full border border-slate-300 rounded px-2 py-1.5 focus:ring-2 focus:ring-emerald-500 text-sm"
                          placeholder="0.00"
                        />
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700">
                        ₹{(qty * price).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3">
                        {!isRfqItem && (
                          <button
                            type="button"
                            onClick={() => remove(index)}
                            className="text-red-400 hover:text-red-600 p-1 rounded transition-colors"
                            title="Remove"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-5 bg-slate-50 border-t flex items-center justify-between">
            <button type="button" onClick={addCustomItem}
              className="text-sm text-emerald-600 hover:text-emerald-700 flex items-center gap-1 font-medium"
            >
              <Plus className="w-4 h-4" /> Add another item
            </button>
            <div className="text-right">
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-0.5">Total Quotation Value</p>
              <p className="text-3xl font-bold text-emerald-600">{formatIndianNumber(grandTotal)}</p>
            </div>
          </div>
        </div>

        {/* Terms */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="font-semibold text-slate-800 mb-4">Terms & Conditions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Delivery Days *</label>
              <input
                type="number"
                min="1"
                {...register('delivery_days', { required: true })}
                className="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Additional Notes</label>
              <textarea
                rows={3}
                {...register('notes')}
                className="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500"
                placeholder="Special terms, payment conditions, warranties..."
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={() => navigate('/rfqs')}>Cancel</Button>
          <Button
            type="button" variant="secondary"
            onClick={handleSubmit((data) => onSubmit(data, 'draft'))}
            isLoading={isSubmitting}
          >
            💾 Save Draft
          </Button>
          <Button
            type="button"
            onClick={handleSubmit((data) => onSubmit(data, 'submitted'))}
            isLoading={isSubmitting}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            ✅ Submit Quotation
          </Button>
        </div>
      </form>
    </div>
  );
}
