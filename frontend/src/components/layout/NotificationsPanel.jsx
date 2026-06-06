import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell, X, CheckCircle, FileText, Package, CreditCard, Users } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/api';
import { formatDistanceToNow } from 'date-fns';

const ENTITY_ICONS = {
  rfq: FileText,
  quotation: CheckCircle,
  approval: CheckCircle,
  purchase_order: Package,
  invoice: CreditCard,
  user: Users,
};

const ENTITY_COLORS = {
  rfq: 'bg-blue-100 text-blue-600',
  quotation: 'bg-emerald-100 text-emerald-600',
  approval: 'bg-amber-100 text-amber-600',
  purchase_order: 'bg-purple-100 text-purple-600',
  invoice: 'bg-rose-100 text-rose-600',
  user: 'bg-slate-100 text-slate-600',
};

export default function NotificationsPanel() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const user = useAuthStore(state => state.user);

  const { data: logs = [] } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: async () => {
      const { data } = await api.get('/activity/?page_size=15&ordering=-created_at');
      return (data.results || data || []).slice(0, 15);
    },
    refetchInterval: 30000, // poll every 30s
  });

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unreadCount = Math.min(logs.length, 9);

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
        title="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-96 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b bg-slate-50">
            <h3 className="font-semibold text-slate-800 text-sm">Recent Activity</h3>
            <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Feed */}
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-50">
            {logs.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-sm">
                <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                No activity yet
              </div>
            ) : logs.map((log, i) => {
              const Icon = ENTITY_ICONS[log.entity_type] || Bell;
              const colorClass = ENTITY_COLORS[log.entity_type] || 'bg-slate-100 text-slate-600';
              return (
                <div key={i} className="flex gap-3 px-4 py-3 hover:bg-slate-50 transition-colors">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${colorClass}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-700 leading-snug line-clamp-2">{log.description}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {log.created_at
                        ? formatDistanceToNow(new Date(log.created_at), { addSuffix: true })
                        : ''}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t bg-slate-50">
            <a href="/activity" className="text-xs text-emerald-600 hover:text-emerald-700 font-medium">
              View all activity →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
