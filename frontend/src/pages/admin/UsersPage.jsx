import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { DataTable } from '../../components/ui/DataTable';
import { LoadingPage } from '../../components/ui/LoadingPage';
import { Shield, UserCheck, UserX, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const ROLES = ['admin', 'officer', 'approver', 'vendor'];
const ROLE_COLORS = {
  admin: 'bg-purple-100 text-purple-700 border-purple-200',
  officer: 'bg-blue-100 text-blue-700 border-blue-200',
  approver: 'bg-amber-100 text-amber-700 border-amber-200',
  vendor: 'bg-emerald-100 text-emerald-700 border-emerald-200',
};

export default function UsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [editRole, setEditRole] = useState('');

  const { data: usersData, isLoading } = useQuery({
    queryKey: ['users', search, roleFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (roleFilter) params.set('role', roleFilter);
      const { data } = await api.get(`/users/?${params}`);
      // Handle both paginated {results:[]} and plain array
      return Array.isArray(data) ? data : (data.results || []);
    },
  });

  const users = usersData || [];

  const updateUser = useMutation({
    mutationFn: async ({ id, payload }) => {
      const { data } = await api.patch(`/users/${id}/`, payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User updated');
      setEditingUser(null);
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Update failed'),
  });

  const deactivateUser = useMutation({
    mutationFn: async (id) => {
      const { data } = await api.delete(`/users/${id}/`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User deactivated');
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Failed'),
  });

  const handleSaveRole = (user) => {
    updateUser.mutate({ id: user.id, payload: { role: editRole } });
  };

  const columns = [
    {
      header: 'User',
      accessorKey: 'email',
      cell: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.first_name} {row.last_name}</p>
          <p className="text-xs text-slate-400">{row.email}</p>
        </div>
      )
    },
    {
      header: 'Role',
      accessorKey: 'role',
      cell: (row) => (
        editingUser === row.id ? (
          <select
            value={editRole}
            onChange={(e) => setEditRole(e.target.value)}
            className="border border-slate-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-emerald-500"
          >
            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        ) : (
          <span className={`px-2 py-1 rounded border text-xs font-semibold capitalize ${ROLE_COLORS[row.role] || 'bg-slate-100 text-slate-600'}`}>
            {row.role}
          </span>
        )
      )
    },
    {
      header: 'Status',
      accessorKey: 'is_active',
      cell: (row) => (
        <span className={`px-2 py-1 rounded text-xs font-semibold ${row.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
          {row.is_active ? '● Active' : '● Inactive'}
        </span>
      )
    },
    {
      header: 'Joined',
      accessorKey: 'date_joined',
      cell: (row) => row.date_joined
        ? <span className="text-slate-500 text-xs">{format(new Date(row.date_joined), 'MMM d, yyyy')}</span>
        : '—'
    },
    {
      header: 'Actions',
      accessorKey: 'id',
      cell: (row) => (
        <div className="flex gap-2">
          {editingUser === row.id ? (
            <>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-xs"
                onClick={() => handleSaveRole(row)} isLoading={updateUser.isPending}>
                Save
              </Button>
              <Button size="sm" variant="ghost" className="text-xs" onClick={() => setEditingUser(null)}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              <button
                onClick={() => { setEditingUser(row.id); setEditRole(row.role); }}
                className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium px-2 py-1 rounded hover:bg-blue-50"
              >
                <Shield className="w-3 h-3" /> Role
              </button>
              {row.is_active ? (
                <button
                  onClick={() => { if (confirm(`Deactivate ${row.email}?`)) deactivateUser.mutate(row.id); }}
                  className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 font-medium px-2 py-1 rounded hover:bg-red-50"
                >
                  <UserX className="w-3 h-3" /> Deactivate
                </button>
              ) : (
                <button
                  onClick={() => updateUser.mutate({ id: row.id, payload: { is_active: true } })}
                  className="flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-800 font-medium px-2 py-1 rounded hover:bg-emerald-50"
                >
                  <UserCheck className="w-3 h-3" /> Activate
                </button>
              )}
            </>
          )}
        </div>
      )
    }
  ];

  if (isLoading) return <LoadingPage />;

  const activeCount = users.filter(u => u.is_active).length;
  const roleBreakdown = ROLES.map(r => ({ role: r, count: users.filter(u => u.role === r).length }));

  return (
    <div className="max-w-6xl mx-auto pb-12">
      <PageHeader title="User Management" description="Manage team members, roles and access permissions." />

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-xl border p-4 shadow-sm col-span-2 md:col-span-1">
          <p className="text-xs text-slate-500 mb-1">Total Users</p>
          <p className="text-2xl font-bold text-slate-900">{users.length}</p>
          <p className="text-xs text-emerald-600 mt-1">{activeCount} active</p>
        </div>
        {roleBreakdown.map(({ role, count }) => (
          <div key={role} className="bg-white rounded-xl border p-4 shadow-sm">
            <p className="text-xs text-slate-500 mb-1 capitalize">{role}s</p>
            <p className="text-2xl font-bold text-slate-900">{count}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border shadow-sm p-4 mb-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">All Roles</option>
          {ROLES.map(r => <option key={r} value={r} className="capitalize">{r}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <DataTable columns={columns} data={users} />
      </div>
    </div>
  );
}
