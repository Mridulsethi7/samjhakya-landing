// The opening scroll: a Powers-of-Ten dive (after Until Labs' homepage) from the ward door, to the
// bedside, to the family's hands, to one pill, to inside the stent it protects. Each layer is a full
// picture whose centre is the next scene, so the camera only ever zooms into the centre.
// Swap the pictures in /public/zoom for real photos with the same names and framing.
import { useLayoutEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from './motion';

interface Level {
  src: string;
  alt: string;
  /** size of the field of view, as a power of ten in metres */
  exp: number;
  place: string;
  line: string;
  dark?: boolean;
}

export const LEVELS: Level[] = [
  { src: '/zoom/01-ward.webp', alt: 'A hospital corridor with two people at a bright doorway', exp: 1, place: 'Ward 4B · discharge day', line: 'What looks like a goodbye at the ward door,' },
  { src: '/zoom/02-bedside.webp', alt: 'A patient in bed while a family member holds a strip of tablets', exp: 0, place: 'The bedside', line: 'is a handover of every pill, every dose, every warning sign,' },
  { src: '/zoom/03-hands.webp', alt: 'Two hands holding a blister strip of tablets', exp: -1, place: 'Savitri’s hands', line: 'to someone who was never at the bedside.' },
  { src: '/zoom/04-pill.webp', alt: 'A single tablet marked 75', exp: -2, place: 'Clopidogrel 75 mg', line: 'Stop this one too early after a stent,' },
  { src: '/zoom/05-stent.webp', alt: 'Red blood cells and platelets inside a stent', exp: -5, place: 'Inside the stent', line: 'and blood can clot inside it again.', dark: true },
];

const Z = 5; // each layer fills 1/Z of the previous one when it first appears
const HOLD = 0.7; // extra scroll after the last layer, for the closing line

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 10^exp metres, written the way a lab readout would. */
export function formatScale(exp: number): string {
  const m = Math.pow(10, exp);
  if (m >= 1) return `${m.toFixed(m >= 10 ? 0 : 1)} m`;
  if (m >= 0.01) return `${(m * 100).toFixed(m >= 0.1 ? 0 : 1)} cm`;
  if (m >= 0.001) return `${(m * 1000).toFixed(1)} mm`;
  return `${(m * 1e6).toFixed(m >= 1e-5 ? 0 : 1)} µm`;
}

export default function ZoomHero({ ready }: { ready: boolean }) {
  const root = useRef<HTMLElement>(null);
  const reduced = typeof window !== 'undefined' && prefersReducedMotion();

  useLayoutEffect(() => {
    if (!ready || reduced || !root.current) return;
    const el = root.current;
    const layers = Array.from(el.querySelectorAll<HTMLElement>('.zl'));
    const lines = Array.from(el.querySelectorAll<HTMLElement>('.zline'));
    const readout = el.querySelector<HTMLElement>('.z-readout');
    const place = el.querySelector<HTMLElement>('.z-place');
    const close = el.querySelector<HTMLElement>('.z-close');
    const cue = el.querySelector<HTMLElement>('.z-cue');
    const bar = el.querySelector<HTMLElement>('.z-bar');
    const N = LEVELS.length;
    let lastPlace = -1;
    let lastDark = false;

    const render = (progress: number) => {
      const p = Math.min(N - 1, progress * (N - 1 + HOLD));
      layers.forEach((layer, i) => {
        const s = Math.pow(Z, p - i);
        // a layer arrives as a soft-edged window in the centre of the one before, then fills the frame
        const arrive = i === 0 ? 1 : smooth(i - 0.92, i - 0.2, p);
        const r = i === 0 ? 150 : 18 + 132 * smooth(i - 0.95, i - 0.05, p);
        const gone = i < N - 1 && p >= i + 1; // fully covered by the next layer
        layer.style.visibility = arrive <= 0 || gone ? 'hidden' : 'visible';
        layer.style.opacity = String(arrive);
        layer.style.transform = `scale(${s})`;
        const mask = r >= 149 ? 'none' : `radial-gradient(ellipse 50% 50% at 50% 50%, #000 ${r * 0.45}%, transparent ${r * 0.62}%)`;
        layer.style.maskImage = mask;
        layer.style.webkitMaskImage = mask;
      });
      // the readout runs continuously on a log scale between levels
      const k = Math.floor(p);
      const f = p - k;
      const exp = k >= N - 1 ? LEVELS[N - 1].exp : LEVELS[k].exp + (LEVELS[k + 1].exp - LEVELS[k].exp) * f;
      if (readout) readout.textContent = formatScale(exp);
      const nearest = Math.min(N - 1, Math.round(p));
      if (nearest !== lastPlace && place) {
        lastPlace = nearest;
        place.textContent = LEVELS[nearest].place;
      }
      // text colour follows the picture actually filling the frame, not the nearest level
      const covering = layers.reduce((top, _l, i) => (smooth(i - 0.92, i - 0.2, p) > 0.85 || i === 0 ? i : top), 0);
      const dark = !!LEVELS[covering].dark && p > covering - 0.12;
      if (dark !== lastDark) {
        lastDark = dark;
        el.dataset.dark = dark ? 'true' : 'false';
      }
      lines.forEach((line, i) => {
        // each line is lit while its layer fills the frame
        const o = i === 0 ? 1 - smooth(0.35, 0.6, p) : smooth(i - 0.45, i - 0.15, p) * (i === N - 1 ? 1 : 1 - smooth(i + 0.35, i + 0.6, p));
        line.style.opacity = String(o);
        line.style.transform = `translateY(${(1 - o) * 24}px)`;
      });
      const raw = progress * (N - 1 + HOLD);
      const outT = smooth(N - 1 + HOLD * 0.1, N - 1 + HOLD * 0.35, raw); // last line leaves first
      const endT = smooth(N - 1 + HOLD * 0.4, N - 1 + HOLD * 0.8, raw); // then "Samjha kya?" arrives
      if (close) {
        close.style.opacity = String(endT);
        close.style.transform = `translateY(${(1 - endT) * 30}px)`;
      }
      if (lines[N - 1]) lines[N - 1].style.opacity = String(Math.min(Number(lines[N - 1].style.opacity), 1 - outT));
      if (cue) cue.style.opacity = String(1 - smooth(0, 0.08, progress));
      if (bar) bar.style.transform = `scaleX(${progress})`;
    };

    render(0);
    const ctx = gsap.context(() => {
      gsap.from('.z-intro', { yPercent: 110, duration: 1.1, ease: 'power3.out', stagger: 0.08 });
      gsap.fromTo('.zl-0', { scale: 1.12 }, { scale: 1, duration: 2.2, ease: 'power3.out', clearProps: 'transform', onComplete: () => render(0) });
      gsap.to({}, {
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.8,
          onUpdate: (self) => render(self.progress),
        },
      });
    }, el);
    return () => ctx.revert();
  }, [ready, reduced]);

  if (reduced) {
    // No motion: the five scales as a simple sequence of pictures with their lines.
    return (
      <section className="relative pt-24 sm:pt-28 pb-10" data-day="0" aria-label="From the ward door to inside the stent">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-12 grid gap-10">
          {LEVELS.map((l) => (
            <figure key={l.src} className="grid gap-4 lg:grid-cols-[1.2fr_1fr] lg:items-center">
              <img src={l.src} alt={l.alt} className="w-full aspect-[16/10] object-cover rounded-2xl" />
              <figcaption>
                <p className="font-mono text-xs uppercase tracking-[0.06em] text-ink-500">
                  {formatScale(l.exp)} · {l.place}
                </p>
                <p className="mt-3 font-display text-[32px] sm:text-[44px] leading-[1.06] tracking-[-0.035em]">{l.line}</p>
              </figcaption>
            </figure>
          ))}
          <p className="font-display text-[40px] sm:text-[64px] leading-none tracking-[-0.04em]">
            So we ask, out loud: <span className="text-signal-ink">Samjha kya?</span>
          </p>
        </div>
      </section>
    );
  }

  return (
    <section ref={root} className="zoom relative" style={{ height: `${(LEVELS.length + HOLD) * 115}vh` }} data-day="0" data-dark="false" aria-label="From the ward door to inside the stent">
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-ink">
        {/* the five nested pictures */}
        <div className="absolute inset-0" aria-hidden>
          {LEVELS.map((l, i) => (
            <img
              key={l.src}
              src={l.src}
              alt=""
              draggable={false}
              decoding="async"
              fetchPriority={i < 2 ? 'high' : 'auto'}
              className={`zl zl-${i} absolute inset-0 h-full w-full object-cover will-change-transform`}
              style={{ zIndex: i, visibility: i === 0 ? 'visible' : 'hidden', transformOrigin: '50% 50%' }}
            />
          ))}
          <div className="z-grain absolute inset-0 z-10" />
          <div className="absolute inset-0 z-10 bg-gradient-to-b from-black/10 via-transparent to-black/25" />
        </div>
        <ul className="sr-only">
          {LEVELS.map((l) => (
            <li key={l.src}>
              {formatScale(l.exp)}, {l.place}: {l.alt}. {l.line}
            </li>
          ))}
        </ul>

        {/* overlay: readout top-left, the line of the moment, the cue */}
        <div className="z-ui relative z-20 h-full max-w-[1440px] mx-auto px-5 sm:px-12 pt-24 sm:pt-28 pb-8 flex flex-col">
          <div className="shrink-0 overflow-hidden">
            <span className="z-intro inline-block font-mono text-[11px] sm:text-xs uppercase tracking-[0.06em] z-dim">
              [ Field of view · <span className="z-place">{LEVELS[0].place}</span> ]
            </span>
          </div>
          <div className="shrink-0 overflow-hidden mt-2">
            <p className="z-intro z-readout font-mono text-[18vw] sm:text-[12vw] lg:text-[148px] leading-[0.9] tracking-[-0.05em] tabular-nums" aria-hidden>
              {formatScale(LEVELS[0].exp)}
            </p>
          </div>

          <div className="relative flex-1" aria-hidden>
            {LEVELS.map((l) => (
              <p
                key={l.src}
                className="zline absolute inset-x-0 bottom-[12%] lg:bottom-auto lg:top-[30%] lg:left-[48%] max-w-[680px] font-display text-[34px] sm:text-[48px] lg:text-[56px] leading-[1.05] tracking-[-0.035em] opacity-0"
              >
                {l.line}
              </p>
            ))}
            <p className="z-close absolute inset-x-0 bottom-[12%] lg:bottom-auto lg:top-[26%] lg:left-[48%] max-w-[700px] opacity-0">
              <span className="block font-mono text-xs uppercase tracking-[0.06em] z-dim mb-4">So before the family leaves, we ask</span>
              <span className="block font-display text-[56px] sm:text-[88px] lg:text-[112px] leading-[0.92] tracking-[-0.05em]">
                Samjha <span className="text-signal">kya?</span>
              </span>
            </p>
          </div>

          <div className="shrink-0">
            <div className="h-px relative overflow-hidden mb-3">
              <div className="absolute inset-0 opacity-20" style={{ background: 'currentColor' }} />
              <div className="z-bar absolute inset-0 bg-signal origin-left scale-x-0" />
            </div>
            <div className="flex items-end justify-between gap-4 font-mono text-[11px] sm:text-xs uppercase tracking-[0.06em] z-dim">
              <span className="hidden sm:inline"><span className="normal-case">10 m → 10 µm</span> · Powers of ten</span>
              <span className="z-cue">[ Scroll to discover ]</span>
              <span className="hidden sm:inline">Voice teach-back · Hindi · Kannada · English</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
