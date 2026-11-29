import { useInView } from '../lib/hooks.js';

const P = {
  github: 'M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z',
  linkedin: 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z',
  facebook: 'M24 12a12 12 0 1 0-13.88 11.85v-8.38H7.08V12h3.04V9.36c0-3 1.8-4.67 4.53-4.67 1.31 0 2.69.23 2.69.23v2.96h-1.52c-1.49 0-1.95.93-1.95 1.87V12h3.33l-.53 3.47h-2.8v8.38A12 12 0 0 0 24 12Z',
  instagram: 'M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16ZM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95C23.73 2.7 21.31.27 16.95.07 15.67.01 15.26 0 12 0Zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.4-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88Z',
  youtube: 'M23.5 6.2a3 3 0 0 0-2.1-2.12C19.5 3.57 12 3.57 12 3.57s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.12c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.12C24 15.9 24 12 24 12s0-3.9-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z',
};
const S = {
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />,
  pin: <><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  arrowDown: <path d="M12 5v14m-6-6 6 6 6-6" />,
  external: <path d="M14 4h6v6m0-6-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  download: <path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />,
  menu: <path d="M4 8h16M4 16h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  prev: <path d="m15 5-7 7 7 7" />,
  next: <path d="m9 5 7 7-7 7" />,
  play: <path d="M7 4.5v15l12-7.5-12-7.5Z" fill="currentColor" />,
  pause: <path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z" fill="currentColor" />,
  volume: <path d="M4 9v6h4l5 4V5L8 9H4Zm13 0a4 4 0 0 1 0 6" />,
  mute: <path d="M4 9v6h4l5 4V5L8 9H4Zm13 1 5 5m0-5-5 5" />,
  fullscreen: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  zoom: <><circle cx="11" cy="11" r="6" /><path d="m20 20-4.5-4.5M11 8.5v5M8.5 11h5" /></>,
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" />,
  star: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" />,
  fork: <><circle cx="6" cy="5" r="2" /><circle cx="18" cy="5" r="2" /><circle cx="12" cy="19" r="2" /><path d="M6 7v2a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V7M12 12v5" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  alert: <><path d="M12 3 2 20h20L12 3Z" /><path d="M12 10v5m0 3v.01" /></>,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  file: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4" /></>,
};

export function Icon({ name, size = 20, className = '', title }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', className: `icon ${className}`, 'aria-hidden': title ? undefined : true, role: title ? 'img' : undefined, focusable: false };
  if (P[name]) return <svg {...common} fill="currentColor">{title && <title>{title}</title>}<path d={P[name]} /></svg>;
  return <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{title && <title>{title}</title>}{S[name]}</svg>;
}

/** Scroll-reveal wrapper. `delay` is in ms and is applied as a CSS variable for staggering. */
export function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const [ref, inView] = useInView();
  return (
    <Tag ref={ref} className={`reveal ${inView ? 'in' : ''} ${className}`} style={{ '--d': `${delay}ms`, ...rest.style }} {...rest}>
      {children}
    </Tag>
  );
}

export function SectionHead({ no, label, title, children }) {
  return (
    <header className="sec-head">
      <Reveal className="sec-no"><span className="mono">{no}</span><i aria-hidden="true" /><span className="mono">{label}</span></Reveal>
      {title && <Reveal as="h2" className="sec-title" delay={80}>{title}</Reveal>}
      {children}
    </header>
  );
}

/** Deterministic hash for generative visuals. */
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const rng = (seed) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

/**
 * Original generative project cover: a stylised browser window with a layout that is unique to each title.
 * Used only when a project has no image of its own (admin can upload real screenshots at any time).
 */
export function CoverArt({ seed, label = '' }) {
  const r = rng(hash(seed));
  const kind = Math.floor(r() * 3);
  const rows = Array.from({ length: 4 }, () => ({ w: 30 + r() * 55, a: 0.12 + r() * 0.2 }));
  const cards = Array.from({ length: 3 }, (_, i) => ({ x: 28 + i * 118, h: 54 + r() * 40, a: 0.1 + r() * 0.25 }));
  return (
    <svg className="cover-art" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label ? `Abstract cover for ${label}` : 'Abstract project cover'}>
      <rect width="400" height="250" fill="var(--cover-bg)" />
      <circle cx={80 + r() * 240} cy={40 + r() * 170} r={90 + r() * 60} fill="var(--accent)" opacity=".16" />
      <rect x="24" y="22" width="352" height="206" rx="10" fill="var(--surface)" stroke="var(--line-strong)" />
      <path d="M24 32a10 10 0 0 1 10-10h332a10 10 0 0 1 10 10v14H24z" fill="var(--surface-2)" />
      {[0, 1, 2].map((i) => <circle key={i} cx={40 + i * 13} cy="34" r="3.2" fill={i === 0 ? 'var(--accent)' : 'var(--line-strong)'} />)}
      <rect x="108" y="28" width="200" height="12" rx="6" fill="var(--bg)" />
      {kind === 0 && (
        <>
          <rect x="44" y="64" width={120 + r() * 80} height="14" rx="4" fill="var(--ink)" opacity=".85" />
          <rect x="44" y="86" width={90 + r() * 60} height="8" rx="4" fill="var(--muted)" opacity=".5" />
          {cards.map((c, i) => <rect key={i} x={c.x + 16} y={118} width="104" height={c.h + 30} rx="8" fill="var(--accent)" opacity={c.a} />)}
        </>
      )}
      {kind === 1 && (
        <>
          <rect x="40" y="58" width="76" height="158" rx="6" fill="var(--surface-2)" />
          {rows.map((rw, i) => <rect key={i} x="52" y={72 + i * 26} width={rw.w * 0.5} height="8" rx="4" fill="var(--accent)" opacity={rw.a + 0.2} />)}
          {rows.map((rw, i) => <rect key={`r${i}`} x="132" y={66 + i * 36} width={rw.w * 2.6} height="22" rx="6" fill="var(--ink)" opacity={rw.a * 0.5} />)}
        </>
      )}
      {kind === 2 && (
        <>
          <rect x="44" y="64" width="150" height="150" rx="10" fill="var(--accent)" opacity=".2" />
          <circle cx="119" cy="139" r="34" fill="var(--accent)" opacity=".5" />
          {rows.map((rw, i) => <rect key={i} x="212" y={70 + i * 30} width={rw.w * 1.6} height="10" rx="5" fill="var(--ink)" opacity={rw.a + 0.1} />)}
          <rect x="212" y="190" width="70" height="24" rx="12" fill="var(--accent)" />
        </>
      )}
    </svg>
  );
}
