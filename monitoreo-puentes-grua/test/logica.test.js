const test = require("node:test");
const assert = require("node:assert");
const { LIMITES, crearEstado, simularLectura, evaluar } = require("../docs/logica.js");

test("los niveles de alerta respetan los límites", () => {
  const base = crearEstado(1);
  const nivel = (t) => evaluar(Object.assign({}, base, { temperatura: t })).nivel;
  assert.equal(nivel(LIMITES.tempAviso - 0.1), "normal");
  assert.equal(nivel(LIMITES.tempAviso), "aviso");
  assert.equal(nivel(LIMITES.tempCritica), "critica");
});

test("la mantención depende de las horas de uso", () => {
  const base = crearEstado(1);
  assert.equal(evaluar(Object.assign({}, base, { horasUso: 249.9 })).mantencion, false);
  assert.equal(evaluar(Object.assign({}, base, { horasUso: 250 })).mantencion, true);
});

test("los izajes y las horas de uso nunca disminuyen", () => {
  let p = crearEstado(1);
  for (let i = 0; i < 5000; i++) {
    const s = simularLectura(p);
    assert.ok(s.izajes >= p.izajes && s.horasUso >= p.horasUso);
    assert.ok(s.temperatura > 0 && s.temperatura < 120);
    p = s;
  }
  assert.ok(p.izajes > 0);
});
