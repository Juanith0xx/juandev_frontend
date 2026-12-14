import { Link } from 'react-router-dom';
import NavIcon from './NavIcon';
export default function Footer() {
  return <footer data-motion-footer className="jd-footer"><div className="jd-container">
    <div className="jd-footer-grid"><div><a className="jd-brand" href="/#inicio">JUAN<span className="theme-accent">.DEV</span></a><p>Desarrollo de software, plataformas empresariales e integraciones para resolver problemas reales.</p></div>
    <nav aria-label="Enlaces del pie"><h2>Explorar</h2><Link to="/projects">Proyectos</Link><Link to="/lab">Engineering Lab</Link><a href="/#experiencia">Experiencia</a><a href="/#certificaciones">Certificaciones</a><a href="/#servicios">Servicios</a><a href="/#asesorias">Asesorías</a></nav>
    <nav aria-label="Contacto y acceso"><h2>Conectar</h2><a href="/#contacto">Contacto <NavIcon name="arrow" size={14}/></a><Link to="/admin/login">Administración</Link></nav></div>
    <div className="jd-footer-bottom"><span>© {new Date().getFullYear()} Juan Estay Rodríguez.</span><span>Santiago, Chile</span><a href="/#inicio">Volver arriba ↑</a></div>
  </div></footer>;
}
