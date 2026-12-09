// Pruebas del módulo de estadísticas (resultado de la práctica de ramas y conflicto de la Entrega 3).
const test = require('node:test');
const assert = require('node:assert/strict');
const { contarPorEstado, porcentajeAvance, resumenTareas } = require('../src/estadisticas');

const TAREAS = [
  { titulo: 'A', completada: true },
  { titulo: 'B', completada: false },
  { titulo: 'C', completada: false },
];

test('contarPorEstado separa completadas y pendientes', () => {
  assert.deepEqual(contarPorEstado(TAREAS), { total: 3, completadas: 1, pendientes: 2 });
  assert.deepEqual(contarPorEstado(), { total: 0, completadas: 0, pendientes: 0 });
});

test('porcentajeAvance calcula el avance redondeado', () => {
  assert.equal(porcentajeAvance([]), 0);
  assert.equal(porcentajeAvance(TAREAS), 33);
  assert.equal(porcentajeAvance([{ completada: true }]), 100);
});

test('resumenTareas devuelve totales, avance y la siguiente pendiente', () => {
  assert.deepEqual(resumenTareas(TAREAS), { total: 3, completadas: 1, pendientes: 2, porcentaje: 33, siguiente: 'B' });
  assert.equal(resumenTareas([{ titulo: 'A', completada: true }]).siguiente, null);
});
