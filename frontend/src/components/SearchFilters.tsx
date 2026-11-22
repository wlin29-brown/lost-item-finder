import type { ListingCategory, ListingSearchFilters, ListingStatus } from "../../../../shared/types/Listing";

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
    <section aria-label="Listing filters">
      <label>
        Category
        <select
          value={filters.category ?? "all"}
          onChange={(event) => update("category", event.target.value as ListingCategory | "all")}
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

      <label>
        Listing type
        <select
          value={filters.status ?? "all"}
          onChange={(event) => update("status", event.target.value as ListingStatus | "all")}
        >
          <option value="all">Lost and found</option>
          <option value="lost">Lost</option>
          <option value="found">Found</option>
        </select>
      </label>

      <label>
        Location
        <input
          value={filters.location ?? ""}
          placeholder="Search campus locations"
          onChange={(event) => update("location", event.target.value)}
        />
      </label>

      <label>
        From
        <input
          type="date"
          value={filters.dateFrom ?? ""}
          onChange={(event) => update("dateFrom", event.target.value)}
        />
      </label>

      <label>
        To
        <input
          type="date"
          value={filters.dateTo ?? ""}
          onChange={(event) => update("dateTo", event.target.value)}
        />
      </label>
    </section>
  );
}
