import type { ReactNode } from 'react';

type Tone = 'neutral' | 'accent' | 'up' | 'down' | 'warn';

const TONES: Record<Tone, string> = {
  neutral: 'border-line-strong bg-elevated text-muted',
  accent: 'border-accent/40 bg-accent/10 text-accent-ink',
  up: 'border-up/40 bg-up/10 text-up',
  down: 'border-down/40 bg-down/10 text-down',
  warn: 'border-warn/50 bg-warn-surface text-warn-ink',
};

export default function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}>
      {children}
    </span>
  );
}
