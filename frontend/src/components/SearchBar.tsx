interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    <label>
      Search listings
      <input
        type="search"
        value={value}
        placeholder="Try “blue water bottle”"
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
