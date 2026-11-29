import { useEffect, useRef } from 'react';

/** Thin reading-progress bar at the top of the page. */
export function ScrollProgress() {
  const bar = useRef(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      bar.current?.style.setProperty('--p', h > 0 ? Math.min(1, window.scrollY / h) : 0);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, []);
  return <div className="scroll-progress" ref={bar} role="presentation" aria-hidden="true"><i /></div>;
}
