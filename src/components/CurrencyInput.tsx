import React, { useState, useEffect } from 'react';
import { formatCurrency } from '../domain/rules/engine';

interface CurrencyInputProps {
  value: number;
  onChange: (val: number) => void;
  error?: string;
  className?: string;
}

export function CurrencyInput({ value, onChange, error, className = '' }: CurrencyInputProps) {
  const [displayValue, setDisplayValue] = useState(value ? formatCurrency(value) : '');

  useEffect(() => {
    setDisplayValue(value ? formatCurrency(value) : '');
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const numValue = parseInt(rawValue, 10);
    
    if (isNaN(numValue)) {
      setDisplayValue('');
      onChange(0);
    } else {
      setDisplayValue(formatCurrency(numValue));
      onChange(numValue);
    }
  };

  const handleBlur = () => {
    if (!value) {
      setDisplayValue('');
    } else {
      setDisplayValue(formatCurrency(value));
    }
  };

  return (
    <div className="relative">
      <input
        type="text"
        value={displayValue}
        onChange={handleChange}
        onBlur={handleBlur}
        className={`w-full px-4 py-3 rounded-xl border ${error ? 'border-red-500 focus:ring-red-500/20' : 'border-gray-200 dark:border-emerald-800/70 focus:border-[#146C43] dark:focus:border-emerald-500 focus:ring-[#146C43]/20'} focus:ring-2 outline-none transition-all pr-16 text-gray-900 dark:text-gray-100 bg-white dark:bg-[#15211A] font-medium text-lg placeholder-gray-400 dark:placeholder-gray-500 ${className}`}
        placeholder="Nhập số tiền gửi"
      />
      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-300 font-bold pointer-events-none">
        VNĐ
      </div>
    </div>
  );
}
