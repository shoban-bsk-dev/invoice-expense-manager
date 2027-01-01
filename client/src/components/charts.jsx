export const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function BarChart({ data, onHover, onSelect, hovered }) {
  const max = Math.max(...data.flatMap((d) => [d.income, d.expense]), 1);
  const barWidth = data.length > 6 ? 18 : data.length > 3 ? 28 : 44;
  const chartHeight = 200;
  const barHeight = (v) => Math.max((v / max) * chartHeight, 2);

  return (
    <div className="relative overflow-x-auto">
      <div className="flex items-end gap-2 min-w-[280px]">
        {data.map((d, i) => (
          <div
            key={d.key || i}
            className="flex flex-col items-center gap-1 cursor-pointer"
            onMouseEnter={() => onHover(i)}
            onMouseLeave={() => onHover(-1)}
            onClick={() => onSelect(d.key)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(d.key); } }}
          >
            <div className="flex items-end gap-1" style={{ height: chartHeight }}>
              <div
                className="rounded-t bg-blue-400 hover:bg-blue-500 transition-all"
                style={{ width: barWidth, height: barHeight(d.income) }}
                title={`Income: ${formatCurrency(d.income)}`}
              />
              <div
                className="rounded-t bg-red-400 hover:bg-red-500 transition-all"
                style={{ width: barWidth, height: barHeight(d.expense) }}
                title={`Expenses: ${formatCurrency(d.expense)}`}
              />
            </div>
            <span className="text-xs text-gray-600">{d.month}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-4 mt-2 text-xs text-gray-600">
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 bg-blue-400 rounded" /> Income
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 bg-red-400 rounded" /> Expenses
        </span>
      </div>
      {hovered !== -1 && data[hovered] && (
        <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs rounded px-2 py-1 whitespace-nowrap">
          {data[hovered].month}: {formatCurrency(data[hovered].income)} income &#183; {formatCurrency(data[hovered].expense)} expenses
        </div>
      )}
    </div>
  );
}

export function DonutChart({ data }) {
  const total = data.reduce((s, d) => s + d.total, 0);
  if (!total) return null;
  const r = 52;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  const slices = data.map((d, i) => {
    const len = (d.total / total) * circumference;
    const slice = {
      ...d,
      dash: `${len} ${circumference - len}`,
      offset: -offset,
      color: COLORS[i % COLORS.length],
    };
    offset += len;
    return slice;
  });

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <svg viewBox="0 0 120 120" className="w-36 h-36 shrink-0" role="img" aria-label="Expenses by category">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#E5E7EB" strokeWidth="18" />
        {slices.map((s, i) => (
          <circle
            key={i}
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke={s.color}
            strokeWidth="18"
            strokeDasharray={s.dash}
            strokeDashoffset={s.offset}
            transform="rotate(-90 60 60)"
          >
            <title>{`${s.category}: ${formatCurrency(s.total)}`}</title>
          </circle>
        ))}
        <text x="60" y="58" textAnchor="middle" className="fill-gray-900 text-xs font-bold">{formatCurrency(total)}</text>
        <text x="60" y="74" textAnchor="middle" className="fill-gray-500 text-[10px]">Total</text>
      </svg>
      <ul className="flex-1 space-y-1 min-w-0 w-full">
        {data.slice(0, 6).map((s, i) => (
          <li key={s.category} className="flex items-center gap-2 text-sm">
            <span className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} aria-hidden="true" />
            <span className="flex-1 truncate text-gray-700">{s.category}</span>
            <span className="tabular-nums text-gray-900 font-medium">{formatCurrency(s.total)}</span>
          </li>
        ))}
        {data.length > 6 && <li className="text-xs text-gray-500">+{data.length - 6} more</li>}
      </ul>
    </div>
  );
}