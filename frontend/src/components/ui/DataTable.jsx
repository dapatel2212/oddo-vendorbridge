import { Loader2 } from 'lucide-react';

export const DataTable = ({ columns, data, isLoading, emptyMessage = 'No records found' }) => {
  if (isLoading) {
    return (
      <div className="w-full bg-white rounded-lg border p-12 flex flex-col items-center justify-center text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mb-4" />
        <p>Loading data...</p>
      </div>
    );
  }

  if (!data?.length) {
    return (
      <div className="w-full bg-white rounded-lg border p-12 text-center text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto bg-white rounded-lg border shadow-sm">
      <table className="w-full text-left text-sm text-slate-600">
        <thead className="bg-slate-50 text-slate-700 font-medium border-b">
          <tr>
            {columns.map((col, i) => (
              <th key={i} className="px-6 py-4">{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {data.map((row, i) => (
            <tr key={i} className="hover:bg-slate-50 transition-colors">
              {columns.map((col, j) => (
                <td key={j} className="px-6 py-4 whitespace-nowrap">
                  {col.cell ? col.cell(row) : row[col.accessorKey]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
