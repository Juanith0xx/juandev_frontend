// All records are fictional and exist only inside the browser's in-memory database.
export const seedSql = `
CREATE TABLE clients (id integer PRIMARY KEY, name text NOT NULL, industry text NOT NULL);
CREATE TABLE projects (id integer PRIMARY KEY, client_id integer NOT NULL REFERENCES clients(id), name text NOT NULL, status text NOT NULL CHECK (status IN ('active','completed','planned')), budget_clp integer NOT NULL CHECK (budget_clp >= 0));
CREATE TABLE technologies (id integer PRIMARY KEY, name text NOT NULL UNIQUE, category text NOT NULL);
CREATE TABLE project_technologies (project_id integer REFERENCES projects(id), technology_id integer REFERENCES technologies(id), PRIMARY KEY (project_id, technology_id));
CREATE TABLE tasks (id integer PRIMARY KEY, project_id integer NOT NULL REFERENCES projects(id), title text NOT NULL, completed boolean NOT NULL DEFAULT false, hours integer NOT NULL CHECK (hours >= 0));
INSERT INTO clients VALUES (1,'Demo Retail','Comercio'),(2,'Demo Studio','Diseño'),(3,'Demo Logistics','Logística');
INSERT INTO projects VALUES (1,1,'E-commerce Platform','active',4500000),(2,2,'REST API Service','active',2200000),(3,1,'CRM Dashboard','completed',3100000),(4,3,'Inventory Portal','planned',3800000),(5,2,'Design Configurator','active',5200000);
INSERT INTO technologies VALUES (1,'React','Frontend'),(2,'Express','Backend'),(3,'PostgreSQL','Database'),(4,'Node.js','Backend'),(5,'TypeScript','Language'),(6,'MongoDB','Database');
INSERT INTO project_technologies VALUES (1,1),(1,2),(1,3),(1,4),(2,2),(2,4),(2,3),(3,1),(3,3),(4,4),(4,6),(5,1),(5,5),(5,3);
INSERT INTO tasks VALUES (1,1,'Diseñar catálogo',true,12),(2,1,'Integrar pagos',false,20),(3,2,'Validar endpoints',true,8),(4,2,'Documentar API',false,6),(5,3,'Construir dashboard',true,18),(6,4,'Diseñar inventario',false,10),(7,5,'Modelar configurador',true,16),(8,5,'Integrar cotizaciones',false,14);
CREATE INDEX idx_projects_client ON projects(client_id);
CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_pt_technology ON project_technologies(technology_id);
`;
export const schema = [
  { name:'clients', columns:[['id','integer','PK'],['name','text'],['industry','text']] },
  { name:'projects', columns:[['id','integer','PK'],['client_id','integer','FK → clients'],['name','text'],['status','text'],['budget_clp','integer']] },
  { name:'technologies', columns:[['id','integer','PK'],['name','text'],['category','text']] },
  { name:'project_technologies', columns:[['project_id','integer','PK / FK → projects'],['technology_id','integer','PK / FK → technologies']] },
  { name:'tasks', columns:[['id','integer','PK'],['project_id','integer','FK → projects'],['title','text'],['completed','boolean'],['hours','integer']] },
];
export const examples = [
  { level:'Básico', title:'SELECT · listar proyectos', description:'Lee las columnas de la tabla de proyectos y ordena por identificador.', sql:'SELECT *\nFROM projects\nORDER BY id;' },
  { level:'Básico', title:'WHERE · proyectos activos', description:'Filtra los proyectos según su estado.', sql:"SELECT name, status, budget_clp\nFROM projects\nWHERE status = 'active'\nORDER BY budget_clp DESC;" },
  { level:'Intermedio', title:'JOIN · proyectos y clientes', description:'Combina dos tablas mediante su clave foránea.', sql:'SELECT p.name AS project, c.name AS client, p.status\nFROM projects p\nJOIN clients c ON c.id = p.client_id\nORDER BY p.id;' },
  { level:'Intermedio', title:'GROUP BY · presupuesto por cliente', description:'Agrupa registros y calcula el presupuesto acumulado de cada cliente.', sql:'SELECT c.name, COUNT(p.id) AS projects,\n       SUM(p.budget_clp) AS total_clp\nFROM clients c\nJOIN projects p ON p.client_id = c.id\nGROUP BY c.id, c.name\nORDER BY total_clp DESC;' },
  { level:'Intermedio', title:'Relación muchos a muchos', description:'Usa la tabla puente para contar los proyectos por tecnología.', sql:'SELECT t.name, COUNT(pt.project_id) AS projects\nFROM technologies t\nLEFT JOIN project_technologies pt ON pt.technology_id = t.id\nGROUP BY t.id, t.name\nORDER BY projects DESC, t.name;' },
  { level:'Avanzado', title:'Subconsulta · presupuesto superior al promedio', description:'Compara cada proyecto con el promedio de todos los presupuestos.', sql:'SELECT name, budget_clp\nFROM projects\nWHERE budget_clp > (SELECT AVG(budget_clp) FROM projects)\nORDER BY budget_clp DESC;' },
  { level:'Avanzado', title:'CTE · progreso de tareas', description:'Calcula el avance por proyecto con una expresión de tabla común.', sql:'WITH progress AS (\n  SELECT project_id, COUNT(*) AS total,\n         COUNT(*) FILTER (WHERE completed) AS done\n  FROM tasks GROUP BY project_id\n)\nSELECT p.name, ROUND(100.0 * pr.done / pr.total, 1) AS percent\nFROM projects p JOIN progress pr ON pr.project_id = p.id\nORDER BY p.id;' },
  { level:'Avanzado', title:'EXPLAIN · plan de ejecución', description:'Inspecciona el plan estimado de PostgreSQL.', sql:'EXPLAIN\nSELECT p.name, c.name\nFROM projects p JOIN clients c ON c.id = p.client_id\nWHERE p.client_id = 1;' },
  { level:'Avanzado', title:'EXPLAIN ANALYZE · plan real', description:'Ejecuta el SELECT y muestra el plan con tiempos medidos.', sql:'EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM tasks WHERE project_id = 2;' },
];
