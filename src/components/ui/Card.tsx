import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  /** Renders <section>, <article> or a plain div, so headings stay valid. */
  as?: 'section' | 'article' | 'div';
  labelledBy?: string;
}

export default function Card({ children, className = '', as = 'section', labelledBy }: CardProps) {
  const Tag = as;
  return (
    <Tag aria-labelledby={labelledBy} className={`rounded-xl border border-line bg-surface p-5 ${className}`}>
      {children}
    </Tag>
  );
}
