import { useLocale } from "../i18n/locale";
import { useEffect, useId, useRef, useState } from "react";
import { Popover } from "radix-ui";
import { Check, ChevronDown, Search } from "lucide-react";
import { searchText } from "../i18n/search-text";
import type { AppOption } from "./AppSelect";

type AppAutocompleteProps = {
  label: string;
  options: readonly (AppOption & { inputValue?: string })[];
  name: string;
  value: string;
  onValueChange: (value: string) => void;
  freeText?: boolean;
  placeholder?: string;
  maxLength?: number;
  onOptionSelect?: (value: string) => void;
  hideLabel?: boolean;
};

export const AppAutocomplete = ({
  label,
  options,
  name,
  value,
  onValueChange,
  freeText = false,
  placeholder,
  maxLength,
  onOptionSelect,
  hideLabel,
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
  const filtered = freeText ? options : options.filter((option) =>
    searchText(option.label).includes(searchText(query)),
  );
  const visible = open && (!freeText || filtered.length > 0);
  const changeOpen = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setQuery("");
      setActive(-1);
    }
  };

  const choose = (option: AppOption & { inputValue?: string }) => {
    if (option.disabled) return;
    input.current?.focus();
    const nextValue = freeText ? option.inputValue ?? option.label : option.value;
    onValueChange(nextValue);
    changeOpen(false);
    onOptionSelect?.(nextValue);
  };

  useEffect(() => {
    if (open && active >= 0)
      document
        .getElementById(`${listId}-${active}`)
        ?.scrollIntoView({ block: "nearest" });
  }, [open, active, listId]);

  return (
    <div className="app-choice-field">
      <label htmlFor={id} id={`${id}-label`} className={hideLabel ? "visually-hidden" : undefined}>
        {label}
      </label>
      {!freeText && <input type="hidden" name={name} value={value} />}
      <Popover.Root open={visible} onOpenChange={changeOpen}>
        <Popover.Anchor asChild>
          <div
            ref={control}
            className="app-choice-control app-choice-picker"
            onClick={() => {
              input.current?.focus();
              changeOpen(true);
            }}
          >
            {freeText && <Search size={16} aria-hidden="true" />}
            <input
              id={id}
              ref={input}
              name={freeText ? name : undefined}
              maxLength={maxLength}
              role="combobox"
              autoComplete="off"
              aria-autocomplete="list"
              aria-expanded={visible}
              aria-controls={visible ? listId : undefined}
              aria-activedescendant={
                visible && active >= 0 && active < filtered.length ? `${listId}-${active}` : undefined
              }
              value={freeText ? value : open ? query : (selected?.label ?? "")}
              placeholder={freeText ? placeholder : open ? selected?.label : undefined}
              onFocus={() => changeOpen(true)}
              onChange={(event) => {
                if (freeText) onValueChange(event.target.value);
                else setQuery(event.target.value);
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
                  const option = filtered[active] ?? (!freeText && filtered.length === 1 ? filtered[0] : undefined);
                  if (option || !freeText) event.preventDefault();
                  if (option) choose(option);
                }
              }}
            />
            {!freeText && <ChevronDown size={16} aria-hidden="true" />}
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
              {!freeText && !filtered.length && (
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
