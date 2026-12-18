import Season from './Season';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { milestones } from '../content/profile';
import { projects } from '../content/projects';
import { passPose } from './passMotion';
import '../styles/career.css';
import { N, CHAPTER_HEIGHT, EXIT, SPAN, stops, journeyAt, sideOf, view } from '../three/journey';
import { scroller } from '../scroller';

gsap.registerPlugin(ScrollTrigger);

const BASE = import.meta.env.BASE_URL; // the site may be served from a sub-path (GitHub Pages)
const pad = (i) => String(i + 1).padStart(2, '0');
function Detail({ m }) {
  const parts = [];
  let rest = m.detail;
  for (const { slug, label } of m.evidence || []) {
    const project = projects.find(p => p.slug === slug);
    const [before, after] = rest.split(label);
    parts.push(before, <a key={slug} href={project.repo} target="_blank" rel="noreferrer"
      aria-label={project.title + ' on GitHub'}>{label}</a>);
    rest = after;
  }
  return <p className="chapter-detail">{parts}{rest}</p>;
}

// Muted swatches sampled once from the surroundings and fabric in each print.
const printTones = {
  foundation: ['#b2ccd5', '#53958c'],
  security: ['#748092', '#d6b996'],
  ulster: ['#fcc9a1', '#df8875'],
  'financial-nrf': ['#cfbda9', '#a2af6c'],
  'tom-and-ollie': ['#97bff2', '#ceae8b'],
  'warden-aegis': ['#dfe3eb', '#929174'],
};

function Chapter({ m, i, active }) {
  const [sky, ground] = printTones[m.id];
  return (
    <article className="chapter-card" data-pass={m.id} inert={!active}
      data-side={sideOf(i) < 0 ? 'left' : 'right'}
      style={{ '--sky-tone': sky, '--ground-tone': ground }}
      aria-label={`Milestone ${i + 1} of ${N}: ${m.title}, ${m.subject}`}>
      <div className="pass-metal">
        <header className="pass-stamp">
          <b aria-hidden="true">{pad(i)}</b>
          <div className="chapter-meta">
            <span>{m.category}</span>
            {m.meta && <span>{m.meta}</span>}
          </div>
        </header>
        <div className="pass-mount">
          <img className="chapter-photo" src={BASE + m.photo.src} alt={m.photo.alt} decoding="async" />
        </div>
        <div className="chapter-copy">
          <h3 className="chapter-title">{m.title}<span>{m.subject}</span></h3>
          <p className="chapter-text">{m.text}</p>
          <Detail m={m} />
        </div>
      </div>
    </article>
  );
}

export default function Career({ reduceMotion, flat }) {
  const root = useRef();
  const layer = useRef();
  const stage = useRef();
  const rail = useRef();
  const mark = useRef();
  const st = useRef(null);
  const [sel, setSel] = useState(0);

  useEffect(() => {
    if (flat) return;
    const dock = stage.current;
    const cards = [...dock.querySelectorAll('.chapter-slot')];
    const portrait = matchMedia('(max-width: 899px), (max-aspect-ratio: 23/20)');
    const short = matchMedia('(max-height: 560px) and (orientation: landscape)');
    const spread = layer.current;
    view.layer = spread;
    // Paint the first spread behind the hero before the road appears.
    let paintFrame;
    const finishPaint = () => {
      delete spread.dataset.prepare;
      spread.inert = false;
      window.removeEventListener('scroll', finishPaint);
    };
    if (!reduceMotion && !scrollY && !location.hash && !location.search.includes('checkpoint')) {
      spread.inert = true;
      spread.dataset.prepare = '';
      window.addEventListener('scroll', finishPaint, { once: true });
      paintFrame = requestAnimationFrame(() => {
        paintFrame = requestAnimationFrame(finishPaint);
      });
    }
    let cur = -1;
    const apply = (progress) => {
      const { t, xo, ex, chapter, selected } = journeyAt(progress);
      const position = reduceMotion ? selected : chapter;
      Object.assign(view, { t, xo, ex, chapter: position, sel: selected });
      if (reduceMotion && progress > 0 && progress < 1) view.w = ex < .78 ? 1 : 0;
      const narrow = portrait.matches && !short.matches;
      const fade = gsap.utils.clamp(0, 1, (ex - .12) / (narrow ? .21 : .49));
      dock.style.opacity = 1 - fade;
      dock.style.visibility = fade === 1 ? 'hidden' : '';
      rail.current.style.opacity = Math.max(0, 1 - fade * 2);
      rail.current.style.visibility = fade >= .5 ? 'hidden' : '';
      cards.forEach((el, i) => {
        const pose = passPose(i, position, narrow, reduceMotion);
        el.style.visibility = pose.opacity ? '' : 'hidden';
        if (!pose.opacity) return;
        el.style.opacity = pose.opacity;
        el.style.setProperty('--light', pose.light);
        el.style.setProperty('--reflection', pose.reflection);
        el.style.setProperty('--sweep', pose.sweep + '%');
        el.style.zIndex = String(Math.round(pose.scale * 100));
        const y = narrow ? `calc(${pose.y} * var(--rise))` : `${pose.y * 100}%`;
        const offset = `translate(-50%, -50%) translate(${pose.x * 100}vw, ${y})`;
        el.style.transform = pose.scale === 1 && !fade ? offset
          : `${offset} translateY(${pose.lift}px) perspective(1100px) scale(${pose.scale * (1 - .32 * fade)}) rotateY(${pose.angle}deg)`;
      });
      if (selected !== cur) {
        cur = selected;
        setSel(selected);
      }
      view.invalidate?.();
    };
    const ctx = gsap.context(() => {
      st.current = ScrollTrigger.create({
        trigger: root.current, start: 'top top', end: 'bottom bottom',
        onRefresh: self => apply(self.progress), onUpdate: self => apply(self.progress),
      });
      apply(st.current.progress);
    }, root);
    // Direct local review links use the same scroll target as the checkpoint buttons.
    const checkpoint = Number(new URLSearchParams(location.search).get('checkpoint')) - 1;
    const frame = requestAnimationFrame(() => {
      if (Number.isInteger(checkpoint) && stops[checkpoint] !== undefined) {
        ScrollTrigger.refresh();
        const { start, end } = st.current;
        scroller.to(start + (end - start) * stops[checkpoint] / SPAN, true);
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(paintFrame);
      finishPaint();
      ctx.revert();
      view.layer = null;
      view.ex = 0;
      view.xo = 0;
      st.current = null;
    };
  }, [flat, reduceMotion]);

  // the red line under the rail follows the selected chapter; measured again whenever the rail changes size (fonts, window)
  useLayoutEffect(() => {
    const r = rail.current;
    if (!r) return;
    const place = () => {
      const b = r.querySelector('[aria-current="step"]');
      if (!b || !b.offsetWidth) return;
      mark.current.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop + b.offsetHeight - 3}px)`;
      mark.current.style.width = `${b.offsetWidth}px`;
      if (r.scrollWidth > r.clientWidth) r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2 });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(r);
    return () => ro.disconnect();
  }, [sel, flat]);

  const select = (i) => {
    const s = st.current;
    const dur = Math.min(2.45, .54 + .38 * Math.abs(i - sel));
    if (s) scroller.to(s.start + (s.end - s.start) * (stops[i] / SPAN), reduceMotion, dur, gsap.parseEase('sine.inOut'));
  };

  return (
    <div id="career" className={`career ${flat ? 'is-flat' : ''}`} ref={root} style={{ '--n': SPAN, '--leg': `${CHAPTER_HEIGHT}svh`, '--exit-span': `${EXIT * CHAPTER_HEIGHT}svh` }}>
      <div className="career-layer" ref={layer} data-on="0">
        {flat ? (
          <>
            <ol className="chapters" aria-label="Education, experience and projects in chronological order">
              {milestones.map((m, i) => (
                <li key={m.id}>
                  <Chapter m={m} i={i} active />
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <div className="chapter-dock" ref={stage}>
              <Season number={2} />
              {milestones.map((m, i) => (
                <div className="chapter-slot" key={m.id}>
                  <Chapter m={m} i={i} active={sel === i} />
                </div>
              ))}
              <span className="sr-only" role="status" aria-atomic="true">
                Milestone {sel + 1} of {N}. {milestones[sel].title}. {milestones[sel].subject}. {milestones[sel].meta}
              </span>
            </div>
            <nav className="chapter-rail" aria-label="Career chapters" ref={rail}>
              {milestones.map((m, i) => (
                <button key={m.id} type="button" aria-current={i === sel ? 'step' : undefined} aria-label={`Milestone ${i + 1} of ${N}: ${m.label}`} onClick={() => select(i)}>
                  {pad(i)}<span>{m.label}</span>
                </button>
              ))}
              <span className="chapter-now" aria-hidden="true">
                {milestones[sel].label}
              </span>
              <i className="chapter-mark" ref={mark} aria-hidden="true" />
            </nav>
          </>
        )}
      </div>
    </div>
  );
}
