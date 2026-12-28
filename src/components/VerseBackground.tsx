import React from 'react';

const LETTERS = ['V', 'E', 'R', 'S', 'E'] as const;

/**
 * Fixed, subtle, full-viewport background typography displaying V-E-R-S-E
 * vertically behind page content across all AppShell routes.
 * Pure CSS fixed layer with zero scroll listeners, excluded from print and screen readers.
 */
export const VerseBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      data-testid="verse-background"
      className="no-print pointer-events-none select-none fixed inset-0 z-0 overflow-hidden flex flex-col justify-between items-center py-1 sm:py-2"
    >
      {LETTERS.map((letter, idx) => (
        <span
          key={`${letter}-${idx}`}
          className="font-display font-extrabold uppercase block text-center leading-[0.80] tracking-[-0.04em]"
          style={{
            fontSize: 'clamp(4rem, min(28vw, 20.5dvh), 15rem)',
            color: 'rgba(24, 24, 27, 0.045)',
          }}
        >
          {letter}
        </span>
      ))}
    </div>
  );
};
