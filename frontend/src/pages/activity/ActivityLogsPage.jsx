import { useState } from 'react';
import { useActivityLogs } from '../../hooks/useActivity';
import { PageHeader } from '../../components/ui/PageHeader';
import { LoadingPage } from '../../components/ui/LoadingPage';
import { formatDistanceToNow, format } from 'date-fns';
import clsx from 'clsx';
import { Activity, FileText, CheckCircle, PackageX, FileCode2 } from 'lucide-react';

export default function ActivityLogsPage() {
  const [filter, setFilter] = useState('');
  const { data, isLoading } = useActivityLogs(filter ? { entity_type: filter } : {});

  if (isLoading) return <LoadingPage />;

  const getIcon = (type) => {
    switch(type) {
      case 'rfq': return <FileText className="w-4 h-4 text-blue-500" />;
      case 'quotation': return <FileCode2 className="w-4 h-4 text-purple-500" />;
      case 'approval': return <CheckCircle className="w-4 h-4 text-amber-500" />;
      case 'po': return <PackageX className="w-4 h-4 text-indigo-500" />;
      case 'invoice': return <Activity className="w-4 h-4 text-emerald-500" />;
      default: return <Activity className="w-4 h-4 text-slate-500" />;
    }
  };

  const getColor = (type) => {
    switch(type) {
      case 'rfq': return "bg-blue-100 border-blue-200";
      case 'quotation': return "bg-purple-100 border-purple-200";
      case 'approval': return "bg-amber-100 border-amber-200";
      case 'po': return "bg-indigo-100 border-indigo-200";
      case 'invoice': return "bg-emerald-100 border-emerald-200";
      default: return "bg-slate-100 border-slate-200";
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <PageHeader 
        title="Audit & Activity Logs" 
        description="Comprehensive timeline of all system actions for compliance."
      />

      <div className="flex space-x-2 mb-8 overflow-x-auto pb-2">
        {['', 'rfq', 'quotation', 'approval', 'po', 'invoice'].map(type => (
          <button
            key={type}
            onClick={() => setFilter(type)}
            className={clsx(
              "px-4 py-1.5 text-sm font-medium rounded-full capitalize transition-colors whitespace-nowrap border",
              filter === type 
                ? "bg-slate-900 text-white border-slate-900" 
                : "bg-white text-slate-600 hover:bg-slate-50 border-slate-200"
            )}
          >
            {type || 'All Activity'}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border p-6 md:p-8">
        <div className="relative border-l-2 border-slate-100 ml-4 md:ml-6 space-y-8">
          {data?.results?.map((log, idx) => (
            <div key={log.id} className="relative pl-8 md:pl-10">
              <div className={clsx(
                "absolute -left-[17px] top-1 w-8 h-8 rounded-full border-2 flex items-center justify-center bg-white shadow-sm",
                getColor(log.entity_type)
              )}>
                {getIcon(log.entity_type)}
              </div>
              
              <div className="bg-slate-50/50 rounded-lg border border-slate-100 p-4 hover:shadow-md transition-shadow">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{log.action_display}</span>
                    <span className="text-xs font-medium px-2 py-0.5 rounded bg-white border text-slate-500 uppercase">
                      {log.entity_type_display}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 flex flex-col md:items-end">
                    <span>{formatDistanceToNow(new Date(log.timestamp), { addSuffix: true })}</span>
                    <span className="text-[10px]">{format(new Date(log.timestamp), 'MMM d, yyyy h:mm a')}</span>
                  </div>
                </div>
                
                <p className="text-slate-700 text-sm mb-3">{log.description}</p>
                
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold uppercase">
                    {log.user_name?.[0] || '?'}
                  </div>
                  <span>Action by <strong>{log.user_name}</strong></span>
                </div>
              </div>
            </div>
          ))}
          {data?.results?.length === 0 && (
            <div className="text-center text-slate-500 py-8">No activities found.</div>
          )}
        </div>
      </div>
    </div>
  );
}
