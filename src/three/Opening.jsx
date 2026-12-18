import { lazy, useEffect, useRef, useState } from 'react';
import { DIAL_LEAD_MS } from '../components/ignition';
import { paintWake } from './drive';
import { hasWebGL } from './webgl';
import { T, clock, revealAt } from './timeline';

const Stage = lazy(() => import('./Stage'));
const BEATS = ['ignition', 'reveal', 'title', 'ui', 'end'];

// Play the pre-rendered pass while the rest of the portfolio warms up.
// The media clock owns the handoff to the live portrait and title.
export default function Opening({ active, onBeat, onReady, onUnavailable }) {
  const el = useRef(null);
  const ready = useRef(onReady);
  // Queue playback behind the dial while the film preloads. The film and
  // the tyre mask keep their existing clock and run at their original speed.
  const [cue, setCue] = useState(() => clock.t > 0);
  useEffect(() => {
    if (cue) return;
    const id = setTimeout(() => setCue(true), DIAL_LEAD_MS);
    return () => clearTimeout(id);
  }, [cue]);
  const [live, setLive] = useState(() => hasWebGL() && new URLSearchParams(location.search).has('live'));
  const [portrait] = useState(() => innerWidth < innerHeight * 1.16);
  const name = portrait ? 'films/drift-tall.mp4' : 'films/drift-wide.mp4';
  const src = window.portfolioAssets?.[name] ?? import.meta.env.BASE_URL + name;

  useEffect(() => {
    if (!cue || live || !active || clock.t >= T.end) return;
    const video = el.current;
    const hero = video.closest('.hero');
    let crop = 1;
    const aspect = portrait ? 9/17 : 16/9;
    const fit = () => { crop = Math.max(1,aspect*video.clientHeight/Math.max(1,video.clientWidth)); };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(video);
    let frame, last, playing = false, closed = false;
    const fallback = () => {
      if (closed || clock.t >= T.end) return;
      if (hasWebGL()) setLive(true);
      else onUnavailable();
    };
    const tick = () => {
      if (closed || clock.t >= T.end) return;
      if (video.currentTime > 0 && !playing) {
        playing = true;
        ready.current();
      }
      const t = video.ended ? T.end : Math.min(T.end, video.currentTime);
      clock.t = t;
      clock.running = true;
      hero.style.setProperty('--rv', revealAt(t).toFixed(4));
      paintWake(hero,t,aspect,crop);
      const beat = BEATS.findLast(b => t >= T[b]) ?? null;
      if (beat !== last) {
        last = beat;
        onBeat(beat);
      }
      if (t < T.end) frame = requestAnimationFrame(tick);
    };
    video.addEventListener('error', fallback);
    // After playback begins the loader timeout no longer runs.
    // If the media stops progressing on a slow connection, resume in Three.
    let lastProgress = performance.now();
    let previous = video.currentTime;
    const watchdog = setInterval(() => {
      if (document.hidden || video.currentTime !== previous) lastProgress = performance.now();
      else if (playing && performance.now() - lastProgress > 2500 && !video.ended) fallback();
      previous = video.currentTime;
    }, 500);
    if (video.error) fallback();
    else video.play().catch(fallback);
    frame = requestAnimationFrame(tick);
    return () => {
      closed = true;
      observer.disconnect();
      video.removeEventListener('error', fallback);
      clearInterval(watchdog);
      cancelAnimationFrame(frame);
      video.pause();
    };
  }, [onBeat, onUnavailable, active, live, portrait, cue]);

  if (live) return <Stage active={active && cue} onBeat={onBeat} onReady={onReady} />;
  return <video ref={el} className={'stage drift-film '+(portrait?'is-tall':'is-wide')}
    src={src} muted playsInline preload="auto" disablePictureInPicture aria-hidden="true" />;
}
