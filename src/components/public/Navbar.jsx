import { useAuth } from "../../context/AuthContext";
import Brand from "../common/Brand";
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ThemeToggle from '../common/ThemeToggle';
import NavIcon from './NavIcon';

const links = [
  ['Inicio', '/#inicio'], ['Proyectos', '/projects'],
  ['Certificaciones', '/#certificaciones'], ['Experiencia', '/#experiencia'],
  ['Sobre mí', '/#sobre-mi'], ['Servicios', '/#servicios'],
  ['Asesorías', '/#asesorias'], ['Contacto', '/#contacto'], ['Engineering Lab', '/lab'],
];

export default function Navbar() {
  const { isAuthenticated } = useAuth();
  const adminPath = isAuthenticated ? "/admin" : "/admin/login";
  const adminLabel = isAuthenticated ? "Abrir panel administrativo" : "Iniciar sesión como administrador";
  const dialog = useRef(null);
  const { pathname, hash } = useLocation();
  const isActive = (href) => href === '/lab' ? pathname === '/lab' || pathname.startsWith('/lab/') : href === '/projects' ? pathname.startsWith('/projects') || hash === '#proyectos' : pathname === '/' && hash === href.slice(1);
  const [query, setQuery] = useState('');
  function openMenu() { setQuery(''); if (!dialog.current?.open) dialog.current?.showModal(); }
  useEffect(() => {
    const handleKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else { setQuery(''); dialog.current?.showModal(); }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);
  const visible = links.filter(([label]) => label.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <header className="jd-header" data-motion-navbar>
      <div className="jd-nav-shell">
        <a href="/#inicio" className="jd-brand" aria-label="Juan Estay — Inicio"><Brand /></a>
        <nav className="jd-desktop-nav" aria-label="Navegación principal">
          {[...links.slice(1, 5), ['Lab', '/lab']].map(([label, href]) => <a key={href} href={href} aria-current={isActive(href) ? 'location' : undefined}>{label}</a>)}
        </nav>
        <div className="jd-nav-actions">
          <button className="jd-command-trigger" type="button" onClick={openMenu} aria-label="Buscar páginas y abrir menú" aria-haspopup="dialog"><NavIcon name="search" size={18}/><kbd>Ctrl K</kbd></button>
          <ThemeToggle />
          <Link to={adminPath} className="jd-command-trigger jd-admin-access" aria-label={adminLabel} title={adminLabel}>
            <NavIcon name="user" size={18} />
            <span>{isAuthenticated ? "Panel" : "Admin"}</span>
          </Link>
          <a className="jd-nav-cta" href="/#contacto">Hablemos <NavIcon name="arrow" size={15}/></a>
        </div>
      </div>
      <dialog ref={dialog} className="jd-command" aria-labelledby="jd-command-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div className="jd-command-inner">
          <div className="jd-command-head"><h2 id="jd-command-title">Navegación rápida</h2><button type="button" className="theme-icon-button" aria-label="Cerrar navegación" onClick={() => dialog.current?.close()}><NavIcon name="close"/></button></div>
          <input autoFocus className="jd-command-input" aria-label="Buscar sección" placeholder="Buscar una sección…" value={query} onChange={(event) => setQuery(event.target.value)}/>
          <nav aria-label="Resultados de navegación">
            {visible.map(([label, href]) => <a key={href} href={href} onClick={() => dialog.current?.close()}>{label}<NavIcon name="arrow" size={16}/></a>)}
            {!visible.length && <p className="theme-muted">No hay coincidencias.</p>}
          </nav>
          <Link to={adminPath} className="jd-admin-link" onClick={() => dialog.current?.close()}>Acceso administración <NavIcon name="arrow" size={14}/></Link>
        </div>
      </dialog>
    </header>
  );
}
