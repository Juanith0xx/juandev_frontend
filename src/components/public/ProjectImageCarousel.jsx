import { useRef, useState } from 'react';
import MotionButton from '../ui/MotionButton';
import '../../styles/project-detail.css';

export default function ProjectImageCarousel({ images = [], projectTitle = 'Proyecto' }) {
  const [index, setIndex] = useState(0);
  const dialogRef = useRef(null);
  const openRef = useRef(null);
  const touch = useRef(null);
  const lightboxTouch = useRef(null);
  const count = images.length;
  const activeIndex = count ? index % count : 0;
  const current = images[activeIndex];
  if (!current) return null;
  const change = delta => setIndex(i => (i + delta + count) % count);
  const onKeys = event => {
    if (count < 2 || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation(); change(event.key === 'ArrowLeft' ? -1 : 1);
  };
  const start = (event, ref) => { const point = event.changedTouches[0]; ref.current = { x:point.clientX, y:point.clientY }; };
  const end = (event, ref) => {
    const point = event.changedTouches[0]; const origin = ref.current; ref.current = null;
    if (!origin || count < 2) return;
    const dx = point.clientX-origin.x, dy = point.clientY-origin.y;
    if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.4) change(dx<0?1:-1);
  };
  const open = () => { if (!dialogRef.current?.open) dialogRef.current?.showModal(); };
  const controls = () => count > 1 && <div className="jd-gallery-controls"><button type="button" aria-label="Imagen anterior" onClick={() => change(-1)}>←</button><button type="button" aria-label="Imagen siguiente" onClick={() => change(1)}>→</button></div>;
  const number = `${String(activeIndex+1).padStart(2,'0')} / ${String(count).padStart(2,'0')}`;
  return <div className="jd-case-gallery" role="region" aria-label={`Galería de ${projectTitle}`} onKeyDown={onKeys}>
    <div className="jd-gallery-toolbar"><span className="jd-gallery-dots" aria-hidden="true"><i/><i/><i/></span><span>{projectTitle}</span><span aria-live="polite" className="jd-gallery-number">{number}</span></div>
    <div className="jd-gallery-stage" onTouchStart={event => start(event,touch)} onTouchEnd={event => end(event,touch)} onTouchCancel={() => {touch.current=null;}}>
      <img key={current.url} src={current.url} alt={current.alt || projectTitle} loading="lazy" decoding="async" />
    </div>
    <div className="jd-gallery-caption"><span>{current.alt || projectTitle}</span><div><MotionButton ref={openRef} label="Ampliar" className="jd-gallery-expand" onClick={open}><span aria-hidden="true">⤢</span></MotionButton>{controls()}</div></div>
    {count>1 && <div className="jd-gallery-thumbnails" aria-label="Seleccionar captura">{images.map((image,i) => <button key={image.url} type="button" onClick={() => setIndex(i)} aria-label={`Ver captura ${i+1}`} aria-pressed={i===activeIndex}><img src={image.url} alt="" loading="lazy" decoding="async"/></button>)}</div>}
    <dialog ref={dialogRef} className="jd-gallery-dialog" aria-label={`Vista ampliada de ${projectTitle}`} onClose={() => openRef.current?.focus()} onClick={event => { if (event.target===event.currentTarget) dialogRef.current.close(); }}>
      <div className="jd-gallery-dialog-body" onTouchStart={event=>start(event,lightboxTouch)} onTouchEnd={event=>end(event,lightboxTouch)} onTouchCancel={()=>{lightboxTouch.current=null;}}>
        <div className="jd-gallery-dialog-bar"><span aria-live="polite">{number}</span><button type="button" onClick={()=>dialogRef.current.close()} aria-label="Cerrar imagen ampliada">×</button></div>
        <img src={current.url} alt={current.alt || projectTitle} decoding="async" loading="lazy" />
        <div className="jd-gallery-dialog-footer"><span>{current.alt || projectTitle}</span>{controls()}</div>
      </div>
    </dialog>
  </div>;
}
