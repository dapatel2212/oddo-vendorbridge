import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useCreateRFQ, useSendRFQ } from '../../hooks/useRFQs';
import { useVendors } from '../../hooks/useVendors';
import { Check, Trash2, Plus, Users, Settings, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const steps = [
  { id: 1, name: 'Details', icon: FileText },
  { id: 2, name: 'Items', icon: Settings },
  { id: 3, name: 'Vendors', icon: Users }
];

export default function RFQCreatePage() {
  const [currentStep, setCurrentStep] = useState(1);
  const navigate = useNavigate();
  
  const { mutateAsync: createRFQ, isPending: isCreating } = useCreateRFQ();
  const { mutateAsync: sendRFQ, isPending: isSending } = useSendRFQ();
  
  // Fetch active vendors for Step 3
  const { data: vendorsData } = useVendors({ status: 'active', limit: 100 });
  const vendors = vendorsData?.results || [];

  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    defaultValues: {
      title: '',
      description: '',
      category: 'other',
      deadline: '',
      items: [{ item_name: '', description: '', quantity: 1, unit_of_measure: 'pcs', target_price: '' }],
      vendor_ids: []
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items"
  });

  const selectedVendorIds = watch('vendor_ids');

  const handleNext = async (e) => {
    e.preventDefault();
    // Normally we'd do step validation here. For Caveman speed, we just proceed.
    setCurrentStep(s => Math.min(s + 1, 3));
  };

  const handleBack = () => setCurrentStep(s => Math.max(s - 1, 1));

  const toggleVendor = (id) => {
    const current = [...selectedVendorIds];
    const idx = current.indexOf(id);
    if (idx > -1) current.splice(idx, 1);
    else current.push(id);
    setValue('vendor_ids', current);
  };

  const toggleAllVendors = () => {
    if (selectedVendorIds.length === vendors.length) {
      setValue('vendor_ids', []);
    } else {
      setValue('vendor_ids', vendors.map(v => v.id));
    }
  };

  const onSubmit = async (data, action) => {
    try {
      const rfqPayload = {
        title: data.title,
        description: data.description,
        category: data.category,
        deadline: new Date(data.deadline).toISOString(),
        items: data.items.map(item => ({
          ...item,
          quantity: parseInt(item.quantity, 10),
          target_price: item.target_price ? parseFloat(item.target_price) : null
        })),
        vendor_ids: data.vendor_ids
      };

      const createdRfq = await createRFQ(rfqPayload);
      
      if (action === 'send') {
        await sendRFQ(createdRfq.id);
        toast.success('RFQ Created and Sent successfully');
      } else {
        toast.success('RFQ saved as Draft');
      }
      
      navigate('/rfqs');
    } catch (err) {
      toast.error('Failed to create RFQ');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <PageHeader 
        title="Create Request for Quotation" 
        description="Draft a new RFQ, specify items, and invite vendors."
      />

      {/* Step Indicator */}
      <div className="mb-8 relative">
        <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-200 -z-10 -translate-y-1/2"></div>
        <div className="absolute top-1/2 left-0 h-0.5 bg-emerald-500 -z-10 -translate-y-1/2 transition-all duration-300" style={{ width: `${((currentStep - 1) / 2) * 100}%` }}></div>
        
        <div className="flex justify-between">
          {steps.map((step) => {
            const isCompleted = currentStep > step.id;
            const isCurrent = currentStep === step.id;
            const Icon = step.icon;
            
            return (
              <div key={step.id} className="flex flex-col items-center">
                <div className={clsx(
                  "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors bg-slate-50",
                  isCompleted ? "border-emerald-500 bg-emerald-500 text-white" :
                  isCurrent ? "border-emerald-500 text-emerald-600 bg-white" :
                  "border-slate-300 text-slate-400 bg-white"
                )}>
                  {isCompleted ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                </div>
                <span className={clsx("mt-2 text-xs font-medium", isCurrent || isCompleted ? "text-slate-900" : "text-slate-500")}>
                  {step.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6 mb-6">
        <form>
          {/* Step 1: Details */}
          {currentStep === 1 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">RFQ Title *</label>
                <input
                  type="text"
                  {...register('title', { required: true })}
                  className="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="e.g. Q3 Office Laptop Procurement"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                  <select
                    {...register('category')}
                    className="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="it_hardware">IT Hardware</option>
                    <option value="furniture">Furniture</option>
                    <option value="stationery">Stationery</option>
                    <option value="logistics">Logistics</option>
                    <option value="raw_materials">Raw Materials</option>
                    <option value="services">Services</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Submission Deadline *</label>
                  <input
                    type="datetime-local"
                    {...register('deadline', { required: true })}
                    className="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={4}
                  {...register('description')}
                  className="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="Detailed requirements or scope of work..."
                />
              </div>
            </div>
          )}

          {/* Step 2: Items */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-slate-900">Line Items</h3>
                <Button type="button" variant="secondary" size="sm" onClick={() => append({ item_name: '', description: '', quantity: 1, unit_of_measure: 'pcs', target_price: '' })}>
                  <Plus className="w-4 h-4 mr-1" /> Add Item
                </Button>
              </div>

              {fields.map((field, index) => (
                <div key={field.id} className="p-4 border rounded-lg bg-slate-50 grid grid-cols-1 md:grid-cols-12 gap-4 relative group">
                  <div className="md:col-span-3">
                    <label className="block text-xs font-medium text-slate-500 mb-1">Item Name</label>
                    <input type="text" {...register(`items.${index}.item_name`, { required: true })} className="w-full text-sm border-slate-300 rounded-md" />
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-xs font-medium text-slate-500 mb-1">Description</label>
                    <input type="text" {...register(`items.${index}.description`)} className="w-full text-sm border-slate-300 rounded-md" placeholder="Specs..." />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-500 mb-1">Qty</label>
                    <input type="number" min="1" {...register(`items.${index}.quantity`, { required: true })} className="w-full text-sm border-slate-300 rounded-md" />
                  </div>
                  <div className="md:col-span-1">
                    <label className="block text-xs font-medium text-slate-500 mb-1">Unit</label>
                    <select {...register(`items.${index}.unit_of_measure`)} className="w-full text-sm border-slate-300 rounded-md px-1">
                      <option value="pcs">pcs</option>
                      <option value="kg">kg</option>
                      <option value="liters">L</option>
                      <option value="meters">m</option>
                      <option value="hours">hrs</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-500 mb-1">Est. Price (opt)</label>
                    <input type="number" step="0.01" {...register(`items.${index}.target_price`)} className="w-full text-sm border-slate-300 rounded-md" />
                  </div>
                  
                  {fields.length > 1 && (
                    <button type="button" onClick={() => remove(index)} className="absolute -right-2 -top-2 bg-white border text-red-500 rounded-full p-1 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Step 3: Vendors */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-slate-900">Invite Vendors</h3>
                  <p className="text-sm text-slate-500">Select vendors to receive this RFQ.</p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={toggleAllVendors}>
                  {selectedVendorIds.length === vendors.length ? 'Deselect All' : 'Select All'}
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2">
                {vendors.map(vendor => (
                  <div 
                    key={vendor.id}
                    onClick={() => toggleVendor(vendor.id)}
                    className={clsx(
                      "flex items-start p-4 border rounded-xl cursor-pointer transition-all",
                      selectedVendorIds.includes(vendor.id) 
                        ? "border-emerald-500 bg-emerald-50/50 shadow-sm ring-1 ring-emerald-500" 
                        : "border-slate-200 hover:border-emerald-300 bg-white"
                    )}
                  >
                    <div className={clsx(
                      "w-5 h-5 rounded border mt-0.5 flex items-center justify-center mr-3 transition-colors",
                      selectedVendorIds.includes(vendor.id) ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-300"
                    )}>
                      {selectedVendorIds.includes(vendor.id) && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{vendor.company_name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <StatusBadge status={vendor.category_display} className="bg-slate-100 text-slate-600 text-[10px]" />
                        <span className="text-xs text-slate-500">{vendor.contact_email}</span>
                      </div>
                    </div>
                  </div>
                ))}
                {vendors.length === 0 && (
                  <div className="col-span-2 text-center py-8 text-slate-500">
                    No active vendors found. Please add vendors first.
                  </div>
                )}
              </div>
            </div>
          )}
        </form>

        <div className="mt-8 pt-6 border-t flex items-center justify-between">
          <Button type="button" variant="ghost" onClick={handleBack} disabled={currentStep === 1}>
            Back
          </Button>
          
          <div className="flex gap-3">
            {currentStep < 3 ? (
              <Button type="button" onClick={handleNext}>Next Step</Button>
            ) : (
              <>
                <Button 
                  type="button" 
                  variant="secondary" 
                  onClick={handleSubmit((data) => onSubmit(data, 'draft'))}
                  isLoading={isCreating && !isSending}
                  disabled={isCreating || isSending}
                >
                  Save as Draft
                </Button>
                <Button 
                  type="button" 
                  onClick={handleSubmit((data) => onSubmit(data, 'send'))}
                  isLoading={isSending}
                  disabled={isCreating || isSending || selectedVendorIds.length === 0}
                >
                  Save & Send to Vendors
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
