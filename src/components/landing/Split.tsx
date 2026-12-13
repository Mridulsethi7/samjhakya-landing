// Splits a line into words for word-by-word reveals. Screen readers get the whole sentence once.
import type { ElementType, ReactNode } from 'react';

export function SplitWords({
  text,
  as: Tag = 'span',
  className = '',
  wordClass = 'split-word',
  mask = false,
  lang,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  wordClass?: string;
  /** wrap each word in an overflow mask so it can rise from below */
  mask?: boolean;
  lang?: string;
}) {
  const words = text.split(' ');
  return (
    <Tag className={className} aria-label={text} lang={lang}>
      {words.map((w, i) => (
        <span key={i} aria-hidden>
          <span className={mask ? 'split-mask' : undefined}>
            <span className={wordClass}>{w}</span>
          </span>
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  );
}

/** "[ label ]" in mono. */
export function Bracket({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`bracket ${className}`}>{children}</span>;
}
