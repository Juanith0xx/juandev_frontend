export const modernization = {
  notes: "Hasta 12 páginas. Plazo estimado de 4 a 6 semanas, sujeto a materiales y aprobaciones. Garantía técnica de 30 días. Servicios externos aparte. Impuestos según documento tributario.",
};

export const audit = {
  notes: "Revisión de hasta 10 páginas públicas. Entrega en 5 días hábiles desde la confirmación del alcance y los accesos acordados. Incluye informe y reunión de resultados. La implementación de mejoras se cotiza aparte.",
  proposal: {
    kind: "audit", title: "Auditoría de sitio web", site: "", contact: "",
    diagnosis: "¿Puede una persona encontrar el servicio que necesita y solicitar una cotización desde su celular? La auditoría seguirá ese recorrido desde la página de entrada hasta el formulario de contacto.\nAcordaremos con el equipo qué acciones comerciales son prioritarias y elegiremos hasta 10 páginas representativas. Las conclusiones distinguirán los problemas observados de las hipótesis que requieran datos adicionales.",
    solution: "Entregaremos un informe con evidencias por página, una explicación del impacto para el visitante y una acción recomendada. Cada hallazgo incluirá una prioridad, una estimación cualitativa del esfuerzo y un criterio para comprobar la mejora.\nEn una reunión de 45 minutos revisaremos los resultados y acordaremos qué acciones conviene abordar primero.",
    scope: "Inventario de páginas y objetivos comerciales.\nRendimiento en móvil y escritorio. Revisaremos tiempos de carga, estabilidad visual y respuesta a interacciones según los datos disponibles.\nSEO técnico. Revisaremos títulos, descripciones, encabezados, enlaces, URLs canónicas y señales de indexación.\nAccesibilidad y navegación. Comprobaremos contraste, uso del teclado, foco visible, etiquetas y adaptación a pantallas pequeñas.\nConversión. Revisaremos llamadas a la acción, formularios y mensajes de error sin enviar solicitudes reales.",
    technologies: "Lighthouse, PageSpeed Insights y revisión manual en navegador. Si el cliente facilita acceso de lectura, incorporaremos datos de Search Console y Google Analytics.",
    timeline: "Día 1. Confirmación de objetivos y selección de páginas.\nDías 2 y 3. Mediciones y revisión de los recorridos acordados.\nDías 4 y 5. Priorización, entrega del informe y coordinación de la reunión.",
    warranty: "Durante los 7 días posteriores a la entrega se incluye una ronda de aclaraciones sobre el informe.",
    exclusions: "El servicio no incluye cambios en el sitio, campañas SEO, pruebas de intrusión ni certificación formal de accesibilidad. Las conclusiones se limitan a la muestra y a los datos disponibles durante la revisión.",
  },
};

export function auditPackage(row, plan) {
  const {pages,minutes,days,roadmap,extras} = plan;
  const scope = [
    `Inventario de hasta ${pages} páginas públicas representativas.`,
    "Rendimiento en celular y escritorio. Revisaremos tiempos de carga, estabilidad visual y respuesta a interacciones según los datos disponibles.",
    "SEO técnico. Revisaremos títulos, encabezados, enlaces, URLs canónicas y señales de indexación.",
    "Diseño adaptable. Comprobaremos la legibilidad y la navegación en distintos tamaños de pantalla.",
  ];
  if (extras.length) scope.push(
    "Accesibilidad y conversión. Revisaremos contraste, teclado, etiquetas, llamadas a la acción y formularios sin enviar solicitudes reales.",
    extras[1] + " a partir de la documentación disponible y los recorridos acordados."
  );
  return {
    key:row.template_key, title:row.name,
    notes:`Hasta ${pages} páginas. Entrega en ${days} días hábiles desde la confirmación de alcance y accesos. Incluye informe PDF y reunión de ${minutes} minutos. La implementación se cotiza aparte.`,
    proposal:{...audit.proposal,title:row.name,
      diagnosis:`Acordaremos qué tareas deben poder completar los visitantes y seleccionaremos hasta ${pages} páginas representativas. Compararemos la experiencia móvil y de escritorio e identificaremos qué dificulta encontrar los servicios de la empresa. Distinguiremos los problemas observados de las hipótesis que requieran datos adicionales.`,
      solution:`${roadmap}. El informe PDF incluirá evidencias por página, impacto para el visitante, recomendaciones y criterios para verificar las mejoras.\nEn una reunión de ${minutes} minutos revisaremos los resultados y los próximos pasos con el equipo.`,
      scope:scope.join("\n"),
      timeline:`Entrega en ${days} días hábiles tras confirmar las páginas y recibir los accesos acordados. Primero definiremos la muestra, luego realizaremos las mediciones y la revisión manual. Finalmente entregaremos el informe y coordinaremos la reunión.`,
    },
  };
}
