import { useEffect, useRef, useState } from 'react';

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = () => setReduced(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return reduced;
}

export function useRevealOnScroll<T extends HTMLElement = HTMLDivElement>(
  delayMs = 0
): {
  ref: React.RefObject<T>;
  visible: boolean;
  style: React.CSSProperties;
} {
  const ref = useRef<T>(null);
  const reduced = usePrefersReducedMotion();
  const [visible, setVisible] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.01, rootMargin: '160px 0px' }
    );
    observer.observe(el);

    // Safety fallback so sections never remain invisible on jump-links or automated full-page renders
    const timer = window.setTimeout(() => {
      setVisible(true);
      observer.disconnect();
    }, 650);

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [reduced]);

  return {
    ref,
    visible,
    style: reduced ? {} : { transitionDelay: `${delayMs}ms` },
  };
}

export function useCountUp(target: number, durationMs = 360): number {
  const reduced = usePrefersReducedMotion();
  const [value, setValue] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    if (reduced) {
      setValue(target);
      prevRef.current = target;
      return;
    }
    const startVal = prevRef.current;
    if (startVal === target) return;

    const startTime = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(startVal + (target - startVal) * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
        setValue(target);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs, reduced]);

  return value;
}
