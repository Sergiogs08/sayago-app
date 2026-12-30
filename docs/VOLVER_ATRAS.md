# Volver a la versión anterior al rediseño

La versión de SAYAGO anterior al rediseño del 30 de diciembre de 2026 es el commit **`2c277fc3376c622e9c0b63a0def6c220d4d052de`** («Décima pasada cerrada»).

Dónde está guardada:

- En el historial de `claude/inspiring-darwin-8nmq92`. Todo el rediseño son commits posteriores: esta rama no se reescribe ni se fuerza, para que ese punto no se pierda.
- Es también el último commit de `claude/awesome-shannon-q0fj7m`, la rama de producción, mientras no se publique el rediseño.

El rediseño no cambia el esquema de la base de datos ni los datos guardados: volver atrás es volver a publicar el código anterior.

## Cómo volver

**Verla sin tocar nada**

    git worktree add ../sayago-antes 2c277fc
    cd ../sayago-antes && npm ci && npm run dev

**Si el rediseño ya está en producción y hay que retirarlo**

1. Lo más rápido: en Vercel, *Deployments*, elegir el despliegue de `2c277fc` y *Instant Rollback*.
2. En el código, sin borrar historia: `git revert --no-commit 2c277fc..HEAD && git commit -m "Volver a la versión anterior al rediseño"`.

**Recuperar una sola pantalla**

    git checkout 2c277fc -- src/atleta/Hoy.tsx

Suele hacer falta recuperar también sus estilos de `src/estilos/`.

## Etiqueta

La etiqueta `antes-del-rediseno` solo existe en local: el entorno de trabajo no puede subir etiquetas. Para dejarla fija en GitHub:

    git tag antes-del-rediseno 2c277fc && git push origin antes-del-rediseno

## Volver a antes de la preparación híbrida

La versión con el rediseño y sin la parte híbrida es `bbf7227`. Se vuelve igual que arriba, cambiando el commit.

La migración `20261231000002_deporte.sql` solo añade: **no hace falta quitarla** para volver a la web anterior. Si aun así se quiere deshacer, `supabase/reversion/20261231_deporte.sql` la retira. No borra datos: si ya hay actividades, marcas o convocatorias guardadas, se para y lo dice.
