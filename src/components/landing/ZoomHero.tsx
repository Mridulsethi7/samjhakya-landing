// The opening: what SamjhaKya is and the two ways in, on the first screen; then a Powers-of-Ten dive
// from the ward door, to the bedside, to the family's hands, to one pill, to inside the stent it
// protects. One WebGL canvas draws the dive (zoomGl.ts); text and controls are plain DOM on top.
// Navigation inside the dive: a scale rail (click a scale to jump there) and "Skip the story".
// Swap the pictures in /public/zoom for photographs with the same names and centred framing.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { gsap, getLenis, prefersReducedMotion, ScrollTrigger } from './motion';
import { arrival, createZoomGl, ZOOM_FACTOR, type ZoomGl } from './zoomGl';

interface Level {
  src: string;
  alt: string;
  /** field of view as a power of ten, in metres */
  exp: number;
  place: string;
  short: string;
  line: string;
  dark?: boolean;
}

export const LEVELS: Level[] = [
  { src: '/zoom/01-ward.webp', alt: 'A sunlit cardiac ward on discharge day; a family waits beside an empty bed', exp: 0.89, place: 'Ward 4B · discharge day', short: 'Ward', line: 'Discharge day. Soon, the care moves home with you.' },
  { src: '/zoom/02-bedside.webp', alt: 'The bedside cabinet with the discharge sheet, a pill strip, a phone and a glass of water', exp: 0.19, place: 'The bedside', short: 'Bedside', line: 'Everything you take home is on this table.' },
  { src: '/zoom/03-strip.webp', alt: 'A blister strip on the discharge sheet, next to a phone showing a SamjhaKya dose reminder', exp: -0.51, place: 'Your discharge sheet', short: 'Medicines', line: 'Four medicines, four timings. One must never be skipped.' },
  { src: '/zoom/04-pill.webp', alt: 'A round coral tablet with a score line, sealed in its blister', exp: -1.21, place: 'Clopidogrel 75 mg', short: 'This pill', line: 'This one keeps the new stent in the heart open.' },
  { src: '/zoom/05-dissolve.webp', alt: 'The coral tablet dissolving into the bloodstream among red blood cells', exp: -1.66, place: 'In the bloodstream', short: 'Inside', line: 'Every dose stops blood from clotting inside the stent.', dark: true },
];

const IMAGE_ASPECT = 1.6;
const HOLD = 0.75; // scroll after the last scale, for the closing line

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

function scrollToY(y: number) {
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(y, { duration: 1.4, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

export default function ZoomHero() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [reduced] = useState(() => typeof window !== 'undefined' && prefersReducedMotion());
  const [glReady, setGlReady] = useState<boolean | null>(null); // null: loading, false: fallback
  const glRef = useRef<ZoomGl | null>(null);
  const redraw = useRef<() => void>(() => {});
  const [active, setActive] = useState(0);
  const N = LEVELS.length;

  // ---- WebGL renderer
  useEffect(() => {
    if (reduced || !canvas.current) return;
    let cancelled = false;
    createZoomGl(canvas.current, LEVELS.map((l) => l.src), IMAGE_ASPECT).then((gl) => {
      if (cancelled) return gl?.destroy();
      glRef.current = gl;
      setGlReady(!!gl);
      redraw.current(); // textures arrive after the first scroll frame: paint now, not on the next scroll
    });
    const onResize = () => {
      glRef.current?.resize();
      redraw.current();
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
      glRef.current?.destroy();
      glRef.current = null;
    };
  }, [reduced]);

  // ---- scroll → picture, text and controls
  useLayoutEffect(() => {
    if (reduced || glReady === null || !root.current) return;
    const el = root.current;
    const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s);
    const qa = (s: string) => Array.from(el.querySelectorAll<HTMLElement>(s));
    const layers = qa('.zl'); // DOM fallback pictures (only when WebGL is unavailable)
    const lines = qa('.zline');
    const offer = q('.z-offer');
    const readout = q('.z-readout');
    const readoutBox = q('.z-readout-box');
    const place = q('.z-place');
    const close = q('.z-close');
    const bar = q('.z-bar');
    const scrims = { light: q('.z-scrim-light'), dark: q('.z-scrim-dark') };
    let lastDark = -1;
    let lastActive = -1;
    let lastPlace = -1;
    let frame = 0;
    let pending = 0;

    const render = (progress: number) => {
      const raw = progress * (N - 1 + HOLD);
      const p = Math.min(N - 1, raw);

      // picture
      const k = Math.floor(p);
      const dark = LEVELS[N - 1].dark && p > N - 1.15 ? 1 : 0;
      if (glRef.current) glRef.current.draw(p, dark);
      else
        layers.forEach((layer, i) => {
          const a = arrival(i, p);
          const gone = i < N - 1 && p >= i + 1;
          layer.style.visibility = a <= 0 || gone ? 'hidden' : 'visible';
          layer.style.opacity = String(a);
          layer.style.transform = `scale(${Math.pow(ZOOM_FACTOR, p - i)})`;
        });

      // first screen: the offer leaves as the story starts
      const offerOut = smooth(0.02, 0.32, raw);
      if (offer) {
        offer.style.opacity = String(1 - offerOut);
        offer.style.transform = `translate3d(0, ${-offerOut * 40}px, 0)`;
        offer.style.visibility = offerOut >= 1 ? 'hidden' : 'visible';
      }

      // the readout: small while the offer leads, full size once the story does
      const grow = smooth(0.15, 0.5, raw);
      if (readoutBox) readoutBox.style.transform = `scale(${0.38 + 0.62 * grow})`;
      const exp = k >= N - 1 ? LEVELS[N - 1].exp : LEVELS[k].exp + (LEVELS[k + 1].exp - LEVELS[k].exp) * (p - k);
      if (readout) readout.textContent = formatScale(exp);

      // one line per scale, read in the same spot
      lines.forEach((line, i) => {
        const inT = i === 0 ? smooth(0.3, 0.55, raw) : smooth(i - 0.42, i - 0.12, raw);
        const outT = i === N - 1 ? smooth(N - 1 + HOLD * 0.1, N - 1 + HOLD * 0.35, raw) : smooth(i + 0.32, i + 0.58, raw);
        const o = inT * (1 - outT);
        line.style.opacity = String(o);
        line.style.transform = `translate3d(0, ${(1 - inT) * 28 - outT * 28}px, 0)`;
      });
      const endT = smooth(N - 1 + HOLD * 0.4, N - 1 + HOLD * 0.8, raw);
      if (close) {
        close.style.opacity = String(endT);
        close.style.transform = `translate3d(0, ${(1 - endT) * 32}px, 0)`;
      }
      if (bar) bar.style.transform = `scaleX(${progress})`;

      // text colour and scrim follow the picture actually filling the frame
      if (dark !== lastDark) {
        lastDark = dark;
        el.dataset.dark = dark ? 'true' : 'false';
        if (scrims.light) scrims.light.style.opacity = dark ? '0' : '1';
        if (scrims.dark) scrims.dark.style.opacity = dark ? '1' : '0';
      }
      const nearest = Math.min(N - 1, Math.round(p));
      if (nearest !== lastPlace && place) {
        lastPlace = nearest;
        place.textContent = LEVELS[nearest].place;
      }
      const act = raw < 0.15 ? -1 : nearest;
      if (act !== lastActive) {
        lastActive = act;
        setActive(act);
      }
    };

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        pending = self.progress;
        if (!frame) frame = requestAnimationFrame(() => { frame = 0; render(pending); });
      },
    });
    render(st.progress);
    redraw.current = () => render(st.progress);

    // the hero enters once, on load
    const ctx = gsap.context(() => {
      gsap.from('.z-enter', { y: 24, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: { each: 0.07, ease: 'power2.in' }, delay: 0.1, clearProps: 'transform,opacity' });
      gsap.from('.z-stage', { scale: 1.06, opacity: 0, duration: 1.4, ease: 'expo.out', clearProps: 'transform,opacity' });
    }, el);
    return () => {
      cancelAnimationFrame(frame);
      st.kill();
      ctx.revert();
    };
  }, [reduced, glReady, N]);

  // ---- navigation within the dive
  const levelY = (i: number) => {
    const el = root.current;
    if (!el) return 0;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    return top + span * ((i + 0.02) / (N - 1 + HOLD));
  };
  const skip = () => {
    const el = root.current;
    if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY + el.offsetHeight);
  };

  if (reduced) return <ReducedHero />;

  return (
    <section
      ref={root}
      id="top"
      className="zoom relative"
      style={{ height: `${(N + HOLD) * 110}vh` }}
      data-day="0"
      data-dark="false"
      aria-label="SamjhaKya: from the ward door to inside the stent"
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-[#a8957f]">
        {/* the picture */}
        <div className="z-stage absolute inset-0" aria-hidden>
          <canvas ref={canvas} className={`absolute inset-0 h-full w-full ${glReady === false ? 'hidden' : ''}`} />
          {glReady === false &&
            LEVELS.map((l, i) => (
              <img
                key={l.src}
                src={l.src}
                alt=""
                className="zl absolute inset-0 h-full w-full object-cover"
                style={{ zIndex: i, visibility: i === 0 ? 'visible' : 'hidden', transformOrigin: '50% 50%' }}
              />
            ))}
          {glReady === null && <img src={LEVELS[0].src} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          <div className="z-scrim-light absolute inset-0 transition-opacity duration-500" />
          <div className="z-scrim-dark absolute inset-0 opacity-0 transition-opacity duration-500" />
        </div>
        <p className="sr-only">
          A dive through five scales:{' '}
          {LEVELS.map((l) => `${formatScale(l.exp)}, ${l.place}: ${l.alt}. ${l.line}`).join(' ')} So before you leave, we ask one thing: Samjha kya?
        </p>

        <div className="z-ui relative z-10 h-full max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-12 pt-20 sm:pt-24 pb-6 sm:pb-8 flex flex-col">
          {/* readout: the measurement that drives the dive */}
          <div aria-hidden>
            <p className="z-enter font-mono text-[12px] sm:text-[13px] tracking-[0.02em] z-soft">
              Field of view · <span className="z-place">{LEVELS[0].place}</span>
            </p>
            <div className="z-readout-box mt-1 origin-top-left will-change-transform" style={{ transform: 'scale(0.38)' }}>
              <p className="z-enter z-readout font-mono font-medium text-[22vw] sm:text-[15vw] lg:text-[160px] leading-[0.86] tracking-[-0.05em] tabular-nums">
                {formatScale(LEVELS[0].exp)}
              </p>
            </div>
          </div>

          <div className="relative flex-1" />

          {/* the stage for words: the offer first, then one line per scale, then the question */}
          <div className="relative min-h-[300px] sm:min-h-[280px] lg:max-w-[760px]">
            <div className="z-offer absolute inset-x-0 bottom-0">
              <h1 className="z-enter font-display text-[40px] sm:text-[56px] lg:text-[68px] leading-[1.0] tracking-[-0.04em] text-balance">
                Taking someone home after heart treatment? Be sure about every medicine.
              </h1>
              <p className="z-enter mt-5 max-w-[560px] text-[17px] sm:text-lg leading-relaxed z-soft">
                Before you leave the ward, SamjhaKya asks you about each medicine, out loud, in Hindi, Kannada or English. If anything is unclear,
                it explains again, and your nurse knows before you go home.
              </p>
              <div className="z-enter mt-7 flex flex-col sm:flex-row gap-3">
                <Link to="/session/ramesh" className="btn-primary !min-h-[48px] !px-6 !text-[15px]">
                  Start the bedside check <ArrowRight size={16} aria-hidden />
                </Link>
                <Link to="/home/ramesh" className="btn-secondary z-btn-on-picture !min-h-[48px] !px-6 !text-[15px]">
                  Open the family app
                </Link>
              </div>
            </div>
            {LEVELS.map((l) => (
              <p
                key={l.src}
                aria-hidden
                className="zline absolute inset-x-0 bottom-0 font-display text-[36px] sm:text-[52px] lg:text-[64px] leading-[1.02] tracking-[-0.04em] text-balance opacity-0"
              >
                {l.line}
              </p>
            ))}
            <p className="z-close absolute inset-x-0 bottom-0 opacity-0" aria-hidden>
              <span className="block text-lg z-soft mb-3">So before you leave, we ask one thing:</span>
              <span className="block font-display text-[64px] sm:text-[96px] lg:text-[124px] leading-[0.9] tracking-[-0.05em]">
                Samjha <span className="text-signal">kya?</span>
              </span>
            </p>
          </div>

          {/* progress + skip */}
          <div className="mt-6 sm:mt-8 flex items-center gap-4">
            <div className="relative h-px flex-1 overflow-hidden" aria-hidden>
              <div className="absolute inset-0 z-track" />
              <div className="z-bar absolute inset-0 bg-signal origin-left" style={{ transform: 'scaleX(0)' }} />
            </div>
            <button type="button" onClick={skip} className="z-skip">
              Skip the story <ArrowDown size={14} aria-hidden />
            </button>
          </div>
        </div>

        {/* scale rail: where you are in the dive, and a way to jump */}
        <nav aria-label="Scales in the story" className="z-rail hidden md:flex">
          <ol>
            {LEVELS.map((l, i) => (
              <li key={l.src}>
                <button type="button" onClick={() => scrollToY(levelY(i))} aria-current={active === i ? 'step' : undefined} className="z-rail-item">
                  <span className="z-rail-mark" aria-hidden />
                  <span className="font-mono tabular-nums">{formatScale(l.exp)}</span>
                  <span className="z-rail-name">{l.short}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </section>
  );
}

/** Reduced motion: no dive. The offer, then the five scales as a plain sequence. */
function ReducedHero() {
  return (
    <section id="top" className="relative pt-24 sm:pt-28 pb-16" data-day="0" aria-label="SamjhaKya">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-12">
        <h1 className="font-display text-[40px] sm:text-[64px] leading-[1.0] tracking-[-0.04em] max-w-[900px]">
          Taking someone home after heart treatment? Be sure about every medicine.
        </h1>
        <p className="mt-5 max-w-[600px] text-lg leading-relaxed text-ink-700">
          Before you leave the ward, SamjhaKya asks you about each medicine, out loud, in Hindi, Kannada or English. If anything is unclear, it explains
          again, and your nurse knows before you go home.
        </p>
        <div className="mt-7 flex flex-col sm:flex-row gap-3">
          <Link to="/session/ramesh" className="btn-primary !min-h-[48px] !px-6">
            Start the bedside check <ArrowRight size={16} aria-hidden />
          </Link>
          <Link to="/nurse" className="btn-secondary !min-h-[48px] !px-6">
            Open the nurse desk
          </Link>
        </div>
        <ol className="mt-16 grid gap-10">
          {LEVELS.map((l) => (
            <li key={l.src} className="grid gap-4 lg:grid-cols-[1.2fr_1fr] lg:items-center">
              <img src={l.src} alt={l.alt} className="w-full aspect-[16/10] object-cover rounded-2xl" />
              <div>
                <p className="font-mono text-sm text-ink-500">
                  {formatScale(l.exp)} · {l.place}
                </p>
                <p className="mt-3 font-display text-[32px] sm:text-[44px] leading-[1.06] tracking-[-0.035em]">{l.line}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-12 font-display text-[44px] sm:text-[72px] leading-none tracking-[-0.045em]">
          So before you leave, we ask one thing: <span className="text-signal-ink">Samjha kya?</span>
        </p>
      </div>
    </section>
  );
}
