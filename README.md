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

## Mover bloques

En «Hoy», arrastra un bloque en la barra del día o por ⠿ en la lista (con teclado, flechas arriba y abajo sobre ⠿). Cada bloque conserva su duración y las pausas siguen entre bloque y bloque. Solo cambia el día de hoy; para todos los días, usa «Horario».

## Urgencias

El botón «Urgencia» para lo que estés haciendo y cronometra la interrupción. Al terminarla, el tiempo se descuenta del bloque de estudio y puedes recuperarlo en el siguiente bloque de trabajo. Si dura menos de un minuto, no se guarda.

## Métricas

- **Por semana:** estudio total comparado con la semana anterior (la semana en curso, hasta el mismo día), media por día estudiado, urgencias, estudio por día y reparto del tiempo entre trabajo, daily y estudio.
- **Progreso:** racha, total por materia, las últimas 8 semanas frente a la meta y un mapa de constancia de 16 semanas.
- **Examen:** con una fecha en Ajustes, los días que faltan y las horas que sumarás al ritmo de tus últimas 4 semanas completas.

Solo cuentan los bloques marcados como hechos. Los cálculos están en `src/jornada/metricas.ts`.

## Ajustes

Apariencia clara u oscura, cuatro combinaciones de colores, segundos en la cuenta atrás, nombre y meta semanal de cada materia, fecha del examen y días que cuentan para la racha.

## Datos

Se guardan en el navegador, y borrar los datos del navegador los elimina. Con la sincronización activada, hay además una copia en Firebase, igual en todos tus equipos. En «Ajustes» puedes exportar una copia e importarla en otro sitio.

### Sincronizar con Firebase

Opcional: mientras `src/nube/configuracion.ts` tenga `null`, la app no muestra nada de la nube.

1. Crea un proyecto en Firebase, activa Google en Authentication y autoriza el dominio de la web.
2. Crea la base de datos de Firestore y pega en su pestaña de reglas el contenido de `firestore.rules`: cada cuenta solo accede a su documento.
3. Pon el `firebaseConfig` de tu app web en `src/nube/configuracion.ts`. No es secreto.

Si dos equipos cambian cosas sin verse, la app pregunta con cuáles te quedas; los otros se guardan aparte en ese navegador. `VITE_EMULADOR=1` usa los emuladores locales (Auth en 9099 y Firestore en 8085).

## Publicar en GitHub Pages

1. Sube el proyecto a la rama `main` de un repositorio público (con GitHub Free, Pages no admite privados).
2. En Settings > Pages, elige «GitHub Actions» como origen.
3. Cada push a `main` pasa los tests y publica.

El repositorio y la web son públicos, pero tus datos no: solo salen de tu navegador si activas la sincronización, y entonces van a tu proyecto de Firebase.

## Tipografía

[Archivo](https://github.com/Omnibus-Type/Archivo), con licencia SIL Open Font License (`src/fuentes/LICENSE-archivo.txt`).
