interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    <label className="field search-field">
      <span>Keyword search</span>
      <input
        type="search"
        value={value}
        placeholder="Try “blue water bottle” or “AirPods”"
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
