import { cn } from './Button';

const statusConfig = {
  draft: { color: 'bg-slate-100 text-slate-800', label: 'Draft' },
  published: { color: 'bg-blue-100 text-blue-800', label: 'Published' },
  closed: { color: 'bg-slate-100 text-slate-800', label: 'Closed' },
  active: { color: 'bg-emerald-100 text-emerald-800', label: 'Active' },
  blocked: { color: 'bg-red-100 text-red-800', label: 'Blocked' },
  pending: { color: 'bg-amber-100 text-amber-800', label: 'Pending' },
  submitted: { color: 'bg-blue-100 text-blue-800', label: 'Submitted' },
  selected: { color: 'bg-emerald-100 text-emerald-800', label: 'Selected' },
  approved: { color: 'bg-emerald-100 text-emerald-800', label: 'Approved' },
  rejected: { color: 'bg-red-100 text-red-800', label: 'Rejected' },
  issued: { color: 'bg-indigo-100 text-indigo-800', label: 'Issued' },
  completed: { color: 'bg-emerald-100 text-emerald-800', label: 'Completed' },
  sent: { color: 'bg-blue-100 text-blue-800', label: 'Sent' },
  paid: { color: 'bg-emerald-100 text-emerald-800', label: 'Paid' },
  overdue: { color: 'bg-red-100 text-red-800', label: 'Overdue' },
  cancelled: { color: 'bg-slate-100 text-slate-800', label: 'Cancelled' },
};

export const StatusBadge = ({ status, className }) => {
  const config = statusConfig[status?.toLowerCase()] || { color: 'bg-gray-100 text-gray-800', label: status };

  return (
    <span className={cn('px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap', config.color, className)}>
      {config.label}
    </span>
  );
};
