// Convierte nuevos.csv (columnas: documento y nombre) en el JSON
const fs = require('fs');
const path = require('path');

const bytes = fs.readFileSync('nuevos.csv');
let texto = bytes.toString('utf8');
// Excel en Windows a veces guarda el CSV sin UTF-8
if (texto.includes('\uFFFD')) texto = new TextDecoder('windows-1252').decode(bytes);

const lineas = texto.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
const sep = lineas[0].includes(';') ? ';' : ',';
const partir = l => l.split(sep).map(c => c.trim().replace(/^"|"$/g, ''));
const titulos = partir(lineas[0]).map(t => t.toLowerCase());
const iDoc = titulos.indexOf('documento');
const iNom = titulos.indexOf('nombre');

if (iDoc < 0 || iNom < 0) {
  console.error('El CSV debe tener las columnas "documento" y "nombre".');
  process.exit(1);
}

const lista = lineas.slice(1).map(partir)
  .map(c => ({ documento: c[iDoc] || '', nombre: c[iNom] || '' }))
  .filter(e => e.documento || e.nombre);

// Detecta documentos que Excel dañó con notación científica
if (lista.some(e => /\d[.,]?\d*E\+\d+/i.test(e.documento))) {
  console.error('Hay documentos en notación científica. Pon esa columna como Número sin decimales y vuelve a guardar.');
  process.exit(1);
}

const destino = path.join('netlify', 'data', 'nuevos_estudiantes.json');
fs.mkdirSync(path.dirname(destino), { recursive: true });
fs.writeFileSync(destino, JSON.stringify(lista, null, 2));
console.log(`Listo: ${lista.length} estudiantes guardados en ${destino}`);