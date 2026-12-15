import React, { useState } from 'react';

const BASE = 'w-full bg-[#FAF8F4] border p-3 rounded-xl text-sm outline-none focus:ring-2';
const BASE_SMALL = BASE.replace('text-sm', 'text-xs'); // smaller text for the admin forms

// A form box that shows a red message under itself once the visitor has left it,
// keeps the message until the entry is valid, and re-checks on every keystroke after that.
export const ValidatedInput = ({
  id, label, value, onChange, validate, earlyValidate, forceShow = false,
  as = 'input', type = 'text', rows = 4, placeholder, maxLength,
  inputMode, autoComplete, prefix, counter = false,     onPaste, testId, hideLabel = false, inputClassName = '', labelClassName = '', small = false,
}) => {
  const [touched, setTouched] = useState(false);
  const earlyError = earlyValidate ? earlyValidate(value) : '';
  const error = earlyError || (validate ? validate(value) : '');
  const showError = (touched || forceShow || !!earlyError) && !!error;
  const errId = `${id}-error`;

  const common = {
    id,
    value,
    placeholder,
    maxLength,
    onChange: (e) => onChange(e.target.value),
    onBlur: () => setTouched(true),
    onPaste,
    'data-testid': testId,
    'aria-invalid': showError ? 'true' : 'false',
    'aria-describedby': showError ? errId : undefined,
    className: `${small ? BASE_SMALL : BASE} ${showError ? 'border-red-400 focus:ring-red-300' : 'border-[#D5CFBF] focus:ring-[#4A6B5D]'} ${inputClassName}`,
  };

  const field = as === 'textarea'
    ? <textarea rows={rows} {...common} />
    : <input type={type} inputMode={inputMode} autoComplete={autoComplete} {...common} />;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : (labelClassName || 'block text-xs font-bold uppercase tracking-wider text-[#374151]')}>
        {label}
      </label>
      {prefix ? (
        <div className="flex items-center gap-2">
          <span className="px-3 py-3 bg-[#EFECE4] border border-[#D5CFBF] rounded-xl text-sm font-bold text-[#4B5563] select-none">
            {prefix}
          </span>
          {field}
        </div>
      ) : field}
      {showError && (
        <p id={errId} role="alert" className="text-sm text-red-600">{error}</p>
      )}
      {counter && maxLength ? (
        <p className="text-xs text-[#6B7280] text-right">{String(value || '').length}/{maxLength}</p>
      ) : null}
    </div>
  );
};