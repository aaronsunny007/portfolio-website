import { scroller } from '../scroller';
import Season from '../components/Season';
import { journeyHead } from '../content/profile';
import Career from '../components/Career';
import useReveal from '../components/useReveal';
import Arrow from '../components/Arrow';

export default function Track({ reduceMotion, flat }) {
  const ref = useReveal();
  return (
    <section className="section track" id="track" aria-labelledby="track-title" ref={ref}>
      <div className={'grid-start' + (reduceMotion || flat ? ' is-direct' : '')}>
        <a className="climb-intro reveal" href="#career" onClick={scroller.followTrack}>
          <Season number={2} />
          <h2 id="track-title">{journeyHead.title}</h2>
          <p>{journeyHead.intro}<Arrow kind="down" /></p>
          <span className="climb-answer" aria-hidden="true">BTech · Computer Science and Cybersecurity</span>
        </a>
      </div>
      <Career reduceMotion={reduceMotion} flat={flat} />
    </section>
  );
}
