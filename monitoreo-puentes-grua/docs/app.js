// Panel web. Si Node-RED responde en ?api=..., usa esos datos; si no, simula en el navegador.
const CANTIDAD = 6;
const MAX_PUNTOS = 60;
const INTERVALO_MS = 2000;
const NOMBRES = { normal: "Normal", aviso: "Aviso", critica: "Crítica" };

const api = new URLSearchParams(location.search).get("api");
let puentes = Array.from({ length: CANTIDAD }, (_, i) => crearEstado(i + 1));
const historial = {};
const nivelPrevio = {};
let alertas = [];
let elegido = 1;

async function leer() {
  if (api) {
    try {
      const r = await fetch(api);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const datos = await r.json();
      if (datos.length) {
        document.getElementById("origen").textContent = "Datos en vivo desde Node-RED (simulados)";
        return datos;
      }
    } catch (err) {
      document.getElementById("origen").textContent = "Sin conexión con Node-RED: simulando en el navegador";
    }
  }
  return puentes.map((p) => simularLectura(p));
}

function crear(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function fila(nombre, valor) {
  const f = crear("span", "dato");
  f.append(crear("span", "", nombre), crear("span", "", valor));
  return f;
}

const tarjetas = {};
function dibujarTarjetas() {
  const cont = document.getElementById("puentes");
  puentes.forEach((p) => {
    const ev = evaluar(p);
    if (!tarjetas[p.id]) {
      tarjetas[p.id] = crear("button");
      tarjetas[p.id].type = "button";
      tarjetas[p.id].addEventListener("click", () => { elegido = p.id; dibujar(); });
      cont.append(tarjetas[p.id]);
    }
    const t = tarjetas[p.id];
    t.className = "puente " + ev.nivel;
    t.setAttribute("aria-pressed", String(p.id === elegido));
    const titulo = crear("strong", "", "Puente " + p.id);
    titulo.append(crear("span", "nivel", NOMBRES[ev.nivel]));
    t.replaceChildren(
      titulo,
      crear("span", "temp", p.temperatura.toFixed(1) + " °C"),
      fila("Estado", p.enMarcha ? "En marcha" : "Detenido"),
      fila("Carga", p.cargaTon.toFixed(1) + " t"),
      fila("Corriente", p.corriente.toFixed(1) + " A"),
      fila("Izajes", String(p.izajes)),
      fila("Uso", p.horasUso.toFixed(1) + " / " + LIMITES.horasMantencion + " h"),
      fila("Mantención", ev.mantencion ? "Programar" : "Al día")
    );
  });
}

function dibujarGrafico() {
  document.getElementById("titulo-grafico").textContent = "Temperatura del motor, puente " + elegido;
  const svg = document.getElementById("grafico");
  const ns = "http://www.w3.org/2000/svg";
  const y = (t) => 220 - ((t - 20) / 100) * 200; // escala de 20 a 120 °C
  const nodos = [];
  const agregar = (tipo, attrs, texto) => {
    const n = document.createElementNS(ns, tipo);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    if (texto) n.textContent = texto;
    nodos.push(n);
  };
  [20, 40, 60, 80, 100, 120].forEach((t) => {
    agregar("line", { x1: 40, x2: 630, y1: y(t), y2: y(t), stroke: "var(--borde)" });
    agregar("text", { x: 32, y: y(t) + 4, "text-anchor": "end" }, String(t));
  });
  [["tempAviso", "var(--aviso)"], ["tempCritica", "var(--critica)"]].forEach(([k, color]) =>
    agregar("line", { x1: 40, x2: 630, y1: y(LIMITES[k]), y2: y(LIMITES[k]), stroke: color, "stroke-dasharray": "6 4" }));
  const puntos = (historial[elegido] || [])
    .map((t, i) => (40 + (i / (MAX_PUNTOS - 1)) * 590).toFixed(1) + "," + y(t).toFixed(1)).join(" ");
  agregar("polyline", { points: puntos, fill: "none", stroke: "var(--azul)", "stroke-width": 2.5 });
  svg.replaceChildren(...nodos);
}

function dibujarAlertas() {
  const lista = document.getElementById("alertas");
  lista.replaceChildren(...(alertas.length ? alertas : ["Sin alertas"]).map((a) => crear("li", "", a)));
}

function dibujar() { dibujarTarjetas(); dibujarGrafico(); dibujarAlertas(); }

async function ciclo() {
  puentes = await leer();
  puentes.forEach((p) => {
    const h = (historial[p.id] = historial[p.id] || []);
    h.push(p.temperatura);
    if (h.length > MAX_PUNTOS) h.shift();
    const nivel = evaluar(p).nivel;
    if (nivel !== "normal" && nivel !== nivelPrevio[p.id]) {
      const hora = new Date().toLocaleTimeString("es-CL");
      alertas = [hora + " · Puente " + p.id + " · " + NOMBRES[nivel] + " · " + p.temperatura.toFixed(1) + " °C", ...alertas].slice(0, 8);
    }
    nivelPrevio[p.id] = nivel;
  });
  dibujar();
  setTimeout(ciclo, INTERVALO_MS);
}
ciclo();
