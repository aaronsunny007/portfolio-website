import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Nav from './components/Nav';
import Loader from './components/Loader';
import HeroOverlay from './sections/HeroOverlay';
import Portrait from './sections/Portrait';
import PitCrew from './sections/PitCrew';
import Track from './sections/Track';
import Garage from './sections/Garage';
import Finish from './sections/Finish';
import Shutters from './components/Shutters';
import SceneGuard from './components/SceneGuard';
import { clock, T } from './three/timeline';
import { hasWebGL } from './three/webgl';
import { scroller } from './scroller';
import { crossing } from './content/profile';
import { DIAL_LEAD_MS, MAX_WAIT_MS } from './components/ignition';
import { installPointerFx } from './components/pointerFx';

import Opening from './three/Opening';
const loadNight = () => import('./three/NightCircuit');
const NightCircuit = lazy(loadNight);
const ORDER = ['ignition', 'reveal', 'title', 'ui', 'end'];

export default function App({ reduceMotion }) {
  const [beat, setBeat] = useState(clock.t >= T.end ? 'end' : null);
  const [heroActive, setHeroActive] = useState(true);
  const [skipped, setSkipped] = useState(false); // a skipped opening uncovers the portrait quickly
  const [covered, setCovered] = useState(clock.t >= T.end); // the portrait fully hides the 3D stage, so stop rendering it
  const [sceneFailed, setSceneFailed] = useState(false);
  const [run, setRun] = useState(0); // a replay mounts a fresh ignition gauge
  const [titleReady, setTitleReady] = useState(false); // the 3D name has its geometry and is drawing
  const [titleFailed, setTitleFailed] = useState(false); // it could not start (or never became ready): the heading's own styled text is shown instead
  const [ready, setReady] = useState(false); // playback has started on this run
  const hero = useRef();
  const [project, setProject] = useState(crossing.project);
  const timers = useRef([]);
  const reached = (b) => beat && ORDER.indexOf(beat) >= ORDER.indexOf(b);
  // Fetch the road code in parallel, then let the drift finish before starting a second renderer.
  // Keep the warmed road on replay. An early scroll brings it up immediately.
  const webgl = hasWebGL() && !sceneFailed;
  const [roadBuilt, setRoadBuilt] = useState(clock.t >= T.end);
  const nightLive = !!reached('end') || !heroActive;
  const showNight = webgl && (roadBuilt || nightLive);
  useEffect(() => {
    if (!webgl || reduceMotion) return;
    // Start fetching the road and both GLBs during the dial.
    const warm = () => loadNight().catch(() => {});
    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(warm, { timeout: 900 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(warm, 350);
    return () => clearTimeout(id);
  }, [webgl, reduceMotion]);

  useEffect(installPointerFx, []);

  // The 3D name is the visible title only once it is ready. If it has not become ready 1.5 s after its beat has arrived (its code
  // failed to load, or the context was refused), the real heading is shown with its static styling and the 3D layer is dropped.
  const title3d = !reduceMotion && hasWebGL() && !titleFailed;
  const titleBeat = Boolean(reached('title'));
  useEffect(() => {
    if (!title3d || titleReady || !titleBeat) return;
    const id = setTimeout(() => setTitleFailed(true), 1500);
    return () => clearTimeout(id);
  }, [title3d, titleReady, titleBeat]);
  const titleMode = !title3d || (skipped && !titleReady) ? 'html' : titleReady ? '3d' : 'pending';

  // Smooth scroll (off for reduced motion)
  useEffect(() => {
    if (reduceMotion) return;
    // One clock feeds the bridge, chapter and camera triggers. Nested notes
    // consume input only while they can still scroll in the chosen direction.
    const lenis = new Lenis({ autoRaf: false, lerp: .12, allowNestedScroll: true });
    const advance = seconds => lenis.raf(seconds*1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(advance, false, true);
    scroller.lenis = lenis;
    return () => {
      scroller.lenis = null;
      gsap.ticker.remove(advance);
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
    };
  }, [reduceMotion]);

  // Stop rendering the 3D scene when the hero is off screen
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setHeroActive(e.isIntersecting), { threshold: 0.02 });
    io.observe(hero.current);
    return () => io.disconnect();
  }, []);

  // The opening's stage keeps drawing until its own clock reaches the end: stopping it on a real-time timer froze that clock short of
  // the end beat, so the end never arrived and the road scene was never started. A skip still has the quick wipe to finish first.
  const skippedRef = useRef(false);
  const onBeat = useCallback((b) => {
    setBeat(b);
    clearTimeout(timers.current[0]);
    if (b === null) setCovered(false);
    else if (b === 'end') {
      setRoadBuilt(true);
      timers.current[0] = setTimeout(() => setCovered(true), skippedRef.current ? 500 : 0);
    }
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Skip lands on the settled page straight away. It does not wait for the stage's clock, which has not started if the car is still
  // downloading (or never will, if it fails): the beat is announced from here as well.
  const skip = useCallback(() => {
    skippedRef.current = true;
    setSkipped(true);
    clock.t = T.end;
    onBeat('end');
  }, [onBeat]);
  // A stage that fails to load, or a download that stalls, must never leave the visitor behind the opening. The guard only covers the wait
  // for the stage to start: once its clock runs, a slow machine plays the opening slowly instead of being thrown out of it.
  const [stageFailed, setStageFailed] = useState(false);
  useEffect(() => {
    if (reduceMotion || ready) return;
    // The film can play on devices without a 3D context, too.
    const id = setTimeout(skip, DIAL_LEAD_MS + MAX_WAIT_MS);
    return () => clearTimeout(id);
  }, [ready, reduceMotion, skip]);
  // Replay and Skip are one button in one place, so a double click on Replay would replay and then skip at once: a Skip within the first
  // moments of a replay is ignored. (The guards above call skip() directly and are not affected.)
  const replayedAt = useRef(-1e9);
  const userSkip = useCallback(() => {
    if (performance.now() - replayedAt.current > 700) skip();
  }, [skip]);
  const replay = () => {
    if (performance.now() - replayedAt.current < 700) return; // rapid repeated input restarts the opening once, not several times
    replayedAt.current = performance.now();
    skippedRef.current = false;
    setSkipped(false);
    setReady(false);
    setBeat(null);
    setCovered(false);
    setRun((n) => n + 1);
    clock.t = 0;
    clock.resetId++;
  };

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Nav visible={reached('ui')} />
      {/* The persistent night road starts once the opening has settled. No WebGL: the plain page background stays. */}
      {showNight && (
        <SceneGuard onFail={() => setSceneFailed(true)}>
          <Suspense fallback={null}>
            <NightCircuit still={reduceMotion} show={nightLive} />
          </Suspense>
        </SceneGuard>
      )}
      <Shutters reduceMotion={reduceMotion} />
      <main id="main">
        <section className={`hero ${covered && nightLive ? 'is-open' : ''}`} id="ignition" ref={hero} aria-labelledby="hero-title">
          {/* Reduced motion: no drift, no dial, no 3D. The settled hero is on screen immediately. */}
          {!reduceMotion && (
            <SceneGuard
              onFail={() => {
                setStageFailed(true);
                skip();
              }}
            >
              <Suspense fallback={null}>
                <Opening key={run} active={heroActive && !covered} onBeat={onBeat} onUnavailable={skip} onReady={() => setReady(true)} />
              </Suspense>
            </SceneGuard>
          )}
          <Portrait revealed={reached('reveal')} fast={skipped} parallax={!reduceMotion} settled={reached('end') && !reduceMotion} paused={!heroActive} ended={reached('end')} marked={reached('ui')} />
          {!reduceMotion && <Loader key={run} release={skipped || !!reached('ignition')} />}
          <HeroOverlay showTitle={reached('title')} showUi={reached('ui')} fast={skipped} ended={reached('end')} canReplay={!reduceMotion && !stageFailed} onSkip={userSkip} onReplay={replay} title3d={title3d} titleMode={titleMode} onTitleReady={() => setTitleReady(true)} onTitleFail={() => setTitleFailed(true)} run={run} />
        </section>
        <PitCrew />
        <Track reduceMotion={reduceMotion} flat={!webgl} />
        <Garage selected={project} onSelect={setProject} />
        <Finish />
      </main>
    </>
  );
}
