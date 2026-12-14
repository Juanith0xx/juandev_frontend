import {useState} from 'react';
import {Link} from 'react-router-dom';
import Navbar from '../../../components/public/Navbar';
import Footer from '../../../components/public/Footer';
import Seo from '../../../components/common/Seo';
import JwtInspector from '../../../components/lab/JwtInspector';
import CryptoPlayground from '../../../components/lab/CryptoPlayground';
import RbacSimulator from '../../../components/lab/RbacSimulator';
import InputValidation from '../../../components/lab/InputValidation';
import PasswordSecurity from '../../../components/lab/PasswordSecurity';
import SecurityHeaders from '../../../components/lab/SecurityHeaders';
import '../../../styles/engineering-lab.css';
import '../../../styles/security-lab.css';
const modules=[{id:'jwt',title:'JWT Inspector',tag:'AUTHENTICATION',component:JwtInspector},{id:'crypto',title:'Hashing & Cryptography',tag:'CRYPTOGRAPHY',component:CryptoPlayground},{id:'rbac',title:'RBAC Simulator',tag:'AUTHORIZATION',component:RbacSimulator},{id:'input',title:'Input Validation',tag:'SECURE CODING',component:InputValidation},{id:'password',title:'Password Security',tag:'PASSWORDS',component:PasswordSecurity},{id:'headers',title:'Security Headers',tag:'HTTP SECURITY',component:SecurityHeaders}];
export default function SecurityLabPage(){
 const [selected,setSelected]=useState('jwt');const Active=modules.find(m=>m.id===selected).component;
 return <><Seo title="Security Lab" description="Demostraciones educativas locales de criptografía, JWT, autorización y seguridad web." canonicalPath="/lab/security"/><Navbar/><main id="main-content" className="jd-lab-main jd-sec-main"><div className="jd-container"><nav className="jd-lab-breadcrumb" aria-label="Ruta de navegación"><Link to="/">Inicio</Link><span>/</span><Link to="/lab">Engineering Lab</Link><span>/</span><span aria-current="page">Security Lab</span></nav><header className="jd-lab-api-head"><p className="jd-lab-meta jd-lab-accent">06 / APPLICATION SECURITY</p><h1>Construye con seguridad.<br/><span>Protege cada capa.</span></h1><p>Explora mecanismos de autenticación, criptografía, autorización y validación mediante ejercicios educativos y operaciones reales de Web Crypto.</p></header><aside className="jd-sec-banner"><span className="jd-sec-dot" aria-hidden="true"/><strong>Sandbox local</strong><span>Sin peticiones de los ejercicios al backend, sin credenciales reales, sin persistencia. Usa solo ejemplos ficticios.</span></aside><div className="jd-sec-nav" aria-label="Módulos de seguridad">{modules.map((m,i)=><button key={m.id} aria-pressed={selected===m.id} onClick={()=>setSelected(m.id)}><span className="jd-lab-meta">0{i+1} / {m.tag}</span><strong>{m.title}</strong></button>)}</div><Active key={selected}/><aside className="jd-lab-notice"><strong>Laboratorio educativo</strong><p>Los ejemplos no sustituyen una auditoría ni una implementación de autenticación de producción. Las claves y datos de los ejercicios se descartan al cambiar de módulo o recargar. Web Crypto requiere HTTPS o localhost.</p></aside></div></main><Footer/></>;
}
