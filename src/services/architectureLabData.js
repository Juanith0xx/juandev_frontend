/* Educational architecture models. No production endpoints, credentials or topology. */
export const CANVAS = { width: 820, height: 342, nodeWidth: 164, nodeHeight: 78 };
const node = (id, title, stack, role, col, row, description, safeguard) => ({
  id, title, stack, role, x: 20 + col * 205, y: 21 + row * 111, description, safeguard,
});
const edge = (id, from, to, protocol) => ({ id, from, to, protocol });
const step = (edgeId, title, detail, reverse = false) => ({ edgeId, title, detail, reverse });

export const architectures = [
  {
    id: 'mern', title: 'Full Stack MERN', category: 'WEB APPLICATION',
    context: 'Patrón de referencia · MongoDB, Express, React y Node.js',
    description: 'Una SPA consume una API que encapsula las reglas de negocio y la persistencia documental.',
    tradeoff: 'Un backend modular simplifica el despliegue inicial; si aumenta el tráfico, se pueden escalar API y base de datos por separado.',
    flowTitle: 'Consultar un recurso',
    nodes: [
      node('browser','Navegador','Cliente web','CLIENTE',0,1,'Inicia la interacción y renderiza la aplicación.','No almacena secretos del servidor.'),
      node('react','React','SPA / UI','FRONTEND',1,1,'Gestiona vistas, estado y llamadas HTTP.','Validar entradas también en servidor.'),
      node('api','Express / Node','REST API','BACKEND',2,1,'Valida peticiones, aplica autorización y ejecuta reglas de negocio.','Autorización por recurso, límites y validación de esquema.'),
      node('mongo','MongoDB','Document database','DATOS',3,1,'Persiste documentos y permite consultas indexadas.','Credenciales privadas y filtros de consulta seguros.'),
    ],
    edges: [edge('ui','browser','react','Interacción UI'),edge('http','react','api','HTTPS / JSON'),edge('db','api','mongo','Driver MongoDB')],
    steps: [step('ui','Iniciar consulta','El usuario selecciona un recurso.'),step('http','Enviar GET','React solicita datos al endpoint autorizado.'),step('db','Consultar colección','Express valida la petición y consulta MongoDB.'),step('db','Recibir documentos','La base devuelve los documentos coincidentes.',true),step('http','Responder JSON','La API serializa la respuesta y el estado HTTP.',true),step('ui','Actualizar interfaz','React muestra el resultado al usuario.',true)],
  },
  {
    id: 'microservices', title: 'Microservicios', category: 'DISTRIBUTED SYSTEMS',
    context: 'Modelo conceptual inspirado en un configurador como Arquify Cocina',
    description: 'Un API Gateway coordina servicios especializados de componentes, optimización y precios.',
    tradeoff: 'Separar servicios permite evolucionarlos de forma independiente, pero introduce latencia, fallos parciales y mayor costo operacional.',
    flowTitle: 'Generar una propuesta de fabricación',
    nodes: [
      node('ui','Configurador','React','FRONTEND',0,1,'Captura dimensiones y materiales de un diseño.','Validación local y control de rangos.'),
      node('gateway','API Gateway','Node / Express','BACKEND',1,1,'Orquesta las llamadas y consolida respuestas.','Timeouts, trazabilidad y límites por servicio.'),
      node('bom','BOM Engine','Servicio especializado','SERVICIO',2,0,'Calcula una lista de componentes a partir de la configuración.','Validar unidades y reglas de cálculo.'),
      node('nest','Nesting','Optimizador','SERVICIO',2,1,'Estima una distribución de piezas sobre placas.','Limitar tamaño de problema y tiempo de cálculo.'),
      node('pricing','Pricing','Servicio de precios','SERVICIO',2,2,'Calcula importes aplicando reglas comerciales.','Versionar reglas y moneda.'),
      node('db','PostgreSQL','Datos de referencia','DATOS',3,2,'Representa persistencia relacional de datos de precios.','Permisos mínimos y control transaccional.'),
    ],
    edges: [edge('start','ui','gateway','HTTPS / JSON'),edge('bom','gateway','bom','REST / componentes'),edge('nest','gateway','nest','REST / piezas'),edge('price','gateway','pricing','REST / cálculo'),edge('data','pricing','db','SQL')],
    steps: [step('start','Enviar configuración','El cliente envía las dimensiones y materiales.'),step('bom','Calcular componentes','El gateway solicita la lista de piezas al motor BOM.'),step('bom','Recibir lista','El motor devuelve componentes normalizados.',true),step('nest','Optimizar cortes','El gateway envía las piezas al optimizador.'),step('nest','Recibir distribución','El optimizador devuelve una solución de ejemplo.',true),step('price','Solicitar valoración','El gateway envía los datos de cálculo al servicio de precios.'),step('data','Consultar reglas','El servicio recupera datos de referencia.'),step('data','Recibir referencias','La base devuelve los datos autorizados.',true),step('price','Devolver importe','El servicio entrega la valoración al gateway.',true),step('start','Presentar propuesta','El gateway consolida y devuelve la propuesta.',true)],
  },
  {
    id: 'commerce', title: 'E-commerce', category: 'BUSINESS SYSTEMS',
    context: 'Modelo conceptual inspirado en Laminatiword',
    description: 'Un catálogo y una interfaz comercial consumen una API con persistencia relacional e integración documental.',
    tradeoff: 'Las operaciones locales pueden ser transaccionales; la comunicación con un proveedor externo necesita reconciliación y control de reintentos.',
    flowTitle: 'Procesar un pedido y solicitar documento',
    nodes: [
      node('store','Tienda web','Next.js / React','FRONTEND',0,1,'Presenta catálogo y captura la solicitud comercial.','No confiar en precios enviados por el navegador.'),
      node('api','API comercial','Node / Express','BACKEND',1,1,'Valida cliente, productos, importes y estados.','Autorización, validaciones y claves de idempotencia.'),
      node('db','PostgreSQL','Pedidos / catálogo','DATOS',2,0,'Persiste registros y estados del proceso.','Transacciones e integridad referencial.'),
      node('docs','Emisión DTE','Integración backend','SERVICIO',2,2,'Gestiona el envío documental y su seguimiento.','Reintentos acotados y registro de resultados.'),
      node('provider','Proveedor DTE','API externa','INTEGRACIÓN',3,2,'Representa un servicio externo de emisión.','Credenciales solo en servidor; reconciliar estados.'),
    ],
    edges: [edge('request','store','api','HTTPS / JSON'),edge('order','api','db','SQL / transacción'),edge('dispatch','api','docs','Trabajo lógico'),edge('external','docs','provider','HTTPS / DTE')],
    steps: [step('request','Enviar pedido','La tienda solicita procesar una operación de ejemplo.'),step('order','Guardar pedido','La API verifica reglas y registra el pedido.'),step('order','Confirmar persistencia','La base devuelve el resultado de la transacción.',true),step('dispatch','Preparar emisión','La API delega la gestión del documento al componente de integración.'),step('external','Solicitar emisión','El componente envía una solicitud ilustrativa al proveedor.'),step('external','Recibir estado','El proveedor devuelve un estado de recepción o procesamiento.',true),step('dispatch','Informar estado','El componente comunica el resultado disponible, no garantiza emisión final.',true),step('order','Registrar estado','La API persiste el estado documental disponible.'),step('order','Confirmar actualización','La base confirma el cambio.',true),step('request','Responder al cliente','La tienda recibe el estado del pedido y del documento.',true)],
  },
  {
    id: 'rest', title: 'REST API Architecture', category: 'BACKEND DESIGN',
    context: 'Patrón por capas · Express y PostgreSQL',
    description: 'Las rutas delegan en controladores y servicios; la capa de datos concentra el acceso a persistencia.',
    tradeoff: 'Las capas hacen más fáciles las pruebas y el mantenimiento, aunque requieren evitar abstracciones innecesarias.',
    flowTitle: 'Crear un recurso con POST',
    nodes: [
      node('client','HTTP Client','Fetch / REST','CLIENTE',0,1,'Envía solicitudes HTTP y procesa códigos de estado.','No incluir credenciales en URLs.'),
      node('router','Router','Express','BACKEND',1,1,'Resuelve método y ruta y aplica middleware.','Autenticación, rate limiting y tamaño de body.'),
      node('controller','Controller','Request handler','BACKEND',2,1,'Valida el contrato y delega el caso de uso.','No filtrar errores internos al cliente.'),
      node('service','Service','Business logic','SERVICIO',3,1,'Aplica reglas y coordina operaciones de datos.','Transacciones y reglas consistentes.'),
      node('db','PostgreSQL','Persistencia','DATOS',3,2,'Almacena recursos y aplica restricciones.','Consultas parametrizadas y mínimo privilegio.'),
    ],
    edges: [edge('http','client','router','HTTPS / POST'),edge('route','router','controller','Middleware'),edge('logic','controller','service','Llamada interna'),edge('sql','service','db','SQL parametrizado')],
    steps: [step('http','Enviar POST','El cliente envía el cuerpo JSON.'),step('route','Validar petición','El router aplica middleware y entrega el control.'),step('logic','Aplicar reglas','El controlador pasa datos validados al servicio.'),step('sql','Persistir recurso','El servicio usa consultas parametrizadas.'),step('sql','Confirmar registro','La base devuelve el identificador creado.',true),step('logic','Retornar resultado','El servicio devuelve el resultado al controlador.',true),step('route','Construir respuesta','El controlador prepara el estado HTTP y JSON.',true),step('http','201 Created','El cliente recibe el recurso creado en el ejemplo.',true)],
  },
  {
    id: 'ai', title: 'AI Integration', category: 'AI ENGINEERING',
    context: 'Patrón de referencia · Integración con Gemini',
    description: 'Una capa backend prepara solicitudes a un modelo de IA y valida sus resultados antes de entregarlos.',
    tradeoff: 'La IA aporta flexibilidad, pero sus resultados no son deterministas y requieren validación, límites y revisión cuando corresponda.',
    flowTitle: 'Generar una respuesta asistida',
    nodes: [
      node('ui','Interfaz','React','FRONTEND',0,1,'Recibe una consulta de demostración.','No solicitar datos personales innecesarios.'),
      node('api','API propia','Node / Express','BACKEND',1,1,'Controla acceso, cuotas y normaliza entradas.','Limitar tamaño y autenticar si corresponde.'),
      node('orchestrator','Orquestador IA','Adaptador / validación','SERVICIO',2,1,'Construye instrucciones y valida la estructura del resultado.','Tratar entradas y salidas como no confiables.'),
      node('model','Gemini','Modelo externo','INTEGRACIÓN',3,1,'Genera una respuesta a la solicitud de ejemplo.','Clave API privada; sin ejecución automática de acciones.'),
    ],
    edges: [edge('ask','ui','api','HTTPS / JSON'),edge('prepare','api','orchestrator','Llamada interna'),edge('infer','orchestrator','model','HTTPS / inferencia')],
    steps: [step('ask','Enviar consulta','La interfaz solicita una respuesta asistida.'),step('prepare','Preparar contexto','La API comprueba límites y entrega datos permitidos.'),step('infer','Consultar modelo','El adaptador construye una solicitud al modelo externo.'),step('infer','Recibir generación','El modelo devuelve contenido no confiable por defecto.',true),step('prepare','Validar salida','El adaptador revisa estructura y contenido antes de devolverlo.',true),step('ask','Mostrar resultado','La interfaz presenta una respuesta asistida, no una certeza.',true)],
  },
  {
    id: 'mobile', title: 'Mobile Architecture', category: 'CROSS-PLATFORM',
    context: 'Patrón de referencia · React Native y Expo',
    description: 'Una aplicación móvil consume servicios REST, con caché local y persistencia centralizada.',
    tradeoff: 'La caché mejora la experiencia con redes inestables, pero introduce decisiones sobre caducidad, sincronización y coherencia.',
    flowTitle: 'Actualizar catálogo móvil',
    nodes: [
      node('app','Expo App','React Native','CLIENTE',0,1,'Renderiza vistas y maneja estados de conexión.','Usar almacenamiento seguro para credenciales.'),
      node('cache','Caché local','Datos no sensibles','DATOS',0,2,'Conserva una copia temporal del catálogo.','Caducidad y separación de datos por usuario.'),
      node('api','REST API','Node / Express','BACKEND',1,1,'Controla la lectura de catálogo y permisos.','Validar autorización y limitar peticiones.'),
      node('service','Catálogo','Business logic','SERVICIO',2,1,'Selecciona y transforma datos de productos.','Paginación y validación de parámetros.'),
      node('db','PostgreSQL','Datos centrales','DATOS',3,1,'Persiste catálogo y disponibilidad.','Índices y permisos mínimos.'),
    ],
    edges: [edge('cache','app','cache','Lectura / escritura local'),edge('sync','app','api','HTTPS / REST'),edge('catalog','api','service','Llamada interna'),edge('sql','service','db','SQL')],
    steps: [step('cache','Consultar caché','La app solicita datos locales si existen.'),step('cache','Mostrar copia','La app recibe la copia y señala que podría estar desactualizada.',true),step('sync','Actualizar catálogo','La app solicita datos recientes al backend.'),step('catalog','Consultar servicio','La API delega la consulta al servicio de catálogo.'),step('sql','Leer datos','El servicio consulta la base relacional.'),step('sql','Recibir catálogo','La base devuelve los registros autorizados.',true),step('catalog','Preparar respuesta','El servicio transforma y pagina los datos.',true),step('sync','Actualizar interfaz','La app recibe el resultado y actualiza las vistas.',true),step('cache','Guardar copia','La app almacena datos no sensibles con caducidad.')],
  },
];

export function resolveStep(model, index) {
  const current = model.steps[index];
  if (!current) return null;
  const connection = model.edges.find(item => item.id === current.edgeId);
  return { ...current, connection, from: current.reverse ? connection.to : connection.from,
    to: current.reverse ? connection.from : connection.to };
}

export function connectionPath(from, to) {
  const { nodeWidth: w, nodeHeight: h } = CANVAS;
  if (from.x === to.x) {
    const down = to.y > from.y;
    return `M ${from.x + w / 2} ${from.y + (down ? h : 0)} V ${to.y + (down ? 0 : h)}`;
  }
  const right = to.x > from.x;
  const x1 = from.x + (right ? w : 0), x2 = to.x + (right ? 0 : w);
  const y1 = from.y + h / 2, y2 = to.y + h / 2;
  if (y1 === y2) return `M ${x1} ${y1} H ${x2}`;
  const mid = (x1 + x2) / 2;
  return `M ${x1} ${y1} H ${mid} V ${y2} H ${x2}`;
}
