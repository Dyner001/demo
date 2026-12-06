import { forwardRef } from 'react';
import { Link } from 'react-router-dom';

const VARIANTS = new Set(['primary', 'gold', 'ghost', 'soft', 'danger', 'danger-solid']);

export const Button = forwardRef(function Button(
  {
    variant = 'secondary',
    size,
    block = false,
    loading = false,
    icon: Icon,
    to,
    href,
    className = '',
    children,
    disabled,
    ...rest
  },
  ref
) {
  const classes = [
    'btn',
    VARIANTS.has(variant) ? `btn--${variant}` : '',
    size ? `btn--${size}` : '',
    block ? 'btn--block' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {loading ? <span className="spinner" aria-hidden="true" /> : Icon ? <Icon aria-hidden="true" /> : null}
      {children}
    </>
  );

  if (to && !disabled) {
    return (
      <Link to={to} className={classes} ref={ref} {...rest}>
        {content}
      </Link>
    );
  }
  if (href && !disabled) {
    return (
      <a href={href} className={classes} ref={ref} {...rest}>
        {content}
      </a>
    );
  }
  return (
    <button
      type="button"
      ref={ref}
      className={classes}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      {...rest}
    >
      {content}
    </button>
  );
});
