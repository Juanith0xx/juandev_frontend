export const proposalTemplate = {
  title: "Modernización del sitio web corporativo",
  contact: "", site: "",
  diagnosis: "La evaluación inicial se centrará en la navegación, la organización de los contenidos y la visibilidad de los servicios. Revisaremos si cada página tiene títulos y descripciones propios, si sus direcciones son claras y si los visitantes encuentran fácilmente cómo solicitar información.\nPara establecer una línea base de rendimiento y tráfico orgánico necesitaremos acceso a las herramientas de analítica del sitio.",
  solution: "Proponemos reorganizar el contenido existente alrededor de las consultas más frecuentes de los clientes. Cada servicio contará con información clara y un acceso directo al formulario comercial.\nEl equipo podrá revisar los avances en un entorno independiente antes de autorizar la publicación. El sitio actual seguirá operativo durante el desarrollo.",
  scope: "Hasta 12 páginas o rutas, con inventario acordado al inicio.\nDiseño adaptable a celulares, tabletas y escritorio.\nAdaptación de textos e imágenes existentes, fichas de servicios, mapas y formularios de contacto.\nSEO técnico inicial con metadatos por página, URLs descriptivas, sitemap y redirecciones acordadas.\nPruebas de navegación, revisión con el cliente y publicación.",
  technologies: "Next.js, React, JavaScript, Tailwind CSS, Framer Motion, GitHub y Vercel.",
  timeline: "Plazo estimado de 4 a 6 semanas desde la recepción de materiales y accesos.\nSemana 1. Inventario, arquitectura y prioridades comerciales.\nSemanas 2 y 3. Diseño, desarrollo y adaptación de contenido.\nSemanas 4 a 6. Revisión, ajustes, pruebas y publicación tras la aprobación del cliente.",
  warranty: "Durante los 30 días posteriores a la publicación se corregirán errores técnicos atribuibles al desarrollo entregado.",
  exclusions: "Se cotizan aparte las suscripciones, el alojamiento, los servicios externos y las funciones adicionales de administración. La publicación requiere acceso autorizado al dominio. No se incluyen campañas mensuales de SEO ni se garantizan posiciones en buscadores.",
};

const groups = [
  ["Proyecto", [["title","Título",95],["contact","Contacto (opcional)",80],["site","Sitio web (opcional)",140]]],
  ["Diagnóstico y solución", [["diagnosis","Diagnóstico preliminar",1800],["solution","Solución propuesta",1400]]],
  ["Alcance y tecnologías", [["scope","Alcance y entregables",1800],["technologies","Tecnologías",400]]],
  ["Plan de entrega", [["timeline","Cronograma",1100],["warranty","Garantía",800],["exclusions","Exclusiones y dependencias",800]]],
];

export default function ProposalEditor({value, onChange}) {
  const labels = value.kind === "audit" ? {diagnosis:"Objetivos de la auditoría", solution:"Metodología e informe", technologies:"Herramientas", warranty:"Seguimiento"} : {};
  return <div className="quote-pricing proposal-fields">
    <p>Revisa el alcance, los plazos y las condiciones antes de enviar.</p>
    {groups.map(([title,fields],index)=><details key={title} open={index===0}>
      <summary>{title}</summary>
      {fields.map(([key,label,max])=>{
        const Field = index === 0 ? "input" : "textarea";
        return <label key={key}>{labels[key] || label}
          <Field required={!["contact","site"].includes(key)} maxLength={max} rows={6}
            value={value[key]} onChange={e=>onChange({...value,[key]:e.target.value})}
            onInvalid={e=>{e.target.closest("details").open=true;}}/>
        </label>;
      })}
    </details>)}
  </div>;
}
