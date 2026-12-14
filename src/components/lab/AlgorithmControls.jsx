export default function AlgorithmControls({ step, last, playing, speed, onSpeed, onJump, onPlay }) {
  return <div className="jd-algo-controls">
    <div className="jd-algo-progress"><label htmlFor="algo-progress">Paso {step} de {last}</label><span className="jd-lab-meta">{step === last ? 'COMPLETADO' : playing ? 'REPRODUCIENDO' : 'EN PAUSA'}</span></div>
    <input id="algo-progress" type="range" min="0" max={last} value={step} onChange={event => onJump(Number(event.target.value))}/>
    <div className="jd-lab-actions"><button type="button" className="jd-primary" onClick={onPlay}>{playing ? 'Pausar' : 'Reproducir'}</button><button type="button" className="jd-secondary" disabled={step === 0} onClick={() => onJump(step - 1)}>Anterior</button><button type="button" className="jd-secondary" disabled={step === last} onClick={() => onJump(step + 1)}>Siguiente</button><button type="button" className="jd-secondary" onClick={() => onJump(0)}>Reiniciar</button><button type="button" className="jd-secondary" onClick={() => onJump(last)}>Resultado</button></div>
    <label className="jd-algo-speed" htmlFor="algo-speed">Velocidad <select id="algo-speed" value={speed} onChange={event => onSpeed(Number(event.target.value))}><option value={1000}>Lenta</option><option value={400}>Normal</option><option value={120}>Rápida</option></select></label>
  </div>;
}
