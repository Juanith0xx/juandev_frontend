import { Link } from 'react-router-dom';
import Navbar from '../../components/public/Navbar';
import Footer from '../../components/public/Footer';
import NavIcon from '../../components/public/NavIcon';
import Seo from '../../components/common/Seo';
import LabCard from '../../components/lab/LabCard';
import '../../styles/engineering-lab.css';
const modules = [
  { title: 'API Playground', stack: 'REST / EXPRESS', icon: 'terminal', description: 'Ejecuta operaciones CRUD reales y analiza códigos HTTP, latencia y respuestas JSON.', href: '/lab/api' },
  { title: 'SQL Playground', stack: 'POSTGRESQL / SQL', icon: 'layers', description: 'Ejecuta SQL real con PostgreSQL en el navegador y explora relaciones, agregaciones y planes de ejecución.', href: '/lab/sql' },
  { title: 'Architecture Explorer', stack: 'SYSTEM DESIGN', icon: 'layers', description: 'Explora seis modelos de arquitectura, inspecciona componentes y simula flujos de datos.', href: '/lab/architecture' },
  { title: 'Algorithm Visualizer', stack: 'JAVASCRIPT', icon: 'terminal', description: 'Ejecuta siete algoritmos de ordenamiento y búsqueda, compara operaciones y explora su complejidad.', href: '/lab/algorithms' },
  { title: 'Performance Lab', stack: 'WEB PERFORMANCE', icon: 'activity', description: 'Mide latencia HTTP, operaciones JavaScript, Web Workers y métricas del navegador.', href: '/lab/performance' },
  { title: 'Security Lab', stack: 'APP SECURITY', icon: 'shield', description: 'Explora JWT, criptografía, permisos y validaciones con demostraciones locales.', href: '/lab/security' },
];
export default function EngineeringLabPage() {
  return <><Seo title="Software Engineering Lab" description="Laboratorio interactivo de ingeniería de software, APIs REST, SQL y arquitectura de sistemas." canonicalPath="/lab"/><Navbar/>
    <main id="main-content" className="jd-lab-main"><div className="jd-container">
      <nav className="jd-lab-breadcrumb" aria-label="Ruta de navegación"><Link to="/">Inicio</Link><span>/</span><span aria-current="page">Engineering Lab</span></nav>
      <header className="jd-lab-hero"><div><p className="jd-lab-meta jd-lab-accent">R&D / INTERACTIVE ENGINEERING</p><h1>Ideas. Código.<br/><span>Ingeniería.</span></h1><p>Demostraciones funcionales de desarrollo de software, arquitectura e integración de sistemas.</p><Link className="jd-primary" to="/lab/api">Abrir API Playground <NavIcon name="arrow" size={17}/></Link></div><aside className="jd-lab-status"><NavIcon name="shield" size={29}/><strong>Sandbox aislado</strong><p>Datos ficticios. Sesiones temporales. Sin acceso a PostgreSQL de producción ni a credenciales de administración.</p><span className="jd-lab-meta">{String(modules.filter(module => module.href).length).padStart(2, '0')} / {String(modules.length).padStart(2, '0')} MÓDULOS IMPLEMENTADOS</span></aside></header>
      <div className="jd-lab-section-head"><h2>Explora los módulos</h2><span className="jd-lab-meta">ENGINEERING MODULES</span></div>
      <div className="jd-lab-grid">{modules.map((module, index) => <LabCard key={module.title} module={module} index={index}/>)}</div>
    </div></main><Footer/></>;
}
