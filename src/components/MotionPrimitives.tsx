import React, { useEffect, useRef, useState } from 'react';

interface LineRevealProps {
  lines: string[];
  className?: string;
  lineClassName?: string;
  immediate?: boolean;
  baseDelayMs?: number;
}

export function LineReveal({
  lines,
  className = '',
  lineClassName = '',
  immediate = false,
  baseDelayMs = 0,
}: LineRevealProps) {
  const [shown, setShown] = useState(immediate);
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (immediate) {
      setShown(true);
      return;
    }

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setShown(true);
      return;
    }

    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate]);

  if (immediate) {
    return (
      <span className={`block ${className}`}>
        {lines.map((line, i) => (
          <span key={line + i} className="block">
            <span className={`block ${lineClassName}`}>{line}</span>
          </span>
        ))}
      </span>
    );
  }

  return (
    <span ref={ref} className={`block ${className}`}>
      {lines.map((line, i) => (
        <span key={line + i} className="block overflow-hidden pb-[0.06em]">
          <span
            className={`mask-line-inner block ${shown ? 'is-visible' : ''} ${lineClassName}`}
            style={{ transitionDelay: `${baseDelayMs + i * 70}ms` }}
          >
            {line}
          </span>
        </span>
      ))}
    </span>
  );
}

interface WordRevealProps {
  leadText: string;
  mutedText?: string;
  className?: string;
  leadClassName?: string;
  mutedClassName?: string;
}

export function WordReveal({
  leadText,
  mutedText,
  className = '',
  leadClassName = 'text-[#F5EFE3]',
  mutedClassName = 'text-[#A7ABB5]',
}: WordRevealProps) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setShown(true);
      return;
    }

    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const leadWords = leadText.split(' ');
  const mutedWords = mutedText ? mutedText.split(' ') : [];

  return (
    <p ref={ref} className={className}>
      {leadWords.map((word, idx) => (
        <span
          key={`l-${idx}`}
          className={`word-reveal-item mr-[0.26em] inline-block ${leadClassName} ${
            shown ? 'is-visible' : ''
          }`}
          style={{ transitionDelay: `${idx * 30}ms` }}
        >
          {word}
        </span>
      ))}
      {mutedWords.map((word, idx) => (
        <span
          key={`m-${idx}`}
          className={`word-reveal-item mr-[0.26em] inline-block ${mutedClassName} ${
            shown ? 'is-visible' : ''
          }`}
          style={{ transitionDelay: `${(leadWords.length + idx) * 20}ms` }}
        >
          {word}
        </span>
      ))}
    </p>
  );
}

interface MagneticButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number;
}

export function MagneticButton({
  children,
  className = '',
  strength = 0.2,
  onMouseMove,
  onMouseLeave,
  ...rest
}: MagneticButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const rafRef = useRef(0);

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    onMouseMove?.(e);
    const el = btnRef.current;
    if (
      !el ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      return;
    }
    const { clientX, clientY } = e;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      const dx = Math.max(-8, Math.min(8, (clientX - (rect.left + rect.width / 2)) * strength));
      const dy = Math.max(-5, Math.min(5, (clientY - (rect.top + rect.height / 2)) * strength));
      el.style.transition =
        'transform 0.12s ease-out, background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease';
      el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
  };

  const handleLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    onMouseLeave?.(e);
    cancelAnimationFrame(rafRef.current);
    const el = btnRef.current;
    if (!el) return;
    el.style.transition =
      'transform 0.36s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease';
    el.style.transform = 'translate3d(0, 0, 0)';
  };

  return (
    <button
      ref={btnRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={className}
      {...rest}
    >
      {children}
    </button>
  );
}
