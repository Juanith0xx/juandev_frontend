import { useEffect, useState } from 'react';
import api from '../../api/axios';
import Navbar from '../../components/public/Navbar';
import Footer from '../../components/public/Footer';
import NavIcon from '../../components/public/NavIcon';
import Seo from '../../components/common/Seo';
import { buildPersonSchema, buildWebsiteSchema } from '../../config/site';
import ProjectsSection from './ProjectsSection';
import ExperienceSection from './ExperienceSection';
import TechnologiesSection from './TechnologiesSection';
import AboutSection from './AboutSection';
import CertificationsSection from './CertificationsSection';
import TestimonialsSection from './TestimonialsSection';
import ServicesSection from './ServicesSection';
import ConsultingSection from './ConsultingSection';
import ContactSection from './ContactSection';
import '../../styles/credentials.css';
import '../../styles/engineering-lab.css';

const principles = [
  { icon: 'layers', title: 'Arquitectura', detail: 'Sistemas mantenibles' },
  { icon: 'activity', title: 'Rendimiento', detail: 'Experiencias eficientes' },
  { icon: 'shield', title: 'Seguridad', detail: 'Datos e integraciones' },
];

export default function HomePage() {
  const [apiStatus, setApiStatus] = useState('checking');
  useEffect(() => {
    const controller = new AbortController();
    api.get('/health', { signal: controller.signal, timeout: 8000 })
      .then(({ data }) => {
        if (!controller.signal.aborted) setApiStatus(data?.success && data?.database?.connected ? 'online' : 'offline');
      })
      .catch(() => { if (!controller.signal.aborted) setApiStatus('offline'); });
    return () => controller.abort();
  }, []);
  const statusText = apiStatus === 'online' ? 'Sistema conectado' : apiStatus === 'checking' ? 'Comprobando…' : 'API no disponible';

  return (
    <div className="theme-page min-h-screen">
      <Seo structuredData={[buildPersonSchema(), buildWebsiteSchema()]} />
      <Navbar />
      <main id="main-content">
        <section id="inicio" className="jd-hero jd-hero-editorial" aria-labelledby="jd-home-heading">
          <div className="jd-container">
            <div className="jd-home-index"><span>JUAN.DEV / PORTAFOLIO</span><span>01 — PRESENTACIÓN</span></div>
            <div className="jd-editorial-grid">
              <aside className="jd-profile-card" data-motion-hero-visual aria-label="Perfil profesional">
                <div className="jd-profile-photo">
                  <img src="/juan-estay.png" alt="Juan Estay Rodríguez" width="480" height="480" fetchPriority="high" />
                  <span className="jd-photo-index" aria-hidden="true">JE / 01</span>
                </div>
                <div className="jd-profile-identity">
                  <span className="jd-profile-label">PERFIL PROFESIONAL</span>
                  <strong>Juan Estay Rodríguez</strong>
                  <span className="jd-profile-role">Full Stack Developer</span>
                  <span className="jd-profile-location">Santiago, Chile</span>
                </div>
                <div className="jd-profile-availability"><span className="jd-status-dot"/> Disponible para nuevos proyectos</div>
              </aside>
              <div className="jd-editorial-copy" data-motion-hero-copy>
                <p className="jd-eyebrow">DESARROLLO / ARQUITECTURA / INTEGRACIÓN</p>
                <h1 id="jd-home-heading">Construyo software.<br/><span>Diseño sistemas.</span></h1>
                <p className="jd-hero-description">Desarrollo plataformas web e integraciones empresariales para resolver problemas reales, con foco en arquitectura, rendimiento y seguridad.</p>
                <div className="jd-hero-actions">
                  <a className="jd-primary" href="/projects">Explorar proyectos <NavIcon name="arrow" size={19}/></a>
                  <a className="jd-secondary" href="#certificaciones">Ver certificaciones <NavIcon name="arrow" size={17}/></a>
                </div>
                <div className="jd-stack-line jd-mern-stack" aria-label="Stack tecnológico profesional">
                  <div className="jd-mern-heading">
                    <span className="jd-mern-label">STACK PRINCIPAL</span>
                    <a href="#certificaciones" className="jd-mern-credential">
                      <NavIcon name="shield" size={16} /> MERN certificado <NavIcon name="arrow" size={14} />
                    </a>
                  </div>
                  <ul className="jd-mern-technologies" aria-label="Stack MERN">
                    {['MongoDB', 'Express', 'React', 'Node.js'].map(tech => <li key={tech}>{tech}</li>)}
                  </ul>
                  <div className="jd-mern-extra">
                    <small>STACK COMPLEMENTARIO</small>
                    <ul aria-label="Tecnologías complementarias">
                      {['PostgreSQL', 'TypeScript', 'Integraciones API'].map(tech => <li key={tech}>{tech}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
              <div className="jd-editorial-principles" data-motion-hero-metrics>
                {principles.map(({ icon, title, detail }) => <div className="jd-principle" key={title}><span className="jd-principle-icon"><NavIcon name={icon} size={21}/></span><div><strong>{title}</strong><small>{detail}</small></div></div>)}
                <div className="jd-principle jd-system-status"><span className="jd-principle-icon"><span className={`jd-api-dot ${apiStatus}`} aria-hidden="true"/></span><div><strong>Portfolio API</strong><small role="status">{statusText}</small></div></div>
              </div>
            </div>
            <div className="jd-work-transition"><span>02 / TRABAJO SELECCIONADO</span><a href="#proyectos">Ver proyectos <span aria-hidden="true">↓</span></a></div>
          </div>
        </section>
        <ProjectsSection />
        <section className="jd-container jd-lab-teaser" aria-labelledby="jd-lab-teaser-title">
          <div><p className="jd-lab-meta jd-lab-accent">R&D / SOFTWARE ENGINEERING</p><h2 id="jd-lab-teaser-title">Engineering Lab.</h2><p>Explora demostraciones funcionales de arquitectura y desarrollo. Comienza con peticiones REST reales en un entorno de datos ficticios.</p></div>
          <a href="/lab" className="jd-secondary">Explorar laboratorio <NavIcon name="arrow" size={17}/></a>
        </section>
        <ExperienceSection />
        <TechnologiesSection />
        <CertificationsSection />
        <AboutSection />
        <ServicesSection />
        <ConsultingSection />
        <TestimonialsSection />
        <ContactSection />
      </main>
      <Footer />
    </div>
  );
}
