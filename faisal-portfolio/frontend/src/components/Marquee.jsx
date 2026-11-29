import { useSite } from '../lib/site.jsx';

/** Slow scrolling ribbon of the skills listed in the admin (real data only). Pauses on hover/focus. */
export default function Marquee() {
  const { site } = useSite();
  const names = site.skills.map((s) => s.name);
  if (names.length < 3) return null;
  const row = (hidden) => (
    <ul className="marquee-row" aria-hidden={hidden || undefined}>
      {names.map((n) => <li key={n}>{n}<i /></li>)}
    </ul>
  );
  return (
    <div className="marquee" role="region" aria-label="Technologies">
      <div className="marquee-track">{row(false)}{row(true)}</div>
    </div>
  );
}
