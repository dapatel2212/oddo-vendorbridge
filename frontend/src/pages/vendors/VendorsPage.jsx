import { useState } from 'react';
import { useVendors, useUpdateVendorStatus } from '../../hooks/useVendors';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Search, Plus, Edit2, ShieldAlert, ShieldCheck } from 'lucide-react';
import VendorFormModal from './VendorFormModal';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { format } from 'date-fns';

export default function VendorsPage() {
  const [filters, setFilters] = useState({ search: '', status: '', page: 1 });
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);

  const { data, isLoading } = useVendors(filters);
  const { mutate: updateStatus } = useUpdateVendorStatus();

  const handleSearch = (e) => {
    e.preventDefault();
    setFilters(prev => ({ ...prev, search: searchTerm, page: 1 }));
  };

  const handleStatusTab = (status) => {
    setFilters(prev => ({ ...prev, status, page: 1 }));
  };

  const openEdit = (vendor) => {
    setEditingVendor(vendor);
    setIsModalOpen(true);
  };

  const toggleStatus = (vendor) => {
    const newStatus = vendor.status === 'blocked' ? 'active' : 'blocked';
    updateStatus({ id: vendor.id, status: newStatus }, {
      onSuccess: () => toast.success(`Vendor marked as ${newStatus}`),
      onError: () => toast.error('Failed to update status')
    });
  };

  const columns = [
    { 
      header: 'Company', 
      accessorKey: 'company_name',
      cell: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.company_name}</p>
          <p className="text-xs text-slate-500 uppercase">{row.gst_number}</p>
        </div>
      )
    },
    { 
      header: 'Category', 
      accessorKey: 'category_display',
      cell: (row) => <span className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded border">{row.category_display}</span>
    },
    { 
      header: 'Contact', 
      accessorKey: 'contact_email',
      cell: (row) => (
        <div>
          <p>{row.contact_email}</p>
          <p className="text-xs text-slate-500">{row.contact_phone}</p>
        </div>
      )
    },
    { 
      header: 'Status', 
      accessorKey: 'status',
      cell: (row) => <StatusBadge status={row.status} />
    },
    { 
      header: 'Added', 
      accessorKey: 'created_at',
      cell: (row) => row.created_at ? format(new Date(row.created_at), 'MMM d, yyyy') : '—'
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => openEdit(row)} className="h-8 px-2">
            <Edit2 className="w-4 h-4 text-slate-500" />
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => toggleStatus(row)} 
            className="h-8 px-2"
            title={row.status === 'blocked' ? 'Unblock' : 'Block'}
          >
            {row.status === 'blocked' ? (
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-red-500" />
            )}
          </Button>
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader 
        title="Vendor Directory" 
        description="Manage suppliers, track performance, and control access."
        actions={
          <Button onClick={() => { setEditingVendor(null); setIsModalOpen(true); }}>
            <Plus className="w-4 h-4 mr-2" />
            Add Vendor
          </Button>
        }
      />

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="p-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex space-x-1 bg-slate-100 p-1 rounded-lg">
            {['', 'pending', 'active', 'blocked'].map(status => (
              <button
                key={status}
                onClick={() => handleStatusTab(status)}
                className={clsx(
                  "px-4 py-1.5 text-sm font-medium rounded-md capitalize transition-colors",
                  filters.status === status 
                    ? "bg-white text-slate-900 shadow-sm" 
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {status || 'All'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearch} className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search vendors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-full sm:w-64"
            />
          </form>
        </div>

        <DataTable 
          columns={columns} 
          data={data?.results || []} 
          isLoading={isLoading} 
        />
        
        {/* Pagination Controls */}
        {data?.count > 10 && (
          <div className="p-4 border-t flex items-center justify-between bg-slate-50 text-sm">
            <span className="text-slate-500">
              Showing page {filters.page} of {Math.ceil(data.count / 10)}
            </span>
            <div className="flex gap-2">
              <Button 
                variant="secondary" 
                size="sm"
                disabled={!data.previous}
                onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
              >
                Previous
              </Button>
              <Button 
                variant="secondary" 
                size="sm"
                disabled={!data.next}
                onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      <VendorFormModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        vendor={editingVendor}
      />
    </div>
  );
}
