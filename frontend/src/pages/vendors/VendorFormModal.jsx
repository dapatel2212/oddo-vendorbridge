import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { useCreateVendor, useUpdateVendor } from '../../hooks/useVendors';
import toast from 'react-hot-toast';

const schema = z.object({
  company_name: z.string().min(1, 'Company Name is required'),
  gst_number: z.string().min(15, 'GST Number must be 15 characters').max(15),
  category: z.enum(['it_hardware', 'furniture', 'stationery', 'logistics', 'raw_materials', 'services', 'other']),
  contact_person: z.string().optional(),
  contact_email: z.string().email('Invalid email address'),
  contact_phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().default('India'),
});

export default function VendorFormModal({ isOpen, onClose, vendor = null }) {
  const isEdit = !!vendor;
  const { mutate: createVendor, isPending: isCreating } = useCreateVendor();
  const { mutate: updateVendor, isPending: isUpdating } = useUpdateVendor();
  
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      category: 'other',
      country: 'India'
    }
  });

  useEffect(() => {
    if (vendor && isOpen) {
      reset(vendor);
    } else if (!isOpen) {
      reset();
    }
  }, [vendor, isOpen, reset]);

  const onSubmit = (data) => {
    if (isEdit) {
      updateVendor(
        { id: vendor.id, data },
        {
          onSuccess: () => {
            toast.success('Vendor updated successfully');
            onClose();
          },
          onError: (err) => {
            toast.error(err.response?.data?.error || 'Failed to update vendor');
          }
        }
      );
    } else {
      createVendor(data, {
        onSuccess: () => {
          toast.success('Vendor created successfully');
          onClose();
        },
        onError: (err) => {
          toast.error(err.response?.data?.error || 'Failed to create vendor');
        }
      });
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Edit Vendor' : 'Add New Vendor'} maxWidth="max-w-2xl">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Company Name *</label>
            <input
              type="text"
              {...register('company_name')}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
            {errors.company_name && <p className="text-red-500 text-xs mt-1">{errors.company_name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">GST Number *</label>
            <input
              type="text"
              {...register('gst_number')}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 uppercase"
            />
            {errors.gst_number && <p className="text-red-500 text-xs mt-1">{errors.gst_number.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
            <select
              {...register('category')}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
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
            <label className="block text-sm font-medium text-slate-700 mb-1">Contact Email *</label>
            <input
              type="email"
              {...register('contact_email')}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
            {errors.contact_email && <p className="text-red-500 text-xs mt-1">{errors.contact_email.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contact Person</label>
            <input
              type="text"
              {...register('contact_person')}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contact Phone</label>
            <input
              type="text"
              {...register('contact_phone')}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
            <input
              type="text"
              {...register('city')}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">State</label>
            <input
              type="text"
              {...register('state')}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
          <textarea
            rows={2}
            {...register('address')}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" isLoading={isCreating || isUpdating}>
            {isEdit ? 'Save Changes' : 'Add Vendor'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
