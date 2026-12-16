import type { ReactNode } from "react";
export function Toggle({
  label,
  checked,
  change,
  help,
}: {
  label: string;
  checked: boolean;
  change: (value: boolean) => void;
  help?: string;
}) {
  return (
    <label className="setting-row">
      <span>
        {label}
        {help && <small>{help}</small>}
      </span>
      <span className="toggle">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => change(event.currentTarget.checked)}
        />
        <span className="toggle-track" aria-hidden="true" />
      </span>
    </label>
  );
}
export function Select<T extends string>({
  label,
  value,
  options,
  change,
  help,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  change: (value: T) => void;
  help?: ReactNode;
}) {
  return (
    <label className="setting-row select-field">
      <span>
        {label}
        {help && <small>{help}</small>}
      </span>
      <select
        value={value}
        onChange={(event) => {
          const option = options.find(([key]) => key === event.currentTarget.value);
          if (option) change(option[0]);
        }}
      >
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
