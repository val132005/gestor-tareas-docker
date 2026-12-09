// Estadísticas del gestor de tareas. Funciones puras: reciben la lista de tareas y no tocan la base de datos.
function contarPorEstado(tareas = []) {
  const completadas = tareas.filter((t) => t.completada).length;
  return { total: tareas.length, completadas, pendientes: tareas.length - completadas };
}

// Porcentaje de tareas completadas (0 a 100, sin decimales)
function porcentajeAvance(tareas = []) {
  const { total, completadas } = contarPorEstado(tareas);
  return total === 0 ? 0 : Math.round((completadas / total) * 100);
}

// Resumen para el panel: totales, avance y título de la siguiente tarea pendiente
function resumenTareas(tareas = []) {
  const siguiente = tareas.find((t) => !t.completada);
  return { ...contarPorEstado(tareas), porcentaje: porcentajeAvance(tareas), siguiente: siguiente ? siguiente.titulo : null };
}

module.exports = { contarPorEstado, porcentajeAvance, resumenTareas };
