'use client';

import { FieldError } from 'react-hook-form';

interface Option {
  value: string;
  label: string;
}

interface FormSelectProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  error?: FieldError;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
}

export function FormSelect({
  id,
  label,
  value,
  onChange,
  options,
  error,
  required,
  disabled,
  placeholder = 'Pilih...',
}: FormSelectProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <select
        id={id}
        name={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={`w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-sm dark:text-slate-100 transition-colors focus:outline-none focus:ring-2 ${
          error
            ? 'border-red-300 dark:border-red-900 focus:border-red-500 focus:ring-red-200 dark:focus:ring-red-900/20'
            : 'border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-blue-200 dark:focus:ring-blue-900/20'
        } ${disabled ? 'bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-600' : ''}`}
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <p className="text-xs text-red-600">{error.message}</p>
      )}
    </div>
  );
}
