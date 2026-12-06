import { useLocale } from "../i18n/locale";
import { useEffect, useId, useRef, useState } from "react";
import { Popover } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { searchText } from "../i18n/search-text";
import type { AppOption } from "./AppSelect";

type AppAutocompleteProps = {
  label: string;
  options: readonly AppOption[];
  name: string;
  value: string;
  onValueChange: (value: string) => void;
};

export const AppAutocomplete = ({
  label,
  options,
  name,
  value,
  onValueChange,
}: AppAutocompleteProps) => {
  const { tr } = useLocale();
  const id = useId();
  const listId = `${id}-list`;
  const control = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);

  const selected = options.find((option) => option.value === value);
  const filtered = options.filter((option) =>
    searchText(option.label).includes(searchText(query)),
  );
  const changeOpen = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setQuery("");
      setActive(-1);
    }
  };

  const choose = (option: AppOption) => {
    if (option.disabled) return;
    input.current?.focus();
    onValueChange(option.value);
    changeOpen(false);
  };

  useEffect(() => {
    if (open && active >= 0)
      document
        .getElementById(`${listId}-${active}`)
        ?.scrollIntoView({ block: "nearest" });
  }, [open, active, listId]);

  return (
    <div className="app-choice-field">
      <label htmlFor={id} id={`${id}-label`}>
        {label}
      </label>
      <input type="hidden" name={name} value={value} />
      <Popover.Root open={open} onOpenChange={changeOpen}>
        <Popover.Anchor asChild>
          <div
            ref={control}
            className="app-choice-control app-choice-picker"
            onClick={() => {
              input.current?.focus();
              changeOpen(true);
            }}
          >
            <input
              id={id}
              ref={input}
              role="combobox"
              autoComplete="off"
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls={open ? listId : undefined}
              aria-activedescendant={
                open && active >= 0 ? `${listId}-${active}` : undefined
              }
              value={open ? query : (selected?.label ?? "")}
              placeholder={open ? selected?.label : undefined}
              onFocus={() => changeOpen(true)}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(-1);
                changeOpen(true);
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Escape" && open) {
                  event.preventDefault();
                  changeOpen(false);
                }
                if (event.key === "Tab") changeOpen(false);
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  changeOpen(true);
                  const offset = event.key === "ArrowDown" ? 1 : -1;
                  const available = filtered.flatMap((option, index) =>
                    option.disabled ? [] : [index],
                  );
                  const position = available.indexOf(active);
                  const current = position < 0 && offset < 0 ? 0 : position;
                  setActive(
                    available[
                      (current + offset + available.length) % available.length
                    ] ?? -1,
                  );
                }
                if (event.key === "Enter" && open) {
                  event.preventDefault();
                  const option =
                    filtered[active] ??
                    (filtered.length === 1 ? filtered[0] : undefined);
                  if (option) choose(option);
                }
              }}
            />
            <ChevronDown size={16} aria-hidden="true" />
          </div>
        </Popover.Anchor>
        <Popover.Portal>
          <Popover.Content
            className="app-choice-menu app-picker-menu"
            sideOffset={6}
            collisionPadding={12}
            role="presentation"
            onOpenAutoFocus={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => event.preventDefault()}
            onInteractOutside={(event) => {
              if (
                event.target instanceof Element &&
                control.current?.contains(event.target)
              )
                event.preventDefault();
            }}
          >
            <div role="listbox" id={listId} aria-labelledby={`${id}-label`}>
              {!filtered.length && (
                <div className="app-choice-empty" role="status">
                  {tr.noOptions}
                </div>
              )}
              {filtered.map((option, index) => (
                <button
                  type="button"
                  key={option.value}
                  id={`${listId}-${index}`}
                  role="option"
                  tabIndex={-1}
                  className="app-choice-option"
                  data-active={active === index || undefined}
                  aria-selected={value === option.value}
                  disabled={option.disabled}
                  onPointerMove={() => setActive(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option)}
                >
                  {option.label}
                  {value === option.value && (
                    <Check size={15} aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
};
