import { profile } from '../content/profile';
import { projects } from '../content/projects';
import SectionHeader from '../components/SectionHeader';
import Arrow from '../components/Arrow';
import Toolkit from './Toolkit';
import useReveal from '../components/useReveal';

const BASE = import.meta.env.BASE_URL; // the site may be served from a sub-path (GitHub Pages)

export default function PitCrew() {
  const ref = useReveal();
  const { pass, statement, references } = profile;

  return (
    <section className="section pit" id="pit-crew" aria-labelledby="pit-crew-title" ref={ref}>
      <div className="pit-bay reveal">
        <div className="pit-story">
          <SectionHeader id="pit-crew-title" sector={1} title="Behind the wheel." />
          <div className="pit-statement">
            <h3 className="pit-lead">{statement.lead} <em>{statement.question}</em></h3>
            <p>{statement.body}</p>
            <p className="pit-off">{statement.off}</p>
          </div>
          <div className="pit-proof">
            <ul className="pit-refs" aria-label="Selected project repositories">
              {references.map(r => {
                const p = projects.find(x => x.slug === r.slug);
                return <li key={r.slug}>
                  <a href={p.repo} target="_blank" rel="noreferrer" title={r.question + " " + r.line} className="pit-ref-name">
                    {p.title}<Arrow />
                  </a>
                </li>;
              })}
            </ul>
            <a className="pit-tools" href="#tools">Skills &amp; tools <Arrow kind="down" /></a>
          </div>
        </div>
        <div className="pass" role="group" aria-label={`${profile.first} ${profile.last}, driver pass`}>
          <div className="pass-sheet">
            <span className="pass-slot" aria-hidden="true" />
            <div className="pass-photo">
              <img src={BASE + pass.src} alt={pass.alt} width="1122" height="1402" loading="lazy" decoding="async" style={{ '--pos': pass.pos, '--zoom': pass.zoom }} />
            </div>
            <div className="pass-text">
              <span className="pass-name">
                {profile.first} {profile.last}
              </span>
              <span className="pass-role">{profile.role}</span>
              <span className="pass-base">{profile.location}</span>
            </div>
            <span className="pass-reg" aria-label={`Registration ${pass.reg}`}>
              {pass.reg}
            </span>
          </div>
        </div>

      </div>
      <Toolkit />
    </section>
  );
}
