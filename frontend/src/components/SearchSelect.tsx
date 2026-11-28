import * as Popover from "@radix-ui/react-popover";
import { Command } from "cmdk";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

export interface Option {
  value: number;
  label: string;
  hint?: string;
}

interface Props {
  id: string;
  options: Option[];
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder: string;
  emptyLabel?: string;
  invalid?: boolean;
  describedBy?: string;
}

/** A searchable dropdown with an empty option (FRM-3). */
export function SearchSelect({ id, options, value, onChange, placeholder, emptyLabel = "None", invalid, describedBy }: Props) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  const choose = (next: number | null) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          id={id}
          className="select-trigger"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
        >
          <span className={selected ? "" : "placeholder"}>{selected ? selected.label : placeholder}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="select-pop" align="start" sideOffset={4}>
          <Command label={placeholder}>
            <Command.Input placeholder="Search" aria-label={`Search ${placeholder.toLowerCase()}`} />
            <Command.List>
              <Command.Empty>No matches</Command.Empty>
              <Command.Item value={`__none__ ${emptyLabel}`} onSelect={() => choose(null)}>
                <span className="muted">{emptyLabel}</span>
              </Command.Item>
              {options.map((option) => (
                <Command.Item
                  key={option.value}
                  value={`${option.label} ${option.hint ?? ""} #${option.value}`}
                  onSelect={() => choose(option.value)}
                >
                  <span>{option.label}</span>
                  {option.hint && <span className="muted">{option.hint}</span>}
                </Command.Item>
              ))}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
