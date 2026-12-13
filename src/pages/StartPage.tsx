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
  { id: 'why', label: 'The problem' },
  { id: 'how', label: 'How it works' },
  { id: 'journey', label: 'After discharge' },
  { id: 'hospital', label: 'For hospitals' },
  { id: 'try', label: 'Try it' },
];

const FACTS = [
  { n: '31%', text: 'of discharge notes covered all four basics: diagnosis, medicines, lifestyle advice and follow-up.', src: 'Study at three Indian public hospitals' },
  { n: 'At home', text: 'doses get missed, brands get mixed up, medicines are stopped too early and warning signs are overlooked.', src: 'Common gaps after discharge' },
  { n: 'Too late', text: 'is when the hospital usually hears about it: when the patient comes back.', src: 'The gap SamjhaKya closes' },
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
  { day: 0, tick: 'Plan', title: 'The doctor speaks the plan. A nurse checks it, the doctor signs.', body: 'Medicines, timings, warning signs and the next visit. Families only ever hear a signed plan.' },
  { day: 0, tick: 'Explain', title: 'At the bedside, it explains in your language.', body: 'Hindi, Kannada, English or a mix. Then it asks you to say each part back.', quote: '“Ghar jaake yeh goli kab tak leni hai?”' },
  { day: 0, tick: 'Check', title: 'Each answer is checked against the plan.', body: 'An unclear answer counts as not understood yet.', quote: '“Jab tak dard hai, tab tak.”', verdict: 'Not understood, important' },
  { day: 0, tick: 'Re-explain', title: 'It explains again, simply. Then asks again.', body: '', quote: '“Yeh goli roz leni hai, dard na ho tab bhi. Doctor bolein tabhi band karna.”', dark: true },
  { day: 0, tick: 'Nurse', title: 'Anything still unclear goes to the nurse.', body: 'Before you leave, with exactly what was said.' },
  { day: 3, tick: 'Call', title: 'Day 3: a call to your own phone.', body: 'Which doses were given? Any warning signs? Danger signs are checked first and go straight to the nurse.', quote: '“Aaj kaunsi goliyan di? Koi nayi takleef?”' },
  { day: 5, tick: 'Problem', title: 'A new problem comes up at home.', body: 'Press one button and say it. A named person at the hospital owns it until you have understood the answer.', quote: `“${SAID.problem}”`, dark: true },
  { day: 7, tick: 'Call', title: 'Day 7: a second call.', body: 'Same check, same language. Anything new goes to the nurse.' },
  { day: 30, tick: 'Line', title: 'The family line stays open for 30 days.', body: 'Answers come only from advice the care team has approved.' },
];

const WAYS = [
  { to: '/home/ramesh', title: 'I’m family', body: 'Ask by voice. No typing.' },
  { to: '/session/ramesh', title: 'Try the bedside check', body: 'A few minutes, out loud, before you leave.' },
  { to: '/story', title: 'See one family’s story', body: 'Day 5 at home: a dentist visit.' },
];

const TOOLS: { to: string; label: string; path: string; note: string; external?: boolean }[] = [
  { to: '/home/ramesh', label: 'Family app', path: '/home', note: 'Your medicines, reminders and questions, in one place.' },
  { to: '/session/ramesh', label: 'Bedside voice check', path: '/session', note: 'On a ward tablet, before you leave.' },
  { to: '/call/ramesh', label: 'Day-3 call', path: '/call', note: 'A normal call to your phone. Warning signs go straight to the nurse.' },
  { to: '/line/ramesh', label: 'Family voice line', path: '/line', note: 'Thirty days of asking anything, by voice.' },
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
      gsap.utils.toArray<HTMLElement>('.section .h2, .section .lede, .reveal, .facts .fact, .way-row, .tool-row').forEach((el) => {
        gsap.fromTo(el, { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' } });
      });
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
      <a href="#why" className="skip-link">
        Skip to content
      </a>
      <LandingNav />
      <ZoomHero />
      <WhyItMatters />
      <Solution />
      <HowItWorks />
      <Journey />
      <Conversation />
      <ForHospitals />
      <TryIt />
      <SystemIndex />
      <LandingFooter />
    </div>
  );
}

// ---------- navigation ----------
function LandingNav() {
  const [current, setCurrent] = useState<string | null>(null);
  const [light, setLight] = useState(false);
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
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
      const hero = document.getElementById('top');
      const heroEnd = hero ? hero.offsetTop + hero.offsetHeight - 80 : window.innerHeight;
      // dark glass over the dive and dark sections, ivory glass over ivory pages
      const darkHere = y < heroEnd || !!document.elementFromPoint(window.innerWidth / 2, 40)?.closest('.bg-ink');
      setLight(!darkHere);
      setCompact(y > lastY + 2 && y > 300 ? true : y < lastY - 2 ? false : (c => c));
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    getLenis()?.[open ? 'stop' : 'start']();
  }, [open]);

  const go = (e: ReactMouseEvent, id: string) => {
    e.preventDefault();
    setOpen(false);
    scrollToId(id);
  };

  return (
    <>
      <header className={`pill-nav ${light ? 'is-light' : ''} ${compact && !open ? 'is-compact' : ''}`}>
        <a href="#top" onClick={(e) => go(e, 'top')} className="landing-mark" aria-label="SamjhaKya, back to the top">
          <MarkDot />
          <span className="wordmark">
            Samjha<span className="wordmark-kya">Kya</span>
          </span>
        </a>
        <nav aria-label="On this page" className="pn-links">
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} onClick={(e) => go(e, n.id)} className="pn-link" aria-current={current === n.id ? 'location' : undefined}>
              {n.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <Link to="/home/ramesh" className="pn-cta">
            Try it <ArrowRight size={14} aria-hidden />
          </Link>
          <button type="button" className="pn-menu" aria-expanded={open} aria-controls="landing-menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)}>
            {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
          </button>
        </div>
      </header>
      {open && (
        <div id="landing-menu" className="pn-sheet lg:hidden">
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
    </>
  );
}

function MarkDot() {
  // a speech bubble with a tick: "said it, understood it"
  return (
    <span className="brand-glyph relative grid h-[28px] w-[28px] place-items-center rounded-[8px] bg-signal" aria-hidden>
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="#F2F0EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7l-4 3.5v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z" />
        <path d="M8.5 11l2.3 2.3 4.7-4.6" />
      </svg>
    </span>
  );
}

// ---------- the solution, as five numbered statements ----------
function Solution() {
  const steps = [
    { big: 'The doctor speaks the plan.', small: 'Voice orders, read back for confirmation. Nothing is typed twice.' },
    { big: 'A nurse checks. The doctor signs.', small: 'Families only ever hear a plan a doctor has signed.' },
    { big: 'The family hears it in their language.', small: 'Hindi, Kannada or English, spoken, built from approved sentences.' },
    { big: 'They say it back.', small: 'Every answer is checked against the plan. Anything unclear is explained again.' },
    { big: 'At home, every problem gets an owner.', small: 'Spoken, triaged for danger signs first, and closed only when the family understands the answer.' },
  ];
  return (
    <section id="solution" className="section" aria-labelledby="solution-h">
      <div className="wrap">
        <p className="label reveal">What SamjhaKya does</p>
        <h2 id="solution-h" className="h2 mt-5 max-w-[1000px] reveal">Discharge, explained until it’s understood.</h2>
        <ol className="mt-16">
          {steps.map((st, i) => (
            <li key={st.big} className="statement reveal">
              <span className="label !text-signal-ink">[ {i + 1} ]</span>
              <p className="font-display font-medium text-[30px] sm:text-[40px] lg:text-[48px] leading-[1] tracking-[-0.03em]">{st.big}</p>
              <p className="col-start-2 lg:col-start-auto text-[17px] leading-relaxed text-ink-500 max-w-[440px]">{st.small}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ---------- how it works: the product itself, as live UI ----------
function HowItWorks() {
  const points = [
    { icon: Mic, title: 'Spoken, not read', body: 'Hindi, Kannada, English or a mix. No English sheet to decode, nothing to type.' },
    { icon: ShieldAlert, title: 'Checked against the signed plan', body: 'Answers are compared with what the doctor ordered. The instructions that matter most are checked most strictly.' },
    { icon: BellRing, title: 'A nurse steps in', body: 'If something important is still unclear after a second explanation, the nurse is told before the family leaves.' },
  ];
  return (
    <section id="how" className="section" aria-labelledby="how-h">
      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-14 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20 lg:items-center">
        <div>
          <h2 id="how-h" className="h2">Said back, in their own words.</h2>
          <p className="lede mt-6">
            A doctor speaks the orders, a nurse checks them and the doctor signs. SamjhaKya then explains that signed plan to the family in their language and asks them to put each part in their own words.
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
            Try the bedside check <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        <TabletDemo />
      </div>
    </section>
  );
}

function TabletDemo() {
  const steps: { n: number; label: string; tag?: { kind: 'bad' | 'ok'; text: string }; text?: string; family?: boolean; state?: 'bad' | 'ok' }[] = [
    { n: 1, label: 'Asks about the signed plan', text: '“Ghar jaake yeh goli kab tak leni hai?”' },
    { n: 2, label: 'Savitri answers, out loud', text: '“Jab tak dard hai, tab tak.”', family: true },
    { n: 3, label: 'Checked against the plan', tag: { kind: 'bad', text: 'Doesn’t match · important' }, state: 'bad' },
    { n: 4, label: 'Explains again, simply', text: '“Yeh goli roz leni hai, dard na ho tab bhi. Doctor bolein tabhi band karna.”' },
    { n: 5, label: 'Answers again', text: '“Roz deni hai. Doctor bolenge tabhi band karenge.”', family: true, tag: { kind: 'ok', text: 'Matches the plan' }, state: 'ok' },
  ];
  return (
    <figure className="relative" aria-label="Sample bedside check: a misunderstood answer is caught, explained again and then understood">
      <div className="tablet">
        <div className="flex items-center justify-between gap-3 border-b border-paper-300 px-5 sm:px-7 py-5">
          <div className="min-w-0">
            <p className="font-medium tracking-[-0.01em]">Discharge check · Ramesh K.</p>
            <p className="text-sm text-ink-500 truncate">Savitri, his wife, gives the medicines at home</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="demo-tag bg-paper-200 text-ink-500">Sample</span>
            <span className="rounded-full border border-paper-300 px-3 py-1 text-sm" lang="hi">हिन्दी</span>
          </div>
        </div>
        <ol className="grid gap-5 px-5 sm:px-7 py-6">
          {steps.map((st) => (
            <li key={st.n} className="demo-step">
              <span className={`demo-num ${st.state === 'bad' ? 'is-bad' : st.state === 'ok' ? 'is-ok' : ''}`} aria-hidden>
                {st.state === 'ok' ? <Check size={14} /> : st.n}
              </span>
              <div className="min-w-0">
                <p className="demo-label">
                  {st.family && <Mic size={12} aria-hidden />}
                  {st.label}
                  {st.tag && !st.text && <span className={`demo-tag ${st.tag.kind}`}>{st.tag.text}</span>}
                </p>
                {st.text && (
                  <p lang="hi" className={`${st.family ? 'bubble-family' : 'bubble-app'} text-[15px]`}>
                    {st.text}
                  </p>
                )}
                {st.tag && st.text && (
                  <p className="mt-2">
                    <span className={`demo-tag ${st.tag.kind}`}>
                      <Check size={12} aria-hidden /> {st.tag.text}
                    </span>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-paper-300 bg-paper-200/50 px-5 sm:px-7 py-4 text-sm">
          <div className="flex flex-wrap gap-2">
            <span className="chip chip-ok">
              <Check size={13} aria-hidden /> Medicine timing
            </span>
            <span className="chip">Warning signs</span>
            <span className="chip">Next visit</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-ink-500">
            <BellRing size={14} aria-hidden className="text-signal" /> Nurse told only if still unclear
          </span>
        </div>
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
          <h2 id="why-h" className="h2">Discharge is rushed. Understanding is rarely checked.</h2>
          <p className="lede mt-6 !text-paper/75">
            Instructions are given once, often in English, while the family is busy with bills and paperwork. People nod even when they haven’t
            understood, and the person who will give the medicines at home may not have been in the room.
          </p>
          <p className="mt-8 text-paper/90 leading-relaxed max-w-[520px]">
            Asking people to explain instructions back in their own words, called “teach-back”, reduced readmissions in{' '}
            <strong className="font-medium text-paper">5 of 6 studies</strong> in a 2021 systematic review. SamjhaKya makes time for it at every discharge, and keeps asking at home.
          </p>
        </div>
        <dl className="facts">
          {FACTS.map((f) => (
            <div key={f.src} className="fact">
              <dt className="font-display font-medium text-[40px] sm:text-[52px] leading-none tracking-[-0.045em] tabular-nums text-signal-300">{f.n}</dt>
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
              Discharge is the start, not the end.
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
                <span className="tabular-nums font-medium">Day {s.day}</span> {s.tick}
              </li>
            ))}
          </ol>
        </div>
        <div className="flex-1 flex items-center lg:mt-4">
          <ol className="journey-track flex flex-col lg:flex-row gap-4 lg:gap-5 px-5 sm:px-10 lg:px-12 pb-24 lg:pb-0 w-full lg:w-auto">
            {JOURNEY.map((s, i) => (
              <li key={i} className={`stop ${s.dark ? 'stop-dark' : ''}`}>
                <div>
                  <p className={`text-[13px] font-medium tabular-nums ${s.dark ? 'text-signal-300' : 'text-ink-400'}`}>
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
        <h2 id="voice-h" className="h2">Just talk. No forms, no reading.</h2>
        <p className="lede mt-6">
          At home, a family member presses one button and says what is wrong. Danger signs are checked first. Every other question gets an owner at the hospital, and closes only when the family explains the answer back.
        </p>
        <Link to="/story" className="link-arrow mt-10">
          Watch one family’s day 5 at home <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
      <figure className="convo-panel" aria-label="Day 5 at home: Savitri asks about the dentist, the doctor answers, and she explains it back">
        <ol className="relative space-y-6 max-w-[540px] w-full mx-auto">
          <li className="max-w-[90%]">
            <p className="who !text-paper/55">{STORY_PEOPLE.family}, day 5 at home</p>
            <p lang="hi" className="bubble-dark">“{SAID.problem}”</p>
          </li>
          <li className="ml-auto max-w-[90%]">
            <p className="who !text-paper/55 text-right">Her doctor</p>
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

// ---------- the hospital's side ----------
function ForHospitals() {
  const queue = [
    { level: 'Urgent', tone: 'bad', said: '“Saans phool rahi hai, raat se.”', who: 'Day 4 · Hindi', owner: 'Nurse Priya', due: 'Now', note: 'Danger sign. Family told to call 108.' },
    { level: 'Today', tone: 'warn', said: '“Dentist ne daant nikalne ko kaha hai.”', who: 'Day 5 · Hindi', owner: 'Dr. Rao', due: '4 pm', note: 'Medicine question for the doctor.' },
    { level: 'Routine', tone: 'calm', said: '“Tablets will finish on Friday.”', who: 'Day 9 · English', owner: 'Pharmacy', due: 'Tomorrow', note: 'Refill before supply runs out.' },
  ] as const;
  return (
    <section id="hospital" className="section" aria-labelledby="hospital-h">
      <div className="wrap">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <h2 id="hospital-h" className="h2 max-w-[640px] reveal">The hospital stays in the loop.</h2>
          <p className="lede reveal">Problems from home reach the nurse desk with an urgency, an owner and a due time. Nothing closes until the family has understood the answer.</p>
        </div>
        <div className="mt-14 grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <figure className="reveal">
            <div className="panel" aria-label="Sample nurse desk: open problems sorted by urgency">
              <div className="panel-head">
                <span className="font-medium">Open problems</span>
                <span className="demo-tag bg-paper-200 text-ink-500">Sample</span>
              </div>
              <ul>
                {queue.map((q) => (
                  <li key={q.said} className="queue-row">
                    <span className={`urgency urgency-${q.tone}`}>{q.level}</span>
                    <div className="min-w-0">
                      <p lang="hi" className="font-medium truncate">{q.said}</p>
                      <p className="text-sm text-ink-500 truncate">{q.who} · {q.note}</p>
                    </div>
                    <div className="hidden sm:block text-right text-sm shrink-0">
                      <p className="font-medium">{q.owner}</p>
                      <p className="text-ink-500">Due {q.due}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <figcaption className="mt-5 max-w-[520px]">
              <p className="font-medium">For nurses: one list, sorted by urgency.</p>
              <p className="mt-1 text-ink-500 leading-relaxed">Every problem has an owner and a due time. Urgent ones move to the next person if nobody responds.</p>
            </figcaption>
          </figure>
          <figure className="reveal">
            <div className="panel" aria-label="Sample doctor review: an order read back before signing">
              <div className="panel-head">
                <span className="font-medium">Plan review · v2</span>
                <span className="demo-tag bg-paper-200 text-ink-500">In development</span>
              </div>
              <div className="p-5 sm:p-6 grid gap-4">
                <div>
                  <p className="demo-label"><Mic size={12} aria-hidden /> Doctor says</p>
                  <p className="bubble-family text-[15px]">“Atorvastatin 40, once at night, continue.”</p>
                </div>
                <div>
                  <p className="demo-label">Read back</p>
                  <p className="bubble-app text-[15px]">Atorvastatin 40 mg · 1 tablet · at night · continue until the doctor stops it. Correct?</p>
                </div>
                <div className="rounded-2xl border border-paper-300 p-4">
                  <p className="demo-label !mb-1">What the family will hear</p>
                  <p lang="hi" className="text-[15px]">“Yeh goli roz raat ko leni hai. Doctor bolein tabhi band karna.”</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-ink-500">Checked by nurse · awaiting signature</span>
                  <span className="btn-primary !min-h-[38px] !px-4 !text-[14px] pointer-events-none">Sign with PIN</span>
                </div>
              </div>
            </div>
            <figcaption className="mt-5 max-w-[520px]">
              <p className="font-medium">For doctors: speak the orders, hear them back.</p>
              <p className="mt-1 text-ink-500 leading-relaxed">Preview the exact words the family will hear, then sign. Plans keep a version history and can be withdrawn.</p>
            </figcaption>
          </figure>
        </div>
        <p className="mt-14 max-w-[760px] text-ink-500 leading-relaxed reveal">
          <span className="font-medium text-ink">Where AI helps, and where it doesn’t.</span> AI turns speech into text, reads medicine strips, raises urgency and drafts staff notes.
          It never writes orders or medical advice, and never lowers urgency. When something is unclear, it stays silent and asks a person.
        </p>
      </div>
    </section>
  );
}

// ---------- three ways in ----------
function TryIt() {
  return (
    <section id="try" className="section" aria-labelledby="try-h">
      <div className="wrap">
        <h2 id="try-h" className="h2 max-w-[760px]">
          See it from the family’s side.
        </h2>
        <p className="lede mt-6">
          Built for any family taking someone home from hospital. The demo follows a sample heart patient; each new condition needs its own clinically reviewed medicines, instructions and danger signs.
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
        <h2 id="system-h" className="h2">What you’ll use</h2>
        <ul className="relative mt-12 border-t border-paper-300" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
          {TOOLS.map((t, i) => {
            const inner = (
              <>
                <span className="flex-1 font-display text-[24px] sm:text-[34px] tracking-[-0.03em] leading-none tool-label">{t.label}</span>
                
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
            <span className="text-[12px] font-medium text-signal-300">{active?.label}</span>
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
            <h2 className="h2 max-w-[640px]">Discharge shouldn’t be the last conversation between a hospital and a family.</h2>
            <Link to="/nurse" className="btn mt-10 bg-paper text-ink hover:bg-signal hover:text-paper !min-h-[48px] !px-6">
              Nurses: open the desk <ArrowRight size={16} aria-hidden />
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
          <span>Prototype. Sample patients and medicines, not clinician-approved and not medical advice. Phone calls are simulated.</span>
          <span>Samjha kya? Did you understand?</span>
        </div>
      </div>
    </footer>
  );
}
