# Plan de estudio: bioinformática y datos

26 semanas, 6 sesiones por semana, 2 horas por sesión.


# Semana 1: SQL: de intermedio a sólido


## 1.1 Filtros y ordenamiento avanzado

**Por qué importa:** Filtrar bien es la base de toda consulta de negocio. Un error de precedencia entre AND y OR cambia el resultado sin dar error, y eso pasa desapercibido en producción.

Una consulta SQL se lee como una frase: **SELECT** qué columnas quiero, **FROM** de qué tabla, **WHERE** qué filas dejo pasar, **ORDER BY** en qué orden.

### Combinar condiciones
`AND` exige que se cumplan todas. `OR` deja pasar si se cumple al menos una. SQL resuelve `AND` antes que `OR`, igual que en matemáticas la multiplicación va antes que la suma. Por eso, si mezclas los dos, **usa siempre paréntesis**.

> `ciudad = 'Montería' OR ciudad = 'Cereté' AND sexo = 'F'` trae a TODOS los de Montería (hombres y mujeres) y solo a las mujeres de Cereté. Casi nunca es lo que querías.

### Atajos útiles
- `IN ('A','B')`: reemplaza varios `OR` sobre la misma columna.
- `BETWEEN 10 AND 20`: incluye los dos extremos.
- `LIKE 'Ana%'`: empieza por Ana. `%` es cualquier texto; `_` es un solo carácter.

### NULL no es un valor
`NULL` significa "no se sabe". Preguntar si algo desconocido es igual a otra cosa no da ni sí ni no, así que `= NULL` nunca trae filas. Se usa `IS NULL` o `IS NOT NULL`.

### Ordenar y limitar
`ORDER BY ciudad ASC, nombre DESC` ordena primero por ciudad y desempata por nombre. `LIMIT 10 OFFSET 20` salta 20 filas y trae las 10 siguientes.

### Ejemplo
Sesiones con ganancia de peso alta (más de 3 kg entre llegada y salida) o con alguna complicación, durante marzo:
```sql
SELECT id, paciente_id, fecha,
       ROUND(peso_pre - peso_post, 1) AS kg_retirados,
       complicacion
FROM sesiones
WHERE fecha BETWEEN '2026-03-01' AND '2026-03-31'
  AND (peso_pre - peso_post > 3 OR complicacion IS NOT NULL)
ORDER BY kg_retirados DESC
LIMIT 10;
```
Quita los paréntesis y vuelve a ejecutar: aparecen sesiones que no son de marzo. Ese es el error silencioso.

### Ejercicios

**Ejercicio.** Muestra `nombre` y `ciudad` de las pacientes mujeres que viven en Cereté o Lorica, ordenadas por nombre.

**Solución.** `IN` evita el problema de paréntesis:
```sql
SELECT nombre, ciudad FROM pacientes
WHERE sexo = 'F' AND ciudad IN ('Cereté','Lorica')
ORDER BY nombre;
```

**Ejercicio.** ¿Qué pacientes no tienen teléfono registrado? Muestra `id` y `nombre`.

**Solución.** Con `= NULL` el resultado sale vacío. Lo correcto es `IS NULL`:
```sql
SELECT id, nombre FROM pacientes WHERE telefono IS NULL;
```

**Ejercicio.** Muestra `id`, `fecha` y `duracion_min` de las 5 sesiones más recientes que duraron menos de 240 minutos. Si hay empate de fecha, primero el `id` mayor.

**Solución.** 
```sql
SELECT id, fecha, duracion_min FROM sesiones
WHERE duracion_min < 240
ORDER BY fecha DESC, id DESC
LIMIT 5;
```

### Pasos de hoy
- [ ] Resuelve los 3 ejercicios de esta página en el editor, sin mirar la solución hasta intentarlo dos veces.
- [ ] Refuerza en SQLZoo con «SELECT from WORLD» (enlace abajo): solo escribes SQL, el inglés casi no importa.
- [ ] Escribe en tus notas la regla de los paréntesis con un ejemplo tuyo.

### Rúbrica: lo lograste si puedes decir
- [ ] Escribo una consulta con 3 condiciones combinadas sin mirar apuntes
- [ ] Sé explicar por qué (A OR B) AND C no es lo mismo que A OR (B AND C)
- [ ] Resolví los 3 ejercicios de la página

### Tarjetas

- **¿Qué se evalúa primero en SQL, AND u OR?**
  AND. Por eso, si los mezclas, usa paréntesis para dejar clara la intención.

- **¿Por qué `WHERE telefono = NULL` no trae nada?**
  NULL es "desconocido"; compararlo con = no da verdadero nunca. Se usa IS NULL.

- **¿BETWEEN 10 AND 20 incluye el 10 y el 20?**
  Sí, incluye los dos extremos.

- **En LIKE, ¿qué diferencia hay entre % y _?**
  % es cualquier cantidad de caracteres (incluso cero); _ es exactamente un carácter.


## 1.2 JOINs a fondo

**Por qué importa:** El JOIN es la operación más usada en trabajo real y la que más se pregunta en entrevistas. Confundir INNER con LEFT hace que pierdas filas silenciosamente.

Los datos viven repartidos en varias tablas para no repetirse. El `JOIN` las vuelve a juntar usando una columna en común.

- **Clave primaria**: identifica una fila de forma única (`pacientes.id`).
- **Clave foránea**: apunta a la clave de otra tabla (`sesiones.paciente_id`).

### Los cuatro tipos
| Tipo | Qué filas quedan |
|---|---|
| INNER JOIN | Solo las que tienen pareja en ambas tablas |
| LEFT JOIN | Todas las de la izquierda; sin pareja, la derecha queda en NULL |
| RIGHT JOIN | Al revés que LEFT |
| FULL JOIN | Todas las de ambos lados |

En la práctica usarás INNER y LEFT casi siempre.

> Pregunta clave: **¿me importa ver los que NO tienen pareja?** Si la respuesta es sí, usa LEFT JOIN.

### Dos trampas comunes
1. **Perder filas**: con INNER JOIN, los pacientes sin sesiones desaparecen sin aviso.
2. **Duplicar filas**: si un paciente tiene 15 sesiones, al unir aparece 15 veces. Si luego sumas algo que era del paciente, lo sumas 15 veces.

### El truco para encontrar "los que no tienen"
LEFT JOIN y luego filtrar donde la derecha quedó en NULL.

### Ejemplo
Tres tablas en una consulta. Lee los JOIN en orden: parto de sesiones, traigo el paciente, traigo la máquina.
```sql
SELECT s.fecha, p.nombre AS paciente, m.modelo, m.sede, s.ktv
FROM sesiones AS s
INNER JOIN pacientes AS p ON p.id = s.paciente_id
INNER JOIN maquinas  AS m ON m.id = s.maquina_id
WHERE s.fecha >= '2026-06-20'
ORDER BY s.fecha;
```
Y los que no tienen pareja:
```sql
SELECT p.id, p.nombre
FROM pacientes p
LEFT JOIN sesiones s ON s.paciente_id = p.id
WHERE s.id IS NULL;
```

### Ejercicios

**Ejercicio.** Lista `nombre` del paciente y nombre de su EPS (llámala `eps`). Deben salir los 18 pacientes, también los que no tienen EPS.

**Solución.** Como quiero ver también a los que no tienen EPS, va LEFT JOIN:
```sql
SELECT p.nombre, e.nombre AS eps
FROM pacientes p LEFT JOIN eps e ON e.id = p.eps_id;
```

**Ejercicio.** ¿Qué máquinas no se han usado nunca? Muestra `id` y `modelo`.

**Solución.** 
```sql
SELECT m.id, m.modelo FROM maquinas m
LEFT JOIN sesiones s ON s.maquina_id = m.id
WHERE s.id IS NULL;
```

**Ejercicio.** Muestra `fecha`, nombre del paciente y nombre de quien lo atendió (tabla `personal`) en las sesiones con complicación 'Calambres'.

**Solución.** La tabla `personal` se une por `personal_id`:
```sql
SELECT s.fecha, p.nombre, e.nombre
FROM sesiones s
JOIN pacientes p ON p.id = s.paciente_id
JOIN personal  e ON e.id = s.personal_id
WHERE s.complicacion = 'Calambres';
```

### Pasos de hoy
- [ ] En papel, dibuja dos tablas de 3 filas y escribe a mano qué queda con INNER y qué queda con LEFT.
- [ ] Resuelve los 3 ejercicios en el editor.
- [ ] Cambia el LEFT por INNER en el ejercicio 1 y cuenta cuántos pacientes se pierden. Explica por qué.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico con mis palabras la diferencia entre INNER y LEFT JOIN
- [ ] Escribo un JOIN de 3 tablas sin consultar la sintaxis
- [ ] Reconozco cuándo un JOIN me está duplicando filas y sé por qué

### Tarjetas

- **¿Qué pasa con las filas sin pareja en un INNER JOIN?**
  Desaparecen del resultado, sin ningún aviso.

- **¿Cómo encuentras pacientes que no tienen ninguna sesión?**
  LEFT JOIN de pacientes a sesiones y WHERE sesiones.id IS NULL.

- **¿Por qué un JOIN puede duplicar filas?**
  Porque la clave se repite en la otra tabla: cada coincidencia genera una fila.

- **¿Qué es una clave foránea?**
  Una columna que apunta a la clave primaria de otra tabla.


## 1.3 Subconsultas y CTEs

**Por qué importa:** Las consultas de negocio reales se vuelven ilegibles rápido. Una CTE (WITH) convierte una consulta anidada imposible de leer en pasos con nombre.

Una **subconsulta** es una consulta dentro de otra. Se usa cuando necesitas un resultado intermedio.

### Dónde puede ir
- En el **WHERE**: filtrar con un valor calculado. *Sesiones más largas que el promedio.*
- En el **SELECT**: traer un dato extra por fila.
- En el **FROM**: usar un resultado como si fuera una tabla.

### CTE: ponerle nombre a cada paso
Con `WITH` escribes los pasos en orden, de arriba hacia abajo. El resultado es el mismo que con subconsultas, pero se lee como una receta:

1. primero calculo esto,
2. con eso calculo lo otro,
3. y al final muestro.

> Regla práctica: si tu consulta tiene una subconsulta dentro de otra, pásala a CTE.

### IN, EXISTS o JOIN
- `IN (subconsulta)`: la columna está en esa lista. Fácil de leer.
- `EXISTS (subconsulta)`: solo pregunta si hay al menos una fila. Se detiene al encontrar la primera.
- `JOIN`: cuando además necesitas columnas de la otra tabla.

**Cuidado**: `NOT IN` con una lista que contiene un NULL no devuelve nada. Para "los que no están", prefiere `NOT EXISTS`.

### Ejemplo
Pacientes cuyo Kt/V promedio está por debajo del promedio general. Compara las dos versiones:
```sql
WITH por_paciente AS (
  SELECT paciente_id, AVG(ktv) AS ktv_prom
  FROM sesiones
  GROUP BY paciente_id
),
general AS (
  SELECT AVG(ktv) AS ktv_general FROM sesiones
)
SELECT p.nombre, ROUND(pp.ktv_prom, 3) AS ktv_prom
FROM por_paciente pp
JOIN pacientes p ON p.id = pp.paciente_id
CROSS JOIN general g
WHERE pp.ktv_prom < g.ktv_general
ORDER BY ktv_prom;
```
`CROSS JOIN` con una tabla de una sola fila pega ese valor a todas las filas.

### Ejercicios

**Ejercicio.** Muestra `id` y `costo` de las sesiones cuyo costo es el máximo de toda la tabla.

**Solución.** El máximo se calcula en una subconsulta:
```sql
SELECT id, costo FROM sesiones
WHERE costo = (SELECT MAX(costo) FROM sesiones);
```

**Ejercicio.** Usando `EXISTS`, muestra el `nombre` de los pacientes que alguna vez tuvieron 'Hipotensión'.

**Solución.** 
```sql
SELECT nombre FROM pacientes p
WHERE EXISTS (SELECT 1 FROM sesiones s
              WHERE s.paciente_id = p.id AND s.complicacion = 'Hipotensión');
```

**Ejercicio.** Con una CTE que cuente sesiones por paciente, muestra `nombre` y `n` de los que tienen más de 15 sesiones.

**Solución.** 
```sql
WITH conteo AS (
  SELECT paciente_id, COUNT(*) AS n FROM sesiones GROUP BY paciente_id
)
SELECT p.nombre, c.n FROM conteo c
JOIN pacientes p ON p.id = c.paciente_id
WHERE c.n > 15;
```

### Pasos de hoy
- [ ] Ejecuta el ejemplo y luego quita la CTE `general`, reemplazándola por una subconsulta en el WHERE. Debe dar lo mismo.
- [ ] Resuelve los 3 ejercicios.
- [ ] Toma un ejercicio de ayer y reescríbelo con CTE.

### Rúbrica: lo lograste si puedes decir
- [ ] Escribo una CTE con WITH sin consultar la sintaxis
- [ ] Convierto una subconsulta en CTE y verifico que el resultado no cambia
- [ ] Sé decir en qué caso usaría EXISTS en vez de IN

### Tarjetas

- **¿Qué ventaja tiene una CTE (WITH) sobre una subconsulta anidada?**
  Se lee en orden, cada paso tiene nombre y se puede reutilizar en la misma consulta.

- **¿Cuál es el peligro de NOT IN?**
  Si la lista contiene un NULL, no devuelve ninguna fila. Mejor NOT EXISTS.

- **¿Qué revisa EXISTS?**
  Solo si la subconsulta devuelve al menos una fila; no importan sus valores.


## 1.4 Agregaciones avanzadas

**Por qué importa:** Casi toda pregunta de negocio ('top 5 clientes', 'promedio por mes') es una agregación. El error típico es confundir WHERE con HAVING.

Agregar es resumir muchas filas en una: contar, sumar, promediar. `GROUP BY` dice **por qué categoría** se resume.

### El orden real en que trabaja SQL
1. `FROM` y `JOIN`: junta las tablas
2. `WHERE`: filtra **filas**
3. `GROUP BY`: arma los grupos
4. `HAVING`: filtra **grupos**
5. `SELECT`: calcula lo que se muestra
6. `ORDER BY` y `LIMIT`

Con este orden se entiende todo. Por ejemplo, no puedes escribir `WHERE COUNT(*) > 5` porque en el paso 2 todavía no hay grupos. Va en `HAVING`.

### Tres formas de contar
- `COUNT(*)`: cuenta filas.
- `COUNT(ktv)`: cuenta filas donde ktv **no** es NULL.
- `COUNT(DISTINCT paciente_id)`: cuenta pacientes distintos.

### NULL en los promedios
`AVG` ignora los NULL. Si 16 sesiones no tienen Kt/V, el promedio sale solo de las otras. Puede estar bien, pero tienes que saberlo y decirlo.

> Regla: toda columna del SELECT que no esté dentro de una función de agregación debe ir en el GROUP BY.

### Ejemplo
Resumen por sede, solo de sedes con más de 50 sesiones:
```sql
SELECT m.sede,
       COUNT(*)                      AS sesiones,
       COUNT(s.ktv)                  AS con_ktv,
       COUNT(DISTINCT s.paciente_id) AS pacientes,
       ROUND(AVG(s.ktv), 2)          AS ktv_prom,
       ROUND(100.0 * COUNT(s.complicacion) / COUNT(*), 1) AS pct_complic
FROM sesiones s
JOIN maquinas m ON m.id = s.maquina_id
GROUP BY m.sede
HAVING COUNT(*) > 50;
```
`100.0` con decimal es a propósito: en muchos motores, dividir entero entre entero corta los decimales.

### Ejercicios

**Ejercicio.** ¿Cuántos pacientes hay por ciudad? Muestra `ciudad` y `n`, de mayor a menor (desempata por ciudad).

**Solución.** 
```sql
SELECT ciudad, COUNT(*) AS n FROM pacientes
GROUP BY ciudad ORDER BY n DESC, ciudad;
```

**Ejercicio.** Cuenta cuántas veces ocurrió cada `complicacion` (sin incluir las sesiones sin complicación).

**Solución.** El filtro es sobre filas, antes de agrupar, así que va en WHERE:
```sql
SELECT complicacion, COUNT(*) AS n FROM sesiones
WHERE complicacion IS NOT NULL
GROUP BY complicacion;
```

**Ejercicio.** Muestra `maquina_id` y el costo total de las máquinas que acumulan más de 14 millones.

**Solución.** El filtro es sobre el grupo, así que va en HAVING:
```sql
SELECT maquina_id, SUM(costo) AS total FROM sesiones
GROUP BY maquina_id HAVING SUM(costo) > 14000000;
```

### Pasos de hoy
- [ ] Escribe de memoria el orden de ejecución (FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY).
- [ ] Resuelve los 3 ejercicios.
- [ ] Compara COUNT(*) con COUNT(ktv) en `sesiones` y explica la diferencia en tus notas.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico cuándo va WHERE y cuándo va HAVING sin dudar
- [ ] Escribo una consulta que agrupa y filtra por el resultado agregado
- [ ] Sé qué hace AVG cuando hay valores nulos

### Tarjetas

- **¿WHERE o HAVING para quedarte con grupos de más de 5 filas?**
  HAVING COUNT(*) > 5, porque WHERE actúa antes de que existan los grupos.

- **¿Qué diferencia hay entre COUNT(*) y COUNT(columna)?**
  COUNT(*) cuenta filas; COUNT(columna) ignora las filas donde esa columna es NULL.

- **¿En qué orden ejecuta SQL las partes de una consulta?**
  FROM/JOIN, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.

- **¿Qué hace AVG con los NULL?**
  Los ignora: no entran ni en la suma ni en el conteo.


## 1.5 Práctica intensiva

**Por qué importa:** Hoy no entra teoría nueva. El objetivo es repetir bajo presión hasta que la sintaxis salga automática, que es lo que necesitas en una entrevista.

Hoy no hay teoría nueva. Vas a entrenar un **método** para atacar cualquier problema, que es lo que te salva en una entrevista.

### El método de 5 pasos
1. **¿Qué es una fila del resultado?** Un paciente, un mes, una sede. Eso te da el GROUP BY.
2. **¿Qué tablas necesito?** Eso te da los JOIN.
3. **¿Qué filas sobran?** Eso te da el WHERE.
4. **¿Qué calculo?** SUM, AVG, COUNT.
5. **¿Qué grupos sobran y en qué orden va?** HAVING y ORDER BY.

### Construye por capas
No escribas toda la consulta de una vez. Escribe FROM y JOIN, ejecuta y mira. Agrega el WHERE, ejecuta. Agrega el GROUP BY, ejecuta. Si algo falla, sabes en qué capa fue.

> Antes de decir "listo", revisa: ¿el número de filas tiene sentido?, ¿hay duplicados?, ¿qué pasó con los NULL?

### Ejemplo
Problema: *"¿Qué pacientes del régimen Subsidiado tienen un Kt/V promedio menor a 1.35?"*

Una fila es un paciente. Tablas: sesiones, pacientes, eps. Sobran los de otro régimen. Calculo AVG. Sobran los grupos con 1.35 o más.
```sql
SELECT p.nombre, ROUND(AVG(s.ktv), 2) AS ktv_prom
FROM sesiones s
JOIN pacientes p ON p.id = s.paciente_id
JOIN eps e       ON e.id = p.eps_id
WHERE e.regimen = 'Subsidiado'
GROUP BY p.id, p.nombre
HAVING AVG(s.ktv) < 1.35
ORDER BY ktv_prom;
```

### Ejercicios

**Ejercicio.** (8 min) Costo total por EPS. Muestra `nombre` de la EPS y `total`, de mayor a menor.

**Solución.** 
```sql
SELECT e.nombre, SUM(s.costo) AS total
FROM sesiones s JOIN pacientes p ON p.id = s.paciente_id
JOIN eps e ON e.id = p.eps_id
GROUP BY e.id, e.nombre ORDER BY total DESC;
```

**Ejercicio.** (8 min) Por cada modelo de máquina: número de sesiones y número de sesiones con complicación. Columnas: `modelo`, `sesiones`, `complicadas`.

**Solución.** 
```sql
SELECT m.modelo, COUNT(*) AS sesiones, COUNT(s.complicacion) AS complicadas
FROM sesiones s JOIN maquinas m ON m.id = s.maquina_id
GROUP BY m.modelo;
```

**Ejercicio.** (10 min) Nombre de los pacientes que tuvieron 3 o más sesiones con complicación, y cuántas (`n`).

**Solución.** 
```sql
SELECT p.nombre, COUNT(*) AS n
FROM sesiones s JOIN pacientes p ON p.id = s.paciente_id
WHERE s.complicacion IS NOT NULL
GROUP BY p.id, p.nombre HAVING COUNT(*) >= 3;
```

**Ejercicio.** (10 min) Muestra todos los pacientes con su número de sesiones (`n`), incluidos los que tienen 0.

**Solución.** LEFT JOIN, y contar `s.id` en vez de `*`. Con `COUNT(*)` los que no tienen sesiones saldrían con 1:
```sql
SELECT p.nombre, COUNT(s.id) AS n
FROM pacientes p LEFT JOIN sesiones s ON s.paciente_id = p.id
GROUP BY p.id, p.nombre;
```

### Pasos de hoy
- [ ] Pon un cronómetro y resuelve los 4 problemas de la página con el método de 5 pasos.
- [ ] Resuelve 3 problemas fáciles más en DataLemur o StrataScratch (usa el traductor del navegador para el enunciado).
- [ ] Anota tus 3 errores más repetidos. Los atacas mañana.

### Rúbrica: lo lograste si puedes decir
- [ ] Resolví los 4 problemas de la página
- [ ] Tengo escrita la lista de mis 3 errores más frecuentes
- [ ] Resuelvo un problema medio en menos de 10 minutos

### Tarjetas

- **¿Cuál es la primera pregunta antes de escribir una consulta?**
  ¿Qué representa una fila del resultado? Eso define el GROUP BY.

- **Para contar sesiones por paciente incluyendo los que tienen 0, ¿qué cuentas?**
  COUNT(s.id) con LEFT JOIN. COUNT(*) daría 1 para los que no tienen.

- **¿Qué revisas antes de dar por buena una consulta?**
  Número de filas, posibles duplicados y qué pasó con los NULL.


## 1.6 Proyecto: 15 queries de negocio

**Por qué importa:** Aplicar la semana entera sobre una base real fija el conocimiento mucho mejor que más ejercicios sueltos, y te deja algo que mostrar.

Hoy conviertes la semana en una **pieza de portafolio**: un archivo SQL que responde preguntas de negocio reales sobre una base que no conocías.

### Por qué Chinook
Chinook es una base gratuita de una tienda de música: clientes, facturas, canciones. La usan muchos cursos, así que cualquier entrevistador la reconoce.

### Cómo explorar una base desconocida
1. Lista las tablas.
2. Mira 5 filas de cada una.
3. Dibuja cómo se conectan (busca columnas que terminan en `Id`).
4. Recién ahí, empieza a preguntar.

### Cómo se documenta una consulta
Un comentario arriba con la **pregunta**, y abajo el **hallazgo** en una línea. Quien lee debe entender sin ejecutar nada.

### Ejemplo
Plantilla para cada una de tus consultas:
```sql
-- Pregunta 3: ¿Qué 5 países generan más ingresos?
-- Hallazgo: EE. UU. concentra cerca de la cuarta parte de las ventas.
SELECT BillingCountry AS pais,
       ROUND(SUM(Total), 2) AS ingresos
FROM Invoice
GROUP BY BillingCountry
ORDER BY ingresos DESC
LIMIT 5;
```
Quince preguntas que puedes usar: ingresos por año, por país, por género musical; top 10 clientes; ticket promedio; canciones nunca vendidas; artista con más ventas; empleado con más ventas; clientes sin compras en el último año; mes con más ingresos; duración promedio por género; listas con más canciones; clientes por encima del promedio; ventas por formato; primer pedido de cada cliente.

### Pasos de hoy
- [ ] Descarga `Chinook_Sqlite.sqlite` (enlace abajo) y ábrela con DB Browser for SQLite, que es gratis y tiene interfaz en español.
- [ ] Explora las tablas con los 4 pasos de arriba (15 min).
- [ ] Escribe al menos 10 consultas hoy y completa las 15 en la semana. Mínimo 5 con JOIN y agregación, y 1 con CTE.
- [ ] Crea en GitHub el repositorio `sql-practica`, sube el archivo `.sql` y un README de 5 líneas.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo al menos 10 consultas que corren sin errores
- [ ] Al menos 5 combinan JOIN con agregación, y al menos 1 usa CTE
- [ ] El archivo está en GitHub y cada consulta dice qué pregunta responde

### Tarjetas

- **¿Cuáles son los 4 pasos para explorar una base desconocida?**
  Listar tablas, ver 5 filas de cada una, dibujar cómo se conectan y después preguntar.

- **¿Qué debe llevar una consulta en tu portafolio?**
  Un comentario con la pregunta y otro con el hallazgo.


# Semana 2: SQL avanzado: window functions y optimización


## 2.1 Window functions I: rankings

**Por qué importa:** Una window function calcula sobre un grupo de filas sin colapsarlas, a diferencia de GROUP BY. Por eso puedes ver el puesto de cada fila en un ranking sin perder el detalle.

`GROUP BY` aplasta las filas: 15 sesiones se vuelven 1. Una **función de ventana** calcula sobre el grupo pero **conserva cada fila**.

La forma siempre es la misma:

`FUNCION() OVER (PARTITION BY grupo ORDER BY criterio)`

- `PARTITION BY`: en qué grupos divido (como GROUP BY, pero sin aplastar).
- `ORDER BY`: en qué orden trabajo dentro del grupo.

### Tres formas de numerar
Con los valores 100, 90, 90, 80:

| Función | Resultado | Úsala cuando |
|---|---|---|
| ROW_NUMBER | 1, 2, 3, 4 | quieres exactamente N filas |
| RANK | 1, 2, 2, 4 | hay empates y quieres dejar el hueco |
| DENSE_RANK | 1, 2, 2, 3 | quieres los N valores más altos |

`NTILE(4)` reparte las filas en 4 partes: sirve para cuartiles.

### El patrón que más preguntan
*"El top N de cada grupo"*. No puedes filtrar la ventana en el WHERE, porque se calcula después. Entonces: **numero en una CTE y filtro afuera**.

### Ejemplo
Las 2 sesiones con mejor Kt/V de cada paciente:
```sql
WITH ordenadas AS (
  SELECT paciente_id, fecha, ktv,
         ROW_NUMBER() OVER (PARTITION BY paciente_id
                            ORDER BY ktv DESC, fecha) AS puesto
  FROM sesiones
  WHERE ktv IS NOT NULL
)
SELECT p.nombre, o.fecha, o.ktv, o.puesto
FROM ordenadas o
JOIN pacientes p ON p.id = o.paciente_id
WHERE o.puesto <= 2
ORDER BY p.nombre, o.puesto;
```

### Ejercicios

**Ejercicio.** Muestra `nombre`, `fecha_nacimiento` y el puesto por edad (`puesto`, 1 = mayor edad) de todos los pacientes.

**Solución.** El de mayor edad tiene la fecha de nacimiento más antigua:
```sql
SELECT nombre, fecha_nacimiento,
       RANK() OVER (ORDER BY fecha_nacimiento) AS puesto
FROM pacientes;
```

**Ejercicio.** Muestra `paciente_id` y `fecha` de la sesión más reciente de cada paciente, usando ROW_NUMBER.

**Solución.** 
```sql
WITH t AS (
  SELECT paciente_id, fecha,
         ROW_NUMBER() OVER (PARTITION BY paciente_id ORDER BY fecha DESC) AS n
  FROM sesiones)
SELECT paciente_id, fecha FROM t WHERE n = 1;
```

**Ejercicio.** Top 1 de cada sede: la máquina con más sesiones. Muestra `sede`, `maquina_id`, `n`.

**Solución.** Primero agrego, luego numero, luego filtro:
```sql
WITH c AS (
  SELECT m.sede, s.maquina_id, COUNT(*) AS n
  FROM sesiones s JOIN maquinas m ON m.id = s.maquina_id
  GROUP BY m.sede, s.maquina_id),
r AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY sede ORDER BY n DESC) AS puesto FROM c)
SELECT sede, maquina_id, n FROM r WHERE puesto = 1;
```

### Pasos de hoy
- [ ] Resuelve los 3 ejercicios.
- [ ] En el ejemplo, cambia ROW_NUMBER por RANK y luego por DENSE_RANK. Anota qué cambia en los empates.
- [ ] Escribe el patrón "top N por grupo" de memoria en tus notas.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico la diferencia entre ROW_NUMBER, RANK y DENSE_RANK con un ejemplo de empate
- [ ] Escribo una consulta de 'top N por grupo' sin consultar la sintaxis
- [ ] Entiendo qué hace PARTITION BY y en qué se parece a GROUP BY

### Tarjetas

- **¿En qué se diferencia una función de ventana de GROUP BY?**
  La ventana calcula sobre el grupo pero conserva todas las filas; GROUP BY las aplasta en una.

- **Valores 100, 90, 90, 80: ¿qué da RANK y qué da DENSE_RANK?**
  RANK: 1, 2, 2, 4. DENSE_RANK: 1, 2, 2, 3.

- **¿Cómo obtienes el top N por grupo?**
  ROW_NUMBER() OVER (PARTITION BY grupo ORDER BY valor DESC) en una CTE, y afuera filtras puesto <= N.

- **¿Por qué no puedes poner la ventana en el WHERE?**
  Porque las ventanas se calculan después del WHERE. Por eso se filtra desde una CTE.


## 2.2 Window functions II: comparar filas

**Por qué importa:** LAG y LEAD comparan una fila con la anterior o la siguiente. Es como se calcula 'cuánto creció respecto al mes pasado', la pregunta de negocio más común que existe.

¿Cuánto cambió respecto al mes pasado? Para responder necesitas **mirar otra fila**. Eso hacen:

- `LAG(x)`: el valor de la fila **anterior**.
- `LEAD(x)`: el valor de la fila **siguiente**.

La primera fila no tiene anterior, así que LAG devuelve NULL. Es correcto: no hay con qué comparar. No lo cambies por 0, porque inventarías un crecimiento.

### Variación porcentual
`(actual - anterior) / anterior * 100`

### Acumulados y medias móviles
- `SUM(x) OVER (ORDER BY mes)`: total acumulado hasta esa fila.
- `AVG(x) OVER (ORDER BY mes ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)`: promedio de esta fila y las 2 anteriores. Suaviza el ruido para ver la tendencia.

`ROWS BETWEEN` define el **marco**: qué filas entran en el cálculo.

### Ejemplo
Costo mensual, variación y acumulado:
```sql
WITH mensual AS (
  SELECT strftime('%Y-%m', fecha) AS mes, SUM(costo) AS total
  FROM sesiones GROUP BY mes
)
SELECT mes, total,
       LAG(total) OVER (ORDER BY mes) AS mes_anterior,
       ROUND(100.0 * (total - LAG(total) OVER (ORDER BY mes))
             / LAG(total) OVER (ORDER BY mes), 1) AS variacion_pct,
       SUM(total) OVER (ORDER BY mes) AS acumulado
FROM mensual;
```
`strftime` es de SQLite. En PostgreSQL sería `DATE_TRUNC('month', fecha)`. Lo ves el viernes.

### Ejercicios

**Ejercicio.** Para el paciente 1, muestra `fecha` y `dias`: los días que pasaron desde su sesión anterior. (En SQLite, `julianday(fecha)` convierte la fecha en número de días.)

**Solución.** 
```sql
SELECT fecha,
  julianday(fecha) - julianday(LAG(fecha) OVER (ORDER BY fecha)) AS dias
FROM sesiones WHERE paciente_id = 1;
```

**Ejercicio.** Muestra `mes`, `n` (sesiones del mes) y `acumulado` de sesiones.

**Solución.** 
```sql
WITH m AS (SELECT strftime('%Y-%m', fecha) AS mes, COUNT(*) AS n
           FROM sesiones GROUP BY mes)
SELECT mes, n, SUM(n) OVER (ORDER BY mes) AS acumulado FROM m;
```

**Ejercicio.** Para el paciente 2, muestra `fecha`, `peso_pre` y `media3`: la media móvil de las últimas 3 sesiones, redondeada a 2 decimales.

**Solución.** 
```sql
SELECT fecha, peso_pre,
  ROUND(AVG(peso_pre) OVER (ORDER BY fecha
        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS media3
FROM sesiones WHERE paciente_id = 2;
```

### Pasos de hoy
- [ ] Resuelve los 3 ejercicios.
- [ ] En el ejemplo, agrega una columna con LEAD y comprueba que la última fila queda en NULL.
- [ ] Repite el ejercicio 1 para todos los pacientes: ¿qué debes agregar dentro de OVER? (Respuesta: PARTITION BY paciente_id.)

### Rúbrica: lo lograste si puedes decir
- [ ] Calculo una variación porcentual entre periodos usando LAG
- [ ] Sé construir un total acumulado con SUM() OVER
- [ ] Manejo el NULL de la primera fila sin que rompa el cálculo

### Tarjetas

- **¿Qué devuelve LAG en la primera fila?**
  NULL, porque no hay fila anterior. No conviene reemplazarlo por 0.

- **¿Cómo se escribe un total acumulado por mes?**
  SUM(total) OVER (ORDER BY mes)

- **¿Qué hace ROWS BETWEEN 2 PRECEDING AND CURRENT ROW?**
  Limita el cálculo a la fila actual y las dos anteriores: una media móvil de 3.

- **Si calculas LAG para muchos pacientes a la vez, ¿qué no puede faltar?**
  PARTITION BY paciente_id. Si no, comparas a un paciente con otro.


## 2.3 CTEs recursivas y vistas

**Por qué importa:** Una vista guarda una consulta con nombre para reutilizarla. Las CTEs recursivas resuelven jerarquías (organigramas, árboles de categorías) que de otro modo son imposibles en SQL plano.

### Vistas
Una **vista** es una consulta guardada con nombre. La usas como si fuera una tabla, pero no guarda datos: cada vez que la llamas, se ejecuta de nuevo.

- **Ayuda** cuando varias personas necesitan la misma lógica, o para esconder columnas sensibles.
- **Estorba** cuando haces vistas sobre vistas sobre vistas: nadie sabe de dónde sale un número.

Una **vista materializada** (PostgreSQL) sí guarda el resultado. Es rápida, pero hay que refrescarla.

### CTE recursiva
Sirve para **jerarquías**: quién es jefe de quién, categorías dentro de categorías. Tiene dos partes unidas por `UNION ALL`:

1. **Caso base**: por dónde empiezo (la directora, que no tiene jefe).
2. **Paso recursivo**: a partir de los que ya encontré, busco los siguientes (los que tienen como jefe a alguien de la lista).

Se repite hasta que no aparecen filas nuevas. Si los datos tienen un ciclo, no terminaría nunca: por eso conviene llevar un contador de nivel y ponerle tope.

### Ejemplo
```sql
WITH RECURSIVE organigrama AS (
  SELECT id, nombre, cargo, 1 AS nivel          -- caso base
  FROM personal WHERE jefe_id IS NULL
  UNION ALL
  SELECT p.id, p.nombre, p.cargo, o.nivel + 1   -- paso recursivo
  FROM personal p
  JOIN organigrama o ON p.jefe_id = o.id
  WHERE o.nivel < 10                            -- tope de seguridad
)
SELECT nivel, nombre, cargo FROM organigrama ORDER BY nivel, nombre;
```
Una vista, de principio a fin:
```sql
CREATE VIEW resumen_paciente AS
SELECT p.id, p.nombre, COUNT(s.id) AS sesiones, ROUND(AVG(s.ktv),2) AS ktv
FROM pacientes p LEFT JOIN sesiones s ON s.paciente_id = p.id
GROUP BY p.id, p.nombre;
SELECT * FROM resumen_paciente WHERE ktv < 1.35;
```

### Ejercicios

**Ejercicio.** Con una CTE recursiva, genera los números del 1 al 5 en una columna `n`.

**Solución.** 
```sql
WITH RECURSIVE t AS (
  SELECT 1 AS n
  UNION ALL
  SELECT n + 1 FROM t WHERE n < 5)
SELECT n FROM t;
```

**Ejercicio.** Muestra el `nombre` de todas las personas que están por debajo de Iván Soto (id 2), a cualquier nivel.

**Solución.** El caso base son sus subordinados directos:
```sql
WITH RECURSIVE equipo AS (
  SELECT id, nombre FROM personal WHERE jefe_id = 2
  UNION ALL
  SELECT p.id, p.nombre FROM personal p JOIN equipo e ON p.jefe_id = e.id)
SELECT nombre FROM equipo;
```

### Pasos de hoy
- [ ] Ejecuta los dos ejemplos y resuelve los ejercicios.
- [ ] En tu base Chinook crea 2 vistas que guarden consultas que ya escribiste.
- [ ] Escribe en tus notas un caso donde una vista ayuda y otro donde estorba.

### Rúbrica: lo lograste si puedes decir
- [ ] Creo una vista y la consulto como si fuera una tabla
- [ ] Ejecuto una CTE recursiva y entiendo cuál es el caso base
- [ ] Sé explicar cuándo una vista ayuda a la legibilidad

### Tarjetas

- **¿Una vista guarda datos?**
  No, guarda la consulta. La vista materializada sí guarda el resultado y hay que refrescarla.

- **¿Qué dos partes tiene una CTE recursiva?**
  El caso base y el paso recursivo, unidos con UNION ALL.

- **¿Para qué se usa una CTE recursiva?**
  Para jerarquías: organigramas, árboles de categorías, o generar series.


## 2.4 Rendimiento: EXPLAIN e índices

**Por qué importa:** En una entrevista técnica pueden mostrarte una consulta lenta y preguntarte cómo la mejorarías. EXPLAIN es la herramienta que responde eso con datos, no con intuición.

Imagina buscar un tema en un libro. Sin índice, pasas página por página. Con índice, vas directo. En SQL es igual:

- **Recorrido completo** (*sequential scan*): lee todas las filas.
- **Búsqueda por índice** (*index scan*): salta a las que necesita.

### EXPLAIN: ver el plan
`EXPLAIN` antes de la consulta te muestra **cómo** la va a resolver, sin ejecutarla. En PostgreSQL, `EXPLAIN ANALYZE` sí la ejecuta y da tiempos reales. En SQLite se escribe `EXPLAIN QUERY PLAN`: si dice **SCAN**, recorre todo; si dice **SEARCH**, usa índice.

### Cuándo crear un índice
- En columnas que usas mucho en `WHERE` o en `JOIN`.
- Que tengan muchos valores distintos. Un índice sobre `sexo` casi no sirve.

**Tiene un costo**: cada INSERT debe actualizar también el índice. No indexes todo.

### Cosas que anulan el índice
- Aplicar una función a la columna: `WHERE strftime('%Y', fecha) = '2026'`. Mejor un rango: `WHERE fecha >= '2026-01-01' AND fecha < '2027-01-01'`.
- Empezar con comodín: `LIKE '%ez'`.
- `SELECT *`: no lo anula, pero trae columnas que no usas.

### Ejemplo
Compara el antes y el después:
```sql
EXPLAIN QUERY PLAN
SELECT * FROM sesiones WHERE fecha = '2026-03-10';
```
```sql
CREATE INDEX idx_fecha ON sesiones(fecha);
EXPLAIN QUERY PLAN
SELECT * FROM sesiones WHERE fecha = '2026-03-10';
```
Primero dice `SCAN sesiones`. Después, `SEARCH sesiones USING INDEX idx_fecha`.

### Ejercicios

**Ejercicio.** Esta consulta no puede usar el índice de fecha: `SELECT id FROM sesiones WHERE strftime('%Y-%m', fecha) = '2026-04'`. Reescríbela con un rango para que sí pueda.

**Solución.** La columna queda sola, sin función:
```sql
SELECT id FROM sesiones
WHERE fecha >= '2026-04-01' AND fecha < '2026-05-01';
```

**Ejercicio.** Un entrevistador dice: *"Esta consulta tarda 40 segundos. ¿Qué haces?"*. Escribe tu respuesta en 4 pasos.

**Solución.** Una buena respuesta:
1. Miro el plan con EXPLAIN ANALYZE para ver dónde se va el tiempo, en vez de adivinar.
2. Reviso si hay recorridos completos sobre tablas grandes en columnas de WHERE o JOIN.
3. Reviso la consulta: SELECT *, funciones sobre la columna filtrada, JOIN que multiplican filas.
4. Aplico un cambio a la vez (índice o reescritura) y mido de nuevo.

### Pasos de hoy
- [ ] Ejecuta los dos bloques del ejemplo y compara.
- [ ] Resuelve los ejercicios y di la respuesta de entrevista en voz alta.
- [ ] Corre EXPLAIN QUERY PLAN sobre 3 consultas de tu proyecto Chinook y crea el índice que más ayude.

### Rúbrica: lo lograste si puedes decir
- [ ] Leo un plan de ejecución e identifico si usa índice o no
- [ ] Creé un índice y medí la mejora real en tiempo
- [ ] Sé nombrar 2 razones por las que una consulta puede estar lenta

### Tarjetas

- **¿Para qué sirve EXPLAIN?**
  Para ver el plan de ejecución: cómo va a resolver la base la consulta y dónde está el costo.

- **¿Cuál es el costo de tener muchos índices?**
  Ocupan espacio y hacen más lentas las escrituras, porque hay que actualizarlos.

- **¿Por qué WHERE strftime('%Y', fecha)='2026' es mala idea?**
  Aplica una función a la columna y el índice no se puede usar. Mejor un rango de fechas.

- **¿Qué diferencia hay entre EXPLAIN y EXPLAIN ANALYZE?**
  EXPLAIN estima sin ejecutar; EXPLAIN ANALYZE ejecuta y muestra tiempos reales.


## 2.5 Fechas y series temporales

**Por qué importa:** Casi todo reporte agrupa por fecha. El manejo de fechas tiene su propia sintaxis y sus propias trampas (zonas horarias, meses incompletos).

Casi todo reporte dice "por mes". Lo difícil es que **cada motor tiene sus propias funciones de fecha**. No las memorices todas: entiende la operación y busca la sintaxis.

| Quiero | PostgreSQL | SQLite (esta página) | SQL Server |
|---|---|---|---|
| Agrupar por mes | `DATE_TRUNC('month', f)` | `strftime('%Y-%m', f)` | `FORMAT(f,'yyyy-MM')` |
| Sacar el año | `EXTRACT(YEAR FROM f)` | `strftime('%Y', f)` | `YEAR(f)` |
| Días entre fechas | `f2 - f1` | `julianday(f2)-julianday(f1)` | `DATEDIFF(day,f1,f2)` |
| Hoy | `CURRENT_DATE` | `date('now')` | `GETDATE()` |

### Tres trampas
1. **Mes incompleto**: comparar junio completo contra julio hasta el día 10 muestra una caída falsa.
2. **Meses sin datos**: si un mes no tuvo sesiones, no aparece. Para que salga con 0 necesitas una serie de fechas y un LEFT JOIN.
3. **Zona horaria**: a las 8 p. m. en Colombia ya es el día siguiente en UTC. Si el servidor guarda en UTC, las ventas de la noche caen en el día equivocado.

> Con fecha y hora, evita `BETWEEN '2026-03-01' AND '2026-03-31'`: deja fuera casi todo el día 31. Usa `>= '2026-03-01' AND < '2026-04-01'`.

### Ejemplo
Serie de fechas para que aparezcan también los días sin sesiones:
```sql
WITH RECURSIVE dias AS (
  SELECT '2026-06-01' AS dia
  UNION ALL
  SELECT date(dia, '+1 day') FROM dias WHERE dia < '2026-06-10'
)
SELECT d.dia, COUNT(s.id) AS sesiones
FROM dias d
LEFT JOIN sesiones s ON s.fecha = d.dia
GROUP BY d.dia ORDER BY d.dia;
```

### Ejercicios

**Ejercicio.** Agrupa el costo por trimestre. Muestra `trimestre` (1 o 2) y `total`. Pista: `(mes + 2) / 3`, con el mes convertido a entero: `CAST(strftime('%m', fecha) AS INTEGER)`.

**Solución.** 
```sql
SELECT (CAST(strftime('%m', fecha) AS INTEGER) + 2) / 3 AS trimestre,
       SUM(costo) AS total
FROM sesiones GROUP BY trimestre;
```

**Ejercicio.** ¿Cuántos días pasaron entre el ingreso (`fecha_ingreso`) y la primera sesión registrada de cada paciente? Muestra `nombre` y `dias`.

**Solución.** 
```sql
SELECT p.nombre,
       julianday(MIN(s.fecha)) - julianday(p.fecha_ingreso) AS dias
FROM pacientes p JOIN sesiones s ON s.paciente_id = p.id
GROUP BY p.id, p.nombre, p.fecha_ingreso;
```

**Ejercicio.** Cuenta las sesiones por día de la semana. Muestra `dia` (0 = domingo) y `n`. Pista: `strftime('%w', fecha)`.

**Solución.** 
```sql
SELECT strftime('%w', fecha) AS dia, COUNT(*) AS n
FROM sesiones GROUP BY dia;
```

### Pasos de hoy
- [ ] Resuelve los 3 ejercicios.
- [ ] Comprueba que la suma de los dos trimestres es igual al total general.
- [ ] Copia la tabla de funciones de fecha en tus notas: la usarás siempre.

### Rúbrica: lo lograste si puedes decir
- [ ] Agrupo por mes y por trimestre sin buscar la sintaxis
- [ ] Calculo la diferencia en días entre dos fechas
- [ ] Sé por qué un reporte puede mostrar una fecha corrida por zona horaria

### Tarjetas

- **¿Cómo agrupas por mes en PostgreSQL?**
  DATE_TRUNC('month', fecha)

- **¿Por qué un reporte puede mostrar una venta en el día equivocado?**
  Porque la hora se guarda en UTC y en Colombia (UTC-5) la noche ya es el día siguiente en UTC.

- **¿Cómo haces que aparezcan los días sin datos?**
  Generas una serie de fechas y haces LEFT JOIN desde ella.

- **Con fecha y hora, ¿por qué es mejor >= inicio AND < siguiente mes?**
  Porque BETWEEN con el último día corta a la medianoche y pierde ese día casi completo.


## 2.6 Proyecto: reporte optimizado

**Por qué importa:** Rehacer tu propio trabajo de la semana pasada con herramientas nuevas demuestra progreso real, y es una gran historia para una entrevista.

Hoy rehaces tu trabajo de la semana pasada con herramientas nuevas. Eso se llama **refactorizar**: mismo resultado, mejor forma.

### Cuál herramienta elegir
- Necesito **un valor** para comparar: subconsulta.
- Necesito **varios pasos** legibles: CTE.
- Necesito **comparar filas** o un ranking sin perder detalle: función de ventana.
- Necesito **un resumen** por categoría: GROUP BY.

### Diferencias con SQL Server
Muchas empresas en Colombia lo usan. Lo mínimo:

| PostgreSQL / SQLite | SQL Server |
|---|---|
| `LIMIT 5` | `SELECT TOP 5` |
| `COALESCE(x, 0)` | `ISNULL(x, 0)` (COALESCE también sirve) |
| `CURRENT_DATE` | `GETDATE()` |
| `a \|\| b` | `a + b` o `CONCAT(a, b)` |

### Ejemplo
Cómo probar que dos consultas dan lo mismo. `EXCEPT` muestra lo que está en la primera y no en la segunda. Si sale vacío en los dos sentidos, son iguales:
```sql
SELECT paciente_id, MAX(fecha) AS ultima FROM sesiones GROUP BY paciente_id
EXCEPT
SELECT paciente_id, fecha FROM (
  SELECT paciente_id, fecha,
         ROW_NUMBER() OVER (PARTITION BY paciente_id ORDER BY fecha DESC) AS n
  FROM sesiones) WHERE n = 1;
```
Sin filas: las dos versiones coinciden.

### Pasos de hoy
- [ ] Elige 5 consultas de tu proyecto Chinook y reescríbelas con CTE o funciones de ventana.
- [ ] Comprueba con EXCEPT que la versión nueva da lo mismo que la vieja.
- [ ] En el README agrega una sección "Mejoras": qué cambiaste y por qué, en 5 líneas.
- [ ] Sube los cambios a GitHub.

### Rúbrica: lo lograste si puedes decir
- [ ] Las 5 consultas nuevas dan el mismo resultado que las originales
- [ ] Sé justificar por qué elegí cada herramienta
- [ ] Reconozco 3 diferencias entre PostgreSQL y SQL Server

### Tarjetas

- **¿Cómo compruebas que dos consultas devuelven lo mismo?**
  Con EXCEPT en ambos sentidos: si sale vacío, coinciden (salvo filas duplicadas).

- **¿Cuál es el equivalente de LIMIT 5 en SQL Server?**
  SELECT TOP 5

- **¿Qué es refactorizar?**
  Mejorar la forma del código sin cambiar el resultado.


# Semana 3: Estadística aplicada: repaso profundo


## 3.1 Distribuciones y Teorema Central del Límite

**Por qué importa:** El Teorema Central del Límite es la razón por la que podemos confiar en una muestra para hablar de una población entera. Es el cimiento de todo lo demás.

Casi nunca puedes medir a toda la población. Mides una **muestra** y desde ahí hablas del total. Hoy entiendes por qué eso funciona.

### Tres distribuciones que vas a ver siempre
- **Normal**: forma de campana. Cerca del 68% de los datos está a 1 desviación estándar de la media, el 95% a 2 y el 99.7% a 3. Ejemplo: la estatura.
- **Binomial**: cuántos éxitos en n intentos. *De 20 pacientes, cuántos responden.*
- **Poisson**: cuántos eventos ocurren en un intervalo. *Infecciones por mes en la unidad.*

### Teorema central del límite
Toma muchas muestras y calcula la media de cada una. **Esas medias** forman una campana, aunque los datos originales no lo hagan (con muestras suficientemente grandes). Por eso podemos calcular márgenes de error.

### La confusión clásica
- **Desviación estándar (DE)**: qué tan dispersos están los **datos**.
- **Error estándar (EE)**: qué tan precisa es la **media**. EE = DE / √n.

Con más pacientes, la DE no baja (la gente sigue siendo distinta), pero el EE sí.

### Intervalo de confianza del 95%
Si repitieras el estudio muchas veces, cerca del 95% de los intervalos calculados así contendrían el valor real. **No** significa "hay 95% de probabilidad de que el valor esté aquí", aunque casi todos lo digan así.

### Ejemplo
Datos muy asimétricos (tiempos de espera) y, aun así, las medias forman una campana:
```python
import numpy as np
rng = np.random.default_rng(1)
datos = rng.exponential(scale=20, size=10_000)     # muy asimétrico
medias = [rng.choice(datos, 50).mean() for _ in range(2000)]

print("DE de los datos:       ", round(datos.std(), 2))
print("DE de las medias:      ", round(np.std(medias), 2))
print("EE teórico (DE/√50):   ", round(datos.std() / np.sqrt(50), 2))

muestra = rng.choice(datos, 50)
ee = muestra.std(ddof=1) / np.sqrt(50)
print("IC 95%:", round(muestra.mean() - 1.96*ee, 1), "a", round(muestra.mean() + 1.96*ee, 1))
```
La dispersión de las medias coincide con la fórmula del error estándar.

### Ejercicios

**Ejercicio.** Una muestra de 100 pacientes tiene media de presión 130 y DE de 15. Calcula a mano el error estándar y el IC del 95%.

**Solución.** EE = 15 / √100 = 1.5. IC = 130 ± 1.96 × 1.5 = **127.1 a 132.9**.

**Ejercicio.** En el ejemplo, cambia el tamaño de muestra de 50 a 200. ¿Qué pasa con el error estándar?

**Solución.** Baja a la mitad. El tamaño se multiplicó por 4 y el EE depende de √n: √4 = 2. **Para tener el doble de precisión necesitas 4 veces más datos.**

**Ejercicio.** Distingue: "La glucosa promedio es 110 ± 25" y "es 110 ± 2". ¿Cuál es DE y cuál EE?

**Solución.** ± 25 describe la variación entre personas: DE. ± 2 describe la precisión de la media: EE. Un artículo debe decir cuál usa.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y cambia el tamaño de muestra (10, 50, 200). Anota qué pasa.
- [ ] Resuelve los 3 ejercicios.
- [ ] Refuerza con el tema de distribuciones muestrales en Khan Academy (español).
- [ ] Escribe en 3 frases, sin fórmulas, por qué una muestra sirve para hablar de la población.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico el Teorema Central del Límite sin fórmulas, en 3 frases
- [ ] Distingo error estándar de desviación estándar
- [ ] Sé qué significa exactamente 'intervalo de confianza del 95%'

### Tarjetas

- **¿Qué diferencia hay entre desviación estándar y error estándar?**
  La DE mide la dispersión de los datos; el EE mide la precisión de la media (DE/√n).

- **¿Qué dice el teorema central del límite?**
  Que las medias de muchas muestras tienden a una distribución normal, aunque los datos originales no lo sean.

- **Para reducir el error estándar a la mitad, ¿cuántos datos más necesitas?**
  Cuatro veces más.

- **¿Qué distribución usas para contar infecciones por mes?**
  Poisson: eventos en un intervalo de tiempo.


## 3.2 Pruebas de hipótesis I: t-test

**Por qué importa:** El t-test responde la pregunta más común en análisis: '¿esta diferencia entre dos grupos es real o es azar?'. Ya lo usaste en tu proyecto de bioestadística, hoy lo entiendes a fondo.

Una prueba de hipótesis funciona como un juicio: se presume inocencia hasta que haya evidencia suficiente.

- **Hipótesis nula (H0)**: no hay diferencia.
- **Hipótesis alternativa (H1)**: sí la hay.

### Qué es el valor p
Es la probabilidad de ver una diferencia como la tuya, o más grande, **si H0 fuera cierta**.

- p pequeño: tus datos serían raros si no hubiera diferencia. Rechazas H0.
- p grande: no tienes evidencia suficiente. **No** demuestra que sean iguales.

> El valor p NO es la probabilidad de que H0 sea cierta. Es el error más común en entrevistas.

### Qué t-test usar
| Situación | Prueba |
|---|---|
| Un grupo contra un valor conocido | una muestra |
| Dos grupos de personas distintas | independientes (versión Welch) |
| Las mismas personas antes y después | pareada |

La versión de **Welch** no exige varianzas iguales: úsala por defecto.

### Dos formas de equivocarse
- **Error tipo I**: ver una diferencia que no existe (falsa alarma). Lo controlas con alfa, normalmente 0.05.
- **Error tipo II**: no ver una que sí existe. Baja con más datos.

### El valor p no basta
Reporta también el **tamaño del efecto**. Con miles de datos, una diferencia ridícula sale "significativa". La d de Cohen: 0.2 pequeña, 0.5 mediana, 0.8 grande.

### Ejemplo
```python
import numpy as np
from scipy import stats
rng = np.random.default_rng(3)
control     = rng.normal(140, 12, 40)   # presión sistólica
tratamiento = rng.normal(132, 12, 40)

t, p = stats.ttest_ind(control, tratamiento, equal_var=False)  # Welch
dif = control.mean() - tratamiento.mean()
de  = np.sqrt((control.var(ddof=1) + tratamiento.var(ddof=1)) / 2)
print(f"Diferencia: {dif:.1f} mmHg   p = {p:.4f}   d de Cohen = {dif/de:.2f}")

# mismas personas, antes y después: prueba pareada
antes = rng.normal(140, 12, 25)
despues = antes - rng.normal(4, 5, 25)
print("Pareada p =", round(stats.ttest_rel(antes, despues).pvalue, 4))
print("Si la tratas como independiente p =", round(stats.ttest_ind(antes, despues).pvalue, 4))
```
Con los mismos datos, elegir mal la prueba esconde el efecto.

### Ejercicios

**Ejercicio.** Mides Kt/V a 30 pacientes con el filtro A y, un mes después, a los mismos 30 con el filtro B. ¿Qué prueba usas y por qué?

**Solución.** Pareada. Son las mismas personas, así que cada una se compara consigo misma y se elimina la variación entre pacientes.

**Ejercicio.** Un informe dice: "p = 0.30, por lo tanto los tratamientos son iguales". ¿Qué está mal?

**Solución.** No encontrar diferencia no prueba igualdad. Puede ser que la muestra sea pequeña. Lo correcto: "no se encontró evidencia suficiente de diferencia", y mostrar el intervalo de confianza.

**Ejercicio.** Con 50.000 pacientes por grupo, la diferencia es de 0.4 mmHg y p < 0.001. ¿Recomiendas el tratamiento?

**Solución.** No por eso. Es estadísticamente significativo, pero 0.4 mmHg no tiene relevancia clínica. El valor p pequeño viene del tamaño de la muestra.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y cambia la media del tratamiento a 138. ¿Qué pasa con p?
- [ ] Resuelve los ejercicios.
- [ ] En tu proyecto de bioestadística, aplica un t-test, revisa los supuestos (histograma y Shapiro-Wilk) y reporta p y tamaño del efecto.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico qué es un p-valor sin caer en la definición incorrecta
- [ ] Aplico un t-test y verifico sus supuestos antes de interpretarlo
- [ ] Distingo cuándo usar t-test pareado y cuándo independiente

### Tarjetas

- **¿Qué es el valor p?**
  La probabilidad de ver un resultado así o más extremo si la hipótesis nula fuera cierta.

- **¿p = 0.30 demuestra que dos grupos son iguales?**
  No. Solo dice que no hay evidencia suficiente de diferencia.

- **¿Cuándo usas un t-test pareado?**
  Cuando son las mismas personas medidas dos veces.

- **¿Qué es un error tipo I?**
  Una falsa alarma: concluir que hay diferencia cuando no la hay.

- **¿Por qué reportar tamaño del efecto además de p?**
  Porque con muchos datos hasta una diferencia sin importancia sale significativa.


## 3.3 Pruebas de hipótesis II: chi-cuadrado y ANOVA

**Por qué importa:** El t-test solo compara dos grupos numéricos. Chi-cuadrado y ANOVA cubren los otros dos casos que aparecen todo el tiempo: datos categóricos y más de dos grupos.

El t-test compara **dos** medias. Hoy cubres los demás casos.

### ¿Qué prueba uso?
| Mi dato es | Grupos | Prueba | Si no es normal |
|---|---|---|---|
| Número | 2 distintos | t de Welch | Mann-Whitney |
| Número | 2 pareados | t pareada | Wilcoxon |
| Número | 3 o más | ANOVA | Kruskal-Wallis |
| Categoría | tabla | Chi-cuadrado | Fisher (conteos pequeños) |

Guarda esta tabla: resuelve casi todo.

### Chi-cuadrado
Compara lo **observado** con lo **esperado** si no hubiera relación. Si se alejan mucho, hay asociación. Los conteos esperados deberían ser de 5 o más; si no, usa Fisher.

### ANOVA
Pregunta: *¿al menos un grupo es distinto?* Compara la variación **entre** grupos con la variación **dentro** de cada uno. No dice cuál difiere: para eso está la prueba posterior de **Tukey**.

### Por qué no hacer muchos t-tests
Cada prueba tiene 5% de falsa alarma. Con 4 grupos son 6 comparaciones, y la probabilidad de al menos una falsa alarma sube a cerca del 26%. En expresión génica pruebas 20.000 genes: esperarías 1.000 falsos positivos. Por eso allí se corrige con **FDR** (Benjamini-Hochberg).

### Ejemplo
```python
import numpy as np
from scipy import stats
# ¿La complicación se asocia con la sede?
tabla = np.array([[18, 102],    # Norte: con / sin
                  [34,  86]])   # Centro
chi2, p, gl, esperado = stats.chi2_contingency(tabla)
print("Chi-cuadrado p =", round(p, 4))
print("Esperados:\n", esperado.round(1))

rng = np.random.default_rng(5)
a, b, c = rng.normal(1.30,.1,30), rng.normal(1.32,.1,30), rng.normal(1.42,.1,30)
print("ANOVA p =", round(stats.f_oneway(a, b, c).pvalue, 5))
r = stats.tukey_hsd(a, b, c)
print("A-B:", round(r.pvalue[0,1],3), " A-C:", round(r.pvalue[0,2],3), " B-C:", round(r.pvalue[1,2],3))

print("Al menos una falsa alarma con 6 pruebas:", round(1 - 0.95**6, 2))
```

### Ejercicios

**Ejercicio.** Elige la prueba: (a) nivel de potasio en 3 dietas; (b) sexo y tipo de acceso vascular; (c) días de hospitalización, muy asimétrica, en 2 hospitales.

**Solución.** (a) ANOVA. (b) Chi-cuadrado. (c) Mann-Whitney.

**Ejercicio.** Una ANOVA da p = 0.002 con 4 grupos. ¿Puedes decir que el grupo 4 es mejor que el 1?

**Solución.** Todavía no. Solo sabes que al menos uno difiere. Falta la prueba de Tukey para saber cuáles.

**Ejercicio.** Pruebas 10.000 genes y ninguno tiene efecto real. Con p < 0.05, ¿cuántos saldrían "significativos"?

**Solución.** Unos 500 (5% de 10.000), todos falsos. Por eso DESeq2 reporta `padj`, el valor p ajustado.

### Pasos de hoy
- [ ] Copia la tabla de pruebas en tus notas.
- [ ] Ejecuta el ejemplo y resuelve los ejercicios.
- [ ] Corre una ANOVA o un Kruskal-Wallis con datos propios de 3 o más grupos e interprétala en una frase.

### Rúbrica: lo lograste si puedes decir
- [ ] Sé elegir entre t-test, ANOVA y chi-cuadrado según el tipo de dato
- [ ] Explico por qué hacer 5 t-tests seguidos infla el error
- [ ] Conozco la alternativa no paramétrica de cada prueba

### Tarjetas

- **¿Qué prueba usas para comparar una variable numérica en 3 grupos?**
  ANOVA (o Kruskal-Wallis si no es normal), y luego Tukey para ver cuáles difieren.

- **¿Qué prueba usas para dos variables categóricas?**
  Chi-cuadrado, o Fisher si los conteos esperados son pequeños.

- **¿Por qué no hacer muchos t-tests seguidos?**
  Porque se acumulan falsas alarmas: con 6 pruebas la probabilidad de al menos una es cerca del 26%.

- **¿Qué es padj en DESeq2?**
  El valor p ajustado por pruebas múltiples (FDR).


## 3.4 A/B testing

**Por qué importa:** El A/B testing es cómo las empresas de producto deciden si un cambio funcionó. Es el mismo t-test que ya sabes, pero con vocabulario de negocio: eso es lo que se pregunta en entrevistas de analista.

Una prueba A/B es un **ensayo clínico aplicado a un producto**. Ya conoces la lógica: grupo control, grupo de intervención y asignación al azar.

### Traducción de vocabulario
| Clínica | Producto |
|---|---|
| Brazo control | Versión A |
| Intervención | Versión B |
| Desenlace primario | Métrica principal |
| Eventos adversos | Métricas de control |

### Por qué al azar
El azar reparte por igual todo lo que no mediste (edad, ánimo, tipo de teléfono). Si al final hay diferencia, la causa más probable es lo que cambiaste.

### Antes de empezar: tamaño de muestra
Depende de cuatro cosas: la tasa actual, el **efecto mínimo que te importa**, alfa (0.05) y **poder** (0.80: probabilidad de detectar el efecto si existe). Efecto más pequeño, muchísima más muestra.

### El error de mirar antes de tiempo
Si revisas cada día y paras cuando p < 0.05, tarde o temprano "ganas" por azar. Define la duración **antes** y respétala.

### Significativo no es lo mismo que útil
Subir de 10.0% a 10.1% puede ser significativo y no pagar el costo del cambio.

### Ejemplo
Una app recuerda a pacientes su cita. ¿El mensaje nuevo sube la asistencia de 70% a 75%?
```python
import numpy as np
from scipy.stats import norm, chi2_contingency
def n_por_grupo(p1, p2, alfa=0.05, poder=0.80):
    z = norm.ppf(1 - alfa/2) + norm.ppf(poder)
    return int(np.ceil(z**2 * (p1*(1-p1) + p2*(1-p2)) / (p1 - p2)**2))
print("Detectar 70% a 75%:", n_por_grupo(.70, .75), "por grupo")
print("Detectar 70% a 71%:", n_por_grupo(.70, .71), "por grupo")

# Resultado final
a_si, a_n, b_si, b_n = 880, 1260, 955, 1260
p = chi2_contingency([[a_si, a_n-a_si],[b_si, b_n-b_si]], correction=False)[1]
print(f"A {a_si/a_n:.1%}  B {b_si/b_n:.1%}  p = {p:.4f}")
```

### Ejercicios

**Ejercicio.** Diseña una prueba A/B para bajar la inasistencia a hemodiálisis con mensajes de WhatsApp. Define: hipótesis, unidad que se asigna, métrica principal, métrica de control y duración.

**Solución.** Un ejemplo posible:
- **Hipótesis**: un recordatorio la noche anterior sube la asistencia.
- **Unidad**: el paciente (no la sesión, porque una misma persona recibiría las dos versiones).
- **Métrica principal**: porcentaje de sesiones asistidas.
- **Control**: quejas o bloqueos del número.
- **Duración**: la que dé el cálculo de muestra, por semanas completas para cubrir todos los turnos.

**Ejercicio.** Al tercer día, B gana con p = 0.04 y tu jefe quiere parar. ¿Qué respondes?

**Solución.** Que hay que llegar a la muestra planeada. Mirar varias veces y parar al primer p < 0.05 aumenta mucho las falsas alarmas, y tres días ni siquiera cubren una semana completa.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y prueba con otros porcentajes.
- [ ] Escribe tu diseño completo del ejercicio 1 en una página: sirve para mostrar en entrevistas.
- [ ] Busca dos fallas en tu propio diseño.

### Rúbrica: lo lograste si puedes decir
- [ ] Diseño un A/B test completo con métrica, hipótesis y tamaño de muestra
- [ ] Explico qué es el poder estadístico y por qué importa
- [ ] Distingo un resultado estadísticamente significativo de uno prácticamente relevante

### Tarjetas

- **¿Qué cuatro cosas definen el tamaño de muestra de una prueba A/B?**
  Tasa base, efecto mínimo que importa, alfa y poder.

- **¿Qué es el poder estadístico?**
  La probabilidad de detectar un efecto que sí existe. Lo habitual es 80%.

- **¿Qué problema tiene mirar el resultado cada día y parar cuando p < 0.05?**
  Aumenta mucho los falsos positivos.

- **¿Para qué sirve asignar al azar?**
  Para repartir por igual lo que no mediste y poder hablar de causa.


## 3.5 Diseño de experimentos y causalidad

**Por qué importa:** 'Correlación no es causalidad' se repite mucho y se entiende poco. Saber identificar una variable de confusión es lo que separa un análisis confiable de uno ingenuo, y sale en entrevistas.

Los pacientes que reciben más enfermeras por turno mueren más. ¿Las enfermeras matan? No: los más graves reciben más enfermeras. La **gravedad** es una **variable de confusión**: influye en la causa y en el resultado a la vez.

### Tres engaños frecuentes
1. **Confusión**: una tercera variable explica la relación.
2. **Sesgo de selección**: tu muestra no representa a la población. *Encuestar satisfacción solo a quienes volvieron.*
3. **Causalidad inversa**: creías que A causa B, pero B causa A.

### Paradoja de Simpson
Una tendencia que aparece en el total **se invierte** al separar por grupos. Pasa cuando los grupos tienen tamaños y gravedades distintas. Moraleja: siempre mira los datos por subgrupos.

### Cómo controlar la confusión
- **En el diseño**: asignar al azar. Es lo mejor.
- **En el análisis**: estratificar (comparar dentro de cada grupo) o ajustar con una regresión que incluya la variable.

En datos clínicos casi nunca puedes asignar al azar. Por eso se dice "se asocia con", y no "causa".

> Tu experiencia clínica vale oro aquí: reconoces confusores que un analista sin formación en salud no ve.

### Ejemplo
Dos tratamientos para cálculos renales (datos reales de un estudio de 1986). Mira el total y luego por tamaño:
```python
import pandas as pd
d = pd.DataFrame({
  "trat":   ["A","A","B","B"],
  "piedra": ["pequeña","grande","pequeña","grande"],
  "exito":  [81, 192, 234, 55],
  "n":      [87, 263, 270, 80]})
total = d.groupby("trat")[["exito","n"]].sum()
print("TOTAL\n", (total.exito/total.n).round(2))
d["tasa"] = (d.exito/d.n).round(2)
print("\nPOR TAMAÑO\n", d.pivot(index="piedra", columns="trat", values="tasa"))
```
En el total gana B. En cada tamaño gana A. ¿Por qué? A se usó casi siempre en los casos difíciles.

### Ejercicios

**Ejercicio.** "Las personas que toman café tienen más cáncer de pulmón". ¿Cuál es el confusor probable y cómo lo controlas?

**Solución.** El tabaquismo: quienes fuman suelen tomar más café, y fumar causa cáncer de pulmón. Se controla comparando dentro de fumadores y dentro de no fumadores, o ajustando en una regresión.

**Ejercicio.** El hospital X tiene más mortalidad que el Y. Da dos explicaciones que no sean "X atiende peor".

**Solución.** X recibe pacientes más graves (es de referencia); X atiende población de mayor edad; X registra mejor las muertes; Y remite a los más graves.

**Ejercicio.** En datos de hemodiálisis, los pacientes con catéter tienen más infecciones que los de fístula. ¿Qué otras diferencias entre los grupos debes revisar?

**Solución.** Edad, diabetes, tiempo en diálisis, urgencia de inicio y estado nutricional. Suelen usar catéter quienes empiezan de urgencia o ya agotaron sus accesos.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y explica la paradoja en voz alta en menos de un minuto.
- [ ] Resuelve los ejercicios.
- [ ] Escribe un ejemplo de confusión que hayas visto en tu trabajo clínico (sin datos de pacientes).

### Rúbrica: lo lograste si puedes decir
- [ ] Doy un ejemplo propio de variable de confusión en datos clínicos
- [ ] Explico la paradoja de Simpson con un caso concreto
- [ ] Sé nombrar 2 formas de controlar un confusor en el diseño

### Tarjetas

- **¿Qué es una variable de confusión?**
  Una que influye a la vez en la supuesta causa y en el resultado, y crea una relación engañosa.

- **¿Qué es la paradoja de Simpson?**
  Una tendencia del total que se invierte al separar por subgrupos.

- **¿Dos formas de controlar un confusor?**
  Asignar al azar en el diseño; estratificar o ajustar con regresión en el análisis.

- **En un estudio observacional, ¿dices "causa" o "se asocia con"?**
  "Se asocia con".


## 3.6 Práctica integradora

**Por qué importa:** Cerrar la semana metiendo lo aprendido en un proyecto tuyo, no en un ejemplo de curso, es lo que lo convierte en portafolio.

Saber la prueba no basta: hay que **contar el resultado** de forma que lo entienda un médico, un gerente y otro analista.

### La plantilla de un resultado
Incluye siempre cinco cosas:
1. La pregunta.
2. La prueba usada y por qué.
3. La estimación con su intervalo de confianza.
4. El valor p y el tamaño del efecto.
5. Qué significa en lenguaje normal.

> *Ejemplo:* "Comparamos la presión entre ambos grupos con una t de Welch, porque son personas distintas. El tratamiento la redujo 8.1 mmHg en promedio (IC 95%: 2.9 a 13.3; p = 0.003; d = 0.69). Es una reducción mediana, relevante en la práctica."

### Que otro pueda repetirlo
En R Markdown, texto, código y resultado viven en el mismo archivo. Fija la semilla (`set.seed(123)`) si hay azar, y termina con `sessionInfo()` para registrar versiones.

### Ejemplo
Estructura mínima de la sección nueva en tu `.Rmd`:
```r
# Pregunta: ¿difiere la expresión entre los tres tejidos?
set.seed(123)
modelo <- aov(expresion ~ tejido, data = datos)
summary(modelo)
shapiro.test(residuals(modelo))   # ¿residuos normales?
TukeyHSD(modelo)                  # ¿qué pares difieren?

# Alternativa si los residuos no son normales
kruskal.test(expresion ~ tejido, data = datos)
```
El supuesto de normalidad se revisa en los **residuos** del modelo, no en los datos crudos.

### Pasos de hoy
- [ ] En tu repo `bioestadistica-expresion-genica`, aplica 3 pruebas que no usaste en el original.
- [ ] Redacta cada resultado con la plantilla de 5 puntos.
- [ ] Agrégalo como sección nueva en el README y sube los cambios.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo 3 pruebas nuevas documentadas en mi repositorio
- [ ] Cada resultado tiene una interpretación en lenguaje no técnico
- [ ] Los cambios están commiteados y subidos a GitHub

### Tarjetas

- **¿Qué cinco cosas lleva un resultado estadístico bien contado?**
  Pregunta, prueba y por qué, estimación con IC, p y tamaño del efecto, y significado en lenguaje normal.

- **En ANOVA, ¿a qué se le revisa la normalidad?**
  A los residuos del modelo.

- **¿Para qué sirve set.seed()?**
  Para que los pasos con azar den siempre el mismo resultado.


# Semana 4: Python y R: de nivel medio a profesional


## 4.1 Python orientado a objetos

**Por qué importa:** Pasar de scripts sueltos a código organizado en clases es lo que distingue un nivel medio de uno profesional, y es lo que te van a revisar si miran tu GitHub.

Una **clase** es un molde y un **objeto** es lo que sale del molde. La clase `Secuencia` describe qué tiene y qué sabe hacer cualquier secuencia. Tu gen favorito es un objeto de esa clase.

- **Atributos**: los datos que guarda (`nombre`, `adn`).
- **Métodos**: lo que sabe hacer (`gc()`, `complementaria()`).
- `__init__`: se ejecuta al crear el objeto y guarda los datos iniciales.
- `self`: "este objeto en particular". Python lo pasa solo; tú no lo escribes al llamar.

### ¿Clase o función?
- Si solo transformas una entrada en una salida: **función**.
- Si tienes datos que viajan juntos y varias operaciones sobre ellos: **clase**.

No conviertas todo en clases. En análisis de datos, la mayoría del código son funciones.

### Módulos
Un archivo `utilidades.py` es un módulo. Desde otro archivo: `from utilidades import limpiar`. Así dejas de copiar y pegar el mismo código.

La línea `if __name__ == "__main__":` marca lo que se ejecuta solo cuando corres ese archivo directamente, y no cuando lo importas.

### Ejemplo
```python
class Secuencia:
    """Una secuencia de ADN con sus operaciones básicas."""
    COMPLEMENTO = str.maketrans("ACGT", "TGCA")

    def __init__(self, nombre, adn):
        self.nombre = nombre
        self.adn = adn.upper()

    def gc(self):
        return 100 * (self.adn.count("G") + self.adn.count("C")) / len(self.adn)

    def reversa_complementaria(self):
        return self.adn.translate(self.COMPLEMENTO)[::-1]

    def __repr__(self):
        return f"Secuencia({self.nombre}, {len(self.adn)} pb)"

gen = Secuencia("ejemplo", "atgcgcta")
print(gen)
print("GC:", gen.gc(), "%")
print(gen.reversa_complementaria())
```

### Ejercicios

**Ejercicio.** Agrega a la clase un método `transcribir()` que devuelva el ARN (cambia T por U).
```python
class Secuencia:
    def __init__(self, nombre, adn):
        self.nombre = nombre
        self.adn = adn.upper()
    # tu método aquí

s = Secuencia("x", "ATGT")
# print(s.transcribir())   # debe dar AUGU
```

**Solución.** 
```python
def transcribir(self):
    return self.adn.replace("T", "U")
```

**Ejercicio.** ¿Clase o función? (a) convertir una fecha de texto a fecha; (b) un paciente con sus sesiones, su peso seco y varios cálculos; (c) calcular el IMC.

**Solución.** (a) función, (b) clase, (c) función.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y resuelve los ejercicios.
- [ ] Toma un script tuyo largo y sepáralo en funciones. Usa una clase solo si de verdad agrupa datos y operaciones.
- [ ] Corre la versión nueva y confirma que el resultado es idéntico.

### Rúbrica: lo lograste si puedes decir
- [ ] Escribo una clase con __init__ y métodos sin consultar sintaxis
- [ ] Refactoricé un script propio a clases y produce el mismo resultado
- [ ] Sé justificar por qué usé una clase en vez de funciones sueltas

### Tarjetas

- **¿Qué es self?**
  La referencia al objeto concreto sobre el que se llama el método.

- **¿Cuándo se ejecuta __init__?**
  Al crear el objeto; ahí se guardan sus datos iniciales.

- **¿Cuándo conviene una clase y no una función?**
  Cuando hay datos que viajan juntos con varias operaciones sobre ellos.

- **¿Para qué sirve if __name__ == "__main__"?**
  Para que ese bloque corra solo al ejecutar el archivo directamente, no al importarlo.


## 4.2 Pandas avanzado

**Por qué importa:** merge y pivot_table son las dos operaciones que más se usan en trabajo real de datos y las que menos se enseñan a fondo en cursos introductorios.

Ya sabes SQL. Pandas hace lo mismo con otra sintaxis:

| SQL | pandas |
|---|---|
| `WHERE edad > 60` | `df[df["edad"] > 60]` |
| `GROUP BY sede` + `AVG` | `df.groupby("sede")["x"].mean()` |
| `LEFT JOIN` | `a.merge(b, on="id", how="left")` |
| `UNION ALL` | `pd.concat([a, b])` |
| `ORDER BY x DESC` | `df.sort_values("x", ascending=False)` |
| `LAG(x)` | `df["x"].shift(1)` |

### Ancho y largo
- **Ancho**: una columna por mes. Bueno para leer.
- **Largo**: una columna `mes` y otra `valor`. Bueno para graficar y agrupar.

`pivot_table` pasa de largo a ancho. `melt` pasa de ancho a largo.

### Evita `apply` fila por fila
`df.apply(f, axis=1)` recorre las filas una por una. Las operaciones **vectorizadas** (`df["a"] - df["b"]`) trabajan la columna completa y suelen ser decenas de veces más rápidas. Para condiciones, usa `np.where`.

### Protege tus merge
`validate="many_to_one"` da error si la clave se repite donde no debería. Es el seguro contra las filas duplicadas que viste en SQL.

### Ejemplo
```python
import pandas as pd, numpy as np
ses = pd.DataFrame({"pac":[1,1,2,2,3], "mes":["ene","feb","ene","feb","ene"],
                    "pre":[70.2,71.0,80.1,79.5,65.0], "post":[68.0,68.1,77.9,77.6,63.1]})
pac = pd.DataFrame({"pac":[1,2,3], "sede":["Norte","Centro","Norte"]})

df = ses.merge(pac, on="pac", how="left", validate="many_to_one")
df["kg"] = (df["pre"] - df["post"]).round(1)                 # vectorizado
df["alerta"] = np.where(df["kg"] > 2.5, "alta", "normal")

print(df.groupby("sede").agg(sesiones=("kg","size"), kg_prom=("kg","mean")).round(2))
ancho = df.pivot_table(index="pac", columns="mes", values="kg")
print("\nAncho:\n", ancho)
print("\nLargo:\n", ancho.reset_index().melt(id_vars="pac", value_name="kg").dropna())
```

### Ejercicios

**Ejercicio.** Con el `df` del ejemplo, obtén para cada paciente el kg máximo y el número de sesiones.
```python
import pandas as pd
df = pd.DataFrame({"pac":[1,1,2,2,3], "kg":[2.2,2.9,2.2,1.9,1.9]})
# escribe aquí
```

**Solución.** 
```python
print(df.groupby("pac").agg(kg_max=("kg","max"), sesiones=("kg","size")))
```

**Ejercicio.** Reescribe sin `apply`: `df["nivel"] = df.apply(lambda f: "alto" if f["kg"] > 2 else "bajo", axis=1)`

**Solución.** 
```python
df["nivel"] = np.where(df["kg"] > 2, "alto", "bajo")
```

**Ejercicio.** Agrega una columna con el kg de la sesión anterior **del mismo paciente** (el LAG de SQL).

**Solución.** `groupby` hace el papel de PARTITION BY:
```python
df["kg_prev"] = df.groupby("pac")["kg"].shift(1)
```

### Pasos de hoy
- [ ] Ejecuta el ejemplo línea por línea hasta entender cada tabla.
- [ ] Resuelve los ejercicios.
- [ ] En un proyecto tuyo, aplica merge, groupby con agg y pivot_table.
- [ ] Reemplaza un apply por una operación vectorizada y mide el tiempo con `%timeit`.

### Rúbrica: lo lograste si puedes decir
- [ ] Uso merge con los 3 tipos de unión y sé cuál equivale a cada JOIN de SQL
- [ ] Construyo una pivot_table sin consultar la documentación
- [ ] Entiendo por qué apply es más lento que una operación vectorizada

### Tarjetas

- **¿Cuál es el equivalente de LEFT JOIN en pandas?**
  a.merge(b, on="clave", how="left")

- **¿Qué hacen pivot_table y melt?**
  pivot_table pasa de largo a ancho; melt, de ancho a largo.

- **¿Cómo haces un LAG por paciente en pandas?**
  df.groupby("pac")["x"].shift(1)

- **¿Por qué evitar apply fila por fila?**
  Es lento: recorre fila a fila. Las operaciones vectorizadas trabajan la columna completa.

- **¿Para qué sirve validate="many_to_one" en merge?**
  Da error si la clave se repite en la tabla derecha, y evita duplicar filas sin darte cuenta.


## 4.3 Buenas prácticas de Python

**Por qué importa:** Un entorno virtual evita que las dependencias de un proyecto rompan las de otro. Los tests te avisan si rompiste algo. Ambas cosas se esperan de un profesional, no de un estudiante.

Un código que solo funciona en tu computador no sirve para un equipo. Tres hábitos lo arreglan.

### 1. Entorno virtual
Cada proyecto tiene su propia caja de librerías. Así, actualizar pandas en uno no rompe el otro.

`requirements.txt` es la lista de librerías y versiones: con ella, otra persona recrea tu caja.

### 2. Pruebas (tests)
Un test es una función que comprueba que otra función hace lo que promete. Prueba tres cosas: el caso normal, un **caso borde** (lista vacía, cero, texto con espacios) y un caso que debe fallar.

### 3. Estructura estándar
```
mi-proyecto/
  README.md
  requirements.txt
  .gitignore
  data/        (no subir datos pesados ni sensibles)
  src/         (tu código)
  tests/       (tus pruebas)
```

### PEP 8 en 30 segundos
Variables y funciones en `minusculas_con_guion`, clases en `MayusculaInicial`, 4 espacios de sangría. Instala `ruff` y que él revise por ti.

### Ejemplo
Crear el entorno en Windows (PowerShell):
```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install pandas pytest
pip freeze > requirements.txt
```
En Linux o WSL2 se activa con `source .venv/bin/activate`.

Función con sus pruebas:
```python
def porcentaje_gc(adn: str) -> float:
    """Porcentaje de G y C. Lanza ValueError si está vacía."""
    adn = adn.strip().upper()
    if not adn:
        raise ValueError("Secuencia vacía")
    return 100 * sum(b in "GC" for b in adn) / len(adn)

def test_normal():      assert porcentaje_gc("ATGC") == 50
def test_minusculas():  assert porcentaje_gc(" gg ") == 100
def test_vacia():
    try:
        porcentaje_gc("")
        assert False, "debió fallar"
    except ValueError:
        pass

for t in (test_normal, test_minusculas, test_vacia):
    t(); print(t.__name__, "OK")
```
En tu computador, pytest encuentra solo las funciones que empiezan por `test_`: escribes `pytest` y listo.

### Ejercicios

**Ejercicio.** Escribe 3 pruebas para esta función. ¿Qué caso borde la rompe?
```python
def imc(peso_kg, talla_m):
    return round(peso_kg / talla_m**2, 1)

print(imc(70, 1.75))
```

**Solución.** Con talla 0 da ZeroDivisionError. Y si alguien escribe 175 (centímetros), da un número absurdo sin avisar:
```python
def imc(peso_kg, talla_m):
    if not 0.4 < talla_m < 2.5:
        raise ValueError("La talla va en metros")
    return round(peso_kg / talla_m**2, 1)
```

**Ejercicio.** ¿Qué debe ir en el `.gitignore` de un proyecto de Python?

**Solución.** `.venv/`, `__pycache__/`, `.ipynb_checkpoints/`, `.env` (credenciales) y las carpetas de datos pesados.

### Pasos de hoy
- [ ] Elige un proyecto tuyo, crea su entorno virtual y su requirements.txt.
- [ ] Escribe 5 pruebas para sus funciones, con al menos un caso borde.
- [ ] Ordénalo con la estructura estándar y súbelo.

### Rúbrica: lo lograste si puedes decir
- [ ] Creo y activo un entorno virtual sin consultar los comandos
- [ ] Tengo 5 tests que corren con pytest y pasan
- [ ] Mi proyecto tiene requirements.txt y estructura de carpetas clara

### Tarjetas

- **¿Para qué sirve un entorno virtual?**
  Para aislar las librerías de cada proyecto y evitar choques de versiones.

- **¿Qué es un caso borde?**
  Una entrada extrema o rara: vacía, cero, negativa, con espacios. Ahí suele romperse el código.

- **¿Cómo reconoce pytest una prueba?**
  Por el nombre: archivos test_*.py y funciones que empiezan por test_.

- **¿Qué hace pip freeze > requirements.txt?**
  Guarda la lista exacta de librerías y versiones instaladas.


## 4.4 R con tidyverse avanzado

**Por qué importa:** Ya usas R con soltura para estadística. Lo que falta es dejar de copiar y pegar bloques repetidos: purrr y las funciones propias resuelven eso.

Si copias y pegas el mismo bloque de R tres veces, conviértelo en función.

### Funciones propias
`nombre <- function(datos, umbral = 0.05) { ... }`. Lo último que se evalúa es lo que devuelve.

### map: aplicar a muchos
`map(lista, funcion)` aplica la función a cada elemento. El sufijo dice qué devuelve:
- `map()`: una lista
- `map_dbl()`: números
- `map_chr()`: texto
- `map(...) |> list_rbind()`: una tabla unida

### Tres verbos de dplyr que ahorran mucho
- `across()`: la misma operación en varias columnas.
- `case_when()`: varios "si... entonces" en orden. Es el CASE de SQL.
- `.by = grupo`: agrupar solo dentro de ese paso, sin tener que desagrupar después.

### El pipe
`|>` viene con R y `%>%` viene de magrittr. Hacen casi lo mismo: "toma esto y pásalo a lo siguiente". Usa `|>`.

### Nombre de columna como argumento
Dentro de tus funciones con dplyr, rodea el argumento con dobles llaves: `{{ columna }}`.

### Ejemplo
```r
library(tidyverse)

resumen_gen <- function(datos, columna, grupo) {
  datos |>
    summarise(
      n     = n(),
      media = mean({{ columna }}, na.rm = TRUE),
      de    = sd({{ columna }}, na.rm = TRUE),
      .by   = {{ grupo }}
    )
}

resumen_gen(iris, Sepal.Length, Species)

# La misma prueba para varias columnas, en una tabla
c("Sepal.Length", "Sepal.Width", "Petal.Length") |>
  set_names() |>
  map_dbl(\(v) kruskal.test(iris[[v]], iris$Species)$p.value)

iris |>
  mutate(tamano = case_when(
    Petal.Length < 2 ~ "pequeño",
    Petal.Length < 5 ~ "mediano",
    .default = "grande")) |>
  count(Species, tamano)
```
Ejecútalo en RStudio, o en posit.cloud si no lo tienes instalado.

### Ejercicios

**Ejercicio.** Escribe una función `estandarizar(x)` que reste la media y divida por la DE, ignorando los NA. Aplícala a todas las columnas numéricas de `iris`.

**Solución.** 
```r
estandarizar <- function(x) (x - mean(x, na.rm = TRUE)) / sd(x, na.rm = TRUE)
iris |> mutate(across(where(is.numeric), estandarizar))
```

**Ejercicio.** Tienes 10 archivos CSV iguales en una carpeta. Léelos en una sola tabla con purrr.

**Solución.** 
```r
list.files("datos", pattern = "\\.csv$", full.names = TRUE) |>
  map(read_csv) |>
  list_rbind()
```

### Pasos de hoy
- [ ] Ejecuta el ejemplo en RStudio y resuelve los ejercicios.
- [ ] En tu Rmd de bioestadística, busca un bloque repetido y conviértelo en función.
- [ ] Aplícala con map y comprueba que el resultado es idéntico.

### Rúbrica: lo lograste si puedes decir
- [ ] Escribo una función propia en R con argumentos por defecto
- [ ] Reemplacé un bloque repetido de mi análisis por una función + map
- [ ] El resultado del análisis refactorizado es idéntico al original

### Tarjetas

- **¿Qué diferencia hay entre map() y map_dbl()?**
  map devuelve una lista; map_dbl devuelve un vector de números.

- **¿Para qué sirven las dobles llaves {{ }} en una función con dplyr?**
  Para recibir un nombre de columna como argumento.

- **¿Qué hace across()?**
  Aplica la misma operación a varias columnas.

- **¿Cuál es el equivalente de CASE de SQL en dplyr?**
  case_when()


## 4.5 Git y GitHub avanzado

**Por qué importa:** Una rama te deja probar cambios sin arriesgar el código que ya funciona. Así trabaja todo equipo real, y es exactamente lo que hiciste con el repositorio de Salazar.

Git guarda **fotos** de tu proyecto (commits). Una **rama** es una línea de trabajo aparte: experimentas sin dañar la principal (`main`).

### El flujo que usan los equipos
1. `git switch -c mejora-graficos`: creo una rama.
2. Trabajo y hago commits pequeños.
3. `git push -u origin mejora-graficos`: la subo.
4. En GitHub abro un **Pull Request**: "revisen mis cambios antes de unirlos".
5. Se revisa, se aprueba y se une (**merge**).

### Merge o rebase
- **merge**: une las dos líneas y conserva la historia tal como pasó.
- **rebase**: reescribe tus commits como si hubieras empezado desde lo más nuevo. Historia más limpia.

> No hagas rebase de una rama que otros ya descargaron: les cambias la historia.

### Deshacer sin miedo
| Quiero | Comando |
|---|---|
| Descartar cambios sin guardar de un archivo | `git restore archivo` |
| Deshacer un commit ya publicado | `git revert <id>` (crea uno que lo anula) |
| Deshacer mi último commit local sin perder el trabajo | `git reset --soft HEAD~1` |

`git reset --hard` borra cambios de verdad. Úsalo solo si estás seguro.

### Conflicto
Aparece cuando dos ramas cambiaron la misma línea. Git te muestra las dos versiones; tú eliges, borras las marcas y haces commit. No es un error, es una pregunta.

### Ejemplo
Un conflicto se ve así:
```
<<<<<<< HEAD
titulo = "Expresión génica en cáncer"
=======
titulo = "Expresión diferencial en cáncer"
>>>>>>> mejora-titulo
```
Dejas la línea correcta, borras las tres marcas y luego:
```bash
git add archivo.py
git commit
```
Para investigar el historial:
```bash
git log --oneline --graph --all   # el árbol de ramas
git diff main..mi-rama            # qué cambia mi rama
git blame archivo.py              # quién cambió cada línea
```

### Ejercicios

**Ejercicio.** Subiste por error una clave de API en un commit y ya hiciste push. ¿Qué haces **primero**?

**Solución.** Primero **anula la clave** en el servicio y genera otra. Borrarla del repositorio no basta: queda en el historial y hay programas que buscan claves en GitHub en minutos. Después la quitas del código, la pones en `.env` y agregas `.env` al `.gitignore`.

**Ejercicio.** ¿`revert` o `reset`? El commit malo ya está en `main` y tu compañero ya lo descargó.

**Solución.** `git revert`. Crea un commit nuevo que anula el anterior y no cambia la historia que tu compañero ya tiene.

### Pasos de hoy
- [ ] En un repo de prueba: crea una rama, cambia algo, súbela y ábrete un Pull Request a ti mismo.
- [ ] Provoca un conflicto (edita la misma línea en dos ramas) y resuélvelo.
- [ ] Repasa el tema con el libro oficial en español, capítulo 3 (ramas).

### Rúbrica: lo lograste si puedes decir
- [ ] Creo una rama, la subo y abro un Pull Request sin ayuda
- [ ] Resolví un conflicto de merge por mi cuenta
- [ ] Sé qué archivos nunca deben subirse a un repositorio

### Tarjetas

- **¿Qué es un Pull Request?**
  Una solicitud para que revisen tus cambios antes de unirlos a la rama principal.

- **¿revert o reset para un commit ya publicado?**
  revert: crea un commit que lo anula sin reescribir la historia.

- **¿Qué haces primero si subiste una clave a GitHub?**
  Anularla y generar otra. Quitarla del código no basta porque queda en el historial.

- **¿Cuándo aparece un conflicto?**
  Cuando dos ramas cambiaron la misma parte del archivo.

- **¿Con qué comando creas una rama y te pasas a ella?**
  git switch -c nombre-rama


## 4.6 Linux, terminal y preparar tu entorno

**Por qué importa:** Docker (semana 11) y Nextflow (semana 17) no corren nativos en Windows. Instalar WSL2 hoy, con calma, evita que te bloquees en dos meses cuando ya estés bajo presión.

Casi todas las herramientas de bioinformática viven en **Linux**. En Windows lo tienes con **WSL2**: un Linux real dentro de tu computador.

### Instalar WSL2 (una sola vez)
1. Abre PowerShell **como administrador**.
2. Ejecuta `wsl --install` y reinicia.
3. Se abre Ubuntu y te pide crear usuario y contraseña. Al escribir la contraseña no se ve nada: es normal.

Tus archivos de Windows están en `/mnt/c/Users/...`, pero trabaja en tu carpeta de Linux (`~`): es mucho más rápido.

### Los comandos que más usarás
| Comando | Qué hace |
|---|---|
| `pwd`, `ls -lh`, `cd` | dónde estoy, qué hay, moverme |
| `head`, `tail`, `less` | ver un archivo sin abrirlo entero |
| `wc -l` | contar líneas |
| `grep "texto" archivo` | buscar líneas |
| `cut -f1,3` | sacar columnas (separadas por tabulador) |
| `sort \| uniq -c` | contar repetidos |

### Tuberías y redirección
- `|` pasa la salida de un comando al siguiente.
- `>` guarda en un archivo (**lo sobrescribe**); `>>` agrega al final.

> `rm` no tiene papelera. Antes de `rm -rf carpeta`, ejecuta `ls carpeta` y mira qué vas a borrar.

### Ejemplo
Comandos reales de bioinformática. Léelos de izquierda a derecha:
```bash
# ¿Cuántas secuencias tiene un FASTA? (cada una empieza por >)
grep -c "^>" genes.fasta

# ¿Cuántas lecturas tiene un FASTQ comprimido? (4 líneas por lectura)
echo $(( $(zcat muestra_R1.fastq.gz | wc -l) / 4 ))

# ¿Cuántas variantes por cromosoma hay en un VCF?
grep -v "^#" variantes.vcf | cut -f1 | sort | uniq -c
```
Un script para ordenar archivos por extensión:
```bash
#!/usr/bin/env bash
set -euo pipefail            # se detiene ante cualquier error
carpeta="${1:?Uso: ./ordenar.sh carpeta}"
for f in "$carpeta"/*.*; do
  [ -f "$f" ] || continue
  ext="${f##*.}"
  mkdir -p "$carpeta/$ext"
  mv -n "$f" "$carpeta/$ext/"
done
```
Se ejecuta con `chmod +x ordenar.sh` y luego `./ordenar.sh prueba`.

### Ejercicios

**Ejercicio.** Escribe un comando que cuente cuántas líneas de `log.txt` contienen "ERROR", sin importar mayúsculas.

**Solución.** `grep -ic "error" log.txt`. La `-i` ignora mayúsculas y la `-c` cuenta.

**Ejercicio.** Un FASTQ tiene 4.000.000 de líneas. ¿Cuántas lecturas son?

**Solución.** 1.000.000. Cada lectura ocupa 4 líneas: identificador, secuencia, `+` y calidad.

**Ejercicio.** ¿Por qué en `sort | uniq -c` va primero `sort`?

**Solución.** `uniq` solo junta líneas repetidas que están seguidas. Sin ordenar antes, el conteo sale mal.

### Pasos de hoy
- [ ] Instala WSL2 con Ubuntu. Es indispensable para Docker y Nextflow más adelante.
- [ ] Practica cada comando de la tabla en una carpeta de prueba.
- [ ] Escribe el script de ordenar archivos y pruébalo sobre una **copia** de una carpeta.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo WSL2 instalado y funcionando con Ubuntu
- [ ] Navego y manipulo archivos por terminal sin usar el explorador de Windows
- [ ] Mi script .sh corre y organiza los archivos correctamente

### Tarjetas

- **¿Cuántas líneas ocupa una lectura en un FASTQ?**
  Cuatro: identificador, secuencia, + y calidad.

- **¿Cómo cuentas las secuencias de un FASTA?**
  grep -c "^>" archivo.fasta

- **¿Qué diferencia hay entre > y >>?**
  > sobrescribe el archivo; >> agrega al final.

- **¿Por qué se ordena antes de uniq -c?**
  Porque uniq solo agrupa líneas repetidas consecutivas.

- **¿Qué hace set -euo pipefail en un script?**
  Lo detiene ante errores o variables sin definir, en vez de seguir con datos malos.


# Semana 5: Power BI: fundamentos


## 5.1 Conectar datos y Power Query

**Por qué importa:** Power Query es donde se limpian y transforman los datos antes de llegar al reporte. En un trabajo real de BI, es el paso que más tiempo consume.

Power BI tiene tres partes: **Power Query** limpia los datos, el **modelo** los relaciona y el **informe** los muestra. Hoy trabajas la primera, donde se gana o se pierde todo lo demás.

### Power Query en una idea
Cada clic queda grabado como un **paso** en el panel *Pasos aplicados*. Mañana llegan datos nuevos, das *Actualizar* y todos los pasos se repiten solos. No modifica el archivo original.

### Las transformaciones que más usarás
- Quitar columnas que no necesitas (hazlo **primero**: todo queda más rápido).
- Corregir el **tipo de dato**: fecha como fecha, código como texto.
- Reemplazar o quitar nulos y errores.
- Columna condicional: el "si... entonces" sin fórmulas.

### Anexar o combinar
- **Anexar** (*append*): pone una tabla debajo de otra. Es el UNION ALL de SQL.
- **Combinar** (*merge*): une por una clave. Es el JOIN.

> Los códigos (cédula, código de EPS) van como **texto**. Si quedan como número pierdes los ceros a la izquierda.

### Ejemplo
Cada paso se escribe en un lenguaje llamado **M**. No tienes que memorizarlo, pero conviene reconocerlo (*Vista, Editor avanzado*):
```m
let
  Origen     = Csv.Document(File.Contents("C:\datos\sesiones.csv"), [Delimiter=",", Encoding=65001]),
  Encabezado = Table.PromoteHeaders(Origen),
  SinSobras  = Table.SelectColumns(Encabezado, {"fecha","paciente_id","ktv"}),
  Tipos      = Table.TransformColumnTypes(SinSobras,
                 {{"fecha", type date}, {"paciente_id", type text}, {"ktv", type number}}, "en-US"),
  ConKtv     = Table.SelectRows(Tipos, each [ktv] <> null)
in
  ConKtv
```
`"en-US"` le dice que el punto es el separador decimal. En un Windows en español, sin eso, `1.35` puede leerse como 135.

### Ejercicios

**Ejercicio.** Tienes 12 archivos de Excel, uno por mes, con las mismas columnas. ¿Anexar o combinar?

**Solución.** Anexar: es el mismo tipo de fila, solo que en más archivos. Mejor aún: conectar la **carpeta** completa, y cuando llegue el mes 13 se suma solo.

**Ejercicio.** Los valores de Kt/V aparecen como 135, 142, 128 en vez de 1.35, 1.42, 1.28. ¿Qué pasó?

**Solución.** Es la configuración regional: el archivo usa punto decimal y Power BI esperaba coma. Se corrige con *Cambiar tipo, Usar configuración regional, Inglés (Estados Unidos)*.

**Ejercicio.** ¿Por qué conviene renombrar los pasos aplicados?

**Solución.** Porque "Filas filtradas3" no dice nada en tres meses. "Quita sesiones sin Kt/V" sí.

### Pasos de hoy
- [ ] Instala Power BI Desktop desde Microsoft Store (gratis; solo existe para Windows).
- [ ] En la pestaña *Practicar* de esta página, descarga `sesiones.csv` y `pacientes.csv`. Cárgalos.
- [ ] Aplica 4 transformaciones y renombra cada paso.

### Rúbrica: lo lograste si puedes decir
- [ ] Importo un archivo y llego al Editor de Power Query sin ayuda
- [ ] Apliqué al menos 3 transformaciones y entiendo qué hace cada paso
- [ ] Sé la diferencia entre anexar y combinar consultas

### Tarjetas

- **¿Qué diferencia hay entre anexar y combinar en Power Query?**
  Anexar pone tablas una debajo de otra (UNION ALL); combinar une por clave (JOIN).

- **¿Por qué un código debe ir como texto?**
  Para no perder los ceros a la izquierda y porque no se suma ni promedia.

- **¿Power Query modifica el archivo original?**
  No. Graba los pasos y los repite cada vez que actualizas.

- **Importas 1.35 y aparece 135, ¿qué revisas?**
  La configuración regional del separador decimal.


## 5.2 Modelado de datos

**Por qué importa:** El modelo es la base invisible del dashboard. Si las relaciones están mal, todo lo que construyas encima da números incorrectos, y suele descubrirse tarde.

Un buen modelo hace que las fórmulas sean cortas. Un mal modelo hace que todo dé números raros.

### Hechos y dimensiones
- **Tabla de hechos**: lo que **ocurre** y se cuenta o suma. Muchas filas, números y claves. *Sesiones.*
- **Tablas de dimensión**: lo que **describe** y sirve para filtrar. Pocas filas. *Pacientes, Máquinas, Calendario.*

### Esquema estrella
Una tabla de hechos en el centro y las dimensiones alrededor, conectadas cada una directamente. Es el estándar porque es rápido y fácil de entender.

### Relaciones
- **Uno a varios** (1:\*): la normal. Un paciente, muchas sesiones.
- **Varios a varios**: evítala; casi siempre indica que falta una dimensión.
- El filtro viaja **de la dimensión hacia los hechos**. Déjalo en dirección *única*. La dirección *ambas* puede dar resultados ambiguos.

### Tabla de calendario
Casi siempre hace falta: una fila por día, sin huecos. Sin ella, las funciones de tiempo no trabajan bien. Luego se marca como *tabla de fechas*.

### Ejemplo
Crear el calendario con DAX (*Modelado, Nueva tabla*):
```dax
Calendario =
ADDCOLUMNS(
    CALENDAR(DATE(2026,1,1), DATE(2026,12,31)),
    "Año",       YEAR([Date]),
    "Mes Nro",   MONTH([Date]),
    "Mes",       FORMAT([Date], "mmm", "es-CO"),
    "Trimestre", "T" & QUARTER([Date])
)
```
Después: selecciona la columna *Mes* y ordénala por *Mes Nro* (*Ordenar por columna*). Si no, los meses salen en orden alfabético: abr, ago, dic...

### Ejercicios

**Ejercicio.** Clasifica en hechos o dimensión: ventas, productos, vendedores, devoluciones, sedes, citas.

**Solución.** **Hechos**: ventas, devoluciones, citas (cosas que ocurren). **Dimensiones**: productos, vendedores, sedes.

**Ejercicio.** Filtras por ciudad y el total de costos no cambia. ¿Qué revisas primero?

**Solución.** Que exista la relación entre la dimensión (pacientes) y los hechos (sesiones), que esté activa, y que la columna ciudad del filtro venga de la dimensión correcta.

**Ejercicio.** En papel, dibuja la estrella de la unidad renal: hechos y 4 dimensiones con sus claves.

**Solución.** Centro: **sesiones** (paciente_id, maquina_id, personal_id, fecha, y medidas como ktv y costo). Alrededor: **pacientes**, **maquinas**, **personal**, **calendario**. La tabla `eps` cuelga de pacientes: puedes combinarla dentro de pacientes en Power Query para conservar la estrella.

### Pasos de hoy
- [ ] Carga también `maquinas.csv`, `personal.csv` y `eps.csv` (pestaña *Practicar*).
- [ ] Arma la estrella: sesiones al centro y las dimensiones alrededor. Agrega el calendario.
- [ ] En la vista Modelo revisa que cada relación sea 1:\* y de dirección única.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi modelo tiene una tabla de hechos y al menos 3 dimensiones conectadas
- [ ] Creé la tabla de calendario y la marqué como tabla de fechas
- [ ] Explico en voz alta qué es un esquema estrella

### Tarjetas

- **¿Qué es una tabla de hechos?**
  La que registra lo que ocurre (ventas, sesiones): muchas filas, con claves y valores numéricos.

- **¿Qué es un esquema estrella?**
  Una tabla de hechos en el centro, conectada directamente a varias dimensiones.

- **¿En qué dirección viaja el filtro?**
  De la dimensión hacia la tabla de hechos.

- **Los meses salen en orden alfabético, ¿cómo lo arreglas?**
  Ordenar la columna Mes por la columna del número de mes.


## 5.3 DAX básico

**Por qué importa:** Sin DAX, Power BI solo puede sumar columnas. Con DAX puede calcular cualquier lógica de negocio. Es la habilidad que separa un usuario de un analista.

**DAX** es el lenguaje de fórmulas de Power BI. Se parece a Excel, pero trabaja con columnas completas, no con celdas.

### Columna calculada o medida
| | Columna calculada | Medida |
|---|---|---|
| Se calcula | fila por fila, al actualizar | al momento, según los filtros |
| Ocupa memoria | sí | no |
| Úsala para | clasificar o filtrar | sumar, promediar, porcentajes |

**Regla:** si vas a resumir números, es una medida.

### El concepto clave: contexto de filtro
Una medida no tiene un único valor. Su valor depende de **dónde está**. `[Total Sesiones]` en la fila "Norte" cuenta solo Norte; en una tarjeta, cuenta todo. Los filtros del visual, de los segmentadores y de la página forman el contexto.

### Funciones base
- `SUM`, `AVERAGE`, `COUNTROWS`, `DISTINCTCOUNT`.
- `DIVIDE(a, b)`: divide sin romperse cuando b es 0.
- `SUMX(tabla, expresión)`: recorre fila por fila, calcula y suma. Úsala cuando primero hay que operar **dentro** de cada fila.

### Ejemplo
```dax
Sesiones        = COUNTROWS(sesiones)
Pacientes       = DISTINCTCOUNT(sesiones[paciente_id])
KtV Promedio    = AVERAGE(sesiones[ktv])
Kg Retirados    = SUMX(sesiones, sesiones[peso_pre] - sesiones[peso_post])
Sesiones por Pac = DIVIDE([Sesiones], [Pacientes])
Con Complicacion = COUNTROWS(FILTER(sesiones, NOT ISBLANK(sesiones[complicacion])))
% Complicacion   = DIVIDE([Con Complicacion], [Sesiones])
```
Fíjate en que unas medidas usan otras. Así, si cambias la definición de "Sesiones", todo se corrige solo.

Según la configuración regional de tu equipo, Power BI puede pedirte `;` en vez de `,` entre argumentos.

### Ejercicios

**Ejercicio.** Crea la medida "Costo Promedio por Sesión" sin riesgo de dividir por cero.

**Solución.** 
```dax
Costo Promedio = DIVIDE(SUM(sesiones[costo]), [Sesiones])
```

**Ejercicio.** ¿Columna o medida? (a) edad del paciente en rangos para un filtro; (b) porcentaje de asistencia; (c) costo total.

**Solución.** (a) columna calculada, porque se usa para clasificar. (b) y (c) medidas.

**Ejercicio.** Alguien crea la columna calculada `Pct = complicadas / total` y luego la promedia. ¿Por qué da mal?

**Solución.** Promediar porcentajes da el mismo peso a una sede con 10 sesiones que a una con 1.000. Hay que sumar arriba, sumar abajo y dividir al final: eso lo hace una medida.

### Pasos de hoy
- [ ] Crea las 7 medidas del ejemplo en tu modelo.
- [ ] Ponlas en una matriz con la sede en las filas y mira cómo cambian.
- [ ] Compara `[KtV Promedio]` por sede con tu consulta SQL de la semana 1: Norte 1.36 y Centro 1.33.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico la diferencia entre una medida y una columna calculada
- [ ] Creé 5 medidas que dan valores correctos al filtrar
- [ ] Uso DIVIDE en vez del operador / y sé por qué

### Tarjetas

- **¿Cuándo usas una medida y cuándo una columna calculada?**
  Medida para resumir números según los filtros; columna para clasificar o filtrar.

- **¿Qué es el contexto de filtro?**
  El conjunto de filtros activos donde está la medida; define su valor.

- **¿Por qué DIVIDE en vez de /?**
  Porque maneja la división por cero sin dar error.

- **¿Qué hace SUMX?**
  Recorre la tabla fila por fila, evalúa la expresión y suma los resultados.

- **¿Por qué no se promedian porcentajes?**
  Porque se ignora el tamaño de cada grupo. Se suman numerador y denominador y se divide al final.


## 5.4 DAX intermedio: CALCULATE

**Por qué importa:** CALCULATE es la función más usada y más malentendida de DAX. Entenderla bien ahora te ahorra meses de resultados inexplicables.

`CALCULATE` es la función más importante de DAX. Hace una sola cosa: **calcula una medida cambiando los filtros**.

`CALCULATE( qué calculo , filtro nuevo )`

### Qué pasa con los filtros que ya había
- Si el filtro nuevo es sobre **otra** columna, se **suma** al existente.
- Si es sobre la **misma** columna, lo **reemplaza**.

### Quitar filtros
`REMOVEFILTERS(maquinas)` dice "ignora cualquier filtro de esta tabla". Sirve para tener el total general dentro de cada fila y sacar **porcentajes sobre el total**.

`ALLSELECTED` hace algo parecido, pero respeta lo que el usuario eligió en los segmentadores. Suele ser lo que la gente espera ver.

> Error típico: usar `CALCULATE([Sesiones])` sin filtros. No aporta nada.

### Ejemplo
```dax
Sesiones Norte = CALCULATE([Sesiones], maquinas[sede] = "Norte")

Sesiones Totales = CALCULATE([Sesiones], REMOVEFILTERS(maquinas))

% del Total = DIVIDE([Sesiones], [Sesiones Totales])

KtV Bajo =
CALCULATE([Sesiones], sesiones[ktv] < 1.2, NOT ISBLANK(sesiones[ktv]))
```
En una matriz por sede: `[Sesiones]` da 124 y 120, y `[Sesiones Totales]` da 244 en las dos filas. Por eso el porcentaje funciona.

### Ejercicios

**Ejercicio.** Estás en la fila "Centro" de una matriz. ¿Qué muestra `[Sesiones Norte]`?

**Solución.** 124, el valor de Norte. El filtro nuevo es sobre la misma columna (sede), así que **reemplaza** al de la fila.

**Ejercicio.** Crea "% Sesiones con Kt/V bajo", usando solo las sesiones que sí tienen Kt/V medido.

**Solución.** 
```dax
% KtV Bajo = DIVIDE([KtV Bajo], CALCULATE([Sesiones], NOT ISBLANK(sesiones[ktv])))
```

**Ejercicio.** El usuario filtra solo 2 de 5 sedes y quiere que sus porcentajes sumen 100%. ¿REMOVEFILTERS o ALLSELECTED?

**Solución.** `ALLSELECTED`, porque respeta la selección hecha en el segmentador.

### Pasos de hoy
- [ ] Crea las 4 medidas y míralas en una matriz por sede.
- [ ] Antes de ejecutar cada una, **predice** el número. Ahí es donde se aprende CALCULATE.
- [ ] Resuelve los ejercicios.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico con mis palabras qué hace CALCULATE con el contexto de filtro
- [ ] Calculo el porcentaje sobre el total usando ALL correctamente
- [ ] Sé cuándo CALCULATE es innecesario

### Tarjetas

- **¿Qué hace CALCULATE?**
  Evalúa una expresión modificando el contexto de filtro.

- **Si el filtro de CALCULATE es sobre la misma columna que ya estaba filtrada, ¿qué pasa?**
  Lo reemplaza.

- **¿Cómo calculas el porcentaje sobre el total general?**
  DIVIDE([Medida], CALCULATE([Medida], REMOVEFILTERS(tabla)))

- **¿Qué diferencia hay entre REMOVEFILTERS y ALLSELECTED?**
  REMOVEFILTERS ignora todos los filtros; ALLSELECTED conserva los que eligió el usuario en los segmentadores.


## 5.5 Visualización y diseño

**Por qué importa:** El mismo dato en el gráfico equivocado confunde en vez de aclarar. Elegir el visual correcto es parte técnica del trabajo, no una decisión estética.

Elegir el gráfico es responder: **¿qué quiero que se compare?**

| Pregunta | Gráfico |
|---|---|
| ¿Cuál es mayor? | Barras horizontales, ordenadas |
| ¿Cómo cambió en el tiempo? | Líneas |
| ¿Cómo se relacionan dos números? | Dispersión |
| ¿Cómo se reparten los valores? | Histograma o cajas |
| ¿Cuánto vamos contra la meta? | Tarjeta o barra con línea de meta |

La torta solo funciona con 2 o 3 partes. El ojo compara longitudes mucho mejor que ángulos.

### Reglas que mejoran cualquier informe
- **Ordena** las barras por valor, no por alfabeto.
- El eje de las barras empieza en **cero**. Si no, exageras diferencias.
- Usa gris para casi todo y **un color** para lo importante.
- No dependas solo del color: cerca de 1 de cada 12 hombres distingue mal rojo y verde.

### Interacción
Los segmentadores filtran la página. Al hacer clic en una barra, los demás visuales responden (se ajusta en *Editar interacciones*).

### Ejemplo
Un título que cambia solo según los datos. Crea la medida y úsala en *Título, fx (formato condicional)*:
```dax
Titulo KtV =
"Kt/V promedio: " & FORMAT([KtV Promedio], "0.00") &
IF([KtV Promedio] >= 1.2, " (cumple la meta de 1.2)", " (por debajo de la meta de 1.2)")
```

### Ejercicios

**Ejercicio.** Tu jefe pide "una torta con los costos de las 14 sedes". ¿Qué propones y cómo lo justificas?

**Solución.** Barras horizontales ordenadas de mayor a menor. Con 14 porciones nadie distingue cuál es mayor; en barras se ve de inmediato.

**Ejercicio.** Un gráfico muestra 97% y 98% de cumplimiento, y una barra se ve el doble de alta. ¿Qué está mal?

**Solución.** El eje no empieza en cero (probablemente empieza en 96%). Exagera una diferencia de 1 punto.

**Ejercicio.** ¿Qué gráfico usas para: (a) sesiones por mes; (b) peso ganado contra caída de presión; (c) los 5 tipos de complicación más frecuentes?

**Solución.** (a) líneas, (b) dispersión, (c) barras horizontales ordenadas.

### Pasos de hoy
- [ ] Construye 4 visuales: tarjeta, barras, líneas y una matriz.
- [ ] Agrega un segmentador de mes y revisa cómo interactúan.
- [ ] Aplica las 4 reglas a tu página y pon un título que sea una conclusión.

### Rúbrica: lo lograste si puedes decir
- [ ] Justifico la elección de cada tipo de gráfico según la pregunta que responde
- [ ] Mis 4 visuales responden a filtros de un segmentador
- [ ] Verifiqué que los colores funcionan para alguien con daltonismo

### Tarjetas

- **¿Qué gráfico usas para comparar categorías?**
  Barras horizontales ordenadas por valor.

- **¿Por qué el eje de las barras debe empezar en cero?**
  Porque el largo de la barra representa el valor; si no, exagera las diferencias.

- **¿Cuándo es aceptable un gráfico de torta?**
  Con 2 o 3 partes, nada más.

- **¿Por qué no depender solo del color?**
  Porque hay personas con daltonismo; se refuerza con texto, forma o posición.


## 5.6 Proyecto: dashboard de bioestadística

**Por qué importa:** Convertir un análisis que hiciste en R en un dashboard interactivo es exactamente el tipo de tarea que hace un analista de BI todos los días.

Hoy conviertes tu análisis de bioestadística (*Los Simpson*) en un tablero que entienda alguien que no sabe estadística.

### La página en tres franjas
1. **Arriba**: título con la conclusión y 3 o 4 tarjetas.
2. **Centro**: el gráfico que prueba la conclusión, grande.
3. **Abajo**: el detalle, para quien quiera profundizar.

La gente empieza a leer arriba a la izquierda. Pon ahí lo más importante.

### La prueba de los 30 segundos
Muéstralo a alguien sin explicar nada. A los 30 segundos pregúntale: *"¿qué dice?"*. Si no acierta, el problema es del tablero, no de la persona.

### Ejemplo
De hallazgo estadístico a título de tablero:

| Antes (etiqueta) | Después (conclusión) |
|---|---|
| Comparación de expresión por grupo | El gen X se expresa el doble en el grupo tratado |
| Resultados t-test p=0.003 | La diferencia entre grupos es real, no azar (p = 0.003) |
| Distribución de la variable | La mitad de los casos está por debajo de 4 |

### Pasos de hoy
- [ ] Exporta desde R los resultados de tu proyecto a CSV (`write_csv`) y cárgalos en Power BI.
- [ ] Construye una página con las tres franjas.
- [ ] Haz la prueba de los 30 segundos con una persona y corrige.
- [ ] Sube 2 capturas al README de ese repositorio.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi dashboard comunica los hallazgos sin que yo tenga que explicarlos
- [ ] Usa al menos 3 medidas DAX y un segmentador
- [ ] Las capturas están en el README del repositorio

### Tarjetas

- **¿Dónde va lo más importante de un tablero?**
  Arriba a la izquierda, donde empieza la lectura.

- **¿Qué es la prueba de los 30 segundos?**
  Mostrar el tablero sin explicar y ver si la persona dice la conclusión en 30 segundos.


# Semana 6: Power BI avanzado + certificación PL-300


## 6.1 DAX avanzado: inteligencia de tiempo

**Por qué importa:** Casi todo dashboard de negocio necesita comparar periodos ('vs. el mes pasado', 'acumulado del año'). Sin funciones de tiempo, esas preguntas no se pueden responder.

"¿Vamos mejor o peor que el año pasado?" es la pregunta más común de cualquier gerente. DAX tiene funciones listas para eso.

### Requisito
Una tabla de calendario **completa** (sin días faltantes), marcada como tabla de fechas y relacionada con los hechos. En los visuales, usa el mes **del calendario**, no el de la tabla de hechos.

### Las funciones
| Función | Devuelve |
|---|---|
| `SAMEPERIODLASTYEAR` | el mismo periodo del año anterior |
| `DATEADD(fechas, -1, MONTH)` | el periodo movido un mes atrás |
| `TOTALYTD` | acumulado desde el 1 de enero |

Todas se usan dentro de `CALCULATE`, porque lo que hacen es **cambiar el filtro de fechas**. (`TOTALYTD` ya trae el CALCULATE por dentro.)

### Usa variables
`VAR` guarda un resultado con nombre y `RETURN` lo devuelve. La medida se lee mejor y no calcula dos veces lo mismo.

### Ejemplo
```dax
Costo = SUM(sesiones[costo])

Costo Mes Anterior =
CALCULATE([Costo], DATEADD(Calendario[Date], -1, MONTH))

Costo Año Anterior =
CALCULATE([Costo], SAMEPERIODLASTYEAR(Calendario[Date]))

Costo Acumulado = TOTALYTD([Costo], Calendario[Date])

Variacion % =
VAR actual = [Costo]
VAR previo = [Costo Mes Anterior]
RETURN
    IF(NOT ISBLANK(previo), DIVIDE(actual - previo, previo))
```
Con los datos de práctica, febrero sube 34.4% y junio baja 11.8%. Es lo mismo que obtuviste con LAG en SQL.

### Ejercicios

**Ejercicio.** `[Costo Año Anterior]` sale en blanco en todas las filas. Da dos causas posibles.

**Solución.** (1) No hay datos del año anterior: es lo que pasa con la base de práctica, que solo tiene 2026. (2) El calendario no cubre esas fechas, no está marcado como tabla de fechas, o el visual usa la fecha de la tabla de hechos.

**Ejercicio.** Crea una medida con el costo del **trimestre** anterior.

**Solución.** 
```dax
Costo Trim Anterior = CALCULATE([Costo], DATEADD(Calendario[Date], -1, QUARTER))
```

**Ejercicio.** Hoy es 10 de julio y tu tablero dice que julio cayó 68% contra junio. ¿Qué pasa y cómo lo comunicas?

**Solución.** Compara 10 días contra un mes completo. Opciones: mostrar solo meses cerrados, o comparar los mismos 10 días del mes anterior. Y avisarlo en el título.

### Pasos de hoy
- [ ] Crea las 5 medidas y muéstralas en una matriz por mes.
- [ ] Verifica los números contra tu consulta SQL de la semana 2.
- [ ] Agrega un gráfico de líneas con el costo y el acumulado.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo una tabla de calendario correctamente marcada en mi modelo
- [ ] Creo una medida de acumulado anual (YTD) sin consultar la sintaxis
- [ ] Mi medida de variación vs. año anterior da resultados correctos

### Tarjetas

- **¿Qué necesita el modelo para usar inteligencia de tiempo?**
  Una tabla de calendario completa, marcada como tabla de fechas y relacionada con los hechos.

- **¿Qué hace DATEADD(Calendario[Date], -1, MONTH)?**
  Mueve el periodo del contexto un mes hacia atrás.

- **¿Para qué sirven VAR y RETURN?**
  Para guardar resultados con nombre: más legible y sin recalcular.

- **¿Qué hace TOTALYTD?**
  Acumula desde el inicio del año hasta la fecha del contexto.


## 6.2 Power BI Service y actualización

**Por qué importa:** Un reporte que solo existe en tu computador no sirve a nadie. Publicarlo y programar su actualización es lo que lo vuelve una herramienta de trabajo real.

**Desktop** es donde construyes. El **Servicio** (app.powerbi.com) es donde se publica, se comparte y se actualiza solo.

### Vocabulario del Servicio
- **Área de trabajo**: carpeta compartida de un equipo, con roles (administrador, miembro, colaborador, visor).
- **Modelo semántico**: los datos y las medidas. Antes se llamaba *conjunto de datos*; verás los dos nombres.
- **Informe**: varias páginas interactivas sobre un modelo.
- **Panel**: una sola página con piezas ancladas de varios informes.
- **Aplicación**: el paquete final que se entrega a los usuarios.

### Actualización programada
El Servicio vuelve a leer la fuente a las horas que definas. Con licencia Pro son hasta 8 veces al día.

Si los datos están en un computador o servidor de la empresa, hace falta una **puerta de enlace** (*gateway*): un programa que hace de puente seguro entre la red local y la nube.

### Licencias, en corto
Con la gratuita publicas en *Mi área de trabajo*, solo para ti. Para compartir, normalmente tú y quien lo ve necesitan licencia Pro.

> El Servicio exige correo de trabajo o de estudio: Gmail no sirve. Prueba con tu correo de la universidad si sigue activo.

### Ejemplo
Ruta de un dato, desde el origen hasta el gerente:
```
SQL Server del hospital
   │  (puerta de enlace)
   ▼
Modelo semántico  ← se actualiza 6:00 y 13:00
   ▼
Informe  ──►  Aplicación "Unidad Renal"  ──►  Gerencia (solo ve)
```

### Ejercicios

**Ejercicio.** Tu informe lee un Excel de tu computador. El lunes el gerente ve datos viejos. ¿Por qué y qué opciones tienes?

**Solución.** El Servicio no alcanza un archivo local. Opciones: poner el Excel en OneDrive o SharePoint (se actualiza sin puerta de enlace), o instalar una puerta de enlace.

**Ejercicio.** ¿Qué rol le das a: (a) quien solo consulta; (b) un compañero que edita informes; (c) quien administra permisos?

**Solución.** (a) visor, o mejor acceso por la aplicación; (b) colaborador; (c) administrador. Siempre el mínimo necesario.

### Pasos de hoy
- [ ] Intenta entrar a app.powerbi.com con tu correo universitario. Si no puedes, haz el módulo de Microsoft Learn y sigue: no te detengas por esto.
- [ ] Si pudiste, publica tu informe y crea un panel anclando 2 visuales.
- [ ] **No uses "Publicar en la web"** con datos reales: queda visible para cualquiera en internet.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico la diferencia entre modelo semántico, informe y panel
- [ ] Sé cuándo hace falta una puerta de enlace
- [ ] Sé por qué "Publicar en la web" es peligroso con datos de salud

### Tarjetas

- **¿Qué diferencia hay entre informe y panel?**
  El informe tiene varias páginas interactivas sobre un modelo; el panel es una sola página con piezas ancladas de uno o varios informes.

- **¿Cuándo se necesita una puerta de enlace?**
  Cuando los datos están en la red local y el Servicio, en la nube, debe actualizarlos.

- **¿Qué es un modelo semántico?**
  Los datos con sus relaciones y medidas; antes se llamaba conjunto de datos.

- **¿Qué riesgo tiene "Publicar en la web"?**
  El informe queda público en internet, sin contraseña.


## 6.3 Seguridad a nivel de fila (RLS)

**Por qué importa:** RLS hace que cada usuario vea solo sus propios datos dentro del mismo reporte. Es requisito habitual en empresas, y más aún con datos clínicos.

**Seguridad a nivel de fila (RLS)**: un solo informe, y cada persona ve únicamente sus filas. El coordinador de Norte ve Norte; el de Centro, Centro.

En salud es clave: la historia clínica es información sensible y la ley (en Colombia, la 1581 de 2012) exige limitar quién la ve.

### Dos formas
- **Estática**: un rol por valor. Rol "Norte" con el filtro `[sede] = "Norte"`. Sencilla, pero con 40 sedes serían 40 roles.
- **Dinámica**: un solo rol que mira **quién entró**. Usa `USERPRINCIPALNAME()`, que devuelve el correo del usuario, y una tabla que dice qué ve cada correo.

### Los tres pasos
1. En Desktop: *Modelado, Administrar roles*.
2. Probar con *Ver como*.
3. En el Servicio: asignar personas a cada rol.

### Lo que RLS no hace
- No aplica a administradores, miembros ni colaboradores del área de trabajo: ellos ven todo. Solo limita a los **visores**.
- No oculta columnas ni medidas: para eso existe la seguridad a nivel de objeto (OLS).

### Ejemplo
Tabla `permisos`:

| correo | sede |
|---|---|
| ivan@clinica.co | Norte |
| lucia@clinica.co | Centro |

Filtro del rol dinámico, puesto sobre la tabla `maquinas`:
```dax
[sede] IN
    CALCULATETABLE(
        VALUES(permisos[sede]),
        permisos[correo] = USERPRINCIPALNAME()
    )
```

### Ejercicios

**Ejercicio.** Un coordinador que es *miembro* del área de trabajo dice que ve todas las sedes. ¿Está dañado el RLS?

**Solución.** No. RLS no limita a los miembros. Debe pasar a visor, o consultar el informe por la aplicación.

**Ejercicio.** Una persona cubre dos sedes. ¿Cómo lo resuelves en la forma dinámica?

**Solución.** Con dos filas en `permisos`: el mismo correo con cada sede. El filtro con `IN` ya lo soporta.

### Pasos de hoy
- [ ] Crea el rol estático "Norte" y pruébalo con *Ver como*.
- [ ] Crea la tabla `permisos` y el rol dinámico. Pruébalo con *Ver como, Otro usuario* y un correo de la tabla.
- [ ] Escribe en 3 líneas cómo explicarías RLS a la gerencia de una clínica.

### Rúbrica: lo lograste si puedes decir
- [ ] Creé un rol RLS y verifiqué que filtra correctamente con 'Ver como'
- [ ] Entiendo la diferencia entre rol estático y dinámico
- [ ] Sé explicar por qué RLS importa especialmente con datos de pacientes

### Tarjetas

- **¿Qué hace la seguridad a nivel de fila (RLS)?**
  Filtra las filas que ve cada usuario dentro del mismo informe.

- **¿Qué devuelve USERPRINCIPALNAME()?**
  El correo (identificador) del usuario que abrió el informe.

- **¿A qué roles del área de trabajo NO limita RLS?**
  Administrador, miembro y colaborador. Solo limita a visores.

- **¿Cuándo conviene RLS dinámica en vez de estática?**
  Cuando hay muchos valores o usuarios: un solo rol y una tabla de permisos.


## 6.4 Repaso general PL-300

**Por qué importa:** Antes del simulacro conviene ubicar dónde están tus huecos reales, en vez de repasar todo por igual y gastar el tiempo en lo que ya dominas.

Hoy ordenas lo que sabes para el examen **PL-300** (*Microsoft Power BI Data Analyst*).

### Qué evalúa
| Área | Peso |
|---|---|
| Preparar los datos | 25 a 30% |
| Modelar los datos | 25 a 30% |
| Visualizar y analizar | 25 a 30% |
| Administrar y proteger Power BI | 15 a 20% |

Dura **100 minutos** y se aprueba con **700 de 1000**. Se puede presentar en español. Los temas cambian cada cierto tiempo: lee siempre la guía oficial antes de estudiar.

### Repaso con semáforo
Recorre la guía oficial tema por tema y marca:
- **Verde**: lo explico y lo hago sin ayuda.
- **Amarillo**: me suena, pero dudo.
- **Rojo**: no lo sé.

Empieza por los **rojos que más pesan**. Repasar lo verde se siente bien, pero no sube el puntaje.

### Temas que suelen fallar
Perfilado de datos (calidad y distribución de columnas), modos Importar y DirectQuery, medidas rápidas, analizador de rendimiento, y roles del Servicio.

### Ejemplo
**Importar o DirectQuery**, un clásico del examen:

| | Importar | DirectQuery |
|---|---|---|
| Datos | copiados en el modelo | se consultan en la fuente cada vez |
| Velocidad | muy rápida | depende de la fuente |
| Frescura | según la actualización | casi al momento |
| Úsalo si | cabe en memoria (lo normal) | volumen enorme o dato muy reciente |

### Ejercicios

**Ejercicio.** Tabla de 2 mil millones de filas y necesitas datos con pocos minutos de retraso. ¿Importar o DirectQuery?

**Solución.** DirectQuery. No cabe cómodamente en memoria y se pide frescura.

**Ejercicio.** Un informe tarda 15 segundos en abrir. ¿Con qué herramienta de Desktop encuentras el visual lento?

**Solución.** El **Analizador de rendimiento** (*Optimizar* o *Vista*). Muestra cuánto tarda cada visual y cuánto es de la consulta DAX.

**Ejercicio.** En Power Query, ¿qué opción te muestra el porcentaje de valores válidos, con error y vacíos?

**Solución.** *Vista, Calidad de columna*. Al lado están *Distribución* y *Perfil de columna*.

### Pasos de hoy
- [ ] Abre la guía oficial en español y haz el semáforo completo.
- [ ] Estudia los 3 rojos de más peso.
- [ ] Escribe la lista de amarillos y rojos: es tu material de repaso hasta el examen.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo una lista escrita de mis temas fuertes y débiles por área
- [ ] Repasé a fondo los 3 temas donde estaba más flojo
- [ ] Reconozco las 4 áreas que evalúa el examen

### Tarjetas

- **¿Con qué puntaje se aprueba el PL-300?**
  700 de 1000.

- **¿Cuándo eliges DirectQuery?**
  Cuando el volumen no cabe en memoria o necesitas datos casi al momento.

- **¿Qué herramienta de Desktop muestra qué visual es lento?**
  El Analizador de rendimiento.

- **¿Dónde ves la calidad de una columna?**
  En Power Query, Vista, Calidad de columna.


## 6.5 Simulacro de examen

**Por qué importa:** Un simulacro te dice con precisión qué falta. Es mucho más eficiente que seguir consumiendo teoría sin medir.

Un simulacro no sirve para ver cuánto sacas. Sirve para descubrir **por qué fallas**.

### Durante el simulacro
- Sin pausas, sin apuntes y con el tiempo real.
- Si una pregunta te toma más de 2 minutos, márcala y sigue.
- En preguntas largas, lee **primero la última frase**: es lo que realmente preguntan.
- Descarta opciones. Con dos descartadas, la probabilidad ya es del 50%.

### Después: clasifica cada error
| Tipo | Qué hago |
|---|---|
| No sabía el tema | Estudiarlo hoy |
| Lo sabía y me confundí | Escribir la diferencia en una tarjeta |
| Leí mal | Subrayar "NO", "mejor", "menor esfuerzo" |
| Acerté adivinando | Cuenta como error: estudiarlo |

### Ejemplo
Registro de errores (cópialo en una hoja de cálculo):

| # | Tema | Por qué fallé | Regla para recordar |
|---|---|---|---|
| 12 | RLS | Pensé que limitaba a miembros | Solo limita a visores |
| 27 | DAX | Confundí ALL y ALLSELECTED | ALLSELECTED respeta al usuario |

### Pasos de hoy
- [ ] Haz la evaluación de práctica **oficial y gratuita** de Microsoft (enlace abajo), cronometrada.
- [ ] Clasifica todos los errores con la tabla.
- [ ] Meta: 80% o más en la práctica antes de pagar el examen real. Puedes repetirla las veces que quieras.

### Rúbrica: lo lograste si puedes decir
- [ ] Completé el simulacro completo en el tiempo previsto
- [ ] Entiendo el porqué de cada pregunta que fallé
- [ ] Tengo actualizada mi lista de temas a reforzar

### Tarjetas

- **¿Qué haces con una pregunta que acertaste adivinando?**
  La cuentas como error y estudias el tema.

- **¿Qué lees primero en una pregunta larga de examen?**
  La última frase, que dice lo que realmente preguntan.


## 6.6 Agenda tu certificación (no la presentes hoy)

**Por qué importa:** El PL-300 suele requerir 40-60 horas de preparación total, no las 24 de esta semana. Agendarlo con margen protege tu inversión: el examen tiene costo.

Hoy **decides la fecha**. Una fecha cercana convierte "algún día" en un plan.

### ¿Estoy listo para agendar?
- Saco 80% o más en la práctica oficial, dos veces seguidas.
- No tengo temas rojos en las tres áreas que más pesan.

Si aún no, no agendes: ponte como meta repetir el simulacro en 2 semanas y sigue con el plan.

### Al agendar
- El precio varía por país: míralo en la página oficial antes de pagar.
- **Busca descuento primero**: Microsoft ofrece tarifas para estudiantes y a veces entrega cupones en retos o eventos.
- Nombre **idéntico** al de tu cédula.
- Desde casa revisan tu cuarto por cámara: escritorio vacío y nadie más en la habitación. Prueba tu equipo días antes.

### Si no apruebas
Puedes repetirlo a las 24 horas; los siguientes intentos exigen esperar más. No es el fin: tu reporte te muestra las áreas débiles.

### Ejemplo
Plan de repaso hasta el examen, sin afectar el plan principal:

| Cuándo | Qué |
|---|---|
| Cada día, 10 min | Tarjetas de esta página |
| Domingo 1 | Preparar datos y modelar |
| Domingo 2 | Visualizar y administrar |
| 3 días antes | Último simulacro |
| 1 día antes | Descansar. Nada nuevo |

### Pasos de hoy
- [ ] Decide: agendar (si cumples las dos condiciones) o fijar la fecha del próximo simulacro.
- [ ] Escribe tu plan de repaso con fechas reales.
- [ ] Usa el resto de la sesión en tus 2 temas más débiles.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo una fecha escrita: la del examen o la del próximo simulacro
- [ ] Tengo un plan de repaso con días concretos
- [ ] Reforcé mis 2 temas más débiles

### Tarjetas

- **¿Qué dos condiciones cumples antes de agendar el PL-300?**
  80% o más en la práctica oficial dos veces seguidas y ningún tema rojo en las áreas que más pesan.

- **¿Qué estudias el día antes del examen?**
  Nada nuevo: descansar.


# Semana 7: Excel avanzado y storytelling con datos


## 7.1 Fórmulas avanzadas

**Por qué importa:** Excel sigue siendo la herramienta más pedida en ofertas de analista en Colombia, y BUSCARV mal usado es una de las fuentes de error más comunes en reportes reales.

Excel sigue siendo la herramienta más usada en las empresas, y muchas pruebas técnicas la incluyen.

### BUSCARX reemplaza a BUSCARV
`=BUSCARX(qué busco; dónde lo busco; qué devuelvo; si no lo encuentra)`

| Problema de BUSCARV | BUSCARX |
|---|---|
| Solo busca hacia la derecha | Busca en cualquier dirección |
| Se daña si insertas una columna | No usa número de columna |
| Aproxima por defecto | Es exacta por defecto |

Está en Microsoft 365 y Excel 2021 en adelante. En versiones viejas, usa `INDICE` con `COINCIDIR`.

### Referencias: el signo $
- `A1`: se mueve al copiar.
- `$A$1`: fija.
- `$A1`: fija la columna. `A$1`: fija la fila.

Con F4 cambias entre ellas.

### Condiciones
- `SUMAR.SI.CONJUNTO` y `CONTAR.SI.CONJUNTO`: el WHERE + SUM de SQL.
- `SI.CONJUNTO`: evita los SI anidados.
- `SI.ERROR`: úsalo solo cuando **sabes** qué error esperas. Si lo pones en todo, escondes problemas reales.

### Ejemplo
```
Buscar la EPS de un paciente:
=BUSCARX(A2; pacientes[id]; pacientes[eps]; "Sin EPS")

Lo mismo en Excel antiguo:
=INDICE(pacientes[eps]; COINCIDIR(A2; pacientes[id]; 0))

Costo de la sede Norte en marzo:
=SUMAR.SI.CONJUNTO(sesiones[costo]; sesiones[sede]; "Norte"; sesiones[mes]; 3)

Clasificar el Kt/V:
=SI.CONJUNTO(B2=""; "Sin dato"; B2<1,2; "Bajo"; B2<1,4; "Adecuado"; VERDADERO; "Alto")

Limpiar un nombre con espacios de más:
=NOMPROPIO(ESPACIOS(A2))
```
Convierte tus rangos en **Tabla** (Ctrl+T): así escribes `sesiones[costo]` en vez de `$F$2:$F$245`, y crece sola.

### Ejercicios

**Ejercicio.** En la fórmula de Kt/V, ¿por qué la condición `B2=""` va de primera?

**Solución.** Porque `SI.CONJUNTO` se detiene en la primera que se cumple, y Excel trata una celda vacía como 0. Sin esa condición, los vacíos saldrían como "Bajo".

**Ejercicio.** Copias `=B2*D1` hacia abajo y da mal desde la segunda fila. D1 tiene la tasa. ¿Cómo se corrige?

**Solución.** Fijando la tasa: `=B2*$D$1`.

**Ejercicio.** BUSCARV devuelve #N/D, pero ves el código en ambas tablas. Da tres causas.

**Solución.** Espacios de más (usa ESPACIOS), un código es texto y el otro número, o caracteres invisibles copiados de una página web (usa LIMPIAR).

### Pasos de hoy
- [ ] Abre `sesiones.csv` y `pacientes.csv` en Excel y conviértelas en Tabla.
- [ ] Haz los 5 ejemplos con esos datos.
- [ ] Resuelve el mismo cruce con BUSCARV y con BUSCARX.

### Rúbrica: lo lograste si puedes decir
- [ ] Uso BUSCARX y explico 2 ventajas concretas sobre BUSCARV
- [ ] Sé cuándo necesito una referencia absoluta con $
- [ ] Escribo un SUMAR.SI.CONJUNTO con 2 o más criterios

### Tarjetas

- **¿Qué tres ventajas tiene BUSCARX sobre BUSCARV?**
  Busca en cualquier dirección, no depende del número de columna y es exacta por defecto.

- **¿Qué significa $A1?**
  Columna fija, fila variable.

- **¿Por qué no usar SI.ERROR en todo?**
  Porque esconde errores reales que deberías ver.

- **BUSCARV da #N/D aunque el código existe. ¿Qué revisas?**
  Espacios, texto contra número y caracteres invisibles.


## 7.2 Tablas dinámicas y Power Pivot

**Por qué importa:** Power Pivot te permite combinar varias tablas dentro de Excel sin fórmulas de búsqueda. Es Power BI en miniatura, y usa el mismo lenguaje DAX que ya viste.

Una **tabla dinámica** es un GROUP BY con el mouse: filas y columnas son los grupos, valores es la agregación.

### Trucos que marcan diferencia
- **Agrupar fechas**: clic derecho, *Agrupar*, por mes y trimestre.
- **Mostrar valores como**: % del total, diferencia con el anterior, acumulado. Sin una sola fórmula.
- **Segmentación de datos**: botones para filtrar; un mismo segmentador puede controlar varias tablas (*Conexiones de informe*).

### El modelo de datos
Al crear la tabla, marca *Agregar estos datos al Modelo de datos*. Así relacionas dos tablas por su clave, como en Power BI, sin BUSCARV.

**Power Pivot** agrega medidas DAX dentro de Excel. Lo que aprendiste en la semana 5 sirve igual aquí.

### ¿Excel o Power BI?
- Pasa a Power BI si: más de un millón de filas, mucha gente lo consulta, se actualiza a diario, o necesitas permisos por persona.
- Quédate en Excel si: es un análisis puntual o el usuario necesita modificar los números.

### Ejemplo
Conteo distinto (algo que la tabla dinámica normal no hace): con el Modelo de datos activo, en *Configuración de campo de valor* aparece al final **Recuento distinto**. O con una medida:
```dax
Pacientes := DISTINCTCOUNT(sesiones[paciente_id])
Costo por paciente := DIVIDE(SUM(sesiones[costo]), [Pacientes])
```

### Ejercicios

**Ejercicio.** Necesitas las sesiones por mes y sede, y qué porcentaje representa cada sede en su mes. ¿Cómo lo armas?

**Solución.** Filas: mes. Columnas: sede. Valores: recuento de id dos veces. En el segundo, *Mostrar valores como, % del total de filas*.

**Ejercicio.** Actualizaste los datos de origen y la tabla dinámica sigue igual. ¿Por qué?

**Solución.** No se actualiza sola: *Datos, Actualizar todo*. Y si agregaste filas fuera del rango original, no las ve; por eso conviene que el origen sea una Tabla (Ctrl+T).

### Pasos de hoy
- [ ] Arma una tabla dinámica con sesiones y máquinas relacionadas en el modelo de datos, sin BUSCARV.
- [ ] Agrega un segmentador de sede que controle dos tablas a la vez.
- [ ] Escribe en qué momento pasarías ese reporte a Power BI.

### Rúbrica: lo lograste si puedes decir
- [ ] Relaciono 2 tablas en el modelo de datos de Excel sin fórmulas de búsqueda
- [ ] Creé al menos una medida DAX dentro de Power Pivot
- [ ] Sé argumentar cuándo Excel deja de ser suficiente

### Tarjetas

- **¿Qué equivale en SQL a una tabla dinámica?**
  Un GROUP BY: filas y columnas son los grupos; valores, la agregación.

- **¿Cómo relacionas dos tablas en Excel sin BUSCARV?**
  Con el Modelo de datos y una relación por clave.

- **¿Cuándo pasas de Excel a Power BI?**
  Muchas filas, muchos usuarios, actualización frecuente o permisos por persona.

- **¿Dónde aparece el "Recuento distinto"?**
  En la configuración del campo de valor, solo si la tabla usa el Modelo de datos.


## 7.3 Power Query como automatización

**Por qué importa:** Power Query reemplaza lo que antes se hacía con macros y VBA: transformas una vez y el proceso queda guardado para repetirlo con un clic. VBA ya es tecnología heredada.

Si cada mes repites los mismos 20 clics, estás haciendo el trabajo de Power Query.

### El caso estrella: toda una carpeta
*Datos, Obtener datos, De un archivo, De una carpeta*. Excel junta todos los archivos con la misma estructura. El mes siguiente pones el archivo nuevo en la carpeta y das *Actualizar*.

### Parámetros
Un valor que cambias en un solo sitio: la ruta de la carpeta, el año. Evita que la consulta se dañe cuando mueves los archivos.

### Funciones propias en M
Si limpias igual varios archivos, conviertes los pasos en función: clic derecho en la consulta, *Crear función*. Es la misma idea que en Python.

### ¿Y las macros de VBA?
Para limpiar y juntar datos, Power Query es mejor: se ve cada paso y no exige habilitar macros. VBA queda para automatizar acciones de Excel, como crear hojas o enviar correos.

### Ejemplo
Una función en M que limpia un texto, para reutilizar:
```m
(texto as nullable text) as nullable text =>
    if texto = null then null
    else Text.Proper(Text.Trim(Text.Clean(texto)))
```
Se usa en *Agregar columna, Invocar función personalizada*.

### Ejercicios

**Ejercicio.** Al juntar los archivos de la carpeta aparece un error: "No se encontró la columna Costo". ¿Qué pudo pasar?

**Solución.** Un archivo tiene un encabezado distinto ("Costos", "COSTO " con espacio). Solución: identificar cuál es y corregir el nombre en origen, o renombrar la columna en la consulta de ejemplo.

**Ejercicio.** Quieres saber de qué archivo vino cada fila. ¿Se puede?

**Solución.** Sí. Al combinar la carpeta, conserva la columna `Source.Name`, que trae el nombre del archivo. De ahí puedes sacar el mes.

### Pasos de hoy
- [ ] Divide `sesiones.csv` en 3 archivos (uno por mes) dentro de una carpeta.
- [ ] Júntalos con Power Query y arma una tabla dinámica encima.
- [ ] Agrega un cuarto archivo, da *Actualizar* y comprueba que entró sin tocar nada más.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo una consulta que se actualiza con datos nuevos sin rehacer pasos
- [ ] Usé al menos un parámetro para hacerla reutilizable
- [ ] Sé explicar por qué Power Query es preferible a una macro de VBA

### Tarjetas

- **¿Cómo juntas 12 archivos iguales sin copiar y pegar?**
  Power Query, Obtener datos, De una carpeta.

- **¿Para qué sirve un parámetro en Power Query?**
  Para cambiar en un solo sitio un valor como la ruta o el año.

- **¿Qué columna dice de qué archivo vino cada fila?**
  Source.Name

- **¿Power Query o VBA para limpiar datos?**
  Power Query: pasos visibles, repetibles y sin macros.


## 7.4 Storytelling con datos: principios

**Por qué importa:** El objetivo de un gráfico es que alguien entienda algo en cinco segundos, no mostrar todos los datos que tienes. Este es el criterio con el que se juzga tu dashboard en una entrevista.

Un gráfico correcto que nadie entiende no sirve. **Contar una historia con datos** es llevar a alguien de un dato a una decisión.

### Antes de abrir la herramienta, responde
1. ¿**Quién** lo va a ver?
2. ¿Qué quiero que **haga** después?
3. ¿Qué **dato** lo convence?

Completa esta frase: *"Quiero que [persona] haga [acción] porque [dato]"*. Si no puedes, todavía no es hora de graficar.

### Quitar el ruido
Borra bordes, fondo, líneas de cuadrícula, 3D, decimales de más y leyendas. Cada elemento que no ayuda, distrae.

### Dirigir la mirada
Pinta todo de gris. Ahora pon color **solo** en lo que importa. El ojo va ahí sin pensar.

### El título es la conclusión
- Débil: *Infecciones por mes*
- Fuerte: *Las infecciones cayeron a la mitad desde el nuevo protocolo*

### Ejemplo
El mismo dato, con y sin intención:
```python
import matplotlib.pyplot as plt
meses = ["Ene","Feb","Mar","Abr","May","Jun"]; inf = [12, 13, 11, 7, 6, 5]
fig, ax = plt.subplots(figsize=(7, 3.4))
ax.bar(meses, inf, color=["#c9cfcc"]*3 + ["#0f6b5c"]*3)
for i, v in enumerate(inf): ax.text(i, v + .3, v, ha="center")
ax.spines[["top","right","left"]].set_visible(False)
ax.set_yticks([])
ax.axvline(2.5, color="#888", ls="--", lw=1)
ax.text(2.6, 13.2, "Nuevo protocolo", color="#555")
ax.set_title("Las infecciones cayeron a la mitad tras el nuevo protocolo", loc="left", weight="bold")
plt.tight_layout(); plt.show()
```

### Ejercicios

**Ejercicio.** Mejora estos títulos: (a) "Ventas 2026"; (b) "Distribución de edad de pacientes"; (c) "Tiempo de espera por sede".

**Solución.** Por ejemplo: (a) "Las ventas crecieron 12% y casi todo vino de Montería"; (b) "Dos de cada tres pacientes tienen más de 60 años"; (c) "En Centro se espera el doble que en Norte".

**Ejercicio.** Completa la frase *"Quiero que... haga... porque..."* para un tablero de tu unidad renal dirigido a la gerencia.

**Solución.** Ejemplo: *"Quiero que la gerente apruebe cambiar las máquinas HD-100 porque tienen el doble de complicaciones que las demás"*. (En los datos de práctica: 18 de 84 contra 9 de 80.)

### Pasos de hoy
- [ ] Ejecuta el ejemplo y cambia los colores: pinta todo igual y mira cómo se pierde el mensaje.
- [ ] Toma un gráfico tuyo viejo y escríbele 3 errores.
- [ ] Rehazlo: menos ruido, un color, título con conclusión.

### Rúbrica: lo lograste si puedes decir
- [ ] Identifiqué 3 errores de diseño concretos en mi propio trabajo anterior
- [ ] Rehíce un gráfico y el mensaje se entiende sin explicación
- [ ] Mis títulos comunican la conclusión, no solo el tema

### Tarjetas

- **¿Qué frase completas antes de hacer un gráfico?**
  "Quiero que [persona] haga [acción] porque [dato]".

- **¿Cómo diriges la mirada en un gráfico?**
  Todo en gris y un solo color en lo importante.

- **¿Cómo debe ser el título de un gráfico?**
  La conclusión, no la etiqueta.

- **¿Qué es el ruido visual?**
  Todo lo que no ayuda a entender: 3D, bordes, cuadrículas, decimales de más.


## 7.5 Rediseño de dashboards

**Por qué importa:** Criticar dashboards ajenos entrena el ojo mucho más rápido que solo hacer los propios, porque no tienes apego a las decisiones.

Hoy entrenas el **ojo crítico**: mirar un tablero y decir qué cambiarías y por qué. En entrevistas de BI a veces te muestran uno y te piden exactamente eso.

### Lista de revisión
| Pregunta | Señal de alarma |
|---|---|
| ¿Cuál es el mensaje? | No lo encuentro en 5 segundos |
| ¿Cuántos visuales hay? | Más de 6 u 8 por página |
| ¿Los colores significan algo? | El mismo color para cosas distintas |
| ¿Se comparan peras con peras? | Escalas o unidades distintas |
| ¿Hay contexto? | Un número solo, sin meta ni periodo anterior |
| ¿Carga rápido? | Más de 5 segundos |

### Un número sin contexto no dice nada
"1.284 sesiones" ¿es bueno o malo? "1.284 sesiones, 8% sobre la meta" sí informa. Cada tarjeta necesita una comparación.

### Criticar bien
Fórmula: **qué veo + qué problema causa + qué propongo**. *"El rojo se usa para una sede y para alertas; el usuario puede creer que esa sede está mal. Propongo dejar el rojo solo para alertas."*

### Ejemplo
Antes y después de una tarjeta:
```
ANTES                 DESPUÉS
┌──────────────┐      ┌───────────────────────────┐
│ Complicación │      │ Complicaciones  14,8%     │
│ 0,14754      │      │ ▲ 2,1 pts sobre la meta   │
└──────────────┘      │ Peor sede: Norte (18,5%)  │
                      └───────────────────────────┘
```

### Ejercicios

**Ejercicio.** Critica este tablero: 12 visuales, fondo oscuro con degradado, tres tortas, cada sede cambia de color en cada gráfico y el título es "Dashboard". Da 3 mejoras con la fórmula.

**Solución.** Por ejemplo:
1. Hay 12 visuales y no se sabe qué mirar; dejaría 4 y pasaría el resto a una página de detalle.
2. Las sedes cambian de color y obligan a releer la leyenda; fijaría un color por sede.
3. El título no dice nada; pondría la conclusión principal.

**Ejercicio.** ¿Qué filtros dejarías visibles en un tablero para gerencia y cuáles no?

**Solución.** Visibles: periodo y sede. Los demás los fijaría o los pasaría a la página de detalle. Cada filtro es una oportunidad de confundirse.

### Pasos de hoy
- [ ] Busca 2 tableros públicos en la galería de Power BI y evalúalos con la lista.
- [ ] Rediseña uno tuyo aplicando lo que encontraste.
- [ ] Guarda captura del antes y del después: es material de portafolio.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo una crítica escrita de 2-3 dashboards ajenos
- [ ] Rediseñé un dashboard propio con los hallazgos
- [ ] Tengo capturas de antes y después que muestran la mejora

### Tarjetas

- **¿Qué le falta a un número solo en una tarjeta?**
  Contexto: meta, periodo anterior o comparación.

- **¿Cuál es la fórmula para criticar un tablero?**
  Qué veo, qué problema causa y qué propongo.

- **¿Cuántos visuales por página como máximo aproximado?**
  Entre 6 y 8.


## 7.6 Práctica integradora

**Por qué importa:** Comparar tu antes y después es la forma más directa de comprobar cuánto avanzaste, y es material para tu portafolio.

Hoy produces un **antes y después**: la prueba más rápida de que sabes comunicar datos.

### Qué hace fuerte este caso
- Se entiende en 5 segundos, incluso sin ser técnico.
- Demuestra criterio, no solo manejo de una herramienta.
- Te da una historia lista para una entrevista.

### Cómo contarlo
Tres frases: **qué problema tenía**, **qué cambié**, **qué se logró**. Si alguien lo usó, dilo. Si es un ejercicio, dilo también: ser honesto da credibilidad.

### Ejemplo
Plantilla para el README o LinkedIn:

> **Problema.** El reporte mensual tenía 9 tablas y nadie sabía qué mirar.
> **Qué cambié.** Automaticé la unión de archivos con Power Query, dejé 3 indicadores con su meta y puse la conclusión en el título.
> **Resultado.** Actualizarlo pasó de cerca de una hora a un clic.

Usa solo números que sean verdad. Si no mediste el tiempo, no lo inventes.

### Pasos de hoy
- [ ] Toma un reporte o gráfico viejo tuyo. Si es del trabajo, usa **datos inventados**: nunca datos reales de pacientes.
- [ ] Rehazlo con Power Query y los principios de la semana.
- [ ] Pon las dos versiones lado a lado y escribe las tres frases.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo la versión antigua y la nueva del mismo reporte
- [ ] Puedo justificar cada cambio con un principio de diseño
- [ ] Tengo escrito el párrafo que explicaría el cambio en una entrevista

### Tarjetas

- **¿Cuáles son las tres frases para contar un rediseño?**
  Qué problema tenía, qué cambié y qué se logró.

- **¿Puedes usar datos reales de pacientes en tu portafolio?**
  No. Datos inventados o públicos.


# Semana 8: Proyecto integrador de BI


## 8.1 Elección y limpieza de datos

**Por qué importa:** Un proyecto ancla mejor tu portafolio si cuenta una historia propia. Además, la limpieza es donde se va el 60-70% del tiempo real de cualquier proyecto de datos.

Esta semana haces **un proyecto completo**, de los datos crudos al tablero publicado. Es la pieza principal de tu portafolio de analista.

### Primero la pregunta
Un buen proyecto empieza con una pregunta que alguien se haría en su trabajo: *"¿Qué pacientes tienen más riesgo de reingresar?"*. Uno flojo empieza con *"voy a analizar este dataset"*.

### Elegir los datos
- Entre 1.000 y 100.000 filas: suficiente para ser real, manejable en tu equipo.
- Con fecha y categorías, para poder comparar.
- De **salud**: es tu ventaja frente a otros candidatos.

Fuentes: Kaggle, y **datos.gov.co**, que tiene datos abiertos de Colombia en español.

### Limpieza en orden
1. Tamaño y tipos. 2. Nulos. 3. Duplicados. 4. Valores imposibles. 5. Texto inconsistente.

Anota **cada decisión y su porqué**. Eso es lo que te van a preguntar.

### Qué hacer con los nulos
- Pocos y al azar: quitar esas filas.
- Número con valores extremos: mediana.
- Que falte ya dice algo (no se tomó el examen): crea una columna que lo indique.

### Ejemplo
Plantilla de revisión inicial. Sirve para cualquier dataset:
```python
import pandas as pd, numpy as np
df = pd.DataFrame({"edad":[64, 71, None, 58, 580, 64], "ciudad":["Montería","monteria ","Cereté","Montería","Lorica","Montería"],
                   "glucosa":[110, 145, 98, None, 120, 110]})
print("Filas y columnas:", df.shape, "| duplicados:", df.duplicated().sum())
print(pd.DataFrame({"tipo":df.dtypes.astype(str), "nulos":df.isna().sum(), "distintos":df.nunique()}))

# valores atípicos con el rango intercuartílico
q1, q3 = df["edad"].quantile([.25, .75])
print("Sospechosos:", df.loc[df["edad"] > q3 + 1.5*(q3-q1), "edad"].tolist())

# texto inconsistente: espacios, mayúsculas y tildes
df["ciudad"] = (df["ciudad"].str.strip().str.lower()
                .str.normalize("NFKD").str.encode("ascii","ignore").str.decode("ascii").str.title())
print(df["ciudad"].value_counts().to_dict())
```
La edad 580 es un error de digitación (seguramente 58), no un caso raro. Decidir eso requiere criterio, no código.

### Pasos de hoy
- [ ] Escribe tu pregunta en una frase. Muéstrala a alguien: ¿le interesaría la respuesta?
- [ ] Elige el dataset y ejecuta la plantilla de revisión.
- [ ] Limpia y guarda `datos_limpios.csv` más un archivo `decisiones.md`.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo escrita la pregunta de negocio que responderá el proyecto
- [ ] Los datos están limpios y sé justificar cada fila que eliminé
- [ ] Tengo un registro de las decisiones de limpieza tomadas

### Tarjetas

- **¿Qué va primero en un proyecto: la pregunta o los datos?**
  La pregunta.

- **¿Con qué imputas un número que tiene valores extremos?**
  Con la mediana, que no se deja arrastrar por ellos.

- **¿Cómo se detectan atípicos con el rango intercuartílico?**
  Valores por debajo de Q1 - 1.5·RIC o por encima de Q3 + 1.5·RIC.


## 8.2 Análisis exploratorio en SQL

**Por qué importa:** Entender los datos con SQL antes de construir el dashboard evita el error más caro: armar un reporte precioso sobre supuestos equivocados.

Hoy **conoces** los datos con SQL y encuentras los 3 hallazgos que sostendrán tu tablero.

### De lo general a lo particular
1. ¿Cuántas filas y qué periodo cubren?
2. ¿Cómo se reparte la variable principal?
3. ¿Cambia por grupo (sede, edad, sexo)?
4. ¿Cambia en el tiempo?
5. ¿Qué me sorprende?

### Un hallazgo, no una descripción
- Descripción: *"El 54% son mujeres"*.
- Hallazgo: *"Las mujeres esperan 12 días más por la misma cita"*. Hay comparación y consecuencia.

> Si algo te parece increíble, desconfía primero: lo más probable es un error en los datos o en la consulta.

### Ejemplo
Cargar tu CSV limpio en SQLite desde Python:
```python
import pandas as pd, sqlite3
df = pd.read_csv("datos_limpios.csv")
con = sqlite3.connect("proyecto.db")
df.to_sql("datos", con, if_exists="replace", index=False)
print(pd.read_sql("SELECT COUNT(*) AS n FROM datos", con))
```
Una consulta de perfil que siempre sirve:
```sql
SELECT COUNT(*) AS filas, MIN(fecha) AS desde, MAX(fecha) AS hasta,
       SUM(ktv IS NULL) AS sin_ktv,
       MIN(ktv) AS minimo, ROUND(AVG(ktv),2) AS media, MAX(ktv) AS maximo
FROM sesiones;
```

### Pasos de hoy
- [ ] Carga los datos en SQLite y haz la consulta de perfil.
- [ ] Escribe 10 consultas siguiendo las 5 preguntas. Usa al menos un JOIN o CTE y una función de ventana.
- [ ] Redacta tus 3 hallazgos en una frase cada uno, con número y comparación.

### Rúbrica: lo lograste si puedes decir
- [ ] Los datos están cargados en una base y consultables
- [ ] Tengo 10 consultas exploratorias documentadas
- [ ] Identifiqué 3 hallazgos que vale la pena mostrar

### Tarjetas

- **¿Qué diferencia un hallazgo de una descripción?**
  El hallazgo compara y tiene una consecuencia.

- **Si un resultado parece increíble, ¿qué haces?**
  Desconfiar: revisar primero los datos y la consulta.


## 8.3 Modelado en Power BI

**Por qué importa:** El modelo es la base invisible. Si está mal armado, el dashboard da números incorrectos o va lentísimo, y eso se descubre cuando ya lo presentaste.

Hoy armas el **modelo** en Power BI. Si queda bien, mañana el tablero sale rápido.

### Lista de verificación
- Tabla de hechos en el centro, dimensiones alrededor.
- Calendario completo y marcado como tabla de fechas.
- Todas las relaciones 1:\* y de dirección única.
- Claves y columnas técnicas **ocultas**.
- Medidas juntas en una tabla llamada `_Medidas`.

### Validar contra SQL
Antes de diseñar nada, compara 3 totales de Power BI con los de SQL. Si no coinciden, no sigas: algo está mal en la limpieza o en las relaciones.

### Si tu dataset es una sola tabla
Es lo normal en Kaggle. En Power Query, duplica la consulta, deja solo las columnas de una categoría, quita duplicados y ya tienes una dimensión.

### Ejemplo
Medida para validar que ninguna fila de hechos quedó sin dimensión:
```dax
Sin Paciente = COUNTROWS(FILTER(sesiones, ISBLANK(RELATED(pacientes[id]))))
```
Debe dar vacío. Si da un número, hay claves en los hechos que no existen en la dimensión.

### Pasos de hoy
- [ ] Construye el modelo y repasa la lista de verificación.
- [ ] Crea las medidas que responden tu pregunta.
- [ ] Compara 3 totales con SQL y anota el resultado.

### Rúbrica: lo lograste si puedes decir
- [ ] El modelo tiene relaciones correctas y tabla de calendario marcada
- [ ] Las medidas DAX dan exactamente los mismos totales que mis consultas SQL
- [ ] Oculté las columnas técnicas que el usuario final no necesita

### Tarjetas

- **¿Qué haces antes de diseñar el tablero?**
  Validar 3 totales del modelo contra SQL.

- **¿Por qué ocultar las claves en el modelo?**
  Porque al usuario no le sirven y puede usarlas mal en un visual.


## 8.4 Dashboard final

**Por qué importa:** Un dashboard se evalúa por si alguien entiende la historia en 30 segundos, no por cuántos gráficos tiene. Ese es el criterio en una entrevista.

Hoy diseñas la página. Empieza **en papel**: 5 minutos con lápiz ahorran una hora moviendo cuadros.

### Orden de trabajo
1. Escribe el **mensaje principal** en una frase. Será el título.
2. Elige 3 o 4 indicadores, cada uno con comparación.
3. Un visual por hallazgo (tienes 3).
4. Máximo 2 o 3 segmentadores.
5. Color de énfasis solo donde importa.

### Después, la prueba
Muéstralo 30 segundos a alguien que no conozca el tema. Anota lo que **dice**, no lo que te gustaría oír.

### Ejemplo
Boceto:
```
┌──────────────────────────────────────────────┐
│ TÍTULO = tu conclusión                       │
├───────────┬───────────┬───────────┬──────────┤
│ KPI 1     │ KPI 2     │ KPI 3     │ Filtros  │
├───────────┴───────────┴──────┬────┴──────────┤
│ Hallazgo 1 (el gráfico       │ Hallazgo 2    │
│ grande que prueba el título) ├───────────────┤
│                              │ Hallazgo 3    │
├──────────────────────────────┴───────────────┤
│ Fuente, fecha de los datos y una limitación  │
└──────────────────────────────────────────────┘
```

### Pasos de hoy
- [ ] Haz el boceto en papel.
- [ ] Construye la página.
- [ ] Prueba de los 30 segundos con 1 o 2 personas y corrige.
- [ ] Exporta a PDF y guarda capturas en buena resolución.

### Rúbrica: lo lograste si puedes decir
- [ ] Una persona sin contexto entiende el mensaje principal en 30 segundos
- [ ] Cada visual responde a una pregunta concreta, ninguno es decorativo
- [ ] Los títulos comunican conclusiones, no solo etiquetas

### Tarjetas

- **¿Qué escribes antes de poner el primer visual?**
  El mensaje principal en una frase.

- **¿Qué va al pie de un tablero serio?**
  Fuente, fecha de los datos y limitaciones.


## 8.5 Documentación

**Por qué importa:** Un proyecto sin README es invisible para un reclutador que lo mira 20 segundos. La documentación no es el cierre del trabajo, es parte del entregable.

Quien contrata mira tu README unos **20 segundos**. En ese tiempo debe saber qué hiciste y qué encontraste.

### Orden que funciona
1. **Título y una frase**: qué pregunta responde.
2. **Captura** del tablero.
3. **Hallazgos**: 3 viñetas con números.
4. **Cómo lo hice**: datos, limpieza, herramientas.
5. **Limitaciones**.
6. **Cómo reproducirlo**.

La mayoría pone primero la instalación y al final los resultados. Hazlo al revés.

### Limitaciones: tu mejor argumento
Decir qué **no** puede concluir tu análisis demuestra madurez. *"Los datos son de una sola clínica, así que no representan al país"*.

### Ejemplo
```markdown
# ¿Qué sedes tienen más complicaciones en hemodiálisis?

Análisis de 244 sesiones (datos simulados) con SQL y Power BI.

![Tablero](img/tablero.png)

## Hallazgos
- Norte tiene 18.5% de sesiones con complicación; Centro, 10.8%.
- Las máquinas HD-100 concentran la mitad de los casos.
- El Kt/V promedio (1.35) supera la meta de 1.2.

## Cómo lo hice
1. Limpieza en pandas ([decisiones](decisiones.md))
2. Exploración en SQL ([consultas](sql/exploracion.sql))
3. Modelo y tablero en Power BI

## Limitaciones
- Son datos simulados: no describen una clínica real.
- No se ajustó por la gravedad de los pacientes.
```

### Pasos de hoy
- [ ] Escribe el README con ese orden.
- [ ] Inserta 2 o 3 capturas.
- [ ] Dáselo a alguien 20 segundos y pregúntale qué hiciste.

### Rúbrica: lo lograste si puedes decir
- [ ] El README explica el proyecto completo sin que yo esté presente
- [ ] Incluye capturas del dashboard y una sección de limitaciones
- [ ] Un lector apurado entiende el valor del proyecto en 20 segundos

### Tarjetas

- **¿Qué va primero en un README de portafolio?**
  La pregunta, la captura y los hallazgos. La instalación, al final.

- **¿Por qué incluir limitaciones?**
  Porque demuestra criterio y da credibilidad.


## 8.6 Publicación

**Por qué importa:** Un proyecto que no está publicado no existe para efectos de portafolio. Publicar en los tres canales multiplica la probabilidad de que alguien lo vea.

Hoy publicas. Un proyecto que nadie ve no cuenta.

### Revisión antes de subir
- ¿Hay datos personales? Revisa también capturas y archivos Excel.
- ¿Hay claves o contraseñas?
- ¿Algún archivo pasa de 50 MB? GitHub avisa desde 50 y rechaza desde 100.
- ¿La licencia de los datos permite publicarlos? Si no, sube solo el enlace.

### Publicación en LinkedIn
- **Primera línea**: el hallazgo, no "Feliz de compartir".
- Cuerpo corto: pregunta, qué hiciste, qué encontraste.
- Una imagen del tablero.
- Cierra con una pregunta real para generar conversación.

### Ejemplo
> Una de cada cinco sesiones en la sede Norte terminó con una complicación. En Centro, una de cada nueve.
>
> Construí un tablero para encontrar por qué. Limpié los datos en Python, los exploré en SQL y los llevé a Power BI. La mitad de los casos venía de un solo modelo de máquina.
>
> (Datos simulados, como ejercicio.) Como enfermero de diálisis, me interesa mucho cómo los datos pueden mejorar la atención. ¿Qué indicador mirarían ustedes primero?

### Pasos de hoy
- [ ] Haz la revisión de seguridad y sube el proyecto a GitHub.
- [ ] Agrega la tarjeta a tu portafolio web.
- [ ] Escribe tu publicación, con tu voz, y publícala.

### Rúbrica: lo lograste si puedes decir
- [ ] El proyecto está en GitHub sin datos sensibles ni archivos innecesarios
- [ ] Aparece en mi sitio de portafolio con enlace funcional
- [ ] Está publicado en LinkedIn con enfoque en el resultado

### Tarjetas

- **¿Qué revisas antes de publicar un repositorio?**
  Datos personales, claves, archivos pesados y licencia de los datos.

- **¿Cómo debe empezar una publicación de LinkedIn sobre un proyecto?**
  Con el hallazgo.


# Semana 9: AWS: fundamentos de nube


## 9.1 Conceptos de nube

**Por qué importa:** El mercado de 2026 trata la experiencia en nube como filtro casi obligatorio. Sin entender el vocabulario base, no puedes ni leer bien una oferta de trabajo.

La **nube** es usar computadores de otro por internet y pagar por lo que gastas, como la luz.

### Por qué importa en bioinformática
Alinear genomas puede pedir 64 GB de memoria durante 5 horas al mes. Comprar ese servidor es caro; alquilarlo 5 horas cuesta pocos dólares.

### Tres niveles de servicio
| Modelo | Tú manejas | Ejemplo |
|---|---|---|
| **IaaS** | sistema operativo y todo lo de encima | EC2 (un servidor vacío) |
| **PaaS** | solo tu código o tus datos | RDS (base de datos lista) |
| **SaaS** | nada, solo lo usas | Gmail, Power BI |

### Responsabilidad compartida
AWS cuida la seguridad **de** la nube (edificios, equipos). Tú cuidas la seguridad **en** la nube (tus datos, permisos y claves). Si dejas una carpeta pública por error, es tu responsabilidad.

### Región y zona
- **Región**: una ubicación geográfica (Virginia, São Paulo).
- **Zona de disponibilidad**: uno o más centros de datos separados dentro de la región. Usar dos protege si una falla.

La región afecta precio, velocidad y **leyes** sobre los datos.

### Ejemplo
La misma idea con comida:
```
Cocinar en casa      → servidor propio (compras todo)
Alquilar una cocina  → IaaS  (pones ingredientes y cocinas)
Caja con ingredientes→ PaaS  (solo cocinas)
Restaurante          → SaaS  (solo comes)
```

### Ejercicios

**Ejercicio.** Clasifica: Google Drive, una máquina virtual con Ubuntu, una base PostgreSQL administrada.

**Solución.** SaaS, IaaS, PaaS.

**Ejercicio.** Alguien robó datos porque el bucket era público. ¿De quién es la responsabilidad, según el modelo compartido?

**Solución.** Del cliente. La configuración de permisos es seguridad **en** la nube.

**Ejercicio.** Una clínica colombiana quiere guardar historias clínicas en la nube. ¿Qué preguntas haces antes de elegir la región?

**Solución.** ¿La ley permite sacar los datos del país y en qué condiciones? ¿Los pacientes autorizaron? ¿Qué región da menor demora y costo? ¿Está cifrado y quién tiene acceso?

### Pasos de hoy
- [ ] Haz los módulos de introducción de Cloud Practitioner Essentials en español.
- [ ] Decide si creas cuenta. **Pide tarjeta**. Lee qué incluye hoy el plan gratuito, porque sus condiciones cambian. Si prefieres no hacerlo, sigue el curso sin cuenta: el examen no la exige.
- [ ] Resuelve los ejercicios.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico IaaS, PaaS y SaaS con un ejemplo propio
- [ ] Explico el modelo de responsabilidad compartida
- [ ] Sé qué son una región y una zona de disponibilidad

### Tarjetas

- **¿Qué diferencia hay entre IaaS, PaaS y SaaS?**
  IaaS te da infraestructura (servidor), PaaS una plataforma lista (base administrada) y SaaS un programa terminado.

- **¿Qué es la responsabilidad compartida?**
  AWS protege la nube (equipos); el cliente protege lo que pone en ella (datos, permisos).

- **¿Qué es una zona de disponibilidad?**
  Uno o más centros de datos separados dentro de una región.

- **¿Qué afecta la elección de región?**
  Precio, velocidad y leyes sobre los datos.


## 9.2 IAM: identidad y permisos

**Por qué importa:** IAM controla quién puede hacer qué. Es lo primero que configura cualquier empresa, y usar la cuenta root para trabajar diario es la mala práctica de seguridad más común entre principiantes.

**IAM** es el portero de AWS: decide **quién** puede hacer **qué** sobre **cuál** recurso.

### Las cuatro piezas
- **Usuario**: una persona o programa con credenciales.
- **Grupo**: varios usuarios con los mismos permisos.
- **Rol**: permisos temporales que alguien o algo **asume**. No tiene contraseña.
- **Política**: el documento JSON con lo permitido.

### Reglas de oro
1. La cuenta **raíz** (con la que te registraste) casi no se usa. Actívale MFA y guárdala.
2. **Menor privilegio**: da solo lo necesario.
3. Un servicio que usa otro servicio lleva un **rol**, nunca claves escritas en el código.
4. Las claves de acceso jamás van a GitHub.

### Cómo decide
Todo está negado por defecto. Un `Allow` abre. Un `Deny` explícito **siempre gana**, aunque haya diez Allow.

### Ejemplo
Política: puede leer un bucket específico y nada más.
```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:GetObject", "s3:ListBucket"],
    "Resource": [
      "arn:aws:s3:::mi-proyecto-genomica",
      "arn:aws:s3:::mi-proyecto-genomica/*"
    ]
  }]
}
```
Se lee: *permitir* (Effect) *leer y listar* (Action) *en este bucket y su contenido* (Resource). Van dos líneas porque listar es una acción sobre el bucket y leer es sobre los objetos.

### Ejercicios

**Ejercicio.** Un usuario tiene una política que permite borrar en S3 y otra que lo niega. ¿Puede borrar?

**Solución.** No. Un Deny explícito siempre gana.

**Ejercicio.** Un script en EC2 debe leer archivos de S3. ¿Creas una clave y la pones en el script?

**Solución.** No. Se crea un **rol** con permiso de lectura y se asigna a la instancia. AWS entrega credenciales temporales solas.

**Ejercicio.** ¿Qué problema tiene una política con `"Action": "*"` y `"Resource": "*"`?

**Solución.** Da permiso para todo sobre todo. Si roban esa credencial, pierdes la cuenta completa. Rompe el menor privilegio.

### Pasos de hoy
- [ ] Estudia el tema de seguridad e identidad del curso.
- [ ] Si tienes cuenta: activa MFA en la raíz y crea un usuario para trabajar.
- [ ] Escribe en papel una política que permita solo **subir** archivos a un bucket (acción `s3:PutObject`).

### Rúbrica: lo lograste si puedes decir
- [ ] Trabajo con un usuario IAM, no con root, y tiene MFA activo
- [ ] Leo una política JSON e identifico qué permite
- [ ] Explico el principio de menor privilegio con un ejemplo

### Tarjetas

- **¿Qué diferencia hay entre usuario y rol en IAM?**
  El usuario tiene credenciales propias; el rol da permisos temporales que se asumen.

- **Si hay un Allow y un Deny para lo mismo, ¿qué pasa?**
  Gana el Deny.

- **¿Qué es el principio de menor privilegio?**
  Dar solo los permisos necesarios para la tarea.

- **¿Cómo accede una instancia EC2 a S3 de forma segura?**
  Con un rol asignado a la instancia, sin claves en el código.

- **¿Para qué se usa la cuenta raíz?**
  Casi para nada: tareas excepcionales de la cuenta. Con MFA activado.


## 9.3 S3: almacenamiento de objetos

**Por qué importa:** S3 es donde casi todo pipeline de datos guarda archivos crudos y resultados. En bioinformática es donde viven los FASTQ y BAM que no caben en tu disco.

**S3** guarda archivos en la nube. Es el servicio más usado, y donde viven los datos genómicos.

- **Bucket**: el contenedor. Su nombre es único **en todo el mundo**.
- **Objeto**: el archivo más sus metadatos. Hasta 50 TB cada uno (hasta 2025 el límite era 5 TB, y verás ese dato en material viejo).
- **Clave**: el nombre completo (`raw/muestra1_R1.fastq.gz`). Las "carpetas" son solo parte del nombre.

### Clases: pagas según cuánto lo uses
| Clase | Para |
|---|---|
| Standard | uso frecuente |
| Standard-IA | poco uso, pero acceso inmediato |
| Glacier (varias) | archivo; recuperar puede tardar de milisegundos a horas |

Una **regla de ciclo de vida** los mueve sola: *a los 90 días, los FASTQ pasan a Glacier*.

### Protección
- **Bloqueo de acceso público**: viene activado. No lo apagues.
- **Versionado**: guarda versiones anteriores; te salva de un borrado accidental, pero ocupa (y cuesta) más.
- **Cifrado**: en reposo viene activado por defecto.

### Ejemplo
```bash
aws s3 mb s3://mi-proyecto-genomica-2026          # crear bucket
aws s3 cp muestra_R1.fastq.gz s3://mi-proyecto-genomica-2026/raw/
aws s3 sync resultados/ s3://mi-proyecto-genomica-2026/results/
aws s3 ls s3://mi-proyecto-genomica-2026/ --recursive --human-readable
```
`sync` sube solo lo nuevo o modificado: ideal para no repetir cargas de gigas.

### Ejercicios

**Ejercicio.** Tienes 2 TB de FASTQ ya analizados. Por norma se guardan 5 años, pero casi nunca se abren. ¿Qué clase?

**Solución.** Glacier Deep Archive: la más barata. Recuperar tarda horas, lo que no importa si casi nunca se abren.

**Ejercicio.** Borraste un archivo por error y el bucket tenía versionado. ¿Se perdió?

**Solución.** No. Con versionado, borrar pone una *marca de borrado*. Quitas la marca y el archivo vuelve.

**Ejercicio.** ¿Por qué `aws s3 cp` puede costarte dinero al **bajar** archivos y no al subirlos?

**Solución.** AWS cobra la salida de datos hacia internet, no la entrada. Bajar terabytes a tu computador puede costar más que guardarlos.

### Pasos de hoy
- [ ] Estudia el módulo de almacenamiento del curso.
- [ ] Con cuenta: crea un bucket, sube un archivo, activa versionado, sobrescríbelo y recupera la versión anterior.
- [ ] Verifica que el bloqueo de acceso público esté activo.

### Rúbrica: lo lograste si puedes decir
- [ ] Creé un bucket y subí/descargué archivos correctamente
- [ ] Verifiqué que mi bucket no está expuesto públicamente
- [ ] Sé nombrar 2 clases de almacenamiento y cuándo usar cada una

### Tarjetas

- **¿Qué es un bucket?**
  El contenedor de objetos en S3, con nombre único en el mundo.

- **¿Qué clase de S3 usas para archivar por años?**
  Glacier (Deep Archive es la más barata).

- **¿Qué hace el versionado en S3?**
  Conserva versiones anteriores y permite recuperar lo borrado o sobrescrito.

- **¿AWS cobra por subir o por bajar datos?**
  Por la salida hacia internet (bajar).

- **¿Qué diferencia hay entre aws s3 cp y sync?**
  cp copia lo que indicas; sync sube solo lo nuevo o modificado.


## 9.4 EC2: cómputo

**Por qué importa:** EC2 es una máquina virtual en la nube: la unidad básica de cómputo. En bioinformática es donde corres un pipeline que tu laptop no aguanta.

**EC2** es alquilar un computador. Eliges cuánta CPU y memoria, lo usas y lo apagas.

### Piezas
- **AMI**: la imagen con la que arranca (Ubuntu, por ejemplo).
- **Tipo**: el tamaño. La letra indica la familia: `t` económicas, `c` cómputo, `r` memoria, `g`/`p` con GPU.
- **EBS**: el disco. Sigue existiendo aunque apagues.
- **Grupo de seguridad**: el cortafuegos. Dice qué puertos se abren y para quién.
- **Par de claves**: tu llave para entrar por SSH.

### Estados y qué pagas
| Estado | Cómputo | Disco |
|---|---|---|
| En ejecución | sí | sí |
| Detenida | no | **sí** |
| Terminada | no | no (se borra) |

### Formas de pagar
- **Bajo demanda**: sin compromiso.
- **Ahorro o reservada**: compromiso de 1 o 3 años, bastante más barata.
- **Spot**: capacidad sobrante, hasta 90% menos, pero AWS te la puede quitar con 2 minutos de aviso. Perfecta para pipelines que saben reanudar, como Nextflow.

### Ejemplo
```bash
chmod 400 mi-llave.pem                       # la llave debe ser privada
ssh -i mi-llave.pem ubuntu@IP_DE_LA_INSTANCIA
```
Grupo de seguridad correcto para SSH: puerto **22**, origen **Mi IP**. Si pones `0.0.0.0/0`, todo internet puede intentar entrar.

### Ejercicios

**Ejercicio.** Alinear con STAR contra el genoma humano pide unos 32 GB de memoria. ¿Familia `c` o `r`?

**Solución.** `r`, optimizada para memoria. (STAR carga el índice completo en RAM.)

**Ejercicio.** Detuviste la instancia hace un mes y te siguen cobrando. ¿Por qué?

**Solución.** Por el disco EBS, que sigue guardado. Si ya no la necesitas, hay que **terminarla** y revisar que no queden discos sueltos.

**Ejercicio.** ¿Usarías spot para la base de datos de una clínica?

**Solución.** No: la pueden interrumpir en cualquier momento. Spot es para trabajos que se pueden pausar y reanudar.

### Pasos de hoy
- [ ] Estudia el módulo de cómputo del curso.
- [ ] Con cuenta: lanza la instancia gratuita, conéctate por SSH, ejecuta `free -h` y `df -h`, y **termínala**.
- [ ] Revisa la facturación al día siguiente.

### Rúbrica: lo lograste si puedes decir
- [ ] Lancé una instancia EC2 y me conecté por SSH
- [ ] Entiendo qué hace un grupo de seguridad
- [ ] Terminé la instancia y verifiqué que no genera cobros

### Tarjetas

- **¿Qué sigues pagando con una instancia EC2 detenida?**
  El disco EBS.

- **¿Qué es una instancia spot?**
  Capacidad sobrante muy barata que AWS puede retirar con 2 minutos de aviso.

- **¿Qué es un grupo de seguridad?**
  El cortafuegos de la instancia: qué puertos se abren y para quién.

- **¿Qué familia de EC2 eliges para mucha memoria?**
  La r.

- **¿Qué origen pones para el puerto 22?**
  Tu IP, nunca 0.0.0.0/0.


## 9.5 Bases de datos en AWS

**Por qué importa:** RDS, Redshift y S3 se confunden mucho al inicio. Saber cuál usar para qué es una pregunta directa de entrevista y de examen de certificación.

Una distinción ordena todas las bases de datos:

- **OLTP** (operación): muchas operaciones pequeñas y rápidas. *Registrar una cita.* Guarda por filas.
- **OLAP** (análisis): pocas consultas enormes. *Costo por EPS en 5 años.* Guarda por columnas.

### Quién es quién en AWS
| Servicio | Qué es | Cuándo |
|---|---|---|
| **RDS** / Aurora | SQL administrado | OLTP: la app de la clínica |
| **Redshift** | almacén de datos | OLAP: historia completa |
| **DynamoDB** | NoSQL clave-valor | millones de lecturas rápidas |
| **S3 + Athena** | SQL sobre archivos | análisis ocasional, sin servidor |
| **Glue** | catálogo y ETL | mover y transformar |

### Data lake o data warehouse
- **Lago**: guardas todo crudo en S3 y decides después.
- **Almacén**: datos ya limpios y modelados, listos para informes.

Muchas empresas usan los dos: crudo en S3, limpio en Redshift.

### Ejemplo
Athena cobra por dato leído. El formato cambia todo:
```
10 GB en CSV                       → lee 10 GB
los mismos datos en Parquet,
pidiendo 2 de 20 columnas          → lee cerca de 0,3 GB
```
**Parquet** guarda por columnas y comprime. Regla práctica: para analizar, Parquet en vez de CSV.

### Ejercicios

**Ejercicio.** ¿RDS, Redshift, DynamoDB o Athena? (a) sistema de citas; (b) informe anual sobre 8 años de historia, todos los días; (c) consultar una vez al mes unos logs en S3; (d) sesiones de usuarios de una app con millones de accesos.

**Solución.** (a) RDS, (b) Redshift, (c) Athena, (d) DynamoDB.

**Ejercicio.** ¿Por qué no correr los informes pesados directamente en la base de la aplicación?

**Solución.** Porque compiten por los recursos y vuelven lenta la operación diaria. Se copian los datos a un almacén aparte o a una réplica de lectura.

### Pasos de hoy
- [ ] Estudia el módulo de bases de datos y análisis.
- [ ] Escribe un cuadro propio: dónde guardarías FASTQ, tabla de conteos y metadatos de muestras.
- [ ] Explica OLTP y OLAP en voz alta con ejemplos de una clínica.

### Rúbrica: lo lograste si puedes decir
- [ ] Elijo justificadamente entre RDS, Redshift y S3 para un caso dado
- [ ] Explico la diferencia entre OLTP y OLAP
- [ ] Sé qué hace Athena y por qué es útil sobre un data lake

### Tarjetas

- **¿Qué diferencia hay entre OLTP y OLAP?**
  OLTP: muchas operaciones pequeñas del día a día. OLAP: pocas consultas grandes de análisis.

- **¿Qué servicio de AWS es un almacén de datos?**
  Redshift.

- **¿Qué hace Athena?**
  Consultas SQL directamente sobre archivos en S3, sin servidor.

- **¿Por qué Parquet es mejor que CSV para analizar?**
  Guarda por columnas y comprime: se leen solo las columnas necesarias.

- **¿Qué diferencia hay entre lago y almacén de datos?**
  El lago guarda todo crudo; el almacén, datos limpios y modelados.


## 9.6 Práctica: tus datos en la nube

**Por qué importa:** Nada fija el concepto como hacerlo una vez con tus propios datos. Además te deja documentación que puedes mostrar.

Hoy organizas un proyecto genómico en la nube como lo haría un equipo real.

### Estructura
```
s3://mi-proyecto/
  raw/          intocable, tal como llegó
  processed/    archivos intermedios (se pueden recalcular)
  results/      tablas y figuras finales
  metadata/     qué es cada muestra
```
**Nunca modifiques `raw/`.** Si te equivocas, desde ahí reconstruyes todo.

### Nombres que no dan problemas
- Sin espacios, tildes ni ñ.
- Fecha en formato `2026-03-15`: así se ordena sola.
- `proyecto_muestra_condicion_R1.fastq.gz`

### Comprobar que llegó bien
Una suma de verificación (`md5sum`) es la huella digital del archivo. Si cambia una letra, cambia la huella. Los secuenciadores la entregan justo para eso.

### Ejemplo
```bash
aws configure                       # pide clave, región y formato
md5sum *.fastq.gz > checksums.md5   # antes de subir
aws s3 sync raw/ s3://mi-proyecto/raw/
# en el destino, después de bajar:
md5sum -c checksums.md5             # debe decir OK en cada archivo
```
Costo aproximado de guardar 100 GB en Standard: 100 × 0.023 USD = **2.3 USD al mes**. Confirma el precio de tu región en la calculadora de AWS.

### Pasos de hoy
- [ ] Diseña la estructura para uno de tus proyectos y renombra los archivos con el patrón.
- [ ] Con cuenta: instala AWS CLI y súbelo con sync. Sin cuenta: haz la misma estructura en local con `checksums.md5`.
- [ ] Escribe `ARQUITECTURA.md` con el diagrama y el costo mensual estimado.
- [ ] **Borra lo que no uses** en AWS al terminar.

### Rúbrica: lo lograste si puedes decir
- [ ] Subí datos a S3 usando la CLI, no solo la consola web
- [ ] La estructura de carpetas del bucket es clara y justificable
- [ ] Tengo un documento con el paso a paso y el costo estimado

### Tarjetas

- **¿Qué regla se aplica a la carpeta raw/?**
  Nunca se modifica: desde ahí se reconstruye todo.

- **¿Para qué sirve md5sum?**
  Para comprobar que un archivo llegó idéntico, comparando su huella.

- **¿Qué formato de fecha se usa en nombres de archivo?**
  AAAA-MM-DD, porque se ordena solo.


# Semana 10: AWS para datos + certificación


## 10.1 AWS Glue: ETL

**Por qué importa:** Glue es el pegante de un pipeline de datos en AWS. Aparece explícitamente en ofertas colombianas de analítica, como la de Comfama que revisamos.

**ETL** es extraer, transformar y cargar: sacar datos de un origen, limpiarlos y dejarlos donde se analizan. **ELT** carga primero y transforma después, dentro del almacén, que hoy es potente y barato.

### AWS Glue tiene tres partes
- **Catálogo**: una lista de qué tablas hay, dónde están y qué columnas tienen.
- **Rastreador** (*crawler*): recorre S3, adivina la estructura y llena el catálogo.
- **Trabajo** (*job*): el código que transforma. Corre sobre Spark, que reparte el trabajo entre varias máquinas.

### ¿Cuándo NO usar Glue?
Si tus datos caben en un computador (hasta unas decenas de GB), un script de pandas es más simple, rápido y barato. Spark tiene un costo de arranque que solo se justifica con volumen.

> Elegir la herramienta sencilla es una señal de experiencia, no de falta de ella.

### Ejemplo
Un ETL pequeño y completo, sin Glue:
```python
import pandas as pd, io
# E: extraer (aquí, un texto; en la vida real, un archivo o una API)
crudo = io.StringIO("id,fecha,ktv\n1,2026-01-05,1.25\n2,2026-01-07,\n2,2026-01-07,\n3,2026-13-40,1.41\n")
df = pd.read_csv(crudo)
n0 = len(df)
# T: transformar, contando lo que se pierde
df = df.drop_duplicates()
df["fecha"] = pd.to_datetime(df["fecha"], errors="coerce")
malas = df[df["fecha"].isna()]
df = df.dropna(subset=["fecha"])
# L: cargar (Parquet en la vida real; aquí solo mostramos)
print(df)
print(f"Entraron {n0}, salieron {len(df)}, fechas inválidas: {len(malas)}")
```
Un buen ETL **reporta** cuántas filas entraron, salieron y se rechazaron.

### Ejercicios

**Ejercicio.** ¿Glue o un script? (a) 300 MB diarios de una clínica; (b) 5 TB diarios de sensores; (c) unir 12 archivos de Excel.

**Solución.** (a) script, (b) Glue o Spark, (c) script o Power Query.

**Ejercicio.** Ayer entraron 10.000 filas y hoy 120. El proceso terminó "sin errores". ¿Qué le falta?

**Solución.** Validaciones: comparar el volumen con los días anteriores y avisar si cae mucho. Que no falle no significa que esté bien.

### Pasos de hoy
- [ ] Estudia el tema de Glue y analítica.
- [ ] Dibuja un flujo: secuenciador, S3, procesamiento, tabla de conteos, informe. Marca dónde Glue aporta y dónde no.
- [ ] Escribe un script ETL corto con conteo de filas.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico qué es ETL y en qué se diferencia de ELT
- [ ] Tengo diagramado un flujo con Glue aplicado a mis datos
- [ ] Sé argumentar cuándo Glue es excesivo para un caso pequeño

### Tarjetas

- **¿Qué diferencia hay entre ETL y ELT?**
  ETL transforma antes de cargar; ELT carga crudo y transforma dentro del almacén.

- **¿Qué hace un crawler de Glue?**
  Recorre los datos en S3, detecta la estructura y la registra en el catálogo.

- **¿Cuándo no conviene Spark o Glue?**
  Cuando los datos caben en un solo computador.

- **¿Qué debe reportar un buen ETL?**
  Cuántas filas entraron, salieron y se rechazaron.


## 10.2 AWS Lambda

**Por qué importa:** Lambda corre código sin mantener un servidor prendido. Es la base de la automatización moderna: 'cuando llegue un archivo nuevo, procésalo'.

**Lambda** ejecuta tu código cuando ocurre algo, sin que tengas un servidor encendido. A eso se le llama *serverless*: hay servidores, pero no los manejas tú.

### Cómo funciona
1. Subes una función.
2. Defines un **disparador**: un archivo nuevo en S3, una petición web, una hora.
3. Pagas solo por las veces que corre y lo que dura.

### Límites que debes saber
- Máximo **15 minutos** por ejecución.
- Hasta 10 GB de memoria.
- No guarda nada entre ejecuciones: lo que quieras conservar va a S3 o a una base.

Por eso sirve para tareas cortas (validar un archivo, enviar un aviso) y no para alinear un genoma.

### Arranque en frío
Si llevaba rato sin usarse, la primera llamada tarda un poco más mientras AWS prepara el entorno.

### Ejemplo
Se activa al subir un archivo a S3 y revisa que el nombre cumpla el patrón. Puedes probarla aquí con un evento simulado:
```python
import re
def lambda_handler(event, context):
    registro = event["Records"][0]["s3"]
    bucket, clave = registro["bucket"]["name"], registro["object"]["key"]
    valido = bool(re.search(r"_R[12]\.fastq\.gz$", clave))
    print(f"{bucket}/{clave} ->", "válido" if valido else "RECHAZADO")
    return {"statusCode": 200, "valido": valido}

def evento(clave):
    return {"Records":[{"s3":{"bucket":{"name":"mi-proyecto"},"object":{"key":clave}}}]}

lambda_handler(evento("raw/muestra1_R1.fastq.gz"), None)
lambda_handler(evento("raw/muestra1.txt"), None)
```

### Ejercicios

**Ejercicio.** ¿Sirve Lambda para...? (a) avisar por correo cuando llega un archivo; (b) un alineamiento de 3 horas; (c) convertir una imagen a miniatura.

**Solución.** (a) sí, (b) no (límite de 15 minutos; usa AWS Batch o EC2), (c) sí.

**Ejercicio.** Tu función escribe su resultado en el **mismo** bucket que la activa. ¿Qué puede pasar?

**Solución.** Un ciclo infinito: cada archivo que escribe la vuelve a activar, y eso cuesta. Se usa otro bucket u otro prefijo.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y cámbialo para que acepte también `.fasta`.
- [ ] Con cuenta: crea la función en la consola y pruébala con un evento de prueba.
- [ ] Resuelve los ejercicios.

### Rúbrica: lo lograste si puedes decir
- [ ] Creé y ejecuté una función Lambda con éxito
- [ ] Entiendo el modelo de costos por invocación
- [ ] Sé nombrar 2 límites de Lambda que podrían afectarme

### Tarjetas

- **¿Cuánto puede durar como máximo una ejecución de Lambda?**
  15 minutos.

- **¿Qué significa serverless?**
  Que no administras servidores: pagas por ejecución.

- **¿Qué es un disparador en Lambda?**
  El evento que ejecuta la función: un archivo nuevo, una petición, un horario.

- **¿Qué riesgo hay si la función escribe en el bucket que la activa?**
  Un ciclo infinito de ejecuciones.


## 10.3 Seguridad y costos

**Por qué importa:** Los costos son tema recurrente en el examen de certificación, y una factura sorpresa es el peor recuerdo que te puede dejar la nube.

El **Well-Architected Framework** es la lista de AWS para saber si algo está bien construido. Tiene 6 pilares, y el examen los pregunta:

1. **Excelencia operativa**: automatizar y mejorar.
2. **Seguridad**: permisos, cifrado, registros.
3. **Fiabilidad**: recuperarse de fallas.
4. **Eficiencia de rendimiento**: usar el recurso adecuado.
5. **Optimización de costos**: no pagar de más.
6. **Sostenibilidad**: menor impacto ambiental.

### Servicios de seguridad que debes reconocer
- **CloudTrail**: quién hizo qué y cuándo (auditoría).
- **CloudWatch**: métricas, registros y alarmas.
- **KMS**: maneja las claves de cifrado.
- **GuardDuty**: detecta amenazas.
- **Shield**: protege de ataques de denegación de servicio. **WAF**: filtra tráfico web malicioso.

### Controlar el gasto
- **Budgets**: te avisa cuando te acercas a un límite.
- **Cost Explorer**: muestra en qué se fue el dinero.
- **Etiquetas**: marcan a qué proyecto pertenece cada recurso.

> Budgets **avisa**, no detiene. Lo que dejaste encendido sigue cobrando.

### Ejemplo
Estimar antes de crear. Los precios son de referencia y cambian por región:
```python
# S3 Standard + Lambda, por mes
gb, precio_gb = 100, 0.023
invoc, seg, mem_gb = 50_000, 2, 0.5
s3  = gb * precio_gb
lam = invoc/1e6*0.20 + invoc*seg*mem_gb*0.0000166667
print(f"S3: {s3:.2f} USD   Lambda: {lam:.2f} USD   Total: {s3+lam:.2f} USD")

# Una instancia de 0.25 USD/hora olvidada encendida
print("Instancia olvidada un mes:", round(0.25*24*30, 2), "USD")
```

### Ejercicios

**Ejercicio.** ¿CloudTrail o CloudWatch? (a) "¿quién borró el bucket?"; (b) "avísame si la CPU pasa de 80%".

**Solución.** (a) CloudTrail, (b) CloudWatch.

**Ejercicio.** ¿Qué pilar se refuerza al poner la base de datos en dos zonas de disponibilidad?

**Solución.** Fiabilidad.

### Pasos de hoy
- [ ] Estudia el módulo de seguridad y el de precios.
- [ ] Estima tu proyecto en la calculadora oficial (calculator.aws): no requiere cuenta.
- [ ] Con cuenta: crea un presupuesto de 5 USD con aviso al 50% y al 80%.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo configurada una alerta de facturación en mi cuenta
- [ ] Estimé el costo mensual real de mi arquitectura
- [ ] Nombro los pilares del Well-Architected Framework

### Tarjetas

- **¿Cuáles son los 6 pilares del Well-Architected?**
  Excelencia operativa, seguridad, fiabilidad, eficiencia de rendimiento, optimización de costos y sostenibilidad.

- **¿Qué diferencia hay entre CloudTrail y CloudWatch?**
  CloudTrail registra quién hizo qué; CloudWatch vigila métricas y alarmas.

- **¿AWS Budgets detiene los recursos al llegar al límite?**
  Por defecto, no: solo avisa.

- **¿Qué servicio maneja claves de cifrado?**
  KMS.


## 10.4 Repaso general

**Por qué importa:** Antes del simulacro conviene identificar huecos reales y no repasar de forma pareja lo que ya dominas.

Examen **CLF-C02**, *AWS Certified Cloud Practitioner*:

| Dominio | Peso |
|---|---|
| 1. Conceptos de la nube | 24% |
| 2. Seguridad y cumplimiento | 30% |
| 3. Tecnología y servicios | 34% |
| 4. Facturación, precios y soporte | 12% |

Son **65 preguntas en 90 minutos**, se aprueba con **700 de 1000** y cuesta **100 USD**. Se puede presentar en español.

### Cómo estudiar los servicios
El examen no pide configurar nada: pide **reconocer** qué servicio resuelve cada situación. Haz fichas con una línea por servicio.

### Palabras que delatan la respuesta
| Si dice... | Piensa en... |
|---|---|
| "sin administrar servidores" | Lambda, Fargate |
| "desacoplar componentes" | SQS |
| "entregar contenido rápido en el mundo" | CloudFront |
| "muchos petabytes sin buena conexión" | familia Snow |
| "auditar llamadas" | CloudTrail |
| "nombres de dominio" | Route 53 |
| "red privada" | VPC |

### Ejemplo
Más servicios que suelen salir, en una línea:

- **Auto Scaling**: agrega o quita instancias según la demanda.
- **Elastic Load Balancing**: reparte el tráfico entre instancias.
- **SNS**: envía notificaciones. **SQS**: guarda mensajes en cola.
- **CloudFormation**: crea infraestructura desde un archivo.
- **Trusted Advisor**: recomienda mejoras de costo y seguridad.
- **Organizations**: maneja varias cuentas y una sola factura.
- **SageMaker**: entrenar y desplegar modelos. **Batch**: trabajos grandes por lotes.

### Ejercicios

**Ejercicio.** Un pipeline genómico debe correr cientos de tareas de 2 horas y apagarse al terminar. ¿Lambda, Batch o EC2 fija?

**Solución.** AWS Batch: lanza las máquinas necesarias, corre la cola y las apaga. Nextflow tiene integración directa con él.

**Ejercicio.** "Las imágenes de la web cargan lento en Asia y el servidor está en Virginia". ¿Qué servicio?

**Solución.** CloudFront: guarda copias cerca del usuario.

**Ejercicio.** "Recibir recomendaciones para ahorrar y cerrar huecos de seguridad". ¿Qué servicio?

**Solución.** Trusted Advisor.

### Pasos de hoy
- [ ] Haz el semáforo (verde, amarillo, rojo) con la guía oficial CLF-C02.
- [ ] Estudia 3 temas rojos, empezando por los dominios 2 y 3 (64% del examen).
- [ ] Crea tus fichas de servicios.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo mi autoevaluación por dominio del examen
- [ ] Reconozco los servicios principales de AWS y qué hace cada uno
- [ ] Repasé a fondo mis 3 temas más flojos

### Tarjetas

- **¿Cuáles son los dos dominios que más pesan en CLF-C02?**
  Tecnología y servicios (34%) y seguridad (30%).

- **"Desacoplar componentes": ¿qué servicio?**
  SQS (cola de mensajes).

- **¿Qué hace CloudFront?**
  Entrega contenido rápido desde copias cercanas al usuario.

- **¿Qué servicio recomienda mejoras de costo y seguridad?**
  Trusted Advisor.

- **¿Qué servicio usas para cientos de tareas largas por lotes?**
  AWS Batch.


## 10.5 Simulacro de examen

**Por qué importa:** Un simulacro te dice exactamente qué falta. Es más eficiente que seguir consumiendo teoría sin medir tu nivel real.

Simulacro completo: 65 preguntas, 90 minutos. Son unos **80 segundos por pregunta**.

### Estrategia
- Hay preguntas de **una** respuesta y otras que piden **dos o más**: el enunciado lo dice.
- No restan puntos por error: **nunca dejes una en blanco**.
- Subraya la condición: *más económico*, *menor esfuerzo*, *más seguro*. Cambia la respuesta correcta.
- Ante la duda, suele ganar el servicio **administrado por AWS**.

### Al terminar
Cuenta los errores **por dominio** y multiplícalos por su peso. Fallar 3 en seguridad duele más que 3 en facturación.

### Ejemplo
| Dominio | Peso | Mis aciertos | ¿Repasar? |
|---|---|---|---|
| Conceptos | 24% | 13 de 16 | no |
| Seguridad | 30% | 11 de 19 | **sí, primero** |
| Tecnología | 34% | 16 de 22 | sí |
| Facturación | 12% | 6 de 8 | no |

### Pasos de hoy
- [ ] Haz el conjunto de preguntas de práctica **oficial y gratuito** en AWS Skill Builder. Está en el plan de preparación del CLF-C02.
- [ ] Llena la tabla de aciertos por dominio.
- [ ] Estudia hoy mismo el dominio más débil.
- [ ] Evita los sitios que venden "preguntas reales del examen": violan las reglas y pueden anular tu certificación.

### Rúbrica: lo lograste si puedes decir
- [ ] Completé un simulacro cronometrado
- [ ] Entiendo el porqué de cada respuesta que fallé
- [ ] Sé en qué dominio del examen estoy más débil

### Tarjetas

- **¿Conviene dejar preguntas en blanco en CLF-C02?**
  No: los errores no restan puntos.

- **¿Por qué evitar los sitios con "preguntas reales"?**
  Violan el acuerdo del examen y pueden anular tu certificación.


## 10.6 Agenda tu certificación (no la presentes hoy)

**Por qué importa:** Agendar con margen protege la inversión: el examen tiene costo y presentarlo apurado, después de solo una semana de estudio, es arriesgar ese dinero.

Como con Power BI: agenda solo si ya sacas **80% o más** en práctica, dos veces.

### ¿PL-300 o AWS primero?
- Si buscas trabajo de **analista de datos** en Colombia: PL-300 primero, porque Power BI aparece en muchas más ofertas.
- Si buscas **bioinformática**: AWS pesa más, junto con Nextflow y Docker.
- No pagues los dos exámenes el mismo mes.

### Antes de pagar
- 100 USD más impuestos. AWS a veces ofrece descuentos en retos y eventos: búscalos antes.
- Pide **30 minutos adicionales** si presentas el examen en inglés: es una ayuda para hablantes de otros idiomas. En español no la necesitas.
- Si no apruebas, esperas 14 días y pagas de nuevo.

### Ejemplo
Cómo poner una certificación en curso, sin exagerar:

> *AWS Certified Cloud Practitioner. En preparación, examen previsto para marzo de 2027.*

Nunca la listes como obtenida antes de aprobar: se verifica en segundos.

### Pasos de hoy
- [ ] Decide cuál certificación va primero y escribe por qué.
- [ ] Agenda si cumples las condiciones; si no, fija la fecha del próximo simulacro.
- [ ] Refuerza tus 2 dominios más débiles.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo decidido cuál certificación va primero y por qué
- [ ] Tengo una fecha escrita (examen o simulacro)
- [ ] Reforcé mis 2 dominios más débiles

### Tarjetas

- **¿Cuánto esperas para repetir un examen de AWS si no apruebas?**
  14 días, y se paga de nuevo.

- **¿Cómo pones en el CV una certificación que aún no tienes?**
  "En preparación", con fecha prevista. Nunca como obtenida.


# Semana 11: Docker: contenedores


## 11.1 Conceptos e instalación

**Por qué importa:** Un contenedor empaqueta tu código con todo lo que necesita para correr. Elimina el clásico 'en mi máquina sí funciona', que en bioinformática es un problema grave de reproducibilidad.

"En mi computador sí funciona". Docker existe para que nunca más digas eso. Un **contenedor** empaca tu programa **con todo lo que necesita**: librerías, versiones y configuración.

### Imagen y contenedor
- **Imagen**: la receta congelada. No cambia.
- **Contenedor**: el plato servido, una copia en ejecución. Puedes tener varios de la misma imagen.

### ¿Y una máquina virtual?
La virtual trae un sistema operativo completo: pesa gigas y tarda minutos. El contenedor comparte el núcleo del sistema: pesa mucho menos y arranca en segundos.

### Por qué es clave en bioinformática
Un artículo usó Salmon 1.10.1. Dentro de 3 años, con ese contenedor, corres **exactamente** esa versión. Eso es reproducibilidad.

### Comandos base
| Comando | Qué hace |
|---|---|
| `docker run imagen` | crea y arranca |
| `docker ps -a` | lista todos |
| `docker stop` / `rm` | detiene / elimina |
| `docker images` | imágenes descargadas |

### Ejemplo
```bash
docker run hello-world

# Python 3.12 sin instalarlo en tu equipo
docker run --rm -it python:3.12-slim python

# FastQC desde BioContainers, con versión exacta
docker run --rm quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0 fastqc --version
```
- `--rm`: borra el contenedor al terminar.
- `-it`: te deja escribir dentro.

### Ejercicios

**Ejercicio.** ¿Qué diferencia hay entre `docker rm` y `docker rmi`?

**Solución.** `rm` elimina **contenedores**; `rmi` elimina **imágenes**.

**Ejercicio.** ¿Por qué `fastqc:0.12.1` y no `fastqc:latest`?

**Solución.** `latest` cambia con el tiempo. Mañana tu análisis podría dar otro resultado sin que tocaras nada. Con versión fija, es reproducible.

**Ejercicio.** Ejecutas `docker ps` y no aparece tu contenedor. ¿Se perdió?

**Solución.** `docker ps` muestra solo los que están corriendo. Con `docker ps -a` ves también los detenidos.

### Pasos de hoy
- [ ] Instala Docker Desktop con el motor WSL2 (gratis para uso personal y educativo).
- [ ] Mira la primera parte del curso en español.
- [ ] Ejecuta los 3 ejemplos y practica `ps -a`, `stop` y `rm`.

### Rúbrica: lo lograste si puedes decir
- [ ] Docker corre correctamente en mi máquina sobre WSL2
- [ ] Explico la diferencia entre imagen y contenedor
- [ ] Manejo los comandos run, ps, stop y rm sin consultarlos

### Tarjetas

- **¿Qué diferencia hay entre imagen y contenedor?**
  La imagen es la plantilla fija; el contenedor es una copia en ejecución.

- **¿Por qué no usar la etiqueta latest?**
  Porque cambia con el tiempo y rompe la reproducibilidad.

- **¿Qué hace --rm en docker run?**
  Borra el contenedor cuando termina.

- **¿Por qué un contenedor es más liviano que una máquina virtual?**
  Porque comparte el núcleo del sistema en vez de traer uno completo.


## 11.2 Tu primer Dockerfile

**Por qué importa:** El Dockerfile es la receta para construir tu propia imagen. Es el paso que te deja empaquetar TU código, no solo usar imágenes hechas por otros.

Un **Dockerfile** es la receta de tu imagen, paso a paso.

| Instrucción | Significa |
|---|---|
| `FROM` | de qué imagen parto |
| `WORKDIR` | en qué carpeta trabajo |
| `COPY` | meto mis archivos |
| `RUN` | ejecuto algo **al construir** (instalar) |
| `CMD` | qué corre **al arrancar** (se puede cambiar) |
| `ENTRYPOINT` | el programa fijo; CMD pasa a ser su argumento |

### El orden importa: la caché
Cada instrucción es una **capa**, y Docker reutiliza las que no cambiaron. Cuando una cambia, rehace esa **y todas las siguientes**.

Por eso primero copias `requirements.txt` e instalas, y **después** copias tu código. Así, cambiar una línea del código no reinstala todo.

### `.dockerignore`
Como `.gitignore`: lo que no debe entrar en la imagen (`.venv`, `.git`, datos, `.env`).

### Ejemplo
```dockerfile
FROM python:3.12-slim
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/ ./src/
CMD ["python", "src/analisis.py"]
```
```bash
docker build -t analisis:1.0 .
docker run --rm analisis:1.0
```
El punto final de `docker build` es la carpeta donde están los archivos. Olvidarlo es el error más común.

### Ejercicios

**Ejercicio.** ¿Qué problema tiene este orden?
```dockerfile
COPY . .
RUN pip install -r requirements.txt
```

**Solución.** Cualquier cambio en tu código invalida la capa de COPY y obliga a reinstalar todo cada vez. Se copia primero solo `requirements.txt`.

**Ejercicio.** ¿RUN o CMD? (a) instalar pandas; (b) ejecutar tu script al arrancar.

**Solución.** (a) RUN, (b) CMD.

**Ejercicio.** ¿Por qué `python:3.12-slim` y no `python:3.12`?

**Solución.** Es varias veces más pequeña: descarga y arranca más rápido y tiene menos cosas que puedan traer fallas de seguridad.

### Pasos de hoy
- [ ] Crea una carpeta con un script corto, `requirements.txt` y el Dockerfile. Constrúyela y ejecútala.
- [ ] Cambia una línea del script y reconstruye: mira los pasos marcados `CACHED`.
- [ ] Invierte el orden, reconstruye y compara el tiempo.

### Rúbrica: lo lograste si puedes decir
- [ ] Construí mi propia imagen desde un Dockerfile y corre correctamente
- [ ] Explico la diferencia entre CMD y ENTRYPOINT
- [ ] Entiendo por qué el orden de las instrucciones afecta el tiempo de construcción

### Tarjetas

- **¿Qué diferencia hay entre RUN y CMD?**
  RUN se ejecuta al construir la imagen; CMD, al arrancar el contenedor.

- **¿Por qué se copia requirements.txt antes que el código?**
  Para aprovechar la caché: cambiar el código no reinstala las librerías.

- **¿Qué significa el punto en docker build -t x .?**
  La carpeta que se envía como contexto de construcción.

- **¿Para qué sirve .dockerignore?**
  Para excluir de la imagen archivos como .venv, datos y .env.


## 11.3 Volúmenes y redes

**Por qué importa:** Un contenedor es efímero: si lo borras, se van los datos. Los volúmenes resuelven eso, y son imprescindibles cuando el contenedor procesa archivos tuyos.

Cuando borras un contenedor, se borra todo lo que escribió dentro. Para conservar datos hay dos formas:

- **Montar una carpeta** (*bind mount*): una carpeta **tuya** aparece dentro del contenedor. Ideal para tus datos de análisis.
- **Volumen**: un espacio que maneja Docker. Ideal para bases de datos.

La forma es `-v origen:destino`. A la izquierda tu equipo, a la derecha el contenedor.

### Puertos
Un servicio dentro del contenedor está aislado. `-p 8080:80` conecta el puerto 8080 de tu equipo con el 80 de adentro. **Tuyo a la izquierda, interno a la derecha.**

### Redes
Dos contenedores en la misma red se llaman **por su nombre**. Dentro de un contenedor, `localhost` es él mismo, no tu computador. Es la confusión más frecuente.

### Permisos en Linux
Los archivos que crea el contenedor pueden quedar a nombre de `root`. Se evita con `-u $(id -u):$(id -g)`.

### Ejemplo
Correr FastQC sobre **tus** archivos:
```bash
mkdir -p resultados
docker run --rm \
  -u $(id -u):$(id -g) \
  -v "$PWD/datos":/datos:ro \
  -v "$PWD/resultados":/salida \
  quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0 \
  fastqc /datos/muestra_R1.fastq.gz -o /salida
```
`:ro` es *solo lectura*: protege tus datos crudos.

Un servicio web:
```bash
docker run --rm -p 8080:80 nginx:alpine   # abre http://localhost:8080
```

### Ejercicios

**Ejercicio.** Ejecutas `-p 5000:80`. ¿Qué dirección abres en tu navegador?

**Solución.** `http://localhost:5000`. El número de la izquierda es el de tu equipo.

**Ejercicio.** Tu app en un contenedor intenta conectarse a la base en `localhost:5432` y falla, aunque la base corre en otro contenedor. ¿Por qué?

**Solución.** `localhost` es el propio contenedor de la app. Deben estar en la misma red y usar el **nombre** del contenedor de la base: `db:5432`.

### Pasos de hoy
- [ ] Monta una carpeta, crea un archivo desde el contenedor, bórralo y confirma que el archivo sigue ahí.
- [ ] Levanta nginx y ábrelo en el navegador.
- [ ] Corre FastQC con un FASTQ pequeño.

### Rúbrica: lo lograste si puedes decir
- [ ] Monté un volumen y los datos sobreviven al borrar el contenedor
- [ ] Sé la diferencia entre volumen nombrado y bind mount
- [ ] Expuse un puerto y accedí al servicio desde el navegador

### Tarjetas

- **En -v a:b, ¿cuál es tu equipo?**
  La izquierda (a). La derecha es el contenedor.

- **¿Cuándo usas volumen y cuándo montas una carpeta?**
  Volumen para bases de datos; carpeta montada para tus propios archivos.

- **Dentro de un contenedor, ¿qué es localhost?**
  El propio contenedor.

- **¿Qué hace :ro al montar?**
  Deja la carpeta en solo lectura.


## 11.4 Docker Compose

**Por qué importa:** Compose levanta varios contenedores relacionados con un solo comando. Es como se define un entorno completo (aplicación + base de datos) de forma reproducible.

Con varios contenedores, los comandos se vuelven larguísimos. **Docker Compose** los describe en un archivo y los levanta con una orden.

### Estructura
- `services`: cada contenedor.
- `volumes`: dónde se guardan los datos.
- `environment` y `.env`: la configuración, fuera del código.
- `depends_on`: quién arranca primero.

Compose crea una red sola: los servicios se llaman por su nombre.

### Un detalle importante
`depends_on` espera que el contenedor **arranque**, no que la base esté **lista**. Para eso se usa un `healthcheck` con `condition: service_healthy`.

### Comandos
| Comando | Qué hace |
|---|---|
| `docker compose up -d` | levanta todo en segundo plano |
| `docker compose logs -f app` | sigue los registros |
| `docker compose exec db psql -U ana` | entra a un servicio |
| `docker compose down` | baja todo (`-v` borra **también los datos**) |

### Ejemplo
`compose.yaml` con PostgreSQL y Adminer, una interfaz web para la base:
```yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_USER: ana
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: clinica
    volumes:
      - datos:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ana -d clinica"]
      interval: 5s
      retries: 5
  adminer:
    image: adminer:5
    ports: ["8080:8080"]
    depends_on:
      db: {condition: service_healthy}
volumes:
  datos:
```
En un archivo `.env` al lado: `DB_PASSWORD=una_clave_de_prueba`. Ese archivo va en `.gitignore`.

### Ejercicios

**Ejercicio.** En Adminer, ¿qué escribes en el campo *Servidor*?

**Solución.** `db`, el nombre del servicio. No `localhost`.

**Ejercicio.** Hiciste `docker compose down -v` y perdiste las tablas. ¿Qué pasó?

**Solución.** `-v` borra los volúmenes, que es donde estaban los datos. Usa `down` sin `-v`.

### Pasos de hoy
- [ ] Levanta el ejemplo, entra a `localhost:8080` y crea una tabla.
- [ ] Baja todo con `down`, vuelve a subirlo y comprueba que la tabla sigue.
- [ ] Carga ahí la base de práctica (pestaña *Practicar*, descargar `datos.sql`) y repite 2 consultas. Ya estás usando PostgreSQL de verdad.

### Rúbrica: lo lograste si puedes decir
- [ ] Levanto 2 servicios conectados con un solo comando
- [ ] Uso variables de entorno en vez de credenciales escritas en el archivo
- [ ] Manejo up, down, logs y exec con soltura

### Tarjetas

- **¿Qué problema resuelve Docker Compose?**
  Describir y levantar varios contenedores con un solo archivo y un comando.

- **¿Qué peligro tiene docker compose down -v?**
  Borra los volúmenes, es decir, los datos.

- **¿depends_on espera a que la base esté lista?**
  No, solo a que arranque, salvo que uses healthcheck con service_healthy.

- **¿Cómo se llaman entre sí los servicios de Compose?**
  Por el nombre del servicio, porque comparten red.


## 11.5 Contenerizar un proyecto propio

**Por qué importa:** Practicar con tu propio código, y no con el ejemplo del curso, es lo que revela los problemas reales: dependencias del sistema, rutas, versiones.

Hoy metes un proyecto **tuyo** en un contenedor. El reto es descubrir todas sus dependencias, incluidas las que olvidaste que instalaste.

### Dos tipos de dependencias
- **De Python o R**: pandas, DESeq2.
- **Del sistema**: librerías de Linux como `libxml2`. En R fallan mucho: el error dice algo como *"libxml/tree.h: No such file"*.

### Qué imagen base usar
| Proyecto | Imagen base |
|---|---|
| Python | `python:3.12-slim` |
| R | `rocker/r-ver:4.4.2` |
| R + tidyverse | `rocker/tidyverse:4.4.2` |
| Bioconductor | `bioconductor/bioconductor_docker:RELEASE_3_20` |

### Rutas
`C:\Users\...` no existe dentro del contenedor. Recibe las rutas como **argumentos**.

### Ejemplo
Un script que recibe rutas, listo para contenedores:
```python
# src/analisis.py
import argparse, pandas as pd
p = argparse.ArgumentParser()
p.add_argument("--entrada", required=True)
p.add_argument("--salida",  required=True)
a = p.parse_args()

df = pd.read_csv(a.entrada)
df.describe().to_csv(a.salida)
print("Listo:", a.salida)
```
Con R y paquetes del sistema:
```dockerfile
FROM rocker/r-ver:4.4.2
RUN apt-get update && apt-get install -y --no-install-recommends \
      libxml2-dev libcurl4-openssl-dev libssl-dev \
    && rm -rf /var/lib/apt/lists/*
RUN R -e "install.packages(c('readr','dplyr'))"
COPY analisis.R /app/analisis.R
ENTRYPOINT ["Rscript", "/app/analisis.R"]
```

### Ejercicios

**Ejercicio.** Tu contenedor dice "ModuleNotFoundError: No module named 'sklearn'", pero en tu equipo funciona. ¿Qué faltó?

**Solución.** Está instalada en tu equipo, pero no en `requirements.txt`. Ojo con el nombre: se instala como `scikit-learn` y se importa como `sklearn`.

**Ejercicio.** El resultado en el contenedor difiere en el sexto decimal. ¿Qué revisas?

**Solución.** Primero, que las versiones sean las mismas y que haya semilla fija. Si aún así difiere en decimales muy pequeños, es normal por diferencias de cálculo: compara con una tolerancia (`np.allclose`).

### Pasos de hoy
- [ ] Elige un script, quítale las rutas fijas y recíbelas como argumentos.
- [ ] Escribe el Dockerfile con versiones fijas y constrúyelo hasta que corra.
- [ ] Compara el resultado dentro y fuera del contenedor.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi script propio corre dentro de un contenedor y da el mismo resultado
- [ ] Las versiones están fijadas para que sea reproducible
- [ ] Sé identificar dependencias de sistema, no solo de lenguaje

### Tarjetas

- **¿Qué dos tipos de dependencias debes incluir en la imagen?**
  Las del lenguaje (Python/R) y las del sistema operativo.

- **¿Por qué recibir las rutas como argumentos?**
  Porque las rutas de tu equipo no existen dentro del contenedor.

- **¿Qué imagen base usas para R con versión fija?**
  rocker/r-ver con la versión.


## 11.6 Proyecto: modelo de ML dockerizado

**Por qué importa:** Dockerizar un proyecto real de portafolio vale mucho más que otro ejercicio de práctica, y es exactamente lo que se espera de un perfil que dice saber Docker.

Hoy publicas tu proyecto de Machine Learning de forma que **cualquiera** pueda correrlo con dos comandos.

### Separa entrenar de predecir
- `entrenar.py`: tarda, se corre pocas veces y guarda `modelo.joblib`.
- `predecir.py`: rápido, carga el modelo y predice.

La imagen final solo necesita el segundo y el modelo.

### Dos cuidados
- Guarda junto al modelo **la versión de scikit-learn**. Un modelo guardado con una versión puede fallar o cambiar con otra.
- Abre archivos `.joblib` o `.pkl` **solo si confías en su origen**: al cargarlos pueden ejecutar código.

### La prueba definitiva
Clona tu repositorio en otra carpeta y sigue tu propio README al pie de la letra. Lo que tengas que "recordar" es lo que falta escribir.

### Ejemplo
```markdown
## Cómo usarlo
1. Construir:  `docker build -t clasificador:1.0 .`
2. Predecir:
   docker run --rm -v "$PWD/datos":/datos clasificador:1.0 \
     --entrada /datos/muestras.csv --salida /datos/predicciones.csv
```

### Pasos de hoy
- [ ] Separa entrenamiento y predicción en tu proyecto de ML.
- [ ] Escribe el Dockerfile y borra la imagen para reconstruir desde cero (`docker build --no-cache`).
- [ ] Clona tu repo en otra carpeta y sigue el README. Corrige lo que falte.
- [ ] Súbelo a GitHub.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi proyecto de ML corre dentro de un contenedor
- [ ] Reconstruí la imagen desde cero sin pasos manuales adicionales
- [ ] El README explica cómo construirla y correrla en 3 comandos o menos

### Tarjetas

- **¿Por qué separar entrenar.py de predecir.py?**
  Porque entrenar es lento y ocasional; predecir es rápido y es lo que se distribuye.

- **¿Qué riesgo tiene abrir un .pkl desconocido?**
  Puede ejecutar código al cargarse.

- **¿Cómo pruebas que tu README está completo?**
  Clonas el repo en otra carpeta y lo sigues al pie de la letra.


# Semana 12: NoSQL, BigQuery y cierre del trimestre


## 12.1 MongoDB: conceptos

**Por qué importa:** MongoDB guarda documentos flexibles en vez de filas fijas. Es útil cuando cada registro puede tener campos distintos, algo común en datos biológicos y de encuestas clínicas.

En SQL, los datos de un paciente se reparten en varias tablas. En **MongoDB** pueden ir juntos en un **documento**, parecido a un diccionario de Python.

| SQL | MongoDB |
|---|---|
| base de datos | base de datos |
| tabla | colección |
| fila | documento |
| columna | campo |

### Esquema flexible
Dos documentos de la misma colección pueden tener campos distintos. **Ventaja**: cambias rápido. **Riesgo**: `edad`, `Edad` y `age` conviven, y nadie se entera hasta el informe.

### La decisión clave: incrustar o referenciar
- **Incrustar** (meter dentro): cuando se leen juntos y son pocos. *Direcciones de un paciente.*
- **Referenciar** (guardar el id): cuando crecen sin límite o se usan por separado. *Miles de sesiones de un paciente.*

Un documento no puede pasar de 16 MB.

### Ejemplo
```json
{
  "_id": "pac_001",
  "nombre": "Ana Torres",
  "eps": { "nombre": "EPS Norte", "regimen": "Contributivo" },
  "alergias": ["heparina", "látex"],
  "contacto": { "ciudad": "Lorica", "telefono": "300..." }
}
```
La EPS y las alergias van **incrustadas**. Las sesiones irían en otra colección, con `"paciente_id": "pac_001"`.

### Ejercicios

**Ejercicio.** ¿Incrustar o referenciar? (a) signos vitales tomados cada minuto; (b) los 2 contactos de emergencia; (c) la lista de medicamentos del hospital.

**Solución.** (a) referenciar: crece sin límite. (b) incrustar. (c) referenciar: es un catálogo compartido por todos.

**Ejercicio.** ¿Qué problema trae incrustar los datos completos de la EPS en cada paciente?

**Solución.** Si la EPS cambia de nombre, hay que actualizar todos los documentos. A cambio, la lectura es rápida. Conviene si cambia muy poco.

### Pasos de hoy
- [ ] Crea una cuenta gratuita en MongoDB Atlas (nivel gratis) o levanta `mongo:8` con Docker.
- [ ] Instala MongoDB Compass y explora los datos de ejemplo.
- [ ] Diseña en papel un paciente con visitas y laboratorios: ¿qué incrustas y qué referencias?

### Rúbrica: lo lograste si puedes decir
- [ ] Explico qué es un documento y una colección con analogía a SQL
- [ ] Exploré una base en Compass y entiendo la estructura de los documentos
- [ ] Sé decidir entre incrustar y referenciar en un caso concreto

### Tarjetas

- **¿Qué es un documento en MongoDB?**
  Un registro parecido a JSON con campos, que puede contener listas y otros documentos. Equivale a una fila.

- **¿Cuándo incrustas y cuándo referencias?**
  Incrustas lo que se lee junto y es pequeño; referencias lo que crece sin límite o se comparte.

- **¿Qué riesgo tiene el esquema flexible?**
  Campos inconsistentes (edad, Edad, age) que nadie detecta a tiempo.

- **¿Cuánto puede pesar un documento?**
  16 MB como máximo.


## 12.2 MongoDB: consultas

**Por qué importa:** Las consultas de MongoDB usan JSON en vez de SQL. Vale la pena ver el patrón una vez para no quedar bloqueado si aparece en una oferta.

Ya sabes consultar; solo cambia la forma de escribirlo.

| SQL | MongoDB |
|---|---|
| `WHERE edad > 60` | `find({ edad: { $gt: 60 } })` |
| `WHERE a = 1 AND b = 2` | `find({ a: 1, b: 2 })` |
| `WHERE a = 1 OR b = 2` | `find({ $or: [{a:1},{b:2}] })` |
| `SELECT nombre` | `find({}, { nombre: 1, _id: 0 })` |
| `ORDER BY x DESC LIMIT 5` | `.sort({ x: -1 }).limit(5)` |

Para entrar en un documento anidado se usa el punto y van comillas: `"contacto.ciudad": "Lorica"`.

### Aggregation pipeline
Es el GROUP BY de MongoDB: una lista de etapas por donde pasan los documentos.

1. `$match`: filtra (WHERE)
2. `$group`: agrupa (GROUP BY)
3. `$sort`: ordena
4. `$project`: elige campos (SELECT)
5. `$lookup`: une con otra colección (LEFT JOIN)

Pon `$match` de primero: mientras menos documentos pasen, más rápido.

### Ejemplo
```javascript
// Sesiones y Kt/V promedio por sede en 2026, solo sedes con más de 50
db.sesiones.aggregate([
  { $match: { fecha: { $gte: ISODate("2026-01-01") }, ktv: { $ne: null } } },
  { $group: { _id: "$sede", sesiones: { $sum: 1 }, ktv: { $avg: "$ktv" } } },
  { $match: { sesiones: { $gt: 50 } } },
  { $sort: { ktv: -1 } }
])
```
El segundo `$match` va después de `$group`: es el HAVING.

### Ejercicios

**Ejercicio.** Escribe en MongoDB: `SELECT nombre FROM pacientes WHERE ciudad = 'Lorica' AND edad >= 60 ORDER BY nombre`.

**Solución.** 
```javascript
db.pacientes.find(
  { "contacto.ciudad": "Lorica", edad: { $gte: 60 } },
  { nombre: 1, _id: 0 }
).sort({ nombre: 1 })
```

**Ejercicio.** Cuenta pacientes por régimen, sabiendo que está en `eps.regimen`.

**Solución.** 
```javascript
db.pacientes.aggregate([
  { $group: { _id: "$eps.regimen", n: { $sum: 1 } } }
])
```

**Ejercicio.** ¿Qué hace `$sum: 1`?

**Solución.** Suma 1 por cada documento del grupo: es un COUNT(\*).

### Pasos de hoy
- [ ] Haz los módulos de consultas de la ruta gratuita de MongoDB (enlace abajo).
- [ ] Practica 8 consultas en Compass, incluida una con aggregate.
- [ ] Traduce 2 consultas tuyas de SQL a MongoDB.

### Rúbrica: lo lograste si puedes decir
- [ ] Escribo un find() con filtros y proyección
- [ ] Usé el aggregation pipeline con $match y $group
- [ ] Traduje una consulta de SQL a MongoDB y entiendo las diferencias

### Tarjetas

- **¿Cómo se escribe edad > 60 en MongoDB?**
  { edad: { $gt: 60 } }

- **¿Qué etapa del pipeline equivale a GROUP BY?**
  $group

- **¿Cómo se hace un HAVING en MongoDB?**
  Con un $match después del $group.

- **¿Qué etapa equivale a un LEFT JOIN?**
  $lookup

- **¿Por qué $match va de primero?**
  Porque reduce los documentos que pasan a las demás etapas.


## 12.3 SQL vs. NoSQL: criterio de elección

**Por qué importa:** Saber CUÁNDO usar cada uno importa más que saber usar los dos. Es una pregunta conceptual clásica de entrevista, y la respuesta correcta es 'depende, y aquí está por qué'.

"¿SQL o NoSQL?" es una pregunta clásica. La respuesta madura es **"depende de..."**, y explicar de qué.

### ACID, lo fuerte de SQL
Una **transacción** es todo o nada: si transfieres dinero, o se resta y se suma, o no pasa nada. ACID: atomicidad, consistencia, aislamiento y durabilidad. MongoDB también ofrece transacciones, pero su diseño no gira alrededor de ellas.

### Escalar
- **Vertical**: un servidor más grande. Simple, con límite.
- **Horizontal**: más servidores. Sin límite claro, más complejo. NoSQL nació para esto.

### Teorema CAP
En un sistema repartido en varios servidores, si se corta la comunicación entre ellos debes elegir: responder con datos quizá viejos (**disponibilidad**) o no responder hasta estar seguro (**consistencia**).

### Guía rápida
| Elige SQL si | Elige NoSQL si |
|---|---|
| los datos se relacionan mucho | cada registro es independiente |
| necesitas informes variados | siempre lees de la misma forma |
| la exactitud es crítica | el volumen de escritura es enorme |
| la estructura es estable | la estructura cambia seguido |

**Por defecto, SQL.** PostgreSQL además guarda y consulta JSON con `jsonb`: muchas veces es el punto medio perfecto.

### Ejemplo
Respuesta de entrevista, en 40 segundos:

> "Por defecto usaría una base relacional, porque los datos clínicos están muy relacionados y necesito exactitud e informes. Usaría documentos cuando la estructura cambia mucho entre registros, como los resultados de distintos equipos de laboratorio. Y si solo una parte es flexible, usaría PostgreSQL con una columna JSON, para no mantener dos sistemas."

### Ejercicios

**Ejercicio.** Elige y justifica: (a) facturación; (b) lecturas de 5.000 sensores por segundo; (c) metadatos de experimentos con campos distintos según el protocolo.

**Solución.** (a) SQL: exactitud y transacciones. (b) NoSQL o una base de series de tiempo: escritura masiva y simple. (c) documentos, o PostgreSQL con jsonb.

**Ejercicio.** Explica CAP con un ejemplo de dos sedes de una clínica que pierden la conexión.

**Solución.** Si la sede B sigue mostrando la historia aunque no sepa los últimos cambios de A, elige **disponibilidad**. Si se niega a mostrarla hasta reconectarse, elige **consistencia**. Para dosis de medicamentos, lo segundo es más seguro; para el directorio telefónico, lo primero.

### Pasos de hoy
- [ ] Estudia la lección y resuelve los ejercicios.
- [ ] Escribe tu propia respuesta de 40 a 60 segundos.
- [ ] Dila en voz alta 3 veces y grábate en la última.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico el teorema CAP en términos simples
- [ ] Tengo escrito un criterio de elección aplicado a mi dominio
- [ ] Respondo en 2 minutos cuándo usaría NoSQL, con ejemplos

### Tarjetas

- **¿Qué significa ACID, en una frase?**
  Que las transacciones son todo o nada, dejan los datos coherentes, no se estorban y no se pierden.

- **¿Qué diferencia hay entre escalar vertical y horizontal?**
  Vertical: un servidor más grande. Horizontal: más servidores.

- **¿Qué dice el teorema CAP?**
  Si se corta la red entre servidores, eliges entre disponibilidad y consistencia.

- **¿Qué base eliges por defecto y por qué?**
  Relacional (SQL): sirve para datos relacionados, exactitud e informes variados.


## 12.4 Introducción a BigQuery

**Por qué importa:** BigQuery es SQL corriendo sobre volúmenes masivos en la nube de Google. Es el mismo lenguaje que ya dominas, con una escala y un modelo de costos distintos.

**BigQuery** es el almacén de datos de Google: SQL sobre terabytes sin instalar ni administrar nada.

### Jerarquía
`proyecto.conjunto.tabla`. Al nombrarla se encierra en comillas invertidas.

### Cómo cobra
Por **datos leídos**, no por tiempo. El primer terabyte de consultas de cada mes es gratis.

- Guarda por columnas: `SELECT *` lee **todas**. Pide solo las que necesitas.
- **`LIMIT` no reduce el costo**: lee todo y luego recorta.
- Una tabla **particionada** por fecha solo lee los días que filtras.
- Antes de ejecutar, arriba a la derecha verás cuánto leerá. Míralo siempre.

### Sandbox
Puedes usarlo **sin tarjeta** con el entorno de pruebas (*sandbox*). Las tablas que crees vencen a los 60 días.

### Ejemplo
Con un conjunto público (en la consola de BigQuery):
```sql
SELECT name, SUM(number) AS total
FROM `bigquery-public-data.usa_names.usa_1910_2013`
WHERE state = 'TX' AND gender = 'F'
GROUP BY name
ORDER BY total DESC
LIMIT 10;
```
Compara el estimado de esta consulta con el de `SELECT *` sobre la misma tabla.

### Ejercicios

**Ejercicio.** Una consulta lee 500 GB. Le agregas `LIMIT 10`. ¿Cuánto lee ahora?

**Solución.** Los mismos 500 GB. LIMIT recorta el resultado, no la lectura.

**Ejercicio.** ¿Qué dos cambios reducen más el costo de `SELECT * FROM ventas`?

**Solución.** Pedir solo las columnas necesarias y filtrar por la columna de partición (normalmente la fecha).

### Pasos de hoy
- [ ] Entra a BigQuery en modo sandbox con tu cuenta de Google (guía en español abajo).
- [ ] Ejecuta 5 consultas sobre datos públicos. Antes de cada una, anota cuántos datos leerá.
- [ ] Compara SELECT * con 2 columnas.

### Rúbrica: lo lograste si puedes decir
- [ ] Corrí consultas sobre un dataset público de BigQuery
- [ ] Entiendo por qué se cobra por datos escaneados y no por tiempo
- [ ] Verifico el costo estimado antes de ejecutar una consulta

### Tarjetas

- **¿Cómo cobra BigQuery las consultas por defecto?**
  Por la cantidad de datos leídos.

- **¿LIMIT baja el costo en BigQuery?**
  No: lee lo mismo y recorta el resultado.

- **¿Qué es una tabla particionada?**
  Una dividida (por fecha, normalmente) para leer solo la parte que filtras.

- **¿Qué es el sandbox de BigQuery?**
  Un modo gratuito, sin tarjeta, con límites (las tablas vencen a los 60 días).


## 12.5 Proyecto: migrar una consulta

**Por qué importa:** Ver qué cambia y qué no al mover una consulta entre motores te prepara para trabajar en cualquiera de los dos, que es lo que realmente pide el mercado.

Pasar una consulta de un motor a otro es una tarea real y frecuente. La lógica es igual; cambia el dialecto.

| PostgreSQL | BigQuery |
|---|---|
| `DATE_TRUNC('month', f)` | `DATE_TRUNC(f, MONTH)` |
| `f2 - f1` | `DATE_DIFF(f2, f1, DAY)` |
| `x::int` | `CAST(x AS INT64)` |
| `a / NULLIF(b, 0)` | `SAFE_DIVIDE(a, b)` |
| (CTE + filtro) | `QUALIFY` |

### QUALIFY
Filtra directamente una función de ventana, sin la CTE extra. El "top N por grupo" queda más corto.

### Arreglos y UNNEST
BigQuery permite listas dentro de una celda. `UNNEST` las abre en filas. Lo verás en datos genómicos: una variante con varios alelos.

### Ejemplo
La última sesión de cada paciente:
```sql
-- PostgreSQL
WITH t AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY paciente_id ORDER BY fecha DESC) AS n
  FROM sesiones)
SELECT * FROM t WHERE n = 1;

-- BigQuery
SELECT paciente_id, fecha, ktv
FROM `mi-proyecto.clinica.sesiones`
WHERE TRUE
QUALIFY ROW_NUMBER() OVER (PARTITION BY paciente_id ORDER BY fecha DESC) = 1;
```
Abrir una lista:
```sql
SELECT id, alelo
FROM `mi-proyecto.genomica.variantes`, UNNEST(alternos) AS alelo;
```

### Ejercicios

**Ejercicio.** Traduce a BigQuery: `SELECT DATE_TRUNC('month', fecha) AS mes, SUM(costo)/NULLIF(COUNT(ktv),0) FROM sesiones GROUP BY 1`

**Solución.** 
```sql
SELECT DATE_TRUNC(fecha, MONTH) AS mes,
       SAFE_DIVIDE(SUM(costo), COUNT(ktv)) AS costo_por_medida
FROM `mi-proyecto.clinica.sesiones`
GROUP BY mes;
```

**Ejercicio.** ¿Cómo compruebas que la versión migrada está bien?

**Solución.** Comparo número de filas y totales principales en los dos motores sobre los mismos datos, reviso los NULL y las fechas de borde, y miro algunos casos uno por uno.

### Pasos de hoy
- [ ] Descarga los CSV de la pestaña *Practicar* y súbelos a tu sandbox.
- [ ] Migra 3 consultas tuyas de las semanas 1 y 2.
- [ ] Escribe una tabla con las diferencias que encontraste y agrégala a tu repo `sql-practica`.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi consulta corre correctamente en BigQuery
- [ ] Reduje los datos escaneados respecto a la primera versión
- [ ] Tengo documentadas al menos 3 diferencias de sintaxis

### Tarjetas

- **¿Qué hace QUALIFY?**
  Filtra directamente sobre una función de ventana, sin necesidad de una CTE.

- **¿Qué hace UNNEST?**
  Abre una lista (arreglo) en filas.

- **¿Cómo divides sin error por cero en BigQuery?**
  SAFE_DIVIDE(a, b)

- **¿Cómo validas una consulta migrada?**
  Comparando filas, totales, NULL y casos puntuales en los dos motores.


## 12.6 Repaso y consolidación del trimestre

**Por qué importa:** Cerrar tres meses repasando y actualizando el portafolio consolida el trabajo. Además, el SQL de las semanas 1-2 ya lleva 10 semanas sin usarse.

Mitad del camino. Hoy no aprendes nada nuevo: **aseguras** lo que ya viste.

### Repasar no es releer
Releer da sensación de saber. Lo que fija la memoria es **recordar sin mirar**. Por eso esta página tiene tarjetas.

### Autoevaluación honesta
Para cada tema elige una:
- **Lo enseño**: puedo explicárselo a otro.
- **Lo hago**: puedo hacerlo mirando mis notas.
- **Lo vi**: me suena, pero no podría hacerlo hoy.

En el CV van solo los dos primeros.

### Ejemplo
| Tema | Nivel | Prueba |
|---|---|---|
| Funciones de ventana | Lo enseño | repo sql-practica |
| DAX, CALCULATE | Lo hago | tablero de salud |
| Docker | Lo hago | clasificador en contenedor |
| AWS | Lo vi | falta proyecto |

La columna **Prueba** es lo que muestras en una entrevista.

### Pasos de hoy
- [ ] Haz un repaso completo de tarjetas en la pestaña *Repasar*.
- [ ] Resuelve 3 problemas de SQL sin mirar apuntes (repite los del día 1.5).
- [ ] Llena tu tabla de autoevaluación.
- [ ] Revisa que tu portafolio tenga los proyectos nuevos y que todos los enlaces abran.

### Rúbrica: lo lograste si puedes decir
- [ ] Hice el repaso de tarjetas
- [ ] Resolví 3 problemas de SQL sin apuntes
- [ ] Tengo mi tabla de autoevaluación con pruebas

### Tarjetas

- **¿Qué fija más la memoria: releer o intentar recordar?**
  Intentar recordar sin mirar.

- **¿Qué temas van en el CV?**
  Los que puedes hacer o enseñar, con una prueba que los respalde.


# Semana 13: Machine Learning: fundamentos sólidos


## 13.1 Preprocesamiento y feature engineering

**Por qué importa:** Un modelo es tan bueno como las variables que le das. Mejorar las variables suele dar más ganancia que cambiar de algoritmo, y es donde se nota la experiencia real.

Un modelo solo aprende de lo que le das. Preparar bien las variables suele mejorar más que cambiar de algoritmo.

### Transformaciones básicas
- **Escalar**: poner todo en la misma escala. `StandardScaler` deja media 0 y desviación 1. Lo necesitan los modelos que miden distancias o usan penalización (regresión logística, SVM, k-vecinos, PCA). Los árboles **no**.
- **Categorías a números**: *one-hot* crea una columna 0/1 por categoría. Si hay un orden real (leve, moderado, grave), usa códigos ordenados.
- **Nulos**: rellena con la mediana y agrega una columna que diga "faltaba".
- **Asimetría**: `log(x+1)` acerca valores muy dispersos. En expresión génica es casi obligatorio.

### Fuga de datos: el error que arruina todo
Hay **fuga** cuando el modelo ve durante el entrenamiento información que no tendría en la vida real. Tu métrica sale excelente y en producción fracasa.

Dos formas típicas:
1. Escalar o rellenar nulos con **todos** los datos, antes de separar entrenamiento y prueba.
2. Usar una variable que ocurre **después** del resultado. *Predecir si un paciente será hospitalizado usando los días de hospitalización.*

> Orden correcto: primero separar, después aprender las transformaciones **solo** con el entrenamiento.

### Ejemplo
Fuga en vivo. Los datos son puro azar: lo honesto es acertar cerca del 50%.
```python
import numpy as np
from sklearn.model_selection import cross_val_score
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
rng = np.random.default_rng(0)
X = rng.normal(size=(60, 3000))     # 60 muestras, 3000 "genes" al azar
y = np.array([0, 1] * 30)

# MAL: elige los mejores genes mirando TODOS los datos
X_malo = SelectKBest(f_classif, k=15).fit_transform(X, y)
print("Con fuga:", cross_val_score(LogisticRegression(), X_malo, y, cv=5).mean().round(2))

# BIEN: la selección ocurre dentro de cada partición
modelo = make_pipeline(SelectKBest(f_classif, k=15), LogisticRegression())
print("Sin fuga:", cross_val_score(modelo, X, y, cv=5).mean().round(2))
```
El modelo "con fuga" parece muy bueno prediciendo ruido. Este error ha aparecido en artículos publicados.

### Ejercicios

**Ejercicio.** ¿Hay fuga? (a) escalar con todos los datos y luego separar; (b) calcular la edad a partir de la fecha de nacimiento; (c) predecir mortalidad usando "fecha del certificado de defunción".

**Solución.** (a) Sí. (b) No. (c) Sí, y enorme: esa variable solo existe si la persona murió.

**Ejercicio.** ¿Qué modelos necesitan escalado: árbol de decisión, k-vecinos, SVM, Random Forest, PCA?

**Solución.** k-vecinos, SVM y PCA. Los basados en árboles no.

**Ejercicio.** La variable "ciudad" tiene 900 valores. ¿Qué problema trae one-hot y qué alternativa usas?

**Solución.** Crea 900 columnas casi vacías. Alternativas: agrupar las poco frecuentes en "otras", usar el departamento, o *target encoding* calculado solo con el entrenamiento.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y cambia 3000 genes por 50. ¿Qué pasa con la fuga?
- [ ] Revisa tu proyecto de ML: ¿separaste antes de escalar o seleccionar genes?
- [ ] Prueba 3 variables nuevas sobre un dataset propio y mide si mejora.

### Rúbrica: lo lograste si puedes decir
- [ ] Apliqué 3 técnicas de feature engineering y medí su efecto
- [ ] Explico qué es data leakage y doy un ejemplo concreto
- [ ] Sé cuándo el escalado es necesario y cuándo es indiferente

### Tarjetas

- **¿Qué es la fuga de datos?**
  Que el modelo use al entrenar información que no tendría al predecir en la vida real.

- **¿Qué va primero: separar o escalar?**
  Separar. El escalado se aprende solo con los datos de entrenamiento.

- **¿Qué modelos no necesitan escalado?**
  Los basados en árboles.

- **¿Qué hace one-hot?**
  Crea una columna 0/1 por cada categoría.

- **¿Por qué log(x+1) en expresión génica?**
  Porque los conteos son muy asimétricos y hay ceros.


## 13.2 Modelos supervisados

**Por qué importa:** Regresión y árboles son la base de casi todo lo demás. Sin entenderlos bien, los modelos avanzados son cajas negras que no puedes explicar en una entrevista.

**Supervisado**: tienes la respuesta correcta para aprender (enfermo o sano). **No supervisado**: no la tienes; buscas grupos o estructura.

- **Regresión**: predice un número.
- **Clasificación**: predice una categoría.

### Regresión logística
Predice una **probabilidad**. Su ventaja es que se interpreta: el exponencial del coeficiente es el **odds ratio** (OR). OR = 2 significa que, al subir una unidad esa variable, las *odds* se duplican (no la probabilidad).

### Árbol de decisión
Hace preguntas de sí o no y separa los datos lo mejor posible. Fácil de explicar, pero si lo dejas crecer **memoriza**.

### Sobreajuste y subajuste
| | Entrenamiento | Prueba |
|---|---|---|
| Subajuste | mal | mal |
| Buen ajuste | bien | bien |
| **Sobreajuste** | excelente | mal |

La **distancia** entre las dos columnas es la señal.

### Ejemplo
```python
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
X, y = load_breast_cancer(return_X_y=True)
Xe, Xp, ye, yp = train_test_split(X, y, test_size=.3, random_state=1, stratify=y)
print("profundidad  entreno  prueba")
for d in (1, 2, 4, None):
    m = DecisionTreeClassifier(max_depth=d, random_state=1).fit(Xe, ye)
    print(f"{str(d):>11}  {m.score(Xe,ye):.3f}    {m.score(Xp,yp):.3f}")
log = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)).fit(Xe, ye)
print(f"Logística    {log.score(Xe,ye):.3f}    {log.score(Xp,yp):.3f}")
```
El árbol sin límite llega a 1.000 en entrenamiento: memorizó. El modelo sencillo generaliza mejor.

### Ejercicios

**Ejercicio.** Entrenamiento 0.99, prueba 0.71. ¿Qué pasa y qué tres cosas intentas?

**Solución.** Sobreajuste. (1) Simplificar el modelo (menos profundidad, más regularización), (2) conseguir más datos, (3) reducir variables.

**Ejercicio.** El coeficiente de "fuma" en una logística es 0.69. ¿Cuál es el OR y cómo lo explicas?

**Solución.** exp(0.69) ≈ 2. Con las demás variables iguales, las *odds* de enfermar de quien fuma son el doble de las de quien no fuma.

**Ejercicio.** Entrenamiento 0.62, prueba 0.61. ¿Sobreajuste?

**Solución.** No: subajuste (o el problema es difícil). Hacen falta mejores variables o un modelo más flexible.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y agrega profundidades 3 y 6. ¿Dónde está el mejor punto?
- [ ] Resuelve los ejercicios.
- [ ] Entrena los dos modelos con tu dataset y compara resultado y facilidad de explicar.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico el compromiso sesgo-varianza con un ejemplo propio
- [ ] Provoqué sobreajuste a propósito y lo identifiqué en las métricas
- [ ] Interpreto los coeficientes de una regresión logística

### Tarjetas

- **¿Cómo se reconoce el sobreajuste?**
  Resultado excelente en entrenamiento y mucho peor en prueba.

- **¿Qué es un odds ratio de 2 en regresión logística?**
  Que las odds se duplican por cada unidad que sube la variable.

- **¿Qué diferencia hay entre regresión y clasificación?**
  Regresión predice un número; clasificación, una categoría.

- **¿Qué es subajuste?**
  Que el modelo va mal tanto en entrenamiento como en prueba.


## 13.3 Validación cruzada y métricas

**Por qué importa:** Sin validación cruzada puedes creer que tu modelo funciona cuando solo memorizó los datos. Y elegir la métrica equivocada es peor: te hace optimizar lo que no importa.

Una sola división en entrenamiento y prueba depende de la suerte. La **validación cruzada** la repite.

### K-fold
Divides los datos en 5 partes. Entrenas con 4, evalúas con la quinta y rotas. Reportas **media y desviación**.

- Clases desbalanceadas: `StratifiedKFold` conserva la proporción.
- Varias muestras del mismo paciente: `GroupKFold`. Si el mismo paciente queda en los dos lados, hay fuga.
- Datos con fecha: siempre entrenar con el pasado y evaluar con el futuro.

### Métricas de clasificación
Matriz de confusión: VP, FP, FN, VN. Traducida a clínica:
- **Recall** = sensibilidad = VP / (VP + FN). *De los enfermos, ¿cuántos detecté?*
- **Precisión** = valor predictivo positivo = VP / (VP + FP). *De los que señalé, ¿cuántos lo eran?*
- **F1**: equilibrio entre las dos.

### Por qué la exactitud engaña
Si el 1% está enfermo, decir "todos sanos" acierta el 99% y no sirve de nada.

### ¿Cuál elijo?
Pregunta: **¿qué error es más caro?** Tamizaje de cáncer: perder un caso; prioriza recall. Correo no deseado: borrar uno importante; prioriza precisión.

### Ejemplo
```python
import numpy as np
from sklearn.datasets import make_classification
from sklearn.linear_model import LogisticRegression
from sklearn.dummy import DummyClassifier
from sklearn.model_selection import cross_validate, StratifiedKFold
X, y = make_classification(2000, 10, n_informative=4, weights=[.95], flip_y=.02, random_state=3)
print("Enfermos:", f"{y.mean():.1%}")
cv = StratifiedKFold(5, shuffle=True, random_state=1)
mets = ["accuracy", "recall", "precision", "roc_auc", "average_precision"]
for nombre, m in [("Decir siempre 'sano'", DummyClassifier()), ("Logística", LogisticRegression())]:
    r = cross_validate(m, X, y, cv=cv, scoring=mets)
    print(f"\n{nombre}")
    for k in mets: print(f"  {k:18s}{r['test_'+k].mean():.2f} ± {r['test_'+k].std():.2f}")
```
Mira la exactitud: casi igual en ambos. El recall cuenta la verdad.

### Ejercicios

**Ejercicio.** 100 pacientes: 10 enfermos. El modelo señala 12, de los cuales 8 lo son. Calcula recall, precisión y exactitud.

**Solución.** VP = 8, FP = 4, FN = 2, VN = 86. Recall = 8/10 = **0.80**. Precisión = 8/12 = **0.67**. Exactitud = 94/100 = **0.94**.

**Ejercicio.** Tienes 5 biopsias por paciente. ¿Qué validación usas?

**Solución.** `GroupKFold`, agrupando por paciente. Todas sus biopsias quedan en el mismo lado.

**Ejercicio.** ROC-AUC de 0.93 y average precision de 0.35 con 2% de positivos. ¿Cuál cuenta mejor la historia?

**Solución.** La segunda. Con clases muy desbalanceadas, ROC-AUC se ve optimista porque hay muchísimos negativos fáciles.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y haz el ejercicio 1 en papel, sin mirar.
- [ ] Aplica 5-fold a un modelo tuyo y compáralo con tu evaluación original.
- [ ] Escribe qué métrica es la correcta para tu problema y por qué.

### Rúbrica: lo lograste si puedes decir
- [ ] Aplico k-fold y reporto media y desviación de la métrica
- [ ] Explico por qué accuracy engaña con clases desbalanceadas
- [ ] Justifico qué métrica es la correcta para mi problema concreto

### Tarjetas

- **¿Qué es recall en términos clínicos?**
  La sensibilidad: de los enfermos, cuántos detecté.

- **¿Qué es precisión en términos clínicos?**
  El valor predictivo positivo: de los que señalé, cuántos lo eran.

- **¿Por qué engaña la exactitud con clases raras?**
  Porque decir siempre "no" acierta casi todo sin detectar ningún caso.

- **Varias muestras por paciente, ¿qué validación usas?**
  GroupKFold, para que un paciente no quede en ambos lados.

- **¿Cómo eliges la métrica?**
  Preguntando qué error es más caro.


## 13.4 Datos desbalanceados

**Por qué importa:** En datos biomédicos la clase de interés casi siempre es la rara: el paciente enfermo, la muestra positiva. Un modelo que ignora esa clase puede tener 95% de accuracy y ser inútil.

En salud casi todo está **desbalanceado**: por cada enfermo hay muchos sanos. Un modelo sin cuidado aprende a decir "sano".

### Qué hacer, en este orden
1. **Usa la métrica correcta** (recall, precisión, average precision). Muchas veces ese era el único problema.
2. **Mueve el umbral**. El modelo da una probabilidad; el corte de 0.5 es solo una costumbre. Bajarlo a 0.2 detecta más casos, con más falsas alarmas.
3. **Pesa las clases**: `class_weight="balanced"` hace que equivocarse en la clase rara cueste más.
4. **Remuestrea**: quitar de la mayoría o crear de la minoría (**SMOTE** genera casos sintéticos entre vecinos).

### Reglas de SMOTE
- Solo sobre el **entrenamiento**, dentro de cada partición. Nunca sobre la prueba.
- Con miles de genes y pocas muestras suele empeorar.
- Descuadra las probabilidades: ya no representan el riesgo real.

### Ejemplo
Elegir el umbral según una condición clínica: *quiero detectar al menos el 85%*.
```python
import numpy as np
from sklearn.datasets import make_classification
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import precision_score, recall_score
X, y = make_classification(4000, 10, n_informative=5, weights=[.93], random_state=5)
Xe, Xp, ye, yp = train_test_split(X, y, test_size=.4, stratify=y, random_state=0)
prob = LogisticRegression().fit(Xe, ye).predict_proba(Xp)[:, 1]
print("umbral  recall  precisión  señalados")
for u in (.5, .3, .2, .1, .05):
    pred = prob >= u
    print(f"{u:5}   {recall_score(yp,pred):.2f}    {precision_score(yp,pred):.2f}       {pred.sum()}")
```
Al bajar el umbral sube el recall y baja la precisión. No hay umbral perfecto: hay uno **adecuado para tu caso**.

### Ejercicios

**Ejercicio.** En el ejemplo, ¿qué umbral elegirías para un tamizaje, donde después viene un examen barato que confirma?

**Solución.** Uno bajo, el que alcance el recall deseado. Una falsa alarma solo cuesta un examen barato, y perder un caso cuesta mucho más.

**Ejercicio.** Un compañero aplica SMOTE a todos los datos y luego separa. ¿Qué error comete?

**Solución.** Fuga: los casos sintéticos se crearon mezclando casos que quedaron en la prueba. El resultado sale inflado.

**Ejercicio.** ¿El umbral se elige mirando el conjunto de prueba?

**Solución.** No. Se elige con validación, y la prueba se usa una sola vez al final.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y agrega `class_weight="balanced"`. Compara con mover el umbral.
- [ ] Aplica el orden de 4 pasos a un problema tuyo desbalanceado.
- [ ] Escribe qué umbral elegirías y cómo se lo explicarías a un médico.

### Rúbrica: lo lograste si puedes decir
- [ ] Apliqué una técnica de balanceo y medí su efecto en recall
- [ ] Sé por qué SMOTE nunca debe aplicarse al conjunto de prueba
- [ ] Ajusto el umbral de decisión conscientemente según el costo del error

### Tarjetas

- **¿Qué intentas primero con clases desbalanceadas?**
  Cambiar a la métrica correcta y ajustar el umbral.

- **Si bajas el umbral, ¿qué pasa con recall y precisión?**
  Sube el recall y baja la precisión.

- **¿Sobre qué datos se aplica SMOTE?**
  Solo sobre el entrenamiento, dentro de cada partición.

- **¿Qué hace class_weight="balanced"?**
  Da más peso a los errores en la clase minoritaria.


## 13.5 Selección de variables

**Por qué importa:** Menos variables bien elegidas dan un modelo más simple, más rápido y más fácil de explicar. En contextos clínicos, la explicabilidad no es opcional.

En genómica tienes 20.000 genes y 100 muestras. Con más variables que muestras, un modelo siempre encuentra patrones... que son casualidad. Hay que **elegir**.

### Tres familias
| Tipo | Idea | Ejemplo |
|---|---|---|
| **Filtro** | mide cada variable por separado | ANOVA, varianza |
| **Envoltura** | prueba subconjuntos con un modelo | RFE |
| **Integrado** | el modelo elige al entrenar | LASSO |

### Regularización: penalizar coeficientes grandes
- **L1 (LASSO)**: lleva muchos a **cero exacto**. Selecciona.
- **L2 (Ridge)**: los encoge sin eliminarlos. Reparte entre variables parecidas.
- **Elastic Net**: mezcla de las dos. Muy usada en genómica.

En scikit-learn, `C` es lo contrario de la fuerza: **C pequeño = más penalización**.

### Multicolinealidad
Dos genes que suben y bajan juntos llevan la misma información. LASSO elige uno casi al azar. Por eso, que un gen quede fuera **no** significa que no importe.

> La selección va **dentro** de la validación cruzada. Es la fuga que viste el lunes.

### Ejemplo
```python
import numpy as np, warnings; warnings.filterwarnings("ignore")
from sklearn.datasets import make_classification
from sklearn.svm import LinearSVC        # clasificador lineal con penalización L1
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import cross_val_score
X, y = make_classification(120, 500, n_informative=8, n_redundant=0, shuffle=False, random_state=2)
print("    C   genes elegidos   AUC validada")
for C in (.02, .05, .1, .5, 5):
    m = make_pipeline(StandardScaler(), LinearSVC(penalty="l1", dual=False, C=C, max_iter=5000))
    auc = cross_val_score(m, X, y, cv=5, scoring="roc_auc").mean()
    n = (m.fit(X, y)[-1].coef_ != 0).sum()
    print(f"{C:5}   {n:10d}        {auc:.2f}")
```
Más variables no significa mejor modelo. Para una regresión logística con L1, la opción cambió de nombre: `penalty="l1"` en versiones anteriores a la 1.8 y `l1_ratio=1` desde la 1.8.

### Ejercicios

**Ejercicio.** Corres LASSO dos veces con muestras distintas y elige genes distintos. ¿Qué concluyes?

**Solución.** La selección es inestable, algo normal con genes correlacionados y pocas muestras. Conviene repetir con muchos remuestreos y quedarse con los que salen elegidos con frecuencia.

**Ejercicio.** ¿L1 o L2? (a) quieres un panel de 10 genes para un kit; (b) solo quieres la mejor predicción y sospechas que muchos genes aportan un poco.

**Solución.** (a) L1, porque deja pocos. (b) L2, porque conserva todos con peso pequeño.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y mira cómo cambia el número de genes con C.
- [ ] Aplica RFE o LASSO a tu dataset, dentro de un Pipeline.
- [ ] Busca 3 genes elegidos en GeneCards: ¿tiene sentido biológico?

### Rúbrica: lo lograste si puedes decir
- [ ] Apliqué RFE y comparé su selección con mi criterio experto
- [ ] Explico la diferencia entre regularización L1 y L2
- [ ] Sé por qué la selección de variables debe ir dentro de la validación cruzada

### Tarjetas

- **¿Qué diferencia hay entre L1 y L2?**
  L1 lleva coeficientes a cero y selecciona; L2 los encoge pero conserva todos.

- **En scikit-learn, ¿C pequeño es más o menos regularización?**
  Más regularización.

- **¿Qué es la multicolinealidad?**
  Variables muy correlacionadas que llevan la misma información.

- **LASSO dejó fuera un gen. ¿No es importante?**
  No se puede concluir: pudo elegir otro correlacionado con él.


## 13.6 Práctica en Kaggle

**Por qué importa:** Una competencia te obliga a tomar decisiones de principio a fin y te da una medida objetiva contra otros. Además, un notebook público bien hecho es material de portafolio.

Kaggle es una plataforma con competencias de datos. Para tu portafolio no importa el puesto: importa el **notebook** bien explicado.

### Flujo de una competencia
1. Lee qué **métrica** usa. Define todo lo demás.
2. Haz un modelo sencillo y envíalo **hoy**. Es tu línea base.
3. Mejora un paso a la vez, midiendo con validación cruzada.
4. Confía en **tu validación**, no en la tabla pública: ella usa solo una parte de los datos.

### Qué hace bueno un notebook
Títulos que cuentan la historia, una conclusión después de cada gráfico y las ideas que **no** funcionaron.

### Ejemplo
Línea base lista para Titanic (dentro de Kaggle):
```python
import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import cross_val_score

# En Kaggle: panel derecho, "Copy file path" si la ruta es distinta
ruta = "/kaggle/input/titanic/"
tr, te = pd.read_csv(ruta + "train.csv"), pd.read_csv(ruta + "test.csv")
num, cat = ["Age", "Fare", "SibSp", "Parch"], ["Sex", "Pclass", "Embarked"]
prep = make_column_transformer(
    (SimpleImputer(strategy="median"), num),
    (make_pipeline(SimpleImputer(strategy="most_frequent"), OneHotEncoder(handle_unknown="ignore")), cat))
m = make_pipeline(prep, RandomForestClassifier(300, min_samples_leaf=3, random_state=0))
print(cross_val_score(m, tr[num+cat], tr["Survived"], cv=5).mean())
m.fit(tr[num+cat], tr["Survived"])
pd.DataFrame({"PassengerId": te.PassengerId, "Survived": m.predict(te[num+cat])}).to_csv("submission.csv", index=False)
```

### Pasos de hoy
- [ ] Crea tu cuenta en Kaggle, entra a Titanic y envía la línea base.
- [ ] Haz 2 mejoras y anota cuánto cambió la validación con cada una.
- [ ] Lee 2 notebooks bien votados (con el traductor del navegador) y anota una idea de cada uno.
- [ ] Publica tu notebook con conclusiones en español.

### Rúbrica: lo lograste si puedes decir
- [ ] Envié al menos una predicción y aparezco en el leaderboard
- [ ] Leí 2 notebooks ajenos y anoté 3 técnicas nuevas
- [ ] Mi notebook está documentado y publicado

### Tarjetas

- **¿Qué miras primero en una competencia de Kaggle?**
  La métrica de evaluación.

- **¿Qué es una línea base?**
  Un modelo sencillo contra el que se comparan las mejoras.

- **¿En qué confías más: la tabla pública o tu validación cruzada?**
  En tu validación cruzada.


# Semana 14: Machine Learning intermedio-avanzado


## 14.1 SVM y modelos de ensamble

**Por qué importa:** Random Forest y Gradient Boosting son, en la práctica, los modelos que más ganan competencias y más se usan en empresas para datos tabulares.

Un **ensamble** junta muchos modelos sencillos. Es lo que mejor funciona en datos de tablas.

### Dos formas de juntar
- **Bagging** (Random Forest): muchos árboles **en paralelo**, cada uno con filas y variables al azar. Se promedian. Reduce el sobreajuste.
- **Boosting** (Gradient Boosting, XGBoost, LightGBM): árboles **uno tras otro**; cada uno corrige los errores del anterior. Más potente y más fácil de sobreajustar.

### Ajustes que importan
| Parámetro | Efecto |
|---|---|
| `n_estimators` | número de árboles |
| `max_depth` | profundidad: menos = más simple |
| `learning_rate` | cuánto corrige cada árbol; bajo = más lento y estable |

### SVM
Busca la frontera que deja el **margen más ancho** entre clases. Con el *kernel* RBF traza fronteras curvas. Funciona bien con pocas muestras y muchas variables, por eso se usa en genómica. Exige escalar.

### ¿Cuándo no usar un ensamble?
Si una regresión logística da casi lo mismo, úsala: es más fácil de explicar, y en salud eso pesa.

### Ejemplo
```python
import time
from sklearn.datasets import load_breast_cancer
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import cross_val_score
X, y = load_breast_cancer(return_X_y=True)
modelos = {
 "Logística":     make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)),
 "SVM RBF":       make_pipeline(StandardScaler(), SVC()),
 "Random Forest": RandomForestClassifier(100, random_state=0),
 "Boosting":      HistGradientBoostingClassifier(random_state=0)}
for n, m in modelos.items():
    t = time.time(); s = cross_val_score(m, X, y, cv=5, scoring="roc_auc")
    print(f"{n:14s} AUC {s.mean():.3f} ± {s.std():.3f}   {time.time()-t:.1f} s")
```
Compara las diferencias con el ±: aquí el modelo más simple no se queda atrás.

### Ejercicios

**Ejercicio.** ¿Por qué Random Forest usa un subconjunto de variables al azar en cada corte?

**Solución.** Para que los árboles sean distintos entre sí. Si todos usaran la misma variable fuerte, serían casi iguales y promediarlos no ayudaría.

**Ejercicio.** Un modelo da AUC 0.912 ± 0.03 y otro 0.918 ± 0.03. ¿Cuál es mejor?

**Solución.** No se puede afirmar: la diferencia es mucho menor que la variación. Elige por sencillez, velocidad o interpretabilidad.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y cambia `max_depth` y `n_estimators`.
- [ ] Compara los 4 modelos en tu dataset con la misma validación.
- [ ] Justifica por escrito cuál elegirías, incluyendo tiempo y facilidad de explicar.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico la diferencia entre bagging y boosting
- [ ] Comparé dos ensambles con la misma validación y sé cuál conviene y por qué
- [ ] Identifico los 3 hiperparámetros que más afectan a un Gradient Boosting

### Tarjetas

- **¿Qué diferencia hay entre bagging y boosting?**
  Bagging entrena árboles en paralelo y promedia; boosting los entrena en secuencia corrigiendo errores.

- **¿Qué hace learning_rate en boosting?**
  Controla cuánto corrige cada árbol; bajo es más lento y estable.

- **¿Qué busca un SVM?**
  La frontera con el margen más ancho entre clases.

- **Dos modelos difieren menos que su desviación. ¿Cuál eliges?**
  El más simple o fácil de explicar.


## 14.2 Clustering avanzado

**Por qué importa:** k-means asume grupos esféricos y del mismo tamaño. Cuando tus datos no son así (frecuente en expresión génica), DBSCAN y el clustering jerárquico encuentran lo que k-means no ve.

**Agrupar** (*clustering*) es encontrar grupos sin que nadie te diga cuáles son. El riesgo: **siempre** devuelve grupos, aunque no existan.

| Método | Cómo funciona | Bueno para | Límite |
|---|---|---|---|
| **k-means** | asigna al centro más cercano | grupos redondos de tamaño similar | hay que decir k |
| **Jerárquico** | une de a pares, forma un árbol | pocas muestras, ver relaciones | lento con muchos datos |
| **DBSCAN** | une zonas densas | formas raras, detectar ruido | sensible a sus parámetros |

### ¿Cuántos grupos?
- **Codo**: donde agregar grupos deja de ayudar.
- **Silueta**: de -1 a 1. Cerca de 1, grupos claros; cerca de 0, se tocan.

### En bioinformática
El mapa de calor con dendrograma es clustering jerárquico. Usa correlación como distancia para agrupar genes por **patrón**, no por nivel. `ward` da grupos compactos.

### ¿Son reales los grupos?
Repite quitando una parte de los datos. Si los grupos cambian mucho, no te fíes.

### Ejemplo
```python
from sklearn.datasets import make_moons, make_blobs
from sklearn.cluster import KMeans, DBSCAN
from sklearn.metrics import silhouette_score, adjusted_rand_score
X, real = make_moons(300, noise=.06, random_state=0)     # dos medias lunas
km = KMeans(2, n_init=10, random_state=0).fit_predict(X)
db = DBSCAN(eps=.2, min_samples=5).fit_predict(X)
print("Acuerdo con los grupos reales (1 = perfecto)")
print("  k-means:", round(adjusted_rand_score(real, km), 2))
print("  DBSCAN: ", round(adjusted_rand_score(real, db), 2), "| ruido:", (db == -1).sum())

B, _ = make_blobs(300, centers=4, random_state=4, cluster_std=.9)
print("\nk  silueta")
for k in range(2, 7):
    print(k, round(silhouette_score(B, KMeans(k, n_init=10, random_state=0).fit_predict(B)), 2))
```
Los datos se crearon con 4 grupos, pero la silueta prefiere 3, porque dos están casi pegados. La métrica orienta; no decide por ti.

### Ejercicios

**Ejercicio.** DBSCAN te dice que todos los puntos son ruido. ¿Qué parámetro cambias y hacia dónde?

**Solución.** `eps` es muy pequeño: súbelo. (También puede ser que `min_samples` sea muy alto.) Revisa además que los datos estén escalados.

**Ejercicio.** Agrupas muestras de RNA-seq y los grupos coinciden con la **fecha de secuenciación**, no con la enfermedad. ¿Qué encontraste?

**Solución.** Un **efecto de lote** (*batch*): una diferencia técnica, no biológica. Se incluye el lote en el diseño del análisis (en DESeq2, `~ lote + condicion`).

### Pasos de hoy
- [ ] Ejecuta el ejemplo y cambia `eps` a 0.05 y a 1. Mira qué pasa.
- [ ] Aplica jerárquico y k-means a tus datos de expresión y compara.
- [ ] Revisa si los grupos coinciden con alguna variable técnica.

### Rúbrica: lo lograste si puedes decir
- [ ] Apliqué DBSCAN y ajusté sus parámetros conscientemente
- [ ] Sé leer un dendrograma y decidir dónde cortarlo
- [ ] Comparo métodos de clustering con una métrica objetiva, no solo visualmente

### Tarjetas

- **¿Qué ventaja tiene DBSCAN sobre k-means?**
  Encuentra formas irregulares, detecta ruido y no pide el número de grupos.

- **¿Qué mide el coeficiente de silueta?**
  Qué tan separados y compactos son los grupos, de -1 a 1.

- **¿Qué es un efecto de lote?**
  Una diferencia técnica (fecha, equipo) que se confunde con una biológica.

- **¿Un algoritmo de clustering puede dar grupos que no existen?**
  Sí, siempre devuelve grupos; hay que comprobar que sean estables.


## 14.3 PCA y UMAP sobre datos nuevos

**Por qué importa:** Ya hiciste PCA en tu TFM y en bioestadística. Aplicarlo a datos distintos confirma que entendiste el concepto y no solo reutilizaste código.

Con 20.000 genes no puedes dibujar nada. **Reducir dimensiones** resume todo en 2 o 3 ejes.

### PCA
Busca las direcciones donde los datos más varían. PC1 es la principal, PC2 la siguiente, y no se repiten entre sí.
- **Varianza explicada**: cuánta información conserva cada eje. *PC1 = 45%* es mucho.
- **Cargas** (*loadings*): qué variables pesan en cada eje.
- Escala antes, salvo que todas las variables tengan la misma unidad y lo hayas decidido.

### UMAP y t-SNE
Muestran **vecindarios**: quién se parece a quién. Son los mapas de célula única. Pero **no** se leen como un mapa normal:

> En UMAP y t-SNE, la **distancia entre grupos** y el **tamaño** de los grupos no son confiables. Cambian con los parámetros.

### Cuál usar
- PCA: control de calidad, detectar lotes, pasos previos a un modelo.
- UMAP: visualizar muchos puntos (miles de células).
- Lo habitual: PCA a 30 o 50 ejes y después UMAP.

### Ejemplo
```python
import numpy as np, matplotlib.pyplot as plt
from sklearn.datasets import load_wine
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler
d = load_wine(); X = d.data
print("Sin escalar, PC1 explica:", PCA(2).fit(X).explained_variance_ratio_[0].round(3), "<- domina una variable de números grandes")
Z = StandardScaler().fit_transform(X)
p = PCA(2).fit(Z); T = p.transform(Z)
print("Escalado, PC1 y PC2:", p.explained_variance_ratio_.round(3))
orden = np.argsort(-abs(p.components_[0]))[:3]
print("Pesan más en PC1:", [d.feature_names[i] for i in orden])
fig, ax = plt.subplots(figsize=(5.5, 4))
for c in range(3): ax.scatter(*T[d.target == c].T, label=f"Tipo {c+1}", s=18)
ax.set_xlabel(f"PC1 ({p.explained_variance_ratio_[0]:.0%})"); ax.set_ylabel(f"PC2 ({p.explained_variance_ratio_[1]:.0%})")
ax.legend(); plt.show()
```
Para UMAP, en tu equipo o en Colab: `pip install umap-learn`.

### Ejercicios

**Ejercicio.** En un PCA de RNA-seq, una muestra tratada cae en medio de los controles. Da dos explicaciones.

**Solución.** Pudo haber un intercambio de etiquetas, o el tratamiento no funcionó en esa muestra. Se revisa el registro del laboratorio y genes conocidos antes de decidir nada. No se elimina solo porque estorba.

**Ejercicio.** Un informe dice: "en el UMAP, las células T están más lejos de las B que de los monocitos, así que son más distintas". ¿Es válido?

**Solución.** No. La distancia entre grupos en UMAP no es confiable. Se compara en el espacio original o con PCA.

### Pasos de hoy
- [ ] Ejecuta el ejemplo.
- [ ] Aplica PCA a datos tuyos y mira qué variables pesan en PC1.
- [ ] Prueba UMAP con `n_neighbors` 5 y 50, y observa cómo cambia el mapa con los mismos datos.

### Rúbrica: lo lograste si puedes decir
- [ ] Apliqué PCA y UMAP al mismo dataset y comparé resultados
- [ ] Interpreto los loadings de un componente principal
- [ ] Sé qué no se puede concluir de las distancias en un gráfico t-SNE o UMAP

### Tarjetas

- **¿Qué es la varianza explicada en PCA?**
  El porcentaje de la variación total que conserva cada componente.

- **¿Qué NO puedes concluir de un UMAP?**
  Nada a partir de la distancia entre grupos ni de su tamaño.

- **¿Por qué escalar antes de PCA?**
  Para que las variables con números grandes no dominen.

- **¿Qué son las cargas (loadings)?**
  El peso de cada variable en un componente.


## 14.4 Pipelines de scikit-learn

**Por qué importa:** Un Pipeline encadena preprocesamiento y modelo en un solo objeto. Evita el error más común y más silencioso: aplicar una transformación distinta en entrenamiento y en producción.

Un **Pipeline** junta preprocesamiento y modelo en un solo objeto. Es la forma correcta de trabajar, por tres razones:

1. **Evita la fuga**: en cada partición aprende el escalado solo con el entrenamiento.
2. **No olvidas pasos** al predecir con datos nuevos.
3. **Se guarda completo** en un archivo.

### ColumnTransformer
Trata cada tipo de columna a su manera: a los números, mediana y escalado; a las categorías, one-hot.

### Buscar los mejores ajustes
`GridSearchCV` prueba combinaciones con validación cruzada. Para referirte a un ajuste dentro del pipeline usas **doble guion bajo**: `modelo__C`.

Si hay muchas combinaciones, `RandomizedSearchCV` prueba un número fijo al azar: casi igual de bueno y mucho más rápido.

### Ejemplo
```python
import pandas as pd, numpy as np, joblib
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GridSearchCV
rng = np.random.default_rng(0); n = 400
df = pd.DataFrame({"edad": rng.integers(30, 85, n).astype(float), "albumina": rng.normal(3.8, .4, n),
                   "acceso": rng.choice(["fístula", "catéter"], n, p=[.7, .3])})
riesgo = -1 + .04*(df.edad-60) - 1.5*(df.albumina-3.8) + 1.2*(df.acceso == "catéter")
y = (rng.random(n) < 1/(1+np.exp(-riesgo))).astype(int)
df.loc[rng.choice(n, 25, replace=False), "albumina"] = np.nan

prep = ColumnTransformer([
    ("num", Pipeline([("nulos", SimpleImputer(strategy="median")), ("esc", StandardScaler())]), ["edad", "albumina"]),
    ("cat", OneHotEncoder(handle_unknown="ignore"), ["acceso"])])
pipe = Pipeline([("prep", prep), ("modelo", LogisticRegression())])
busca = GridSearchCV(pipe, {"modelo__C": [.01, .1, 1, 10]}, cv=5, scoring="roc_auc").fit(df, y)
print("Mejor:", busca.best_params_, "AUC:", round(busca.best_score_, 2))

joblib.dump(busca.best_estimator_, "modelo.joblib")
nuevo = pd.DataFrame({"edad": [78], "albumina": [None], "acceso": ["catéter"]}).astype({"albumina": float})
print("Riesgo del paciente nuevo:", joblib.load("modelo.joblib").predict_proba(nuevo)[0, 1].round(2))
```

> **Si ves muchos avisos amarillos en tu computador.** Desde scikit-learn 1.10, `C` está cambiando de nombre a `alpha`, que es su inverso (`alpha = 1/C`). El código funciona igual. Un *FutureWarning* avisa de un cambio futuro: no es un error.
Los datos son simulados. El paciente nuevo tiene un valor faltante y el pipeline lo resuelve solo.

### Ejercicios

**Ejercicio.** ¿Para qué sirve `handle_unknown="ignore"`?

**Solución.** Para que no falle si en producción aparece una categoría que no estaba en el entrenamiento, por ejemplo un tipo de acceso nuevo.

**Ejercicio.** Quieres probar también estrategia de nulos "mean" y "median". ¿Cómo se llama ese parámetro en la búsqueda?

**Solución.** `prep__num__nulos__strategy`: se sigue el camino de nombres, separado por doble guion bajo.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y agrega la búsqueda de la estrategia de nulos.
- [ ] Reescribe un flujo tuyo como un solo Pipeline.
- [ ] Guárdalo, cárgalo en otro script y comprueba que predice igual.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi flujo completo está en un solo objeto Pipeline
- [ ] Uso ColumnTransformer para tratar distinto numéricas y categóricas
- [ ] Guardé y recargué el pipeline y produce las mismas predicciones

### Tarjetas

- **¿Qué tres ventajas tiene un Pipeline?**
  Evita la fuga de datos, no se olvidan pasos y se guarda completo.

- **¿Para qué sirve ColumnTransformer?**
  Para aplicar transformaciones distintas según el tipo de columna.

- **¿Cómo nombras el C del paso "modelo" en GridSearchCV?**
  modelo__C (doble guion bajo).

- **¿Qué hace handle_unknown="ignore"?**
  Evita el error si aparece una categoría nueva.


## 14.5 Interpretabilidad de modelos

**Por qué importa:** En salud, un modelo que nadie puede explicar no se aprueba. SHAP responde 'por qué el modelo predijo esto para este paciente', y cada vez se pide más.

Un médico no va a usar un modelo que dice "riesgo 82%" sin explicar por qué. **Interpretar** es responder dos preguntas:

- **Global**: ¿qué variables pesan en general?
- **Local**: ¿por qué **este** paciente salió con 82%?

### Importancia por permutación
Desordenas una columna al azar y miras cuánto empeora el modelo. Si empeora mucho, era importante. Sirve para cualquier modelo. La importancia que traen los árboles por defecto favorece a las variables con muchos valores: no te fíes solo de ella.

### SHAP
Reparte la predicción entre las variables, como repartir una cuenta según lo que consumió cada uno. La suma de las partes da la predicción.
- `summary_plot`: visión global.
- `waterfall`: un caso explicado.

### El límite que no puedes olvidar
> SHAP explica **el modelo**, no la **realidad**. Que "usar catéter" suba el riesgo en el modelo no prueba que el catéter lo cause.

### Ejemplo
```python
from sklearn.datasets import load_breast_cancer
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.inspection import permutation_importance
d = load_breast_cancer()
Xe, Xp, ye, yp = train_test_split(d.data, d.target, random_state=0, stratify=d.target)
m = RandomForestClassifier(100, random_state=0).fit(Xe, ye)
print("Exactitud:", round(m.score(Xp, yp), 3))
r = permutation_importance(m, Xp, yp, n_repeats=5, random_state=0)
for i in r.importances_mean.argsort()[::-1][:5]:
    print(f"{d.feature_names[i]:22s} {r.importances_mean[i]:.3f}   (nativa {m.feature_importances_[i]:.3f})")
```
Los valores salen muy bajos: muchas variables están correlacionadas y, si dañas una, el modelo usa otra.

SHAP, en tu equipo o en Colab:
```python
import shap
exp = shap.TreeExplainer(m)(Xp)
shap.plots.beeswarm(exp[:, :, 1])      # global
shap.plots.waterfall(exp[0, :, 1])     # un caso
```

### Ejercicios

**Ejercicio.** Explica a un médico: riesgo base 20%; edad +12, albúmina baja +18, fístula -5.

**Solución.** "En promedio, estos pacientes tienen un riesgo de 20%. En este caso el modelo da 45%. Sube sobre todo por la albúmina baja, y también por la edad. Tener fístula lo baja un poco. Es una estimación para priorizar, no un diagnóstico."

**Ejercicio.** El modelo predice menor mortalidad en neumonía para los asmáticos. ¿Qué pudo pasar?

**Solución.** Es un caso real: a los asmáticos los ingresaban directo a cuidados intensivos, y por eso morían menos. El modelo aprendió el efecto del tratamiento, no el riesgo. Sin interpretarlo, habría sido peligroso.

### Pasos de hoy
- [ ] Ejecuta el ejemplo.
- [ ] Aplica SHAP a un modelo tuyo en Colab y guarda el gráfico global.
- [ ] Elige un caso y explícalo en 4 frases, como al médico.

### Rúbrica: lo lograste si puedes decir
- [ ] Generé un summary_plot de SHAP para uno de mis modelos
- [ ] Explico una predicción individual en lenguaje no técnico
- [ ] Sé por qué la importancia nativa de los árboles puede ser engañosa

### Tarjetas

- **¿Cómo funciona la importancia por permutación?**
  Desordena una columna y mide cuánto empeora el modelo.

- **¿SHAP demuestra causalidad?**
  No: explica el modelo, no la realidad.

- **¿Qué diferencia hay entre interpretación global y local?**
  Global: qué pesa en general. Local: por qué salió esta predicción concreta.

- **¿Por qué una variable importante puede salir con importancia baja?**
  Porque hay otra correlacionada que la reemplaza.


## 14.6 Sube de nivel tu proyecto de ML propio

**Por qué importa:** Mejorar tu propio repositorio con técnicas profesionales cuenta una historia de portafolio mucho más fuerte que repetir otro dataset de juguete: muestra progreso real.

Hoy haces una **auditoría** de tu proyecto de clasificación con expresión génica, como si fuera de otra persona.

### Lista de auditoría
1. ¿Se separaron los datos **antes** de escalar o elegir genes?
2. ¿Hay validación cruzada con media y desviación?
3. ¿La métrica es la adecuada si hay desbalance?
4. ¿Hay una línea base sencilla para comparar?
5. ¿Se puede repetir (semilla, versiones)?
6. ¿Se explica qué genes pesan y si tiene sentido biológico?

### Si tu resultado baja
Es posible que al corregir una fuga pases de 0.99 a 0.93. **Es una buena noticia y una gran historia**: encontraste el error, lo corregiste y ahora el número es creíble.

### Ejemplo
Cómo contarlo en el README:

> **Versión 2.** Al revisar el proyecto encontré que seleccionaba los genes antes de separar los datos, lo que inflaba el resultado. Pasé todo a un Pipeline con validación cruzada. El AUC bajó de [valor anterior] a [valor nuevo], y ahora refleja mejor lo que pasaría con muestras nuevas.

### Pasos de hoy
- [ ] Pasa la lista de auditoría y anota cada falla.
- [ ] Corrígelas en una rama aparte: Pipeline, validación y métricas.
- [ ] Agrega interpretabilidad y busca 5 genes en la literatura.
- [ ] Actualiza el README con la comparación honesta y une la rama.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi proyecto de ML usa Pipeline y validación cruzada
- [ ] Incluye interpretabilidad con SHAP
- [ ] El README compara métricas del antes y el después con honestidad

### Tarjetas

- **¿Qué es lo primero que auditas en un proyecto de ML con genes?**
  Que la selección de genes y el escalado ocurran después de separar los datos.

- **Corriges una fuga y el AUC baja. ¿Es malo?**
  No: el número nuevo es creíble, y demuestra criterio.


# Semana 15: Deep Learning con PyTorch


## 15.1 Redes neuronales: repaso conceptual

**Por qué importa:** Ya construiste una CNN en TensorFlow para tu proyecto de malaria. Refrescar el concepto antes de cambiar de framework evita confundir 'lo que sé' con 'lo que memoricé de una librería'.

Una **red neuronal** es una cadena de operaciones sencillas. Cada **neurona** multiplica sus entradas por unos pesos, suma y aplica una función que decide cuánto "se activa".

### Cómo aprende, en 4 pasos
1. **Hacia adelante**: entran los datos, sale una predicción.
2. **Pérdida**: mide qué tan lejos quedó de la respuesta.
3. **Hacia atrás** (*retropropagación*): calcula cuánto contribuyó cada peso al error.
4. **Ajuste**: mueve cada peso un poquito para reducir el error.

Y se repite miles de veces.

### Vocabulario
- **Activación**: ReLU en las capas internas (deja pasar lo positivo). Sigmoide para sí o no; softmax para varias clases.
- **Tasa de aprendizaje**: el tamaño del paso. Muy alta: salta y no llega. Muy baja: tarda una eternidad.
- **Lote** (*batch*): cuántos ejemplos mira antes de ajustar.
- **Época**: una pasada por todos los datos.

> Sin la función de activación, muchas capas equivalen a una sola: la red no podría aprender curvas.

### Ejemplo
Una red completa hecha a mano, para ver que no hay magia. Aprende XOR, algo que una recta no puede separar:
```python
import numpy as np
rng = np.random.default_rng(1)
X = np.array([[0,0],[0,1],[1,0],[1,1]]); y = np.array([[0],[1],[1],[0]])
sig = lambda z: 1/(1+np.exp(-z))
W1, b1 = rng.normal(size=(2,4)), np.zeros(4)
W2, b2 = rng.normal(size=(4,1)), np.zeros(1)
for epoca in range(5001):
    h = np.tanh(X@W1 + b1); p = sig(h@W2 + b2)            # 1. adelante
    perdida = -np.mean(y*np.log(p) + (1-y)*np.log(1-p))   # 2. pérdida
    d2 = (p-y)/4; d1 = (d2@W2.T)*(1-h**2)                 # 3. atrás
    W2 -= .5*h.T@d2; b2 -= .5*d2.sum(0)                   # 4. ajuste
    W1 -= .5*X.T@d1; b1 -= .5*d1.sum(0)
    if epoca % 1000 == 0: print(epoca, round(perdida, 4))
print("Predicciones:", p.ravel().round(2))
```

### Ejercicios

**Ejercicio.** La pérdida sube y baja sin control, y a veces da `nan`. ¿Qué cambias primero?

**Solución.** Bajar la tasa de aprendizaje (por ejemplo, dividir entre 10). Si sigue, revisar que los datos estén escalados.

**Ejercicio.** 1.000 imágenes, lotes de 50, 10 épocas. ¿Cuántas veces se ajustan los pesos?

**Solución.** 1.000 / 50 = 20 ajustes por época; × 10 = **200**.

**Ejercicio.** ¿Qué activación de salida usas? (a) célula parasitada o no; (b) uno de 8 tipos de célula; (c) predecir la edad.

**Solución.** (a) sigmoide, (b) softmax, (c) ninguna (salida lineal).

### Pasos de hoy
- [ ] Ejecuta el ejemplo y cambia la tasa (0.5) por 0.01 y por 20.
- [ ] Dibuja en papel los 4 pasos del aprendizaje.
- [ ] Abre tu proyecto CNN de malaria y ubica en el código: capas, activación, pérdida, optimizador, épocas y lote.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico qué hace la retropropagación sin recurrir a fórmulas
- [ ] Identifico en mi propio código de malaria dónde está cada concepto
- [ ] Sé qué pasa si el learning rate es demasiado alto

### Tarjetas

- **¿Cuáles son los 4 pasos del entrenamiento de una red?**
  Hacia adelante, calcular la pérdida, retropropagar y ajustar los pesos.

- **¿Qué pasa si la tasa de aprendizaje es muy alta?**
  La pérdida oscila o se dispara y no converge.

- **¿Qué es una época?**
  Una pasada completa por los datos de entrenamiento.

- **¿Para qué sirve la función de activación?**
  Para que la red aprenda relaciones no lineales.

- **¿Softmax o sigmoide para 8 clases excluyentes?**
  Softmax.


## 15.2 Tensores y autograd

**Por qué importa:** Un tensor es como un array de NumPy, pero PyTorch puede derivarlo automáticamente. Ese cálculo automático de gradientes es lo que hace posible entrenar una red.

Un **tensor** es un arreglo de NumPy con dos superpoderes: puede vivir en la GPU y **recuerda** las operaciones para calcular derivadas solo.

Usa **Google Colab** para estos días: ya trae PyTorch y ofrece GPU gratis. Menú *Entorno de ejecución, Cambiar tipo, GPU*.

### Formas
La mitad de los errores en PyTorch son de forma. Imprime `x.shape` siempre.
- Tabla: `(muestras, variables)`
- Imágenes: `(lote, canales, alto, ancho)`. En Keras, los canales van al final.

### Autograd
1. Marcas un tensor con `requires_grad=True`.
2. Haces operaciones.
3. Llamas `.backward()`.
4. La derivada queda en `.grad`.

`with torch.no_grad():` apaga ese registro: úsalo al predecir, ahorra memoria.

### CPU y GPU
Modelo y datos deben estar en el **mismo** dispositivo. Si no, error.

### Ejemplo
```python
import torch
dispositivo = "cuda" if torch.cuda.is_available() else "cpu"
print("Usando:", dispositivo)

x = torch.rand(8, 3, 64, 64)          # 8 imágenes RGB de 64x64
print(x.shape, x.dtype)
print(x.flatten(1).shape)             # (8, 12288): lista para una capa densa

# Derivada de y = x² + 3x en x = 2  →  2x + 3 = 7
a = torch.tensor(2.0, requires_grad=True)
y = a**2 + 3*a
y.backward()
print(a.grad)                         # tensor(7.)

m = torch.rand(4, 5).to(dispositivo)
print(m.device)
```

### Ejercicios

**Ejercicio.** Tienes un tensor `(32, 64, 64, 3)` que viene de Keras. ¿Cómo lo pasas al orden de PyTorch?

**Solución.** `x.permute(0, 3, 1, 2)` da `(32, 3, 64, 64)`. No uses `reshape`: cambiaría la forma, pero revolvería los píxeles.

**Ejercicio.** Calcula a mano la derivada de y = 5x³ en x = 2. ¿Qué dará autograd?

**Solución.** 15x² = 15 × 4 = **60**.

**Ejercicio.** "Expected all tensors to be on the same device". ¿Qué falta?

**Solución.** Mover los datos al mismo dispositivo que el modelo: `x = x.to(dispositivo)`.

### Pasos de hoy
- [ ] Abre Colab, activa la GPU y ejecuta el ejemplo.
- [ ] Comprueba tus derivadas a mano con autograd.
- [ ] Convierte un arreglo de NumPy a tensor (`torch.from_numpy`) y de vuelta.

### Rúbrica: lo lograste si puedes decir
- [ ] Creo y manipulo tensores sin consultar la sintaxis
- [ ] Verifiqué un gradiente calculado a mano contra autograd
- [ ] Sé para qué sirve torch.no_grad()

### Tarjetas

- **¿En qué orden van las dimensiones de una imagen en PyTorch?**
  (lote, canales, alto, ancho).

- **¿Dónde queda la derivada después de backward()?**
  En el atributo .grad del tensor.

- **¿Para qué sirve torch.no_grad()?**
  Para no registrar operaciones al predecir: ahorra memoria y tiempo.

- **¿permute o reshape para mover los canales?**
  permute. reshape revolvería los píxeles.


## 15.3 Tu primera red en PyTorch

**Por qué importa:** Construir una red desde cero te obliga a entender cada pieza. Copiar un modelo ya armado no enseña lo mismo, y se nota en una entrevista técnica.

En Keras escribías `model.fit()`. En PyTorch escribes el ciclo tú. Son 5 líneas que siempre se repiten:

```python
opt.zero_grad()            # 1. borra derivadas anteriores
pred = modelo(x)           # 2. adelante
perdida = criterio(pred, y)# 3. error
perdida.backward()         # 4. atrás
opt.step()                 # 5. ajusta
```

### Por qué zero_grad
PyTorch **suma** las derivadas nuevas a las anteriores. Si no borras, cada paso arrastra los errores viejos.

### Las piezas
- `nn.Module`: la clase de tu red. `__init__` define las capas; `forward` dice cómo pasan los datos.
- `DataLoader`: entrega los datos por lotes y mezclados.
- `Adam`: optimizador que funciona bien sin mucho ajuste.

### train() y eval()
`modelo.train()` al entrenar; `modelo.eval()` al evaluar. Cambian el comportamiento de dropout y batch norm. Olvidar `eval()` da resultados que varían sin razón.

### Ejemplo
```python
import torch
from torch import nn
from torch.utils.data import TensorDataset, DataLoader
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

torch.manual_seed(0)
X, y = load_breast_cancer(return_X_y=True)
Xe, Xp, ye, yp = train_test_split(X, y, test_size=.25, stratify=y, random_state=0)
esc = StandardScaler().fit(Xe)
aT = lambda a: torch.tensor(a, dtype=torch.float32)
datos = DataLoader(TensorDataset(aT(esc.transform(Xe)), aT(ye)), batch_size=32, shuffle=True)

class Red(nn.Module):
    def __init__(self, entradas):
        super().__init__()
        self.capas = nn.Sequential(nn.Linear(entradas, 32), nn.ReLU(), nn.Linear(32, 1))
    def forward(self, x):
        return self.capas(x).squeeze(1)      # sin sigmoide: la aplica la pérdida

red = Red(X.shape[1])
criterio = nn.BCEWithLogitsLoss()
opt = torch.optim.Adam(red.parameters(), lr=1e-3)
for epoca in range(30):
    red.train(); total = 0
    for xb, yb in datos:
        opt.zero_grad()
        perdida = criterio(red(xb), yb)
        perdida.backward()
        opt.step()
        total += perdida.item() * len(xb)
    if epoca % 10 == 9: print(epoca + 1, round(total / len(Xe), 4))

red.eval()
with torch.no_grad():
    prob = torch.sigmoid(red(aT(esc.transform(Xp))))
print("Exactitud:", ((prob > .5).numpy() == yp).mean().round(3))
torch.save(red.state_dict(), "red.pt")
```

### Ejercicios

**Ejercicio.** ¿Por qué no hay sigmoide en `forward`?

**Solución.** Porque `BCEWithLogitsLoss` ya la aplica por dentro, con más estabilidad numérica. Ponerla dos veces hace que aprenda mal. Se aplica aparte al predecir.

**Ejercicio.** Escribe el código para cargar el modelo guardado en otro script.

**Solución.** 
```python
red = Red(30)
red.load_state_dict(torch.load("red.pt"))
red.eval()
```
Hay que crear primero la misma arquitectura, porque `state_dict` guarda solo los pesos.

### Pasos de hoy
- [ ] Ejecuta el ejemplo en Colab.
- [ ] Bórralo y **escribe el ciclo de 5 líneas de memoria**. Repite hasta que salga.
- [ ] Cambia el tamaño de la capa (8, 32, 128) y compara.

### Rúbrica: lo lograste si puedes decir
- [ ] Escribí un bucle de entrenamiento completo sin copiarlo
- [ ] Entiendo por qué hace falta zero_grad() en cada iteración
- [ ] Guardé y recargué un modelo correctamente

### Tarjetas

- **¿Cuáles son las 5 líneas del ciclo de entrenamiento en PyTorch?**
  zero_grad, predicción, pérdida, backward y step.

- **¿Por qué se llama a zero_grad()?**
  Porque PyTorch acumula las derivadas si no se borran.

- **¿Para qué sirve modelo.eval()?**
  Pone dropout y batch norm en modo evaluación.

- **¿Qué guarda state_dict?**
  Solo los pesos; la arquitectura hay que crearla antes de cargar.


## 15.4 CNNs en PyTorch

**Por qué importa:** Comparar la misma arquitectura en dos frameworks distintos demuestra que entiendes el concepto y no solo una librería. Es una historia concreta para una entrevista de deep learning.

Una **CNN** mira la imagen con ventanas pequeñas (**filtros**) que se deslizan. Los primeros filtros detectan bordes; los siguientes, formas; los últimos, objetos como un parásito.

### Piezas
- **Convolución**: `nn.Conv2d(entran, salen, kernel_size=3, padding=1)`.
- **Pooling**: reduce el tamaño a la mitad quedándose con lo más fuerte.
- **Capa final**: convierte lo detectado en la decisión.

### Calcular el tamaño de salida
`(tamaño + 2·padding - kernel) / stride + 1`

Con kernel 3 y padding 1, **no cambia**. Con MaxPool2d(2), se divide entre 2.

### Aumento de datos
Girar, voltear y cambiar el brillo crea variedad sin nuevas fotos. Solo en entrenamiento. Usa cambios que tengan sentido: una célula puede estar girada; un tórax, al revés, no.

### Transferencia
Tomas una red ya entrenada con millones de imágenes y cambias solo la última capa. Con pocos datos médicos, casi siempre es **la mejor opción**.

### Ejemplo
```python
import torch
from torch import nn

class CNN(nn.Module):
    def __init__(self):
        super().__init__()
        def bloque(e, s):
            return nn.Sequential(nn.Conv2d(e, s, 3, padding=1), nn.BatchNorm2d(s), nn.ReLU(), nn.MaxPool2d(2))
        self.rasgos = nn.Sequential(bloque(3, 16), bloque(16, 32), bloque(32, 64))
        self.final = nn.Sequential(nn.AdaptiveAvgPool2d(1), nn.Flatten(), nn.Linear(64, 1))
    def forward(self, x):
        return self.final(self.rasgos(x)).squeeze(1)

x = torch.rand(4, 3, 64, 64)
red = CNN()
print(red.rasgos(x).shape)     # (4, 64, 8, 8): 64 → 32 → 16 → 8
print(red(x).shape)            # (4,)
print("Parámetros:", sum(p.numel() for p in red.parameters()))

# Transferencia: red ya entrenada, solo se aprende la última capa
from torchvision import models
r = models.resnet18(weights="DEFAULT")
for p in r.parameters(): p.requires_grad = False
r.fc = nn.Linear(r.fc.in_features, 1)
```

### Ejercicios

**Ejercicio.** Imagen de 128×128, tres bloques como los del ejemplo. ¿Qué tamaño sale?

**Solución.** 128, 64, 32, **16**. Cada bloque divide entre 2 por el pooling.

**Ejercicio.** Una convolución con kernel 5, padding 0 y stride 1 sobre 32×32. ¿Tamaño de salida?

**Solución.** (32 + 0 - 5) / 1 + 1 = **28**.

**Ejercicio.** Solo tienes 300 radiografías. ¿Red desde cero o transferencia?

**Solución.** Transferencia. Con 300 imágenes, una red desde cero sobreajusta casi seguro.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y verifica los tamaños a mano.
- [ ] Compara con tu CNN de Keras: ¿cuántos bloques, filtros y parámetros tenía cada una?
- [ ] Prueba la CNN con imágenes de `torchvision.datasets` (CIFAR10) durante 2 épocas.

### Rúbrica: lo lograste si puedes decir
- [ ] Implementé una CNN en PyTorch y las dimensiones cuadran
- [ ] Calculo el tamaño de salida de una capa convolucional
- [ ] Sé señalar 3 diferencias concretas entre PyTorch y Keras

### Tarjetas

- **¿Qué hace una convolución?**
  Desliza filtros pequeños sobre la imagen para detectar patrones.

- **Con kernel 3 y padding 1, ¿cambia el tamaño?**
  No.

- **¿Qué es la transferencia de aprendizaje?**
  Usar una red ya entrenada y ajustar la parte final a tu problema.

- **¿El aumento de datos se aplica a la prueba?**
  No, solo al entrenamiento.


## 15.5 Entrenamiento y regularización

**Por qué importa:** Sin regularización, una red memoriza los datos de entrenamiento. Con datos biomédicos, que suelen ser pocos, esto pasa rapidísimo y da resultados falsamente buenos.

Tu red ya aprende. Ahora hay que evitar que **memorice**.

### Leer las curvas
Grafica la pérdida de entrenamiento y la de validación juntas:

| Qué ves | Qué significa | Qué haces |
|---|---|---|
| Las dos bajan juntas | va bien | seguir |
| Entrenamiento baja, validación **sube** | sobreajuste | regularizar o parar |
| Las dos altas y planas | no aprende | más capacidad o mejor tasa |
| Saltos bruscos | tasa muy alta | bajarla |

### Herramientas contra el sobreajuste
1. **Más datos o aumento de datos**: lo más efectivo.
2. **Parada temprana**: guarda el mejor modelo y detente si la validación no mejora en N épocas.
3. **Dropout**: apaga neuronas al azar en el entrenamiento, para que ninguna sea indispensable.
4. **Weight decay**: penaliza pesos grandes (es la L2 que ya conoces).

**Programador de tasa**: empieza con pasos grandes y los achica al acercarse a la solución.

### Ejemplo
Parada temprana y programador, listos para usar en tu ciclo:
```python
import copy, torch
opt = torch.optim.AdamW(red.parameters(), lr=1e-3, weight_decay=1e-2)
plan = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, factor=0.5, patience=2)
mejor, espera, paciencia = float("inf"), 0, 5

for epoca in range(100):
    p_ent = entrenar_una_epoca(red, datos_ent, opt)   # tu ciclo de 5 líneas
    p_val = evaluar(red, datos_val)                   # con eval() y no_grad()
    plan.step(p_val)
    print(epoca, round(p_ent, 4), round(p_val, 4))
    if p_val < mejor - 1e-4:
        mejor, espera = p_val, 0
        mejores_pesos = copy.deepcopy(red.state_dict())
    else:
        espera += 1
        if espera >= paciencia:
            print("Parada temprana"); break
red.load_state_dict(mejores_pesos)                    # vuelve al mejor momento
```

### Ejercicios

**Ejercicio.** Entrenamiento: 0.40, 0.25, 0.12, 0.05. Validación: 0.42, 0.31, 0.33, 0.45. ¿En qué época te quedas?

**Solución.** La segunda (0.31). Después, la validación empeora aunque el entrenamiento siga mejorando.

**Ejercicio.** ¿Por qué se copia con `deepcopy` y no con `mejores_pesos = red.state_dict()`?

**Solución.** Porque `state_dict()` devuelve referencias a los pesos vivos, que siguen cambiando. Al final tendrías los últimos, no los mejores.

### Pasos de hoy
- [ ] Agrega validación, parada temprana y dropout a tu red del día 3.
- [ ] Grafica las dos curvas con y sin regularización.
- [ ] Escribe qué diagnosticas en cada gráfico.

### Rúbrica: lo lograste si puedes decir
- [ ] Identifico sobreajuste leyendo las curvas de entrenamiento y validación
- [ ] Apliqué dropout y early stopping, y medí su efecto
- [ ] Sé qué hace un scheduler de learning rate

### Tarjetas

- **¿Cómo se ve el sobreajuste en las curvas?**
  La pérdida de entrenamiento baja mientras la de validación sube.

- **¿Qué es la parada temprana?**
  Detener el entrenamiento cuando la validación deja de mejorar y quedarse con el mejor modelo.

- **¿Qué hace dropout?**
  Apaga neuronas al azar durante el entrenamiento.

- **Las dos curvas están altas y planas. ¿Qué pasa?**
  El modelo no aprende: falta capacidad o la tasa no es adecuada.


## 15.6 Proyecto: malaria en PyTorch

**Por qué importa:** Recrear tu propio proyecto en otro framework es la prueba definitiva de que entendiste el concepto. Y te deja dos versiones comparables para mostrar.

Hoy (y quizás mañana domingo) llevas tu clasificador de malaria a PyTorch. No es repetir: es demostrar que entiendes la idea más allá de la herramienta.

### Lo que tienes que igualar para comparar bien
- La **misma división** de datos.
- El mismo tamaño de imagen y de lote.
- La misma cantidad de épocas o la misma regla de parada.
- La misma métrica.

Si cambias varias cosas a la vez, no sabrás a qué se debe la diferencia.

### Reproducibilidad
`torch.manual_seed(42)` y `np.random.seed(42)`. En GPU pueden quedar diferencias mínimas: es normal.

### Mira los errores
Muestra 9 células mal clasificadas. A menudo descubres etiquetas equivocadas o manchas de tinción. Eso vale más que una décima de exactitud.

### Ejemplo
```python
from torchvision import datasets, transforms
from torch.utils.data import DataLoader, random_split
import torch
torch.manual_seed(42)
t = transforms.Compose([transforms.Resize((64, 64)), transforms.ToTensor()])
todo = datasets.ImageFolder("cell_images/cell_images", transform=t)   # una carpeta por clase
print(todo.classes, len(todo))
n = len(todo); n_val = n_pru = int(.15 * n)
ent, val, pru = random_split(todo, [n - n_val - n_pru, n_val, n_pru])
datos_ent = DataLoader(ent, batch_size=64, shuffle=True, num_workers=2)
datos_val = DataLoader(val, batch_size=64)
```
Revisa que `todo.classes` tenga solo las dos clases: la copia de Kaggle trae una carpeta repetida que puede colarse como una tercera.

### Pasos de hoy
- [ ] Prepara los datos en Colab y entrena la CNN del día 4 con la parada temprana del día 5.
- [ ] Llena una tabla: exactitud, recall, parámetros y tiempo, Keras contra PyTorch.
- [ ] Muestra 9 errores y coméntalos.
- [ ] Actualiza el README con la comparación honesta.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi clasificador de malaria corre en PyTorch con resultados comparables
- [ ] Comparé accuracy y tiempo de entrenamiento entre los dos frameworks
- [ ] La comparación está documentada, incluyendo lo que no salió mejor

### Tarjetas

- **¿Qué debes igualar para comparar dos modelos de forma justa?**
  División de datos, preprocesamiento, regla de parada y métrica.

- **¿Por qué mirar las imágenes mal clasificadas?**
  Porque revelan etiquetas malas o problemas de los datos.


# Semana 16: MLOps básico y cierre del mes


## 16.1 Versionado de experimentos con MLflow

**Por qué importa:** Después de 30 experimentos nadie recuerda qué configuración dio el mejor resultado. MLflow lo registra automáticamente, y es lo que separa un flujo profesional de un caos de notebooks.

¿Te suena `modelo_final_v3_este_si.ipynb`? **MLflow** es el cuaderno de laboratorio de los modelos: guarda qué probaste y qué resultó.

### Vocabulario
- **Experimento**: un problema (*clasificar cáncer*).
- **Corrida** (*run*): un intento, con sus ajustes y resultados.
- **Parámetros**: lo que tú eliges (C, profundidad).
- **Métricas**: lo que resulta (AUC).
- **Artefactos**: archivos (el modelo, un gráfico).

### Registro de modelos
Guarda versiones con nombre. Con un **alias** marcas cuál está en uso: `clasificador@campeon`. En tutoriales viejos verás *etapas* (Staging, Production): esa forma quedó obsoleta y la reemplazan los alias.

### Qué registrar siempre
Parámetros, métricas, semilla, **versión de los datos** y versión del código (el commit). Sin los datos exactos, no puedes repetir el resultado.

### Ejemplo
```python
import mlflow, mlflow.sklearn
from sklearn.datasets import load_breast_cancer
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import cross_val_score

X, y = load_breast_cancer(return_X_y=True)
mlflow.set_experiment("cancer-mama")
for prof in (2, 5, None):
    with mlflow.start_run(run_name=f"rf-prof-{prof}"):
        m = RandomForestClassifier(200, max_depth=prof, random_state=0)
        auc = cross_val_score(m, X, y, cv=5, scoring="roc_auc")
        mlflow.log_params({"max_depth": prof, "n_estimators": 200, "semilla": 0})
        mlflow.log_metrics({"auc_media": auc.mean(), "auc_de": auc.std()})
        mlflow.sklearn.log_model(m.fit(X, y), name="modelo")
```
```bash
pip install mlflow scikit-learn
python entrenar.py
mlflow ui          # abre http://localhost:5000
```
En versiones anteriores a la 3, `name="modelo"` se escribe `artifact_path="modelo"`.

### Ejercicios

**Ejercicio.** ¿Parámetro, métrica o artefacto? (a) tasa de aprendizaje; (b) matriz de confusión en PNG; (c) recall de validación.

**Solución.** (a) parámetro, (b) artefacto, (c) métrica.

**Ejercicio.** Dos corridas: AUC 0.951 ± 0.004 con 2 segundos de predicción, y 0.953 ± 0.02 en 40 segundos. ¿Cuál llevas a producción?

**Solución.** La primera: mismo rendimiento en la práctica, más estable y 20 veces más rápida.

### Pasos de hoy
- [ ] Instala MLflow en un entorno virtual y ejecuta el ejemplo.
- [ ] Registra 3 versiones de un modelo tuyo.
- [ ] Compara en la interfaz (selecciona las corridas, *Compare*) y escribe cuál eliges y por qué.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo 3 runs registrados en MLflow con parámetros y métricas
- [ ] Comparo experimentos en la interfaz web en vez de en una hoja de cálculo
- [ ] Registro también la semilla aleatoria para poder reproducir el resultado

### Tarjetas

- **¿Qué diferencia hay entre parámetro y métrica en MLflow?**
  El parámetro lo eliges tú; la métrica es el resultado.

- **¿Qué registras para poder repetir un experimento?**
  Parámetros, semilla, versión de los datos y del código.

- **¿Qué reemplazó a las etapas Staging y Production en MLflow?**
  Los alias.


## 16.2 Empaquetar un modelo como API

**Por qué importa:** Un endpoint REST es una URL que recibe datos y devuelve una respuesta. Es lo que convierte tu modelo de un notebook personal en algo que otro sistema puede usar.

Un modelo en un notebook solo lo usas tú. Una **API** permite que cualquier programa le pregunte.

### Cómo se conversa con una API
- **Dirección** (*endpoint*): `/predecir`
- **Método**: `GET` para pedir, `POST` para enviar datos.
- **Cuerpo**: los datos, en JSON.
- **Código de respuesta**: `200` bien; `422` datos mal formados; `404` no existe; `500` falló el servidor.

### FastAPI
Escribes funciones de Python normales. Con **Pydantic** describes qué datos esperas y FastAPI rechaza lo que no cumple. Además crea una página de prueba en `/docs`.

### Buena práctica
Carga el modelo **una vez** al arrancar, no en cada petición.

### Ejemplo
Puedes ejecutarlo en tu equipo. Guárdalo como `api.py`:
```python
from fastapi import FastAPI
from pydantic import BaseModel, Field
import joblib, pandas as pd

app = FastAPI(title="Riesgo de complicación (demo académica)")
modelo = joblib.load("modelo.joblib")        # una sola vez

class Paciente(BaseModel):
    edad: float = Field(ge=0, le=120)
    albumina: float | None = Field(default=None, gt=0, lt=8)
    acceso: str

@app.get("/salud")
def salud():
    return {"estado": "ok"}

@app.post("/predecir")
def predecir(p: Paciente):
    fila = pd.DataFrame([p.model_dump()]).astype({"albumina": float})
    prob = modelo.predict_proba(fila)[0, 1]
    return {"riesgo": round(float(prob), 3), "version": "1.0"}
```
```bash
pip install "fastapi[standard]" scikit-learn pandas joblib
fastapi dev api.py        # abre http://127.0.0.1:8000/docs
```
Usa el `modelo.joblib` que guardaste en el día 14.4.

### Ejercicios

**Ejercicio.** Envías `"edad": 300`. ¿Qué responde la API y quién lo decidió?

**Solución.** Código 422 con el detalle del error. Lo decidió Pydantic por `le=120`, sin que escribieras ningún `if`.

**Ejercicio.** ¿GET o POST para enviar datos de un paciente, y por qué?

**Solución.** POST. Con GET los datos irían en la dirección, que queda guardada en registros e historiales.

### Pasos de hoy
- [ ] Sigue el tutorial oficial en español (enlace abajo): primeros pasos y cuerpo de la petición.
- [ ] Ejecuta el ejemplo y pruébalo en `/docs` con datos buenos y malos.
- [ ] Expón un modelo tuyo.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi modelo responde predicciones a través de un endpoint POST
- [ ] La API valida automáticamente los datos de entrada con Pydantic
- [ ] El modelo se carga una sola vez al arrancar, no en cada petición

### Tarjetas

- **¿Qué diferencia hay entre GET y POST?**
  GET pide información; POST envía datos en el cuerpo.

- **¿Qué significa un código 422 en FastAPI?**
  Que los datos enviados no cumplen el formato esperado.

- **¿Qué hace Pydantic?**
  Valida los datos de entrada según los tipos y límites que declaras.

- **¿Dónde se carga el modelo en una API?**
  Una sola vez al arrancar, no en cada petición.


## 16.3 Monitoreo de modelos

**Por qué importa:** Un modelo se degrada con el tiempo porque el mundo cambia. Monitorear es notarlo antes de que alguien tome una mala decisión basada en predicciones obsoletas.

Un modelo se entrena con el pasado, pero el mundo cambia. Sin vigilancia, se vuelve malo **en silencio**.

### Dos formas de envejecer
- **Deriva de datos** (*data drift*): cambian las **entradas**. *Llega un equipo de laboratorio que mide distinto.*
- **Deriva de concepto**: cambia la **relación**. *Un tratamiento nuevo hace que los mismos síntomas ya no signifiquen lo mismo.*

### Qué vigilar
1. **Servicio**: ¿responde?, ¿qué tan rápido?, ¿cuántos errores?
2. **Entradas**: nulos, rangos, promedios contra los del entrenamiento.
3. **Predicciones**: ¿de pronto señala el doble de casos?
4. **Resultado real**: cuando se conoce, comparar. Es lo mejor, pero llega tarde.

### ¿Cuándo reentrenar?
Por calendario (cada 6 meses) o por señal (la deriva pasa un límite). En salud, **siempre** con revisión humana antes de cambiarlo.

### Ejemplo
Detectar deriva comparando distribuciones:
```python
import numpy as np
from scipy.stats import ks_2samp
rng = np.random.default_rng(0)
entreno = rng.normal(3.8, .4, 2000)            # albúmina al entrenar
def psi(a, b, k=10):
    cortes = np.quantile(a, np.linspace(0, 1, k+1)); cortes[0], cortes[-1] = -np.inf, np.inf
    pa = np.histogram(a, cortes)[0]/len(a); pb = np.histogram(b, cortes)[0]/len(b) + 1e-6
    return ((pb-pa)*np.log(pb/pa)).sum()
for nombre, mes in {"Enero": rng.normal(3.8, .4, 500), "Junio": rng.normal(3.45, .4, 500)}.items():
    v = psi(entreno, mes)
    aviso = "ALERTA" if v > .25 else "vigilar" if v > .1 else "estable"
    print(f"{nombre}: PSI = {v:.2f} ({aviso})   p de KS = {ks_2samp(entreno, mes).pvalue:.3g}")
```
**PSI**: menos de 0.1, estable; de 0.1 a 0.25, vigilar; más de 0.25, cambio importante. Con muchos datos, el valor p avisa por cualquier cosa; el PSI es más práctico.

### Ejercicios

**Ejercicio.** El modelo fue entrenado con adultos y la clínica abrió pediatría. ¿Qué tipo de deriva es y qué haces?

**Solución.** Deriva de datos, y grave: nunca vio niños. Se bloquea la predicción para menores (validación de entrada) hasta tener un modelo evaluado en ellos.

**Ejercicio.** Los resultados reales tardan 6 meses en conocerse. ¿Qué vigilas mientras tanto?

**Solución.** Las entradas y la distribución de las predicciones: avisan antes, aunque de forma indirecta.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y cambia la media de junio.
- [ ] Escribe un plan de una página para tu modelo: qué vigilas, cada cuánto, qué señal dispara la revisión y quién decide.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico la diferencia entre data drift y concept drift
- [ ] Tengo definidas las métricas que monitorearía en mi propio modelo
- [ ] Tengo escrito un criterio claro para decidir cuándo reentrenar

### Tarjetas

- **¿Qué diferencia hay entre deriva de datos y de concepto?**
  De datos: cambian las entradas. De concepto: cambia la relación entre entradas y resultado.

- **¿Qué valor de PSI indica un cambio importante?**
  Más de 0.25.

- **Si el resultado real tarda meses, ¿qué vigilas?**
  Las entradas y la distribución de las predicciones.

- **¿Por qué un modelo falla en silencio?**
  Porque sigue respondiendo sin error, aunque sus predicciones ya no sirvan.


## 16.4 Integrar Docker con tu modelo

**Por qué importa:** Empaquetar la API dentro de un contenedor es exactamente como se despliega un modelo en un entorno real. Aquí se juntan las semanas 11 y 16.

Juntas lo de esta semana con Docker: tu API dentro de un contenedor funciona igual en cualquier parte.

### Tres detalles que hacen fallar a todos
1. El servidor debe escuchar en **0.0.0.0**. Por defecto escucha en 127.0.0.1, que dentro del contenedor es solo él mismo, y desde afuera no responde.
2. La **versión de scikit-learn** debe ser la misma con la que guardaste el modelo.
3. No corras como **root**: crea un usuario.

### Hacer la imagen más pequeña
Base `slim`, `--no-cache-dir` y un buen `.dockerignore`. La construcción en varias etapas ayuda cuando necesitas compilar algo.

### Ejemplo
```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY api.py modelo.joblib ./
RUN useradd --create-home app
USER app
EXPOSE 8000
CMD ["fastapi", "run", "api.py", "--host", "0.0.0.0", "--port", "8000"]
```
```bash
docker build -t riesgo-api:1.0 .
docker run --rm -p 8000:8000 riesgo-api:1.0

curl -X POST http://localhost:8000/predecir \
  -H "Content-Type: application/json" \
  -d '{"edad": 78, "albumina": 3.1, "acceso": "catéter"}'
```
En PowerShell es más fácil probar desde `http://localhost:8000/docs`.

### Ejercicios

**Ejercicio.** El contenedor está corriendo, pero el navegador dice "no se puede acceder". Nombra dos causas.

**Solución.** Falta `-p 8000:8000`, o el servidor escucha en 127.0.0.1 en vez de 0.0.0.0.

**Ejercicio.** Al arrancar ves "InconsistentVersionWarning". ¿Qué haces?

**Solución.** El modelo se guardó con otra versión de scikit-learn. Fija en `requirements.txt` la misma versión con la que entrenaste, o vuelve a entrenar.

### Pasos de hoy
- [ ] Escribe `requirements.txt` con versiones exactas (`pip freeze` te las da).
- [ ] Construye y prueba con datos buenos y malos.
- [ ] Mira el tamaño con `docker images` e intenta bajarlo.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi API corre dentro de un contenedor y responde desde fuera
- [ ] El Dockerfile expone el puerto correcto y arranca uvicorn automáticamente
- [ ] Uso variables de entorno en vez de valores fijos en el código

### Tarjetas

- **¿En qué dirección debe escuchar una API dentro de un contenedor?**
  0.0.0.0

- **¿Qué versión debe coincidir entre entrenamiento y producción?**
  La de la librería con que se guardó el modelo (scikit-learn).

- **¿Por qué no correr el contenedor como root?**
  Por seguridad: si alguien entra, tiene menos poder.


## 16.5 Proyecto: API + Docker de punta a punta

**Por qué importa:** Probar el ciclo completo desde cero es la diferencia entre 'funciona en teoría' y 'funciona'. Este es el proyecto que demuestra que sabes llevar un modelo más allá del notebook.

Hoy cierras el proyecto **de punta a punta**: datos, modelo, API, contenedor y documentación. Muy pocos candidatos junior tienen uno así.

### Prueba de extremo a extremo
Un test que levanta la API y le pregunta de verdad. Si pasa, todo el camino funciona.

### Limitaciones: escríbelas tú antes de que te las pregunten
- Sin autenticación.
- Datos simulados o públicos: **no apto para uso clínico**.
- Sin monitoreo automático.
- Un solo servidor.

### Ejemplo
`test_api.py`: FastAPI permite probar sin levantar el servidor.
```python
from fastapi.testclient import TestClient
from api import app
cliente = TestClient(app)

def test_salud():
    assert cliente.get("/salud").json() == {"estado": "ok"}

def test_prediccion_valida():
    r = cliente.post("/predecir", json={"edad": 70, "albumina": 3.5, "acceso": "fístula"})
    assert r.status_code == 200
    assert 0 <= r.json()["riesgo"] <= 1

def test_rechaza_edad_imposible():
    r = cliente.post("/predecir", json={"edad": 300, "acceso": "fístula"})
    assert r.status_code == 422
```
Diagrama para el README:
```
datos.csv → entrenar.py → modelo.joblib → api.py → Docker → POST /predecir
```

### Pasos de hoy
- [ ] Agrega las pruebas y ejecútalas con `pytest`.
- [ ] Borra imagen y contenedor, y reconstruye todo siguiendo solo tu README.
- [ ] Escribe la sección de limitaciones.
- [ ] Publica el repositorio.

### Rúbrica: lo lograste si puedes decir
- [ ] Reconstruí todo desde cero y funciona sin intervención manual
- [ ] La documentación tiene los comandos exactos y un diagrama
- [ ] Tengo escrita una sección honesta de limitaciones

### Tarjetas

- **¿Qué es una prueba de extremo a extremo?**
  Una que recorre todo el sistema como lo haría un usuario real.

- **¿Qué advertencia lleva un modelo de salud académico?**
  Que no es apto para uso clínico.


## 16.6 Repaso y consolidación del mes

**Por qué importa:** Cerrar el mes consolidando y actualizando el portafolio asegura que el trabajo se traduzca en algo visible para un reclutador.

Cierre del mes de Machine Learning. Lo que más se pregunta en entrevistas no es matemática avanzada: es **criterio**.

### Las 6 preguntas que debes poder responder
1. ¿Cómo sabes que tu modelo no está memorizando?
2. ¿Qué métrica usaste y por qué?
3. ¿Qué es la fuga de datos? Dame un ejemplo.
4. ¿Por qué ese modelo y no uno más simple?
5. ¿Cómo se lo explicarías a un médico?
6. ¿Qué harías para llevarlo a producción?

### Ejemplo
Respuesta modelo a la primera (30 segundos):

> "Comparo el resultado en entrenamiento con el de validación cruzada. Si hay mucha distancia, está memorizando. También me aseguro de que todo el preprocesamiento esté dentro del pipeline, y dejo un conjunto de prueba que uso una sola vez al final."

### Pasos de hoy
- [ ] Responde las 6 preguntas en voz alta, con ejemplos de **tus** proyectos. Grábate.
- [ ] Repaso completo en la pestaña *Repasar*.
- [ ] 3 problemas de SQL sin apuntes.
- [ ] Agrega a tu portafolio el proyecto de PyTorch y el de API.

### Rúbrica: lo lograste si puedes decir
- [ ] Resolví los 3 problemas de SQL sin repasar antes
- [ ] Mis 2 proyectos nuevos están en el portafolio con enlaces funcionales
- [ ] Identifiqué qué temas del mes necesito reforzar

### Tarjetas

- **¿Cómo sabes que un modelo no memoriza?**
  Comparando entrenamiento contra validación cruzada y con una prueba final usada una sola vez.

- **¿Cómo justificas un modelo complejo?**
  Mostrando que mejora de forma clara a uno sencillo con la misma validación.


# Semana 17: Nextflow: fundamentos


## 17.1 Conceptos: procesos y canales

**Por qué importa:** Nextflow domina las ofertas de bioinformática de 2026. Toda su lógica se construye sobre dos ideas: procesos (los pasos) y canales (cómo fluyen los datos entre ellos).

Tu análisis de RNA-seq fueron muchos comandos en orden: calidad, recorte, cuantificación. Con 6 muestras, a mano. ¿Y con 200? ¿Y si falla la 147?

**Nextflow** describe los pasos y se encarga del resto: corre en paralelo, reintenta y **reanuda** desde donde falló.

### Las tres ideas
- **Proceso**: un paso (correr FastQC). Tiene entrada, salida y comando.
- **Canal**: la banda transportadora que lleva los datos de un proceso a otro.
- **Workflow**: el plano que los conecta.

Tú no dices "haz 200 repeticiones". Pones 200 archivos en el canal y el proceso corre una vez por cada uno.

### La carpeta `work/`
Cada tarea corre en su propia carpeta aislada. Si algo falla, ahí están el comando exacto (`.command.sh`), los mensajes (`.command.log`) y los errores (`.command.err`).

### `-resume`
Si cambias solo el tercer paso, los dos primeros no se repiten. Ahorra horas.

### Ejemplo
`hola.nf`:
```nextflow
process SALUDAR {
    input:
    val nombre

    output:
    path "${nombre}.txt"

    script:
    """
    echo "Hola, ${nombre}" > ${nombre}.txt
    """
}

workflow {
    muestras = channel.of("control1", "control2", "tratado1")
    SALUDAR(muestras)
    SALUDAR.out.view()
}
```
```bash
nextflow run hola.nf
nextflow run hola.nf -resume      # dirá "cached: 3"
```
Instalación en WSL2: necesitas Java 17 o superior (`sudo apt install openjdk-17-jre-headless`) y luego `curl -s https://get.nextflow.io | bash`.

### Ejercicios

**Ejercicio.** El canal tiene 10 muestras. ¿Cuántas veces corre el proceso SALUDAR y en qué orden terminan?

**Solución.** 10 veces. El orden **no** está garantizado, porque corren en paralelo. Por eso cada archivo debe llevar el nombre de su muestra.

**Ejercicio.** Una tarea falló y Nextflow muestra `[a1/b2c3d4]`. ¿Dónde buscas el problema?

**Solución.** En `work/a1/b2c3d4...`. Entras, lees `.command.err` y puedes repetir la tarea con `bash .command.run`.

### Pasos de hoy
- [ ] Instala Java y Nextflow en WSL2. Comprueba con `nextflow -version`.
- [ ] Haz la Parte 1 (Hello World) del curso oficial en español.
- [ ] Ejecuta el ejemplo, entra a `work/` y mira los archivos ocultos con `ls -la`.

### Rúbrica: lo lograste si puedes decir
- [ ] Nextflow está instalado y corre el pipeline de ejemplo
- [ ] Explico qué es un proceso y qué es un canal
- [ ] Entiendo qué hay dentro del directorio work y para qué sirve

### Tarjetas

- **¿Qué es un proceso en Nextflow?**
  Un paso del flujo con su entrada, su salida y su comando.

- **¿Qué es un canal?**
  Lo que lleva los datos entre procesos; cada elemento genera una tarea.

- **¿Qué hace -resume?**
  Reutiliza las tareas que no cambiaron y sigue desde donde quedó.

- **¿Dónde está el comando exacto que corrió una tarea?**
  En su carpeta dentro de work/, archivo .command.sh


## 17.2 Sintaxis DSL2

**Por qué importa:** DSL2 es la sintaxis moderna de Nextflow y la que usarás en todo lo que sigue. Los tutoriales viejos usan DSL1 y te van a confundir si no distingues.

### Entradas y salidas de un proceso
| Tipo | Es |
|---|---|
| `val x` | un valor: texto o número |
| `path archivo` | un archivo (Nextflow lo enlaza en la carpeta de trabajo) |
| `tuple val(id), path(reads)` | varios datos juntos |

La **tupla** es el patrón más importante: el nombre de la muestra viaja siempre pegado a sus archivos. Así nunca se mezclan.

### Encadenar
La salida de uno es la entrada del siguiente: `CONTAR(LIMPIAR.out)`.

### Módulos
Cada proceso en su archivo, y se importa con `include { FASTQC } from './modules/fastqc.nf'`.

### Dónde quedan los resultados
Hay dos formas, y verás las dos:
- `publishDir "resultados"` dentro del proceso. Es la clásica y la que usa la mayoría de pipelines existentes.
- Un bloque `output { }` en el workflow. Es la nueva, que enseña el curso oficial.

### Sobre "DSL2"
Es la forma actual de escribir Nextflow y viene por defecto. La línea `nextflow.enable.dsl=2` de los tutoriales viejos ya no hace falta.

### Ejemplo
```nextflow
params.entrada = "datos/*.fasta"
params.salida  = "resultados"

process CONTAR {
    tag "${id}"
    publishDir params.salida, mode: 'copy'

    input:
    tuple val(id), path(fasta)

    output:
    tuple val(id), path("${id}.conteo.txt")

    script:
    """
    grep -c '^>' ${fasta} > ${id}.conteo.txt
    """
}

workflow {
    fastas = channel.fromPath(params.entrada)
                    .map { archivo -> tuple(archivo.baseName, archivo) }
    CONTAR(fastas)
}
```
```bash
nextflow run contar.nf --entrada "otros/*.fasta" --salida salida2
```
Doble guion para **tus** parámetros; un guion para los de Nextflow (`-resume`).

### Ejercicios

**Ejercicio.** En el comando, ¿por qué `"otros/*.fasta"` va entre comillas?

**Solución.** Para que sea Nextflow quien busque los archivos. Sin comillas, la terminal los expande antes y solo llega el primero.

**Ejercicio.** Dentro de `script`, quieres usar una variable de **bash** llamada `total`. ¿Cómo la escribes?

**Solución.** `\${total}` o `\$total`, con barra invertida. Sin ella, Nextflow cree que es una variable suya y falla.

### Pasos de hoy
- [ ] Haz la Parte 2 (Channels) y la Parte 3 (Workflow) del curso oficial.
- [ ] Ejecuta el ejemplo con 3 FASTA pequeños.
- [ ] Mueve el proceso a `modules/contar.nf` e impórtalo.

### Rúbrica: lo lograste si puedes decir
- [ ] Escribo un proceso con input, output y script desde cero
- [ ] Uso publishDir para que los resultados queden accesibles
- [ ] Distingo la sintaxis DSL2 de la DSL1 antigua

### Tarjetas

- **¿Por qué usar tuple val(id), path(reads)?**
  Para que el nombre de la muestra viaje siempre con sus archivos.

- **¿Qué diferencia hay entre --entrada y -resume?**
  Doble guion: parámetros tuyos. Un guion: opciones de Nextflow.

- **¿Cómo usas una variable de bash dentro de script?**
  Con barra invertida: `\$variable`

- **¿Hace falta nextflow.enable.dsl=2?**
  No: DSL2 es la forma por defecto.


## 17.3 Contenedores dentro de Nextflow

**Por qué importa:** Aquí se junta todo lo de Docker de la semana 11. Un proceso que corre dentro de un contenedor funciona igual en tu laptop y en un clúster: eso es reproducibilidad real.

Nextflow organiza y Docker aporta las herramientas. Con `container` en cada proceso, **no instalas nada**: ni FastQC, ni Salmon, ni R.

### Cómo se activa
1. En el proceso: `container 'quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0'`
2. En `nextflow.config`: `docker.enabled = true`

Nextflow monta las carpetas por ti. No escribes ningún `-v`.

### BioContainers
Tiene imágenes de miles de herramientas. La etiqueta trae versión y compilación: `1.10.3--h45fbf2d_5`. Copia la etiqueta **completa** desde quay.io.

### Docker, Singularity o Conda
- **Docker**: tu computador y la nube.
- **Singularity/Apptainer**: clústeres de universidades, porque no exige permisos de administrador.
- **Conda**: cuando no hay contenedores; es menos reproducible.

Cambiar de uno a otro es cambiar la configuración, **no** el pipeline.

### Ejemplo
```nextflow
process FASTQC {
    tag "${id}"
    container 'quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0'
    publishDir "resultados/fastqc", mode: 'copy'

    input:
    tuple val(id), path(reads)

    output:
    path "*_fastqc.{zip,html}"

    script:
    """
    fastqc -t ${task.cpus} ${reads}
    """
}
```
`nextflow.config`:
```groovy
docker.enabled = true
docker.runOptions = '-u $(id -u):$(id -g)'   // archivos a tu nombre, no de root
```

### Ejercicios

**Ejercicio.** El proceso falla con código **127** y "salmon: command not found". ¿Qué significa?

**Solución.** El programa no existe en ese ambiente. Falta la línea `container`, está mal la imagen, o Docker no está activado.

**Ejercicio.** Falla con código **137**. ¿Y ahora?

**Solución.** Se quedó sin memoria y el sistema lo mató. Hay que pedir más memoria para ese proceso o aumentar la de Docker/WSL2.

### Pasos de hoy
- [ ] Haz la Parte 5 (Containers) del curso oficial.
- [ ] Corre FastQC con el ejemplo sobre un FASTQ pequeño.
- [ ] Provoca el error 127 a propósito (escribe mal el programa) y encuéntralo en `work/`.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi proceso corre dentro de un contenedor Docker
- [ ] Especifico versiones exactas de imagen, nunca latest
- [ ] Sé diagnosticar un proceso que falla entrando a su carpeta de work

### Tarjetas

- **¿Qué significa el código de salida 127?**
  Que el programa no se encontró en ese ambiente.

- **¿Qué significa el código 137?**
  Que el proceso fue detenido, normalmente por falta de memoria.

- **¿Por qué los clústeres usan Singularity/Apptainer?**
  Porque no necesita permisos de administrador.

- **¿Qué línea activa Docker en Nextflow?**
  docker.enabled = true en nextflow.config


## 17.4 Operadores de canales

**Por qué importa:** Los operadores son cómo transformas y combinas los datos que fluyen entre procesos. Es la parte que más cuesta al principio y la que más se usa en pipelines reales.

Los **operadores** transforman canales. Con seis resuelves casi todo.

| Operador | Hace |
|---|---|
| `map` | transforma cada elemento |
| `filter` | deja pasar algunos |
| `collect` | junta todos en uno solo |
| `groupTuple` | agrupa por la clave |
| `join` | une dos canales por la clave (como un JOIN) |
| `view` | muestra qué hay (para revisar) |

### Archivos pareados
La secuenciación paired-end da dos archivos por muestra, R1 y R2. `channel.fromFilePairs` los junta solo:

`"datos/*_R{1,2}.fastq.gz"` produce `[muestra1, [muestra1_R1..., muestra1_R2...]]`

### Cuándo va collect
Cuando un paso necesita **todo** junto: MultiQC resume todas las muestras en un informe, así que recibe `collect()` y corre una sola vez.

### Ejemplo
```nextflow
workflow {
    pares = channel.fromFilePairs("datos/*_R{1,2}.fastq.gz", checkIfExists: true)
    pares.view { id, reads -> "${id}: ${reads*.name}" }

    // Hoja de muestras en CSV: la forma profesional
    muestras = channel.fromPath("muestras.csv")
        .splitCsv(header: true)
        .map { fila -> tuple(fila.muestra, fila.condicion, file(fila.r1), file(fila.r2)) }
    muestras.view()

    // Contar cuántas hay por condición
    muestras.map { id, cond, r1, r2 -> tuple(cond, id) }
            .groupTuple()
            .view { cond, ids -> "${cond}: ${ids.size()} muestras" }
}
```
`checkIfExists: true` hace que falle de inmediato si no encuentra archivos, en vez de terminar "bien" sin hacer nada.

### Ejercicios

**Ejercicio.** Tienes `[A, a.bam]` en un canal y `[A, a.bai]` en otro. ¿Qué operador da `[A, a.bam, a.bai]`?

**Solución.** `join`: une por el primer elemento.

**Ejercicio.** MultiQC corre 6 veces, una por muestra. ¿Qué olvidaste?

**Solución.** `.collect()`: `MULTIQC(FASTQC.out.collect())`.

**Ejercicio.** Tus archivos se llaman `S1_1.fq.gz` y `S1_2.fq.gz`. Escribe el patrón.

**Solución.** `"datos/*_{1,2}.fq.gz"`

### Pasos de hoy
- [ ] Ejecuta el ejemplo con archivos vacíos creados con `touch`.
- [ ] Crea tu `muestras.csv` con las columnas muestra, condicion, r1, r2.
- [ ] Practica cada operador con `view()` antes y después.

### Rúbrica: lo lograste si puedes decir
- [ ] Uso map, filter y collect sobre canales con soltura
- [ ] Depuro un canal con view() para ver qué contiene
- [ ] fromFilePairs me agrupa correctamente los archivos R1 y R2

### Tarjetas

- **¿Qué hace collect()?**
  Junta todos los elementos del canal en uno solo, para procesos que corren una vez.

- **¿Qué produce fromFilePairs?**
  Tuplas con el id de la muestra y su lista de archivos R1 y R2.

- **¿Qué operador une dos canales por clave?**
  join

- **¿Para qué sirve checkIfExists: true?**
  Para fallar de inmediato si no encuentra archivos.


## 17.5 Configuración y perfiles

**Por qué importa:** Un perfil te deja correr el mismo pipeline en tu laptop o en un servidor sin tocar el código. Es lo que hace que un pipeline sea realmente portable.

El mismo pipeline debe correr en tu portátil y en la nube **sin tocar el código**. La diferencia va en `nextflow.config`.

### Perfiles
Conjuntos de ajustes con nombre. Se eligen con `-profile`:
```bash
nextflow run main.nf -profile test,docker
```

### Recursos
Cada proceso puede pedir CPU, memoria y tiempo. Con `withName` ajustas uno; con `withLabel`, un grupo.

### Quién gana si algo se repite
De mayor a menor: línea de comandos (`--salida`), archivo `-params-file`, `nextflow.config` y, por último, lo escrito en el script.

### Reintentar con más memoria
Un truco muy usado: si falla por memoria (137), que lo intente de nuevo con el doble.

### Informes gratis
`-with-report informe.html` muestra tiempo y memoria de cada proceso. `-with-timeline` muestra la línea de tiempo.

### Ejemplo
```groovy
params {
    entrada = null
    salida  = 'resultados'
}
process {
    cpus   = 1
    memory = 2.GB
    withName: 'SALMON_QUANT' {
        cpus   = 4
        memory = { 8.GB * task.attempt }
        errorStrategy = { task.exitStatus == 137 ? 'retry' : 'finish' }
        maxRetries = 2
    }
}
profiles {
    docker { docker.enabled = true }
    test   { params.entrada = "${projectDir}/test/muestras.csv" }
    cluster {
        process.executor = 'slurm'
        singularity.enabled = true
    }
}
```

### Ejercicios

**Ejercicio.** El config dice `salida = 'resultados'` y ejecutas con `--salida final`. ¿Dónde quedan?

**Solución.** En `final`. La línea de comandos gana.

**Ejercicio.** ¿Para qué sirve un perfil `test` en tu repositorio?

**Solución.** Para que cualquiera compruebe en minutos que funciona, con datos pequeños incluidos. nf-core lo exige en todos sus pipelines.

### Pasos de hoy
- [ ] Haz la Parte 6 (Config) del curso oficial.
- [ ] Crea los perfiles `docker` y `test`.
- [ ] Corre con `-with-report` y encuentra qué proceso gastó más memoria.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi pipeline corre con dos perfiles distintos sin cambiar el código
- [ ] Configuro cpus y memoria por proceso
- [ ] Genero e interpreto un reporte de ejecución

### Tarjetas

- **¿Qué es un perfil en Nextflow?**
  Un conjunto de ajustes con nombre que se activa con -profile.

- **¿Qué tiene más prioridad: nextflow.config o --parametro?**
  La línea de comandos (--parametro).

- **¿Qué opción genera un informe de tiempo y memoria?**
  -with-report

- **¿Para qué sirve task.attempt?**
  Para pedir más recursos en cada reintento.


## 17.6 Primer pipeline propio

**Por qué importa:** Cerrar la semana con un pipeline propio, aunque sea de dos pasos, es lo que te prepara para meter tu proyecto real de RNA-seq la semana que viene.

Tu primer pipeline propio: **FastQC en cada muestra y un resumen con MultiQC**. Dos pasos bien hechos valen más que seis a medias.

### Estructura
```
mini-qc/
  main.nf
  nextflow.config
  modules/fastqc.nf
  modules/multiqc.nf
  test/               datos pequeños
  README.md
```

### Datos de prueba pequeños
Toma las primeras 10.000 lecturas de un FASTQ: `zcat grande_R1.fastq.gz | head -n 40000 | gzip > test/A_R1.fastq.gz`. (Son 4 líneas por lectura.)

### Ejemplo
`main.nf`:
```nextflow
include { FASTQC  } from './modules/fastqc.nf'
include { MULTIQC } from './modules/multiqc.nf'

workflow {
    pares = channel.fromFilePairs(params.entrada, checkIfExists: true)
    FASTQC(pares)
    MULTIQC(FASTQC.out.collect())
}
```
`modules/multiqc.nf`:
```nextflow
process MULTIQC {
    container 'quay.io/biocontainers/multiqc:1.29--pyhdfd78af_0'
    publishDir params.salida, mode: 'copy'

    input:
    path archivos

    output:
    path "multiqc_report.html"

    script:
    """
    multiqc .
    """
}
```

### Pasos de hoy
- [ ] Arma la estructura y crea los datos de prueba.
- [ ] Corre con `-profile test,docker` hasta que termine bien.
- [ ] Abre `multiqc_report.html` y escribe 2 observaciones.
- [ ] Escribe el README y súbelo a GitHub.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo un pipeline propio de varios pasos que corre completo
- [ ] La salida de un proceso alimenta correctamente al siguiente
- [ ] El repositorio está organizado y documentado en GitHub

### Tarjetas

- **¿Cuántas líneas tomas de un FASTQ para 10.000 lecturas?**
  40.000 (4 por lectura).

- **¿Qué hace MultiQC?**
  Junta los reportes de todas las muestras en un solo informe.


# Semana 18: Nextflow aplicado a tu proyecto RNA-seq


## 18.1 Explorar nf-core/rnaseq

**Por qué importa:** nf-core/rnaseq es un pipeline real usado en la industria. Verlo te da el mapa de cómo se estructura un proyecto serio, y es una referencia que puedes citar en una entrevista.

**nf-core** es una comunidad que mantiene pipelines de calidad profesional. `nf-core/rnaseq` hace todo tu análisis y mucho más.

### ¿Entonces para qué hacer el tuyo?
Para **aprender** y para **demostrar** que entiendes. En un trabajo real casi siempre usarás nf-core y lo configurarás. Saber decir eso en una entrevista suma puntos.

### Qué mirar
- `main.nf` y `workflows/`: el plano general.
- `modules/`: un proceso por herramienta.
- `conf/`: recursos y perfiles.
- `assets/samplesheet.csv`: cómo entran las muestras.

### La hoja de muestras
```
sample,fastq_1,fastq_2,strandedness
CONTROL_1,c1_R1.fastq.gz,c1_R2.fastq.gz,auto
TRATADO_1,t1_R1.fastq.gz,t1_R2.fastq.gz,auto
```
**Strandedness** (orientación): si la librería conserva de qué hebra vino el ARN. Equivocarla puede hacerte perder cerca de la mitad de las lecturas asignadas. `auto` lo detecta solo.

### Ejemplo
Correrlo con sus propios datos de prueba:
```bash
nextflow run nf-core/rnaseq -profile test,docker --outdir prueba
```
Descarga bastante la primera vez. Si tu equipo no puede, lee un informe de ejemplo: en la página del pipeline, pestaña de resultados (*Results*).

Tu proyecto contra nf-core:

| Mi paso | En nf-core/rnaseq |
|---|---|
| FastQC | FastQC |
| Recorte | Trim Galore o fastp |
| Salmon | Salmon (solo, o después de STAR) |
| DESeq2 | solo control de calidad (PCA y distancias) |

La expresión diferencial se hace aparte, en `nf-core/differentialabundance` o en R.

### Ejercicios

**Ejercicio.** El entrevistador pregunta: "¿Harías tu propio pipeline de RNA-seq en la empresa?". ¿Qué respondes?

**Solución.** "Empezaría con nf-core/rnaseq, con una versión fija: está probado y documentado. Haría uno propio solo si hay un paso que no cubre. Construí uno para entender cómo funciona por dentro."

**Ejercicio.** ¿Por qué se usa `-r 3.18.0` (o la versión que sea) al ejecutar un pipeline de nf-core?

**Solución.** Para fijar la versión del pipeline. Es la misma razón por la que no usas `latest` en Docker.

### Pasos de hoy
- [ ] Recorre la página de nf-core/rnaseq y su diagrama.
- [ ] Llena tu propia tabla: tus pasos contra los de ellos.
- [ ] Anota 3 ideas para copiar en tu pipeline.

### Rúbrica: lo lograste si puedes decir
- [ ] Entiendo cómo se estructura un pipeline nf-core
- [ ] Identifiqué qué pasos de nf-core/rnaseq corresponden a mi proyecto
- [ ] Tengo anotadas 3 convenciones de organización que voy a adoptar

### Tarjetas

- **¿Qué es nf-core?**
  Una comunidad que mantiene pipelines de Nextflow estandarizados y probados.

- **¿Qué es strandedness?**
  Si la librería conserva la hebra de origen del ARN.

- **¿nf-core/rnaseq hace la expresión diferencial?**
  No: entrega conteos y control de calidad. La diferencial se hace aparte.

- **¿Para qué sirve -r al ejecutar un pipeline?**
  Para fijar su versión.


## 18.2 Diseña tu pipeline

**Por qué importa:** Planear en papel antes de programar evita reescribir la estructura a medio camino, que es donde se pierde más tiempo en un proyecto de pipelines.

Hoy **no programas**: diseñas. Una hora de papel te ahorra tres de errores.

### Para cada proceso responde
1. ¿Qué entra? 2. ¿Qué sale? 3. ¿Con qué herramienta y versión? 4. ¿Corre por muestra o una sola vez?

### Alcance realista
| Nivel | Pasos |
|---|---|
| Mínimo | FastQC y Salmon |
| Meta | + MultiQC y DESeq2 |
| Extra | + recorte con fastp y perfil de nube |

Termina el mínimo **completo** antes de pensar en el siguiente.

### Tu repositorio con Salazar
El análisis original es de los dos. En el README del pipeline nuevo, menciona su participación y enlaza el proyecto original.

### Ejemplo
```
muestras.csv
    │ (id, condición, R1, R2)
    ├──────────► FASTQC ───────┐   por muestra
    │                          ▼
    ├──► SALMON_QUANT ──────► MULTIQC   una vez
    │        ▲       │
    │   SALMON_INDEX │ (carpeta quant de cada muestra)
    │   (una vez)    ▼
    └───────────► DESEQ2 ──► tablas y figuras   una vez
        (diseño)     ▲
                tx2gene.csv
```
**tx2gene** relaciona transcritos con genes: Salmon cuenta transcritos y DESeq2 suele trabajar con genes.

### Pasos de hoy
- [ ] Dibuja tu diagrama y escribe la tabla de procesos.
- [ ] Crea la estructura de carpetas y el repositorio.
- [ ] Prepara datos pequeños: 10.000 lecturas por muestra y un transcriptoma reducido (un cromosoma).
- [ ] Escribe la hoja de muestras.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo el diagrama del pipeline con entradas y salidas de cada paso
- [ ] Definí un alcance realista y por escrito
- [ ] Tengo un subconjunto pequeño de datos para iterar rápido

### Tarjetas

- **¿Qué cuatro preguntas haces para diseñar cada proceso?**
  Qué entra, qué sale, con qué herramienta y versión, y si corre por muestra o una vez.

- **¿Qué es tx2gene?**
  La tabla que relaciona cada transcrito con su gen.


## 18.3 Proceso de control de calidad

**Por qué importa:** FastQC es el primer paso de cualquier pipeline de secuenciación. Empezar por aquí te da una victoria temprana y valida que tu estructura funciona.

Conectas el primer proceso a tus datos reales y aprendes a **leer** el control de calidad.

### Qué mirar en FastQC
| Módulo | Qué te preocupa |
|---|---|
| Calidad por base | baja de Q20 mucho antes del final |
| Contenido de adaptadores | sube hacia el final: hay que recortar |
| Contenido GC | dos picos: posible contaminación |
| Duplicación | en RNA-seq es **normal** que sea alta |
| Primeras 10 a 12 bases irregulares | **normal** en RNA-seq por los cebadores al azar |

FastQC marca en rojo cosas que en RNA-seq son esperables. No recortes "para que salga verde".

### Escala Phred
Q20: 1 error en 100. Q30: 1 error en 1.000. Cada 10 puntos son 10 veces menos errores.

### Ejemplo
Calidad Phred con código, para entender qué hay en la cuarta línea del FASTQ:
```python
linea = "IIIIIHHGF@5#"
q = [ord(c) - 33 for c in linea]
print("Calidad:", q)
print("Prob. de error:", [f"{10**(-x/10):.4f}" for x in q])
print("Media ingenua:", round(sum(q)/len(q), 1))
import math
p = sum(10**(-x/10) for x in q)/len(q)
print("Calidad media correcta:", round(-10*math.log10(p), 1))
```
No se promedian los Q: se promedian las **probabilidades**. Una sola base mala arrastra el promedio real.

La entrada desde la hoja de muestras:
```nextflow
muestras = channel.fromPath(params.entrada, checkIfExists: true)
    .splitCsv(header: true)
    .map { f -> tuple(f.muestra, [file(f.r1, checkIfExists: true), file(f.r2, checkIfExists: true)]) }
FASTQC(muestras)
```

### Ejercicios

**Ejercicio.** Una base tiene calidad Q30. ¿Cuál es la probabilidad de error?

**Solución.** 10^(-3) = 0.001: 1 en 1.000.

**Ejercicio.** FastQC marca rojo en duplicación en tus 6 muestras de RNA-seq. ¿Eliminas duplicados?

**Solución.** No. Los genes muy expresados producen muchas lecturas iguales de forma natural. Quitarlas sesgaría los conteos.

### Pasos de hoy
- [ ] Implementa la entrada por hoja de muestras y conecta FASTQC.
- [ ] Revisa los reportes y anota lo que es normal y lo que no.
- [ ] Si no terminas, sigue mañana. No avances con un paso roto.

### Rúbrica: lo lograste si puedes decir
- [ ] El proceso de FastQC corre sobre mis datos reales dentro de un contenedor
- [ ] Los reportes se publican fuera del directorio work
- [ ] El canal de entrada agrupa correctamente los pares R1/R2

### Tarjetas

- **¿Qué significa Q30?**
  Una probabilidad de error de 1 en 1.000.

- **¿Es malo que RNA-seq tenga mucha duplicación en FastQC?**
  No, es esperable por los genes muy expresados.

- **¿Qué indica un gráfico GC con dos picos?**
  Posible contaminación.

- **¿Por qué no se promedian directamente los valores Q?**
  Porque la escala es logarítmica: se promedian las probabilidades de error.


## 18.4 Proceso de pseudoalineamiento

**Por qué importa:** Salmon ya lo usaste manualmente en tu proyecto con Salazar. Meterlo en el pipeline lo convierte de un comando que ejecutaste una vez a un paso reproducible.

**Salmon** no alinea base por base. Busca con qué transcritos es compatible cada lectura y estima cuántas copias hay. Por eso tarda minutos y no horas.

### Dos pasos
1. **Índice**: se crea **una vez** a partir del transcriptoma.
2. **Cuantificación**: una vez por **muestra**.

### Qué entrega
La carpeta de cada muestra trae `quant.sf`:

| Columna | Es |
|---|---|
| `NumReads` | lecturas estimadas (para DESeq2, vía tximport) |
| `TPM` | normalizado (para comparar y graficar) |

**No uses TPM en DESeq2**: necesita conteos sin normalizar.

### Tasa de mapeo
En `logs/salmon_quant.log`. Por encima de 70% suele estar bien. Mucho menos sugiere especie equivocada, contaminación o mucho ARN ribosomal.

### Ejemplo
```nextflow
process SALMON_INDEX {
    container 'quay.io/biocontainers/salmon:1.10.3--h45fbf2d_5'
    input:
    path transcriptoma
    output:
    path "indice"
    script:
    """
    salmon index -t ${transcriptoma} -i indice -p ${task.cpus}
    """
}

process SALMON_QUANT {
    tag "${id}"
    container 'quay.io/biocontainers/salmon:1.10.3--h45fbf2d_5'
    publishDir "${params.salida}/salmon", mode: 'copy'
    input:
    path indice
    tuple val(id), path(reads)
    output:
    path "${id}"
    script:
    """
    salmon quant -i ${indice} -l A -1 ${reads[0]} -2 ${reads[1]} \\
        --gcBias -p ${task.cpus} -o ${id}
    """
}
```
En el workflow:
```nextflow
SALMON_INDEX(channel.fromPath(params.transcriptoma, checkIfExists: true))
SALMON_QUANT(SALMON_INDEX.out.first(), muestras)
```
`.first()` deja el índice disponible para **todas** las muestras. `-l A` detecta sola la orientación de la librería.

### Ejercicios

**Ejercicio.** Corriste 6 muestras, pero SALMON_QUANT solo procesó 1. ¿Por qué?

**Solución.** El índice llegaba por un canal con **un** elemento, y se gastó con la primera muestra. Con `.first()` se vuelve un valor que se reutiliza.

**Ejercicio.** Tu tasa de mapeo es 12%. Tres causas posibles.

**Solución.** Transcriptoma de otra especie, contaminación, mucho ARN ribosomal, o adaptadores sin recortar.

### Pasos de hoy
- [ ] Implementa los dos procesos con tus datos pequeños.
- [ ] Cuando funcionen, córrelos con las muestras completas.
- [ ] Compara `NumReads` con tu análisis original (correlación por muestra, casi 1). Diferencias mínimas son normales si cambió la versión.

### Rúbrica: lo lograste si puedes decir
- [ ] El proceso de Salmon corre dentro del pipeline
- [ ] Los resultados coinciden con los de mi ejecución manual original
- [ ] Definí recursos (cpus, memoria) apropiados para este proceso

### Tarjetas

- **¿Qué columna de quant.sf se usa para DESeq2?**
  NumReads (vía tximport), no TPM.

- **¿Qué significa -l A en Salmon?**
  Que detecte automáticamente el tipo de librería.

- **¿Para qué sirve .first() en el canal del índice?**
  Para que el mismo índice se reutilice en todas las muestras.

- **¿Qué tasa de mapeo suele ser aceptable en Salmon?**
  Más de 70%, aproximadamente.


## 18.5 Envolver tu script de DESeq2

**Por qué importa:** No necesitas reescribir tu análisis de R dentro de Nextflow. Solo necesitas que Nextflow lo llame como un paso más. Reimplementarlo sería perder días sin ganar nada.

Tu script de DESeq2 ya funciona. No lo reescribas: **envuélvelo**. Solo debe dejar de tener rutas fijas.

### Cambios al script
1. Recibir rutas como argumentos.
2. Escribir los resultados en la carpeta actual.
3. Fijar cuál es el grupo de referencia (`relevel`). Si no, R usa el orden alfabético y el signo puede salir al revés.

Guárdalo en la carpeta `bin/`: Nextflow la pone al alcance de los procesos. Debe ser ejecutable (`chmod +x`).

### Qué significa el resultado
- `log2FoldChange` = 1: el doble que en el control. = -1: la mitad.
- `padj`: valor p corregido por pruebas múltiples.
- `NA` en padj: gen con muy pocos conteos o con un valor extremo; DESeq2 lo aparta.

Criterio habitual: `padj < 0.05` y `|log2FC| > 1`.

### Ejemplo
`bin/deseq2.R`:
```r
#!/usr/bin/env Rscript
suppressPackageStartupMessages({library(tximport); library(DESeq2)})
a <- commandArgs(trailingOnly = TRUE)   # 1: muestras.csv  2: tx2gene.csv

muestras <- read.csv(a[1], stringsAsFactors = TRUE)
tx2gene  <- read.csv(a[2])
archivos <- file.path(muestras$muestra, "quant.sf")
names(archivos) <- muestras$muestra
stopifnot(all(file.exists(archivos)))

txi <- tximport(archivos, type = "salmon", tx2gene = tx2gene, ignoreTxVersion = TRUE)
rownames(muestras) <- muestras$muestra
dds <- DESeqDataSetFromTximport(txi, muestras, ~ condicion)
dds$condicion <- relevel(dds$condicion, ref = "control")
dds <- dds[rowSums(counts(dds) >= 10) >= 3, ]
dds <- DESeq(dds)
res <- results(dds, alpha = 0.05)
write.csv(as.data.frame(res[order(res$padj), ]), "resultados.csv")

png("volcan.png", 900, 700)
plot(res$log2FoldChange, -log10(res$padj), pch = 20, xlab = "log2 cambio", ylab = "-log10 padj",
     col = ifelse(!is.na(res$padj) & res$padj < .05 & abs(res$log2FoldChange) > 1, "firebrick", "grey70"))
dev.off()
```
El proceso:
```nextflow
process DESEQ2 {
    container 'mi-deseq2:1.0'
    publishDir "${params.salida}/deseq2", mode: 'copy'
    input:
    path quants
    path muestras
    path tx2gene
    output:
    path "resultados.csv"
    path "volcan.png"
    script:
    """
    deseq2.R ${muestras} ${tx2gene}
    """
}
```
La imagen propia, porque necesitas los dos paquetes juntos:
```dockerfile
FROM bioconductor/bioconductor_docker:RELEASE_3_20
RUN R -e "BiocManager::install(c('tximport','DESeq2'), ask=FALSE, update=FALSE)"
```

### Ejercicios

**Ejercicio.** Un gen tiene log2FC = 3 y padj = 0.001. Explícaselo a un médico.

**Solución.** "Este gen está unas 8 veces más activo en el grupo tratado que en el control (2³ = 8), y es muy poco probable que sea casualidad."

**Ejercicio.** Todos los signos salieron al revés que en tu análisis original. ¿Qué pasó?

**Solución.** El grupo de referencia era otro. Se fija con `relevel(..., ref = "control")`.

### Pasos de hoy
- [ ] Construye la imagen: `docker build -t mi-deseq2:1.0 .`
- [ ] Adapta tu script y pruébalo **solo** (sin Nextflow) dentro del contenedor.
- [ ] Conéctalo: `DESEQ2(SALMON_QUANT.out.collect(), file(params.entrada), file(params.tx2gene))`.
- [ ] Compara la lista de genes con la original.

### Rúbrica: lo lograste si puedes decir
- [ ] Nextflow ejecuta mi script de DESeq2 sin que yo lo haya reescrito
- [ ] El script recibe las rutas por argumento, no fijas en el código
- [ ] Los resultados son equivalentes a los de mi análisis original

### Tarjetas

- **¿Qué significa log2FoldChange = 1?**
  El doble de expresión que en la referencia.

- **¿Qué hace relevel en DESeq2?**
  Fija cuál es el grupo de referencia.

- **¿Por qué algunos genes tienen padj NA?**
  Porque tienen muy pocos conteos o valores extremos y DESeq2 los aparta.

- **¿Dónde pones un script propio para que Nextflow lo encuentre?**
  En la carpeta bin/ del proyecto, con permiso de ejecución.


## 18.6 Prueba end-to-end y publicación

**Por qué importa:** Un pipeline de dos pasos que corre completo vale más que uno de tres a medias. Ahora se trata de que funcione de principio a fin y quede documentado.

Este es probablemente **el proyecto más valioso de tu portafolio** para bioinformática. Hoy lo cierras.

### Lista final
- Corre completo desde cero con `-profile test,docker`.
- `-resume` funciona.
- El README tiene diagrama, requisitos, uso y resultados.
- Versiones fijas en todos los contenedores.
- `.gitignore` incluye `work/`, `.nextflow*` y `resultados/`.
- Crédito al proyecto original y a Salazar.

### Cómo se cuenta
Problema: *"Repetir el análisis a mano era lento y propenso a errores"*. Solución: *"Lo automaticé: un comando, versiones fijas, reanuda si falla"*.

### Ejemplo
Uso, en el README:
```bash
nextflow run samuelespitia2000/rnaseq-nf -profile test,docker

nextflow run samuelespitia2000/rnaseq-nf -profile docker \
  --entrada muestras.csv --transcriptoma transcriptoma.fa.gz \
  --tx2gene tx2gene.csv --salida resultados
```
Nextflow ejecuta directamente desde GitHub: cualquiera lo prueba sin clonar.

### Pasos de hoy
- [ ] Borra `work/` y corre todo desde cero.
- [ ] Completa la lista final.
- [ ] Publica: GitHub, portafolio y LinkedIn.
- [ ] Si necesitas otro día, tómalo. Este proyecto lo merece.

### Rúbrica: lo lograste si puedes decir
- [ ] El pipeline corre completo de datos crudos a resultados finales
- [ ] -resume funciona y no repite pasos ya completados
- [ ] Está publicado con README, diagrama e instrucciones de uso

### Tarjetas

- **¿Qué carpetas de Nextflow no se suben a GitHub?**
  work/, .nextflow* y los resultados.

- **¿Se puede ejecutar un pipeline directamente desde GitHub?**
  Sí: nextflow run usuario/repositorio


# Semana 19: APIs de LLM y GenAI aplicado a datos


## 19.1 Fundamentos de LLMs y prompting

**Por qué importa:** Las ofertas de científico de datos ya piden integrar GenAI en flujos de trabajo. Escribir buenos prompts es la habilidad de entrada, y es más técnica de lo que parece.

Un **modelo de lenguaje** (LLM) predice la siguiente pieza de texto, una y otra vez. Nadie le programó respuestas: aprendió patrones de muchísimo texto. Por eso puede escribir algo convincente y **falso**.

### Vocabulario
- **Token**: un trozo de palabra. En español, unas 3 palabras son cerca de 4 tokens. Se cobra por token.
- **Ventana de contexto**: cuánto texto puede tener en cuenta a la vez.
- **Temperatura**: baja, más predecible; alta, más variado. Para extraer datos, baja.
- **Alucinación**: dato inventado con total seguridad. Común en citas, genes y cifras.

### Un buen pedido tiene 5 partes
1. **Tarea** clara. 2. **Contexto**. 3. **Datos**, separados del pedido. 4. **Formato** de salida. 5. **Un ejemplo**, si puedes.

Y una salida honesta: *"Si no está en el texto, responde 'no se menciona'"*. Reduce mucho las invenciones.

### Ejemplo
Débil:
```
Resume esta nota.
```
Fuerte:
```
Extrae datos de la nota clínica que está entre las etiquetas <nota>.
Devuelve solo JSON con estas claves:
  - acceso: "fístula", "catéter" o null
  - complicacion: texto corto o null
  - ktv: número o null
Usa null si el dato no aparece. No deduzcas nada.

Ejemplo de salida: {"acceso": "fístula", "complicacion": null, "ktv": 1.3}

<nota>
Paciente ingresa por catéter yugular. Presenta calambres a la
tercera hora. Se finaliza sin otras novedades.
</nota>
```
Respuesta esperada: `{"acceso": "catéter", "complicacion": "calambres", "ktv": null}`

### Ejercicios

**Ejercicio.** Mejora este pedido: "Hazme un SQL de las ventas".

**Solución.** "Escribe una consulta para PostgreSQL. Tabla ventas(id, fecha, sede_id, total) y tabla sedes(id, nombre). Quiero el total por sede y mes de 2026, incluidas las sedes sin ventas, con 0. Explica los supuestos en una línea."

**Ejercicio.** Le pides 5 artículos sobre un gen y te da 5 citas perfectas. ¿Qué haces?

**Solución.** Buscar cada una en PubMed antes de usarla. Las citas son de lo que más se inventa.

**Ejercicio.** ¿Puedes pegar la nota real de un paciente en un chat público de IA?

**Solución.** No. Es información de salud: la ley la protege. Usa datos inventados o anonimizados, o una herramienta autorizada por tu institución.

### Pasos de hoy
- [ ] Escribe 5 pedidos con las 5 partes para tareas tuyas: SQL, pandas, explicar un resultado, resumir, revisar código.
- [ ] Prueba cada uno en versión débil y fuerte. Compara.
- [ ] Guarda los mejores en un archivo: será tu biblioteca.

### Rúbrica: lo lograste si puedes decir
- [ ] Escribo prompts con rol, tarea, contexto y formato de salida definidos
- [ ] Explico qué es una alucinación y cómo reducir su probabilidad
- [ ] Sé qué efecto tiene la temperatura en la respuesta

### Tarjetas

- **¿Qué es una alucinación?**
  Un dato falso que el modelo presenta con seguridad.

- **¿Qué 5 partes tiene un buen pedido?**
  Tarea, contexto, datos separados, formato de salida y un ejemplo.

- **¿Qué temperatura usas para extraer datos?**
  Baja.

- **¿Qué frase reduce las invenciones?**
  "Si no aparece en el texto, responde que no se menciona".

- **¿Puedes pegar datos reales de pacientes en una IA pública?**
  No: es información sensible protegida por la ley.


## 19.2 Usar una API de LLM desde Python

**Por qué importa:** Las APIs de Claude y OpenAI son de pago sin capa gratuita permanente. Google AI Studio sí tiene capa gratuita real, así practicas sin gastar.

Usar un LLM desde Python te permite procesar 500 textos en vez de copiar y pegar.

### La clave (API key) es una contraseña
- Va en una **variable de entorno** o en `.env`, nunca en el código.
- `.env` va en `.gitignore`.
- Si se filtra: anúlala de inmediato.

### Salida estructurada
En vez de rogar "responde en JSON", le pasas un **esquema**. El modelo queda obligado a cumplirlo y tú recibes datos limpios.

### Cuando falla
- **429**: demasiadas peticiones. Espera y reintenta, duplicando la espera (1, 2, 4, 8 segundos).
- **5xx**: falla del servicio. También se reintenta.
- **400** o **401**: error tuyo (petición o clave). Reintentar no sirve.

### Ojo con la capa gratuita
En muchos servicios, lo que envías gratis puede usarse para mejorar sus modelos. Otra razón para no enviar datos reales.

### Ejemplo
Con la API de Gemini, que tiene nivel gratuito. `pip install google-genai pydantic`:
```python
import os
from google import genai
from pydantic import BaseModel

class Sesion(BaseModel):
    acceso: str | None
    complicacion: str | None
    ktv: float | None

cliente = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
MODELO = "gemini-flash-latest"     # confirma el nombre vigente en AI Studio

r = cliente.models.generate_content(
    model=MODELO,
    contents="Extrae los datos. Usa null si no aparecen.\n<nota>Ingresa por catéter. Calambres a la 3a hora.</nota>",
    config={"response_mime_type": "application/json",
            "response_schema": Sesion, "temperature": 0},
)
print(r.parsed)
print("Tokens:", r.usage_metadata.total_token_count)
```
La lógica de reintentos, que puedes ejecutar aquí:
```python
import random, time
random.seed(4)
def llamada():                          # simula un servicio que falla a veces
    if random.random() < .6: raise ConnectionError("429")
    return "ok"
def con_reintentos(f, intentos=6, base=.05):
    for i in range(intentos):
        try: return f()
        except ConnectionError as e:
            espera = base * 2**i + random.random()*base
            print(f"intento {i+1}: {e}, espero {espera:.2f} s"); time.sleep(espera)
    raise RuntimeError("sin respuesta")
print(con_reintentos(llamada))
```

### Ejercicios

**Ejercicio.** ¿Por qué se suma un tiempo aleatorio a la espera?

**Solución.** Para que muchos programas que fallaron a la vez no reintenten todos en el mismo instante y vuelvan a saturar el servicio.

**Ejercicio.** Extraes datos de 500 notas. ¿Cómo sabes si lo hace bien?

**Solución.** Revisas a mano unas 50, comparas campo por campo y calculas el porcentaje de acierto. Sin medir, no sabes.

### Pasos de hoy
- [ ] Saca tu clave gratuita en Google AI Studio y guárdala en `.env`.
- [ ] Ejecuta el ejemplo.
- [ ] Inventa 10 notas clínicas, extrae los datos y calcula el acierto por campo.

### Rúbrica: lo lograste si puedes decir
- [ ] Hago llamadas a la API desde Python y proceso la respuesta
- [ ] Mi API key está en una variable de entorno, no en el código
- [ ] Mi script maneja errores de límite de tasa sin caerse

### Tarjetas

- **¿Dónde se guarda una API key?**
  En una variable de entorno o .env, fuera del repositorio.

- **¿Qué haces con un error 429?**
  Esperar y reintentar, aumentando la espera.

- **¿Se reintenta un error 401?**
  No: es un problema de la clave.

- **¿Qué ventaja tiene pasar un esquema de salida?**
  El modelo devuelve datos con la estructura exacta, listos para usar.

- **¿Cómo evalúas una extracción con LLM?**
  Revisando una muestra a mano y midiendo el acierto por campo.


## 19.3 RAG: concepto y caso simple

**Por qué importa:** RAG es darle al modelo tus propios datos como contexto antes de preguntarle. Es lo que permite que responda sobre TU información y no invente.

El modelo no conoce **tus** documentos. **RAG** (generación aumentada con recuperación) lo resuelve: primero **busca** los fragmentos relevantes, después se los da al modelo para que responda con ellos.

### Los pasos
1. **Partir** los documentos en fragmentos (*chunks*).
2. Convertir cada uno en un **embedding**: una lista de números que representa su significado.
3. Al llegar una pregunta, convertirla también y buscar los más **parecidos**.
4. Pedirle al modelo que responda **solo** con esos fragmentos y que **cite** cuál usó.

### Similitud coseno
Mide si dos textos "apuntan" en la misma dirección. 1 es muy parecido; 0, nada que ver.

### Dónde falla
Casi siempre en la **búsqueda**, no en el modelo. Si el fragmento correcto no llega, la respuesta será mala. Por eso primero se evalúa la recuperación.

### Ejemplo
RAG en miniatura, sin internet. Usa TF-IDF en vez de embeddings, pero el mecanismo es el mismo:
```python
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
frag = ["El Kt/V mide la dosis de diálisis. La meta mínima es 1.2 por sesión.",
        "La hipotensión es la complicación más frecuente. Se maneja bajando la ultrafiltración.",
        "La fístula arteriovenosa es el acceso preferido por su menor riesgo de infección.",
        "El catéter central se usa cuando no hay otro acceso y tiene mayor riesgo de infección."]
v = TfidfVectorizer(strip_accents="unicode", ngram_range=(1, 2)).fit(frag)
def buscar(pregunta, k=2):
    s = cosine_similarity(v.transform([pregunta]), v.transform(frag))[0]
    return [(round(s[i], 2), i) for i in s.argsort()[::-1][:k]]
for p in ["¿Cuál es la meta de Kt/V?", "¿Qué acceso tiene menor riesgo de infección?", "¿Cómo trato una caída de presión?"]:
    print(p); [print("   ", s, frag[i][:60]) for s, i in buscar(p)]
```
La tercera pregunta falla: "caída de presión" no comparte palabras con "hipotensión". Los **embeddings** resuelven justo eso, porque comparan significado.

### Ejercicios

**Ejercicio.** ¿Fragmentos muy grandes o muy pequeños? ¿Qué problema da cada extremo?

**Solución.** Muy grandes: traen mucho relleno y la búsqueda pierde precisión. Muy pequeños: pierden contexto ("esto se contraindica", ¿qué es "esto"?). Se empieza por secciones de unas 200 a 500 palabras, con algo de superposición.

**Ejercicio.** El sistema responde mal. ¿Qué revisas primero?

**Solución.** Si los fragmentos recuperados contenían la respuesta. Si no, el problema es la búsqueda y cambiar de modelo no ayuda.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y agrega 3 fragmentos y 3 preguntas tuyas.
- [ ] En tu equipo, reemplaza TF-IDF por embeddings: `pip install sentence-transformers` y el modelo `paraphrase-multilingual-MiniLM-L12-v2`, que entiende español.
- [ ] Escribe cómo aplicarías RAG a los protocolos de una unidad renal.

### Rúbrica: lo lograste si puedes decir
- [ ] Explico las 4 etapas de una arquitectura RAG
- [ ] Tengo diseñado cómo aplicaría RAG a mis propios datos
- [ ] Generé embeddings y calculé similitud entre textos

### Tarjetas

- **¿Qué es RAG?**
  Buscar fragmentos relevantes y dárselos al modelo para que responda con ellos.

- **¿Qué es un embedding?**
  Una lista de números que representa el significado de un texto.

- **Un RAG responde mal, ¿qué revisas primero?**
  Si la búsqueda trajo el fragmento correcto.

- **¿Qué ventaja tienen los embeddings sobre buscar por palabras?**
  Encuentran textos con el mismo significado aunque usen otras palabras.


## 19.4 LangChain básico

**Por qué importa:** LangChain encadena los pasos (recuperar contexto, armar prompt, llamar modelo) en vez de hacerlo todo a mano. Conviene conocerlo aunque no dependas de él.

**LangChain** es una librería con piezas listas para armar aplicaciones con LLM: cargar documentos, partirlos, buscarlos y encadenar pasos.

### Cuándo ayuda y cuándo no
| Ayuda | Estorba |
|---|---|
| prototipos rápidos | una sola llamada sencilla |
| cambiar de proveedor sin reescribir | cuando algo falla y no ves por qué |
| muchos conectores listos | cambia seguido y los tutoriales envejecen |

### El operador |
Encadena como en la terminal: `plantilla | modelo | lector`. La salida de uno entra al siguiente.

### Lo que preguntan en entrevistas
No es "¿sabes LangChain?", sino "¿por qué lo usaste?". Haber hecho lo mismo con y sin él te da la mejor respuesta.

### Ejemplo
`pip install langchain-google-genai langchain-text-splitters`:
```python
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_google_genai import ChatGoogleGenerativeAI

plantilla = ChatPromptTemplate.from_template(
    "Responde solo con el contexto. Si no está, di 'No aparece en el documento'.\n\n"
    "Contexto:\n{contexto}\n\nPregunta: {pregunta}")
modelo = ChatGoogleGenerativeAI(model="gemini-flash-latest", temperature=0)
cadena = plantilla | modelo | StrOutputParser()
print(cadena.invoke({"contexto": "La meta mínima de Kt/V es 1.2.", "pregunta": "¿Cuál es la meta?"}))
```
Lo mismo sin LangChain:
```python
pedido = f"Responde solo con el contexto...\n\nContexto:\n{contexto}\n\nPregunta: {pregunta}"
print(cliente.models.generate_content(model=MODELO, contents=pedido).text)
```
Para una sola llamada, la segunda es más clara.

### Ejercicios

**Ejercicio.** Un equipo quiere un clasificador de correos: una llamada con salida en JSON. ¿Recomiendas LangChain?

**Solución.** No. El SDK oficial con un esquema de salida es más simple, tiene menos dependencias y es más fácil de mantener.

**Ejercicio.** ¿Y para un buscador sobre 40 tipos de documentos que quizás cambie de proveedor?

**Solución.** Ahí sí puede ayudar: aprovechas sus conectores y cambias de modelo sin reescribir todo.

### Pasos de hoy
- [ ] Ejecuta las dos versiones y comprueba que hacen lo mismo.
- [ ] Agrega la búsqueda de ayer a la cadena.
- [ ] Escribe en 5 líneas si para tu caso vale la pena, y por qué.

### Rúbrica: lo lograste si puedes decir
- [ ] Construí una cadena que combina contexto propio con una pregunta
- [ ] Uso plantillas de prompt con variables
- [ ] Tengo un criterio propio sobre cuándo usar LangChain y cuándo no

### Tarjetas

- **¿Cuándo NO conviene LangChain?**
  Para una sola llamada sencilla: el SDK directo es más claro.

- **¿Qué hace el operador | en LangChain?**
  Encadena pasos: la salida de uno es la entrada del siguiente.

- **¿Qué instrucción evita que un RAG invente?**
  Responder solo con el contexto y decir cuando no aparece.


## 19.5 Caso de uso propio

**Por qué importa:** Un asistente que responde sobre tus propios datos biomédicos es un proyecto de portafolio que casi nadie más va a tener, y combina tus dos mundos.

Construyes un **asistente que responde preguntas sobre tu proyecto de bioestadística**, con citas y sin inventar.

### Define los límites primero
- **Sí responde**: qué datos usé, qué prueba apliqué, qué encontré.
- **No responde**: consejos médicos, temas ajenos al documento.

### Mide con 10 preguntas
| Tipo | Cuántas |
|---|---|
| Respuesta directa en el texto | 5 |
| Requiere unir dos partes | 2 |
| **No** está en el documento | 3 |

Las 3 últimas son las más importantes: un buen asistente dice *"no aparece"*.

### Ejemplo
Interfaz mínima. `pip install streamlit` y luego `streamlit run app.py`:
```python
import streamlit as st
from motor import buscar, responder     # tus funciones de los días 3 y 2

st.title("Pregúntale a mi proyecto")
st.caption("Demo académica. Responde solo con el informe publicado.")
if pregunta := st.chat_input("Ej.: ¿qué prueba usaste?"):
    st.chat_message("user").write(pregunta)
    fragmentos = buscar(pregunta, k=3)
    with st.chat_message("assistant"):
        st.write(responder(pregunta, fragmentos))
        with st.expander("Fragmentos usados"):
            for f in fragmentos: st.write("•", f)
```
Mostrar los fragmentos usados genera confianza y te ayuda a encontrar fallas.

### Pasos de hoy
- [ ] Escribe los límites y las 10 preguntas **antes** de programar.
- [ ] Arma el flujo: partir, buscar, responder citando.
- [ ] Ejecuta las 10 preguntas y llena una tabla: ¿correcta?, ¿citó bien?, ¿inventó?
- [ ] Corrige la falla más frecuente y repite.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi asistente responde preguntas sobre mis propios datos
- [ ] Probé 10 preguntas y documenté los fallos
- [ ] Tiene límites explícitos para no inventar cuando no sabe

### Tarjetas

- **¿Qué preguntas no pueden faltar al probar un asistente?**
  Las que no tienen respuesta en el documento, para ver si inventa.

- **¿Por qué mostrar los fragmentos usados?**
  Para que el usuario verifique y tú encuentres fallas.


## 19.6 Documentar y publicar

**Por qué importa:** Un proyecto de GenAI sin documentación de limitaciones es sospechoso. Documentar honestamente qué falla es lo que le da credibilidad técnica.

Publicar un proyecto con IA exige más honestidad que cualquier otro: todos saben que estos sistemas fallan. Mostrar **cuándo** falla el tuyo te distingue.

### Qué debe decir el README
1. Qué hace y **qué no**.
2. Modelo usado y fecha (cambian seguido).
3. Resultado de tus 10 preguntas, en una tabla.
4. Dos fallas reales, con ejemplo.
5. Cómo configurar la clave, con un `.env.example` **sin** la clave.
6. Costo aproximado por consulta.
7. Privacidad.

### Sobre privacidad
Con datos reales de pacientes harían falta autorización, anonimización, un contrato con el proveedor sobre el uso de los datos y revisión humana.

### Ejemplo
| Medida | Resultado |
|---|---|
| Correctas | 8 de 10 |
| Citó el fragmento correcto | 7 de 10 |
| Dijo "no aparece" cuando debía | 2 de 3 |

> **Falla conocida.** A *"¿cuántos pacientes había?"* respondió con el número de genes: los dos números estaban en el mismo fragmento. Pendiente: partir el texto en fragmentos más pequeños.

(Los números son de ejemplo: pon los tuyos.)

### Pasos de hoy
- [ ] Escribe el README con los 7 puntos.
- [ ] Revisa que la clave no esté en el historial: `git log -p | grep -i "api_key"`.
- [ ] Publica en GitHub, portafolio y LinkedIn.

### Rúbrica: lo lograste si puedes decir
- [ ] El README documenta limitaciones con ejemplos concretos de fallo
- [ ] Incluye una sección de privacidad y ética con datos de salud
- [ ] Está publicado en GitHub, portafolio y LinkedIn

### Tarjetas

- **¿Qué archivo muestra cómo configurar la clave sin revelarla?**
  .env.example

- **¿Qué harías falta para usar datos reales de pacientes con un LLM?**
  Autorización, anonimización, contrato sobre el uso de datos y revisión humana.


# Semana 20: Proyecto integrador y cierre del mes


## 20.1 Definición del proyecto integrador

**Por qué importa:** Combinar dos tecnologías del mes en un solo proyecto demuestra que puedes integrar, no solo seguir tutoriales sueltos. Eso es lo que diferencia a un junior de un candidato listo.

Esta semana unes lo aprendido en **un proyecto con sentido**. Empieza por el problema.

### Tres ideas a tu medida
1. **Clasificador reproducible**: pipeline en Nextflow que toma conteos de expresión, entrena, evalúa y genera un informe.
2. **Alerta de Kt/V bajo**: con datos simulados, predecir qué sesiones quedarán por debajo de 1.2 y servirlo en una API con Docker.
3. **Asistente de protocolos**: RAG sobre guías públicas de hemodiálisis, con citas.

La segunda es la más original: une tu experiencia clínica con datos, y **casi nadie más puede contarla**.

### Alcance: la regla de las 5 sesiones
Escribe todo lo que te gustaría. Tacha la mitad. Ahora ordena lo que queda: lo primero debe funcionar solo.

### Ejemplo
Ficha del proyecto (una página, antes de programar):

| | |
|---|---|
| **Problema** | Las sesiones con dosis baja se detectan tarde |
| **Usuario** | Coordinador de enfermería |
| **Qué entrega** | Lista diaria de sesiones en riesgo |
| **Datos** | Simulados con rangos realistas |
| **Éxito** | Detecta 80% con menos de 3 falsas alarmas por caso |
| **Fuera del alcance** | App móvil, conexión con historia clínica |
| **Plan B** | Si la API no sale, un informe en notebook |

### Pasos de hoy
- [ ] Elige una idea y llena la ficha.
- [ ] Dibuja la arquitectura.
- [ ] Crea el repositorio con README (la ficha) y la estructura de carpetas.
- [ ] Abre una *issue* en GitHub por cada tarea.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo definido el problema que resuelve, no solo la tecnología
- [ ] La arquitectura está diagramada con sus componentes
- [ ] Tengo criterios de éxito escritos antes de empezar a programar

### Tarjetas

- **¿Por dónde empieza un proyecto: tecnología o problema?**
  Por el problema y quién lo tiene.

- **¿Qué es un plan B en un proyecto corto?**
  Una versión más simple que igual entrega valor si algo falla.


## 20.2 Implementación parte 1

**Por qué importa:** Hoy toca escribir código, no seguir planeando. El primer día de implementación define si el diseño era viable.

Construye un **esqueleto que camina**: la versión más tonta posible, pero que va de principio a fin. Datos falsos, modelo trivial, salida fea. Pero **funciona**.

Después mejoras cada pieza. Así nunca llegas al viernes con partes excelentes que no se conectan.

### Commits pequeños
Uno por idea: *"agrega lectura de datos"*. Si algo se daña, sabes cuándo.

### Al terminar el día
Deja escrito el **siguiente paso exacto**. Mañana arrancas en 2 minutos y no en 20.

### Ejemplo
Generar datos simulados creíbles, por si elegiste la idea 2:
```python
import numpy as np, pandas as pd
rng = np.random.default_rng(42); n = 1500
df = pd.DataFrame({
    "peso_seco": rng.normal(68, 13, n).clip(40, 120).round(1),
    "minutos":   rng.choice([180, 210, 240], n, p=[.15, .25, .60]),
    "flujo_sangre": rng.normal(340, 45, n).clip(200, 450).round(),
    "cateter":   rng.random(n) < .3})
vol = .58 * df.peso_seco                                   # litros de agua corporal
aclar = .72 * df.flujo_sangre * np.where(df.cateter, .88, 1)  # mL/min, aproximado
df["ktv"] = (aclar * df.minutos / 1000 / vol + rng.normal(0, .10, n)).round(2)
df["bajo"] = (df.ktv < 1.2).astype(int)
print(df.head(4).to_string())
print(f"\nKt/V medio {df.ktv.mean():.2f}   sesiones bajas {df.bajo.mean():.1%}")
print(df.groupby("cateter").bajo.mean().round(3).to_dict())
```
Declara siempre que son datos simulados y con qué fórmula.

### Pasos de hoy
- [ ] Haz funcionar el esqueleto de punta a punta.
- [ ] Mínimo 4 commits.
- [ ] Escribe en el README, sección *Siguiente*, qué harás mañana.

### Rúbrica: lo lograste si puedes decir
- [ ] El esqueleto del proyecto está montado y versionado
- [ ] El componente principal funciona de forma aislada
- [ ] Tengo notas claras de lo que sigue

### Tarjetas

- **¿Qué es un esqueleto que camina?**
  La versión más simple que recorre el sistema de principio a fin.

- **¿Qué dejas escrito al terminar cada sesión?**
  El siguiente paso exacto.


## 20.3 Implementación parte 2

**Por qué importa:** Los errores de integración aparecen en el segundo día, cuando dos piezas que funcionaban por separado tienen que hablarse. Ahí es donde se aprende de verdad.

Hoy reemplazas las partes tontas por las buenas, y preparas el código para cuando algo salga mal.

### Errores con mensaje útil
Malo: `KeyError: 'peso'`. Bueno: *"Falta la columna 'peso_seco' en datos.csv. Columnas encontradas: ..."*. Piensa en quien lo leerá a las 2 a. m.

### logging en vez de print
Trae hora y nivel (INFO, WARNING, ERROR), y se puede apagar o guardar en un archivo.

### Si te atascas más de 30 minutos
1. Reduce el problema al ejemplo más pequeño que falla.
2. Lee el error de **abajo hacia arriba**.
3. Explícaselo a alguien en voz alta.
4. Haz otra tarea y vuelve.

### Ejemplo
```python
import logging, sys, pandas as pd
logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(message)s", stream=sys.stdout, force=True)
log = logging.getLogger("proyecto")
NECESARIAS = {"peso_seco", "minutos", "flujo_sangre"}

def validar(df):
    faltan = NECESARIAS - set(df.columns)
    if faltan:
        raise ValueError(f"Faltan columnas: {sorted(faltan)}. Encontradas: {list(df.columns)}")
    malas = ~df["minutos"].between(60, 480)
    if malas.any():
        log.warning("%d filas con duración imposible; se descartan", malas.sum())
    log.info("Quedan %d filas válidas", (~malas).sum())
    return df[~malas]

validar(pd.DataFrame({"peso_seco": [70, 65], "minutos": [240, 2400], "flujo_sangre": [350, 300]}))
try: validar(pd.DataFrame({"peso": [70]}))
except ValueError as e: log.error(e)
```

### Pasos de hoy
- [ ] Reemplaza el modelo trivial por el real, con validación cruzada.
- [ ] Agrega validación de entradas y logging.
- [ ] Escribe 3 pruebas con pytest.
- [ ] Limpia: borra código comentado y nombres como `df2_final`.

### Rúbrica: lo lograste si puedes decir
- [ ] Los componentes funcionan integrados de punta a punta
- [ ] El proyecto maneja errores esperables sin caerse
- [ ] El código está refactorizado y con commits limpios

### Tarjetas

- **¿Qué ventaja tiene logging sobre print?**
  Niveles, hora, y se puede apagar o enviar a un archivo.

- **¿Cómo se lee un error de Python?**
  De abajo hacia arriba: la última línea dice qué pasó.

- **¿Qué debe decir un buen mensaje de error?**
  Qué faltó, dónde y qué se encontró en su lugar.


## 20.4 Documentación profesional

**Por qué importa:** Un README completo es lo que separa un proyecto de portafolio de un experimento personal. Es también lo que se lee primero en una revisión técnica.

La documentación es lo **único** que leerán muchas personas. Escríbela para alguien apurado.

### Orden
1. Una frase: qué hace y para quién.
2. Imagen: captura o diagrama.
3. Resultado principal, con número.
4. Cómo probarlo en 3 comandos.
5. Cómo funciona.
6. Decisiones: qué elegiste y **por qué**.
7. Limitaciones y siguiente paso.

La sección 6 casi nadie la escribe y es la que más interesa a un entrevistador técnico.

### Ejemplo
```markdown
## Decisiones
- **Regresión logística y no XGBoost.** Rindieron casi igual, y un
  coordinador necesita entender por qué se señala una sesión.
- **Umbral de 0.3.** Preferí más falsas alarmas a perder sesiones bajas:
  revisar una sesión toma un minuto.
- **Datos simulados.** No usé datos reales por privacidad. El modelo
  muestra el método, no sirve para uso clínico.
```
Un diagrama que GitHub dibuja solo:
````markdown
```mermaid
flowchart LR
  A[datos.csv] --> B[validar] --> C[modelo] --> D[API] --> E[lista de riesgo]
```
````

### Pasos de hoy
- [ ] Escribe el README con las 7 secciones.
- [ ] Agrega diagrama y captura.
- [ ] Pide a alguien que lo corra siguiendo solo el README. Anota dónde se detiene.
- [ ] Agrega una licencia (MIT es lo habitual).

### Rúbrica: lo lograste si puedes decir
- [ ] El README tiene todas las secciones y evidencia visual
- [ ] Alguien más pudo correr el proyecto siguiendo solo la documentación
- [ ] Incluye limitaciones y trabajo futuro de forma honesta

### Tarjetas

- **¿Qué sección del README interesa más a un entrevistador técnico?**
  Las decisiones: qué elegiste y por qué.

- **¿Cómo dibujas un diagrama directamente en GitHub?**
  Con un bloque de código mermaid.


## 20.5 Publicación

**Por qué importa:** Publicarlo en los tres canales es lo que lo convierte en parte real de tu portafolio y multiplica las probabilidades de que un reclutador lo vea.

Última revisión y publicación.

### Revisión de seguridad
Lo que subiste una vez queda en el **historial**, aunque después lo borres. Revisa todo:
```bash
git log --all --stat | grep -Ei "\.env|\.pem|secret|credencial"
git grep -nEi "api[_-]?key|password|token" $(git rev-list --all | head -50)
```

### Presentación del repositorio
- Descripción de una línea y 5 a 8 *topics* (`bioinformatics`, `nextflow`, `docker`...): así te encuentran.
- Fíjalo en tu perfil: GitHub deja destacar 6.

### LinkedIn
La primera línea es el **problema**. Cuenta algo que salió mal: genera más conversación que un éxito perfecto.

### Ejemplo
> En hemodiálisis, una sesión con dosis baja a veces se descubre semanas después.
>
> Con datos simulados construí un prototipo que las señala el mismo día. Lo más difícil no fue el modelo, sino decidir cuántas falsas alarmas tolera un coordinador en un turno lleno.
>
> Código y decisiones en el primer comentario. Quienes trabajan en unidades renales: ¿qué aviso les serviría de verdad?

### Pasos de hoy
- [ ] Haz la revisión de seguridad.
- [ ] Pon descripción, topics y fíjalo en tu perfil.
- [ ] Agrega la tarjeta en tu portafolio.
- [ ] Publica en LinkedIn con tu voz.

### Rúbrica: lo lograste si puedes decir
- [ ] Verifiqué que no hay credenciales ni datos sensibles en el repositorio
- [ ] El repositorio tiene descripción y topics
- [ ] Está publicado en portafolio y LinkedIn con enfoque en el resultado

### Tarjetas

- **¿Borrar una clave en un commit nuevo la elimina del repositorio?**
  No, sigue en el historial. Hay que anularla.

- **¿Para qué sirven los topics de GitHub?**
  Para que te encuentren en las búsquedas.


## 20.6 Repaso y consolidación del mes

**Por qué importa:** Cerrar el mes actualizando los CVs asegura que las certificaciones y proyectos nuevos lleguen realmente a los reclutadores, que es el punto de todo esto.

Cierre técnico del plan. Desde el lunes te concentras en **conseguir el trabajo**.

### Un CV que se sostiene
Por cada habilidad que escribas, ten lista la prueba: *"¿dónde la usaste?"*. Si no la tienes, sácala.

### Coherencia
Reclutadores comparan CV, LinkedIn y portafolio. Mismas fechas, mismos cargos, mismos nombres de proyecto.

### De tarea a logro
- Tarea: *"Uso de Python y Docker"*.
- Logro: *"Automaticé con Nextflow y Docker un análisis de RNA-seq que antes requería varios pasos manuales"*.

### Ejemplo
| Habilidad en el CV | Prueba |
|---|---|
| Nextflow | rnaseq-nf |
| Docker | API de riesgo |
| Power BI | tablero de salud |
| SQL | sql-practica |
| PyTorch | malaria-pytorch |

### Pasos de hoy
- [ ] Llena tu tabla de habilidad y prueba.
- [ ] Actualiza los 3 CV con los proyectos nuevos.
- [ ] Compara CV, LinkedIn y portafolio línea por línea.
- [ ] Repaso de tarjetas y 3 problemas de SQL.

### Rúbrica: lo lograste si puedes decir
- [ ] Los 3 CVs incluyen los proyectos y habilidades del trimestre
- [ ] CV, LinkedIn y portafolio dicen lo mismo, sin contradicciones
- [ ] Resolví los 3 problemas de SQL de mantenimiento

### Tarjetas

- **¿Qué debe acompañar a cada habilidad del CV?**
  Una prueba: el proyecto donde la usaste.

- **¿Qué diferencia hay entre tarea y logro?**
  La tarea dice qué hacías; el logro, qué cambió gracias a eso.


# Semana 21: Agile/Jira + simulacro de prueba técnica


## 21.1 Fundamentos de Scrum y Kanban

**Por qué importa:** Casi toda oferta de datos pide 'metodologías ágiles'. No necesitas ser experto: necesitas hablar el idioma sin titubear cuando te pregunten en la entrevista.

**Ágil** es trabajar en ciclos cortos, mostrar avances y ajustar. En vez de entregar todo en 6 meses, entregas algo útil cada 2 semanas.

### Scrum
- **Roles**: *Product Owner* decide qué va primero; *Scrum Master* cuida el proceso y quita obstáculos; los *desarrolladores* construyen.
- **Sprint**: ciclo fijo, casi siempre de 2 semanas.
- **Reuniones**: planificación, diaria (15 minutos), revisión (mostrar) y retrospectiva (mejorar cómo trabajamos).
- **Listas**: el *backlog* (todo lo pendiente) y el *sprint backlog* (lo de estas 2 semanas).

### Kanban
Un tablero con columnas (*Por hacer, En curso, Hecho*) y un **límite** de tareas en curso. Sin ciclos fijos.

### ¿Cuál?
- Trabajo planeable, un producto: Scrum.
- Pedidos que llegan todo el tiempo (soporte, informes): Kanban.

### Ya lo has vivido
La entrega de turno es una reunión diaria: qué pasó, qué sigue, qué preocupa. El tablero de camas es un Kanban. Dilo en la entrevista.

### Ejemplo
**Historia de usuario**, la forma de pedir trabajo:

> *Como* coordinadora de enfermería, *quiero* ver cada mañana las sesiones con Kt/V bajo, *para* ajustar el tratamiento ese mismo día.

**Criterios de aceptación** (cómo se sabe que está hecho):
- Se actualiza antes de las 7:00.
- Muestra paciente, sede y valor.
- Si falta el dato, lo dice.

### Ejercicios

**Ejercicio.** ¿Scrum o Kanban? (a) equipo que construye una app; (b) analista que recibe pedidos de 5 áreas.

**Solución.** (a) Scrum, (b) Kanban.

**Ejercicio.** Escribe una historia de usuario para un tablero de inasistencias.

**Solución.** *Como* jefe de la unidad, *quiero* ver qué pacientes faltaron dos veces este mes, *para* llamarlos antes de que se descompensen.

**Ejercicio.** En la reunión diaria alguien explica 15 minutos un problema técnico. ¿Qué se hace?

**Solución.** Se anota y lo ven después solo los involucrados. La diaria es para coordinar, no para resolver.

### Pasos de hoy
- [ ] Mira en el curso en español: roles, reuniones y listas.
- [ ] Resuelve los ejercicios.
- [ ] Escribe 3 historias de usuario de tu proyecto integrador.

### Rúbrica: lo lograste si puedes decir
- [ ] Nombro los 3 roles y las 4 ceremonias de Scrum sin dudar
- [ ] Explico qué es un límite de WIP y para qué sirve
- [ ] Sé argumentar cuándo Kanban es mejor opción que Scrum

### Tarjetas

- **¿Qué decide el Product Owner?**
  Qué se hace primero: prioriza el backlog.

- **¿Qué diferencia hay entre Scrum y Kanban?**
  Scrum trabaja en ciclos fijos; Kanban es flujo continuo con límite de tareas en curso.

- **¿Cómo se escribe una historia de usuario?**
  Como [quién], quiero [qué], para [para qué].

- **¿Para qué es la retrospectiva?**
  Para mejorar la forma de trabajar del equipo.


## 21.2 Jira práctico y métricas ágiles

**Por qué importa:** Jira es donde Scrum y Kanban se ven en la práctica. Haber tocado la herramienta, aunque sea en un proyecto propio, cambia cómo respondes en una entrevista.

**Jira** es el tablero digital más usado. Se aprende en una tarde.

### Tipos de tarea
- **Épica**: un objetivo grande (*Tablero de calidad*).
- **Historia**: algo útil para el usuario.
- **Tarea**: trabajo técnico.
- **Error** (*bug*): algo que no funciona.

### Estimar con puntos
Los puntos miden **tamaño relativo**, no horas. Se usa 1, 2, 3, 5, 8, 13. Si algo pasa de 8, se parte.

### Dos medidas
- **Velocidad**: puntos que el equipo termina por sprint. Sirve para planear, **no** para comparar equipos.
- **Burndown**: lo que falta, día a día. Línea plana: el equipo está bloqueado. Caída vertical al final: se cierran tareas a última hora.

### Ejemplo
Tu proyecto en Jira:
```
ÉPICA  Alerta de Kt/V bajo
 ├─ Historia (5)  Ver lista diaria de sesiones en riesgo
 ├─ Tarea    (3)  Entrenar y validar el modelo
 ├─ Tarea    (2)  Escribir el Dockerfile
 └─ Error    (1)  Falla cuando falta el flujo de sangre
```

### Ejercicios

**Ejercicio.** El equipo cerró 21, 18 y 24 puntos. ¿Cuánto planeas para el próximo sprint?

**Solución.** Cerca de 21, el promedio. Planear 30 "porque esta vez sí" es la receta para no cumplir.

**Ejercicio.** Una historia vale 21 puntos. ¿Qué haces?

**Solución.** Partirla en varias más pequeñas que entreguen algo útil cada una.

### Pasos de hoy
- [ ] Crea una cuenta gratuita de Jira y ponla en español.
- [ ] Crea un proyecto Scrum con tu proyecto integrador: 1 épica y 6 tareas.
- [ ] Inicia un sprint y mueve 2 tareas hasta *Hecho*. Guarda una captura.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo un proyecto de Jira con un sprint real cargado
- [ ] Distingo épica, historia, tarea y error
- [ ] Leo un burndown chart y sé qué indica si la línea no baja

### Tarjetas

- **¿Qué miden los puntos de historia?**
  El tamaño relativo del trabajo, no horas.

- **¿Qué es la velocidad de un equipo?**
  Los puntos que termina por sprint; sirve para planear.

- **¿Qué indica un burndown plano?**
  Que no se está cerrando trabajo: hay un bloqueo.

- **¿Qué es una épica?**
  Un objetivo grande que agrupa varias historias.


## 21.3 Repaso Agile aplicado a ofertas reales

**Por qué importa:** Ver cómo se pide Agile en ofertas reales te confirma qué profundidad necesitas, que suele ser mucho menos de lo que uno teme.

"Conocimiento en metodologías ágiles" aparece en muchísimas ofertas. Casi nunca piden ser experto: quieren saber que **puedes trabajar en equipo de forma ordenada**.

### Leer una oferta
| Dice | Significa |
|---|---|
| "Deseable Scrum" | con entenderlo basta |
| "Experiencia en entornos ágiles" | haber trabajado con tablero y entregas |
| "Certificación Scrum" | otro tipo de cargo, no el tuyo |

### Responder con honestidad
Fórmula: **lo que no tengo + lo que sí hice + cómo lo aplicaría**. Nunca inventes: la siguiente pregunta siempre pide detalles.

### Ejemplo
> "No he trabajado en un equipo de datos con Scrum formal. Mis proyectos los llevo en Jira con sprints de dos semanas, y en el servicio de diálisis coordino un equipo por turnos: priorizar, repartir y ajustar en el día es mi rutina. Me adaptaría rápido a la forma de trabajo de ustedes."

### Ejercicios

**Ejercicio.** ¿Qué está mal en: "Sí, manejo Scrum perfectamente"?

**Solución.** Es vago y exagerado. La siguiente pregunta será *"cuéntame de tu último sprint"*, y ahí se cae.

**Ejercicio.** Una oferta pide 7 requisitos y cumples 4. ¿Aplicas?

**Solución.** Si entre los 4 están los indispensables, sí. Muchas ofertas describen a la persona ideal, no a la que contratan.

### Pasos de hoy
- [ ] Toma 3 ofertas reales y clasifica cada requisito: indispensable o deseable.
- [ ] Marca cuáles cumples y con qué prueba.
- [ ] Escribe tu respuesta sobre Ágil y dila en voz alta 3 veces.

### Rúbrica: lo lograste si puedes decir
- [ ] Sé qué nivel de Agile piden realmente las ofertas que me interesan
- [ ] Tengo redactada una respuesta honesta y sin excusas
- [ ] La digo en voz alta con naturalidad

### Tarjetas

- **¿Cuál es la fórmula para responder sobre algo que no has hecho formalmente?**
  Lo que no tengo, lo que sí hice y cómo lo aplicaría.

- **¿Aplicas si no cumples todos los requisitos?**
  Sí, si cumples los indispensables.

- **¿Por qué no conviene exagerar en una entrevista?**
  Porque la siguiente pregunta pide detalles y ahí se nota.


## 21.4 Simulacro de prueba técnica: parte 1

**Por qué importa:** Muchas empresas de datos en Colombia usan una prueba tipo take-home antes de la entrevista. Practicar el formato bajo reloj importa tanto como saber el contenido.

Una **prueba técnica** típica: te dan un archivo, una pregunta y un plazo. Hoy la haces en 90 minutos.

### Reparto del tiempo
| Minutos | Qué |
|---|---|
| 0 a 10 | Leer dos veces. ¿Qué decisión quieren tomar? |
| 10 a 25 | Conocer y revisar los datos |
| 25 a 65 | Análisis: primero lo que responde la pregunta |
| 65 a 80 | Conclusión y gráficos |
| 80 a 90 | Revisar números y ortografía |

### Lo que evalúan de verdad
1. ¿Respondió **lo que se preguntó**?
2. ¿Los números están bien?
3. ¿Se entiende?
4. ¿Escribió sus supuestos?

La complejidad del modelo casi nunca está en la lista.

### Ejemplo
**Tu caso de hoy.** Usa la base de la pestaña *Practicar*:

> *"La gerencia quiere saber por qué suben las complicaciones y qué hacer. Tiene 5 minutos para leerte. Entrega: consultas SQL, 2 gráficos y una página de conclusiones."*

Pistas de por dónde mirar: sede, modelo de máquina, duración, ganancia de peso, mes. Y **verifica primero si es cierto** que suben.

### Pasos de hoy
- [ ] Cronómetro en 90 minutos, sin interrupciones ni ayuda.
- [ ] Escribe cada supuesto que hagas.
- [ ] Al terminar, anota dónde perdiste tiempo.

### Rúbrica: lo lograste si puedes decir
- [ ] Completé la prueba dentro del tiempo límite
- [ ] Documenté los supuestos que tuve que asumir
- [ ] Sé en qué fase se me va el tiempo y puedo ajustarlo

### Tarjetas

- **¿Qué se evalúa primero en una prueba técnica?**
  Si respondiste lo que se preguntó.

- **¿Qué haces si el enunciado es ambiguo?**
  Escribir el supuesto y seguir (o preguntar, si se puede).

- **La gerencia dice que algo sube. ¿Qué haces primero?**
  Verificar en los datos si es cierto.


## 21.5 Simulacro de prueba técnica: parte 2

**Por qué importa:** La parte de comunicar resultados a alguien no técnico se evalúa tanto como el análisis. Muchos candidatos técnicamente buenos fallan justo aquí.

Conviertes el análisis de ayer en algo que un gerente lee en 2 minutos.

### Pirámide: la conclusión primero
1. **Respuesta** en una frase.
2. **Tres razones** con números.
3. **Qué recomiendo**.
4. Detalle técnico, al final.

Es al revés de como lo descubriste, y así debe ser.

### Recomendación útil
Vaga: *"Mejorar los procesos"*. Útil: *"Revisar las máquinas HD-100 de la sede Norte este mes, empezando por la 1 y la 2"*. Dice **qué, dónde y cuándo**.

### Ejemplo
> **Las complicaciones no están subiendo de forma general: se concentran en las máquinas HD-100.**
>
> - Tienen 21% de sesiones con complicación, contra 11% en los demás modelos (18 de 84 y 18 de 160).
> - Todas están en la sede Norte y son las más antiguas.
> - [Lo que encontraste al comparar mes a mes.]
>
> **Recomiendo** una revisión técnica de esas máquinas y comparar los resultados en 8 semanas.
>
> **Limitación.** Con estos datos no puedo separar el efecto de la máquina del de los pacientes que la usan.

### Pasos de hoy
- [ ] Escribe tu resumen con la pirámide, en una página.
- [ ] Deja solo 2 gráficos, con título de conclusión.
- [ ] Presenta en voz alta en 3 minutos y grábate.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi resumen ejecutivo empieza con la conclusión, no con la metodología
- [ ] Los visuales sostienen el mensaje, ninguno es decorativo
- [ ] Incluí limitaciones sin restarle fuerza al hallazgo

### Tarjetas

- **¿Qué va primero en un resumen ejecutivo?**
  La conclusión.

- **¿Qué tres cosas dice una recomendación útil?**
  Qué, dónde y cuándo.


## 21.6 Feedback del simulacro

**Por qué importa:** Un par de ojos externos encuentra en cinco minutos huecos que tú no ves en tu propio trabajo. Es el paso que casi nadie hace y el que más mejora el resultado.

Ver tu trabajo con ojos ajenos es la forma más rápida de mejorar.

### Preguntas que sí sirven
En vez de *"¿qué te parece?"*:
- ¿Cuál es la conclusión? (sin que tú la digas)
- ¿Dónde te perdiste?
- ¿Qué número no te creíste?
- ¿Qué quitarías?

### Recibir
Escucha, anota y agradece. No expliques: si tuviste que explicarlo, el documento no lo decía.

### Ejemplo
Autoevaluación de 0 a 2 puntos por fila:

| Criterio | Puntos |
|---|---|
| La conclusión responde la pregunta | |
| Los números cuadran | |
| Supuestos escritos | |
| Gráficos claros | |
| Recomendación concreta | |
| Limitaciones honestas | |

9 o más: listo para mostrar. Menos de 7: rehaz lo más flojo.

### Pasos de hoy
- [ ] Autoevalúate con la tabla.
- [ ] Pide opinión a una persona técnica y a una que no lo sea.
- [ ] Corrige las 3 cosas más importantes.
- [ ] Guarda la versión final como muestra de trabajo.

### Rúbrica: lo lograste si puedes decir
- [ ] Recibí feedback externo y apliqué al menos 3 correcciones
- [ ] Tengo una versión final presentable como muestra de trabajo
- [ ] Practiqué recibir crítica sin justificarme

### Tarjetas

- **¿Qué pregunta reemplaza a "¿qué te parece?"?**
  "¿Cuál es la conclusión?" o "¿dónde te perdiste?".

- **¿Qué haces mientras te dan una crítica?**
  Escuchar, anotar y agradecer, sin defenderse.


# Semana 22: Entrevistas técnicas: SQL y Python


## 22.1 SQL en entrevistas I

**Por qué importa:** SQL es lo que más se evalúa en entrevistas de datos. Practicar cronometrado simula la presión real, que es distinta a resolver tranquilo en casa.

En una entrevista de SQL miran **cómo piensas**. El silencio juega en contra.

### El guion
1. **Repite** el problema con tus palabras.
2. **Pregunta**: ¿puede haber empates?, ¿hay nulos?, ¿qué es "cliente activo"?
3. **Di el plan**: *"Primero agrupo por mes, luego comparo con el anterior"*.
4. **Escribe** por partes, contando qué haces.
5. **Revisa** en voz alta: duplicados, nulos, orden.

### Los 6 patrones que más se repiten
1. Top N por grupo: `ROW_NUMBER`
2. Comparar con el periodo anterior: `LAG`
3. Encontrar duplicados: `GROUP BY ... HAVING COUNT(*) > 1`
4. Los que no tienen: `LEFT JOIN ... IS NULL`
5. Acumulado: `SUM() OVER (ORDER BY)`
6. Porcentaje del total: `SUM(x) / SUM(SUM(x)) OVER ()`

### Ejemplo
Patrón 6, el menos conocido: porcentaje del costo por sede, en una sola consulta.
```sql
SELECT m.sede, SUM(s.costo) AS costo,
       ROUND(100.0 * SUM(s.costo) / SUM(SUM(s.costo)) OVER (), 1) AS pct
FROM sesiones s JOIN maquinas m ON m.id = s.maquina_id
GROUP BY m.sede;
```
`SUM(SUM(x)) OVER ()`: suma por grupo, y luego la suma de todos los grupos.

### Ejercicios

**Ejercicio.** (10 min) Segundo Kt/V más alto de toda la tabla, sin repetir valores. Columna `ktv`.

**Solución.** DENSE_RANK maneja los empates:
```sql
SELECT DISTINCT ktv FROM (
  SELECT ktv, DENSE_RANK() OVER (ORDER BY ktv DESC) AS r
  FROM sesiones WHERE ktv IS NOT NULL) WHERE r = 2;
```

**Ejercicio.** (12 min) Fechas en que se atendió a más de 3 pacientes. Muestra `fecha` y `n`.

**Solución.** 
```sql
SELECT fecha, COUNT(DISTINCT paciente_id) AS n FROM sesiones
GROUP BY fecha HAVING COUNT(DISTINCT paciente_id) > 3;
```

**Ejercicio.** (12 min) Para cada paciente con sesiones, `nombre` y diferencia entre su último y su primer peso_pre (`cambio`, 1 decimal).

**Solución.** 
```sql
WITH t AS (
  SELECT paciente_id, peso_pre,
    ROW_NUMBER() OVER (PARTITION BY paciente_id ORDER BY fecha) AS a,
    ROW_NUMBER() OVER (PARTITION BY paciente_id ORDER BY fecha DESC) AS z
  FROM sesiones)
SELECT p.nombre, ROUND(MAX(CASE WHEN z=1 THEN peso_pre END)
                     - MAX(CASE WHEN a=1 THEN peso_pre END), 1) AS cambio
FROM t JOIN pacientes p ON p.id = t.paciente_id
GROUP BY p.id, p.nombre;
```

### Pasos de hoy
- [ ] Resuelve los 3 ejercicios **hablando en voz alta** y con cronómetro.
- [ ] Haz 2 problemas de nivel medio en StrataScratch.
- [ ] Escribe los 6 patrones de memoria.

### Rúbrica: lo lograste si puedes decir
- [ ] Resuelvo un problema de nivel medio en 12 minutos o menos
- [ ] Reconozco al menos 3 patrones recurrentes de problemas SQL
- [ ] Reviso mi resultado antes de darlo por terminado

### Tarjetas

- **¿Qué haces antes de escribir SQL en una entrevista?**
  Repetir el problema, preguntar por empates y nulos, y decir el plan.

- **¿Cómo encuentras duplicados?**
  GROUP BY clave HAVING COUNT(*) > 1

- **¿Cómo sacas el porcentaje del total en una sola consulta?**
  SUM(x) / SUM(SUM(x)) OVER ()

- **¿Qué función usas para "el segundo valor más alto"?**
  DENSE_RANK, porque maneja los empates.


## 22.2 Python en entrevistas I

**Por qué importa:** En roles de datos, las preguntas de Python son casi siempre sobre manipulación de datos con pandas, no sobre algoritmos abstractos. Enfocarse ahí es más eficiente.

En entrevistas de datos preguntan más **pandas y Python básico** que algoritmos complicados.

### Lo que debes hacer sin pensar
- Contar: `collections.Counter`
- Diccionario por comprensión: `{k: v for k, v in pares}`
- Ordenar por una clave: `sorted(lista, key=lambda x: x[1], reverse=True)`
- pandas: filtrar, `groupby().agg()`, `merge`, `sort_values`, `drop_duplicates`

### Diccionario y conjunto
Buscar en una lista revisa uno por uno. En un diccionario o conjunto es casi inmediato. **Es la optimización que más preguntan.**

### Tres errores clásicos
1. Valor por defecto mutable: `def f(x=[])` comparte la lista entre llamadas.
2. Modificar una lista mientras la recorres.
3. Confundir copia con referencia: `b = a` no copia.

### Ejemplo
```python
from collections import Counter
adn = "ATGCGATATGCC"
kmeros = Counter(adn[i:i+3] for i in range(len(adn) - 2))
print("K-meros más comunes:", kmeros.most_common(2))

def dos_suman(nums, meta):
    """Posiciones de dos números que suman la meta, en una sola pasada."""
    vistos = {}
    for i, n in enumerate(nums):
        if meta - n in vistos: return vistos[meta - n], i
        vistos[n] = i
print("Dos suman:", dos_suman([3, 8, 11, 5], 13))

def agregar(x, lista=[]):        # error clásico
    lista.append(x); return lista
print(agregar(1), agregar(2), "<- se comparte la misma lista")
```

### Ejercicios

**Ejercicio.** Escribe `es_palindromo_adn(s)`: verdadero si la secuencia es igual a su reversa complementaria (como los sitios de restricción).
```python
def es_palindromo_adn(s):
    pass

print(es_palindromo_adn("GAATTC"), es_palindromo_adn("GATTC"))  # True False
```

**Solución.** 
```python
def es_palindromo_adn(s):
    return s == s.translate(str.maketrans("ACGT", "TGCA"))[::-1]
```

**Ejercicio.** Con pandas, dado `df(paciente, fecha, ktv)`, deja solo la última sesión de cada paciente.

**Solución.** 
```python
df.sort_values("fecha").drop_duplicates("paciente", keep="last")
```

**Ejercicio.** Corrige la función `agregar` del ejemplo.

**Solución.** 
```python
def agregar(x, lista=None):
    lista = [] if lista is None else lista
    lista.append(x)
    return lista
```

### Pasos de hoy
- [ ] Resuelve los 3 ejercicios sin autocompletar.
- [ ] Haz 3 problemas fáciles de pandas en LeetCode (lista *Introduction to Pandas*).
- [ ] Anota las funciones que tuviste que buscar: son las de repasar.

### Rúbrica: lo lograste si puedes decir
- [ ] Resuelvo problemas de pandas sin consultar la documentación básica
- [ ] Traduzco una consulta SQL a pandas y viceversa
- [ ] Tengo una lista de las funciones de pandas más frecuentes en entrevistas

### Tarjetas

- **¿Por qué buscar en un conjunto es más rápido que en una lista?**
  Porque va directo al elemento (O(1)) en vez de revisar uno por uno (O(n)).

- **¿Qué problema tiene def f(x=[])?**
  La lista se comparte entre todas las llamadas.

- **¿Cómo dejas la última fila por paciente en pandas?**
  sort_values("fecha").drop_duplicates("paciente", keep="last")

- **¿Con qué cuentas elementos rápido en Python?**
  collections.Counter


## 22.3 SQL en entrevistas II

**Por qué importa:** Variar el tipo de problema evita que memorices soluciones concretas en vez de entender los patrones, que es lo que falla cuando cambian ligeramente el enunciado.

Preguntas de negocio que se resuelven con SQL. Tres clásicas:

### Embudo
¿Cuántos pasan de un paso al siguiente? *Registrado, agendado, asistió.* Se cuenta con `SUM(CASE WHEN ... THEN 1 ELSE 0 END)`.

### Cohorte
Grupo que empezó en el mismo periodo. *De los que ingresaron en enero, ¿cuántos siguen en abril?* Primero hallas el **mes de inicio** de cada uno; luego cuentas cuántos siguen activos cada mes.

### Retención
El porcentaje de la cohorte que sigue. Es la métrica más importante de una app, y en salud se llama **adherencia**.

### Autounión
Unir una tabla consigo misma para comparar filas. *Pares de pacientes de la misma ciudad.*

### Ejemplo
Cohortes según el mes de la primera sesión:
```sql
WITH inicio AS (
  SELECT paciente_id, strftime('%Y-%m', MIN(fecha)) AS cohorte
  FROM sesiones GROUP BY paciente_id),
activos AS (
  SELECT DISTINCT paciente_id, strftime('%Y-%m', fecha) AS mes FROM sesiones)
SELECT i.cohorte, a.mes, COUNT(*) AS pacientes
FROM inicio i JOIN activos a ON a.paciente_id = i.paciente_id
GROUP BY i.cohorte, a.mes ORDER BY i.cohorte, a.mes;
```

### Ejercicios

**Ejercicio.** Autounión: pares de máquinas distintas del mismo modelo y la misma sede. Muestra `a`, `b` (los dos id) y `modelo`, sin repetir pares.

**Solución.** `a.id < b.id` evita repetir y comparar una consigo misma:
```sql
SELECT a.id AS a, b.id AS b, a.modelo FROM maquinas a
JOIN maquinas b ON a.modelo = b.modelo AND a.sede = b.sede AND a.id < b.id;
```

**Ejercicio.** Embudo de una sola fila: total de sesiones (`total`), con Kt/V medido (`medidas`) y con Kt/V de 1.2 o más (`cumplen`).

**Solución.** 
```sql
SELECT COUNT(*) AS total, COUNT(ktv) AS medidas,
       SUM(CASE WHEN ktv >= 1.2 THEN 1 ELSE 0 END) AS cumplen
FROM sesiones;
```

**Ejercicio.** Porcentaje de sesiones con complicación por mes. Muestra `mes` y `pct` (1 decimal).

**Solución.** 
```sql
SELECT strftime('%Y-%m', fecha) AS mes,
       ROUND(100.0 * COUNT(complicacion) / COUNT(*), 1) AS pct
FROM sesiones GROUP BY mes;
```

### Pasos de hoy
- [ ] Resuelve los 3 ejercicios hablando en voz alta.
- [ ] Haz 2 problemas de cohortes o retención en StrataScratch.
- [ ] Explica en 30 segundos qué es la retención, con un ejemplo de salud.

### Rúbrica: lo lograste si puedes decir
- [ ] Resuelvo problemas de cohortes y embudos
- [ ] Identifico cuándo una window function simplifica el problema
- [ ] Mi lista de patrones cubre los tipos más comunes

### Tarjetas

- **¿Qué es una cohorte?**
  Un grupo que empezó en el mismo periodo y se sigue en el tiempo.

- **¿Qué es un embudo?**
  El conteo de cuántos pasan cada etapa de un proceso.

- **En una autounión, ¿para qué sirve a.id < b.id?**
  Para no repetir pares ni comparar una fila consigo misma.

- **¿Cómo cuentas filas que cumplen una condición?**
  SUM(CASE WHEN condición THEN 1 ELSE 0 END)


## 22.4 Python en entrevistas II

**Por qué importa:** Entender por qué una solución es más eficiente que otra es lo que un entrevistador evalúa de verdad. Que funcione es el mínimo, no el objetivo.

**Big O** dice cómo crece el trabajo cuando crecen los datos.

| Notación | Con 1.000 veces más datos | Ejemplo |
|---|---|---|
| O(1) | igual | buscar en un diccionario |
| O(log n) | casi igual | búsqueda en lista ordenada |
| O(n) | 1.000 veces más | recorrer una lista |
| O(n log n) | algo más que n | ordenar |
| O(n²) | 1.000.000 de veces más | un ciclo dentro de otro |

### Cómo reconocerlo
Un ciclo: O(n). Un ciclo dentro de otro: O(n²). Y ojo: `x in lista` dentro de un ciclo **también** es O(n²), aunque se vea un solo ciclo.

### Memoria en pandas
- Lee solo las columnas que necesitas: `usecols`.
- Texto repetido como `category`: puede ocupar mucho menos.
- Archivos enormes: por partes con `chunksize`, o usa Parquet.

> Primero que funcione, después mide, y solo entonces optimiza.

### Ejemplo
```python
import time, pandas as pd, numpy as np
n = 8000
a, b = list(range(n)), list(range(n//2, n + n//2))
def medir(f):
    t = time.perf_counter(); r = f(); return r, (time.perf_counter()-t)*1000
r1, t1 = medir(lambda: sum(1 for x in a if x in b))          # lista: O(n²)
def rapido():
    s = set(b); return sum(1 for x in a if x in s)           # conjunto: O(n)
r2, t2 = medir(rapido)
print(f"Mismo resultado: {r1 == r2}   lista {t1:.0f} ms   conjunto {t2:.1f} ms")

s = pd.Series(np.random.default_rng(0).choice(["Norte", "Centro", "Sur"], 200_000))
print(f"Texto {s.memory_usage(deep=True)/1e6:.1f} MB   categoría {s.astype('category').memory_usage(deep=True)/1e6:.1f} MB")
```

### Ejercicios

**Ejercicio.** ¿Qué complejidad tiene? `for x in a: if x in lista_b: ...`

**Solución.** O(n²) (n × m): por cada x recorre lista_b. Con `set(lista_b)` baja a O(n).

**Ejercicio.** Un archivo de 12 GB y tienes 8 GB de memoria. ¿Qué haces?

**Solución.** Leer solo las columnas necesarias, procesar por partes (`chunksize`), pasarlo a Parquet, o usar DuckDB o Polars, que manejan datos más grandes que la memoria.

### Pasos de hoy
- [ ] Ejecuta el ejemplo y duplica `n`. ¿Cuánto crece cada tiempo?
- [ ] Resuelve 3 problemas y di la complejidad de cada solución en voz alta.
- [ ] Busca en un script tuyo un `in lista` dentro de un ciclo.

### Rúbrica: lo lograste si puedes decir
- [ ] Determino la complejidad Big O de mis propias soluciones
- [ ] Reescribí una solución ineficiente y medí la mejora
- [ ] Explico la complejidad en voz alta de forma comprensible

### Tarjetas

- **¿Qué complejidad tiene un ciclo dentro de otro?**
  O(n²)

- **¿Cómo mejoras "x in lista" dentro de un ciclo?**
  Convirtiendo la lista en set: pasa de O(n²) a O(n).

- **¿Cómo procesas un CSV más grande que la memoria?**
  Por columnas y por partes (usecols, chunksize), con Parquet, DuckDB o Polars.

- **¿Cuándo se optimiza?**
  Después de que funciona y de medir dónde está la demora.


## 22.5 Mixto y preguntas de negocio

**Por qué importa:** Explicar tu razonamiento en voz alta mientras resuelves es exactamente lo que hace un entrevistador. Hay que practicarlo aparte: pensar en silencio y explicar son habilidades distintas.

Las **preguntas de caso** no tienen una respuesta única. Miran si piensas con orden.

### Estructura en 4 pasos
1. **Aclarar**: ¿para quién?, ¿qué decisión depende de esto?
2. **Plantear**: qué mediría y contra qué lo compararía.
3. **Resolver**: datos, método y riesgos.
4. **Cerrar**: qué recomendaría según el resultado.

### Elegir métricas
Una **principal**, una o dos **de apoyo** y una **de control** (que nada empeore).

### Cuando no sabes
Nunca inventes. *"No lo he usado. Entiendo que sirve para X. Yo lo resolvería así... y para confirmarlo buscaría Y."* Esa respuesta suele dejar mejor impresión que una medio inventada.

### Ejemplo
**"¿Cómo medirías si un nuevo recordatorio mejora la adherencia?"**

> *Aclaro*: ¿adherencia es asistir a la sesión o completarla? Supongo asistir.
> *Planteo*: métrica principal, porcentaje de sesiones asistidas. De control, quejas. Compararía dos grupos asignados al azar por paciente.
> *Resuelvo*: calcularía antes el tamaño de muestra. Riesgo: pacientes del mismo turno conversan y se mezclan los grupos; podría asignar por turno.
> *Cierro*: si sube al menos 3 puntos sin más quejas, lo extendería a todos.

### Ejercicios

**Ejercicio.** "Las reservas cayeron 20% esta semana. ¿Qué haces?"

**Solución.** Primero **verifico** que el dato sea real (carga incompleta, cambio de definición, festivo). Después separo: ¿toda la caída está en una sede, canal o tipo de usuario? Luego busco qué cambió en esa parte: precio, falla técnica, campaña que terminó. Propongo una prueba para confirmar.

**Ejercicio.** "¿Has usado Snowflake?" (y no lo has usado)

**Solución.** "No todavía. Es un almacén en la nube y he usado BigQuery, que trabaja con ideas parecidas: almacenamiento y cómputo separados y SQL estándar. Me tomaría pocos días adaptarme a sus diferencias."

### Pasos de hoy
- [ ] Responde en voz alta los 2 casos, con los 4 pasos.
- [ ] Inventa 2 casos de una empresa a la que quieras entrar y respóndelos.
- [ ] Escribe tu respuesta para cuando no sabes algo.

### Rúbrica: lo lograste si puedes decir
- [ ] Resuelvo problemas explicando mi razonamiento sin trabarme
- [ ] Estructuro una respuesta a una pregunta de caso de negocio
- [ ] Tengo preparado qué decir cuando no sé la respuesta

### Tarjetas

- **¿Qué 4 pasos tiene una respuesta de caso?**
  Aclarar, plantear, resolver y cerrar.

- **Una métrica cae de golpe. ¿Qué verificas primero?**
  Que el dato sea real: carga incompleta, cambio de definición, festivo.

- **¿Qué es una métrica de control?**
  Una que vigila que algo importante no empeore.

- **¿Qué dices si no conoces una herramienta?**
  Que no la has usado, qué entiendes de ella y a qué conocida se parece.


## 22.6 Simulacro grabado

**Por qué importa:** Verte resolviendo un problema revela tics que no notas en el momento: silencios largos, muletillas, dudas. Es incómodo y es lo que más rápido mejora tu desempeño.

Hoy te grabas. Es incómodo y es lo que más mejora.

### Antes
Pantalla compartida, cámara a la altura de los ojos, luz de frente, notificaciones apagadas.

### Durante
- Di en voz alta lo que piensas. Una pausa de 5 segundos está bien; una de 30, no.
- Si te trabas: *"Déjame pensar un momento"*. Es normal.

### Después, mira la grabación y cuenta
- ¿Cuántos segundos tardaste en hacer la primera pregunta?
- ¿Cuántos silencios de más de 15 segundos?
- ¿Cuántas muletillas (*este, o sea*)?
- ¿Revisaste el resultado antes de decir "listo"?

### Ejemplo
Problemas para tu simulacro (15 minutos cada uno):

1. **SQL**: por cada enfermero, el porcentaje de sesiones con complicación y su puesto, solo si tiene 20 sesiones o más.
2. **Python**: dada una lista de `(paciente, fecha)`, encontrar quién pasó más de 14 días sin sesión.

### Ejercicios

**Ejercicio.** Resuelve el problema 1 aquí. Columnas: `nombre`, `pct` (1 decimal), `puesto` (1 = más complicaciones).

**Solución.** 
```sql
WITH t AS (
  SELECT e.nombre, 100.0*COUNT(s.complicacion)/COUNT(*) AS p
  FROM sesiones s JOIN personal e ON e.id = s.personal_id
  GROUP BY e.id, e.nombre HAVING COUNT(*) >= 20)
SELECT nombre, ROUND(p,1) AS pct, RANK() OVER (ORDER BY p DESC) AS puesto FROM t;
```

**Ejercicio.** Resuelve el problema 2 en Python.
```python
from datetime import date
s = [("Ana", date(2026,1,1)), ("Luis", date(2026,1,2)), ("Ana", date(2026,1,20)), ("Luis", date(2026,1,12))]
# debe dar: {'Ana'}
```

**Solución.** 
```python
s.sort()
print({a[0] for a, b in zip(s, s[1:]) if a[0] == b[0] and (b[1] - a[1]).days > 14})
```

### Pasos de hoy
- [ ] Grábate resolviendo los dos problemas.
- [ ] Mira la grabación completa y llena el conteo.
- [ ] Elige 3 mejoras y repite un problema aplicándolas.

### Rúbrica: lo lograste si puedes decir
- [ ] Me grabé resolviendo problemas y revisé la grabación
- [ ] Identifiqué 3 hábitos concretos a corregir
- [ ] Repetí un problema aplicando las correcciones y noté la diferencia

### Tarjetas

- **¿Qué dices si te trabas en una entrevista en vivo?**
  "Déjame pensar un momento", y luego sigo en voz alta.

- **¿Qué revisas antes de decir "listo"?**
  Que el resultado tenga sentido: filas, nulos, duplicados y casos borde.


# Semana 23: Entrevistas de comportamiento y storytelling


## 23.1 Método STAR

**Por qué importa:** STAR es la estructura que usan casi todos los entrevistadores. Responder sin ella suena vago aunque tu experiencia sea buena, y con ella suena sólida aunque sea académica.

*"Cuéntame de una vez que..."*. Estas preguntas se responden con una historia ordenada: el método **STAR**.

- **S**ituación: contexto en 2 frases.
- **T**area: qué te tocaba **a ti**.
- **A**cción: qué hiciste, paso a paso. La parte más larga.
- **R**esultado: qué pasó y qué aprendiste.

Dura entre 90 y 120 segundos.

### Errores comunes
- Decir "hicimos" todo el tiempo. Quieren saber qué hiciste **tú**.
- Contexto eterno y resultado en 3 palabras.
- Elegir una historia donde todo salió perfecto.

### Tu mina de historias
Un turno con dos urgencias a la vez, una alarma que nadie entendía, enseñar a un compañero, un error que se corrigió a tiempo. Demuestran presión, criterio y equipo, que es lo que buscan. Cuéntalas **sin datos que identifiquen a nadie**.

### Ejemplo
Modelo para que veas la forma (reemplázalo por una historia **tuya y real**):

> **S.** En un turno, dos equipos dieron alarma al mismo tiempo y éramos menos personas de lo habitual.
> **T.** Me correspondía decidir a quién atender primero y mantener seguras a las demás personas conectadas.
> **A.** Revisé qué alarma implicaba más riesgo, atendí esa primero, le indiqué a un compañero qué vigilar en la otra y dejé registro de lo ocurrido. Después propuse una lista corta para priorizar alarmas.
> **R.** Las dos sesiones terminaron sin complicaciones. Aprendí a decidir rápido con un criterio claro, y es lo mismo que hago hoy cuando varias tareas de datos parecen urgentes.

### Ejercicios

**Ejercicio.** ¿Qué falla? *"Teníamos un problema con los datos, trabajamos muy duro en equipo y al final salió bien."*

**Solución.** No hay situación concreta, no se sabe qué hizo la persona y el resultado no dice nada. Falta S, T, A y R.

**Ejercicio.** Transforma este resultado: "quedó mejor".

**Solución.** Con algo comprobable: "pasó de revisarse una vez al mes a revisarse cada semana", o "el equipo lo siguió usando". Si no tienes número, describe el cambio. No lo inventes.

### Pasos de hoy
- [ ] Haz una lista de 8 momentos reales de tu trabajo y tu máster.
- [ ] Escribe uno completo con STAR.
- [ ] Dilo en voz alta y cronométralo: menos de 2 minutos.

### Rúbrica: lo lograste si puedes decir
- [ ] Escribí una historia STAR completa con resultado cuantificado
- [ ] Mi respuesta dura entre 90 y 120 segundos hablada
- [ ] Uso 'yo hice' y no 'nosotros hicimos' al describir la acción

### Tarjetas

- **¿Qué significa STAR?**
  Situación, Tarea, Acción y Resultado.

- **¿Cuál es la parte más larga de una respuesta STAR?**
  La Acción: lo que hiciste tú.

- **¿Cuánto debe durar?**
  Entre 90 y 120 segundos.

- **¿Qué haces si no tienes un número para el resultado?**
  Describir el cambio concreto. Nunca inventarlo.


## 23.2 Historia de cada proyecto

**Por qué importa:** Tener las historias escritas antes evita improvisar mal en el momento. Son las respuestas que más se repiten en cualquier entrevista técnica.

Prepara tus 3 proyectos en **tres tamaños**:

- **30 segundos**: qué problema, qué hiciste, qué salió.
- **2 minutos**: agrega decisiones y dificultades.
- **10 minutos**: detalle técnico, si preguntan.

### Lo que más pesa
**Qué salió mal y cómo lo resolviste.** Es lo que separa a quien hizo el proyecto de quien lo copió.

### Preguntas que siempre caen
1. ¿Por qué ese método y no otro?
2. ¿Qué fue lo más difícil?
3. ¿Qué harías distinto hoy?
4. ¿Qué hiciste **tú** exactamente? (en trabajos en grupo)

### Ejemplo
Tu TFM en 30 segundos (ajústalo a lo que realmente hiciste):

> "En mi trabajo de máster estudié la diversidad genética de poblaciones de cabras con marcadores microsatélite. La pregunta era qué tan distintas son esas poblaciones entre sí, algo útil para conservarlas. Analicé la variación dentro y entre grupos, y su estructura. Lo publiqué en GitHub con el código, para que se pueda repetir."

Para el proyecto con Salazar, di siempre qué parte hiciste tú: *"Fue en pareja; yo me encargué de [...]"*.

### Ejercicios

**Ejercicio.** "¿Qué harías distinto hoy en tu proyecto de RNA-seq?" Da una respuesta madura.

**Solución.** "Lo hice con pasos manuales. Hoy lo haría como lo rehíce después: un pipeline en Nextflow con contenedores y versiones fijas. También revisaría el diseño desde el principio, por si hay efecto de lote."

**Ejercicio.** Te preguntan por el FST de tu TFM y te quedas en blanco. ¿Qué haces?

**Solución.** Vuelvo a la idea: "Mide cuánta de la variación total se debe a diferencias entre poblaciones: 0 es que son iguales; mientras más alto, más separadas". Por eso conviene repasar los conceptos centrales de cada proyecto antes de la entrevista.

### Pasos de hoy
- [ ] Escribe la versión de 30 segundos y la de 2 minutos de tus 3 proyectos.
- [ ] Responde las 4 preguntas para cada uno.
- [ ] Relee tu TFM 20 minutos: cifras principales y conclusiones.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo mis 3 proyectos escritos en formato STAR
- [ ] Cada uno tiene versión de 30 segundos y de 2 minutos
- [ ] Cada historia incluye una dificultad real y cómo la resolví

### Tarjetas

- **¿En qué tres tamaños preparas cada proyecto?**
  30 segundos, 2 minutos y 10 minutos.

- **¿Qué parte de un proyecto valoran más?**
  Qué salió mal y cómo lo resolviste.

- **En un proyecto en pareja, ¿qué aclaras siempre?**
  Qué parte hiciste tú.

- **¿Qué mide el FST?**
  Cuánta de la variación genética se debe a diferencias entre poblaciones.


## 23.3 Explicar sin tecnicismos

**Por qué importa:** Recursos Humanos filtra antes que el equipo técnico. Si no puedes explicar tu TFM a alguien no técnico, puedes quedar fuera antes de hablar con quien entendería tu trabajo.

La primera entrevista casi siempre es con alguien de recursos humanos, **no técnico**. Si no te entiende, no pasas.

### Empieza por el "para qué"
No: *"Usé DESeq2 con corrección de Benjamini-Hochberg"*.
Sí: *"Busqué qué genes se comportan distinto en pacientes enfermos"*.

### Analogías listas
| Término | Explicación |
|---|---|
| Expresión génica | Qué recetas del libro se están cocinando ahora |
| Microsatélite | Un tramo que se repite un número distinto de veces en cada individuo: como una huella |
| Pipeline | Una línea de ensamblaje para datos |
| Machine Learning | Aprender de casos anteriores para reconocer nuevos |
| Contenedor | Una lonchera con todo adentro: funciona donde la abras |

### Tu discurso de 60 segundos
Quién eres, qué te hace distinto, qué buscas.

### Ejemplo
> "Soy enfermero y tengo un máster en bioinformática. En estos años trabajando en hemodiálisis vi cuántas decisiones dependen de datos que nadie alcanza a revisar. Por eso aprendí a analizarlos: trabajo con Python, R y SQL, y tengo proyectos publicados de genómica y de análisis clínico. Lo que me hace distinto es que entiendo tanto el dato como lo que significa para el paciente. Busco un equipo donde pueda aportar eso y seguir creciendo."

### Ejercicios

**Ejercicio.** Explica "validación cruzada" a tu mamá.

**Solución.** "Es como preparar un examen con varios simulacros distintos en vez de uno. Si te va bien en todos, es porque aprendiste, y no porque te tocaron justo las preguntas que sabías."

**Ejercicio.** "¿Por qué dejas la enfermería?" Responde sin que suene a escape.

**Solución.** "No la dejo atrás: la llevo a otro lugar. Sigo trabajando por los pacientes, ahora desde los datos, donde una mejora puede ayudar a miles a la vez."

### Pasos de hoy
- [ ] Lista los 10 términos técnicos que más usas y ponle una analogía a cada uno.
- [ ] Cuéntale tu TFM a alguien no técnico. Pídele que te lo repita: lo que cambie es lo que no quedó claro.
- [ ] Escribe y memoriza la **idea** de tu discurso de 60 segundos.

### Rúbrica: lo lograste si puedes decir
- [ ] Alguien sin formación técnica entendió de qué trata mi TFM
- [ ] Tengo analogías preparadas para mis 5 términos técnicos más frecuentes
- [ ] Tengo un discurso de ascensor de 60 segundos que suena natural

### Tarjetas

- **¿Por dónde empiezas al explicar algo técnico a alguien que no lo es?**
  Por el para qué, no por el cómo.

- **¿Qué tres cosas lleva el discurso de 60 segundos?**
  Quién eres, qué te hace distinto y qué buscas.

- **¿Cómo compruebas que te entendieron?**
  Pidiendo que lo repitan con sus palabras.


## 23.4 Entrevista simulada

**Por qué importa:** Practicar con alguien real, en español y a tu nivel, se parece mucho más a lo que vas a vivir pronto que una plataforma en inglés con desconocidos.

Hoy practicas con una persona real. Pásale este guion.

### Guion de la entrevista (30 minutos)
1. Háblame de ti.
2. ¿Por qué pasas de enfermería a datos?
3. Cuéntame tu proyecto más importante.
4. Una vez que cometiste un error.
5. Una vez que trabajaste bajo presión.
6. Un desacuerdo con un compañero.
7. Algo que aprendiste solo.
8. ¿Cuál es tu nivel de inglés?
9. ¿Qué aspiración salarial tienes?
10. ¿Qué preguntas tienes para nosotros?

### Salario
Investiga antes el rango. Da un **rango**, no un número: *"Según el cargo y el mercado, busco entre X y Y. ¿Qué rango manejan ustedes?"*. Aclara siempre si hablas de contrato laboral o de prestación de servicios: en Colombia cambia mucho lo que recibes.

### Inglés
Sin exagerar: *"Leo documentación técnica con apoyo del traductor. Mi nivel es básico [y estoy tomando clases, solo si es cierto]."*

### Ejemplo
Preguntas que **tú** puedes hacer al final. Elige 2 o 3:
- ¿Cómo se ve un buen trabajo en este cargo a los 3 meses?
- ¿Cómo están los datos hoy: ordenados o por ordenar?
- ¿Con quién trabajaría más de cerca?
- ¿Qué sigue en el proceso?

### Pasos de hoy
- [ ] Haz la entrevista completa con un compañero o familiar, grabada.
- [ ] Pide: ¿qué respuesta convenció menos?, ¿dónde me extendí?
- [ ] Escribe las 3 respuestas que debes rehacer mañana.

### Rúbrica: lo lograste si puedes decir
- [ ] Hice una entrevista simulada completa en español
- [ ] Tengo feedback escrito sobre qué respuestas mejorar
- [ ] Preparé 3 preguntas propias para hacer al final de una entrevista

### Tarjetas

- **¿Das un número o un rango al hablar de salario?**
  Un rango investigado, y preguntas cuál manejan ellos.

- **¿Qué aclaras al hablar de salario en Colombia?**
  Si es contrato laboral o prestación de servicios.

- **¿Qué respondes a "¿tienes preguntas?"?**
  Siempre dos o tres, por ejemplo cómo se ve un buen trabajo a los 3 meses.


## 23.5 Refinar respuestas

**Por qué importa:** La primera versión de una historia casi nunca es la más clara. El feedback la mejora rápido, y este es el día para aplicarlo mientras está fresco.

Con lo que te dijeron ayer, afinas.

### Cómo recortar
1. Quita todo lo que no cambia el sentido.
2. Deja una sola idea por frase.
3. Termina en el resultado y **cállate**. Seguir hablando debilita la respuesta.

### Una historia, varias preguntas
Con 5 historias cubres casi todo. Solo cambia el énfasis:

| Historia | Sirve para |
|---|---|
| Turno difícil | presión, prioridades, equipo |
| Fuga de datos en tu ML | error, honestidad, aprendizaje |
| Pipeline de RNA-seq | iniciativa, resolver problemas |
| Proyecto con Salazar | colaboración, desacuerdos |
| Pasar de enfermería a datos | motivación, aprender solo |

### Ejemplo
Antes (48 palabras):
> "Bueno, entonces lo que pasó fue que básicamente yo tenía como un modelo que daba un resultado súper bueno, casi 99, y pues uno se emociona, pero después revisando y leyendo me di cuenta de que había hecho algo mal en el orden en que hacía las cosas."

Después (24 palabras):
> "Mi modelo acertaba casi el 99%. Me pareció demasiado bueno y lo revisé: elegía los genes antes de separar los datos. Lo corregí y lo documenté."

Usa este relato solo si de verdad te pasó al auditar tu proyecto.

### Ejercicios

**Ejercicio.** Recorta: "Yo creo que tal vez una de las cosas que más me gustan a mí es como poder ayudar a que la gente tome mejores decisiones usando los datos."

**Solución.** "Me gusta ayudar a tomar mejores decisiones con datos."

**Ejercicio.** "Cuéntame un desacuerdo". ¿Qué historia **no** debes contar?

**Solución.** Una donde el otro queda como el malo o donde hablas mal de un jefe. Cuenta una donde escuchaste, buscaron datos y llegaron a un acuerdo.

### Pasos de hoy
- [ ] Rehaz las 3 respuestas flojas de ayer.
- [ ] Llena la tabla con **tus** 5 historias reales.
- [ ] Cronometra cada una: entre 90 y 120 segundos.

### Rúbrica: lo lograste si puedes decir
- [ ] Mis 3 historias están reescritas con el feedback aplicado
- [ ] Cada una demuestra una competencia diferente
- [ ] Todas duran entre 90 y 120 segundos cronometradas

### Tarjetas

- **¿Cuántas historias necesitas preparar?**
  Unas 5, cambiando el énfasis según la pregunta.

- **¿Cómo terminas una respuesta?**
  En el resultado, y te callas.

- **¿Qué evitas al contar un desacuerdo?**
  Hablar mal de la otra persona.


## 23.6 Repaso y práctica en voz alta

**Por qué importa:** Decirlo en voz alta varias veces es lo que hace que suene natural en vez de memorizado. Es la diferencia entre recitar y conversar.

Memoriza la **estructura**, no las palabras. Si te aprendes un texto, se nota, y una interrupción te deja en blanco.

### Práctica al azar
Escribe 15 preguntas en papelitos y saca una sin mirar. Así es la vida real.

### Lista para el día de la entrevista
- **Un día antes**: leer la oferta otra vez, revisar la página de la empresa, elegir 3 historias, preparar 3 preguntas.
- **1 hora antes**: probar cámara, micrófono e internet. Tener el celular con datos como respaldo.
- **10 minutos antes**: agua, CV y oferta a la vista, notificaciones apagadas.
- **Después**: un correo corto de agradecimiento el mismo día.

### Para los nervios
Respira lento: 4 segundos al entrar, 6 al salir, durante 2 minutos. Y recuerda que ya has manejado situaciones mucho más serias que una videollamada.

### Ejemplo
Correo de agradecimiento:

> **Asunto:** Gracias por la conversación, cargo de Analista de Datos
>
> Hola, [nombre]:
>
> Gracias por el tiempo de hoy. Me interesó lo que contó sobre [algo concreto de la charla]. Con mi experiencia en [algo relacionado] creo que puedo aportar ahí desde el principio.
>
> Quedo atento a los siguientes pasos.
>
> Samuel Espitia

### Pasos de hoy
- [ ] Saca 6 preguntas al azar y respóndelas en voz alta.
- [ ] Pide a alguien que te interrumpa y te haga preguntas de seguimiento.
- [ ] Deja lista tu plantilla de correo y tu lista del día.

### Rúbrica: lo lograste si puedes decir
- [ ] Cuento mis 3 historias sin leer y sin sonar memorizado
- [ ] Respondo preguntas de seguimiento sin perder el hilo
- [ ] Tengo lista la logística técnica para una entrevista remota

### Tarjetas

- **¿Qué memorizas de una respuesta?**
  La estructura, no las palabras.

- **¿Qué haces el mismo día después de una entrevista?**
  Enviar un correo corto de agradecimiento con un detalle concreto.


# Semana 24: Portafolio y marca personal final


## 24.1 Actualizar los 3 CVs

**Por qué importa:** Seis meses de trabajo no sirven si el CV sigue igual. Y tu ángulo de salud más datos es tu diferenciador real: hay muchos analistas genéricos y muy pocos con tu combinación.

Tu CV pasa por dos lectores: un **programa** que filtra (ATS) y una persona que lo mira unos segundos.

### Para el programa
- Una columna, títulos normales (*Experiencia, Educación, Habilidades*).
- Sin texto dentro de imágenes ni de tablas complejas.
- Las palabras **exactas** de la oferta. Si dice "Power BI", no pongas solo "herramientas de BI".

### Para la persona
- Arriba: quién eres y qué buscas, en 3 líneas.
- Cada punto: **verbo + qué + con qué + resultado**.
- Una página ideal; dos como máximo.

### Prueba rápida
Copia todo el texto del PDF y pégalo en el Bloc de notas. Si sale desordenado, así lo lee el programa.

### Ejemplo
| Antes | Después |
|---|---|
| Conocimientos en Python | Automaticé el análisis de RNA-seq con Nextflow y Docker: un comando, versiones fijas |
| Uso de Power BI | Diseñé un tablero de indicadores de hemodiálisis (datos simulados) con DAX y modelo estrella |
| Trabajo en equipo | Coordino el equipo de enfermería en [servicio]: turnos, prioridades y registro |

Encabezado para bioinformática:
> *Bioinformático con formación en enfermería y experiencia en hemodiálisis. Análisis de NGS, genética de poblaciones y flujos reproducibles con Python, R, Nextflow y Docker.*

### Pasos de hoy
- [ ] Actualiza los 3 CV con proyectos y certificaciones **obtenidas**. Las otras, como "en preparación".
- [ ] Reescribe 5 puntos con la fórmula.
- [ ] Haz la prueba del Bloc de notas.
- [ ] Compara con 2 ofertas reales: ¿están sus palabras clave?

### Rúbrica: lo lograste si puedes decir
- [ ] Los 3 CVs incluyen certificaciones y proyectos del semestre
- [ ] Cada logro está redactado con verbo de acción y resultado medible
- [ ] El CV de bioinformática lidera con mi perfil de salud y datos

### Tarjetas

- **¿Qué es un ATS?**
  El programa que filtra hojas de vida antes de que las vea una persona.

- **¿Cuál es la fórmula de cada punto del CV?**
  Verbo, qué, con qué y resultado.

- **¿Cómo pruebas si un ATS lee bien tu PDF?**
  Copiando el texto y pegándolo en un editor simple.


## 24.2 Actualizar LinkedIn

**Por qué importa:** Los reclutadores buscan por palabras clave. Un proyecto que no está en LinkedIn, para ellos no existe, por bueno que sea el repositorio.

Los reclutadores buscan en LinkedIn con palabras clave, como en Google. Tu **titular** es lo que más pesa.

### Titular
Cargo que buscas + habilidades + lo que te distingue.

### Acerca de
Las primeras 2 líneas son lo único visible sin hacer clic. Pon ahí lo mejor. Después: qué haces, proyectos, qué buscas y cómo contactarte.

### Lo que sube tu visibilidad
- Todas las habilidades de tus ofertas objetivo, con las 3 mejores fijadas.
- *Abierto a trabajar*, visible **solo para reclutadores** si no quieres que tu empresa lo vea. (LinkedIn intenta ocultarlo a tu empleador, pero no lo garantiza.)
- Actividad: comentar 2 o 3 veces por semana con algo útil.
- 2 recomendaciones: un compañero del máster y un jefe o colega clínico.

### Ejemplo
Titulares posibles:

> Bioinformático | NGS, R, Python, Nextflow | Enfermero con experiencia en hemodiálisis

> Analista de Datos en Salud | SQL, Power BI, Python | Máster en Bioinformática

Elige **uno** según lo que más quieras: LinkedIn no permite tener dos.

### Pasos de hoy
- [ ] Reescribe titular y las primeras 2 líneas de *Acerca de*.
- [ ] Agrega los proyectos nuevos con enlaces.
- [ ] Ajusta habilidades y *Abierto a trabajar* con 5 cargos.
- [ ] Pide 2 recomendaciones con un mensaje personal.

### Rúbrica: lo lograste si puedes decir
- [ ] Mi titular comunica valor, no solo mi formación
- [ ] Los proyectos del semestre están en LinkedIn con enlaces que funcionan
- [ ] Las aptitudes destacadas coinciden con lo que piden las ofertas

### Tarjetas

- **¿Qué tres cosas lleva el titular de LinkedIn?**
  El cargo que buscas, habilidades clave y lo que te distingue.

- **¿Cuántas líneas de "Acerca de" se ven sin hacer clic?**
  Más o menos las dos primeras.


## 24.3 Actualizar portafolio web

**Por qué importa:** Tu sitio es lo primero que se abre al hacer clic en el enlace de tu LinkedIn. Debe reflejar el mismo nivel que el resto de tu marca, no quedarse atrás.

Tu portafolio responde tres preguntas en 10 segundos: **quién eres, qué sabes hacer, cómo te contacto**.

### Menos es más
4 a 6 proyectos buenos. Los de clase muy básicos restan. Primero el mejor.

### Cada tarjeta
Imagen, el problema en una frase, el resultado y dos enlaces (código y demo). Las herramientas van pequeñas, al final.

### Revisión técnica
- En el **celular**: ahí lo abrirá la mayoría.
- Imágenes de menos de 300 KB (formato WebP).
- Todos los enlaces funcionan.
- Al compartir el enlace por WhatsApp aparece título e imagen (etiquetas `og:`).

### Ejemplo
Etiquetas para que el enlace se vea bien al compartirlo. Van dentro de `<head>`:
```html
<meta property="og:title" content="Samuel Espitia | Bioinformática y datos en salud">
<meta property="og:description" content="Proyectos de genómica, análisis clínico y ciencia de datos.">
<meta property="og:image" content="https://samuelespitia2000.github.io/assets/portada.jpg">
```
Actualizar tu página:
```bash
git add index.html assets/
git commit -m "actualizo proyectos"
git push
```

### Pasos de hoy
- [ ] Agrega los proyectos nuevos y retira el más débil.
- [ ] Ordénalos: el mejor primero.
- [ ] Prueba cada enlace en el celular y en una ventana de incógnito.
- [ ] Agrega las etiquetas `og:` y comprueba el enlace en WhatsApp.

### Rúbrica: lo lograste si puedes decir
- [ ] Los proyectos nuevos aparecen en mi portafolio web
- [ ] Todos los enlaces funcionan y el sitio se ve bien en móvil
- [ ] Las descripciones hablan de resultados, no solo de herramientas

### Tarjetas

- **¿Cuántos proyectos conviene mostrar?**
  Entre 4 y 6, con el mejor primero.

- **¿Para qué sirven las etiquetas og:?**
  Para que el enlace muestre título, texto e imagen al compartirlo.


## 24.4 Pulir los READMEs de GitHub

**Por qué importa:** Un reclutador técnico mira un repositorio 20 o 30 segundos. Si el README no explica qué es y qué lograste, no va a bajar a leer el código.

Un entrevistador técnico **sí** va a abrir tu GitHub. Que encuentre orden.

### Tu perfil
- README de perfil: 5 líneas, no una lista de 40 iconos.
- 6 repositorios fijados.
- Los repos de prueba, en privado o archivados.

### Cada repositorio
- [ ] La primera línea dice qué hace
- [ ] Hay una imagen o un resultado
- [ ] Las instrucciones funcionan (pruébalas)
- [ ] `requirements.txt` o contenedor
- [ ] Sin datos pesados ni claves
- [ ] Descripción y topics
- [ ] Licencia

### Ejemplo
README de perfil:
```markdown
### Hola, soy Samuel
Enfermero y bioinformático. Analizo datos de salud y genómica.

- **RNA-seq reproducible**: pipeline en Nextflow y Docker
- **Diversidad genética en cabras**: mi trabajo de máster, en R
- **Alerta de Kt/V bajo**: modelo, API y contenedor (datos simulados)

Portafolio: https://samuelespitia2000.github.io
```

### Pasos de hoy
- [ ] Pasa la lista por tus 6 repositorios principales.
- [ ] Arregla primero los 2 más flojos.
- [ ] Clona uno en una carpeta nueva y sigue sus instrucciones.
- [ ] Actualiza el README de perfil.

### Rúbrica: lo lograste si puedes decir
- [ ] Cada README explica el proyecto en su primera línea
- [ ] Las instrucciones de ejecución funcionan si las sigo desde cero
- [ ] Todos mis repositorios tienen descripción y topics

### Tarjetas

- **¿Qué haces con repositorios de prueba?**
  Dejarlos privados o archivarlos.

- **¿Cómo sabes que las instrucciones funcionan?**
  Clonando en una carpeta nueva y siguiéndolas.


## 24.5 Feedback externo

**Por qué importa:** Un punto de vista externo detecta lo que a ti ya te resulta invisible por familiaridad. Es barato, rápido y casi nadie lo hace.

Ya no ves tus propios errores. Necesitas otros ojos.

### A quién
- Alguien **técnico**: ¿el código y las decisiones convencen?
- Alguien de **recursos humanos** o que contrate: ¿llamaría?
- Alguien **ajeno**: ¿entiende a qué me dedico?

### Qué hacer con las opiniones
- Lo dicen 2 o más: se cambia.
- Lo dice 1 con buena razón: se piensa.
- Es cuestión de gusto: se agradece y se deja.

### Ejemplo
Mensaje para pedir opinión:

> Hola, [nombre]. Estoy buscando mi primer trabajo en datos y me ayudaría mucho tu mirada. ¿Tienes 5 minutos para ver mi portafolio? Solo dos preguntas:
> 1. ¿Qué crees que hago, después de 10 segundos?
> 2. ¿Qué proyecto se entiende menos?
>
> [enlace] ¡Gracias!

### Pasos de hoy
- [ ] Envía el mensaje a 5 personas (responderán unas 3).
- [ ] Anota todo sin discutir.
- [ ] Ordena por frecuencia y elige los 3 cambios de mañana.

### Rúbrica: lo lograste si puedes decir
- [ ] Recibí feedback de al menos 3 personas con perfiles distintos
- [ ] Tengo el feedback por escrito y priorizado
- [ ] Identifiqué al menos un problema que varios señalaron

### Tarjetas

- **¿A qué tres tipos de persona pides opinión?**
  Técnica, de selección y ajena al tema.

- **¿Cuándo aplicas un cambio sin dudar?**
  Cuando dos o más personas señalan lo mismo.


## 24.6 Ajustes finales

**Por qué importa:** Cerrar el ciclo aplicando el feedback, no solo leyéndolo. Este es el último día de preparación antes de empezar a aplicar en serio.

Dejas todo listo para que aplicar tome **15 minutos** y no una tarde.

### Tu carpeta de aplicación
```
Aplicar/
  CV_Bioinformatico.pdf
  CV_Analista_Datos.pdf
  muestra_de_trabajo.pdf      (tu simulacro de la semana 21)
  respuestas.md               (textos listos)
  seguimiento.xlsx
```

### `respuestas.md`
Lo que siempre preguntan: presentación corta, por qué este cargo, aspiración salarial, disponibilidad, nivel de inglés, años de experiencia y enlaces. Lo escribes bien una vez y después solo adaptas.

### Ejemplo
Formato del seguimiento:

| Fecha | Empresa | Cargo | Enlace | CV | Estado | Próximo paso |
|---|---|---|---|---|---|---|
| 5 ene | Ejemplo S.A.S. | Analista | ... | Datos | Enviado | Escribir el 12 ene |

La columna **Próximo paso**, con fecha, es la que hace que no se pierda ninguna.

### Pasos de hoy
- [ ] Aplica los 3 cambios de ayer.
- [ ] Revisa que CV, LinkedIn, portafolio y GitHub cuenten lo mismo.
- [ ] Arma la carpeta, con el seguimiento de las vacantes a las que ya aplicaste.
- [ ] Escribe `respuestas.md`.

### Rúbrica: lo lograste si puedes decir
- [ ] Apliqué las correcciones prioritarias del feedback
- [ ] CV, LinkedIn, portafolio y GitHub cuentan la misma historia
- [ ] Tengo una carpeta con todos los materiales listos para enviar hoy mismo

### Tarjetas

- **¿Qué columna no puede faltar en el seguimiento?**
  El próximo paso, con fecha.

- **¿Qué guardas en respuestas.md?**
  Las respuestas que siempre piden: presentación, salario, disponibilidad, inglés, enlaces.


# Semana 25: Aplicación activa I


## 25.1 Primer bloque de aplicaciones

**Por qué importa:** Aplicar sin estrategia desperdicia esfuerzo. Priorizar por probabilidad real de respuesta rinde mucho más que mandar el mismo CV a todo lo que aparezca.

Buscar trabajo es un **embudo**: muchas aplicaciones, algunas respuestas, pocas entrevistas, una oferta. Se mejora midiendo.

### Dónde buscar
- **LinkedIn**: el más usado. Alertas diarias.
- **Elempleo, Computrabajo, Magneto**: Colombia.
- **Servicio Público de Empleo**: gratuito, del Estado.
- **Páginas de cada institución**: clínicas, EPS, laboratorios, universidades, Instituto Nacional de Salud.
- **Minciencias y grupos de investigación**: para bioinformática.

### ¿Aplico?
- Cumplo los indispensables: sí.
- Pide inglés avanzado: por ahora no.
- Lleva más de un mes publicada: solo si me interesa mucho.

### Señales de estafa
Piden dinero, datos bancarios o la cédula antes de una entrevista; correo de Gmail; sueldo increíble por poco trabajo. Descarta.

### Ejemplo
Búsquedas que funcionan en LinkedIn:
```
"analista de datos" AND (salud OR clínica OR EPS)
bioinformático OR bioinformática OR "genómica"
"auxiliar de investigación" AND (genética OR bioinformática)
"analista de información" AND (salud OR hospital)
```
*Analista de información en salud* es un nombre muy usado en EPS y clínicas, y encaja perfecto con tu perfil.

### Pasos de hoy
- [ ] Crea 4 alertas con esas búsquedas.
- [ ] Aplica a 3 a 5 vacantes, con el CV adecuado y sus palabras clave.
- [ ] Anótalas en el seguimiento, con próximo paso.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo una hoja de seguimiento activa con todas mis aplicaciones
- [ ] Apliqué a 3-5 vacantes con el CV adaptado a cada una
- [ ] Tengo alertas de empleo configuradas en al menos 2 portales

### Tarjetas

- **¿Qué otro nombre de cargo encaja con tu perfil en EPS y clínicas?**
  Analista de información en salud.

- **¿Qué señales indican una oferta falsa?**
  Piden dinero o datos bancarios, correo no corporativo, sueldo irreal.


## 25.2 Aplicaciones y mensajes personalizados

**Por qué importa:** Un mensaje personalizado a la persona que publica la vacante se lee. Una aplicación más por el portal, no necesariamente.

Una aplicación con mensaje destaca entre cien sin él.

### A quién escribir
Quien publicó la vacante, o quien lidera el equipo de datos.

### Estructura en 4 frases
1. Por qué escribes.
2. Qué te conecta con **ellos** (algo específico).
3. Una prueba de que puedes hacerlo.
4. Una pregunta fácil de responder.

Un solo mensaje. Si no responde en una semana, uno más. Después, sigue adelante.

### Ejemplo
> Hola, [nombre]. Apliqué al cargo de Analista de Datos en [empresa].
> Vi que atienden pacientes renales: trabajo en hemodiálisis y además analizo datos con SQL, Python y Power BI.
> Hace poco construí un tablero de indicadores de diálisis con datos simulados: [enlace].
> ¿El equipo busca a alguien más enfocado en informes o en análisis? Gracias por tu tiempo.

### Ejercicios

**Ejercicio.** ¿Qué falla? *"Hola, vi la vacante y me interesa mucho. Soy muy responsable y aprendo rápido. Quedo atento."*

**Solución.** Sirve para cualquier empresa: no dice qué te conecta con ellos, no da pruebas y no pregunta nada. "Responsable" lo dicen todos.

### Pasos de hoy
- [ ] Aplica a 3 a 5 vacantes.
- [ ] Envía 2 mensajes personalizados.
- [ ] Registra a quién escribiste y cuándo harás seguimiento.

### Rúbrica: lo lograste si puedes decir
- [ ] Apliqué a 3-5 vacantes más
- [ ] Envié 2 mensajes personalizados a personas reales, no al portal
- [ ] Mi hoja de seguimiento está al día

### Tarjetas

- **¿Qué 4 frases lleva un mensaje a un reclutador?**
  Por qué escribo, qué me conecta con ellos, una prueba y una pregunta fácil.

- **¿Cuántas veces insistes si no responden?**
  Una, a la semana. Después sigues adelante.


## 25.3 Aplicaciones y respuesta a procesos

**Por qué importa:** Responder rápido a una prueba técnica o un mensaje demuestra interés real. La velocidad de respuesta pesa más de lo que la gente cree.

Cuando te responden, la **rapidez y el orden** cuentan. Contesta en menos de 24 horas.

### Investiga la empresa en 20 minutos
1. Qué hace y para quién.
2. Una noticia reciente.
3. Qué herramientas usan (míralo en sus otras vacantes).
4. Quién te entrevistará (LinkedIn).

### Pruebas técnicas
- Pregunta por el plazo, la entrega y qué herramientas permiten.
- Si es larga (más de 6 a 8 horas) y sin pago, puedes proponer algo más corto.
- **Hazla tú.** Si usas IA y está permitido, dilo. Si no está permitido, no la uses: la siguiente entrevista será sobre tu solución.

### Ejemplo
Pedir más tiempo:

> Hola, [nombre]. Gracias por la prueba, ya la revisé y me interesa. Esta semana tengo turnos en la clínica y quiero entregarla bien. ¿Sería posible enviarla el [fecha concreta] en vez del [fecha original]?

### Pasos de hoy
- [ ] Aplica a 3 a 5 vacantes.
- [ ] Responde todo lo pendiente.
- [ ] Investiga la empresa más avanzada en el proceso y escribe media página.

### Rúbrica: lo lograste si puedes decir
- [ ] No tengo mensajes ni pruebas pendientes sin responder
- [ ] Apliqué a 3-5 vacantes más
- [ ] Investigué a fondo al menos una empresa de un proceso activo

### Tarjetas

- **¿En cuánto tiempo respondes a un reclutador?**
  En menos de 24 horas.

- **¿Qué preguntas antes de empezar una prueba técnica?**
  Plazo, forma de entrega y qué herramientas permiten.


## 25.4 Aplicaciones y preparación de entrevistas

**Por qué importa:** Si ya hay una entrevista agendada, prepararla vale más que dos aplicaciones nuevas. Una oportunidad en curso siempre supera a una potencial.

Prepararse para **esta** entrevista, no para cualquiera.

### Tabla de preparación
Por cada requisito de la oferta: tu prueba y tu historia. Si un requisito no tiene prueba, prepara tu respuesta honesta.

### Ejemplo
| La oferta pide | Mi prueba | Mi historia |
|---|---|---|
| SQL | repo sql-practica | consulta que optimicé |
| Power BI | tablero de salud | prueba de los 30 segundos |
| Comunicación con áreas | coordinación en la clínica | turno difícil |
| SAP | *no lo tengo* | "No lo he usado; aprendí Power BI en X semanas" |

### Pasos de hoy
- [ ] Llena la tabla para tu entrevista más próxima. Si no tienes ninguna, usa la vacante que más te guste.
- [ ] Prepara 3 preguntas tuyas sobre el equipo.
- [ ] Aplica a 3 vacantes más.
- [ ] Prueba la videollamada con un amigo.

### Rúbrica: lo lograste si puedes decir
- [ ] Apliqué a 3-5 vacantes más
- [ ] Tengo preparadas las historias STAR relevantes para mi próxima entrevista
- [ ] Tengo 3 preguntas propias listas para hacer al entrevistador

### Tarjetas

- **¿Qué cruzas en la tabla de preparación?**
  Cada requisito de la oferta con tu prueba y tu historia.

- **¿Qué haces con un requisito que no cumples?**
  Preparar una respuesta honesta con algo parecido que sí hiciste.


## 25.5 Networking activo

**Por qué importa:** Aplicar solo por portal es el canal con menor tasa de respuesta. El networking y los referidos funcionan mucho mejor y casi nadie los trabaja en serio.

Muchas vacantes se llenan por **recomendación**, a veces sin publicarse. Tu red ya existe: compañeros del máster, profesores, colegas de clínicas, proveedores.

### Pide consejo, no trabajo
"¿Tienes trabajo para mí?" cierra la puerta. *"¿Cómo llegaste ahí? ¿Qué me recomendarías?"* la abre.

### Entrevista informativa
15 minutos con alguien que hace lo que tú quieres. Prepara 4 preguntas, respeta el tiempo y agradece.

### Comunidades
Busca grupos de bioinformática y de R o Python en Colombia y Latinoamérica: la Sociedad Colombiana de Bioinformática, capítulos de R-Ladies y grupos de PyData suelen tener eventos y canales con ofertas. Verifica cuáles están activos.

### Ejemplo
> Hola, [nombre]. Vi que pasaste de [área] a bioinformática en [empresa]. Yo soy enfermero y estoy haciendo ese mismo cambio. ¿Te puedo hacer 3 preguntas en 15 minutos, o por aquí si te queda más fácil? Me ayudaría mucho tu experiencia.

### Pasos de hoy
- [ ] Escribe a 5 personas de tu red.
- [ ] Únete a 2 comunidades y preséntate.
- [ ] Haz seguimiento a las aplicaciones de más de una semana.

### Rúbrica: lo lograste si puedes decir
- [ ] Contacté a 5 personas de mi red esta semana
- [ ] Estoy en 2 comunidades activas del sector
- [ ] Hice seguimiento a todas las aplicaciones sin respuesta de más de una semana

### Tarjetas

- **¿Qué pides al contactar a alguien de tu red?**
  Consejo, no trabajo.

- **¿Qué es una entrevista informativa?**
  Una charla corta con alguien que hace lo que quieres hacer.


## 25.6 Repaso semanal y ajuste de estrategia

**Por qué importa:** Ajustar según qué tipo de oferta te responde es mucho más eficiente que seguir aplicando igual sin medir resultados.

Eres analista: analiza tu propia búsqueda.

### Diagnóstico
| Qué pasa | Dónde está el problema | Qué cambias |
|---|---|---|
| Pocas respuestas | CV o tipo de vacante | palabras clave, apuntar mejor |
| Responden, pero no pasas la 1ª | presentación | discurso, salario, inglés |
| Fallas en la técnica | conocimientos | la semana correspondiente del plan |
| Llegas al final, sin oferta | detalles o competencia | pedir opinión, seguir |

Con menos de 20 aplicaciones aún no hay suficientes datos para concluir.

### Cuida tu energía
Es normal que muchas no contesten. Pon un horario, descansa el domingo y mide lo que **tú controlas**: aplicaciones y mensajes enviados, no respuestas.

### Ejemplo
```python
import pandas as pd
d = pd.DataFrame({"canal": ["LinkedIn"]*12 + ["Elempleo"]*6 + ["Referido"]*3,
                  "respuesta": [1,0,0,0,1,0,0,0,0,0,0,0, 0,0,1,0,0,0, 1,1,0]})
r = d.groupby("canal").respuesta.agg(aplicaciones="size", respuestas="sum")
r["tasa_%"] = (100 * r.respuestas / r.aplicaciones).round()
print(r.sort_values("tasa_%", ascending=False))
```
Los datos son un ejemplo: pon los de tu seguimiento.

### Pasos de hoy
- [ ] Calcula tu embudo con tus datos reales.
- [ ] Ubícate en la tabla y elige **un** cambio para la próxima semana.
- [ ] Define tu meta: número de aplicaciones y de mensajes.

### Rúbrica: lo lograste si puedes decir
- [ ] Conozco mi tasa de respuesta real por tipo de oferta
- [ ] Ajusté mi estrategia con base en datos, no en intuición
- [ ] Tengo una meta escrita para la semana siguiente

### Tarjetas

- **Si casi nadie responde a tus aplicaciones, ¿qué revisas?**
  El CV (palabras clave) y el tipo de vacante.

- **¿Qué mides en la búsqueda para no desgastarte?**
  Lo que controlas: aplicaciones y mensajes enviados.


# Semana 26: Aplicación activa II y cierre del plan


## 26.1 Aplicaciones priorizadas por certificación

**Por qué importa:** Las certificaciones nuevas son tu argumento más fuerte ahora mismo. Conviene apuntar donde ese argumento pesa más.

Si ya tienes una certificación, haz que trabaje para ti. Si aún no, usa tus proyectos: pesan igual o más en cargos junior.

### Dónde ponerla
- Titular de LinkedIn y sección *Licencias y certificaciones*, con el enlace de verificación.
- Primer tercio del CV.

### Ampliar el radio
- Remoto en toda Colombia.
- Empresas de Latinoamérica y España que contratan en español.
- Instituciones de salud que aún **no** tienen equipo de datos: puedes proponerte tú.

### Ejemplo
Una propuesta interna, dirigida a tu empresa actual:

> "En el servicio registramos [indicador], pero lo revisamos una vez al mes. Puedo construir un tablero que lo muestre a diario, con datos anonimizados y la autorización correspondiente. ¿Puedo presentarles un prototipo con datos simulados?"

Tu primer trabajo de datos puede estar donde ya trabajas.

### Pasos de hoy
- [ ] Aplica a 3 a 5 vacantes, priorizando las que mencionan tus fortalezas.
- [ ] Agrega certificaciones o proyectos al titular y al CV.
- [ ] Piensa si hay una propuesta posible en tu empresa actual y escríbela.

### Rúbrica: lo lograste si puedes decir
- [ ] Apliqué a ofertas donde mis certificaciones son ventaja directa
- [ ] Las certificaciones son visibles en el titular de LinkedIn y arriba del CV
- [ ] Amplié la búsqueda a remoto nacional

### Tarjetas

- **¿Dónde pones una certificación obtenida?**
  En el titular y la sección de certificaciones de LinkedIn, y en el primer tercio del CV.

- **¿Qué oportunidad suele pasarse por alto?**
  Proponer un proyecto de datos en tu trabajo actual.


## 26.2 Aplicaciones y entrevistas en curso

**Por qué importa:** Una entrevista real siempre vale más que una aplicación más. Cuando el proceso está en marcha, ahí va la energía.

Un proceso activo vale más que cinco aplicaciones nuevas. Dale tu mejor tiempo.

### Hablar de dinero
1. Busca el rango en 3 fuentes: Elempleo, LinkedIn, Glassdoor, colegas.
2. Define tu mínimo, tu meta y tu ideal.
3. Compara el paquete **completo**: salario, prestaciones, auxilios, horario, crecimiento.

### Laboral o prestación de servicios
En prestación de servicios tú pagas salud, pensión y riesgos laborales, y no hay prima, cesantías ni vacaciones pagas. El mismo número vale **bastante menos**. Pide más para quedar igual.

### Ejemplo
Cuánto cambia, a grandes rasgos. Es una aproximación para comparar, no una liquidación: confirma los porcentajes vigentes.
```python
def laboral(salario):
    mensual = salario * (1 - .08)                    # salud 4% + pensión 4%
    prestaciones = salario * (1/12 + 1/12 + .01 + 15/360)  # prima, cesantías, intereses, vacaciones
    return mensual + prestaciones
def servicios(honorarios):
    base = honorarios * .40                          # base de cotización
    return honorarios - base * (.125 + .16 + .00522) # salud, pensión, riesgos nivel I
for x in (4_000_000, 5_000_000):
    print(f"{x:>10,}  laboral ≈ {laboral(x):>10,.0f}   servicios ≈ {servicios(x):>10,.0f}")
```
No incluye retención en la fuente ni el fondo de solidaridad.

### Pasos de hoy
- [ ] Escribe tus tres números: mínimo, meta e ideal.
- [ ] Prepara tus entrevistas activas con la tabla del día 25.4.
- [ ] Aplica a 2 o 3 vacantes más.

### Rúbrica: lo lograste si puedes decir
- [ ] Preparé a fondo cada entrevista agendada
- [ ] Tengo un rango salarial fundamentado que puedo defender
- [ ] Sigo aplicando aunque tenga procesos activos

### Tarjetas

- **¿Qué tres números defines antes de hablar de salario?**
  Mínimo, meta e ideal.

- **¿Por qué el mismo valor rinde menos en prestación de servicios?**
  Porque pagas tu seguridad social y no recibes prima, cesantías ni vacaciones.


## 26.3 Aplicaciones y gestión de procesos

**Por qué importa:** Mantener el ritmo mientras atiendes procesos activos evita quedarte sin opciones si uno se cae, que es lo más común.

Varios procesos a la vez exigen orden, y los "no" exigen método.

### Preguntar por el estado
A los 5 a 7 días hábiles de la fecha que te dieron. Una vez, corto y amable.

### Cuando te rechazan
1. Agradece.
2. Pide **una** cosa concreta para mejorar.
3. Deja la puerta abierta.

Pocos contestan, pero quien lo hace te da oro. Y algunos llaman meses después.

### Ejemplo
> Hola, [nombre]. Gracias por avisarme y por el tiempo que me dedicaron. Me gustaría seguir creciendo: ¿hay un punto concreto que me recomiendes reforzar para un cargo así? Me encantaría que me tengan en cuenta más adelante. Un saludo.

### Pasos de hoy
- [ ] Revisa el seguimiento y envía lo que esté pendiente.
- [ ] Responde a los rechazos con el mensaje.
- [ ] Aplica a 3 vacantes más.
- [ ] Anota cada opinión recibida.

### Rúbrica: lo lograste si puedes decir
- [ ] Todos mis procesos activos tienen seguimiento al día
- [ ] Envié mensaje de agradecimiento después de cada entrevista
- [ ] Pedí feedback en los procesos donde no avancé

### Tarjetas

- **¿Cuándo preguntas por el estado de un proceso?**
  Entre 5 y 7 días hábiles después de la fecha prometida.

- **¿Qué pides cuando te rechazan?**
  Un punto concreto para mejorar, y dejas la puerta abierta.


## 26.4 Repaso según feedback real

**Por qué importa:** El feedback de una entrevista real es la señal más confiable de qué te falta. Vale más que cualquier autoevaluación o plan hecho a priori.

Hoy conviertes las opiniones recibidas en acciones.

### ¿Hueco real o no?
- **Real**: fallaste la misma pregunta en dos procesos. Se estudia.
- **De presentación**: lo sabes, pero no lo contaste bien. Se practica en voz alta.
- **No depende de ti**: congelaron la vacante, eligieron a alguien interno. Se deja ir.

### Ejemplo
| Lo que me dijeron | Tipo | Acción | Cuándo |
|---|---|---|---|
| "Faltó profundidad en SQL" | Real | Repetir semanas 2 y 22 | Lun a mié |
| "No quedó claro tu rol en el proyecto" | Presentación | Rehacer historia STAR | Hoy |
| "Buscábamos 3 años de experiencia" | No depende | Apuntar a junior y trainee | Siempre |

### Pasos de hoy
- [ ] Llena la tabla con todo lo que te han dicho.
- [ ] Trabaja hoy en un hueco real: vuelve a la lección correspondiente de este plan.
- [ ] Repasa las tarjetas de ese tema.

### Rúbrica: lo lograste si puedes decir
- [ ] Identifiqué patrones en el feedback de varios procesos
- [ ] Reforcé el tema técnico que más se repitió como debilidad
- [ ] Ajusté mi discurso o mi enfoque según evidencia real

### Tarjetas

- **¿Qué tres tipos de comentario hay tras un rechazo?**
  Hueco real, problema de presentación, y lo que no depende de ti.

- **Lo sabías, pero no lo contaste bien. ¿Qué haces?**
  Practicarlo en voz alta.


## 26.5 Aplicación sostenida

**Por qué importa:** La constancia es lo que más predice resultados en una búsqueda de empleo. La mayoría abandona justo antes de que empiecen a llegar las respuestas.

Conseguir el primer trabajo puede tardar **meses**. Necesitas un ritmo que aguante.

### Rutina de mantenimiento (5 a 6 horas por semana)
| Día | Qué | Tiempo |
|---|---|---|
| Lunes | 5 aplicaciones bien hechas | 1 h 30 |
| Martes | SQL y Python: 3 problemas | 1 h |
| Miércoles | Mensajes y seguimiento | 45 min |
| Jueves | Mejorar un proyecto | 1 h 30 |
| Viernes | Tarjetas y una historia en voz alta | 30 min |

### Puertas de entrada
- Analista de información en salud, analista junior, trainee.
- Asistente de investigación en genética o epidemiología.
- Soporte de aplicaciones clínicas.
- Gestión de datos de ensayos clínicos.

El primer cargo no tiene que ser el ideal: tiene que **acercarte**.

### Pasos de hoy
- [ ] Adapta la rutina a tus turnos y ponla en el calendario.
- [ ] Crea alertas para 2 cargos de entrada nuevos.
- [ ] Aplica a 3 vacantes.

### Rúbrica: lo lograste si puedes decir
- [ ] Estoy aplicando también a roles adyacentes y del sector salud
- [ ] Tengo definida una rutina semanal sostenible de búsqueda
- [ ] Mi registro de aplicaciones sigue al día

### Tarjetas

- **¿Qué cargos de entrada encajan con tu perfil?**
  Analista de información en salud, analista junior, asistente de investigación, datos de ensayos clínicos.

- **¿Qué debe lograr el primer cargo?**
  Acercarte a lo que quieres, aunque no sea el ideal.


## 26.6 Evaluación general del semestre

**Por qué importa:** Cerrar el plan revisando el camino completo te da claridad sobre qué sigue, en vez de simplemente quedarte sin calendario y perder el impulso.

Terminaste. 156 sesiones. Poca gente sostiene algo así trabajando al mismo tiempo.

### Haz el balance por escrito
- **Lo que ahora sé hacer** y antes no.
- **Lo que construí**: proyectos publicados.
- **Lo que quedó pendiente** y si todavía importa.
- **Lo que aprendí de mí** estudiando.

### Elige un solo foco para los próximos 3 meses
1. **Bioinformática**: célula única, variantes, nube.
2. **Datos**: dbt, Airflow, un proyecto con usuarios reales.
3. **Inglés**: si te cerró puertas, es la inversión que más oportunidades abre.

Intentar los tres a la vez es no avanzar en ninguno.

### Ejemplo
Metas que sirven: concretas, con fecha y bajo tu control.

| Débil | Buena |
|---|---|
| Mejorar mi inglés | 4 clases por semana hasta junio; meta: entrevista de 15 minutos |
| Saber más de genómica | Publicar un pipeline de variantes antes del 30 de abril |
| Conseguir trabajo | 5 aplicaciones y 3 mensajes cada semana |

### Pasos de hoy
- [ ] Escribe tu balance en una página.
- [ ] Define tu foco y 2 metas con fecha.
- [ ] Exporta tus notas y tu progreso desde la pestaña *Ajustes*.
- [ ] Cuéntalo en LinkedIn. Y celébralo.

### Rúbrica: lo lograste si puedes decir
- [ ] Tengo escrito mi balance: qué sé hacer, qué construí y qué quedó pendiente
- [ ] Elegí un solo foco para los próximos 3 meses
- [ ] Tengo 2 metas concretas con fecha

### Tarjetas

- **¿Cómo es una buena meta?**
  Concreta, con fecha y bajo tu control.

- **¿Cuántos focos eliges después del plan?**
  Uno.
