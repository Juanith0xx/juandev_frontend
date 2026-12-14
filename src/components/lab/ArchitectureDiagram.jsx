import { useEffect, useId, useRef } from 'react';
import { CANVAS, connectionPath } from '../../services/architectureLabData.js';

export default function ArchitectureDiagram({ model, current, selectedId, onSelect }) {
  const markerId = useId();
  const { width, height, nodeWidth, nodeHeight } = CANVAS;
  const activeEdge = current?.connection.id;
  const viewport = useRef(null);
  const destinationX = model.nodes.find(node => node.id === current?.to)?.x;
  useEffect(() => {
    const element = viewport.current;
    if (!element || destinationX === undefined || element.scrollWidth <= element.clientWidth) return;
    // Keep the destination visible without scrolling the document or moving keyboard focus.
    if (destinationX < element.scrollLeft || destinationX + nodeWidth > element.scrollLeft + element.clientWidth) {
      element.scrollLeft = Math.max(0, destinationX - (element.clientWidth - nodeWidth) / 2);
    }
  }, [destinationX, nodeWidth]);
  return (
    <>
      <div ref={viewport} className="jd-arch-scroll" tabIndex={0} role="region" aria-label="Diagrama desplazable de arquitectura">
        <div className="jd-arch-canvas" style={{ width, height }}>
          <svg className="jd-arch-lines" viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
            <defs>
              <marker id={`${markerId}-normal`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L8 4 L0 8 Z" className="jd-arch-arrow" /></marker>
              <marker id={`${markerId}-active`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L8 4 L0 8 Z" className="jd-arch-arrow-active" /></marker>
            </defs>
            {model.edges.map(edge => {
              const from = model.nodes.find(node => node.id === edge.from);
              const to = model.nodes.find(node => node.id === edge.to);
              if (edge.id === activeEdge) return null;
              return <path key={edge.id} d={connectionPath(from, to)} className="jd-arch-edge" markerEnd={`url(#${markerId}-normal)`} />;
            })}
            {/* Render the active edge last so overlapping branches do not obscure it. */}
            {current && (() => {
              const from = model.nodes.find(node => node.id === current.from);
              const to = model.nodes.find(node => node.id === current.to);
              return <path d={connectionPath(from, to)} className="jd-arch-edge is-active jd-arch-flow-line" markerEnd={`url(#${markerId}-active)`} />;
            })()}
          </svg>
          {model.nodes.map((node, index) => (
            <button key={node.id} type="button" className={`jd-arch-node${selectedId === node.id ? ' is-selected' : ''}${current?.from === node.id || current?.to === node.id ? ' is-in-flow' : ''}`} style={{ left: node.x, top: node.y, width: nodeWidth, height: nodeHeight }} aria-pressed={selectedId === node.id} aria-label={`${node.title}, ${node.role}: ${node.stack}`} onClick={() => onSelect(node.id)}>
              <span className="jd-arch-node-role">{String(index + 1).padStart(2, '0')} / {node.role}</span>
              <strong>{node.title}</strong>
              <small>{node.stack}</small>
            </button>
          ))}
        </div>
      </div>
      <p className="jd-lab-small jd-lab-muted jd-arch-scroll-hint">En pantallas pequeñas, desplaza el diagrama horizontalmente. También puedes seleccionar componentes abajo.</p>
      <div className="jd-arch-node-list" aria-label="Componentes del modelo">
        {model.nodes.map(node => <button key={node.id} type="button" aria-pressed={selectedId === node.id} onClick={() => onSelect(node.id)}>{node.title}</button>)}
      </div>
    </>
  );
}
