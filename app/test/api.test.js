// Pruebas de la API sin base de datos: el módulo src/db.js se sustituye por un pool falso
// que registra las consultas y devuelve la respuesta preparada en cada prueba.
const test = require('node:test');
const assert = require('node:assert/strict');

const rutaDb = require.resolve('../src/db');
const consultas = [];
let respuesta = { rows: [], rowCount: 0 };
require.cache[rutaDb] = {
  id: rutaDb,
  filename: rutaDb,
  loaded: true,
  exports: {
    query: async (sql, valores) => {
      consultas.push({ sql, valores });
      if (respuesta instanceof Error) throw respuesta;
      return respuesta;
    },
  },
};
const app = require('../src/app');

let servidor;
let URL_BASE;
test.before(async () => {
  servidor = app.listen(0);
  await new Promise((ok) => servidor.once('listening', ok));
  URL_BASE = `http://127.0.0.1:${servidor.address().port}`;
});
test.after(() => servidor.close());
test.beforeEach(() => {
  consultas.length = 0;
  respuesta = { rows: [], rowCount: 0 };
});

const pedir = (ruta, opciones = {}) =>
  fetch(URL_BASE + ruta, { headers: { 'Content-Type': 'application/json' }, ...opciones });

test('GET /health responde ok cuando la base de datos contesta', async () => {
  respuesta = { rows: [{ base_datos: 'gestor_tareas' }] };
  const r = await pedir('/health');
  assert.equal(r.status, 200);
  assert.equal((await r.json()).base_datos.conectada, true);
});

test('GET /health responde 503 si no hay conexión con la base de datos', async () => {
  respuesta = new Error('sin conexión');
  const r = await pedir('/health');
  assert.equal(r.status, 503);
});

test('GET /api/tareas lista las tareas', async () => {
  respuesta = { rows: [{ id: 1, titulo: 'A', completada: false }] };
  const r = await pedir('/api/tareas');
  assert.equal(r.status, 200);
  assert.equal((await r.json()).length, 1);
});

test('GET /api/tareas/resumen calcula el resumen con estadisticas.js', async () => {
  respuesta = { rows: [{ titulo: 'A', completada: true }, { titulo: 'B', completada: false }] };
  const r = await pedir('/api/tareas/resumen');
  assert.deepEqual(await r.json(), { total: 2, completadas: 1, pendientes: 1, porcentaje: 50, siguiente: 'B' });
});

test('GET /api/tareas/:id valida el id y responde 404 si no existe', async () => {
  assert.equal((await pedir('/api/tareas/abc')).status, 400);
  assert.equal((await pedir('/api/tareas/99')).status, 404);
  respuesta = { rows: [{ id: 7, titulo: 'X' }] };
  assert.equal((await (await pedir('/api/tareas/7')).json()).id, 7);
  assert.deepEqual(consultas.at(-1).valores, [7]);
});

test('POST /api/tareas valida y usa consultas parametrizadas', async () => {
  assert.equal((await pedir('/api/tareas', { method: 'POST', body: '{}' })).status, 400);
  respuesta = { rows: [{ id: 3, titulo: 'Nueva' }] };
  const r = await pedir('/api/tareas', { method: 'POST', body: JSON.stringify({ titulo: " Nueva'; DROP TABLE tareas; --" }) });
  assert.equal(r.status, 201);
  assert.match(consultas.at(-1).sql, /VALUES \(\$1, \$2\)/);
  assert.equal(consultas.at(-1).valores[0], "Nueva'; DROP TABLE tareas; --");
});

test('PUT /api/tareas/:id actualiza solo los campos enviados', async () => {
  assert.equal((await pedir('/api/tareas/0', { method: 'PUT', body: '{}' })).status, 400);
  assert.equal((await pedir('/api/tareas/1', { method: 'PUT', body: '{}' })).status, 400);
  assert.equal((await pedir('/api/tareas/1', { method: 'PUT', body: '{"completada":true}' })).status, 404);
  respuesta = { rows: [{ id: 1, completada: true }] };
  const r = await pedir('/api/tareas/1', { method: 'PUT', body: '{"completada":true}' });
  assert.equal(r.status, 200);
  assert.match(consultas.at(-1).sql, /SET completada = \$1/);
});

test('DELETE /api/tareas/:id responde 204 o 404', async () => {
  assert.equal((await pedir('/api/tareas/x', { method: 'DELETE' })).status, 400);
  assert.equal((await pedir('/api/tareas/5', { method: 'DELETE' })).status, 404);
  respuesta = { rows: [], rowCount: 1 };
  assert.equal((await pedir('/api/tareas/5', { method: 'DELETE' })).status, 204);
});

test('errores: JSON inválido 400, ruta inexistente 404 y fallo de la base 500', async () => {
  assert.equal((await pedir('/api/tareas', { method: 'POST', body: '{malo' })).status, 400);
  assert.equal((await pedir('/no-existe')).status, 404);
  respuesta = new Error('fallo de la base');
  const r = await pedir('/api/tareas');
  assert.equal(r.status, 500);
  assert.deepEqual(await r.json(), { error: 'Error interno del servidor.' });
});
