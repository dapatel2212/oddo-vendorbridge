export const EmptyState = ({ icon: Icon, title, description, action }) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-white rounded-lg border border-dashed border-slate-300">
      {Icon && <Icon className="w-12 h-12 text-slate-300 mb-4" />}
      <h3 className="text-lg font-medium text-slate-900">{title}</h3>
      {description && <p className="text-slate-500 mt-1 mb-6 max-w-sm">{description}</p>}
      {action}
    </div>
  );
};
