import { useLocation } from 'react-router-dom';
import NavIcon from './NavIcon';

const tabs = [
  { label: 'Inicio', href: '/#inicio', icon: 'home' },
  { label: 'Proyectos', href: '/projects', icon: 'work' },
  { label: 'Credenciales', href: '/#certificaciones', icon: 'shield' },
  { label: 'Lab', href: '/lab', icon: 'terminal' },
  { label: 'Contacto', href: '/#contacto', icon: 'mail' },
];

export default function MobileTabBar() {
  const { pathname, hash } = useLocation();
  const active = pathname === '/lab' || pathname.startsWith('/lab/') ? 'Lab' : pathname.startsWith('/projects') || hash === '#proyectos' ? 'Proyectos'
    : hash === '#certificaciones' ? 'Credenciales'
    : hash === '#contacto' ? 'Contacto'
    : pathname === '/' && (!hash || hash === '#inicio') ? 'Inicio' : '';
  return (
    <nav className="jd-mobile-tabs" aria-label="Navegación inferior">
      {tabs.map(tab => <a key={tab.label} href={tab.href} aria-current={active === tab.label ? 'location' : undefined}><NavIcon name={tab.icon} size={21}/><span>{tab.label}</span></a>)}
    </nav>
  );
}
