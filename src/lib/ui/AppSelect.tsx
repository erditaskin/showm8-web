import { useId } from "react";
import { Select } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";

export type AppOption = { value: string; label: string; disabled?: boolean };

type AppSelectProps = {
  label: string;
  value: string;
  options: readonly AppOption[];
  onValueChange: (value: string) => void;
};

export const AppSelect = ({ label, value, options, onValueChange }: AppSelectProps) => {
  const id = useId();
  return (
    <div className="app-choice-field">
      <label htmlFor={id}>{label}</label>
      <Select.Root value={value} onValueChange={onValueChange}>
        <Select.Trigger id={id} className="app-choice-control">
          <Select.Value />
          <Select.Icon asChild><ChevronDown size={16} aria-hidden="true" /></Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content className="app-choice-menu app-select-menu" position="popper" sideOffset={6} collisionPadding={12}>
            <Select.Viewport>
              {options.map((option) => (
                <Select.Item key={option.value} value={option.value} className="app-choice-option" disabled={option.disabled}>
                  <Select.ItemText>{option.label}</Select.ItemText>
                  <Select.ItemIndicator><Check size={15} aria-hidden="true" /></Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
};
