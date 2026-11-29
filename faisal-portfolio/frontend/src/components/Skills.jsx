import { useMemo, useState } from 'react';
import { useSite } from '../lib/site.jsx';
import { Reveal, SectionHead } from './ui.jsx';

const LEVELS = ['Primary', 'Working Knowledge', 'Basic Knowledge'];
const LEVEL_NOTE = {
  Primary: 'Core tools I build with',
  'Working Knowledge': 'Used in projects',
  'Basic Knowledge': 'Foundational knowledge',
};

/**
 * Interactive skill clusters. There are deliberately NO percentages or progress bars:
 * each technology carries only the honest level label from the CV / Admin.
 */
export default function Skills() {
  const { site } = useSite();
  const [cat, setCat] = useState('All');
  const [level, setLevel] = useState(null);
  const [focus, setFocus] = useState(null);

  const cats = useMemo(() => ['All', ...new Set(site.skills.map((s) => s.category))], [site.skills]);
  const visible = site.skills.filter((s) => (cat === 'All' || s.category === cat) && (!level || s.level === level));
  const groups = [...new Set(visible.map((s) => s.category))].map((c) => [c, visible.filter((s) => s.category === c)]);
  const active = site.skills.find((s) => s.id === focus);

  return (
    <section id="skills" className="section skills" aria-labelledby="skills-title">
      <SectionHead no="04" label="Skills" title={<span id="skills-title">Technology I work with.</span>} />

      <Reveal className="skill-controls" delay={80}>
        <div role="group" aria-label="Filter by category" className="seg">
          {cats.map((c) => <button key={c} className={c === cat ? 'on' : ''} aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}
        </div>
        <div role="group" aria-label="Filter by level" className="legend">
          {LEVELS.filter((l) => site.skills.some((s) => s.level === l)).map((l) => (
            <button key={l} className={`lvl lvl-${LEVELS.indexOf(l)} ${level === l ? 'on' : ''}`} aria-pressed={level === l} onClick={() => setLevel(level === l ? null : l)}>
              <i aria-hidden="true" />{l}
            </button>
          ))}
        </div>
      </Reveal>

      <div className="skill-groups" aria-live="polite">
        {groups.map(([name, list], gi) => (
          <Reveal key={name} className="skill-group" delay={gi * 90}>
            <h3 className="mono">{name}<span>{String(list.length).padStart(2, '0')}</span></h3>
            <ul>
              {list.map((s, i) => (
                <li key={s.id || s.name} style={{ '--i': i }}>
                  <button className={`skill lvl-${Math.max(0, LEVELS.indexOf(s.level))} ${focus === s.id ? 'on' : ''}`} onClick={() => setFocus(focus === s.id ? null : s.id)} onFocus={() => setFocus(s.id)} aria-pressed={focus === s.id}>
                    <span className="skill-glyph" aria-hidden="true">{s.name.replace(/\.js$/i, '').slice(0, 2)}</span>
                    <span className="skill-name">{s.name}</span>
                    <span className="skill-level">{s.level}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
        {groups.length === 0 && <p className="muted">No skills match this filter.</p>}
      </div>

      <p className="skill-note" role="status">
        {active ? <><strong>{active.name}</strong> · {active.level} - {active.description || LEVEL_NOTE[active.level]}</> : 'Select a technology to see how I describe my level with it.'}
      </p>
    </section>
  );
}
