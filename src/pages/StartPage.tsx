// "/" — the front door (Until Labs-style language; see DESIGN.md).
// First screen: what SamjhaKya is, for whom, and two ways in. Then the page's one authored moment,
// a Powers-of-Ten dive from the ward door to inside the stent (ZoomHero), and a second, smaller one:
// the pinned day 0 → day 30 journey. Everything else stays still: it is read, not performed.
// Every link goes into the real app.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BellRing, Check, Menu, Mic, ShieldAlert, X } from 'lucide-react';
import { HOSPITAL_URL } from '../components/common';
import { SAID, SAMPLE_DOCTOR_ANSWER, STORY_PEOPLE } from '../components/story/script';
import ZoomHero from '../components/landing/ZoomHero';
import { gsap, getLenis, pad2, prefersReducedMotion, ScrollTrigger, useSmoothScroll } from '../components/landing/motion';

// ---------- content ----------
const NAV = [
  { id: 'how', label: 'How it works' },
  { id: 'why', label: 'Why it matters' },
  { id: 'journey', label: 'Day 0 to 30' },
  { id: 'try', label: 'Try it' },
];

const FACTS = [
  { n: '31%', text: 'of discharge notes covered all four basics: diagnosis, medicines, lifestyle advice and follow-up.', src: 'Study at three Indian public hospitals' },
  { n: '3 in 10', text: 'patients had stopped their blood thinners and statins six months after a heart attack.', src: '2025 Indian registry' },
  { n: '1 in 3', text: 'heart-failure patients was readmitted within a year.', src: 'Trivandrum Heart Failure Registry' },
];

interface Stop {
  day: number;
  tick: string;
  title: string;
  body: string;
  quote?: string;
  verdict?: string;
  dark?: boolean;
}
const JOURNEY: Stop[] = [
  { day: 0, tick: 'Plan', title: 'The hospital loads the discharge plan.', body: 'Medicines, doses, timings and warning signs, with the critical ones flagged.' },
  { day: 0, tick: 'Ask', title: 'At the bedside, it asks in the family’s language.', body: 'On a ward tablet. The patient or caregiver answers out loud, in Hindi, Kannada, English or a mix.', quote: '“Ghar jaake yeh khoon patla karne wali goli kab tak loge?”' },
  { day: 0, tick: 'Check', title: 'It checks each answer against the plan.', body: 'Understood, partly understood or wrong. Unclear answers count as wrong.', quote: '“Jab tak chest pain hai, tab tak.”', verdict: 'Wrong, critical' },
  { day: 0, tick: 'Re-explain', title: 'It re-explains simply, by voice. Then asks again.', body: '', quote: '“Yeh goli roz leni hai, dard na ho tab bhi. Doctor bolein tabhi band karna.”', dark: true },
  { day: 0, tick: 'Nurse', title: 'The nurse is alerted before the family leaves.', body: 'If a critical item is still wrong, with exactly what they said.' },
  { day: 3, tick: 'Call', title: 'It calls the caregiver’s ordinary phone.', body: 'No app, no reading, no typing. Red flags go to the nurse.', quote: '“Aaj kaunsi goliyan di? Pair mein soojan ya saans phoolna?”' },
  { day: 5, tick: 'Question', title: 'A new question comes up at home.', body: 'The family asks by voice. The hospital answers, and it closes only when they explain it back.', quote: `“${SAID.problem}”`, dark: true },
  { day: 7, tick: 'Call', title: 'The second call home.', body: 'Same check, same language. Anything outside the doctor’s plan goes to the nurse.' },
  { day: 30, tick: 'Line', title: 'The family line stays open for 30 days.', body: 'Answers come only from clinician-approved content; anything new goes to the nurse.' },
];

const WAYS = [
  { to: '/home/ramesh', title: 'I’m family', body: 'Ask by voice. No typing.' },
  { to: '/nurse', title: 'I’m the hospital', body: 'The desk, with the ward PIN.' },
  { to: '/story', title: 'See the story', body: 'Day 5, the dentist.' },
];

const TOOLS = [
  { to: '/session/ramesh', label: 'Bedside voice check', path: '/session', note: 'The teach-back on a ward tablet, before the family leaves.' },
  { to: '/call/ramesh', label: 'Day-3 call', path: '/call', note: 'A normal call to any phone. Red flags go straight to the nurse.' },
  { to: '/line/ramesh', label: 'Family voice line', path: '/line', note: 'Thirty days of asking anything, by voice.' },
  { to: '/outcomes', label: 'Outcomes for leadership', path: '/outcomes', note: 'Readmission risk, adherence and solved cases, counted from real events.' },
  { to: '/field', label: 'Field study', path: '/field', note: 'How families answer when it is not a demo.' },
  { to: HOSPITAL_URL, label: 'Hospital system', path: '/hospital', note: 'Aether Health, the ward dashboard it plugs into.', external: true },
];

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - 64;
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(y, { duration: 1.2, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

// ---------- page ----------
export default function StartPage() {
  useSmoothScroll();
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      // the second authored moment: day 0 → day 30, pinned and scrubbed sideways on wide screens
      const stops = gsap.utils.toArray<HTMLElement>('.stop');
      const setStop = (i: number) => {
        const d = JOURNEY[Math.max(0, Math.min(JOURNEY.length - 1, i))].day;
        document.querySelectorAll<HTMLElement>('[data-journey-day]').forEach((el) => (el.textContent = pad2(d)));
        document.querySelectorAll<HTMLElement>('.tick').forEach((t, k) => t.classList.toggle('is-on', k <= i));
        stops.forEach((s, k) => s.classList.toggle('is-active', k === i));
      };
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        const track = document.querySelector<HTMLElement>('.journey-track');
        if (!track) return;
        const distance = () => track.scrollWidth - window.innerWidth + 96;
        gsap.to(track, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: '.journey',
            pin: '.journey-pin',
            start: 'top top',
            end: () => `+=${distance()}`,
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              gsap.set('.journey-bar', { scaleX: self.progress });
              setStop(Math.round(self.progress * (JOURNEY.length - 1)));
            },
          },
        });
      });
      mm.add('(max-width: 1023px)', () => {
        stops.forEach((s, i) => ScrollTrigger.create({ trigger: s, start: 'top 60%', end: 'bottom 60%', onToggle: (self) => self.isActive && setStop(i) }));
      });
    }, root);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="landing bg-paper text-ink">
      <a href="#how" className="skip-link">
        Skip to content
      </a>
      <LandingNav />
      <ZoomHero />
      <HowItWorks />
      <WhyItMatters />
      <Journey />
      <Conversation />
      <TryIt />
      <SystemIndex />
      <LandingFooter />
    </div>
  );
}

// ---------- navigation ----------
function LandingNav() {
  const [current, setCurrent] = useState<string | null>(null);
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // where am I: the section whose top half holds the middle of the screen
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    ['top', ...NAV.map((n) => n.id)].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setSolid(y > window.innerHeight * 0.85);
      setHidden(y > lastY && y > 400);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
    getLenis()?.[open ? 'stop' : 'start']();
  }, [open]);

  const go = (e: ReactMouseEvent, id: string) => {
    e.preventDefault();
    setOpen(false);
    scrollToId(id);
  };

  return (
    <header className={`landing-nav ${solid ? 'is-solid' : ''} ${hidden && !open ? 'is-hidden' : ''}`}>
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-12 h-16 sm:h-[72px] flex items-center justify-between gap-6">
        <a href="#top" onClick={(e) => go(e, 'top')} className="landing-mark" aria-label="SamjhaKya, back to the top">
          <MarkDot />
          <span className="font-display text-[19px] tracking-[-0.03em]">SamjhaKya</span>
        </a>
        <nav aria-label="On this page" className="hidden lg:flex items-center gap-1">
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} onClick={(e) => go(e, n.id)} className="nav-item" aria-current={current === n.id ? 'location' : undefined}>
              {n.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/nurse" className="hidden sm:inline-flex nav-item">
            Nurse desk
          </Link>
          <Link to="/home/ramesh" className="btn-primary !min-h-[42px]">
            Try the family app
          </Link>
          <button type="button" className="lg:hidden nav-icon" aria-expanded={open} aria-controls="landing-menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)}>
            {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
          </button>
        </div>
      </div>
      {open && (
        <div id="landing-menu" className="landing-menu lg:hidden">
          <nav aria-label="On this page" className="flex flex-col">
            {NAV.map((n) => (
              <a key={n.id} href={`#${n.id}`} onClick={(e) => go(e, n.id)} className="landing-menu-link">
                {n.label}
                <ArrowRight size={20} aria-hidden />
              </a>
            ))}
            <Link to="/nurse" className="landing-menu-link">
              Nurse desk <ArrowUpRight size={20} aria-hidden />
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

function MarkDot() {
  return (
    <span className="relative h-[26px] w-[26px] rounded-full bg-ink grid place-items-center" aria-hidden>
      <svg viewBox="0 0 24 24" className="h-[13px] w-[13px]" fill="#F2F0EB">
        <path d="M9 2.5h6v6.5h6.5v6H15v6.5H9V15H2.5V9H9z" />
      </svg>
      <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-signal ring-2 ring-paper" />
    </span>
  );
}

// ---------- how it works: the product itself, as live UI ----------
function HowItWorks() {
  const points = [
    { icon: Mic, title: 'In their own words', body: 'Hindi, Kannada, English or a mix. No typing, no tick-boxes: free speech shows what they truly believe.' },
    { icon: ShieldAlert, title: 'Strict where it matters', body: 'Every answer is checked against the doctor’s plan. Unclear counts as wrong; critical medicines are flagged.' },
    { icon: BellRing, title: 'The nurse hears about it', body: 'If a critical answer is still wrong after re-explaining, the nurse is alerted before the family leaves.' },
  ];
  return (
    <section id="how" className="section" aria-labelledby="how-h">
      <div className="wrap grid gap-14 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20 lg:items-center">
        <div>
          <h2 id="how-h" className="h2">The family says it back. SamjhaKya checks every answer.</h2>
          <p className="lede mt-6">
            A ward tablet asks about each medicine and warning sign in the family’s language, listens to the answer, and re-explains until it is right.
          </p>
          <ul className="mt-10 grid gap-7">
            {points.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-paper" aria-hidden>
                  <Icon size={18} strokeWidth={1.75} />
                </span>
                <div>
                  <p className="font-medium text-[17px]">{title}</p>
                  <p className="mt-1 text-ink-500 leading-relaxed">{body}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/session/ramesh" className="link-arrow mt-10">
            Run the bedside check yourself <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        <TabletDemo />
      </div>
    </section>
  );
}

function TabletDemo() {
  return (
    <figure className="relative" aria-label="The bedside check on a ward tablet: a wrong answer is caught, re-explained and then understood">
      <div className="tablet">
        <div className="flex items-center justify-between gap-3 border-b border-paper-300 px-5 sm:px-6 py-4">
          <div>
            <p className="font-medium">Ramesh Kumar · discharge check</p>
            <p className="text-sm text-ink-500">Savitri, his wife, gives the medicines</p>
          </div>
          <span className="rounded-full border border-paper-300 px-3 py-1 text-sm">Hindi</span>
        </div>
        <ol className="grid gap-4 px-5 sm:px-6 py-6 text-[15px] sm:text-base">
          <li className="max-w-[88%]">
            <p className="who">SamjhaKya asks</p>
            <p lang="hi" className="bubble-app">“Ghar jaake yeh khoon patla karne wali goli kab tak loge?”</p>
          </li>
          <li className="ml-auto max-w-[88%] text-right">
            <p className="who inline-flex items-center gap-1.5">
              <Mic size={13} aria-hidden /> Savitri, out loud
            </p>
            <p lang="hi" className="bubble-family">“Jab tak chest pain hai, tab tak.”</p>
            <span className="chip chip-danger mt-2">
              <ShieldAlert size={13} aria-hidden /> Wrong, critical
            </span>
          </li>
          <li className="max-w-[88%]">
            <p className="who">SamjhaKya re-explains, then asks again</p>
            <p lang="hi" className="bubble-app">“Yeh goli roz leni hai, dard na ho tab bhi. Doctor bolein tabhi band karna.”</p>
          </li>
          <li className="ml-auto max-w-[88%] text-right">
            <p className="who inline-flex items-center gap-1.5">
              <Mic size={13} aria-hidden /> Savitri
            </p>
            <p lang="hi" className="bubble-family">“Roz deni hai. Doctor bolenge tabhi band karenge.”</p>
            <span className="chip chip-ok mt-2">
              <Check size={13} aria-hidden /> Understood
            </span>
          </li>
        </ol>
        <div className="flex flex-wrap gap-2 border-t border-paper-300 px-5 sm:px-6 py-4 text-sm">
          <span className="chip chip-ok">
            <Check size={13} aria-hidden /> Clopidogrel
          </span>
          <span className="chip">Aspirin</span>
          <span className="chip">Warning signs</span>
          <span className="chip">Follow-up</span>
        </div>
      </div>
      <div className="toast" role="presentation">
        <BellRing size={16} aria-hidden className="shrink-0 text-signal" />
        <span>
          <span className="block font-medium">Logged to the ward desk</span>
          <span className="block text-paper/70">Wrong once, understood after re-explaining. Her exact words are saved.</span>
        </span>
      </div>
    </figure>
  );
}

// ---------- why it matters: facts, set as a list, not a metric grid ----------
function WhyItMatters() {
  return (
    <section id="why" className="section bg-ink text-paper" aria-labelledby="why-h">
      <div className="wrap grid gap-14 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-20">
        <div>
          <h2 id="why-h" className="h2">Nobody checks what the family actually understood.</h2>
          <p className="lede mt-6 !text-paper/75">
            Discharge after a heart attack is a rushed talk at a crowded nursing station, plus a sheet in English medical shorthand. The person who will
            give the medicines was often never at the bedside.
          </p>
          <p className="mt-8 text-paper/90 leading-relaxed max-w-[520px]">
            The fix is proven. Teach-back, where patients explain the plan in their own words, cut readmissions in <strong className="font-medium text-paper">5 of 6 studies</strong>{' '}
            in a 2021 systematic review. Nurses rarely have time for it.
          </p>
        </div>
        <dl className="facts">
          {FACTS.map((f) => (
            <div key={f.src} className="fact">
              <dt className="font-mono text-[44px] sm:text-[56px] leading-none tracking-[-0.04em] tabular-nums text-signal-300">{f.n}</dt>
              <dd>
                <p className="text-[17px] sm:text-lg leading-relaxed">{f.text}</p>
                <p className="mt-2 text-sm text-paper/55">{f.src}</p>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

// ---------- day 0 → day 30 ----------
function Journey() {
  return (
    <section id="journey" className="journey relative" data-day="0" aria-labelledby="journey-h">
      <div className="journey-pin lg:h-[100svh] lg:overflow-hidden flex flex-col">
        <div className="wrap w-full pt-24 lg:pt-28 sticky top-0 lg:static z-10 bg-paper lg:bg-transparent pb-4 lg:pb-0">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 id="journey-h" className="h2 max-w-[560px]">
              From discharge to day 30.
            </h2>
            <p className="font-mono text-[56px] sm:text-[88px] lg:text-[104px] leading-[0.86] tracking-[-0.05em] tabular-nums" aria-hidden>
              Day <span className="text-signal-ink" data-journey-day>00</span>
            </p>
          </div>
          <div className="mt-8 hidden lg:block relative h-px bg-paper-300">
            <div className="journey-bar absolute inset-0 bg-signal origin-left scale-x-0" />
          </div>
          <ol className="mt-3 hidden lg:flex justify-between text-[13px] text-ink-400" aria-hidden>
            {JOURNEY.map((s, i) => (
              <li key={i} className="tick">
                <span className="font-mono tabular-nums">D{pad2(s.day)}</span> {s.tick}
              </li>
            ))}
          </ol>
        </div>
        <div className="flex-1 flex items-center lg:mt-4">
          <ol className="journey-track flex flex-col lg:flex-row gap-4 lg:gap-5 px-5 sm:px-10 lg:px-12 pb-24 lg:pb-0 w-full lg:w-auto">
            {JOURNEY.map((s, i) => (
              <li key={i} className={`stop ${s.dark ? 'stop-dark' : ''}`}>
                <div>
                  <p className={`font-mono text-[13px] tabular-nums ${s.dark ? 'text-signal-300' : 'text-ink-400'}`}>
                    Day {pad2(s.day)} · {i + 1} of {JOURNEY.length}
                  </p>
                  <h3 className="mt-3 font-display text-[26px] sm:text-[30px] leading-[1.08] tracking-[-0.03em]">{s.title}</h3>
                </div>
                <div className="mt-8">
                  {s.body && <p className={`text-[15px] leading-relaxed ${s.dark ? 'text-paper/80' : 'text-ink-700'}`}>{s.body}</p>}
                  {s.quote && (
                    <p lang="hi" className={`mt-3 ${s.dark ? 'text-lg leading-snug' : 'text-[15px] italic text-signal-ink'}`}>
                      {s.quote}
                      {s.verdict && (
                        <span className="chip chip-danger not-italic mt-2 !text-[13px]">
                          <ShieldAlert size={12} aria-hidden /> {s.verdict}
                        </span>
                      )}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

// ---------- day 5: the conversation ----------
function Conversation() {
  return (
    <section className="grid lg:grid-cols-2" aria-labelledby="voice-h">
      <div className="section !pb-0 lg:!pb-32 px-5 sm:px-10 lg:pl-12 lg:pr-16 lg:max-w-[720px] lg:ml-auto lg:w-full">
        <h2 id="voice-h" className="h2">Remove voice and there is no product left.</h2>
        <p className="lede mt-6">
          A tick-box quiz only tests whether someone recognises the right option. Free speech reveals what they truly believe. Many of these families
          cannot read the English sheet and never type. At home it runs as a normal call to any phone.
        </p>
        <Link to="/story" className="link-arrow mt-10">
          Watch day 5 play out on stage <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
      <figure className="convo-panel" aria-label="Day 5 at home: Savitri asks about the dentist, the doctor answers, and she explains it back">
        <ol className="relative space-y-6 max-w-[540px] w-full mx-auto">
          <li className="max-w-[90%]">
            <p className="who !text-paper/55">{STORY_PEOPLE.family}, day 5 at home</p>
            <p lang="hi" className="bubble-dark">“{SAID.problem}”</p>
          </li>
          <li className="ml-auto max-w-[90%]">
            <p className="who !text-paper/55 text-right">Her heart doctor</p>
            <p lang="hi" className="bubble-light">“{SAMPLE_DOCTOR_ANSWER}”</p>
          </li>
          <li className="max-w-[90%]">
            <p className="who !text-paper/55">SamjhaKya asks: “Toh ab aap kya karenge?”</p>
            <p lang="hi" className="bubble-dark">“{SAID.right}”</p>
          </li>
        </ol>
        <figcaption className="relative max-w-[540px] w-full mx-auto mt-8">
          <span className="chip chip-solved">
            <Check size={14} aria-hidden /> Solved: she explained it back
          </span>
        </figcaption>
      </figure>
    </section>
  );
}

// ---------- three ways in ----------
function TryIt() {
  return (
    <section id="try" className="section" aria-labelledby="try-h">
      <div className="wrap">
        <h2 id="try-h" className="h2 max-w-[760px]">
          A family says the problem in their own words. It closes only when they can explain the answer back.
        </h2>
        <p className="lede mt-6">
          For families caring for someone after heart treatment, by voice, in Hindi, Kannada and English. The hospital answers; SamjhaKya checks that the
          family understood.
        </p>
        <nav aria-label="Choose how you came" className="mt-14 border-t border-paper-300">
          {WAYS.map((w) => (
            <Link key={w.to} to={w.to} className="way-row group">
              <span className="way-fill" aria-hidden />
              <span className="relative flex-1 font-display text-[30px] sm:text-[44px] tracking-[-0.035em] leading-none">{w.title}</span>
              <span className="relative hidden md:block w-[320px] way-sub">{w.body}</span>
              <ArrowRight className="way-arrow relative" size={28} strokeWidth={1.5} aria-hidden />
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}

// ---------- every screen ----------
function SystemIndex() {
  const preview = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const move = useRef<{ x: (v: number) => void; y: (v: number) => void } | null>(null);
  useLayoutEffect(() => {
    if (!preview.current) return;
    move.current = {
      x: gsap.quickTo(preview.current, 'x', { duration: 0.5, ease: 'power3' }),
      y: gsap.quickTo(preview.current, 'y', { duration: 0.5, ease: 'power3' }),
    };
  }, []);
  const onMove = (e: ReactMouseEvent) => {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    move.current?.x(e.clientX - box.left);
    move.current?.y(e.clientY - box.top);
  };
  const active = hover === null ? null : TOOLS[hover];
  return (
    <section className="section !pt-8" aria-labelledby="system-h">
      <div className="wrap">
        <h2 id="system-h" className="h2">Every screen is live. Open any of them.</h2>
        <ul className="relative mt-12 border-t border-paper-300" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
          {TOOLS.map((t, i) => {
            const inner = (
              <>
                <span className="flex-1 font-display text-[24px] sm:text-[34px] tracking-[-0.03em] leading-none tool-label">{t.label}</span>
                <span className="hidden sm:block font-mono text-[13px] text-ink-400">{t.path}</span>
                {t.external ? <ArrowUpRight size={20} aria-hidden className="tool-arrow" /> : <ArrowRight size={20} aria-hidden className="tool-arrow" />}
              </>
            );
            const cls = 'tool-row group';
            return (
              <li key={t.label} onMouseEnter={() => setHover(i)}>
                {t.external ? (
                  <a href={t.to} className={cls}>
                    {inner}
                  </a>
                ) : (
                  <Link to={t.to} className={cls}>
                    {inner}
                  </Link>
                )}
              </li>
            );
          })}
          <div ref={preview} aria-hidden className={`tool-preview ${active ? 'is-on' : ''}`}>
            <span className="font-mono text-[12px] text-signal-300">{active?.path}</span>
            <span className="font-display text-[22px] leading-tight tracking-[-0.02em]">{active?.note}</span>
          </div>
        </ul>
      </div>
    </section>
  );
}

function LandingFooter() {
  const cols: { head: string; links: { to: string; label: string; external?: boolean }[] }[] = [
    { head: 'Family', links: [{ to: '/home/ramesh', label: 'Family’s phone' }, { to: '/session/ramesh', label: 'Bedside check' }, { to: '/call/ramesh', label: 'Day-3 call' }, { to: '/line/ramesh', label: 'Family line' }] },
    { head: 'Hospital', links: [{ to: '/nurse', label: 'Desk' }, { to: '/patients', label: 'Patients' }, { to: '/outcomes', label: 'Outcomes' }, { to: HOSPITAL_URL, label: 'Hospital system', external: true }] },
    { head: 'About', links: [{ to: '/story', label: 'The story' }, { to: '/field', label: 'Field study' }, { to: '/jury', label: 'Jury board' }] },
  ];
  return (
    <footer className="bg-ink text-paper">
      <div className="wrap pt-20 sm:pt-28 pb-8">
        <div className="grid gap-14 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="h2 max-w-[640px]">Curious whether your ward is ready?</h2>
            <Link to="/nurse" className="btn mt-10 bg-paper text-ink hover:bg-signal hover:text-paper !min-h-[48px] !px-6">
              Open the nurse desk <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-6 text-[15px]">
            {cols.map((c) => (
              <div key={c.head}>
                <p className="text-paper/50 text-sm">{c.head}</p>
                <ul className="mt-4 space-y-3">
                  {c.links.map((l) => (
                    <li key={l.label}>
                      {l.external ? (
                        <a className="foot-link" href={l.to}>
                          {l.label}
                        </a>
                      ) : (
                        <Link className="foot-link" to={l.to}>
                          {l.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-24 sm:mt-32 font-display text-[18vw] lg:text-[220px] leading-[0.8] tracking-[-0.06em] text-paper/[0.08] select-none" aria-hidden>
          Samjha kya?
        </p>
        <div className="mt-6 pt-6 border-t border-paper/15 flex flex-col sm:flex-row gap-3 justify-between text-sm text-paper/55">
          <span>Sample data for demonstration, not medical advice.</span>
          <span>Samjha kya? Did you understand?</span>
        </div>
      </div>
    </footer>
  );
}
