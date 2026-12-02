import type {
  ListingCategory,
  ListingSearchFilters,
  ListingStatus
} from "../../../shared/types/Listing";

interface SearchFiltersProps {
  filters: ListingSearchFilters;
  onChange: (filters: ListingSearchFilters) => void;
}

export function SearchFilters({ filters, onChange }: SearchFiltersProps) {
  function update<K extends keyof ListingSearchFilters>(
    key: K,
    value: ListingSearchFilters[K]
  ) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <div className="filters">
      <label className="field">
        <span>Category</span>
        <select
          value={filters.category ?? "all"}
          onChange={(event) =>
            update("category", event.target.value as ListingCategory | "all")
          }
        >
          <option value="all">All categories</option>
          <option value="electronics">Electronics</option>
          <option value="clothing">Clothing</option>
          <option value="accessories">Accessories</option>
          <option value="books">Books</option>
          <option value="id-cards">ID cards</option>
          <option value="keys">Keys</option>
          <option value="other">Other</option>
        </select>
      </label>

      <label className="field">
        <span>Listing type</span>
        <select
          value={filters.status ?? "all"}
          onChange={(event) =>
            update("status", event.target.value as ListingStatus | "all")
          }
        >
          <option value="all">Lost and found</option>
          <option value="lost">Lost</option>
          <option value="found">Found</option>
        </select>
      </label>

      <label className="field">
        <span>Campus location</span>
        <input
          value={filters.location ?? ""}
          placeholder="e.g. SciLi, Main Green"
          onChange={(event) => update("location", event.target.value)}
        />
      </label>

      <label className="field">
        <span>From date</span>
        <input
          type="date"
          value={filters.dateFrom ?? ""}
          onChange={(event) => update("dateFrom", event.target.value)}
        />
      </label>

      <label className="field">
        <span>To date</span>
        <input
          type="date"
          value={filters.dateTo ?? ""}
          onChange={(event) => update("dateTo", event.target.value)}
        />
      </label>
    </div>
  );
}
