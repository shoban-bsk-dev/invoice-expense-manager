export const controlBase = `
  h-9 text-sm border border-slate-200 rounded-lg bg-white
  focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400
  transition-colors duration-150
`;

export const controlActive = `
  border-blue-300 bg-blue-50/50 text-blue-900
`;

const Chevron = () => (
  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-400" aria-hidden="true">
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
    </svg>
  </span>
);

const SearchIcon = () => (
  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const ResetIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
  </svg>
);

const ClearIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

export default function FilterBar({ filters = [], values = {}, onChange, onReset }) {
  const isFiltered = filters.some((f) => {
    const v = values[f.key];
    if (v === undefined || v === null) return false;
    if (f.type === 'select') return v !== 'all' && v !== '';
    return v !== '' && v !== null && v !== undefined;
  });

  return (
    <div className="flex flex-wrap items-center gap-2">
      {filters.map((f) => {
        if (f.type === 'search') {
          return (
            <div key={f.key} className="flex flex-col flex-1 min-w-[14rem]">
              <label className="block text-sm font-medium text-gray-700 mb-1">{f.label || 'Search'}</label>
              <div className="relative">
                <SearchIcon />
                <input
                  type="text"
                  placeholder={f.placeholder || 'Search...'}
                  value={values[f.key] || ''}
                  onChange={(e) => onChange(f.key, e.target.value)}
                  className={`${controlBase} w-full pl-9 pr-8 ${values[f.key] ? controlActive : ''}`}
                  aria-label={f.label || 'Search'}
                />
                {values[f.key] && (
                  <button
                    type="button"
                    onClick={() => onChange(f.key, '')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-slate-100 transition-colors"
                    aria-label="Clear search"
                  >
                    <ClearIcon />
                  </button>
                )}
              </div>
            </div>
          );
        }

        if (f.type === 'select') {
          return (
            <div key={f.key} className="flex flex-col w-40">
              <label className="block text-sm font-medium text-gray-700 mb-1">{f.label}</label>
              <select
                value={values[f.key] || 'all'}
                onChange={(e) => onChange(f.key, e.target.value)}
                className={`${controlBase} w-full px-3 appearance-none pr-8 cursor-pointer ${values[f.key] && values[f.key] !== 'all' ? controlActive : 'text-gray-700'}`}
                aria-label={f.label}
              >
                <option value="all">{f.allLabel || f.label}</option>
                {f.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          );
        }

        return (
          <div key={f.key} className="flex flex-col w-40">
            {f.label && <label className="block text-sm font-medium text-gray-700 mb-1">{f.label}</label>}
            <input
              type="date"
              value={values[f.key] || ''}
              onChange={(e) => onChange(f.key, e.target.value)}
              className={`${controlBase} w-full px-3 ${values[f.key] ? controlActive : 'text-gray-700'}`}
              aria-label={f.label || f.key}
            />
          </div>
        );
      })}

      {isFiltered && (
        <button
          type="button"
          onClick={onReset}
          className={`${controlBase} px-3 flex items-center gap-1.5 text-gray-500 hover:text-gray-700 hover:bg-slate-50`}
        >
          <ResetIcon />
          Reset
        </button>
      )}
    </div>
  );
}