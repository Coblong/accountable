import { Plus, Search } from "lucide-react";
import { Button } from "../../components/Button";
import type { BoardFilter } from "../../lib/pipeline";

const FILTERS: { key: BoardFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "late", label: "Late" },
  { key: "month", label: "Closing this month" },
];

interface Props {
  search: string;
  onSearch: (text: string) => void;
  filter: BoardFilter;
  onFilter: (filter: BoardFilter) => void;
  onAdd: () => void;
}

/** PIP-7: search and quick filters, then Add deal. */
export function BoardToolbar({ search, onSearch, filter, onFilter, onAdd }: Props) {
  return (
    <div className="page-actions">
      <div className="search">
        <Search size={16} aria-hidden="true" />
        <input className="input" type="search" placeholder="Search deals" aria-label="Search deals" value={search} onChange={(e) => onSearch(e.target.value)} />
      </div>
      <div className="seg" role="group" aria-label="Show deals">
        {FILTERS.map((f) => (
          <button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => onFilter(f.key)}>
            {f.label}
          </button>
        ))}
      </div>
      <Button variant="primary" icon={<Plus size={16} aria-hidden="true" />} onClick={onAdd}>
        Add deal
      </Button>
    </div>
  );
}
