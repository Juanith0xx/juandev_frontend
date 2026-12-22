export const auditPlans = {
  audit_basic: {pages:5, minutes:30, days:5, roadmap:"Plan básico de mejoras", extras:[]},
  audit_pro: {pages:10, minutes:45, days:5, roadmap:"Plan priorizado por impacto y esfuerzo",
    extras:["Accesibilidad y conversión comercial","Revisión general de arquitectura"]},
  audit_corporate: {pages:25, minutes:90, days:10, roadmap:"Plan estratégico por etapas",
    extras:["Accesibilidad y conversión comercial","Análisis detallado de arquitectura"]},
};

export function features(plan) {
  return [`Hasta ${plan.pages} páginas`, "Rendimiento, SEO técnico y diseño adaptable",
    ...plan.extras, plan.roadmap, `Informe PDF y reunión de ${plan.minutes} minutos`];
}
