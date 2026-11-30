/**
 * Editor controls.
 *
 * Deliberately small and plain. The research's warning about guns.lol's
 * dashboard applies here too: a settings panel that exposes every field of a
 * 70-field object is not a settings panel, it is a data dump. These controls
 * cover the settings a profile owner actually reaches for, grouped so that
 * each group reads as one decision.
 */

import { cloneElement, isValidElement, useId, useRef, type ReactElement, type ReactNode } from 'react';

const CONTROL_CLASS =
  'w-full rounded-[10px] border border-shell-700 bg-shell-900 px-3 py-2 text-[13px] text-shell-100 placeholder:text-shell-400 focus:border-accent focus:outline-none transition-colors';

export interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  id?: string;
  /**
   * Set for a group of controls (a radio group) rather than a single input.
   * A `<label for>` cannot point at a group, so the label becomes a plain
   * caption and the group carries its own accessible name.
   */
  group?: boolean;
}

export function Field({ label, hint, error, children, id, group = false }: FieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;

  // Associate the label with the control it describes by giving the control
  // the same id. Controls that take an `id` all accept one.
  const child =
    !group && isValidElement(children)
      ? cloneElement(children as ReactElement<{ id?: string }>, { id: fieldId })
      : children;

  const labelClass = 'text-[10px] uppercase tracking-[0.16em] text-shell-300';

  return (
    <div className="flex flex-col gap-1.5">
      {group ? (
        <span className={labelClass}>{label}</span>
      ) : (
        <label htmlFor={fieldId} className={labelClass}>
          {label}
        </label>
      )}
      {child}
      {error ? (
        <p className="text-[11px] leading-snug text-[#ff8a7a]">{error}</p>
      ) : hint ? (
        <p className="text-[11px] leading-snug text-shell-400">{hint}</p>
      ) : null}
    </div>
  );
}

export interface TextInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'url' | 'number';
  id?: string;
  disabled?: boolean;
}

export function TextInput({
  value,
  onChange,
  placeholder,
  type = 'text',
  id,
  disabled,
}: TextInputProps) {
  return (
    <input
      id={id}
      type={type}
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      className={`${CONTROL_CLASS} disabled:opacity-50`}
    />
  );
}

export interface TextareaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  id?: string;
}

export function Textarea({
  value,
  onChange,
  placeholder,
  rows = 4,
  maxLength,
  id,
}: TextareaProps) {
  return (
    <textarea
      id={id}
      value={value}
      rows={rows}
      maxLength={maxLength}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      className={`${CONTROL_CLASS} resize-y leading-relaxed`}
    />
  );
}

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hint?: string;
  id?: string;
}

export function Toggle({ checked, onChange, label, hint, id }: ToggleProps) {
  const generated = useId();
  const inputId = id ?? generated;

  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={inputId} className="block text-[12.5px] text-shell-100">
          {label}
        </label>
        {hint ? <p className="mt-0.5 text-[11px] leading-snug text-shell-400">{hint}</p> : null}
      </div>
      <button
        id={inputId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-[20px] w-[36px] shrink-0 rounded-full border transition-colors ${
          checked ? 'border-accent bg-accent/30' : 'border-shell-600 bg-shell-800'
        }`}
      >
        <span
          className={`absolute top-[2px] h-[14px] w-[14px] rounded-full transition-all ${
            checked ? 'left-[18px] bg-accent' : 'left-[2px] bg-shell-400'
          }`}
        />
      </button>
    </div>
  );
}

export interface SliderProps {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  label: string;
  format?: (value: number) => string;
  id?: string;
}

export function Slider({
  value,
  onChange,
  min,
  max,
  step = 1,
  label,
  format,
  id,
}: SliderProps) {
  const generated = useId();
  const inputId = id ?? generated;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor={inputId} className="text-[10px] uppercase tracking-[0.16em] text-shell-300">
          {label}
        </label>
        <span className="font-mono text-[11px] text-shell-200">
          {format ? format(value) : value}
        </span>
      </div>
      <input
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-[18px] w-full"
        style={{ accentColor: 'var(--color-accent)' }}
      />
    </div>
  );
}

export interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  id?: string;
}

export function Select({ value, onChange, options, id }: SelectProps) {
  return (
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${CONTROL_CLASS} appearance-none bg-shell-900`}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value} className="bg-shell-900">
          {option.label}
        </option>
      ))}
    </select>
  );
}

export interface SegmentedProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  ariaLabel: string;
  id?: string;
}

export function Segmented({ value, onChange, options, ariaLabel, id }: SegmentedProps) {
  return (
    <div
      id={id}
      role="radiogroup"
      aria-label={ariaLabel}
      className="flex rounded-[10px] border border-shell-700 bg-shell-900 p-[3px]"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={`flex-1 rounded-[7px] px-2 py-[6px] text-[11.5px] transition-colors ${
              active
                ? 'bg-shell-700 text-shell-100'
                : 'text-shell-400 hover:text-shell-200'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export interface ColorInputProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  id?: string;
}

export function ColorInput({ value, onChange, label, id }: ColorInputProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const safe = /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000';

  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor={`${inputId}-swatch`}
        className="relative h-[34px] w-[34px] shrink-0 cursor-pointer overflow-hidden rounded-[9px] border border-shell-700"
        style={{ background: safe }}
      >
        <input
          id={`${inputId}-swatch`}
          type="color"
          value={safe}
          onChange={(event) => onChange(event.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>
      <input
        id={inputId}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className={`${CONTROL_CLASS} font-mono uppercase`}
      />
    </div>
  );
}

export interface FileInputProps {
  label: string;
  accept: string;
  fileName?: string;
  onFile: (file: File) => void;
  onClear?: () => void;
  error?: string;
  hint?: string;
}

export function FileInput({
  label,
  accept,
  fileName,
  onFile,
  onClear,
  error,
  hint,
}: FileInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] uppercase tracking-[0.16em] text-shell-300">{label}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-[9px] border border-shell-600 bg-shell-800 px-3 py-[7px] text-[12px] text-shell-100 transition-colors hover:border-shell-500 hover:bg-shell-700"
        >
          Choose file
        </button>
        <span className="min-w-0 flex-1 truncate text-[11.5px] text-shell-300">
          {fileName || 'No file chosen'}
        </span>
        {onClear && fileName ? (
          <button
            type="button"
            onClick={onClear}
            className="rounded-[8px] px-2 py-1 text-[11.5px] text-shell-400 transition-colors hover:text-[#ff8a7a]"
          >
            Remove
          </button>
        ) : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = '';
        }}
      />
      {error ? (
        <p className="text-[11px] leading-snug text-[#ff8a7a]">{error}</p>
      ) : hint ? (
        <p className="text-[11px] leading-snug text-shell-400">{hint}</p>
      ) : null}
    </div>
  );
}

/** A titled group of controls inside a panel. */
export function Group({
  title,
  children,
  description,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3.5 border-b border-shell-800 pb-5 last:border-b-0 last:pb-0">
      <div>
        <h3 className="text-[12px] font-semibold text-shell-100">{title}</h3>
        {description ? (
          <p className="mt-0.5 text-[11px] leading-snug text-shell-400">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
