// Educational only. No network, real accounts, browser storage or production secrets.
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const ROLES = ['ADMIN', 'SELLER', 'CUSTOMER'];
export const roles = ROLES;
export const permissions = [
  { id: 'read', label: 'Consultar productos', roles: ROLES },
  { id: 'quote', label: 'Crear cotizaciones', roles: ['ADMIN', 'SELLER'] },
  { id: 'stock', label: 'Gestionar inventario', roles: ['ADMIN', 'SELLER'] },
  { id: 'price', label: 'Modificar precios', roles: ['ADMIN'] },
  { id: 'users', label: 'Administrar usuarios', roles: ['ADMIN'] },
  { id: 'settings', label: 'Acceder a configuración', roles: ['ADMIN'] },
];
export function authorize(role, action, authenticated = true) {
  if (!authenticated) return 401;
  return permissions.some(p => p.id === action && p.roles.includes(role)) ? 200 : 403;
}
function cryptoApi() {
  if (!globalThis.crypto?.subtle) throw new Error('Web Crypto requiere HTTPS o localhost y un navegador compatible.');
  return globalThis.crypto;
}
function bytes(text, limit = 4096) {
  if (typeof text !== 'string' || text.length > limit) throw new Error(`Texto inválido o superior a ${limit} caracteres.`);
  return encoder.encode(text);
}
export function hex(value) { return Array.from(new Uint8Array(value), b => b.toString(16).padStart(2,'0')).join(''); }
function b64url(value) { return btoa(String.fromCharCode(...new Uint8Array(value))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function unb64url(value) {
  if (!/^[A-Za-z0-9_-]+$/.test(value) || value.length % 4 === 1) throw new Error('Base64URL inválido.');
  const result = Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(value.length/4)*4,'=')), c => c.charCodeAt(0));
  if (b64url(result) !== value) throw new Error('Base64URL no canónico.');
  return result;
}
function encodeJson(value) { return b64url(encoder.encode(JSON.stringify(value))); }
export async function createDemoKey() {
  return cryptoApi().subtle.generateKey({ name:'HMAC', hash:'SHA-256', length:256 }, false, ['sign','verify']);
}
export async function issueDemoJwt(key, role, ttl, now = Math.floor(Date.now()/1000)) {
  if (!ROLES.includes(role) || ![60,300,-60].includes(ttl) || !Number.isSafeInteger(now)) throw new Error('Configuración de demostración inválida.');
  const header = { alg:'HS256', typ:'JWT' };
  const payload = { iss:'juandev-security-demo', aud:'local-sandbox', sub:'demo-user', role, iat:now+(ttl<0?-120:0), exp:now+ttl };
  const message = `${encodeJson(header)}.${encodeJson(payload)}`;
  const signature = await cryptoApi().subtle.sign('HMAC',key,encoder.encode(message));
  return `${message}.${b64url(signature)}`;
}
export function decodeDemoJwt(token) {
  if (typeof token !== 'string' || token.length > 4096) throw new Error('Token inválido.');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Se requieren tres segmentos JWT.');
  const [h,p,s] = parts;
  const header = JSON.parse(decoder.decode(unb64url(h))), payload = JSON.parse(decoder.decode(unb64url(p)));
  const signature = unb64url(s);
  if (!header || typeof header !== 'object' || !payload || typeof payload !== 'object' || Array.isArray(header) || Array.isArray(payload) || signature.length !== 32) throw new Error('Formato JWT inválido.');
  return { header,payload,signature,message:`${h}.${p}` };
}
export async function verifyDemoJwt(token,key,now = Math.floor(Date.now()/1000)) {
  try {
    const {header,payload,signature,message} = decodeDemoJwt(token);
    if(header.alg!=='HS256'||header.typ!=='JWT') return {valid:false,reason:'Algoritmo o tipo no permitido.'};
    if(!await cryptoApi().subtle.verify('HMAC',key,signature,encoder.encode(message))) return {valid:false,reason:'Firma inválida: contenido alterado o clave diferente.'};
    if(payload.iss!=='juandev-security-demo'||payload.aud!=='local-sandbox'||payload.sub!=='demo-user'||!ROLES.includes(payload.role)) return {valid:false,reason:'Claims de demostración inválidos.'};
    if(!Number.isSafeInteger(payload.exp)||!Number.isSafeInteger(payload.iat)||payload.iat>now||payload.exp<=payload.iat) return {valid:false,reason:'Fechas inválidas.'};
    if(payload.exp<=now) return {valid:false,reason:'Token expirado.'};
    return {valid:true,reason:'Firma y claims de demostración válidos.'};
  } catch { return {valid:false,reason:'Token inválido o no verificable.'}; }
}
export function tamperDemoJwt(token) {
  const {payload} = decodeDemoJwt(token); const [h,,s] = token.split('.');
  return `${h}.${encodeJson({...payload,role:payload.role==='ADMIN'?'CUSTOMER':'ADMIN'})}.${s}`;
}
export async function digestDemo(text) { return hex(await cryptoApi().subtle.digest('SHA-256',bytes(text))); }
export async function hmacDemo(text, key) { return hex(await cryptoApi().subtle.sign('HMAC',key,bytes(text))); }
export async function deriveDemo(text, salt = cryptoApi().getRandomValues(new Uint8Array(16))) {
  const subtle=cryptoApi().subtle;
  if(!(salt instanceof Uint8Array)||salt.length!==16) throw new Error('Salt debe tener 16 bytes.');
  const key=await subtle.importKey('raw',bytes(text), 'PBKDF2',false,['deriveBits']);
  const iterations=600000;
  return {hash:hex(await subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations},key,256)),salt:hex(salt),iterations};
}
export function validateDemo({name='',email='',quantity=''}) {
  const normalized={name:String(name).trim().normalize('NFC'),email:String(email).trim(),quantity:Number(quantity)};
  const errors={};
  if(!/^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,79}$/u.test(normalized.name)) errors.name='Usa entre 2 y 80 caracteres de nombre permitido.';
  if(normalized.email.length>254||! /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(normalized.email)) errors.email='Formato de correo no válido para este ejemplo.';
  if(!/^\d+$/.test(String(quantity).trim())||!Number.isInteger(normalized.quantity)||normalized.quantity<1||normalized.quantity>100) errors.quantity='Introduce un entero entre 1 y 100.';
  return {valid:Object.keys(errors).length===0,errors,normalized};
}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&*+-_';
export function generateDemoPassword(length) {
  if(!Number.isInteger(length)||length<12||length>64) throw new Error('Longitud de 12 a 64.');
  const crypto=cryptoApi(), max=256-256%alphabet.length; let password='';
  while(password.length<length){for(const n of crypto.getRandomValues(new Uint8Array(64))){if(n<max)password+=alphabet[n%alphabet.length];if(password.length===length)break;}}
  return {password,entropy:Math.round(length*Math.log2(alphabet.length)),alphabetSize:alphabet.length};
}
export function passwordCriteria(value) { return [{label:'Al menos 15 caracteres',pass:value.length>=15},{label:'Sin patrones triviales de ejemplo',pass:!/(password|contrase(?:ña|na)|123456|qwerty|abcdef|(.)\1{3})/i.test(value)&&value.length>0}]; }
export const headerPresets={basic:{'Content-Security-Policy':'', 'Strict-Transport-Security':'','X-Content-Type-Options':'','Referrer-Policy':'','Permissions-Policy':'','X-Frame-Options':''},example:{'Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",'Strict-Transport-Security':'max-age=31536000','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()','X-Frame-Options':'DENY'}};
export function inspectHeaders(headers) {
  const v = name => String(headers[name]||'').trim().toLowerCase();
  const csp=v('Content-Security-Policy'), directives=csp.split(';').map(s=>s.trim());
  const has=name=>directives.some(d=>d.startsWith(`${name} `));
  const framing=has('frame-ancestors')||['deny','sameorigin'].includes(v('X-Frame-Options'));
  const hsts=v('Strict-Transport-Security').match(/(?:^|;)\s*max-age\s*=\s*(\d+)(?:\s*;|\s*$)/);
  return [
    {label:'CSP: política presente',pass:has('default-src')||has('script-src'),detail:'Revisar fuentes, scripts y directivas en su contexto; presencia no garantiza seguridad.'},
    {label:'HSTS: max-age positivo',pass:Boolean(hsts&&Number(hsts[1])>0),detail:'Solo se aplica cuando se entrega sobre HTTPS.'},
    {label:'MIME sniffing: nosniff',pass:v('X-Content-Type-Options')==='nosniff',detail:'Indica que el navegador debe respetar el tipo MIME declarado.'},
    {label:'Referrer-Policy: restrictiva',pass:['no-referrer','same-origin','strict-origin','strict-origin-when-cross-origin'].includes(v('Referrer-Policy')),detail:'Limita información enviada en Referer.'},
    {label:'Permissions-Policy: presente',pass:Boolean(v('Permissions-Policy')),detail:'Revisar qué capacidades se permiten; no valida la política completa.'},
    {label:'Protección de framing: directiva presente',pass:framing,detail:'Revisar frame-ancestors y compatibilidad de X-Frame-Options.'},
  ];
}
