import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { parseTicketSearch, buildTicketSearch } from '../../utils/ticketQuery.js';

export function HeaderSearch() {
  const location = useLocation();
  const navigate = useNavigate();
  const [draftState, setDraftState] = useState({ locationKey: '', value: '' });
  const [isMobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mobileInputRef = useRef(null);
  const committedSearch = location.pathname === '/tickets'
    ? parseTicketSearch(location.search).search
    : '';
  const value = draftState.locationKey === location.key
    ? draftState.value
    : committedSearch;

  useEffect(() => {
    if (isMobileSearchOpen) mobileInputRef.current?.focus();
  }, [isMobileSearchOpen]);

  function updateValue(nextValue) {
    setDraftState({ locationKey: location.key, value: nextValue });
  }

  function submitSearch(event) {
    event.preventDefault();
    const currentQuery = location.pathname === '/tickets'
      ? parseTicketSearch(location.search)
      : { sort: 'newest', status: '', priority: '', limit: 20 };
    const search = value.trim().slice(0, 100);
    const queryString = buildTicketSearch({
      ...currentQuery,
      search,
      page: 1,
    });

    navigate(queryString ? `/tickets?${queryString}` : '/tickets');
    setMobileSearchOpen(false);
  }

  return (
    <>
      <form
        aria-label="Search tickets"
        className="hidden items-center gap-1 rounded-xl border border-line bg-white pl-3 pr-1 lg:flex"
        onSubmit={submitSearch}
        role="search"
      >
        <label className="sr-only" htmlFor="header-ticket-search">Search tickets</label>
        <input
          autoComplete="off"
          className="w-36 bg-transparent py-2 text-sm text-ink outline-none placeholder:text-slate-400"
          id="header-ticket-search"
          maxLength={100}
          onChange={(event) => updateValue(event.target.value)}
          placeholder="Search tickets"
          type="search"
          value={value}
        />
        <button
          aria-label="Submit ticket search"
          className="icon-button size-9"
          type="submit"
        >
          <Search aria-hidden="true" size={17} />
        </button>
      </form>

      <button
        aria-controls="mobile-ticket-search"
        aria-expanded={isMobileSearchOpen}
        aria-label={isMobileSearchOpen ? 'Close ticket search' : 'Open ticket search'}
        className="icon-button lg:hidden"
        onClick={() => setMobileSearchOpen((open) => !open)}
        type="button"
      >
        <Search aria-hidden="true" size={18} />
      </button>

      {isMobileSearchOpen && (
        <form
          aria-label="Search tickets"
          className="absolute left-4 right-4 top-[64px] z-40 flex items-center gap-2 rounded-xl border border-line bg-white p-2 shadow-card lg:hidden"
          id="mobile-ticket-search"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setMobileSearchOpen(false);
          }}
          onSubmit={submitSearch}
          role="search"
        >
          <label className="sr-only" htmlFor="mobile-header-ticket-search">
            Search tickets
          </label>
          <input
            autoComplete="off"
            className="min-w-0 flex-1 rounded-lg px-2 py-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            id="mobile-header-ticket-search"
            maxLength={100}
            onChange={(event) => updateValue(event.target.value)}
            placeholder="Search tickets"
            ref={mobileInputRef}
            type="search"
            value={value}
          />
          <button className="button-primary min-h-9 px-3 py-2" type="submit">
            Search
          </button>
        </form>
      )}
    </>
  );
}
