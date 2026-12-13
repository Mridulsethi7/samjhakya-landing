// "/" — the front door, in the Until-style editorial language (Figma: "SamjhaKya redesign").
// One motif carries the page: a day counter that runs from discharge (Day 00) to the 30 days at home.
// Smooth scroll (Lenis) + GSAP ScrollTrigger: a pinned hero whose lines scrub in, a scrubbed
// principle, counters that count up, a pinned horizontal journey on desktop, and a cursor preview.
// Everything still links into the real app: the three ways in, the story, the desk and every tool.
import { useLayoutEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckIcon } from '../components/Icons';
import { HOSPITAL_URL } from '../components/common';
import { SAID, SAMPLE_DOCTOR_ANSWER, STORY_PEOPLE } from '../components/story/script';
import GrainField from '../components/landing/GrainField';
import Loader from '../components/landing/Loader';
import { Bracket, SplitWords } from '../components/landing/Split';
import { gsap, pad2, prefersReducedMotion, ScrollTrigger, useSmoothScroll } from '../components/landing/motion';

// ---------- content ----------
const HERO_GROUPS: string[][] = [
  ['What looks like a goodbye at the ward door,', 'is also a handover.'],
  ['Every pill, every dose, every warning sign,', 'passed to someone who was never at the bedside.'],
  ['To know what a family understood,', 'a tick-box is not enough.', 'Ask them to say it back,', 'in their own words.'],
];

const WAYS = [
  { n: '01', to: '/home/ramesh', title: 'I’m family', body: 'Ask by voice. No typing.' },
  { n: '02', to: '/nurse', title: 'I’m the hospital', body: 'The desk, with the ward PIN.' },
  { n: '03', to: '/story', title: 'See the story', body: 'Day 5, the dentist.' },
];

const STATS = [
  { value: 31, suffix: '%', of: '', body: 'of discharge notes covered diagnosis, medicines, lifestyle advice and follow-up.', src: 'Study · three Indian public hospitals', accent: true },
  { value: 3, suffix: '', of: '/10', body: 'patients had stopped blood thinners and statins six months after a heart attack.', src: '2025 Indian registry' },
  { value: 1, suffix: '', of: '/3', body: 'heart-failure patients were readmitted within a year.', src: 'Trivandrum Heart Failure Registry' },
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
  { day: 0, tick: 'Bedside', title: 'At the bedside, it asks in the family’s language.', body: 'On a ward tablet. The patient or caregiver answers out loud, in Hindi, Kannada, English or a mix.', quote: '“Ghar jaake yeh khoon patla karne wali goli kab tak loge?”' },
  { day: 0, tick: 'Check', title: 'It checks each answer against the plan.', body: 'Understood, partly understood or wrong. Unclear answers count as wrong.', quote: '“Jab tak chest pain hai, tab tak.”', verdict: 'Wrong · critical' },
  { day: 0, tick: 'Re-explain', title: 'It re-explains simply, by voice. Then asks again.', body: '', quote: '“Yeh goli roz leni hai, dard na ho tab bhi. Doctor bolein tabhi band karna.”', dark: true },
  { day: 0, tick: 'Nurse', title: 'The nurse is alerted before the family leaves.', body: 'If a critical item is still wrong, with exactly what they said.' },
  { day: 3, tick: 'Call', title: 'It calls the caregiver’s ordinary phone.', body: 'No app, no reading, no typing. Red flags go to the nurse.', quote: '“Aaj kaunsi goliyan di? Pair mein soojan ya saans phoolna?”' },
  { day: 5, tick: 'Question', title: 'A new question comes up at home.', body: 'The family asks by voice. The hospital answers, and it closes only when they explain it back.', quote: `“${SAID.problem}”`, dark: true },
  { day: 7, tick: 'Call', title: 'The second call home.', body: 'Same check, same language. Anything outside the doctor’s plan goes to the nurse.' },
  { day: 30, tick: 'Line', title: 'The family line stays open for 30 days.', body: 'Answers come only from clinician-approved content; anything new goes to the nurse.' },
];

const TOOLS = [
  { to: '/session/ramesh', label: 'Bedside voice check', path: '/session', note: 'Day 00 · the teach-back on a ward tablet' },
  { to: '/call/ramesh', label: 'Day-3 call', path: '/call', note: 'Day 03 · a normal call to any phone' },
  { to: '/line/ramesh', label: 'Family voice line', path: '/line', note: 'Days 01–30 · ask anything, by voice' },
  { to: '/outcomes', label: 'Outcomes for leadership', path: '/outcomes', note: 'Readmission risk, adherence, solved cases' },
  { to: '/field', label: 'Field study', path: '/field', note: 'How families answer in the real world' },
  { to: HOSPITAL_URL, label: 'Hospital system', path: '/hospital', note: 'Aether Health, the ward dashboard', external: true },
];

// ---------- page ----------
export default function StartPage() {
  useSmoothScroll();
  const root = useRef<HTMLDivElement>(null);
  const warmth = useRef(0.35);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    if (!ready) return;
    const reduced = prefersReducedMotion();
    const readouts = () => Array.from(document.querySelectorAll<HTMLElement>('[data-day-readout]'));
    let shownDay = -1;
    const setDay = (d: number) => {
      if (d === shownDay) return;
      shownDay = d;
      for (const el of readouts()) el.textContent = pad2(d);
    };

    const ctx = gsap.context(() => {
      // nav: hide on scroll down, show on scroll up, get a paper backdrop once off the hero
      ScrollTrigger.create({
        start: 'top top',
        end: 'max',
        onUpdate: (self) => {
          const nav = document.querySelector('.landing-nav');
          if (!nav) return;
          nav.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > 200);
          nav.classList.toggle('is-solid', self.scroll() > window.innerHeight * 0.6);
        },
      });

      // sections announce their day to the readout in the nav
      gsap.utils.toArray<HTMLElement>('[data-day]').forEach((sec) => {
        ScrollTrigger.create({
          trigger: sec,
          start: 'top 55%',
          end: 'bottom 55%',
          onToggle: (self) => self.isActive && setDay(Number(sec.dataset.day)),
        });
      });

      if (reduced) {
        // no pin, no scrub: the hero becomes a plain section and every line is readable at once
        document.querySelector('.hero')?.classList.add('hero-static');
        gsap.set('.hw, .pw', { opacity: 1 });
        return;
      }

      // ---- hero: pinned via CSS sticky; the scrub moves the story along ----
      const groups = gsap.utils.toArray<HTMLElement>('.hero-group');
      const clock = { m: 30 };
      const clockEl = document.querySelector<HTMLElement>('.hero-clock');
      const hero = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
          onUpdate: (self) => (warmth.current = 0.35 + self.progress * 0.65),
        },
      });
      hero.to(clock, {
        m: 0,
        duration: groups.length * 2,
        onUpdate: () => {
          if (clockEl) clockEl.textContent = `00:${pad2(Math.floor(clock.m))}:${pad2(Math.floor((clock.m % 1) * 60))}`;
        },
      }, 0);
      groups.forEach((g, i) => {
        const words = g.querySelectorAll('.hw');
        const at = i * 2;
        if (i > 0) {
          hero.fromTo(g, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.4 }, at - 0.2);
          hero.fromTo(words, { opacity: 0.12 }, { opacity: 1, stagger: 0.08, duration: 0.3 }, at);
        }
        if (i < groups.length - 1) hero.to(g, { autoAlpha: 0, y: -60, duration: 0.5 }, at + 1.6);
      });
      hero.to('.hero-cue', { autoAlpha: 0, duration: 0.3 }, 0);

      // hero intro after the loader: the counter rises, then the first lines light up word by word
      gsap.from('.hero-intro', { yPercent: 110, duration: 1.1, ease: 'power3.out', stagger: 0.08 });
      gsap.fromTo(groups[0]?.querySelectorAll('.hw') ?? [], { opacity: 0.12 }, { opacity: 1, duration: 0.5, stagger: 0.06, ease: 'power2.out', delay: 0.5 });
      gsap.from('.landing-nav', { y: -20, autoAlpha: 0, duration: 0.8, ease: 'power3.out', delay: 0.3 });

      // ---- principle: words light up as you read ----
      gsap.fromTo('.pw', { opacity: 0.14 }, {
        opacity: 1,
        stagger: 0.05,
        ease: 'none',
        scrollTrigger: { trigger: '.principle-h', start: 'top 80%', end: 'bottom 40%', scrub: 0.5 },
      });

      // ---- generic reveals ----
      gsap.utils.toArray<HTMLElement>('.reveal').forEach((el) => {
        gsap.from(el, { y: 36, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
      });
      gsap.utils.toArray<HTMLElement>('.reveal-lines').forEach((el) => {
        gsap.from(el.querySelectorAll('.split-word'), {
          yPercent: 110,
          duration: 1,
          ease: 'power3.out',
          stagger: 0.035,
          scrollTrigger: { trigger: el, start: 'top 85%' },
        });
      });
      gsap.utils.toArray<HTMLElement>('.rule').forEach((el) => {
        gsap.from(el, { scaleX: 0, transformOrigin: 'left', duration: 1.2, ease: 'power3.inOut', scrollTrigger: { trigger: el, start: 'top 92%' } });
      });

      // ---- stats count up ----
      gsap.utils.toArray<HTMLElement>('.stat-num').forEach((el) => {
        const target = Number(el.dataset.to);
        const n = { v: 0 };
        gsap.to(n, {
          v: target,
          duration: 1.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 85%' },
          onUpdate: () => (el.textContent = String(Math.round(n.v))),
        });
      });

      // ---- journey: pinned horizontal track on wide screens, stacked on phones ----
      const mm = gsap.matchMedia();
      const stops = gsap.utils.toArray<HTMLElement>('.stop');
      const journeyDay = (i: number) => {
        const d = JOURNEY[Math.max(0, Math.min(JOURNEY.length - 1, i))].day;
        setDay(d);
        document.querySelectorAll<HTMLElement>('[data-journey-day]').forEach((el) => (el.textContent = pad2(d)));
        document.querySelectorAll<HTMLElement>('.tick').forEach((t, k) => t.classList.toggle('is-on', k <= i));
        stops.forEach((s, k) => s.classList.toggle('is-active', k === i));
      };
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
              journeyDay(Math.round(self.progress * (JOURNEY.length - 1)));
            },
          },
        });
      });
      mm.add('(max-width: 1023px)', () => {
        stops.forEach((s, i) => {
          ScrollTrigger.create({ trigger: s, start: 'top 60%', end: 'bottom 60%', onToggle: (self) => self.isActive && journeyDay(i) });
          gsap.from(s, { y: 40, autoAlpha: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: s, start: 'top 90%' } });
        });
      });

      // ---- conversation: bubbles arrive in order as you scroll ----
      gsap.from('.bubble', {
        y: 30,
        autoAlpha: 0,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.35,
        scrollTrigger: { trigger: '.convo', start: 'top 70%' },
      });
      gsap.from('.solved', { scale: 0.6, autoAlpha: 0, duration: 0.7, ease: 'back.out(2)', scrollTrigger: { trigger: '.solved', start: 'top 92%' } });
    }, root);

    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    return () => ctx.revert();
  }, [ready]);

  return (
    <div ref={root} className="landing bg-paper text-ink">
      <Loader onDone={() => setReady(true)} />
      <LandingNav />

      {/* 01 HERO */}
      <section className="hero relative h-[340vh]" data-day="0" aria-label="Introduction">
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          <GrainField warmthRef={warmth} className="absolute inset-0 h-full w-full" />
          <div className="relative h-full max-w-[1440px] mx-auto px-5 sm:px-12 pt-24 sm:pt-28 pb-8 flex flex-col">
            <div className="shrink-0 overflow-hidden">
              <Bracket className="hero-intro inline-block text-ink-500">Discharge · cardiology ward</Bracket>
            </div>
            <div className="shrink-0 overflow-hidden mt-2">
              <p className="hero-intro font-mono text-[22vw] sm:text-[13vw] lg:text-[148px] leading-[0.9] tracking-[-0.05em]" aria-label="Day 0">
                DAY <span data-day-readout>00</span>
              </p>
            </div>
            <div className="shrink-0 overflow-hidden mt-3">
              <p className="hero-intro font-mono text-xs uppercase tracking-[0.06em] text-ink-500">
                <span className="hero-clock tabular-nums text-ink">00:30:00</span> before the family leaves
              </p>
            </div>

            <div className="relative flex-1 mt-8 lg:mt-0">
              {HERO_GROUPS.map((lines, i) => (
                <div key={i} className={`hero-group ${i ? 'absolute inset-x-0 top-0 lg:top-[8%] opacity-0 invisible' : 'lg:absolute lg:inset-x-0 lg:top-[8%]'} lg:left-[48%] max-w-[680px]`}>
                  {lines.map((l) => (
                    <SplitWords key={l} text={l} as="p" wordClass="hw" className="font-display text-[34px] sm:text-[48px] lg:text-[54px] leading-[1.06] tracking-[-0.035em] mb-3" />
                  ))}
                </div>
              ))}
            </div>

            <div className="shrink-0 flex items-end justify-between gap-4 font-mono text-[11px] sm:text-xs uppercase tracking-[0.06em] text-ink-500">
              <span className="hidden sm:inline">Voice teach-back · Hindi · Kannada · English</span>
              <span className="hero-cue text-ink">[ Scroll to discover ]</span>
              <span>Day 00 → Day 30</span>
            </div>
          </div>
        </div>
      </section>

      {/* 02 PRINCIPLE + WAYS IN */}
      <section className="relative max-w-[1440px] mx-auto px-5 sm:px-12 pt-28 sm:pt-40 pb-24" data-day="0" aria-labelledby="principle">
        <Bracket className="text-ink-500">01 · The principle</Bracket>
        <h1 id="principle" className="principle-h mt-6 font-display text-[38px] sm:text-[60px] lg:text-[76px] leading-[1.02] tracking-[-0.04em] max-w-[1240px]">
          <SplitWords text="A family says the problem in their own words. It closes only when they can explain the answer back." wordClass="pw" />
        </h1>
        <p className="reveal mt-8 text-lg sm:text-xl leading-relaxed text-ink-700 max-w-[640px]">
          For families caring for someone after heart treatment, by voice, in Hindi, Kannada and English. The hospital answers; SamjhaKya checks that the
          family understood.
        </p>

        <nav aria-label="Choose how you came" className="mt-16 sm:mt-24">
          <div className="rule h-px bg-paper-300" />
          {WAYS.map((w) => (
            <Link key={w.n} to={w.to} className="way-row group">
              <span className="way-fill" aria-hidden />
              <span className="relative font-mono text-xs text-ink-400 group-hover:text-signal w-10 sm:w-20 shrink-0 transition-colors">{w.n}</span>
              <span className="relative flex-1 font-display text-[30px] sm:text-[44px] tracking-[-0.035em] leading-none">{w.title}</span>
              <span className="relative hidden md:block w-[320px] text-ink-500 group-hover:text-paper/75 transition-colors">{w.body}</span>
              <span className="relative text-2xl sm:text-3xl transition-transform duration-500 group-hover:translate-x-1 group-hover:text-signal" aria-hidden>
                →
              </span>
            </Link>
          ))}
        </nav>
      </section>

      {/* 03 WHY IT MATTERS */}
      <section className="bg-ink text-paper" data-day="0" aria-labelledby="why">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-12 py-28 sm:py-40">
          <Bracket className="text-paper/55">02 · Why it matters</Bracket>
          <h2 id="why" className="reveal-lines mt-6 font-display text-[38px] sm:text-[60px] lg:text-[68px] leading-[1.03] tracking-[-0.04em] max-w-[1000px]">
            <SplitWords text="Nobody checks what the family actually understood." mask />
          </h2>
          <div className="mt-16 sm:mt-24 grid md:grid-cols-3 border-t border-paper/15">
            {STATS.map((s, i) => (
              <div key={s.src} className={`reveal pt-8 pb-4 md:pr-8 ${i ? 'md:pl-8 md:border-l border-t md:border-t-0 border-paper/15' : ''}`}>
                <p className={`font-mono text-[72px] sm:text-[96px] leading-none tracking-[-0.04em] tabular-nums ${s.accent ? 'text-signal' : ''}`}>
                  <span className="stat-num" data-to={s.value}>{s.value}</span>
                  {s.suffix}
                  {s.of}
                </p>
                <p className="mt-5 text-[17px] leading-relaxed text-paper/80 max-w-[380px]">{s.body}</p>
                <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.06em] text-paper/45">{s.src}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 04 DISCHARGE → DAY 30 */}
      <section className="journey relative" aria-labelledby="journey-h">
        <div className="journey-pin lg:h-[100svh] lg:overflow-hidden flex flex-col">
          <div className="max-w-[1440px] w-full mx-auto px-5 sm:px-12 pt-24 lg:pt-28 sticky top-0 lg:static z-10 bg-paper lg:bg-transparent pb-4 lg:pb-0">
            <Bracket className="text-ink-500">03 · From discharge to day 30</Bracket>
            <h2 id="journey-h" className="sr-only">From discharge to day 30</h2>
            <p className="mt-2 font-mono text-[64px] sm:text-[96px] lg:text-[120px] leading-[0.9] tracking-[-0.05em]" aria-hidden>
              DAY <span className="text-signal" data-journey-day>00</span>
            </p>
            <div className="mt-6 hidden lg:block relative h-px bg-paper-300">
              <div className="journey-bar absolute inset-0 bg-signal origin-left scale-x-0" />
            </div>
            <ol className="mt-3 hidden lg:flex justify-between font-mono text-[11px] uppercase tracking-[0.06em] text-ink-400" aria-hidden>
              {JOURNEY.map((s, i) => (
                <li key={i} className="tick">
                  <span className="tabular-nums">D{pad2(s.day)}</span> {s.tick}
                </li>
              ))}
            </ol>
          </div>
          <div className="flex-1 flex items-center lg:mt-6">
            <ol className="journey-track flex flex-col lg:flex-row gap-5 lg:gap-6 px-5 sm:px-12 pb-24 lg:pb-0 will-change-transform w-full lg:w-auto">
              {JOURNEY.map((s, i) => (
                <li
                  key={i}
                  className={`stop relative shrink-0 lg:w-[420px] min-h-[300px] lg:h-[440px] rounded-2xl p-6 sm:p-7 flex flex-col justify-between overflow-hidden border ${
                    s.dark ? 'bg-ink text-paper border-ink' : 'bg-white border-paper-300'
                  }`}
                >
                  {s.dark && <GrainField dark warmth={0.8} className="absolute inset-0 h-full w-full opacity-90" />}
                  <div className="relative">
                    <p className={`font-mono text-[11px] uppercase tracking-[0.06em] ${s.dark ? 'text-signal-300' : 'text-ink-400'}`}>
                      Day {pad2(s.day)} · {pad2(i + 1)} / {pad2(JOURNEY.length)}
                    </p>
                    <h3 className="mt-4 font-display text-[28px] sm:text-[32px] leading-[1.08] tracking-[-0.03em]">{s.title}</h3>
                  </div>
                  <div className="relative mt-8">
                    {s.body && <p className={`text-[15px] leading-relaxed ${s.dark ? 'text-paper/80' : 'text-ink-700'}`}>{s.body}</p>}
                    {s.quote && (
                      <p lang="hi" className={`mt-4 ${s.dark ? 'text-lg leading-snug' : 'font-mono text-[13px] uppercase tracking-[0.03em] text-signal-ink'}`}>
                        {s.quote}
                        {s.verdict && <span className="block mt-1">→ {s.verdict}</span>}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 05 DAY 5: THE CONVERSATION */}
      <section className="convo grid lg:grid-cols-2" data-day="5" aria-labelledby="voice-h">
        <div className="px-5 sm:px-12 py-24 sm:py-36 lg:sticky lg:top-0 lg:self-start">
          <Bracket className="text-ink-500">04 · Day 05 · the dentist</Bracket>
          <h2 id="voice-h" className="reveal-lines mt-6 font-display text-[38px] sm:text-[56px] leading-[1.04] tracking-[-0.04em] max-w-[560px]">
            <SplitWords text="Remove voice and there is no product left." mask />
          </h2>
          <p className="reveal mt-8 text-lg leading-relaxed text-ink-700 max-w-[520px]">
            A tick-box quiz only tests whether someone recognises the right option. Free speech reveals what they truly believe. Many of these families
            cannot read the English sheet and never type. At home it runs as a normal call to any phone.
          </p>
          <Link to="/story" className="reveal mt-10 inline-flex btn-secondary">
            Watch the story on stage <span aria-hidden>→</span>
          </Link>
        </div>
        <figure className="relative bg-ink text-paper overflow-hidden px-5 sm:px-16 py-24 sm:py-32 min-h-[100svh] flex flex-col justify-center" aria-label="Example from the dentist story">
          <GrainField dark warmth={0.7} className="absolute inset-0 h-full w-full" />
          <ol className="relative space-y-6 max-w-[560px] w-full mx-auto">
            <li className="bubble max-w-[88%]">
              <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-paper/50 mb-2">{STORY_PEOPLE.family}, day 5 at home</p>
              <p lang="hi" className="rounded-[20px] rounded-bl-md bg-paper/[0.08] border border-paper/15 px-5 py-4 text-[17px] leading-snug">“{SAID.problem}”</p>
            </li>
            <li className="bubble ml-auto max-w-[88%]">
              <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-paper/50 mb-2 text-right">Her heart doctor</p>
              <p lang="hi" className="rounded-[20px] rounded-br-md bg-paper text-ink px-5 py-4 text-[17px] leading-snug">“{SAMPLE_DOCTOR_ANSWER}”</p>
            </li>
            <li className="bubble max-w-[88%]">
              <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-paper/50 mb-2">SamjhaKya asks: “Toh ab aap kya karenge?”</p>
              <p lang="hi" className="rounded-[20px] rounded-bl-md bg-paper/[0.08] border border-paper/15 px-5 py-4 text-[17px] leading-snug">“{SAID.right}”</p>
            </li>
          </ol>
          <figcaption className="relative max-w-[560px] w-full mx-auto mt-8">
            <span className="solved inline-flex items-center gap-2 rounded-full bg-sage-400 px-4 py-2 text-sm font-medium text-paper">
              <CheckIcon width={14} height={14} aria-hidden />
              Solved: she explained it back
            </span>
            <span className="block mt-3 font-mono text-[11px] uppercase tracking-[0.06em] text-paper/45">Example from the story. Sample content.</span>
          </figcaption>
        </figure>
      </section>

      {/* 06 INSIDE THE SYSTEM */}
      <SystemIndex />

      {/* 07 FOOTER */}
      <LandingFooter />
    </div>
  );
}

// ---------- pieces ----------
function LandingNav() {
  return (
    <header className="landing-nav fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color] duration-500">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-12 h-16 sm:h-[76px] flex items-center justify-between gap-6">
        <Link to="/" className="landing-mark" aria-label="SamjhaKya, home">
          <MarkDot />
          <span className="font-display text-[19px] tracking-[-0.03em]">SamjhaKya</span>
        </Link>
        <nav aria-label="Main" className="hidden md:flex items-center gap-7 font-mono text-xs uppercase tracking-[0.06em]">
          <Link className="nav-link" to="/story">[ Story ]</Link>
          <Link className="nav-link" to="/nurse">[ Hospital desk ]</Link>
          <Link className="nav-link" to="/outcomes">[ Outcomes ]</Link>
          <Link className="nav-link" to="/field">[ Field study ]</Link>
        </nav>
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline font-mono text-xs uppercase tracking-[0.06em] text-ink-500" aria-hidden>
            Day <span data-day-readout className="text-ink tabular-nums">00</span>
          </span>
          <Link to="/home/ramesh" className="btn-primary !min-h-[40px]">
            I’m family <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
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

function SystemIndex() {
  const preview = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const move = useRef<{ x: (v: number) => void; y: (v: number) => void } | null>(null);

  useLayoutEffect(() => {
    if (!preview.current) return;
    move.current = {
      x: gsap.quickTo(preview.current, 'x', { duration: 0.6, ease: 'power3' }),
      y: gsap.quickTo(preview.current, 'y', { duration: 0.6, ease: 'power3' }),
    };
  }, []);

  const onMove = (e: ReactMouseEvent) => {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    move.current?.x(e.clientX - box.left);
    move.current?.y(e.clientY - box.top);
  };
  const active = hover === null ? null : TOOLS[hover];

  return (
    <section className="relative max-w-[1440px] mx-auto px-5 sm:px-12 py-28 sm:py-40" data-day="30" aria-labelledby="system-h">
      <Bracket className="text-ink-500">05 · Inside the system</Bracket>
      <h2 id="system-h" className="reveal-lines mt-6 font-display text-[38px] sm:text-[56px] leading-[1.04] tracking-[-0.04em] max-w-[760px]">
        <SplitWords text="Every screen is live. Open any of them." mask />
      </h2>
      <ul className="relative mt-14" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        <li aria-hidden className="rule h-px bg-paper-300" />
        {TOOLS.map((t, i) => {
          const inner = (
            <>
              <span className="font-mono text-xs text-ink-400 w-10 sm:w-16 shrink-0">{pad2(i + 1)}</span>
              <span className="flex-1 font-display text-[26px] sm:text-[36px] tracking-[-0.03em] leading-none transition-[color,transform] duration-500 group-hover:text-signal-ink group-hover:translate-x-2">
                {t.label}
              </span>
              <span className="hidden sm:block font-mono text-xs uppercase tracking-[0.06em] text-ink-400">
                {t.path}
                {t.external ? ' ↗' : ''}
              </span>
            </>
          );
          const cls = 'group relative flex items-center gap-4 py-6 sm:py-7 border-b border-paper-300 focus-visible:outline-offset-[-2px]';
          return (
            <li key={t.label} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)}>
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
        <div
          ref={preview}
          aria-hidden
          className={`pointer-events-none absolute left-0 top-0 z-10 hidden lg:block w-[340px] h-[240px] -translate-x-1/2 -translate-y-1/2 rounded-2xl overflow-hidden bg-ink text-paper transition-[opacity,scale] duration-300 ${
            active ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
          }`}
        >
          <GrainField dark warmth={hover === null ? 0.5 : (hover + 1) / TOOLS.length} className="absolute inset-0 h-full w-full" />
          <div className="relative h-full p-5 flex flex-col justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-signal-300">{active?.path}</span>
            <span className="font-display text-xl leading-tight tracking-[-0.02em]">{active?.note}</span>
          </div>
        </div>
      </ul>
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
    <footer className="bg-ink text-paper" data-day="30">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-12 pt-20 sm:pt-28 pb-8">
        <div className="grid gap-14 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="reveal-lines font-display text-[40px] sm:text-[60px] leading-[1.02] tracking-[-0.04em] max-w-[640px]">
              <SplitWords text="Curious whether your ward is ready?" mask />
            </h2>
            <Link to="/nurse" className="reveal mt-10 inline-flex btn bg-paper text-ink hover:bg-signal hover:text-paper">
              Open the hospital desk <span aria-hidden>→</span>
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-6 font-mono text-[11px] sm:text-xs uppercase tracking-[0.06em]">
            {cols.map((c) => (
              <div key={c.head}>
                <p className="text-paper/45">{c.head}</p>
                <ul className="mt-4 space-y-3">
                  {c.links.map((l) => (
                    <li key={l.label}>
                      {l.external ? (
                        <a className="foot-link" href={l.to}>{l.label} ↗</a>
                      ) : (
                        <Link className="foot-link" to={l.to}>{l.label}</Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-24 sm:mt-32 font-display text-[18vw] lg:text-[220px] leading-[0.8] tracking-[-0.06em] text-paper/[0.07] select-none" aria-hidden>
          Samjha kya?
        </p>
        <div className="mt-6 pt-6 border-t border-paper/15 flex flex-col sm:flex-row gap-3 justify-between font-mono text-[11px] uppercase tracking-[0.06em] text-paper/50">
          <span>Sample data for demonstration, not medical advice.</span>
          <span>Samjha kya? — did you understand?</span>
        </div>
      </div>
    </footer>
  );
}
