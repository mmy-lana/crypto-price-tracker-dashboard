import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'sm';

/**
 * Shared button. `md` is a 44px touch target, `sm` is 36px — both above the
 * 24px minimum in WCAG 2.5.8. The focus ring comes from the global
 * `:focus-visible` rule so it is never lost to an `outline-none`.
 */
const BASE =
  'inline-flex select-none items-center justify-center gap-2 rounded-lg border text-sm font-medium ' +
  'transition-colors duration-150 touch-manipulation disabled:cursor-not-allowed disabled:opacity-50';

const VARIANTS: Record<Variant, string> = {
  primary: 'border-transparent bg-accent-solid text-white hover:bg-accent-solid-hover active:bg-accent-solid-active',
  secondary: 'border-line-strong bg-elevated text-ink hover:border-accent hover:text-accent-ink',
  ghost: 'border-transparent text-muted hover:bg-elevated hover:text-ink',
  danger: 'border-line-strong bg-transparent text-down hover:border-down hover:bg-down-solid/20',
};

const SIZES: Record<Size, string> = {
  md: 'min-h-11 px-3.5 py-2',
  sm: 'min-h-9 px-3 py-1.5 text-xs',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  block?: boolean;
}

export default function Button({ variant = 'secondary', size = 'md', block = false, className = '', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={`${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${block ? 'w-full' : ''} ${className}`} {...props} />;
}
