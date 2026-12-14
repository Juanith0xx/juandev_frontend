import { useEffect, useState } from 'react';
import { getPublicCertifications } from '../../services/certificationsService';

const dateFormatter = new Intl.DateTimeFormat('es-CL', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
});

function safeUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value, window.location.origin);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function formatDate(value) {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime()) ? dateFormatter.format(date) : '';
}

function normalize(record, index) {
  const title = record.title || record.name || record.certification_name || 'Certificación';
  const institution = record.issuer || record.institution || record.organization || record.issued_by || '';
  const description = record.description || '';
  const issued = record.issue_date || record.issued_at || record.date_issued || record.date;
  const date = issued || record.created_at || null;
  const text = `${title} ${description}`;
  const isMern = /\bmern\b/i.test(text) || ['mongodb', 'express', 'react', 'node'].every(tech => text.toLowerCase().includes(tech));
  const isMit = /\bmit\b|massachusetts institute of technology/i.test(institution);
  return {
    key: record.id ?? `${title}-${index}`,
    title, institution, description, date, dateLabel: issued ? 'Emisión' : 'Registro',
    credentialId: record.credential_id || record.credential_code || record.certificate_code || record.code || '',
    credentialUrl: safeUrl(record.credential_url || record.verification_url || record.certificate_url || record.url),
    image: safeUrl(record.image_url || record.logo_url || record.image || record.logo),
    isMern, isMit,
  };
}

function timestamp(value) {
  const result = new Date(value || 0).getTime();
  return Number.isFinite(result) ? result : 0;
}

function CredentialIcon({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="12" rx="2" />
      <path d="M7.5 7.5h9M7.5 10.5h5M9 15.5v5l3-1.6 3 1.6v-5" />
    </svg>
  );
}

function ArrowIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12" /></svg>;
}

function CredentialImage({ image, large = false }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`jd-credential-image${large ? ' jd-credential-image-large' : ''}${image && !failed ? ' has-image' : ''}`}>
      {image && !failed ? (
        <img src={image} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
      ) : <CredentialIcon size={large ? 54 : 23} />}
    </div>
  );
}

function CredentialLink({ item }) {
  return item.credentialUrl ? (
    <a className="jd-credential-link" href={item.credentialUrl} target="_blank" rel="noopener noreferrer" aria-label={`Ver credencial de ${item.title} (abre en otra pestaña)`}>
      Ver credencial <ArrowIcon />
    </a>
  ) : <span className="jd-credential-unavailable">Sin enlace de verificación publicado</span>;
}

function CredentialMetadata({ item }) {
  const date = formatDate(item.date);
  if (!date && !item.credentialId) return null;
  return (
    <dl className="jd-credential-metadata">
      {date && <div><dt>{item.dateLabel}</dt><dd>{date}</dd></div>}
      {item.credentialId && <div><dt>ID de credencial</dt><dd className="jd-credential-id">{item.credentialId}</dd></div>}
    </dl>
  );
}

function FeaturedCredential({ item }) {
  return (
    <article className="jd-credential-featured">
      <div className="jd-credential-featured-main">
        <div className="jd-credential-kicker"><span className="jd-credential-dot" /> CREDENCIAL DESTACADA</div>
        {item.institution && <p className="jd-credential-issuer">{item.institution}</p>}
        <h3>{item.title}</h3>
        {item.description && <p className="jd-credential-description">{item.description}</p>}
        {item.isMern && (
          <ul className="jd-credential-skills" aria-label="Tecnologías del stack MERN">
            {['MongoDB', 'Express', 'React', 'Node.js'].map(tech => <li key={tech}>{tech}</li>)}
          </ul>
        )}
        <div className="jd-credential-featured-action"><CredentialLink item={item} /></div>
      </div>
      <div className="jd-credential-featured-side">
        <span className="jd-credential-caption">FORMACIÓN PROFESIONAL</span>
        <CredentialImage key={item.image} image={item.image} large />
        <CredentialMetadata item={item} />
      </div>
    </article>
  );
}

function CertificationCard({ item, index }) {
  return (
    <article className="jd-credential-card">
      <div className="jd-credential-card-top">
        <CredentialImage key={item.image} image={item.image} />
        <span className="jd-credential-caption">{String(index).padStart(2, '0')}</span>
      </div>
      {item.institution && <p className="jd-credential-issuer">{item.institution}</p>}
      <h3>{item.title}</h3>
      {item.description && <p className="jd-credential-description">{item.description}</p>}
      <div className="jd-credential-card-bottom">
        <CredentialMetadata item={item} />
        <CredentialLink item={item} />
      </div>
    </article>
  );
}

export default function CertificationsSection() {
  const [state, setState] = useState({ loading: true, error: '', items: [] });

  useEffect(() => {
    let active = true;
    getPublicCertifications().then(data => {
      const list = [data?.certifications, data?.data, data].find(Array.isArray) || [];
      const items = list.filter(item => item && item.is_active !== false && item.is_published !== false)
        .map(normalize).sort((a, b) => timestamp(b.date) - timestamp(a.date));
      if (active) setState({ loading: false, error: '', items });
    }).catch(error => {
      if (!active) return;
      console.error('Error cargando certificaciones:', error);
      setState({ loading: false, error: 'No fue posible cargar las certificaciones.', items: [] });
    });
    return () => { active = false; };
  }, []);

  const { loading, error, items } = state;
  // Priorizar MERN emitida por MIT (si consta en la API); nunca inventar una credencial.
  const featured = items.find(item => item.isMern && item.isMit) || items.find(item => item.isMern) || items[0];
  const remaining = items.filter(item => item !== featured);

  return (
    <section id="certificaciones" className="jd-credentials-section" aria-labelledby="jd-credentials-heading" aria-busy={loading}>
      <div className="jd-container">
        <div className="jd-credentials-index"><span>05 / CREDENCIALES</span><span>FORMACIÓN CONTINUA</span></div>
        <header className="jd-credentials-header">
          <div>
            <p className="jd-credential-caption">CONOCIMIENTO APLICADO</p>
            <h2 id="jd-credentials-heading">Certificaciones <span>y formación.</span></h2>
            <p className="jd-credentials-intro">Credenciales que respaldan mi desarrollo profesional en software, arquitectura e integraciones.</p>
          </div>
          {!loading && !error && items.length > 0 && <div className="jd-credentials-count"><strong>{String(items.length).padStart(2, '0')}</strong><span>{items.length === 1 ? 'CREDENCIAL PUBLICADA' : 'CREDENCIALES PUBLICADAS'}</span></div>}
        </header>
        {loading && <div className="jd-credentials-message" role="status">Cargando credenciales…<div className="jd-credentials-skeleton" aria-hidden="true" /></div>}
        {!loading && error && <div className="jd-credentials-message" role="alert">{error}</div>}
        {!loading && !error && !featured && <div className="jd-credentials-message">Próximamente se publicarán certificaciones.</div>}
        {!loading && !error && featured && <FeaturedCredential item={featured} />}
        {!loading && !error && remaining.length > 0 && (
          <div className="jd-credentials-more">
            <div className="jd-credentials-more-heading"><h3>Formación complementaria</h3><span>{String(remaining.length).padStart(2, '0')}</span></div>
            <div className="jd-credentials-grid">
              {remaining.map((item, index) => <CertificationCard key={item.key} item={item} index={index + 2} />)}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
