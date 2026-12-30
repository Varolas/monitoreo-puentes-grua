// Lógica compartida por la página web y el flujo de Node-RED.
// Los límites son valores de demostración: en un equipo real salen de la ficha del motor.
const LIMITES = { tempAviso: 80, tempCritica: 95, horasMantencion: 250 };
const MINUTOS_POR_LECTURA = 1; // cada lectura simulada equivale a 1 minuto de operación

function crearEstado(id) {
  return {
    id: id,
    enMarcha: false,
    temperatura: 35 + id,
    corriente: 0,
    cargaTon: 0,
    izajes: 0,
    horasUso: 180 + id * 11 // horas desde la última mantención
  };
}

// Calcula la siguiente lectura a partir de la anterior.
function simularLectura(previo, azar) {
  azar = azar || Math.random;
  const e = Object.assign({}, previo);
  const cambia = azar() < (previo.enMarcha ? 0.08 : 0.25);
  if (cambia) {
    e.enMarcha = !previo.enMarcha;
    if (e.enMarcha) {
      e.izajes = previo.izajes + 1; // el contador solo aumenta
      e.cargaTon = Math.round((2 + azar() * 18) * 10) / 10;
    } else {
      e.cargaTon = 0;
    }
  }
  e.corriente = e.enMarcha ? Math.round((18 + e.cargaTon * 2.2 + azar() * 3) * 10) / 10 : 0;
  // El motor se acerca de a poco a una temperatura que depende de la carga.
  const objetivo = e.enMarcha ? 60 + e.cargaTon * 2.6 : 30;
  const t = previo.temperatura + (objetivo - previo.temperatura) * 0.12 + (azar() - 0.5);
  e.temperatura = Math.round(t * 10) / 10;
  if (e.enMarcha) {
    e.horasUso = Math.round((previo.horasUso + MINUTOS_POR_LECTURA / 60) * 1000) / 1000;
  }
  return e;
}

// Devuelve el nivel de alerta y si corresponde mantención por horas de uso.
function evaluar(e) {
  let nivel = "normal";
  if (e.temperatura >= LIMITES.tempCritica) nivel = "critica";
  else if (e.temperatura >= LIMITES.tempAviso) nivel = "aviso";
  return { nivel: nivel, mantencion: e.horasUso >= LIMITES.horasMantencion };
}

if (typeof module !== "undefined") {
  module.exports = { LIMITES, crearEstado, simularLectura, evaluar };
}
