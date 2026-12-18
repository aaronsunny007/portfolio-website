import { useState, useEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { skills, toolCount, projectCount } from '../components/skillIndex';
import { KINDS } from '../content/toolkit';
import Arrow from '../components/Arrow';
import './skills.css';

const groups = skills.map(({label, rows}) => ({label, tools:rows.flatMap(row => row.tools)}));
const pad = n => String(n).padStart(2,'0');

export default function Toolkit() {
  const [area, setArea] = useState(0);
  const [tool, setTool] = useState(groups[0].tools[0]);
  const [index, setIndex] = useState(0);
  const [all, setAll] = useState(false);
  const [page, setPage] = useState(0);
  const root=useRef(null);
  // Recompute the road markers only when wrapping actually changes height.
  useEffect(()=>{
    const el=root.current;
    let h=el.offsetHeight;
    let frame;
    const observer=new ResizeObserver(()=>{
      if (h===el.offsetHeight) return;
      h=el.offsetHeight;
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>ScrollTrigger.refresh());
    });
    observer.observe(el);
    return ()=>{observer.disconnect();cancelAnimationFrame(frame);};
  },[]);
  const active = groups[area];
  const use = tool.uses[index];
  const choose = (next, item=groups[next].tools[0]) => {
    setArea(next);
    setTool(item);
    setIndex(0);
    setAll(false);
  };
  return (
    <section ref={root} id="tools" className="tk reveal" aria-labelledby="toolkit-title">
      <header className="tools-head">
        <h3 id="toolkit-title">Skills &amp; tools.</h3>
        <span>{toolCount} tools <i /> {projectCount} projects</span>
        <button type="button" className="directory-switch" onClick={()=>{setPage(Math.floor(area/4));setAll(!all);}}>
          {all ? 'By category' : 'All tools'} <Arrow kind={all?'left':'right'} />
        </button>
      </header>
      {all ? (
        <div className="directory-wrap">
          <div className="directory-pages" role="group" aria-label="Tool directory pages">
            {[0,1,2].map(n=><button key={n} type="button" onClick={()=>setPage(n)} aria-pressed={page===n}>
              {pad(1+4*n)} – {pad(4+4*n)}
            </button>)}
          </div>
          <div className="directory">
          {groups.map(({label, tools},i)=>
            <div className="tools-area" data-page={Math.floor(i/4)===page} key={label}>
              <h4><button type="button" onClick={()=>choose(i)}><span>{pad(i+1)} </span>{label}</button></h4>
              {tools.map(t=><button type="button" key={t.id} className="tool-name" onClick={()=>choose(i,t)}>{t.name}</button>)}
            </div>
          )}
          </div>
        </div>
      ) : (
        <div className="tools-spread">
          <div className="tools-families">
            <h4>Category</h4>
            <div className="tools-list">
              {groups.map(({label,tools},i)=>
                <button type="button" className="tools-category" key={label} aria-pressed={area===i} onClick={()=>choose(i)}>
                  {label}<small>{pad(tools.length)}</small>
                </button>
              )}
            </div>
            <select value={area} aria-label="Skill category" onChange={e=>choose(Number(e.target.value))}>
              {groups.map(({label},i)=><option value={i} key={label}>{label}</option>)}
            </select>
          </div>
          <div className="tools-choice">
            <h4>{active.label}</h4>
            <div className="tools-picks">
              {active.tools.map(t=><button type="button" className="tool-name" key={t.id}
                aria-pressed={t===tool} onClick={()=>choose(area,t)}>{t.name}</button>)}
            </div>
          </div>
          <div className="tools-evidence" aria-live="polite">
            <h4>Where I used {tool.name}</h4>
            <div className="tool-projects">
              {tool.uses.map(({project},i)=>
                <button type="button" key={project.slug} onClick={()=>setIndex(i)} aria-pressed={i===index}>
                  {project.title}
                </button>
              )}
            </div>
            <div className="tool-detail">
              <span>{KINDS[use.kind]}</span>
              <p>{use.note}</p>
              <a href={use.project.repo} target="_blank" rel="noreferrer">{use.project.title} on GitHub <Arrow /></a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
