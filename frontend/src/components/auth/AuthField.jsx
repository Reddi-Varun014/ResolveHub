import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function AuthField({
  autoComplete,
  error,
  hint,
  icon: Icon,
  id,
  label,
  maxLength,
  onChange,
  type = 'text',
  value,
}) {
  const [isPasswordVisible, setPasswordVisible] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword && isPasswordVisible ? 'text' : type;
  const describedBy = [
    hint ? `${id}-hint` : '',
    error ? `${id}-error` : '',
  ].filter(Boolean).join(' ') || undefined;

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <Icon
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          size={18}
        />
        <input
          aria-describedby={describedBy}
          aria-invalid={Boolean(error)}
          autoComplete={autoComplete}
          className={`auth-input ${error ? 'auth-input-error' : ''}`}
          id={id}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
          required
          type={inputType}
          value={value}
        />
        {isPassword && (
          <button
            aria-label={`${isPasswordVisible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            aria-pressed={isPasswordVisible}
            className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-ink focus-visible:outline"
            onClick={() => setPasswordVisible((visible) => !visible)}
            type="button"
          >
            {isPasswordVisible
              ? <EyeOff aria-hidden="true" size={18} />
              : <Eye aria-hidden="true" size={18} />}
          </button>
        )}
      </div>
      {hint && (
        <p className="mt-1.5 text-xs leading-5 text-slate-500" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="mt-1.5 text-sm text-red-700" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
