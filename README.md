# Jornada en bloques

Planificador de la jornada de teletrabajo. Web en React + TypeScript, sin servidor: los datos se guardan en el navegador.

## Usarla

Ábrela en GitHub Pages, o arráncala en desarrollo (Node 22.12 o superior):

```
npm install
npm run dev
```

`npm test` pasa los tests y `npm run build` genera `dist/`, con toda la app dentro de `index.html`.

## Plan del día

El día empieza con trabajo (8:30) y la daily (9:00). Lo que viene después depende de cuánto trabajo tienes:

| | Después de la daily (T trabajo, E estudio) |
| --- | --- |
| Poco trabajo | T E E E, comida, E E E |
| Trabajo normal | T E T E, comida, T E E |
| Mucho trabajo | T T T E, comida, T E T |

El estudio es de la materia que elijas; en equilibrado, dos de cada tres bloques son de certificación. Mientras trabaja el agente, «Pasar este bloque a certificación» cambia solo el bloque actual.

Las reglas están en `src/jornada/plan.ts`.

## Urgencias

El botón «Urgencia» para lo que estés haciendo y cronometra la interrupción. Al terminarla, el tiempo se descuenta del bloque de estudio y puedes recuperarlo en el siguiente bloque de trabajo. Si dura menos de un minuto, no se guarda.

## Datos

Cada navegador guarda los suyos: no se sincronizan entre equipos, y borrar los datos del navegador los elimina. En «Ver historial» puedes exportar una copia e importarla en otro sitio.

## Publicar en GitHub Pages

1. Sube el proyecto a la rama `main` de un repositorio público (con GitHub Free, Pages no admite privados).
2. En Settings > Pages, elige «GitHub Actions» como origen.
3. Cada push a `main` pasa los tests y publica.

El repositorio y la web son públicos, pero tus datos no: no salen de tu navegador.
