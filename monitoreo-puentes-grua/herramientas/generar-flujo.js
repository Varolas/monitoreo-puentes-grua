// Genera node-red/data/flows.json usando la misma lógica que la página web.
// Uso: node herramientas/generar-flujo.js
const fs = require("fs");
const path = require("path");
const raiz = path.join(__dirname, "..");
const logica = fs.readFileSync(path.join(raiz, "docs", "logica.js"), "utf8").split('if (typeof module')[0];

const simular = logica + `
let puentes = flow.get("puentes") || [1, 2, 3, 4, 5, 6].map(crearEstado);
puentes = puentes.map((p) => simularLectura(p));
flow.set("puentes", puentes);
msg.payload = puentes.map((p) => Object.assign({}, p, evaluar(p)));
return msg;`;

const lineas = `// Formato "line protocol" de InfluxDB: medición,etiquetas campos
msg.payload = msg.payload.map((p) =>
  "puente_grua,puente=" + p.id + ",nivel=" + p.nivel +
  " temperatura=" + p.temperatura + ",corriente=" + p.corriente + ",carga=" + p.cargaTon +
  ",izajes=" + p.izajes + "i,horas_uso=" + p.horasUso +
  ",en_marcha=" + (p.enMarcha ? 1 : 0) + "i,mantencion=" + (p.mantencion ? 1 : 0) + "i"
).join("\\n");
msg.url = env.get("INFLUX_URL") + "/api/v2/write?org=" + env.get("INFLUX_ORG") + "&bucket=" + env.get("INFLUX_BUCKET");
msg.headers = { Authorization: "Token " + env.get("INFLUX_TOKEN"), "Content-Type": "text/plain; charset=utf-8" };
return msg;`;

const alertar = `// Avisa solo cuando el nivel cambia, para no repetir la misma alerta.
const previo = context.get("previo") || {};
const nuevas = msg.payload.filter((p) => p.nivel !== "normal" && p.nivel !== previo[p.id]);
msg.payload.forEach((p) => { previo[p.id] = p.nivel; });
context.set("previo", previo);
return [nuevas.map((p) => ({ payload: "Puente " + p.id + ": temperatura " + p.nivel + " (" + p.temperatura + " °C)" }))];`;

const z = "monitoreo";
const f = (id, name, func, x, y, wires) => ({ id, type: "function", z, name, func, outputs: 1, timeout: 0, noerr: 0, initialize: "", finalize: "", libs: [], x, y, wires: [wires] });
const depurar = (id, name, x, y) => ({ id, type: "debug", z, name, active: true, tosidebar: true, console: false, tostatus: false, complete: "payload", targetType: "msg", x, y, wires: [] });
const flujo = [
  { id: z, type: "tab", label: "Monitoreo de puentes grúa", disabled: false, info: "Datos simulados" },
  { id: "reloj", type: "inject", z, name: "Cada 5 s", props: [{ p: "payload" }], repeat: "5", crontab: "", once: true, onceDelay: 1, topic: "", payload: "", payloadType: "date", x: 120, y: 120, wires: [["simular"]] },
  f("simular", "Simular y evaluar", simular, 310, 120, ["lineas", "alertar"]),
  f("lineas", "Preparar para InfluxDB", lineas, 550, 100, ["guardar"]),
  { id: "guardar", type: "http request", z, name: "Guardar en InfluxDB", method: "POST", ret: "txt", paytoqs: "ignore", url: "", tls: "", persist: false, proxy: "", insecureHTTPParser: false, authType: "", senderr: false, headers: [], x: 780, y: 100, wires: [["revisar"]] },
  { id: "revisar", type: "switch", z, name: "¿Falló?", property: "statusCode", propertyType: "msg", rules: [{ t: "neq", v: "204", vt: "num" }], checkall: "true", repair: false, outputs: 1, x: 960, y: 100, wires: [["error"]] },
  depurar("error", "Error de InfluxDB", 1130, 100),
  f("alertar", "Alertas nuevas", alertar, 530, 160, ["alerta"]),
  depurar("alerta", "Alerta preventiva", 750, 160),
  { id: "api", type: "http in", z, name: "", url: "/api/puentes", method: "get", upload: false, swaggerDoc: "", x: 140, y: 260, wires: [["leer"]] },
  f("leer", "Último estado", `msg.payload = flow.get("puentes") || [];\nmsg.headers = { "Access-Control-Allow-Origin": "*" };\nreturn msg;`, 340, 260, ["responder"]),
  { id: "responder", type: "http response", z, name: "", statusCode: "", headers: {}, x: 510, y: 260, wires: [] }
];
fs.writeFileSync(path.join(raiz, "node-red", "data", "flows.json"), JSON.stringify(flujo, null, 2) + "\n");
console.log("flows.json generado");
