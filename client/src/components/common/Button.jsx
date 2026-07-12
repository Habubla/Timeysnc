import React from 'react';

/**
 * Reusable styled button with variants.
 *
 * @param {{ variant?: 'primary'|'secondary'|'ghost'|'danger', size?: 'sm'|'lg', block?: boolean, loading?: boolean, icon?: string, children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>} props
 */
export default function Button({
  variant = 'primary',
  size,
  block,
  loading,
  icon,
  children,
  className = '',
  disabled,
  ...rest
}) {
  const classes = [
    'btn',
    `btn-${variant}`,
    size && `btn-${size}`,
    block && 'btn-block',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button className={classes} disabled={disabled || loading} {...rest}>
      {loading && <span className="spinner" />}
      {!loading && icon && <span>{icon}</span>}
      {children}
    </button>
  );
}
