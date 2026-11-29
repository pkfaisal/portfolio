import { useCallback, useEffect, useRef, useState } from 'react';
import { imgProps, imgUrl } from '../lib/img.js';
import { assetUrl } from '../lib/api.js';
import { Icon } from './ui.jsx';

/** Fullscreen image viewer: arrows / swipe to navigate, click or +/- to zoom, Esc to close. */
export function Lightbox({ images, start = 0, onClose, title = '' }) {
  const [i, setI] = useState(start);
  const [zoom, setZoom] = useState(false);
  const closeRef = useRef(null);
  const last = useRef(null);
  const touch = useRef(null);
  const n = images.length;

  const go = useCallback((d) => { setZoom(false); setI((x) => (x + d + n) % n); }, [n]);

  useEffect(() => {
    last.current = document.activeElement;
    closeRef.current?.focus();
    document.body.classList.add('no-scroll');
    const key = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Tab') { // keep focus inside the dialog
        const f = [...document.querySelectorAll('.lightbox button')];
        if (!f.length) return;
        const first = f[0]; const lastEl = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); document.body.classList.remove('no-scroll'); last.current?.focus?.(); };
  }, [go, onClose]);

  const onTouchEnd = (e) => {
    if (!touch.current || zoom) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    touch.current = null;
  };

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={`${title} image viewer`}>
      <div className="lb-bar">
        <span className="mono" aria-live="polite">{i + 1} / {n}</span>
        <div>
          <button className="icon-btn" onClick={() => setZoom((z) => !z)} aria-label={zoom ? 'Zoom out' : 'Zoom in'} aria-pressed={zoom}><Icon name="zoom" /></button>
          <button className="icon-btn" ref={closeRef} onClick={onClose} aria-label="Close viewer"><Icon name="close" /></button>
        </div>
      </div>
      <div className={`lb-stage ${zoom ? 'zoom' : ''}`} onClick={(e) => e.target === e.currentTarget && onClose()} onTouchStart={(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd={onTouchEnd}>
        <img key={i} src={imgUrl(images[i], 2400)} alt={`${title} screenshot ${i + 1} of ${n}`} onClick={() => setZoom((z) => !z)} draggable="false" />
      </div>
      {n > 1 && (
        <>
          <button className="lb-nav prev icon-btn" onClick={() => go(-1)} aria-label="Previous image"><Icon name="prev" /></button>
          <button className="lb-nav next icon-btn" onClick={() => go(1)} aria-label="Next image"><Icon name="next" /></button>
        </>
      )}
    </div>
  );
}

/** Responsive thumbnail grid that opens the Lightbox. Broken images are dropped, never shown as holes. */
export function Gallery({ images, title }) {
  const [open, setOpen] = useState(null);
  const [bad, setBad] = useState([]);
  const ok = images.filter((u) => !bad.includes(u));
  if (!ok.length) return null;
  return (
    <>
      <ul className={`gallery g${Math.min(ok.length, 4)}`}>
        {ok.map((u, k) => (
          <li key={u}>
            <button onClick={() => setOpen(k)} aria-label={`Open screenshot ${k + 1} of ${ok.length} fullscreen`} data-cursor="view">
              <img {...imgProps(u, '(min-width: 900px) 33vw, 100vw', [400, 800, 1200])} alt={`${title} screenshot ${k + 1}`} loading="lazy" decoding="async" width="800" height="500" onError={() => setBad((b) => [...b, u])} />
            </button>
          </li>
        ))}
      </ul>
      {open !== null && <Lightbox images={ok} start={open} title={title} onClose={() => setOpen(null)} />}
    </>
  );
}

const fmt = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

/** Responsive HTML5 video with accessible custom controls. Lazy: nothing downloads until Play. Renders nothing if it fails. */
export function VideoPlayer({ src, poster, title }) {
  const v = useRef(null);
  const box = useRef(null);
  const [st, setSt] = useState({ playing: false, t: 0, d: 0, vol: 1, muted: false, failed: false });
  if (st.failed || !src) return null;
  const up = (p) => setSt((s) => ({ ...s, ...p }));
  const toggle = () => (v.current.paused ? v.current.play()?.catch(() => up({ failed: true })) : v.current.pause());
  const fs = () => (document.fullscreenElement ? document.exitFullscreen() : box.current.requestFullscreen?.());
  return (
    <div className="video" ref={box}>
      <video
        ref={v} src={assetUrl(src)} poster={poster ? imgUrl(poster, 1600) : undefined} preload="none" playsInline aria-label={title}
        onClick={toggle} onPlay={() => up({ playing: true })} onPause={() => up({ playing: false })}
        onTimeUpdate={(e) => up({ t: e.target.currentTime })} onLoadedMetadata={(e) => up({ d: e.target.duration })} onError={() => up({ failed: true })}
      />
      {!st.playing && <button className="video-big" onClick={toggle} aria-label={`Play video: ${title}`}><Icon name="play" size={28} /></button>}
      <div className="video-ctrl">
        <button className="icon-btn" onClick={toggle} aria-label={st.playing ? 'Pause' : 'Play'}><Icon name={st.playing ? 'pause' : 'play'} size={18} /></button>
        <span className="mono">{fmt(st.t)}</span>
        <input type="range" min="0" max={st.d || 0} step="0.1" value={st.t} aria-label="Seek" onChange={(e) => { v.current.currentTime = Number(e.target.value); }} />
        <span className="mono">{fmt(st.d)}</span>
        <button className="icon-btn" onClick={() => { v.current.muted = !v.current.muted; up({ muted: v.current.muted }); }} aria-label={st.muted ? 'Unmute' : 'Mute'}><Icon name={st.muted || st.vol === 0 ? 'mute' : 'volume'} size={18} /></button>
        <input className="vol" type="range" min="0" max="1" step="0.05" value={st.muted ? 0 : st.vol} aria-label="Volume" onChange={(e) => { const x = Number(e.target.value); v.current.volume = x; v.current.muted = x === 0; up({ vol: x, muted: x === 0 }); }} />
        <button className="icon-btn" onClick={fs} aria-label="Fullscreen"><Icon name="fullscreen" size={18} /></button>
      </div>
    </div>
  );
}
