import { forwardRef, useState } from 'react';

const Input = forwardRef(({ className = '', label, error, type = 'text', showPassword = false, id, ...props }, ref) => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="mb-4">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          type={type === 'password' && showPassword && !isPasswordVisible ? 'text' : type}
          className={`block w-full rounded-lg border px-3 py-2 text-gray-900 placeholder-gray-500 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500 focus:border-blue-500 transition-all duration-200 ${error ? 'border-red-500 focus-visible:ring-red-500 focus:border-red-500' : 'border-gray-300'} ${className}`}
          {...props}
        />
        {showPassword && type === 'password' && (
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-700"
            onClick={() => setIsPasswordVisible((prev) => !prev)}
          >
            {isPasswordVisible ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
