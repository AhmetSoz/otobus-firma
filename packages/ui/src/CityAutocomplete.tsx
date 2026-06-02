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

  // Filter cities by search term
  const filteredCities = React.useMemo(() => {
    if (!query || (selectedCity && selectedCity.name === query)) {
      return cities;
    }
    const foldedQuery = foldTurkish(query);
    return cities.filter((city) => foldTurkish(city.name).includes(foldedQuery));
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

  return (
    <div ref={containerRef} className={`flex flex-col gap-1.5 w-full relative ${className}`}>
      {label && (
        <label className="text-sm font-semibold text-gray-700 tracking-wide">
          {label}
        </label>
      )}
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
          className={`w-full px-4 py-2.5 rounded-xl border bg-white text-gray-800 text-sm shadow-sm transition-all duration-200 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 pr-10 ${
            error ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : 'border-gray-300'
          }`}
        />
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {isOpen && (
        <div className="absolute top-[calc(100%+4px)] left-0 right-0 z-50 max-h-60 overflow-y-auto bg-white rounded-xl border border-gray-100 shadow-xl py-1">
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
                className={`w-full text-left px-4 py-2 text-sm hover:bg-indigo-50 hover:text-indigo-600 transition-colors flex items-center justify-between ${
                  city.id === value ? 'bg-indigo-50/50 text-indigo-600 font-semibold' : 'text-gray-700'
                }`}
              >
                <span>{city.name}</span>
                {city.plateCode && (
                  <span className="text-xs text-gray-400 font-mono">({city.plateCode})</span>
                )}
              </button>
            ))
          ) : (
            <div className="px-4 py-3 text-sm text-gray-400 text-center">
              Sonuç bulunamadı
            </div>
          )}
        </div>
      )}

      {error && <span className="text-xs text-red-500 font-medium pl-1">{error}</span>}
    </div>
  );
};
