const StatCard = ({ title, value, icon: Icon, color, description }) => {
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500 font-medium">{title}</p>
          <h2 className="text-2xl font-bold text-slate-800 mt-2">{value}</h2>
          <p className="text-xs text-slate-500 mt-2">{description}</p>
        </div>

        <div className={`p-3 rounded-xl ${color}`}>
          <Icon size={25} />
        </div>
      </div>
    </div>
  );
};

export default StatCard;
