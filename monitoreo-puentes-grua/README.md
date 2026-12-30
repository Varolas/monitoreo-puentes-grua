# Monitoreo de puentes grúa (demo IoT)

Demostración de un sistema de monitoreo industrial: lee variables de 6 puentes grúa, detecta sobrecalentamiento de motores y avisa cuándo corresponde mantención según las horas de uso.

**Los datos son simulados.** El proyecto recrea la idea de un sistema que desarrollé en mi trabajo anterior. No contiene código, datos ni información de ningún cliente.

![Panel web](docs/captura.png)

## Qué hace

- Simula temperatura, corriente, carga, izajes y horas de uso de cada puente.
- Genera alertas de aviso (80 °C) y críticas (95 °C), sin repetirlas mientras el nivel no cambia.
- Marca mantención al llegar a 250 horas de uso, en vez de hacerlo por fecha.
- Guarda el historial en InfluxDB y lo grafica en Grafana.
- Incluye un panel web en HTML, CSS y JavaScript, sin librerías.

Los límites son valores de demostración y se cambian en `docs/logica.js`.

## Cómo funciona

```
Simulador (Node-RED) ──> InfluxDB ──> Grafana
        └── API /api/puentes ──> Panel web
```

En un equipo real, el simulador se reemplaza por la lectura del PLC, los variadores de frecuencia y los sensores.

## Verlo sin instalar nada

Abre `docs/index.html` en el navegador. Simula los datos en la misma página.

## Levantar el sistema completo

Necesitas Docker.

1. Copia `.env.example` como `.env` y cambia la clave y el token.
2. Ejecuta `docker compose up -d`.
3. Abre Node-RED en <http://localhost:1880> y Grafana en <http://localhost:3000> (usuario `admin`).
4. Para ver el panel web con los datos de Node-RED, abre `docs/index.html?api=http://localhost:1880/api/puentes`.

Es una demo para uso local. Node-RED no tiene contraseña, así que no la publiques en internet.

## Carpetas

| Carpeta | Contenido |
|---|---|
| `docs/` | Panel web y lógica de simulación y alertas |
| `node-red/data/` | Flujo de Node-RED |
| `grafana/` | Conexión a InfluxDB y dashboard |
| `herramientas/` | Genera el flujo a partir de `docs/logica.js` |
| `test/` | Pruebas de la lógica |

Si cambias `docs/logica.js`, ejecuta `node herramientas/generar-flujo.js` y reinicia Node-RED. Las pruebas se corren con `node --test` (Node 20 o superior).

## Autor

Alvaro Rojas Solar, Técnico Universitario en Robótica y Mecatrónica. 
