import React, { useEffect, useRef, useState } from 'react';

/**
 * Dependency-free animation helpers (no framer-motion needed).
 *
 *   useInView()   -> [ref, inView]   IntersectionObserver wrapper
 *   useCountUp()  -> number|string   requestAnimationFrame counter
 *   <Reveal>      -> scroll-reveal wrapper (fade + slide)
 *   <CountUp>     -> animated number that starts when scrolled into view
 */

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useInView({
  threshold = 0.15,
  rootMargin = '0px 0px -8% 0px',
  once = true,
} = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    // Older browsers / reduced motion: just show everything.
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once]);

  return [ref, inView];
}

export function useCountUp(
  target,
  { duration = 1600, start = true, decimals = 0 } = {}
) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!start) return undefined;

    if (prefersReducedMotion()) {
      setValue(target);
      return undefined;
    }

    let raf;
    let t0;

    const tick = (t) => {
      if (t0 === undefined) t0 = t;
      const progress = Math.min((t - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      setValue(target * eased);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, start]);

  return decimals > 0 ? value.toFixed(decimals) : Math.round(value);
}

const HIDDEN_OFFSETS = {
  up: 'translate-y-6',
  down: '-translate-y-6',
  left: 'translate-x-6',
  right: '-translate-x-6',
  none: '',
};

export const Reveal = ({
  children,
  delay = 0,
  direction = 'up',
  as: Tag = 'div',
  className = '',
  ...rest
}) => {
  const [ref, inView] = useInView();

  return (
    <Tag
      ref={ref}
      style={{ transitionDelay: inView ? `${delay}ms` : '0ms' }}
      className={`transition-[opacity,transform] duration-700 ease-out will-change-transform ${
        inView
          ? 'translate-x-0 translate-y-0 opacity-100'
          : `opacity-0 ${HIDDEN_OFFSETS[direction] || HIDDEN_OFFSETS.up}`
      } ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
};

export const CountUp = ({
  end,
  duration = 1600,
  decimals = 0,
  prefix = '',
  suffix = '',
  className = '',
}) => {
  const [ref, inView] = useInView({ threshold: 0.4 });
  const value = useCountUp(end, { duration, start: inView, decimals });

  return (
    <span ref={ref} className={className}>
      {prefix}
      {value}
      {suffix}
    </span>
  );
};
