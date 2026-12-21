import { useMemo } from 'react';
import katex from 'katex';

interface MathBlockProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function MathBlock({ latex, displayMode = true, className = '' }: MathBlockProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
      });
    } catch {
      return null;
    }
  }, [latex, displayMode]);

  if (!html) {
    return (
      <code className={`font-mono-tech text-sm text-slate-800 ${className}`}>
        {latex}
      </code>
    );
  }

  return (
    <div
      className={`text-slate-900 select-text ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
