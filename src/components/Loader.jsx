import { useEffect, useRef, useState } from 'react';
import { profile } from '../content/profile';
import { drawTach } from './tach';
import { SWEEP_END, needleAt } from './ignition';

const SIZE = 208;
// Animate just the needle. Rasterise the face once and again after fonts are ready.
const sweep = Array.from({ length: 97 }, (_, i) => ({
  transform: `rotate(${135 + 270 * needleAt(SWEEP_END * i / 96)}deg)`,
}));

export default function Loader({ release }) {
  const cv = useRef(null);
  const needle = useRef(null);
  const [gone, setGone] = useState(release);

  useEffect(() => {
    if (!needle.current) return;
    const hand = needle.current.animate(sweep, { duration: SWEEP_END * 1000, fill: 'both' });
    const draw = () => {
      const g = cv.current?.getContext('2d');
      if (!g) return;
      g.setTransform(2, 0, 0, 2, 0, 0);
      g.clearRect(0, 0, SIZE, SIZE);
      drawTach(g, SIZE / 2, SIZE / 2, null);
    };
    draw();
    document.fonts?.ready.then(draw);
    return () => hand.cancel();
  }, []);

  useEffect(() => {
    if (!release) return;
    const id = setTimeout(() => setGone(true), 360);
    return () => clearTimeout(id);
  }, [release]);

  if (gone) return null;
  return (
    <div className={`loader ${release ? 'is-done' : ''}`} role="status" aria-label="Starting the drift">
      <div className="ignition-face" aria-hidden="true">
        <canvas ref={cv} width={SIZE * 2} height={SIZE * 2} />
        <i ref={needle} />
      </div>
      <div className="ignition-signature">{profile.first} {profile.last}<span>{profile.role} / Belfast</span></div>
      <i className="ignition-light" aria-hidden="true" />
    </div>
  );
}
