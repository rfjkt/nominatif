'use client';

import { FieldError } from 'react-hook-form';

interface FormInputProps {
  id: string;
  label: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  error?: FieldError;
  required?: boolean;
  disabled?: boolean;
}

export function FormInput({
  id,
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  error,
  required,
  disabled,
}: FormInputProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-sm dark:text-slate-100 transition-colors focus:outline-none focus:ring-2 ${
          error
            ? 'border-red-300 dark:border-red-900 focus:border-red-500 focus:ring-red-200 dark:focus:ring-red-900/20'
            : 'border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-blue-200 dark:focus:ring-blue-900/20'
        } ${disabled ? 'bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-600' : ''}`}
      />
      {error && (
        <p className="text-xs text-red-600">{error.message}</p>
      )}
    </div>
  );
}
