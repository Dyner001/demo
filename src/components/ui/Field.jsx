import { forwardRef, useId } from 'react';

export function Field({ label, htmlFor, hint, error, required, children, className = '' }) {
  return (
    <div className={`field ${className}`.trim()}>
      {label ? (
        <label className="field__label" htmlFor={htmlFor}>
          {label}
          {required ? <span className="req" aria-hidden="true">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <span className="field__error" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="field__hint">{hint}</span>
      ) : null}
    </div>
  );
}

export const Input = forwardRef(function Input({ className = '', ...props }, ref) {
  return <input ref={ref} className={`input ${className}`.trim()} {...props} />;
});

export const Select = forwardRef(function Select({ className = '', children, ...props }, ref) {
  return (
    <select ref={ref} className={`select ${className}`.trim()} {...props}>
      {children}
    </select>
  );
});

export const Textarea = forwardRef(function Textarea({ className = '', rows = 4, ...props }, ref) {
  return <textarea ref={ref} rows={rows} className={`textarea ${className}`.trim()} {...props} />;
});

export function RangeField({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  format,
  unit,
  id,
  disabled = false,
}) {
  const autoId = useId();
  const inputId = id || autoId;
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  const shown = format ? format(value) : value;
  return (
    <div className="range-field">
      <div className="range-field__head">
        <label htmlFor={inputId} className="field__label">
          {label}
        </label>
        <output htmlFor={inputId} className="range-field__value">
          {shown}
          {unit ? ` ${unit}` : ''}
        </output>
      </div>
      <input
        id={inputId}
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ '--pct': `${pct}%` }}
        aria-valuetext={`${shown}${unit ? ` ${unit}` : ''}`}
      />
    </div>
  );
}

export function Switch({ checked, onChange, label, description, id, name, disabled }) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <label className="switch" htmlFor={inputId}>
      <input
        id={inputId}
        name={name}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="switch__track" aria-hidden="true" />
      <span>
        <span className="strong" style={{ fontSize: '0.87rem' }}>{label}</span>
        {description ? (
          <span className="field__hint" style={{ display: 'block' }}>
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}

export function Check({ checked, onChange, label, id }) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <label className="check" htmlFor={inputId}>
      <input id={inputId} type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
