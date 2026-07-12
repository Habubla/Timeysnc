import React from 'react';

/**
 * Reusable styled input with label and error state.
 */
export default function Input({
  label,
  error,
  id,
  className = '',
  ...rest
}) {
  return (
    <div className="input-group">
      {label && <label htmlFor={id}>{label}</label>}
      <input
        id={id}
        className={`input-field ${error ? 'error' : ''} ${className}`}
        {...rest}
      />
      {error && <span className="input-error">{error}</span>}
    </div>
  );
}
