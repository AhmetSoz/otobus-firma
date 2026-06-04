import * as React from 'react';

export interface CityOption {
  id: string;
  name: string;
  plateCode?: number | null;
}

export interface CityAutocompleteProps {
  label?: string;
  cities: CityOption[];
  value: string;
  onChange: (cityId: string) => void;
  placeholder?: string;
  error?: string;
  className?: string;
}

export const CityAutocomplete: React.FC<CityAutocompleteProps> = ({
  label,
  cities,
  value,
  onChange,
  placeholder = 'Şehir seçiniz...',
  error,
  className = '',
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Find currently selected city
  const selectedCity = React.useMemo(() => {
    return cities.find((c) => c.id === value);
  }, [cities, value]);

  // Sync internal search query with selection
  React.useEffect(() => {
    if (selectedCity) {
      setQuery(selectedCity.name);
    } else {
      setQuery('');
    }
  }, [selectedCity]);

  // Fold Turkish characters for better matching
  const foldTurkish = (str: string) => {
    return str
      .toLowerCase()
      .replace(/ı/g, 'i')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c');
  };

  // Filter cities by search term, sorted alphabetically (Turkish locale)
  const filteredCities = React.useMemo(() => {
    const base =
      !query || (selectedCity && selectedCity.name === query)
        ? cities
        : cities.filter((city) => foldTurkish(city.name).includes(foldTurkish(query)));
    return [...base].sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  }, [cities, query, selectedCity]);

  // Handle outside click to close dropdown
  React.useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        // Reset query to selected city name
        setQuery(selectedCity ? selectedCity.name : '');
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [selectedCity]);

  const formatPlate = (code?: number | null) => (code ? String(code).padStart(2, '0') : null);

  return (
    <div ref={containerRef} className={`flex flex-col gap-1.5 w-full relative ${className}`}>
      {label && <label className="text-sm font-semibold text-slate-700 tracking-wide">{label}</label>}
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className={`w-full px-4 py-2.5 rounded-xl border bg-white text-slate-800 text-sm shadow-sm transition-all duration-200 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 pr-10 ${
            error ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : 'border-slate-300'
          }`}
        />
        <div
          className={`absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {isOpen && (
        <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 max-h-60 overflow-y-auto bg-white rounded-2xl border border-slate-100 shadow-2xl ring-1 ring-slate-900/5 py-1.5 origin-top animate-[dropdown_0.16s_cubic-bezier(0.22,1,0.36,1)]">
          {filteredCities.length > 0 ? (
            filteredCities.map((city) => (
              <button
                key={city.id}
                type="button"
                onClick={() => {
                  onChange(city.id);
                  setQuery(city.name);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-4 py-2.5 text-sm hover:bg-brand-50 hover:text-brand-700 transition-colors flex items-center justify-between ${
                  city.id === value ? 'bg-brand-50/60 text-brand-700 font-semibold' : 'text-slate-700'
                }`}
              >
                <span>{city.name}</span>
                {formatPlate(city.plateCode) && (
                  <span className="text-xs text-slate-400 font-mono">{formatPlate(city.plateCode)}</span>
                )}
              </button>
            ))
          ) : (
            <div className="px-4 py-3 text-sm text-slate-400 text-center">Sonuç bulunamadı</div>
          )}
        </div>
      )}

      {error && <span className="text-xs text-red-500 font-medium pl-1">{error}</span>}
    </div>
  );
};
