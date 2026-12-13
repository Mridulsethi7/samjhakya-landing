// First-visit loader: the wordmark, a mono counter running 00 → 100 and a hairline filling in signal
// orange, then the whole sheet lifts away. Once per browser session; skipped for reduced motion.
import { useLayoutEffect, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from './motion';

const KEY = 'samjhakya.loaded';

function seen(): boolean {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export default function Loader({ onDone }: { onDone?: () => void }) {
  const [show] = useState(() => !seen() && !prefersReducedMotion());
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!show) {
      onDone?.();
      return;
    }
    const html = document.documentElement;
    html.style.overflow = 'hidden';
    const n = { v: 0 };
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          try {
            sessionStorage.setItem(KEY, '1');
          } catch {
            /* private mode */
          }
          html.style.overflow = '';
          setGone(true);
        },
      });
      tl.from('.loader-word', { yPercent: 110, duration: 0.8, ease: 'power3.out', stagger: 0.06 })
        .to(n, {
          v: 100,
          duration: 1.5,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (num.current) num.current.textContent = String(Math.round(n.v)).padStart(3, '0');
          },
        }, '<0.1')
        .to(bar.current, { scaleX: 1, duration: 1.5, ease: 'power2.inOut' }, '<')
        .to('.loader-word', { yPercent: -110, duration: 0.55, ease: 'power3.in', stagger: 0.04 })
        .add(() => onDone?.())
        .to(root.current, { yPercent: -100, duration: 0.9, ease: 'power4.inOut' }, '-=0.15');
    }, root);
    return () => {
      ctx.revert();
      html.style.overflow = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  if (!show || gone) return null;
  return (
    <div ref={root} className="fixed inset-0 z-[100] bg-ink text-paper flex flex-col justify-between p-5 sm:p-10" role="status" aria-label="Loading SamjhaKya">
      <div className="flex justify-between font-mono text-[11px] sm:text-xs uppercase tracking-[0.06em] text-paper/60">
        <span className="overflow-hidden"><span className="loader-word inline-block">Discharge teach-back</span></span>
        <span className="overflow-hidden"><span className="loader-word inline-block">Day 00</span></span>
      </div>
      <div className="overflow-hidden">
        <p className="loader-word font-display text-[16vw] sm:text-[11vw] leading-[0.9] tracking-[-0.05em]">
          Samjha<span className="text-signal">kya?</span>
        </p>
      </div>
      <div>
        <div className="h-px bg-paper/15 overflow-hidden">
          <div ref={bar} className="h-px bg-signal origin-left scale-x-0" />
        </div>
        <div className="mt-3 flex justify-between font-mono text-xs uppercase tracking-[0.06em] text-paper/60">
          <span className="overflow-hidden"><span className="loader-word inline-block">Did you understand?</span></span>
          <span ref={num} className="tabular-nums text-paper">000</span>
        </div>
      </div>
    </div>
  );
}
