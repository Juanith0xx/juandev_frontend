const task=name=>({name,done:false});
export const phase=(name="",weight=0,...names)=>({
  name,weight,tasks:(names.length?names:[""]).map(task),starts:"",deadline:"",notes:"",deliverable:""
});
const template=(name,...rows)=>({name,phases:rows.map(row=>phase(...row))});
export const templates=[
  template("Auditoría web",
    ["Levantamiento de información",10,"Definir objetivos y alcance","Inventariar páginas y accesos"],
    ["Análisis de rendimiento",15,"Medir carga en móvil y escritorio","Documentar cuellos de botella"],
    ["Auditoría SEO",15,"Revisar indexación, URLs y redirecciones","Evaluar metadatos y encabezados"],
    ["UX/UI y accesibilidad",15,"Probar navegación y formularios","Revisar contraste y navegación por teclado"],
    ["Revisión de arquitectura",15,"Revisar componentes e integraciones","Priorizar mejoras técnicas"],
    ["Informe PDF",20,"Consolidar hallazgos y evidencias","Preparar el informe y plan de acción"],
    ["Reunión y entrega",10,"Presentar resultados","Entregar el informe al cliente"]),
  template("Desarrollo y modernización web",
    ["Levantamiento de requisitos",10,"Acordar alcance y contenidos"],
    ["Arquitectura",10,"Definir rutas y modelo de datos"],
    ["Diseño UI/UX",15,"Diseñar pantallas","Validar prototipo"],
    ["Frontend",20,"Construir componentes","Adaptar a móviles"],
    ["Backend",20,"Implementar API","Conectar persistencia"],
    ["Pruebas y ajustes",15,"Validar flujos","Resolver incidencias"],
    ["Producción",10,"Publicar y verificar el sitio"]),
  template("E-commerce",
    ["Catálogo",20,"Cargar productos","Validar inventario"],
    ["Carrito",20,"Calcular descuentos y totales"],
    ["Pagos",25,"Integrar pasarela","Validar confirmaciones"],
    ["Despacho",15,"Configurar tarifas y cobertura"],
    ["Entrega",20,"Probar ciclo de compra","Publicar tienda"]),
  template("CRM a medida",
    ["Procesos",15,"Mapear el ciclo comercial"],
    ["Módulos",30,"Crear fichas","Construir el embudo"],
    ["Permisos",15,"Definir roles","Probar accesos"],
    ["Automatizaciones",15,"Configurar reglas y alertas"],
    ["Integraciones",15,"Validar sincronización"],
    ["Entrega",10,"Capacitar al equipo"]),
  template("Integración API",
    ["Análisis",20,"Revisar contrato y campos"],
    ["Conexión",25,"Configurar autenticación y entorno"],
    ["Validación",20,"Validar respuestas y errores"],
    ["Sincronización",25,"Implementar intercambio de datos","Probar reintentos"],
    ["Entrega",10,"Documentar la integración"]),
  template("Asesoría",
    ["Preparación",25,"Confirmar objetivos y materiales"],
    ["Sesión",50,"Realizar asesoría","Registrar acuerdos"],
    ["Recomendaciones",25,"Entregar próximos pasos"]),
  template("Personalizado",["",100,""])
];
export function suggested(name){
  const match=[/auditor/i,/moderniza|desarrollo web/i,/e-?commerce|tienda/i,/crm/i,/api|integraci/i,/asesor/i];
  const index=match.findIndex(re=>re.test(name));
  return index<0?templates.length-1:index;
}
