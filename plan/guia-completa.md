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

### Más a fondo
#### Cómo decide SQL si una fila pasa
Para cada fila, el WHERE da uno de tres resultados: **verdadero**, **falso** o **desconocido**. Solo pasan las verdaderas. Cuando hay un NULL en la comparación, el resultado es desconocido y la fila se queda por fuera sin avisar.

| Condición | ciudad = 'Lorica' | ciudad es NULL |
|---|---|---|
| `ciudad = 'Lorica'` | verdadero | desconocido |
| `ciudad <> 'Lorica'` | falso | desconocido |
| `NOT (ciudad = 'Lorica')` | falso | desconocido |

Mira lo que implica: una fila con ciudad vacía no sale ni en "los de Lorica" ni en "los que no son de Lorica". Si sumas los dos resultados, te faltan filas. Pruébalo con las complicaciones:

```sql
SELECT
  (SELECT COUNT(*) FROM sesiones)                                     AS todas,
  (SELECT COUNT(*) FROM sesiones WHERE complicacion = 'Calambres')    AS calambres,
  (SELECT COUNT(*) FROM sesiones WHERE complicacion <> 'Calambres')   AS otras,
  (SELECT COUNT(*) FROM sesiones WHERE complicacion <> 'Calambres'
                                    OR complicacion IS NULL)          AS otras_y_vacias;
```

17 más 19 no da 244. Las 208 que faltan son las sesiones sin complicación, que tienen NULL.

#### NOT y cómo se reparte
- `NOT (a AND b)` es lo mismo que `NOT a OR NOT b`.
- `NOT (a OR b)` es lo mismo que `NOT a AND NOT b`.

Sirve para leer en voz alta condiciones negadas. *"No es (mujer y de Lorica)"* incluye a los hombres de Lorica y a las mujeres de otras ciudades.

#### Mayúsculas y tildes
En PostgreSQL, `LIKE 'ana%'` no encuentra "Ana": distingue mayúsculas, y para ignorarlas existe `ILIKE`. En SQLite, `LIKE` ignora mayúsculas solo en letras sin tilde. En SQL Server depende de la configuración de la base. La salida segura en cualquier motor es `LOWER(nombre) LIKE 'ana%'`.

#### Alias en el WHERE
No puedes usar en el WHERE un nombre que inventaste en el SELECT, porque el WHERE se ejecuta antes. En PostgreSQL esto falla: `SELECT peso_pre - peso_post AS kg ... WHERE kg > 3`. Repite la cuenta o usa una CTE. (SQLite sí lo permite; no te acostumbres.) En ORDER BY sí puedes usar el alias, porque va al final.

#### Paginar bien
`LIMIT 10 OFFSET 20` sin ORDER BY no garantiza nada: el motor puede devolver las filas en cualquier orden, y una misma fila podría salir en dos páginas. **Siempre** ordena por algo único, por ejemplo `ORDER BY fecha DESC, id`.

### Errores comunes
- **Usar `= NULL`.** No da error, solo devuelve cero filas. Se escribe `IS NULL`.
- **Mezclar AND y OR sin paréntesis.** La consulta corre y el número sale mal. Es el peor tipo de error porque nadie lo nota.
- **Comillas dobles para texto.** En SQL el texto va en comillas simples. Las dobles son para nombres de columnas.
- **`BETWEEN 20 AND 10`.** El menor va primero. Al revés no da error: da cero filas.
- **Olvidar que `<>` también descarta los NULL.** Si los quieres, agrega `OR columna IS NULL`.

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

**Ejercicio.** ¿Cuántas sesiones **no** fueron de 240 minutos y ocurrieron en abril de 2026? Una sola columna `n`.

**Solución.** 
```sql
SELECT COUNT(*) AS n
FROM sesiones
WHERE duracion_min <> 240
  AND fecha BETWEEN '2026-04-01' AND '2026-04-30';
```

**Ejercicio.** Muestra `id`, `nombre` y `ciudad` de los pacientes que **no** son (mujeres de Lorica). Ordena por `id`.

**Solución.** "No es (mujer y de Lorica)" equivale a "no es mujer **o** no es de Lorica".
```sql
SELECT id, nombre, ciudad
FROM pacientes
WHERE NOT (sexo = 'F' AND ciudad = 'Lorica')
ORDER BY id;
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

### Más a fondo
#### Mira cómo se arma un JOIN
Piensa que el motor toma cada fila de la izquierda y busca en la derecha todas las que cumplen el `ON`. Por cada pareja encontrada escribe una fila. Si encuentra 3 parejas, escribe 3 filas; si no encuentra ninguna, INNER no escribe nada y LEFT escribe una con NULL.

De ahí salen todas las sorpresas:

| Relación | Filas del resultado |
|---|---|
| uno a uno | las mismas |
| uno a varios | las de la tabla "varios" |
| varios a varios | se multiplican |

#### El filtro en ON o en WHERE no es lo mismo
Con LEFT JOIN, un filtro sobre la tabla derecha puesto en el **WHERE** borra las filas sin pareja y lo convierte, sin querer, en un INNER JOIN. Si quieres conservarlas, el filtro va en el **ON**.

```sql
-- Todos los pacientes y cuántas hipotensiones tuvo cada uno (0 incluido)
SELECT p.nombre, COUNT(s.id) AS hipotensiones
FROM pacientes p
LEFT JOIN sesiones s ON s.paciente_id = p.id
                    AND s.complicacion = 'Hipotensión'
GROUP BY p.id, p.nombre
ORDER BY hipotensiones DESC, p.nombre;
```

Cambia el `AND` por un `WHERE` antes del GROUP BY, ejecuta otra vez y mira cuántos pacientes desaparecen.

#### Unir una tabla consigo misma
Se llama **self join**. La tabla `personal` guarda en `jefe_id` el id de otra persona de la misma tabla. Se usa la tabla dos veces, con dos alias:

```sql
SELECT e.nombre AS persona, e.cargo, j.nombre AS jefe
FROM personal e
LEFT JOIN personal j ON j.id = e.jefe_id;
```

#### CROSS JOIN: todas las combinaciones
Une cada fila de una tabla con cada fila de la otra, sin condición. 4 EPS por 7 máquinas dan 28 filas. Sirve para armar una rejilla completa, por ejemplo todas las sedes por todos los meses, y luego ver cuáles están vacías. Si te sale por accidente, es que olvidaste el `ON`.

#### Cómo comprobar que un JOIN no duplicó
1. Cuenta filas antes: `SELECT COUNT(*) FROM sesiones`.
2. Cuenta filas después del JOIN.
3. Si esperabas una fila por sesión y ahora hay más, busca la clave repetida: `SELECT id, COUNT(*) FROM tabla GROUP BY id HAVING COUNT(*) > 1`.

### Errores comunes
- **Filtrar en WHERE la tabla derecha de un LEFT JOIN.** Pierdes justo las filas que querías ver.
- **`COUNT(*)` con LEFT JOIN.** Cuenta 1 para quien no tiene pareja, porque la fila existe. Usa `COUNT(columna_de_la_derecha)`.
- **Unir por nombre en vez de por id.** Dos personas pueden llamarse igual, y un espacio de más rompe la unión.
- **Sumar una columna del lado "uno" después de unir con el lado "varios".** Se repite. Agrega primero en una CTE y une después.
- **No poner alias a las columnas repetidas.** Si las dos tablas tienen `id`, el motor responde *ambiguous column name*.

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

**Ejercicio.** Muestra `nombre`, `cargo` y el nombre del jefe (`jefe`) de todo el personal, incluida la directora, que no tiene jefe.

**Solución.** 
```sql
SELECT e.nombre, e.cargo, j.nombre AS jefe
FROM personal e
LEFT JOIN personal j ON j.id = e.jefe_id;
```

**Ejercicio.** Para **todas** las máquinas, muestra `id` y `n`: cuántas sesiones tuvieron en junio de 2026. Las que no tuvieron deben salir con 0.

**Solución.** El filtro del mes va en el ON. En el WHERE, las máquinas sin sesiones desaparecerían.
```sql
SELECT m.id, COUNT(s.id) AS n
FROM maquinas m
LEFT JOIN sesiones s ON s.maquina_id = m.id
                    AND s.fecha BETWEEN '2026-06-01' AND '2026-06-30'
GROUP BY m.id;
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

### Más a fondo
#### Subconsulta normal y correlacionada
Una subconsulta **normal** se ejecuta una vez y su resultado se usa para todas las filas. Una **correlacionada** menciona una columna de la consulta de afuera, así que en teoría se calcula de nuevo para cada fila.

```sql
-- Correlacionada: la última sesión de cada paciente
SELECT p.nombre,
       (SELECT MAX(s.fecha) FROM sesiones s
        WHERE s.paciente_id = p.id) AS ultima
FROM pacientes p
ORDER BY ultima DESC;
```

Se entiende bien, pero con millones de filas puede ser lenta. La misma pregunta con LEFT JOIN y GROUP BY suele ir mejor.

#### El mismo problema, tres formas
*Pacientes que alguna vez tuvieron cefalea:*

```sql
-- IN: "el id está en esta lista"
SELECT nombre FROM pacientes
WHERE id IN (SELECT paciente_id FROM sesiones WHERE complicacion = 'Cefalea');

-- EXISTS: "hay al menos una fila que cumple"
SELECT nombre FROM pacientes p
WHERE EXISTS (SELECT 1 FROM sesiones s
              WHERE s.paciente_id = p.id AND s.complicacion = 'Cefalea');

-- JOIN: hay que quitar repetidos, porque alguien pudo tener dos
SELECT DISTINCT p.nombre FROM pacientes p
JOIN sesiones s ON s.paciente_id = p.id
WHERE s.complicacion = 'Cefalea';
```

La tercera necesita DISTINCT. Si lo olvidas, un paciente con tres cefaleas sale tres veces. Por eso, cuando solo quieres **filtrar**, IN o EXISTS son más seguros.

#### La trampa de NOT IN, vista en vivo
```sql
SELECT
 (SELECT COUNT(*) FROM eps
  WHERE id NOT IN (SELECT eps_id FROM pacientes))                      AS con_not_in,
 (SELECT COUNT(*) FROM eps e
  WHERE NOT EXISTS (SELECT 1 FROM pacientes p WHERE p.eps_id = e.id))  AS con_not_exists;
```

Las dos preguntan lo mismo: EPS sin pacientes. Como hay pacientes con `eps_id` NULL, `NOT IN` siempre da 0, aunque existieran EPS vacías. En esta base las dos dan 0, pero solo la segunda es confiable.

#### CTE encadenadas
Cada CTE puede usar las anteriores. Se separan con coma y `WITH` se escribe **una sola vez**. Ponles nombres que digan qué contienen: `sesiones_por_mes` y no `t1`.

Para depurar una consulta larga, cambia el SELECT final por `SELECT * FROM nombre_de_la_cte` y mira qué trae cada paso.

### Errores comunes
- **Subconsulta que devuelve más de una fila donde se espera un valor.** `WHERE costo = (SELECT costo FROM ...)` falla en PostgreSQL. Usa `IN`, o asegúrate de que devuelva una sola.
- **Coma sobrante** después de la última CTE. Es el error de escritura más común con `WITH`.
- **Escribir `WITH` dos veces** para dos CTE. Va una vez, y las demás separadas por coma.
- **`NOT IN` sobre una columna con NULL.** Usa `NOT EXISTS`.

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

**Ejercicio.** Con dos CTE encadenadas: primero el costo total por paciente, después el promedio de esos totales. Muestra `nombre` y `total` de los pacientes que superan ese promedio.

**Solución.** 
```sql
WITH totales AS (
  SELECT paciente_id, SUM(costo) AS total
  FROM sesiones GROUP BY paciente_id
),
media AS (SELECT AVG(total) AS prom FROM totales)
SELECT p.nombre, t.total
FROM totales t
JOIN pacientes p ON p.id = t.paciente_id
WHERE t.total > (SELECT prom FROM media);
```

**Ejercicio.** Con `NOT EXISTS`, muestra el `nombre` de los pacientes que **nunca** tuvieron una complicación, pero que **sí** tienen al menos una sesión.

**Solución.** 
```sql
SELECT p.nombre
FROM pacientes p
WHERE EXISTS (SELECT 1 FROM sesiones s WHERE s.paciente_id = p.id)
  AND NOT EXISTS (SELECT 1 FROM sesiones s
                  WHERE s.paciente_id = p.id AND s.complicacion IS NOT NULL);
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

### Más a fondo
#### CASE dentro de una agregación
Es la técnica que más vas a usar en reportes: contar o sumar **solo lo que cumple una condición**, varias condiciones en la misma consulta.

```sql
SELECT m.sede,
       COUNT(*)                                                AS sesiones,
       SUM(CASE WHEN s.complicacion IS NOT NULL THEN 1 ELSE 0 END) AS complicadas,
       SUM(CASE WHEN s.ktv < 1.2 THEN 1 ELSE 0 END)            AS ktv_bajo,
       ROUND(100.0 * SUM(CASE WHEN s.ktv < 1.2 THEN 1 ELSE 0 END)
             / COUNT(s.ktv), 1)                                AS pct_ktv_bajo
FROM sesiones s JOIN maquinas m ON m.id = s.maquina_id
GROUP BY m.sede;
```

Con esto también se pasa de filas a columnas (un **pivote**): un `SUM(CASE WHEN mes = 1 ...)` por cada columna. En PostgreSQL existe una forma más corta: `COUNT(*) FILTER (WHERE ktv < 1.2)`.

#### División entera
`5 / 2` da **2** en PostgreSQL, SQL Server y SQLite, porque los dos son enteros. Por eso se escribe `100.0 * a / b`: al poner un decimal, toda la cuenta pasa a decimales. Si tus porcentajes salen todos en 0, es esto.

#### Dividir entre cero
`NULLIF(b, 0)` convierte el cero en NULL y la división da NULL en vez de error. Se escribe `a / NULLIF(b, 0)`.

#### Agrupar por varias columnas
`GROUP BY sede, mes` crea un grupo por cada **combinación** que exista. 2 sedes por 6 meses dan máximo 12 filas. Si una combinación no tuvo sesiones, no aparece.

#### Promedio de promedios: el error elegante
El promedio de los promedios por sede **no** es el promedio general, salvo que las sedes tengan el mismo número de sesiones. Si Norte tiene 100 sesiones con 1.40 y Centro 10 con 1.00, el promedio real es 1.36, no 1.20. Para el total, vuelve a las filas originales.

#### Sumar sin duplicar
Si unes `eps` con `pacientes` y `sesiones`, y quieres contar pacientes y sumar costos a la vez, usa `COUNT(DISTINCT p.id)` para los pacientes, porque cada uno se repite una vez por sesión. El `SUM(s.costo)` sí está bien, porque cada sesión aparece una sola vez.

### Errores comunes
- **`WHERE COUNT(*) > 5`.** La agregación va en HAVING.
- **Poner en HAVING lo que va en WHERE.** `HAVING sede = 'Norte'` funciona, pero agrupa todo para luego botarlo. Filtra filas en WHERE.
- **Porcentajes en 0.** División entera: multiplica por `100.0`.
- **Contar con `COUNT(columna)` creyendo que cuenta filas.** Se salta los NULL.
- **Promediar porcentajes ya calculados.** Suma numeradores y denominadores, y divide al final.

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

**Ejercicio.** Por cada mes (`mes` en formato `2026-01`), muestra las sesiones de cada sede en dos columnas: `norte` y `centro`.

**Solución.** Es un pivote con CASE.
```sql
SELECT strftime('%Y-%m', s.fecha) AS mes,
       SUM(CASE WHEN m.sede = 'Norte'  THEN 1 ELSE 0 END) AS norte,
       SUM(CASE WHEN m.sede = 'Centro' THEN 1 ELSE 0 END) AS centro
FROM sesiones s JOIN maquinas m ON m.id = s.maquina_id
GROUP BY mes ORDER BY mes;
```

**Ejercicio.** Por cada `regimen` de EPS: número de pacientes distintos con sesiones (`pacientes`) y costo promedio **por paciente** (`por_paciente`), redondeado sin decimales.

**Solución.** 
```sql
SELECT e.regimen,
       COUNT(DISTINCT p.id) AS pacientes,
       ROUND(1.0 * SUM(s.costo) / COUNT(DISTINCT p.id)) AS por_paciente
FROM sesiones s
JOIN pacientes p ON p.id = s.paciente_id
JOIN eps e ON e.id = p.eps_id
GROUP BY e.regimen;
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

### Más a fondo
#### Un problema resuelto de principio a fin
*"¿Qué porcentaje de las sesiones de cada enfermero terminó con complicación? Solo quienes atendieron más de 20 sesiones."*

1. **Una fila del resultado**: una persona del equipo. GROUP BY persona.
2. **Tablas**: `sesiones` y `personal`.
3. **Filas que sobran**: ninguna.
4. **Cálculo**: complicadas entre total, por 100.
5. **Grupos que sobran**: los de 20 o menos. HAVING.

Capa 1, solo la unión: `SELECT * FROM sesiones s JOIN personal p ON p.id = s.personal_id LIMIT 5`. Miro que los nombres salgan bien.
Capa 2, agrego y cuento. Capa 3, pongo el porcentaje y el HAVING:

```sql
SELECT p.nombre,
       COUNT(*) AS sesiones,
       ROUND(100.0 * COUNT(s.complicacion) / COUNT(*), 1) AS pct_complicadas
FROM sesiones s
JOIN personal p ON p.id = s.personal_id
GROUP BY p.id, p.nombre
HAVING COUNT(*) > 20
ORDER BY pct_complicadas DESC;
```

Después, la parte que casi nadie hace: **¿el resultado es justo?** Si una persona atiende siempre la sede con las máquinas viejas, su porcentaje alto no habla de su trabajo. En una entrevista, decir eso vale más que la consulta.

#### Palabras del enunciado y su traducción
| Si lees... | Piensa en... |
|---|---|
| "por cada", "según" | GROUP BY |
| "que tengan más de", "al menos N" | HAVING |
| "incluidos los que no tienen" | LEFT JOIN |
| "que nunca", "sin ningún" | NOT EXISTS, o LEFT JOIN con IS NULL |
| "el mayor de cada" | ROW_NUMBER (semana 2) |
| "comparado con el promedio" | subconsulta o CTE |
| "respecto al mes anterior" | LAG (semana 2) |
| "distintos", "únicos" | DISTINCT |

#### Qué hacer cuando te bloqueas
- Escribe en papel **cómo se vería el resultado**, con dos filas inventadas.
- Resuelve una versión más sencilla: un solo paciente, un solo mes.
- En una entrevista, habla mientras piensas. Quien evalúa quiere ver tu método, y a veces te da la pista.

### Errores comunes
- **Escribir de un tirón y buscar el error al final.** Construye por capas.
- **No leer qué columnas piden.** Una respuesta correcta con columnas de más se califica como incompleta.
- **Quedarte en silencio 10 minutos.** Di qué intentas y qué te falla.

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

**Ejercicio.** (12 min) Por EPS, el porcentaje de sesiones con Kt/V menor a 1.2 sobre las que **sí** tienen Kt/V. Columnas: `nombre` de la EPS y `pct`, con 1 decimal, de mayor a menor (desempata por nombre).

**Solución.** 
```sql
SELECT e.nombre,
       ROUND(100.0 * SUM(CASE WHEN s.ktv < 1.2 THEN 1 ELSE 0 END) / COUNT(s.ktv), 1) AS pct
FROM sesiones s
JOIN pacientes p ON p.id = s.paciente_id
JOIN eps e ON e.id = p.eps_id
GROUP BY e.id, e.nombre
ORDER BY pct DESC, e.nombre;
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

### Más a fondo
#### Las 15 preguntas, si no se te ocurren
Básicas: (1) clientes por país; (2) facturación total por año; (3) los 5 países con más ingresos; (4) canciones por género; (5) duración promedio por género.
Intermedias: (6) los 10 clientes que más gastan; (7) empleado con más ventas; (8) géneros más vendidos por país; (9) clientes que nunca compraron rock; (10) discos nunca vendidos.
De criterio: (11) ticket promedio por país con más de 5 clientes; (12) porcentaje de ingresos de los 10 mejores clientes; (13) meses con caída frente al anterior; (14) canciones que están en más de 3 listas; (15) una pregunta tuya.

#### Cómo escribir un hallazgo que sirva
Un hallazgo tiene **cifra, comparación y consecuencia**.
- Flojo: *"EE. UU. es el país con más ventas"*.
- Fuerte: *"EE. UU. aporta 1 de cada 4 dólares, el doble que Canadá, así que una caída allí pega primero"*.

#### Estructura del repositorio
```texto
sql-chinook/
  README.md          pregunta general, 3 hallazgos, cómo correrlo
  consultas/01_basicas.sql
  consultas/02_intermedias.sql
  consultas/03_criterio.sql
  img/esquema.png    el dibujo de las tablas
```
En el README enlaza Chinook, di qué motor usaste y pon los hallazgos **antes** de las instrucciones.

### Errores comunes
- **Subir solo el archivo .sql, sin README.** Nadie va a ejecutarlo para entenderlo.
- **Copiar las consultas de un tutorial.** En la entrevista te piden explicar una línea. Escribe las tuyas.
- **Consultas sin formato.** Una cláusula por línea y sangría pareja: se lee como tu letra.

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


## Examen de la semana 1

1. La tabla tiene 100 filas; 30 tienen `ciudad = 'Lorica'` y 10 tienen `ciudad` en NULL. ¿Cuántas devuelve `WHERE ciudad <> 'Lorica'`?
   - a) 70
   - b) Da error
   - c) 60
   - d) 30

2. ¿Qué filas trae `WHERE sede = 'Norte' OR sede = 'Centro' AND anio > 2020`?
   - a) Las de Norte posteriores a 2020 y todas las de Centro
   - b) Todas las de Norte, y las de Centro posteriores a 2020
   - c) Las de ambas sedes posteriores a 2020
   - d) Todas las de ambas sedes

3. Haces `pacientes LEFT JOIN sesiones` y agregas `WHERE sesiones.fecha >= '2026-06-01'`. ¿Qué pasa con los pacientes sin sesiones?
   - a) Salen con 0 sesiones
   - b) La consulta da error
   - c) Salen con la fecha en NULL
   - d) Desaparecen, porque su fecha es NULL y no cumple el filtro

4. Unes 18 pacientes con 244 sesiones usando INNER JOIN por paciente. Hay 2 pacientes sin sesiones y toda sesión tiene paciente. ¿Cuántas filas salen?
   - a) 262
   - b) 244
   - c) 18
   - d) 246

5. ¿Por qué `NOT IN (SELECT eps_id FROM pacientes)` puede devolver cero filas aunque haya EPS sin pacientes?
   - a) Porque NOT IN no acepta subconsultas
   - b) Porque IN solo funciona con texto
   - c) Porque falta un DISTINCT
   - d) Porque la lista contiene un NULL

6. ¿Qué es una subconsulta correlacionada?
   - a) La que está dentro de una CTE
   - b) La que usa una columna de la consulta de afuera
   - c) La que devuelve una sola fila
   - d) La que une dos tablas

7. Quieres solo las sedes con más de 50 sesiones. ¿Dónde va la condición?
   - a) En `GROUP BY COUNT(*) > 50`
   - b) En `ORDER BY COUNT(*) > 50`
   - c) En `WHERE COUNT(*) > 50`
   - d) En `HAVING COUNT(*) > 50`

8. `SELECT 3 / 4` devuelve 0. ¿Por qué?
   - a) Porque falta un ROUND
   - b) Porque los dos números son enteros y la división también
   - c) Porque 0.75 se redondea hacia abajo por seguridad
   - d) Porque SQL no divide

9. Norte tiene 90 sesiones con promedio 1.40 y Centro 10 con promedio 1.00. ¿Cuál es el promedio general?
   - a) 1.20
   - b) 1.36
   - c) 1.24
   - d) 1.40

10. El enunciado dice "incluidos los pacientes que no tienen sesiones". ¿Qué te está pidiendo?
   - a) INNER JOIN y `COUNT(*)`
   - b) CROSS JOIN
   - c) LEFT JOIN y `COUNT(*)`
   - d) LEFT JOIN desde pacientes y `COUNT(s.id)`

**Respuestas**

- 1c: Las 10 filas con NULL dan "desconocido" y no pasan: 100 - 30 - 10 = 60.
- 2b: `AND` se resuelve antes que `OR`. Para lo segundo hacen falta paréntesis.
- 3d: El filtro sobre la tabla derecha debe ir en el ON si quieres conservar las filas sin pareja.
- 4b: En una relación uno a varios, el resultado tiene las filas del lado "varios".
- 5d: Comparar con NULL da "desconocido" en todos los casos. `NOT EXISTS` no tiene ese problema.
- 6b: Depende de cada fila externa. Funciona, pero puede ser lenta en tablas grandes.
- 7d: WHERE filtra filas antes de agrupar. HAVING filtra grupos ya formados.
- 8b: Escribe `3.0 / 4` o `100.0 * a / b` para obtener decimales.
- 9b: (90 × 1.40 + 10 × 1.00) / 100 = 1.36. Promediar los dos promedios da 1.20, que está mal.
- 10d: Con `COUNT(*)`, quien no tiene sesiones contaría 1. `COUNT(s.id)` da 0.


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

### Más a fondo
#### GROUP BY y ventana, lado a lado
```sql
SELECT id, paciente_id, ktv,
       ROUND(AVG(ktv) OVER (PARTITION BY paciente_id), 3)       AS prom_paciente,
       ROUND(ktv - AVG(ktv) OVER (PARTITION BY paciente_id), 3) AS diferencia,
       COUNT(*) OVER ()                                         AS total_filas
FROM sesiones
WHERE paciente_id IN (1, 2) AND ktv IS NOT NULL
ORDER BY paciente_id, id;
```
Cada sesión conserva su fila y al lado aparece el promedio de su paciente. Con GROUP BY tendrías solo 2 filas y no podrías calcular la diferencia. `OVER ()` vacío significa "toda la tabla".

#### Porcentaje del total en una línea
`100.0 * SUM(costo) / SUM(SUM(costo)) OVER ()`. Parece raro, pero se lee por partes: el `SUM(costo)` de adentro es el total del grupo; la ventana de afuera suma esos totales. Es la forma más corta de sacar la participación de cada grupo.

```sql
SELECT m.sede, SUM(s.costo) AS costo,
       ROUND(100.0 * SUM(s.costo) / SUM(SUM(s.costo)) OVER (), 1) AS pct
FROM sesiones s JOIN maquinas m ON m.id = s.maquina_id
GROUP BY m.sede;
```

#### El orden completo, ahora con ventanas
FROM, WHERE, GROUP BY, HAVING, **ventanas**, SELECT, ORDER BY, LIMIT. Las ventanas van casi al final. Por eso:
- Pueden usar agregados (`RANK() OVER (ORDER BY COUNT(*) DESC)`).
- No se pueden usar en WHERE ni en HAVING.

#### Empates: decide, no adivines
Con ROW_NUMBER, si dos filas empatan, el motor elige una al azar y mañana puede elegir la otra. Agrega siempre un criterio de desempate único: `ORDER BY ktv DESC, id`.

*"Los 3 mejores vendedores"* con empate en el tercer puesto: ¿quieres 3 personas o 4? Si la respuesta es "exactamente 3", ROW_NUMBER. Si es "todos los que merecen el podio", RANK. Pregúntalo en la entrevista: demuestra que entiendes el problema.

#### NTILE para segmentar
`NTILE(4) OVER (ORDER BY gasto DESC)` marca con 1 al cuarto que más gasta. Se usa para segmentar clientes o pacientes por riesgo. Si las filas no se reparten exactas, los primeros grupos quedan con una más.

### Errores comunes
- **Filtrar la ventana en WHERE** (`WHERE ROW_NUMBER() ... = 1`). Va en una CTE y se filtra afuera.
- **Olvidar `PARTITION BY`.** El ranking sale sobre toda la tabla, no por grupo.
- **Usar ROW_NUMBER con empates sin desempate.** El resultado cambia entre ejecuciones.
- **NULL de primero.** En PostgreSQL, `ORDER BY x DESC` pone los NULL arriba. Agrega `NULLS LAST` o fíltralos.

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

**Ejercicio.** Por cada mes, el paciente con mayor costo total. Columnas: `mes` (`2026-01`), `paciente_id`, `total`. Si hay empate, gana el `paciente_id` menor.

**Solución.** 
```sql
WITH t AS (
  SELECT strftime('%Y-%m', fecha) AS mes, paciente_id, SUM(costo) AS total
  FROM sesiones GROUP BY mes, paciente_id
), r AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY mes ORDER BY total DESC, paciente_id) AS n
  FROM t
)
SELECT mes, paciente_id, total FROM r WHERE n = 1;
```

**Ejercicio.** Muestra cada `complicacion` (sin las vacías), su conteo `n` y su porcentaje `pct` sobre todas las complicaciones, con 1 decimal.

**Solución.** 
```sql
SELECT complicacion, COUNT(*) AS n,
       ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct
FROM sesiones
WHERE complicacion IS NOT NULL
GROUP BY complicacion;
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

### Más a fondo
#### El marco, paso a paso
El marco dice qué filas entran en el cálculo, contando desde la fila actual.

| Marco | Significa |
|---|---|
| `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` | desde la primera hasta esta (acumulado) |
| `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` | esta y las 2 anteriores (media móvil de 3) |
| `ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING` | la de antes, esta y la siguiente |
| `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` | todas las del grupo |

#### El marco escondido: ROWS y RANGE
Si escribes `SUM(x) OVER (ORDER BY fecha)` sin marco, SQL usa **RANGE**, que trata las filas con la misma fecha como una sola. Si hay 3 sesiones el mismo día, las tres muestran el mismo acumulado. Si quieres que avance fila por fila, escribe el marco con ROWS y desempata:

```sql
SELECT fecha, id, costo,
  SUM(costo) OVER (ORDER BY fecha)                                       AS con_range,
  SUM(costo) OVER (ORDER BY fecha, id
                   ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)     AS con_rows
FROM sesiones ORDER BY fecha, id LIMIT 8;
```
Mira las filas del 7 de enero: ahí se ve la diferencia.

#### LAG con más argumentos
`LAG(x, 2, 0)` trae el valor de **2** filas atrás y, si no existe, devuelve 0. Úsalo con cuidado: un 0 inventado produce variaciones falsas. Para mostrar un texto en la primera fila, mejor `COALESCE(CAST(... AS TEXT), 'sin dato')` solo en la capa de presentación.

#### FIRST_VALUE y LAST_VALUE
`FIRST_VALUE(peso_pre) OVER (PARTITION BY paciente_id ORDER BY fecha)` trae el primer peso de cada paciente en todas sus filas. Sirve para comparar contra el inicio. `LAST_VALUE` engaña: con el marco por defecto llega solo hasta la fila actual, así que devuelve la misma fila. Necesita el marco completo, o usa FIRST_VALUE con el orden invertido.

#### Un patrón de entrevista: rachas
*"¿Cuántas sesiones seguidas sin complicación?"* se resuelve con dos numeraciones: una de todas las filas y otra solo de las del mismo tipo. La resta de las dos es constante dentro de cada racha. Con reconocer el nombre, **gaps and islands** (huecos e islas), y la idea de la resta, ya vas adelante.

### Errores comunes
- **LAG sin PARTITION BY.** La primera sesión de un paciente se compara con la última de otro. No da error y el dato queda mal.
- **Comparar meses que no son seguidos.** Si falta marzo, LAG compara abril con febrero. Rellena la serie antes.
- **Media móvil al comienzo.** Las 2 primeras filas promedian menos datos. Dilo o quítalas.
- **Porcentaje sobre un valor anterior de 0.** Usa `NULLIF(anterior, 0)`.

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

**Ejercicio.** Para el paciente 1, muestra `fecha`, `peso_post` y `desde_inicio`: la diferencia entre su `peso_post` actual y el de su primera sesión, con 1 decimal.

**Solución.** 
```sql
SELECT fecha, peso_post,
       ROUND(peso_post - FIRST_VALUE(peso_post) OVER (ORDER BY fecha, id), 1) AS desde_inicio
FROM sesiones
WHERE paciente_id = 1;
```

**Ejercicio.** Muestra los meses (`mes`, `variacion`) en los que el costo total **bajó** frente al mes anterior. `variacion` en porcentaje, con 1 decimal.

**Solución.** 
```sql
WITH m AS (
  SELECT strftime('%Y-%m', fecha) AS mes, SUM(costo) AS total
  FROM sesiones GROUP BY mes
), v AS (
  SELECT mes, 100.0 * (total - LAG(total) OVER (ORDER BY mes))
              / LAG(total) OVER (ORDER BY mes) AS variacion
  FROM m
)
SELECT mes, ROUND(variacion, 1) AS variacion
FROM v WHERE variacion < 0;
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

### Más a fondo
#### Crear, usar y borrar una vista
```sql
CREATE VIEW v_sesion AS
SELECT s.id, s.fecha, p.nombre AS paciente, m.sede, m.modelo,
       ROUND(s.peso_pre - s.peso_post, 1) AS kg, s.ktv
FROM sesiones s
JOIN pacientes p ON p.id = s.paciente_id
JOIN maquinas  m ON m.id = s.maquina_id;

SELECT sede, ROUND(AVG(kg), 2) AS kg_prom FROM v_sesion GROUP BY sede;
```
Los JOIN quedan escritos una vez y todo el equipo usa la misma definición de "kg retirados". Para cambiarla: `CREATE OR REPLACE VIEW` en PostgreSQL. Para quitarla: `DROP VIEW v_sesion`, que no borra ningún dato.

#### Vista, materializada o tabla temporal
| | Guarda datos | Siempre al día | Cuándo |
|---|---|---|---|
| Vista | no | sí | lógica compartida, consultas rápidas |
| Materializada | sí | no, hay que refrescar | consulta pesada que se lee mucho |
| Tabla temporal | sí, hasta cerrar sesión | no | un paso intermedio de un proceso largo |
| CTE | no | sí | una sola consulta |

En PostgreSQL, `REFRESH MATERIALIZED VIEW CONCURRENTLY nombre` la actualiza sin bloquear a quien la lee, pero exige un índice único.

#### Seguridad con vistas
Puedes dar permiso sobre la vista y no sobre la tabla. Un analista ve edad y diagnóstico, pero no nombre ni teléfono. En salud es una herramienta real de protección de datos.

#### La recursión, vuelta por vuelta
| Vuelta | Entra | Encuentra |
|---|---|---|
| base | nadie | Marta (directora) |
| 1 | Marta | Iván, Lucía |
| 2 | Iván, Lucía | Diego, Sara, Raúl |
| 3 | Diego, Sara, Raúl | Nora, Tomás |
| 4 | Nora, Tomás | nadie: termina |

Cada vuelta usa **solo** lo que encontró la anterior. Guardar el camino ayuda a leer el resultado y a detectar ciclos:

```sql
WITH RECURSIVE o AS (
  SELECT id, nombre, nombre AS camino, 1 AS nivel FROM personal WHERE jefe_id IS NULL
  UNION ALL
  SELECT p.id, p.nombre, o.camino || ' > ' || p.nombre, o.nivel + 1
  FROM personal p JOIN o ON p.jefe_id = o.id WHERE o.nivel < 10
)
SELECT nivel, camino FROM o ORDER BY camino;
```
En bioinformática el mismo patrón recorre la Gene Ontology: términos que son hijos de otros términos.

### Errores comunes
- **Creer que una vista acelera la consulta.** Ejecuta lo mismo cada vez. Quien acelera es la materializada.
- **Vistas sobre vistas sobre vistas.** Cuando algo falla, nadie sabe en cuál capa.
- **Olvidar refrescar la materializada.** El tablero muestra datos de la semana pasada y nadie lo nota.
- **Recursión sin tope.** Un ciclo en los datos la deja corriendo para siempre. Pon un límite de nivel.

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

**Ejercicio.** Con una CTE recursiva, muestra `nombre` y `nivel` de cada persona del equipo (la directora es nivel 1).

**Solución.** 
```sql
WITH RECURSIVE o AS (
  SELECT id, nombre, 1 AS nivel FROM personal WHERE jefe_id IS NULL
  UNION ALL
  SELECT p.id, p.nombre, o.nivel + 1
  FROM personal p JOIN o ON p.jefe_id = o.id
  WHERE o.nivel < 10
)
SELECT nombre, nivel FROM o;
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

### Más a fondo
#### Leer un plan de PostgreSQL
```texto
Sort  (cost=812.3..815.1 rows=1120)  (actual time=9.2..9.3 rows=980 loops=1)
  ->  Hash Join  (cost=30.5..755.2 rows=1120)  (actual time=0.4..8.1 rows=980 loops=1)
        ->  Seq Scan on sesiones  (cost=0..690 rows=1120)  (actual time=0.1..6.9 rows=980)
              Filter: (fecha >= '2026-03-01')
              Rows Removed by Filter: 39020
        ->  Hash
              ->  Seq Scan on pacientes  (rows=1800)
```
Se lee **de adentro hacia afuera**, empezando por lo que tiene más sangría:
1. Recorre toda `sesiones` y descarta 39.020 de 40.000 filas. **Ahí está el problema**: lee 40 veces lo que necesita.
2. Carga `pacientes` en memoria y une (*Hash Join*).
3. Ordena.

Tres cosas que mirar siempre: qué paso consume más tiempo, *Rows Removed by Filter* muy grande, y si las filas **estimadas** se alejan mucho de las reales (estadísticas viejas: ejecuta `ANALYZE tabla`).

#### Tipos de unión que verás
- **Nested Loop**: por cada fila busca en la otra. Bueno con pocas filas y un índice.
- **Hash Join**: arma una tabla en memoria. Bueno con tablas medianas y grandes.
- **Merge Join**: las dos ordenadas por la clave, y las recorre a la par.

#### Índice compuesto y su orden
Un índice sobre `(paciente_id, fecha)` funciona como una guía telefónica ordenada por apellido y luego por nombre. Sirve para buscar por paciente, y por paciente más fecha. **No** sirve para buscar solo por fecha, igual que no puedes buscar solo por nombre en la guía. Pon primero la columna que filtras con `=`.

```sql
CREATE INDEX idx_pac_fecha ON sesiones(paciente_id, fecha);
EXPLAIN QUERY PLAN SELECT ktv FROM sesiones WHERE paciente_id = 3 AND fecha > '2026-03-01';
```
Cambia el filtro para que use solo `fecha` y ejecuta: vuelve el SCAN.

#### Índice que cubre
Si el índice contiene **todas** las columnas que pides, el motor ni toca la tabla. Lo verás como *Index Only Scan* o *COVERING INDEX*. Es otra razón para no usar `SELECT *`.

#### A veces el recorrido completo es lo correcto
Si vas a leer la mitad de la tabla, ir por el índice es más lento que leerla de corrido. El motor lo sabe y lo ignora. No es un error.

### Errores comunes
- **Optimizar sin medir.** Primero EXPLAIN ANALYZE, después cambios, y vuelve a medir.
- **Indexar todas las columnas.** Cada INSERT se vuelve más lento y el disco crece.
- **`WHERE LOWER(email) = 'x'` con índice en `email`.** La función lo anula. En PostgreSQL puedes crear el índice sobre `LOWER(email)`.
- **Ejecutar `EXPLAIN ANALYZE` sobre un DELETE.** ¡Sí lo ejecuta! Hazlo dentro de una transacción y luego ROLLBACK.
- **Comparar texto con número** (`WHERE codigo = 123` si es texto). La conversión puede anular el índice.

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

**Ejercicio.** Tienes un índice en `(sede, fecha)`. ¿Cuáles de estas consultas lo aprovechan bien? (a) `WHERE sede = 'Norte'`; (b) `WHERE fecha > '2026-01-01'`; (c) `WHERE sede = 'Norte' AND fecha > '2026-01-01'`.

**Solución.** La (a) y la (c). La (b) no, porque el índice está ordenado primero por sede. Para (b) harías otro índice sobre `fecha`.

**Ejercicio.** El plan dice *rows=10* estimadas y *rows=250000* reales. ¿Qué pasó y qué haces?

**Solución.** Las estadísticas de la tabla están viejas y el motor eligió un camino pensado para 10 filas (casi siempre un Nested Loop). Ejecuta `ANALYZE tabla` y vuelve a mirar el plan.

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

### Más a fondo
#### Los tipos de fecha
| Tipo | Guarda | Ejemplo |
|---|---|---|
| `DATE` | solo el día | 2026-03-10 |
| `TIME` | solo la hora | 14:30:00 |
| `TIMESTAMP` | día y hora, sin zona | 2026-03-10 14:30 |
| `TIMESTAMPTZ` | un instante exacto, con zona | 2026-03-10 14:30-05 |

Para eventos (una cita, un ingreso) usa `TIMESTAMPTZ`. Para fechas de calendario (nacimiento), `DATE`. Guardar un nacimiento con hora y zona puede correrlo un día.

Convertir UTC a hora de Colombia en PostgreSQL: `fecha_utc AT TIME ZONE 'America/Bogota'`. Colombia es UTC-5 todo el año, sin horario de verano, pero escribe el nombre de la zona y no "-5": si trabajas con otro país, el cambio de horario se maneja solo.

#### Mismo mes del año anterior
Dos formas. Con LAG de 12 filas, **solo si no falta ningún mes**. O con un self join, que es más seguro:

```sql
WITH m AS (
  SELECT DATE_TRUNC('month', fecha) AS mes, SUM(costo) AS total
  FROM sesiones GROUP BY 1)
SELECT a.mes, a.total, b.total AS hace_un_anio,
       ROUND(100.0 * (a.total - b.total) / b.total, 1) AS pct
FROM m a
LEFT JOIN m b ON b.mes = a.mes - INTERVAL '1 year';
```
¿Por qué comparar contra el año anterior y no contra el mes pasado? Porque diciembre siempre es distinto de noviembre. Comparar contra el mismo mes quita la **estacionalidad**.

#### Edad exacta
Restar años no basta: alguien nacido en diciembre todavía no cumple. En PostgreSQL, `EXTRACT(YEAR FROM AGE(nacimiento))`. En SQLite:

```sql
SELECT nombre, fecha_nacimiento,
       CAST(strftime('%Y', '2026-06-30') - strftime('%Y', fecha_nacimiento)
            - (strftime('%m-%d', '2026-06-30') < strftime('%m-%d', fecha_nacimiento)) AS INT) AS edad
FROM pacientes ORDER BY edad DESC LIMIT 6;
```
La comparación del final vale 1 si todavía no ha cumplido, y resta ese año.

#### Generar la serie de meses en cada motor
- PostgreSQL: `generate_series('2026-01-01'::date, '2026-12-01', '1 month')`
- SQL Server y SQLite: CTE recursiva, como viste hoy.
- En una empresa suele existir una **tabla de calendario** ya hecha, con festivos y semanas. Pregunta por ella antes de crear la tuya.

### Errores comunes
- **Fechas guardadas como texto en formato `10/03/2026`.** Se ordenan mal y nadie sabe si es marzo u octubre. Usa siempre `AAAA-MM-DD`.
- **Agrupar solo por mes, sin año.** Junta enero de 2025 con enero de 2026.
- **`BETWEEN` con hora.** El último día queda casi por fuera. Usa `>=` y `<` del día siguiente.
- **Comparar un mes a medias con uno completo.** Corta los dos en el mismo día.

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

**Ejercicio.** Muestra los días hábiles de la primera semana de junio de 2026 (del 1 al 5) en los que **no** hubo sesiones. Columna `dia`.

**Solución.** Serie de fechas y LEFT JOIN, y me quedo con los que no tienen pareja.
```sql
WITH RECURSIVE d AS (
  SELECT '2026-06-01' AS dia
  UNION ALL SELECT date(dia, '+1 day') FROM d WHERE dia < '2026-06-05'
)
SELECT d.dia FROM d
LEFT JOIN sesiones s ON s.fecha = d.dia
WHERE s.id IS NULL;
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

### Más a fondo
#### Refactorizar con seguridad, en 5 pasos
1. Guarda el resultado de la versión vieja (o déjala en una CTE).
2. Escribe la nueva.
3. Compara con `EXCEPT` en los **dos** sentidos, y compara también el número de filas, porque EXCEPT quita duplicados.
4. Mira el plan de las dos.
5. Anota en el README qué cambió, cuánto mejoró y por qué.

#### Qué escribir en el README
```markdown
## Reporte mensual: antes y después
| | Antes | Después |
|---|---|---|
| Líneas | 48 | 21 |
| Tiempo (EXPLAIN ANALYZE, mediana de 5) | 310 ms | 42 ms |
| Recorridos completos | 3 | 1 |

**Qué cambié.** Tres subconsultas que leían la misma tabla pasaron a una CTE.
**Por qué.** Cada una recorría `sesiones` completa.
**Cómo lo comprobé.** EXCEPT vacío en los dos sentidos y mismo número de filas.
```
Mide de verdad y pon **tus** números. Mide 5 veces y usa la mediana: la primera suele ser más lenta porque los datos aún no están en memoria.

#### Más diferencias con SQL Server
| PostgreSQL | SQL Server |
|---|---|
| `LIMIT 10 OFFSET 20` | `OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY` |
| `x::int` | `CAST(x AS INT)` |
| `f + INTERVAL '7 days'` | `DATEADD(day, 7, f)` |
| `STRING_AGG(x, ', ')` | igual, desde 2017 |
| `GREATEST(a, b)` | desde 2022; antes, CASE |
| `BOOLEAN` | `BIT` (0 y 1) |
| `ILIKE` | `LIKE` (según la configuración) |

### Errores comunes
- **Decir "ahora es más rápido" sin medir.** Pon el número y cómo lo tomaste.
- **Comparar solo el número de filas.** Pueden coincidir y tener valores distintos.
- **Hacer la consulta más corta pero ilegible.** Corto no es mejor si nadie la puede mantener.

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


## Examen de la semana 2

1. Los valores son 50, 40, 40, 30. ¿Qué da `RANK()` ordenando de mayor a menor?
   - a) 1, 2, 3, 4
   - b) 1, 1, 2, 3
   - c) 1, 2, 2, 3
   - d) 1, 2, 2, 4

2. ¿Por qué no puedes escribir `WHERE ROW_NUMBER() OVER (...) = 1`?
   - a) Porque falta PARTITION BY
   - b) Porque las ventanas se calculan después del WHERE
   - c) Porque WHERE no acepta números
   - d) Porque ROW_NUMBER solo va con GROUP BY

3. Calculas `LAG(ktv) OVER (ORDER BY fecha)` con varios pacientes en la tabla. ¿Qué está mal?
   - a) LAG necesita GROUP BY
   - b) Falta PARTITION BY: compara sesiones de pacientes distintos
   - c) Nada, está bien
   - d) LAG no acepta decimales

4. ¿Qué calcula `AVG(x) OVER (ORDER BY mes ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)`?
   - a) El promedio de los próximos dos meses
   - b) El promedio de todos los meses
   - c) El promedio de los dos meses anteriores, sin este
   - d) El promedio de este mes y los dos anteriores

5. Un tablero lee una vista materializada y muestra datos de ayer. ¿Por qué?
   - a) Porque las vistas siempre van un día atrás
   - b) Porque falta un índice
   - c) Porque guarda el resultado y no se ha refrescado
   - d) Porque la consulta tiene un error

6. ¿Cuáles son las dos partes de una CTE recursiva?
   - a) El SELECT y el HAVING
   - b) El índice y la clave
   - c) El caso base y el paso recursivo, unidos por UNION ALL
   - d) La vista y la tabla

7. ¿Qué diferencia hay entre EXPLAIN y EXPLAIN ANALYZE en PostgreSQL?
   - a) ANALYZE crea los índices que faltan
   - b) EXPLAIN la ejecuta y ANALYZE no
   - c) Son lo mismo
   - d) ANALYZE ejecuta la consulta y da tiempos reales

8. Hay un índice en `(paciente_id, fecha)`. ¿Qué filtro **no** lo aprovecha?
   - a) `WHERE paciente_id = 4 AND fecha > '2026-05-01'`
   - b) `WHERE fecha = '2026-05-01'`
   - c) `WHERE paciente_id = 4`
   - d) `WHERE paciente_id = 4 AND fecha = '2026-05-01'`

9. En una columna con fecha y hora, ¿cuál es la forma segura de filtrar marzo?
   - a) `LIKE '2026-03%'`
   - b) `= '2026-03'`
   - c) `BETWEEN '2026-03-01' AND '2026-03-31'`
   - d) `>= '2026-03-01' AND < '2026-04-01'`

10. Compruebas que dos consultas dan lo mismo con `A EXCEPT B` y sale vacío. ¿Ya terminaste?
   - a) Sí
   - b) No: hay que usar UNION
   - c) No: EXCEPT solo compara la primera columna
   - d) No: falta `B EXCEPT A` y comparar el número de filas

**Respuestas**

- 1d: RANK deja el hueco después del empate. DENSE_RANK daría 1, 2, 2, 3.
- 2b: Se numera en una CTE y se filtra afuera.
- 3b: La consulta corre sin error, y eso la hace peligrosa.
- 4d: Es una media móvil de 3 periodos.
- 5c: La vista normal se ejecuta cada vez; la materializada guarda una copia.
- 6c: El caso base arranca; el paso usa lo encontrado en la vuelta anterior.
- 7d: Por eso, cuidado con usarlo sobre un DELETE o un UPDATE.
- 8b: Está ordenado primero por paciente. Sin esa columna, no sirve.
- 9d: BETWEEN corta a las 00:00 del 31 y pierde casi todo ese día.
- 10d: Si B tiene filas de más, el primer EXCEPT no lo muestra, y EXCEPT además quita duplicados.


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

### Más a fondo
#### Tres distribuciones distintas que se confunden
1. **De la población**: todos los valores que existen. Casi nunca la ves completa.
2. **De tu muestra**: los datos que tienes. Se parece a la población.
3. **Muestral de la media**: lo que obtendrías si repitieras el estudio miles de veces y anotaras la media de cada uno. Es la que tiene forma de campana y la que da el error estándar.

El teorema central del límite habla de la **tercera**. No dice que tus datos se vuelvan normales por tener muchos.

#### ¿Cuántos datos son "suficientes"?
La regla de 30 es orientativa. Con datos casi simétricos, 15 bastan. Con datos muy asimétricos (costos hospitalarios, días de estancia) puedes necesitar 100 o más. Ante la duda, simula o usa la mediana.

#### Usar binomial y Poisson
```python
from scipy.stats import binom, poisson
# Binomial: el 15% de las sesiones se complica. En 20 sesiones...
print("P(exactamente 3):", round(binom.pmf(3, 20, .15), 3))
print("P(6 o más):      ", round(binom.sf(5, 20, .15), 3))   # sf(5) = P(X > 5)
# Poisson: 2 infecciones por mes en promedio. ¿Es raro ver 6?
print("P(6 o más en un mes):", round(poisson.sf(5, 2), 4))
```
El último número es cerca de 1.7%. Si en un mes aparecen 6 infecciones cuando el promedio es 2, difícilmente es casualidad: hay que investigar. Así se detecta un brote.

- Binomial: hay un número **fijo** de intentos y cada uno sale sí o no.
- Poisson: cuentas eventos en un periodo, sin un máximo claro.

#### Intervalo de confianza con pocos datos
El 1.96 viene de la normal. Con muestras pequeñas se usa la **t de Student**, que da intervalos más anchos: con 10 datos el número es 2.26. En la práctica:

```python
import numpy as np
from scipy import stats
ktv = np.array([1.25, 1.33, 1.34, 1.41, 1.18, 1.29, 1.52, 1.37, 1.30, 1.44])
ee = stats.sem(ktv)
print("media:", ktv.mean().round(3), " error estándar:", ee.round(3))
print("IC 95%:", np.round(stats.t.interval(.95, len(ktv)-1, ktv.mean(), ee), 3))
```

#### Bootstrap: un intervalo sin fórmulas
Sacas muchas muestras **de tu propia muestra**, con reemplazo, calculas la estadística en cada una y te quedas con los percentiles 2.5 y 97.5. Sirve para la mediana, un cociente o cualquier cosa que no tenga fórmula.

### Errores comunes
- **Mostrar barras de error sin decir qué son.** DE, EE o IC cambian por completo la lectura.
- **Usar el EE para que el gráfico se vea "más limpio".** Si quieres mostrar la variación entre pacientes, es la DE.
- **"Con n mayor a 30 los datos ya son normales".** Los datos no; la media muestral sí se acerca.
- **Dividir la DE entre n** en vez de entre la raíz de n. Para reducir el error a la mitad necesitas 4 veces más datos.

### Ejercicios

**Ejercicio.** Una muestra de 100 pacientes tiene media de presión 130 y DE de 15. Calcula a mano el error estándar y el IC del 95%.

**Solución.** EE = 15 / √100 = 1.5. IC = 130 ± 1.96 × 1.5 = **127.1 a 132.9**.

**Ejercicio.** En el ejemplo, cambia el tamaño de muestra de 50 a 200. ¿Qué pasa con el error estándar?

**Solución.** Baja a la mitad. El tamaño se multiplicó por 4 y el EE depende de √n: √4 = 2. **Para tener el doble de precisión necesitas 4 veces más datos.**

**Ejercicio.** Distingue: "La glucosa promedio es 110 ± 25" y "es 110 ± 2". ¿Cuál es DE y cuál EE?

**Solución.** ± 25 describe la variación entre personas: DE. ± 2 describe la precisión de la media: EE. Un artículo debe decir cuál usa.

**Ejercicio.** Completa la función `ic95(x)`: recibe una lista de números y devuelve una tupla `(bajo, alto)` con el IC del 95% de la media usando la t de Student.

**Solución.** 
```python
import numpy as np
from scipy import stats

def ic95(x):
    x = np.array(x)
    ee = stats.sem(x)                       # DE con ddof=1 entre raíz de n
    t = stats.t.ppf(.975, len(x) - 1)
    return (x.mean() - t * ee, x.mean() + t * ee)
```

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

### Más a fondo
#### Cómo se plantea, con palabras y con símbolos
Pregunta: *¿el filtro nuevo mejora el Kt/V?*
- H0: la media con el filtro nuevo es igual a la del actual.
- H1: es distinta (prueba de **dos colas**).

Usa una cola (H1: "es mayor") solo si lo decidiste **antes** y si un resultado en contra de verdad no te importa. En salud casi siempre te importa que empeore, así que son dos colas.

#### Alfa 0.05 es una costumbre
No hay nada mágico en 0.05. Lo propuso Ronald Fisher hace un siglo como guía cómoda. En genómica se usan límites mucho más estrictos, y en un estudio exploratorio se puede aceptar 0.10. Un p de 0.049 y uno de 0.051 cuentan prácticamente la misma historia: reporta el valor exacto y el intervalo, no solo "significativo".

#### Los supuestos y qué hacer con cada uno
| Supuesto | Cómo mirarlo | Si falla |
|---|---|---|
| Independencia | cómo se tomaron los datos | cambia el análisis (pareado, modelo mixto). Es el más grave |
| Normalidad | histograma, gráfico Q-Q | con más de 30 por grupo importa poco; si no, Mann-Whitney |
| Varianzas iguales | comparar las DE | usa Welch, que no lo exige |

No decidas solo con la prueba de Shapiro: con pocos datos no detecta nada y con muchos detecta diferencias sin importancia. Mira el gráfico.

#### Los tres t-test en código
```python
import numpy as np
from scipy import stats
rng = np.random.default_rng(5)
antes   = rng.normal(1.30, .12, 25)
despues = antes + rng.normal(.05, .06, 25)          # las mismas personas
print("Contra un valor fijo (1.2): p =", stats.ttest_1samp(antes, 1.2).pvalue.round(4))
print("Pareado (correcto):         p =", stats.ttest_rel(despues, antes).pvalue.round(4))
print("Independiente (mal usado):  p =", stats.ttest_ind(despues, antes, equal_var=False).pvalue.round(4))
```
Mismos datos, dos respuestas. El pareado compara a cada persona **consigo misma** y quita la variación entre personas, por eso ve el efecto. Usar la prueba equivocada te puede costar el hallazgo.

#### El intervalo dice más que el p
"La diferencia es 8 mmHg, IC 95% de 3 a 13" te da el tamaño, la precisión y la significancia (no incluye el 0) en una sola frase.

### Errores comunes
- **"p = 0.03 significa 3% de probabilidad de que sea azar".** No. Es la probabilidad de datos así **si** no hubiera efecto.
- **Tratar 5 mediciones del mismo paciente como 5 pacientes.** Rompe la independencia y el p sale falsamente pequeño.
- **Probar muchas cosas y reportar solo la que salió.** Se llama *p-hacking*.
- **Concluir "no hay efecto" con 8 pacientes.** Quizá no tenías datos para verlo.

### Ejercicios

**Ejercicio.** Mides Kt/V a 30 pacientes con el filtro A y, un mes después, a los mismos 30 con el filtro B. ¿Qué prueba usas y por qué?

**Solución.** Pareada. Son las mismas personas, así que cada una se compara consigo misma y se elimina la variación entre pacientes.

**Ejercicio.** Un informe dice: "p = 0.30, por lo tanto los tratamientos son iguales". ¿Qué está mal?

**Solución.** No encontrar diferencia no prueba igualdad. Puede ser que la muestra sea pequeña. Lo correcto: "no se encontró evidencia suficiente de diferencia", y mostrar el intervalo de confianza.

**Ejercicio.** Con 50.000 pacientes por grupo, la diferencia es de 0.4 mmHg y p < 0.001. ¿Recomiendas el tratamiento?

**Solución.** No por eso. Es estadísticamente significativo, pero 0.4 mmHg no tiene relevancia clínica. El valor p pequeño viene del tamaño de la muestra.

**Ejercicio.** Escribe `compara(a, b)`: recibe dos grupos de personas **distintas** y devuelve un diccionario con `dif` (media de a menos media de b), `p` (Welch) y `d` (d de Cohen, con la DE combinada como raíz del promedio de las dos varianzas).

**Solución.** 
```python
import numpy as np
from scipy import stats

def compara(a, b):
    a, b = np.array(a), np.array(b)
    dif = a.mean() - b.mean()
    de = np.sqrt((a.var(ddof=1) + b.var(ddof=1)) / 2)
    return {"dif": dif, "p": stats.ttest_ind(a, b, equal_var=False).pvalue, "d": dif / de}
```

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

### Más a fondo
#### Chi-cuadrado a mano, una vez en la vida
Sede Norte: 18 complicadas de 120. Centro: 34 de 120. Si la sede no influyera, las 52 complicaciones se repartirían igual: **26 y 26 esperadas**.

Para cada casilla: (observado - esperado)² / esperado.
- Complicadas: (18-26)²/26 + (34-26)²/26 = 2.46 + 2.46
- Sin complicación, esperadas 94 y 94: (102-94)²/94 + (86-94)²/94 = 0.68 + 0.68
- Suma: **6.28**. Con 1 grado de libertad, pasa el límite de 3.84, así que p < 0.05.

Grados de libertad = (filas - 1) × (columnas - 1). El programa te da p = 0.019 porque en tablas de 2×2 aplica una corrección que lo hace un poco más prudente.

#### Después de un chi-cuadrado, ¿qué tan fuerte es?
El p no lo dice. Usa la **diferencia de porcentajes** (15% contra 28%), el **riesgo relativo** (28.3 / 15 = 1.9 veces) o la V de Cramér (0 = nada, 1 = total).

#### ANOVA completo: prueba global, supuestos y Tukey
```python
import numpy as np
from scipy import stats
rng = np.random.default_rng(2)
g = {"Norte": rng.normal(1.30,.12,30), "Centro": rng.normal(1.33,.12,30), "Sur": rng.normal(1.45,.12,30)}
print("Levene (varianzas iguales):", stats.levene(*g.values()).pvalue.round(3))
print("ANOVA:                     ", stats.f_oneway(*g.values()).pvalue)
t = stats.tukey_hsd(*g.values()); n = list(g)
for i in range(3):
    for j in range(i+1, 3):
        print(f"{n[i]:>6} vs {n[j]:<6} dif {t.statistic[i,j]:+.3f}  p = {t.pvalue[i,j]:.4f}")
```
Tukey ya corrige por hacer varias comparaciones: no le apliques otra corrección encima.

#### Qué hace FDR
Ordenas los p de menor a mayor y a cada uno le pones un límite distinto: `(posición / total) × 0.05`. Aceptas hasta el último que quede por debajo de su límite. Resultado: de lo que llamas significativo, esperas como máximo un 5% de falsos. **Bonferroni** es más duro (divide 0.05 entre el número de pruebas): casi sin falsos, pero pierdes muchos genes reales. En genómica se usa FDR.

#### Mann-Whitney no compara medianas (exactamente)
Compara si los valores de un grupo tienden a ser mayores que los del otro. Se interpreta como diferencia de medianas solo si las dos distribuciones tienen la misma forma.

### Errores comunes
- **Chi-cuadrado con porcentajes.** Se hace con **conteos**. Con porcentajes el resultado no vale.
- **Contar varias veces a la misma persona** en la tabla.
- **Decir "el grupo C es mejor" solo con el ANOVA.** Falta Tukey.
- **Esperados menores a 5.** Usa Fisher (`stats.fisher_exact`).
- **Hacer Tukey cuando el ANOVA no salió significativo** y buscar hasta encontrar algo.

### Ejercicios

**Ejercicio.** Elige la prueba: (a) nivel de potasio en 3 dietas; (b) sexo y tipo de acceso vascular; (c) días de hospitalización, muy asimétrica, en 2 hospitales.

**Solución.** (a) ANOVA. (b) Chi-cuadrado. (c) Mann-Whitney.

**Ejercicio.** Una ANOVA da p = 0.002 con 4 grupos. ¿Puedes decir que el grupo 4 es mejor que el 1?

**Solución.** Todavía no. Solo sabes que al menos uno difiere. Falta la prueba de Tukey para saber cuáles.

**Ejercicio.** Pruebas 10.000 genes y ninguno tiene efecto real. Con p < 0.05, ¿cuántos saldrían "significativos"?

**Solución.** Unos 500 (5% de 10.000), todos falsos. Por eso DESeq2 reporta `padj`, el valor p ajustado.

**Ejercicio.** Escribe `bh(p)`: recibe una lista de valores p y devuelve cuántos son significativos con FDR al 5% (Benjamini-Hochberg).

**Solución.** 
```python
import numpy as np

def bh(p, q=0.05):
    p = np.sort(np.array(p))
    limites = np.arange(1, len(p) + 1) / len(p) * q
    cumplen = np.where(p <= limites)[0]
    return int(cumplen[-1] + 1) if len(cumplen) else 0
```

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

### Más a fondo
#### Por qué mirar antes de tiempo te engaña
Aquí **no hay ninguna diferencia** entre A y B. Se simulan 1.000 experimentos y se revisa el p cada día durante 20 días:

```python
import numpy as np
from scipy.stats import norm
rng = np.random.default_rng(0)
dias, por_dia, exps = 20, 50, 1000
a = rng.binomial(por_dia, .10, (exps, dias)).cumsum(1)
b = rng.binomial(por_dia, .10, (exps, dias)).cumsum(1)
n = por_dia * np.arange(1, dias + 1)
pc = (a + b) / (2 * n)
z = np.abs(a/n - b/n) / np.sqrt(2 * pc * (1 - pc) / n + 1e-12)
p = 2 * norm.sf(z)
print("Falsas victorias mirando solo al final:", (p[:, -1] < .05).mean())
print("Falsas victorias si paras al primer p < 0.05:", (p < .05).any(axis=1).mean())
```
Pasas de un 5% de falsas alarmas a cerca de un 20 o 30%. Si el negocio necesita mirar en el camino, existen métodos **secuenciales** que ajustan el límite; se eligen antes de empezar.

#### Hipótesis bien escrita
*"Si mostramos el costo del copago antes de agendar, la asistencia subirá de 70% a 75%, porque menos pacientes se sorprenden en la ventanilla."* Tiene **cambio, métrica, tamaño esperado y razón**.

#### Tres métricas distintas
- **Primaria**: una sola. Decide el experimento.
- **Secundarias**: ayudan a entender por qué.
- **De control** (*guardrails*): lo que no puede empeorar. Aquí, quejas y tiempo en ventanilla.

#### Revisión antes de creer el resultado
1. **¿Los grupos quedaron del tamaño planeado?** Si pediste 50/50 y salió 53/47 con miles de usuarios, algo se dañó en la asignación. Se llama *sample ratio mismatch* y anula la prueba.
2. **¿Duró semanas completas?** Lunes y domingo se comportan distinto.
3. **¿Efecto novedad?** La gente hace clic en lo nuevo; mira si el efecto baja con los días.
4. **¿Contaminación?** Si dos pacientes del grupo A y B se cuentan entre sí el mensaje, los grupos se mezclan. Entonces se asigna por sede o por turno.

#### Reportar el resultado
*"B subió la asistencia de 70.2% a 74.1%: +3.9 puntos (IC 95%: 1.1 a 6.7; p = 0.006). Las quejas no cambiaron. Recomiendo implementarlo."* Siempre en **puntos porcentuales** y con intervalo. "Subió 5.6%" confunde: ¿puntos o relativo?

#### Significativo no es lo mismo que relevante
Con 100.000 usuarios, una mejora de 0.1 puntos puede dar p = 0.01. Es **estadísticamente** significativa, pero quizá no paga el costo del cambio. Antes de empezar escribe cuál es la mejora mínima que haría que valga la pena, y al final compara el intervalo de confianza con ese número: si todo el intervalo queda por debajo, el resultado es significativo e **irrelevante**.

### Errores comunes
- **Parar cuando sale significativo.** Define la duración antes.
- **Medir 15 métricas y celebrar la única que mejoró.** Con 15, una sale por azar.
- **Asignar por fecha** (esta semana A, la próxima B). Los festivos y el clima se confunden con el efecto.
- **Analizar por clic lo que se asignó por persona.** Infla la muestra. La unidad que se asigna es la unidad que se analiza.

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

**Ejercicio.** Escribe `ab(xa, na, xb, nb)`: recibe éxitos y total de cada grupo, y devuelve `(dif, bajo, alto)`: la diferencia B menos A en **puntos porcentuales** con su IC del 95%.

**Solución.** 
```python
import math

def ab(xa, na, xb, nb):
    pa, pb = xa / na, xb / nb
    ee = math.sqrt(pa * (1 - pa) / na + pb * (1 - pb) / nb)
    d = pb - pa
    return (100 * d, 100 * (d - 1.96 * ee), 100 * (d + 1.96 * ee))
```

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

### Más a fondo
#### Controlar la confusión con una regresión
Datos simulados donde **el catéter no causa nada**: los pacientes más graves reciben catéter y también se infectan más.

```python
import numpy as np, pandas as pd
import statsmodels.formula.api as smf
rng = np.random.default_rng(4); n = 3000
grave = rng.binomial(1, .4, n)
cateter = rng.binomial(1, np.where(grave == 1, .7, .2))
infeccion = rng.binomial(1, np.where(grave == 1, .30, .08))
d = pd.DataFrame({"grave": grave, "cateter": cateter, "infeccion": infeccion})
print("Infección por grupo:\n", d.groupby("cateter").infeccion.mean().round(3), "\n")
solo = smf.logit("infeccion ~ cateter", d).fit(disp=0)
ajus = smf.logit("infeccion ~ cateter + grave", d).fit(disp=0)
print("OR del catéter, sin ajustar:       ", np.exp(solo.params["cateter"]).round(2))
print("OR del catéter, ajustado por gravedad:", np.exp(ajus.params["cateter"]).round(2))
```
Sin ajustar, el catéter parece duplicar el riesgo. Al comparar pacientes de la **misma gravedad**, el efecto queda cerca de 1, es decir, ninguno. (En la vida real el catéter sí aumenta infecciones; aquí se quitó a propósito para que veas el mecanismo.)

#### No ajustes por todo
- **Confusor**: causa las dos cosas. **Sí** se ajusta.
- **Mediador**: está en medio del camino (tratamiento, *baja la presión*, menos infartos). Si ajustas por la presión, borras el efecto que querías medir.
- **Colisionador**: es consecuencia de las dos. Ajustar por él **crea** una relación falsa. Ejemplo clásico: estudiar solo hospitalizados.

Antes de ajustar, dibuja con flechas qué causa qué. Ese dibujo se llama DAG.

#### Señales de que una asociación podría ser causal
Fuerza de la asociación, que se repita en otros estudios, que la causa ocurra **antes**, que a más dosis haya más efecto, y que exista un mecanismo biológico. Son los criterios de Bradford Hill. Ninguno prueba solo; juntos convencen.

#### Otros sesgos que debes nombrar
- **Supervivencia**: analizas solo a quienes siguieron en el programa.
- **Memoria**: los enfermos recuerdan mejor sus exposiciones que los sanos.
- **Tiempo inmortal**: contar como "tratado" el tiempo que el paciente tuvo que sobrevivir para llegar a tratarse.
- **Medición**: a un grupo le toman más exámenes y por eso le encuentran más cosas.

### Errores comunes
- **"Ajustamos por todo, así que es causal".** Solo ajustas por lo que mediste.
- **Escribir "produce", "reduce", "causa" en un estudio observacional.** Usa "se asocia con".
- **Mirar solo el total.** Revisa por subgrupos por si hay una paradoja de Simpson.
- **Comparar hospitales sin ajustar por gravedad.** El que recibe los casos difíciles siempre pierde.

### Ejercicios

**Ejercicio.** "Las personas que toman café tienen más cáncer de pulmón". ¿Cuál es el confusor probable y cómo lo controlas?

**Solución.** El tabaquismo: quienes fuman suelen tomar más café, y fumar causa cáncer de pulmón. Se controla comparando dentro de fumadores y dentro de no fumadores, o ajustando en una regresión.

**Ejercicio.** El hospital X tiene más mortalidad que el Y. Da dos explicaciones que no sean "X atiende peor".

**Solución.** X recibe pacientes más graves (es de referencia); X atiende población de mayor edad; X registra mejor las muertes; Y remite a los más graves.

**Ejercicio.** En datos de hemodiálisis, los pacientes con catéter tienen más infecciones que los de fístula. ¿Qué otras diferencias entre los grupos debes revisar?

**Solución.** Edad, diabetes, tiempo en diálisis, urgencia de inicio y estado nutricional. Suelen usar catéter quienes empiezan de urgencia o ya agotaron sus accesos.

**Ejercicio.** Estudias si un programa de ejercicio reduce hospitalizaciones. ¿Confusor, mediador o colisionador? (a) edad; (b) capacidad cardiovascular ganada con el ejercicio; (c) haber respondido la encuesta de seguimiento.

**Solución.** (a) **Confusor**: los más jóvenes hacen más ejercicio y se hospitalizan menos; se ajusta. (b) **Mediador**: es la vía por la que actúa; no se ajusta. (c) **Colisionador**: responden más quienes están sanos y quienes siguen en el programa; analizar solo a quienes respondieron sesga.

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

### Más a fondo
#### El informe completo en R, ejecutable
Este es el esqueleto que debes adaptar a tus datos. Corre aquí mismo:

```r
set.seed(123)
d <- data.frame(
  grupo = rep(c("control", "tratamiento"), each = 40),
  presion = c(rnorm(40, 140, 12), rnorm(40, 132, 12)))

# 1. Describir
aggregate(presion ~ grupo, d, function(x) c(n = length(x), media = mean(x), de = sd(x)))

# 2. Probar (Welch por defecto en R)
r <- t.test(presion ~ grupo, data = d)
r

# 3. Tamaño del efecto
de <- sqrt(mean(tapply(d$presion, d$grupo, var)))
cat("d de Cohen:", round(diff(rev(r$estimate)) / de, 2), "\n")

# 4. Ver
boxplot(presion ~ grupo, data = d, col = c("grey85", "#0a736e"), ylab = "Presión sistólica (mmHg)")
```

#### La frase final, por partes
*"La presión fue 8.6 mmHg menor con el tratamiento (IC 95%: 3.7 a 13.6; t de Welch, p < 0.001; d = 0.77). Es una diferencia entre mediana y grande, del tamaño que en la clínica se considera relevante."*
Busca cada uno de esos números en la salida de arriba. Es el mismo ejercicio que harás con tus datos.

#### Cómo reportar los valores p
- Con 2 o 3 decimales: `p = 0.031`.
- Muy pequeños: `p < 0.001`. Nunca `p = 0.000`.
- No escribas "casi significativo". Di el valor y el intervalo.

### Errores comunes
- **Pegar la salida de R completa en el informe.** Extrae los números y escribe una frase.
- **Reportar 7 decimales.** Dos bastan en casi todo.
- **No fijar la semilla** y que tus cifras cambien al volver a compilar.

### Ejercicios

**Ejercicio.** En R, escribe la función `ee(x)` que devuelva el error estándar de la media **ignorando los NA**. Ojo: el n también debe ignorarlos.

**Solución.** 
```r
ee <- function(x) {
  sd(x, na.rm = TRUE) / sqrt(sum(!is.na(x)))
}
```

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


## Examen de la semana 3

1. En 100 pacientes la DE es 20. ¿Cuál es el error estándar de la media?
   - a) 20
   - b) 4
   - c) 2
   - d) 0.2

2. Quieres reducir el error estándar a la mitad. ¿Cuántos datos necesitas?
   - a) 10 veces más
   - b) La mitad
   - c) 2 veces más
   - d) 4 veces más

3. Una unidad tiene en promedio 3 caídas por mes. ¿Qué distribución usas para saber si 8 es raro?
   - a) Normal
   - b) t de Student
   - c) Binomial
   - d) Poisson

4. ¿Qué significa p = 0.02?
   - a) Hay 2% de probabilidad de que H0 sea cierta
   - b) Si no hubiera diferencia, datos así o más extremos saldrían el 2% de las veces
   - c) El efecto es grande
   - d) Hay 98% de probabilidad de que el tratamiento funcione

5. Mides a las mismas 30 personas antes y después. ¿Qué prueba usas?
   - a) Chi-cuadrado
   - b) t pareada
   - c) t de Welch
   - d) ANOVA

6. Relación entre tipo de acceso (fístula, catéter, injerto) e infección (sí, no). ¿Qué prueba?
   - a) t de Welch
   - b) ANOVA
   - c) Correlación de Pearson
   - d) Chi-cuadrado de independencia

7. ANOVA con 5 grupos, p = 0.001. ¿Qué puedes afirmar?
   - a) Todos los grupos son distintos
   - b) El grupo con mayor media es significativamente mejor que todos
   - c) Ninguna diferencia es relevante
   - d) Al menos un grupo difiere de otro

8. ¿Por qué no debes parar una prueba A/B la primera vez que p < 0.05?
   - a) Porque p siempre baja con el tiempo
   - b) Porque el equipo de producto lo prohíbe
   - c) Porque el poder disminuye
   - d) Porque mirar muchas veces sube las falsas alarmas muy por encima del 5%

9. Los hospitales con más médicos tienen más muertes. ¿Cuál es la explicación más probable?
   - a) Los médicos causan muertes
   - b) Reciben pacientes más graves: la gravedad es un confusor
   - c) Es un sesgo de memoria
   - d) Es un error tipo II

10. ¿Por cuál variable **no** debes ajustar?
   - a) Por un mediador, si quieres el efecto total
   - b) Por la gravedad inicial
   - c) Por un confusor medido
   - d) Por la edad, si influye en las dos cosas

**Respuestas**

- 1c: 20 / √100 = 2.
- 2d: El error baja con la raíz de n: √4 = 2.
- 3d: Son conteos de eventos en un periodo, sin un número fijo de intentos.
- 4b: El valor p se calcula **suponiendo** que H0 es cierta. No habla del tamaño del efecto.
- 5b: Cada persona se compara consigo misma.
- 6d: Son dos variables categóricas.
- 7d: Para saber cuáles difieren se usa Tukey.
- 8d: Cada mirada es otra oportunidad de equivocarse.
- 9b: La gravedad influye en el número de médicos y en la mortalidad.
- 10a: El mediador es parte del camino del efecto: ajustarlo lo borra.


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

### Más a fondo
#### Tres tipos de método
```python
class Paciente:
    META_KTV = 1.2                          # atributo de clase: compartido por todos

    def __init__(self, nombre, peso_seco):
        self.nombre = nombre
        self._peso_seco = peso_seco         # el guion bajo dice: "uso interno"
        self.sesiones = []

    def agregar(self, ktv):                 # método de instancia: usa self
        if not 0 < ktv < 4:
            raise ValueError(f"Kt/V fuera de rango: {ktv}")
        self.sesiones.append(ktv)

    @property
    def cumple(self):                       # se usa sin paréntesis
        return bool(self.sesiones) and sum(self.sesiones)/len(self.sesiones) >= self.META_KTV

    @staticmethod
    def kg_a_libras(kg):                    # no necesita ningún paciente
        return kg * 2.20462

    @classmethod
    def desde_fila(cls, fila):              # otra forma de crear el objeto
        return cls(fila["nombre"], float(fila["peso"]))

p = Paciente.desde_fila({"nombre": "Ana", "peso": "68.5"})
for k in (1.31, 1.18, 1.27): p.agregar(k)
print(p.nombre, "cumple la meta:", p.cumple)
print(Paciente.kg_a_libras(10))
```

| Tipo | Primer argumento | Úsalo cuando |
|---|---|---|
| De instancia | `self` | necesita los datos del objeto |
| `@classmethod` | `cls` | es otra manera de crear objetos |
| `@staticmethod` | ninguno | es una utilidad relacionada con la clase |

#### Encapsular
La idea es que nadie cambie los datos por la puerta de atrás. En Python es un **acuerdo**, no un candado: `_peso_seco` se puede modificar desde afuera, pero el guion bajo avisa que no debes. El método `agregar` es la puerta correcta, porque valida antes de guardar.

#### Herencia, en corto
`class PacientePediatrico(Paciente):` hereda todo y solo escribes lo que cambia. Úsala poco. Regla: hereda solo si puedes decir "un X **es** un Y". Si dices "un X **tiene** un Y", guárdalo como atributo.

#### dataclass: menos código para guardar datos
```python
from dataclasses import dataclass
@dataclass
class Variante:
    cromosoma: str
    posicion: int
    ref: str
    alt: str
    def es_snv(self): return len(self.ref) == len(self.alt) == 1
v = Variante("chr17", 43044295, "G", "A")
print(v, v.es_snv())
```
Python escribe solo el `__init__`, la impresión bonita y la comparación.

#### Varios módulos en un proyecto
Si tienes `src/limpieza.py` con `def quitar_nulos(df)`, desde otro archivo de la misma carpeta escribes `from limpieza import quitar_nulos`. Evita `from limpieza import *`: no se sabe de dónde salió cada nombre.

#### Atributos internos: `_nombre`
Python no tiene atributos privados de verdad. Un guion bajo al inicio (`self._cache`) es un aviso entre programadores: *"esto es interno, no lo toques desde afuera"*. Lo que sí debe usarse desde afuera va sin guion, y ese es el **encapsulamiento**: puedes cambiar lo de adentro sin romper el código de los demás. Si un valor necesita control, usa `@property`:

```python
class Sesion:
    def __init__(self, ktv):
        self.ktv = ktv
    @property
    def ktv(self):
        return self._ktv
    @ktv.setter
    def ktv(self, v):
        if not 0 < v < 4:
            raise ValueError(f"Kt/V imposible: {v}")
        self._ktv = v

s = Sesion(1.4); print(s.ktv)
try:
    s.ktv = 14
except ValueError as e:
    print("Rechazado:", e)
```

### Errores comunes
- **Olvidar `self`** en la definición. El error dice *takes 0 positional arguments but 1 was given*.
- **Lista como valor por defecto**: `def __init__(self, sesiones=[])`. Esa lista se comparte entre **todos** los objetos. Usa `None` y créala adentro.
- **Llamar a tu archivo `pandas.py` o `random.py`.** Python importa el tuyo y todo se daña.
- **Una clase con un solo método además de `__init__`.** Probablemente era una función.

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

**Ejercicio.** Crea la clase `Sesion` con `peso_pre` y `peso_post`. Debe tener un método `kg()` que devuelva los kilos retirados con 1 decimal, y lanzar `ValueError` al crearla si `peso_post` es mayor que `peso_pre`.

**Solución.** 
```python
class Sesion:
    def __init__(self, peso_pre, peso_post):
        if peso_post > peso_pre:
            raise ValueError("El peso final no puede ser mayor que el inicial")
        self.peso_pre = peso_pre
        self.peso_post = peso_post

    def kg(self):
        return round(self.peso_pre - self.peso_post, 1)
```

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

### Más a fondo
#### Con datos reales de la unidad
```python
import pandas as pd
ses = pd.read_csv("sesiones.csv", parse_dates=["fecha"])
maq = pd.read_csv("maquinas.csv")
df = ses.merge(maq, left_on="maquina_id", right_on="id", how="left",
               suffixes=("", "_maq"), validate="many_to_one", indicator=True)
print(df["_merge"].value_counts(), "\n")          # ¿quedó alguna sin pareja?

resumen = (df.assign(kg=df.peso_pre - df.peso_post, mes=df.fecha.dt.to_period("M"))
             .groupby(["sede", "mes"], as_index=False)
             .agg(sesiones=("id", "count"), ktv=("ktv", "mean"),
                  complicadas=("complicacion", "count"), kg_max=("kg", "max")))
print(resumen.round({"ktv": 2, "kg_max": 1}).head(6), "\n")
print(resumen.pivot_table(index="mes", columns="sede", values="ktv").round(2))
```
Fíjate en el **encadenado**: cada línea es un paso, sin variables intermedias. Y en `agg(nombre=("columna", "función"))`, que deja los nombres limpios.

#### transform: la ventana de pandas
`groupby().agg()` aplasta. `groupby().transform()` devuelve un valor **por cada fila**, como `OVER (PARTITION BY ...)`:

```python
import pandas as pd
ses = pd.read_csv("sesiones.csv", parse_dates=["fecha"]).sort_values(["paciente_id", "fecha"])
g = ses.groupby("paciente_id")
ses["prom_pac"] = g["ktv"].transform("mean").round(3)
ses["puesto"]   = g["ktv"].rank(ascending=False, method="first")
ses["media3"]   = g["peso_pre"].transform(lambda s: s.rolling(3).mean()).round(2)
print(ses[["paciente_id", "fecha", "ktv", "prom_pac", "puesto", "peso_pre", "media3"]].head(6))
```

#### El índice, sin misterio
El índice es la etiqueta de cada fila. `set_index("id")` convierte una columna en etiqueta y permite `df.loc[5]`. `reset_index()` la devuelve a columna: úsalo después de un groupby si quieres seguir trabajando normal.
- `loc`: por etiqueta. `iloc`: por posición.

Después de filtrar, el índice queda con huecos (0, 3, 7). Al juntar dos tablas con `pd.concat([a, b], axis=1)`, pandas alinea por índice: si no coinciden, salen NaN. `reset_index(drop=True)` lo arregla.

#### Tipos que ahorran memoria
Una columna de texto con pocos valores (sede, sexo) pasa a `astype("category")` y ocupa hasta 10 veces menos. Con archivos grandes, lee solo lo que usas: `pd.read_csv(f, usecols=[...])`.

### Errores comunes
- **`SettingWithCopyWarning`.** Modificaste un pedazo de otra tabla. Usa `df = df[filtro].copy()` y después modifica.
- **`and` / `or` entre columnas.** Se usa `&` y `|`, y cada condición entre paréntesis.
- **Merge que multiplica filas en silencio.** Pon `validate=` y compara `len()` antes y después.
- **`groupby` descarta los NaN de la clave.** Para verlos: `groupby("eps_id", dropna=False)`.
- **Claves de distinto tipo** (`"5"` y `5`). El merge sale vacío o da error. Mira `dtypes`.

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

**Ejercicio.** Con `sesiones.csv`, crea la función `resumen(df)` que devuelva una tabla con **una fila por paciente** y las columnas `paciente_id`, `n` (sesiones), `ktv_prom` (2 decimales) y `pct_comp` (porcentaje de sesiones con complicación, 1 decimal), ordenada por `pct_comp` de mayor a menor.

**Solución.** 
```python
import pandas as pd

def resumen(df):
    r = (df.groupby("paciente_id", as_index=False)
           .agg(n=("id", "count"), ktv_prom=("ktv", "mean"), comp=("complicacion", "count")))
    r["ktv_prom"] = r["ktv_prom"].round(2)
    r["pct_comp"] = (100 * r["comp"] / r["n"]).round(1)
    return r.drop(columns="comp").sort_values("pct_comp", ascending=False)

print(resumen(pd.read_csv("sesiones.csv")).head())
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

### Más a fondo
#### El ciclo completo del entorno
```powershell
python -m venv .venv                      # crear (una vez)
.venv\Scripts\Activate.ps1                # activar (cada vez que abres la terminal)
pip install pandas pytest                 # instalar
pip freeze > requirements.txt             # anotar versiones
deactivate                                # salir
```
Otra persona lo recrea con `pip install -r requirements.txt`. Si PowerShell dice *la ejecución de scripts está deshabilitada*, ejecuta una vez `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. La carpeta `.venv` **no** se sube a Git: se recrea.

#### Leer la salida de pytest
```texto
tests/test_gc.py ..F                                             [100%]
=========================== FAILURES ===========================
______________________ test_cadena_vacia _______________________
    def test_cadena_vacia():
>       assert porcentaje_gc("") == 0
E       ZeroDivisionError: division by zero
src/gc.py:3: ZeroDivisionError
=================== 1 failed, 2 passed in 0.04s ===================
```
Cada punto es una prueba que pasó; `F` una que falló. La línea con `>` es donde falló y la que empieza por `E` dice por qué. Aquí la prueba encontró un error real: la función no contempla la secuencia vacía.

#### Probar varios casos sin repetir código
```python
import pytest
from gc_util import porcentaje_gc

@pytest.mark.parametrize("adn, esperado", [
    ("GGCC", 100), ("ATAT", 0), ("ACGT", 50), ("", 0), ("gc", 100),
])
def test_gc(adn, esperado):
    assert porcentaje_gc(adn) == esperado

def test_rechaza_letras_raras():
    with pytest.raises(ValueError):
        porcentaje_gc("HOLA")
```

#### Qué vale la pena probar
- Lo normal, lo vacío, lo de un solo elemento, el cero, los nulos, los duplicados y lo que debe fallar.
- Un error que ya te pasó: escribe la prueba primero, mira que falle, y luego arréglalo. Nunca vuelve.
- No pruebes que pandas suma bien. Prueba **tu** lógica.

#### Anotaciones de tipo
`def porcentaje_gc(adn: str) -> float:` Python **no** las obliga: si pasas un número, no se queja por eso. Sirven para que quien lee entienda, para que el editor te ayude a completar, y para que herramientas como `mypy` avisen antes de ejecutar. Una lista de números es `list[float]`; algo que puede faltar, `str | None`.

#### PEP 8 más allá de los nombres
Dos líneas en blanco entre funciones, imports arriba (primero Python, luego librerías, luego lo tuyo), espacios alrededor de `=`, líneas de menos de 100 caracteres. `ruff check .` encuentra problemas y `ruff format .` acomoda el formato solo.

### Errores comunes
- **Instalar librerías sin activar el entorno.** Quedan en el Python general. Fíjate en que la terminal muestre `(.venv)`.
- **pytest no encuentra tus pruebas.** El archivo debe llamarse `test_algo.py` y la función `test_algo`.
- **Comparar decimales con `==`.** `0.1 + 0.2 == 0.3` es False. Usa `pytest.approx(0.3)`.
- **Atrapar todo con `except:`** vacío. Esconde errores reales. Atrapa el tipo exacto.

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

**Ejercicio.** Escribe `limpiar_ciudad(t)`: quita espacios de los extremos, deja la primera letra de cada palabra en mayúscula, y devuelve `None` si el texto está vacío, es solo espacios o es `None`.

**Solución.** 
```python
def limpiar_ciudad(t: str | None) -> str | None:
    if t is None or not t.strip():
        return None
    return t.strip().title()
```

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

### Más a fondo
#### Funciones propias, ejecutables aquí
```r
rango_normal <- function(x, minimo = 1.2, maximo = 2.0) {
  if (!is.numeric(x)) stop("x debe ser numérico")
  ifelse(is.na(x), "sin dato",
         ifelse(x < minimo, "bajo", ifelse(x > maximo, "alto", "normal")))
}
rango_normal(c(1.1, 1.35, NA, 2.4))
rango_normal(c(1.1, 1.35), minimo = 1.0)   # cambio un valor por defecto
```

#### De un for a map
Las dos hacen lo mismo. La segunda no necesita crear la lista vacía ni llevar un contador:

```r
library(purrr)
muestras <- list(a = c(5, 7, 9), b = c(1, NA, 3), c = c(10, 10, 40))

medias <- numeric(length(muestras))           # con for
for (i in seq_along(muestras)) medias[i] <- mean(muestras[[i]], na.rm = TRUE)
print(medias)

map_dbl(muestras, \(x) mean(x, na.rm = TRUE)) # con map
map_chr(muestras, \(x) if (anyNA(x)) "tiene NA" else "completa")
map2_dbl(muestras, c(1, 2, 3), \(x, peso) sum(x, na.rm = TRUE) * peso)
```
`\(x)` es la forma corta de `function(x)`. `map2` recorre dos listas a la vez, y `pmap` las que quieras.

#### group_modify: una tabla por grupo
Cuando la función de cada grupo devuelve **una tabla** y no un número:

```r
library(dplyr)
iris |>
  group_by(Species) |>
  group_modify(\(d, clave) {
    m <- lm(Petal.Length ~ Sepal.Length, data = d)
    tibble(pendiente = coef(m)[2], r2 = summary(m)$r.squared)
  })

iris |>
  mutate(across(where(is.numeric), \(x) round((x - mean(x)) / sd(x), 2)),
         tamano = case_when(Petal.Length > 1 ~ "grande", Petal.Length < -1 ~ "pequeño",
                            .default = "medio")) |>
  count(Species, tamano)
```

#### Encontrar el elemento que falla dentro de un map
Un `map` sobre 200 archivos se detiene en el primero malo. `possibly` pone un valor cuando falla y sigue; `safely` guarda el resultado **y** el error de cada uno:

```r
library(purrr)
entradas <- list(ok = "10", malo = "doce", bien = "7")
f <- \(x) { n <- suppressWarnings(as.numeric(x)); if (is.na(n)) stop("no es número: ", x); n }
map_dbl(entradas, possibly(f, otherwise = NA))
r <- map(entradas, safely(f))
keep(r, \(z) !is.null(z$error)) |> names()      # ¿cuál falló?
```
Para mirar por dentro, pon `browser()` en tu función: R se detiene ahí y puedes revisar las variables. Después de un error, `traceback()` muestra el camino.

### Errores comunes
- **`map_dbl` cuando la función devuelve texto o NULL.** Error: *Result must be length 1*. Prueba antes con un solo elemento: `f(lista[[1]])`.
- **`lista[1]` en vez de `lista[[1]]`.** Uno devuelve una lista de un elemento; dos corchetes, el contenido.
- **`mean(columna)` con el nombre como argumento.** Dentro de dplyr, usa `{{ columna }}`.
- **`map_df` y `map_dfr`** aparecen en tutoriales viejos. Siguen funcionando, pero hoy se usa `map() |> list_rbind()`.
- **`T` y `F` en vez de `TRUE` y `FALSE`.** `T` se puede sobrescribir.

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

**Ejercicio.** Escribe la función `cv(x)` (coeficiente de variación: DE entre media, por 100, ignorando los NA). Luego guarda en `res` el resultado de aplicarla con `map_dbl` a las 4 columnas numéricas de `iris`.

**Solución.** 
```r
library(purrr)

cv <- function(x) {
  sd(x, na.rm = TRUE) / mean(x, na.rm = TRUE) * 100
}

res <- map_dbl(iris[1:4], cv)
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

### Más a fondo
#### Las tres zonas de Git
```texto
carpeta de trabajo  --git add-->  preparación  --git commit-->  historial  --git push-->  GitHub
```
`git status` te dice en qué zona está cada cambio. Cuando no sepas qué hacer, empieza por ahí: además te sugiere el comando.

- `git diff`: lo que cambié y **no** he preparado.
- `git diff --staged`: lo que va a entrar en el próximo commit. Míralo siempre antes de confirmar.
- `git diff main..mi-rama`: diferencias entre ramas.

#### Investigar como detective
| Pregunta | Comando |
|---|---|
| ¿Quién cambió esta línea y cuándo? | `git blame archivo.py` |
| ¿Cuándo apareció este texto? | `git log -S "texto"` |
| ¿Qué cambió en ese commit? | `git show <id>` |
| ¿Cómo era el archivo antes? | `git show <id>:archivo.py` |
| Ayer funcionaba y hoy no | `git bisect` |

#### Ramas, de la creación al borrado
```bash
git switch main && git pull          # parto de lo último
git switch -c arregla-nulos          # creo y me cambio
# ...trabajo, git add, git commit...
git push -u origin arregla-nulos     # subo y abro el Pull Request
git switch main && git pull          # después de unirlo
git branch -d arregla-nulos          # borro la local (-d no deja si falta unir)
```
`git checkout` hace lo mismo que `switch` y `restore` juntos. Lo verás en tutoriales viejos.

#### Qué se revisa en un Pull Request
¿Hace lo que dice el título? ¿Se entiende sin explicación? ¿Hay pruebas? ¿Se coló una clave o un archivo de datos? Un buen PR es **pequeño**: 200 líneas se revisan bien; 2.000 se aprueban sin leer.

#### La red de seguridad
`git reflog` guarda todos los movimientos de los últimos 90 días, incluso lo que "borraste" con un `reset --hard`. Buscas el id anterior y `git switch -c rescate <id>`. Solo no rescata lo que nunca confirmaste con commit.

`git stash` guarda cambios a medias para cambiarte de rama, y `git stash pop` los trae de vuelta.

### Errores comunes
- **"Agrego un `.gitignore` y listo".** No afecta archivos que **ya** estaban en Git. Primero `git rm --cached archivo`.
- **Borrar la clave en un commit nuevo.** Sigue en el historial. Lo primero es **anularla** en el servicio.
- **`git push --force` en una rama compartida.** Borras el trabajo de otros. Si es indispensable en tu rama, `--force-with-lease`.
- **Mensajes como "cambios" o "arreglo".** Escribe qué hace: "corrige promedio cuando hay nulos".
- **Quedar en *detached HEAD*.** Miraste un commit viejo. Vuelve con `git switch main`.

### Ejercicios

**Ejercicio.** Subiste por error una clave de API en un commit y ya hiciste push. ¿Qué haces **primero**?

**Solución.** Primero **anula la clave** en el servicio y genera otra. Borrarla del repositorio no basta: queda en el historial y hay programas que buscan claves en GitHub en minutos. Después la quitas del código, la pones en `.env` y agregas `.env` al `.gitignore`.

**Ejercicio.** ¿`revert` o `reset`? El commit malo ya está en `main` y tu compañero ya lo descargó.

**Solución.** `git revert`. Crea un commit nuevo que anula el anterior y no cambia la historia que tu compañero ya tiene.

**Ejercicio.** Hiciste 3 commits en `main` y debían ir en una rama. Todavía no has hecho push. ¿Cómo lo arreglas?

**Solución.** `git branch mi-rama` crea la rama con los 3 commits. Luego, todavía en `main`, `git reset --hard origin/main` la devuelve a como está en GitHub. Al final `git switch mi-rama`: ahí están tus commits. Antes, revisa con `git status` que no tengas cambios sin confirmar, porque `--hard` los borra.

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

### Más a fondo
#### Rutas, la base de todo
- **Absoluta**: empieza por `/`. `/home/samuel/proyecto/datos.csv` funciona desde cualquier parte.
- **Relativa**: parte de donde estás. `datos.csv`, `../otro/`.
- `.` es aquí, `..` la carpeta de arriba, `~` tu carpeta personal, `cd -` la anterior.

Con **Tab** se completa el nombre solo. Úsalo siempre: evita errores de escritura.

#### Archivos y carpetas
```bash
mkdir -p proyecto/{datos,src,resultados}   # crea las tres de una vez
cp datos.csv copia.csv                     # copiar archivo
cp -r src/ respaldo/                       # copiar carpeta
mv viejo.txt nuevo.txt                     # renombrar (también mueve)
rm -i archivo.txt                          # pregunta antes de borrar
cat notas.txt                              # mostrar completo (solo si es corto)
less grande.vcf                            # ver por páginas; q para salir, / para buscar
tail -f registro.log                       # seguir un archivo mientras crece
```

#### Permisos en 1 minuto
`ls -l` muestra algo como `-rwxr-x---`. Son tres grupos de tres letras: **dueño, grupo, otros**. `r` leer (4), `w` escribir (2), `x` ejecutar (1). Se suman: `chmod 750` es 7 (4+2+1) para el dueño, 5 (4+1) para el grupo, 0 para los demás. `chmod +x script.sh` solo agrega ejecutar.

#### Tu primer script, completo
```bash
#!/usr/bin/env bash
set -euo pipefail                 # se detiene ante cualquier error
carpeta="${1:?Uso: ./contar.sh carpeta}"
for f in "$carpeta"/*.fastq.gz; do
  n=$(( $(zcat "$f" | wc -l) / 4 ))
  echo -e "$(basename "$f")\t$n"
done > conteos.tsv
echo "Listo: conteos.tsv"
```
Se guarda como `contar.sh`, luego `chmod +x contar.sh` y `./contar.sh datos`. Tres detalles que separan un script serio de uno frágil:
- `set -euo pipefail`: sin eso, si un paso falla, el script sigue con datos dañados.
- Comillas en `"$f"`: sin ellas, un nombre con espacios se parte en dos.
- `$1` es el primer argumento.

#### awk y sed, lo mínimo útil
```bash
awk -F'\t' '$3 > 30 {print $1, $3}' tabla.tsv      # filas donde la columna 3 pasa de 30
awk -F'\t' '{s += $2} END {print s/NR}' tabla.tsv  # promedio de la columna 2
sed 's/chr//' variantes.bed > sin_chr.bed          # quitar un prefijo
```

#### Trabajos largos
`nohup ./pipeline.sh > salida.log 2>&1 &` sigue corriendo aunque cierres la terminal. `2>&1` manda también los errores al registro. `top` o `htop` muestran qué consume memoria, y `df -h` cuánto disco queda.

### Errores comunes
- **Permission denied al ejecutar.** Falta `chmod +x`, o el `./` delante.
- **`\r: command not found`.** El script se guardó con saltos de línea de Windows. `sed -i 's/\r$//' script.sh`.
- **Espacios alrededor de `=`.** `n = 5` falla; en bash se escribe `n=5`.
- **Leer y escribir el mismo archivo**: `sort datos.txt > datos.txt` lo deja vacío.
- **Trabajar en `/mnt/c/`.** Va muy lento. Copia a tu carpeta de Linux.

### Ejercicios

**Ejercicio.** Escribe un comando que cuente cuántas líneas de `log.txt` contienen "ERROR", sin importar mayúsculas.

**Solución.** `grep -ic "error" log.txt`. La `-i` ignora mayúsculas y la `-c` cuenta.

**Ejercicio.** Un FASTQ tiene 4.000.000 de líneas. ¿Cuántas lecturas son?

**Solución.** 1.000.000. Cada lectura ocupa 4 líneas: identificador, secuencia, `+` y calidad.

**Ejercicio.** ¿Por qué en `sort | uniq -c` va primero `sort`?

**Solución.** `uniq` solo junta líneas repetidas que están seguidas. Sin ordenar antes, el conteo sale mal.

**Ejercicio.** ¿Qué permisos da `chmod 640 informe.csv` y por qué es buena opción para datos de pacientes?

**Solución.** Dueño lee y escribe (4+2), el grupo solo lee (4), los demás nada (0). Es buena opción porque el equipo consulta sin poder dañar el archivo, y nadie más lo ve.

**Ejercicio.** Escribe un comando que muestre los 5 valores más repetidos de la columna 3 de `tabla.tsv` (separada por tabuladores).

**Solución.** `cut -f3 tabla.tsv | sort | uniq -c | sort -rn | head -5`. El segundo `sort -rn` ordena por el conteo, de mayor a menor.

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


## Examen de la semana 4

1. ¿Para qué sirve `self`?
   - a) Marca el método como privado
   - b) Es el objeto concreto sobre el que se llama el método
   - c) Es una palabra reservada de Python obligatoria
   - d) Crea una copia del objeto

2. `def __init__(self, notas=[])` es peligroso porque...
   - a) las listas no se pueden usar en clases
   - b) Python da error al crear el objeto
   - c) la lista queda vacía para siempre
   - d) todos los objetos comparten la misma lista

3. ¿Qué usas en pandas para agregar a cada fila el promedio de su grupo?
   - a) `groupby().agg("mean")`
   - b) `melt`
   - c) `pivot_table`
   - d) `groupby().transform("mean")`

4. Después de un merge pasas de 1.000 a 1.350 filas. ¿Causa más probable?
   - a) Hay nulos en la clave
   - b) Los tipos de dato no coinciden
   - c) El merge fue `inner`
   - d) La clave se repite en la tabla de la derecha

5. ¿Qué **no** debe subirse a Git?
   - a) `requirements.txt`
   - b) `README.md`
   - c) La carpeta `tests`
   - d) La carpeta `.venv`

6. ¿Cómo se comparan dos decimales en una prueba?
   - a) Con `==`
   - b) Convirtiéndolos a texto
   - c) Con `pytest.approx`
   - d) Con `is`

7. ¿Qué devuelve `map_dbl(lista, mean)`?
   - a) Una tabla
   - b) Un solo número
   - c) Una lista
   - d) Un vector de números, uno por elemento

8. Un `map` sobre 300 archivos falla en uno y no sabes cuál. ¿Qué usas?
   - a) `case_when`
   - b) `across`
   - c) `safely` o `possibly`
   - d) `group_modify`

9. El commit malo ya está publicado en `main`. ¿Qué usas?
   - a) `git reset --hard` y push forzado
   - b) `git stash`
   - c) `git rebase`
   - d) `git revert`

10. ¿Qué hace `set -euo pipefail` al inicio de un script?
   - a) Lo ejecuta más rápido
   - b) Lo detiene si algo falla o si usas una variable que no existe
   - c) Guarda un registro de la salida
   - d) Le da permisos de administrador

**Respuestas**

- 1b: Python lo pasa solo. Podría llamarse de otra forma, pero nadie lo hace.
- 2d: El valor por defecto se crea una sola vez. Usa `None` y crea la lista dentro.
- 3d: `agg` deja una fila por grupo; `transform` conserva todas.
- 4d: `validate="many_to_one"` te lo habría avisado.
- 5d: El entorno se recrea con `requirements.txt`.
- 6c: Los decimales tienen error de redondeo: `0.1 + 0.2` no es exactamente `0.3`.
- 7d: El sufijo dice el tipo: `dbl` números, `chr` texto.
- 8c: Guardan el error de cada elemento y dejan seguir con los demás.
- 9d: `revert` crea un commit que lo anula, sin cambiarle la historia a nadie.
- 10b: Sin eso, el script sigue con datos incompletos y no te enteras.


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

### Más a fondo
#### Las vistas de Power BI Desktop
A la izquierda están los iconos: **Informe** (donde diseñas), **Tabla** (ves las filas ya cargadas), **Modelo** (relaciones) y **Consulta DAX** (para probar fórmulas). Power Query se abre aparte, con *Inicio, Transformar datos*. Instálalo gratis desde Microsoft Store: así se actualiza solo. Solo existe para Windows.

#### Conectores: qué cambia en cada uno
| Origen | Detalle que importa |
|---|---|
| CSV | revisa la codificación: si ves "MonterÃ­a", elige *65001 Unicode (UTF-8)* |
| Excel | conéctate a una **tabla** con nombre, no a la hoja: la hoja trae filas vacías y títulos |
| SQL Server, PostgreSQL | puedes elegir tablas o pegar tu consulta |
| Web | lee tablas de una página o el resultado de una API |
| Carpeta | junta todos los archivos iguales |

#### Columna condicional y columna personalizada
La **condicional** se arma con menús: si `ktv` es menor que 1.2, "bajo"; si no, "cumple". La **personalizada** se escribe en M y permite cuentas:

```m
= Table.AddColumn(Previo, "kg", each [peso_pre] - [peso_post], type number)
```
Una trampa conocida: en la condicional, los nulos dan error al comparar. Pon la primera regla como *es igual a null*, "sin dato".

#### Errores y nulos no son lo mismo
- **null**: no hay dato.
- **Error**: Power Query no pudo convertir ("N/A" a número).

Cambia los errores por null con *Reemplazar errores*, pero antes **cuéntalos**: *Vista, Calidad de columnas* muestra el porcentaje de válidos, errores y vacíos. Por defecto revisa solo las primeras 1.000 filas; abajo a la izquierda se cambia a todo el conjunto.

#### Combinar: los seis tipos de unión
Son los de SQL más dos muy útiles: **anti izquierda** (los de la primera que no tienen pareja) y **anti derecha**. Una anti izquierda es la forma rápida de encontrar códigos que no existen en el catálogo.

#### Que la consulta sea rápida: plegado
Cuando la fuente es una base de datos, Power Query intenta traducir tus pasos a **una sola consulta SQL** que ejecuta el servidor. Se llama *query folding* (plegado). Clic derecho en un paso, *Ver consulta nativa*: si está activo, se pliega. Pon primero los pasos que se pliegan (filtrar, quitar columnas) y al final los que no.

### Errores comunes
- **"No se encontró la columna..."** al actualizar. Alguien cambió un encabezado en el archivo. Por eso conviene quitar columnas eligiendo **las que conservas**.
- **Fechas que se leen como mes/día.** *Cambiar tipo, Usando la configuración regional*, Español (Colombia).
- **Decimales mil veces más grandes.** El archivo usa punto y tu equipo espera coma. Mismo arreglo.
- **Hacer la limpieza en Excel antes de cargar.** El mes siguiente tienes que repetirla a mano.

### Ejercicios

**Ejercicio.** Tienes 12 archivos de Excel, uno por mes, con las mismas columnas. ¿Anexar o combinar?

**Solución.** Anexar: es el mismo tipo de fila, solo que en más archivos. Mejor aún: conectar la **carpeta** completa, y cuando llegue el mes 13 se suma solo.

**Ejercicio.** Los valores de Kt/V aparecen como 135, 142, 128 en vez de 1.35, 1.42, 1.28. ¿Qué pasó?

**Solución.** Es la configuración regional: el archivo usa punto decimal y Power BI esperaba coma. Se corrige con *Cambiar tipo, Usar configuración regional, Inglés (Estados Unidos)*.

**Ejercicio.** ¿Por qué conviene renombrar los pasos aplicados?

**Solución.** Porque "Filas filtradas3" no dice nada en tres meses. "Quita sesiones sin Kt/V" sí.

**Ejercicio.** Quieres la lista de sesiones cuyo `paciente_id` no existe en la tabla de pacientes. ¿Qué operación de Power Query usas?

**Solución.** *Combinar consultas* con el tipo **anti izquierda**: sesiones a la izquierda, pacientes a la derecha. Devuelve solo las sesiones sin pareja.

**Ejercicio.** Una consulta a SQL Server tardaba 10 segundos. Agregaste una columna personalizada como segundo paso y ahora tarda 4 minutos. ¿Qué pasó?

**Solución.** Ese paso rompió el plegado: desde ahí Power Query descarga todas las filas y hace el trabajo en tu equipo. Mueve la columna al final, después de filtrar, o calcúlala en la consulta SQL.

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

### Más a fondo
#### Diseñar la estrella de la unidad renal
```texto
             Calendario (Date)
                  |1
                  |*
Pacientes 1 --- * SESIONES * --- 1 Maquinas
                  |*
                  |1
              Personal
```
Y la EPS, ¿dónde va? Tiene dos caminos:
- **Copo de nieve**: EPS conectada a Pacientes. Una relación más.
- **Estrella pura**: traes `eps` y `regimen` a la tabla Pacientes con un *Combinar* en Power Query.

En BI se prefiere la segunda. Repetir "Contributivo" en 18 filas no cuesta nada y el usuario encuentra todo en una sola tabla. Eso es **desnormalizar**. En una base de datos operativa se hace lo contrario, para no tener que corregir el mismo dato en mil lugares.

#### Grano: la decisión más importante
El **grano** dice qué es una fila de la tabla de hechos. "Una fila es una sesión de un paciente". Escríbelo. Si después mezclas filas que son sesiones con filas que son totales del mes, todos los números salen mal.

#### Cardinalidad y dirección, en la ventana de relación
- **Uno a varios**: la clave de la dimensión debe ser única. Si Power BI crea *varios a varios* solo, hay repetidos en tu dimensión. Arréglalos, no lo aceptes.
- **Dirección única**: el filtro va de la dimensión a los hechos.
- **Ambas**: solo en casos contados, como una tabla puente. Hace más lento el modelo y puede dar caminos ambiguos.

#### Dos fechas en la misma tabla
Si `sesiones` tuviera `fecha_cita` y `fecha_atencion`, las dos se relacionan con Calendario, pero solo una puede estar **activa** (línea continua). La otra queda punteada y la usas en una medida:

```dax
Citas por fecha de solicitud =
CALCULATE([Citas], USERELATIONSHIP(citas[fecha_solicitud], Calendario[Date]))
```

#### Claves sustitutas
En los almacenes de datos, cada dimensión tiene un número propio (1, 2, 3...) que no significa nada. Si la clínica cambia el código de una sede, tu histórico no se rompe.

### Errores comunes
- **Relacionar dos tablas de hechos entre sí.** Cada una se conecta con las dimensiones que comparten.
- **Una sola tabla gigante con todo.** Funciona en pequeño y después no puedes calcular bien porcentajes ni fechas.
- **Fecha con hora en los hechos y sin hora en el calendario.** No coinciden y todo sale en blanco. Deja la fecha sin hora.
- **Dejar la jerarquía de fechas automática.** Crea una tabla oculta por cada columna de fecha. Desactívala en *Opciones, Carga de datos* y usa tu calendario.

### Ejercicios

**Ejercicio.** Clasifica en hechos o dimensión: ventas, productos, vendedores, devoluciones, sedes, citas.

**Solución.** **Hechos**: ventas, devoluciones, citas (cosas que ocurren). **Dimensiones**: productos, vendedores, sedes.

**Ejercicio.** Filtras por ciudad y el total de costos no cambia. ¿Qué revisas primero?

**Solución.** Que exista la relación entre la dimensión (pacientes) y los hechos (sesiones), que esté activa, y que la columna ciudad del filtro venga de la dimensión correcta.

**Ejercicio.** En papel, dibuja la estrella de la unidad renal: hechos y 4 dimensiones con sus claves.

**Solución.** Centro: **sesiones** (paciente_id, maquina_id, personal_id, fecha, y medidas como ktv y costo). Alrededor: **pacientes**, **maquinas**, **personal**, **calendario**. La tabla `eps` cuelga de pacientes: puedes combinarla dentro de pacientes en Power Query para conservar la estrella.

**Ejercicio.** Tienes `Ventas` (una fila por producto vendido) y `Metas` (una fila por sede y mes). ¿Cómo comparas ventas contra metas?

**Solución.** Las dos son tablas de hechos con **distinto grano**. No se relacionan entre sí. Las dos se conectan con Sede y con Calendario, y comparas las medidas `[Ventas]` y `[Meta]` a nivel de mes y sede. A nivel de día, la meta no existe.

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

### Más a fondo
#### Contexto de fila y contexto de filtro
Es lo que más confunde y lo que más preguntan.

- **Contexto de fila**: "estoy parado en esta fila". Existe en columnas calculadas y dentro de las funciones que terminan en X (`SUMX`, `AVERAGEX`, `FILTER`). Por eso ahí puedes escribir `sesiones[peso_pre] - sesiones[peso_post]`.
- **Contexto de filtro**: "estas son las filas visibles". Lo crean los segmentadores, los ejes y la página.

Una medida **no** tiene contexto de fila. Si escribes `Kg = sesiones[peso_pre] - sesiones[peso_post]` como medida, da error: ¿de cuál de las 244 filas? Por eso necesitas `SUMX`, que recorre una por una.

#### Un ejemplo con números
| sesión | kg | costo por kg | total |
|---|---|---|---|
| 1 | 2 | 100 | 200 |
| 2 | 3 | 200 | 600 |

- `SUMX(t, t[kg] * t[costo])` = 200 + 600 = **800**. Correcto.
- `SUM(t[kg]) * SUM(t[costo])` = 5 × 300 = **1500**. Mal: multiplicó totales.

#### Todas las funciones de conteo
| Función | Cuenta |
|---|---|
| `COUNTROWS(tabla)` | filas |
| `COUNT(col)` | valores no vacíos (números, fechas y texto) |
| `COUNTBLANK(col)` | vacíos |
| `DISTINCTCOUNT(col)` | distintos (el vacío cuenta como uno) |

Ese último detalle te descuadra: usa `DISTINCTCOUNTNOBLANK` si no quieres contar el vacío.

#### SWITCH en vez de IF anidados
```dax
Semaforo KtV =
SWITCH( TRUE(),
    ISBLANK([KtV Promedio]), "Sin dato",
    [KtV Promedio] < 1.2,    "Bajo",
    [KtV Promedio] < 1.4,    "Cumple",
    "Óptimo"
)
```
Se evalúa en orden y se queda con la primera condición verdadera.

#### Formato
Selecciona la medida y, en *Herramientas de medición*, elige porcentaje, moneda o decimales. **No** uses `FORMAT()` para eso: convierte el número en texto, y deja de poder ordenarse o graficarse. Resérvalo para títulos.

### Errores comunes
- **Columna calculada para un porcentaje.** Al promediar filas, da mal. Usa medida.
- **`a / b` directo.** Muestra *Infinity* cuando b es 0. Usa `DIVIDE`.
- **Escribir `SUM([Medida])`.** SUM recibe una columna, no una medida.
- **Nombrar igual una medida y una columna.** Escribe siempre `tabla[columna]` y `[Medida]`, sin tabla. Así se distinguen de un vistazo.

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

**Ejercicio.** Una tabla de compras tiene `cantidad` y `precio`. Escribe la medida del gasto total y explica por qué `SUM(cantidad) * SUM(precio)` está mal.

**Solución.** `Gasto = SUMX(compras, compras[cantidad] * compras[precio])`. La otra versión suma todas las cantidades, suma todos los precios y multiplica esos totales, lo que mezcla el precio de un producto con la cantidad de otro.

**Ejercicio.** El total de una matriz por sede muestra 95 pacientes, pero Norte tiene 60 y Centro 50. ¿Está mal?

**Solución.** No. Es un `DISTINCTCOUNT`: 15 pacientes fueron a las dos sedes. En el total cada uno cuenta una sola vez. El total no es la suma de las filas, es la medida calculada **sin** el filtro de sede.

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

### Más a fondo
#### CALCULATE en cámara lenta
En la fila "Norte" de una matriz, `CALCULATE([Sesiones], maquinas[modelo] = "HD-200")`:
1. Toma el contexto actual: sede = Norte.
2. Agrega el nuevo: modelo = HD-200. Es otra columna, así que se **suman**.
3. Calcula `[Sesiones]` con los dos.

Con `CALCULATE([Sesiones], maquinas[sede] = "Centro")` en la fila Norte, el filtro es sobre la **misma** columna: lo reemplaza. Muestra Centro en todas las filas.

Si quieres que se **crucen** en vez de reemplazarse, usa `KEEPFILTERS(maquinas[sede] = "Centro")`: en la fila Norte da vacío.

#### ¿Cuándo hace falta FILTER?
`columna = valor` basta para casi todo. Necesitas `FILTER` cuando la condición usa una **medida** o compara dos columnas:

```dax
Pacientes con KtV bajo =
COUNTROWS( FILTER( VALUES(pacientes[id]), [KtV Promedio] < 1.2 ) )
```
Se lee: de la lista de pacientes visibles, quédate con los que tienen promedio menor a 1.2 y cuéntalos. Recorre `VALUES(...)` y no la tabla completa: es mucho más rápido.

#### La familia que quita filtros
| Función | Quita |
|---|---|
| `REMOVEFILTERS(tabla)` o `ALL(tabla)` | todos los filtros de la tabla |
| `REMOVEFILTERS(tabla[col])` | solo los de esa columna |
| `ALLEXCEPT(tabla, tabla[col])` | todos menos esa |
| `ALLSELECTED(tabla)` | los del visual, pero respeta los segmentadores |

#### Transición de contexto
Cuando usas una **medida** dentro de un iterador, DAX convierte la fila actual en filtro, sin que lo escribas. Por eso `AVERAGEX(VALUES(pacientes[id]), [Costo])` da el costo promedio **por paciente**: para cada paciente filtra sus sesiones, calcula y promedia. Es una de las preguntas difíciles del PL-300.

#### Porcentaje dentro del grupo
```dax
% dentro de la sede =
DIVIDE( [Sesiones],
        CALCULATE([Sesiones], REMOVEFILTERS(maquinas[modelo])) )
```
Quito solo el modelo y conservo la sede, así cada sede suma 100%.

### Errores comunes
- **`FILTER(sesiones, ...)` sobre la tabla completa** cuando bastaba una condición simple. Lento y con resultados raros.
- **Dos condiciones de columnas distintas unidas con `||`.** Antes daba error; hoy funciona entre columnas de la misma tabla. Entre tablas distintas necesitas FILTER.
- **Porcentajes que suman más de 100%.** Usaste `ALLSELECTED` donde era `REMOVEFILTERS`, o al revés. Decide cuál es tu 100%.
- **`CALCULATE([Sesiones])` sin filtros en una medida.** No cambia nada.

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

**Ejercicio.** Escribe la medida "Costo promedio por paciente" con `AVERAGEX`.

**Solución.** `Costo por Paciente = AVERAGEX( VALUES(sesiones[paciente_id]), [Costo] )`, donde `[Costo] = SUM(sesiones[costo])`. También sirve `DIVIDE([Costo], [Pacientes])`, que da lo mismo y es más fácil de leer.

**Ejercicio.** Tienes sede y modelo en las filas de una matriz. Quieres que cada **modelo** muestre su porcentaje sobre el total general, sin importar la sede. ¿Qué pones en el denominador?

**Solución.** `CALCULATE([Sesiones], REMOVEFILTERS(maquinas))`: quita los filtros de sede y de modelo a la vez, porque los dos están en la tabla maquinas.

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

### Más a fondo
#### Cuatro familias de preguntas
- **Comparación**: barras. Horizontales si los nombres son largos o hay más de 6; verticales (columnas) si el eje es tiempo con pocos periodos.
- **Tendencia**: líneas. Máximo 4 o 5; con más, resalta una y deja el resto en gris.
- **Composición**: barras apiladas al 100%. Ojo: solo la primera serie (la que toca el eje) se compara bien.
- **Distribución**: histograma o cajas. El promedio solo esconde lo importante.

#### Tarjetas con sentido
Una tarjeta necesita tres cosas: **valor, comparación y señal**. En *Formato, Valor de la etiqueta, fx* asignas el color con una medida:

```dax
Color KtV = IF([KtV Promedio] >= 1.2, "#0A736E", "#B3261E")
```
Agrega siempre un símbolo o un texto además del color, por ejemplo ▲ 2 pts.

#### Jerarquías: bajar al detalle
Una **jerarquía** es Año, Trimestre, Mes, Día. Con las flechas del visual el usuario baja de nivel (*drill down*) sin que hagas cuatro gráficos. Creas una arrastrando un campo sobre otro en el panel de datos.

#### Página de detalle (obtener detalles)
El usuario hace clic derecho en la barra "Norte" y salta a una página con las sesiones de Norte. Se arma así: creas la página, pones el campo `sede` en *Obtener detalles* y listo. Power BI agrega un botón para volver. Así la página principal queda limpia.

#### Información sobre herramientas (tooltip)
Al pasar el cursor, puedes mostrar un **mini informe**. Creas una página, en *Información de la página* activas *Permitir uso como información sobre herramientas*, y en el visual la eliges. Un gráfico de tendencia dentro del tooltip impresiona y no ocupa espacio.

#### Accesibilidad que sí se nota
- Contraste texto y fondo de al menos 4.5 a 1.
- Texto alternativo en cada visual (*Formato, General*).
- Orden de tabulación (*Vista, Panel de selección*).
- Azul y naranja se distinguen casi siempre; rojo y verde, no.

### Errores comunes
- **Dos ejes Y en un gráfico.** El lector ve cruces que no existen. Mejor dos gráficos alineados.
- **Eje cortado en barras.** Exagera. En líneas sí se permite, si lo dices.
- **Todos los segmentadores posibles.** Más de 3 o 4 asustan. Los demás van al panel de filtros.
- **Etiquetas en cada punto.** Marca solo el último, el máximo o el que importa.

### Ejercicios

**Ejercicio.** Tu jefe pide "una torta con los costos de las 14 sedes". ¿Qué propones y cómo lo justificas?

**Solución.** Barras horizontales ordenadas de mayor a menor. Con 14 porciones nadie distingue cuál es mayor; en barras se ve de inmediato.

**Ejercicio.** Un gráfico muestra 97% y 98% de cumplimiento, y una barra se ve el doble de alta. ¿Qué está mal?

**Solución.** El eje no empieza en cero (probablemente empieza en 96%). Exagera una diferencia de 1 punto.

**Ejercicio.** ¿Qué gráfico usas para: (a) sesiones por mes; (b) peso ganado contra caída de presión; (c) los 5 tipos de complicación más frecuentes?

**Solución.** (a) líneas, (b) dispersión, (c) barras horizontales ordenadas.

**Ejercicio.** El gerente quiere ver las 40 sedes de un vistazo y saber cuáles van mal. ¿Qué diseñas?

**Solución.** Barras horizontales ordenadas con línea de meta, y color solo en las que están por debajo. Si son demasiadas, muestra las 10 peores y deja el resto en una tabla con formato condicional. Con clic en una sede, una página de detalle.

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

### Más a fondo
#### Traducir estadística a lenguaje normal
| Resultado | En el tablero |
|---|---|
| p < 0.001 | "Diferencia clara, no se explica por el azar" |
| IC 95%: 3 a 13 | "Entre 3 y 13 mmHg menos" |
| p = 0.40 | "Con estos datos no se ve diferencia" |
| OR = 2.1 | "Cerca del doble de posibilidades" (y aclara que es *odds*) |

Los datos técnicos van en una nota pequeña o en el tooltip. No los borres: quien sí sabe, los busca.

#### Qué revisar antes de tomar la captura
- El título dice la conclusión y no tiene siglas sin explicar.
- Los números de las tarjetas coinciden con los de tu análisis en R. Compruébalo uno por uno.
- Fuente de los datos, fecha y tu nombre abajo.
- Se ve bien al 100% y en una pantalla de portátil.

#### Exportar
*Archivo, Exportar, Exportar a PDF* para el documento, y una captura PNG para el README. Sube también el `.pbix` si pesa poco y los datos se pueden publicar. Quien no tenga Power BI verá la captura: que se entienda sola.

### Errores comunes
- **Pasar todos los gráficos de R al tablero.** Elige los que cambian una decisión.
- **Título con el nombre de la prueba** ("ANOVA de un factor"). Al público le importa el resultado.
- **Usar "significativo"** sin explicar. En la calle significa "importante", y no es lo mismo.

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


## Examen de la semana 5

1. Tienes `sesiones_enero.csv` y `sesiones_febrero.csv` con las mismas columnas. ¿Qué operación usas?
   - a) Anular dinamización
   - b) Columna condicional
   - c) Combinar consultas
   - d) Anexar consultas

2. ¿Qué es el plegado de consultas?
   - a) Ocultar pasos en el panel
   - b) Comprimir el archivo .pbix
   - c) Unir dos consultas en una
   - d) Power Query traduce los pasos a una consulta que ejecuta el servidor

3. ¿Cuál es una tabla de hechos?
   - a) Pacientes
   - b) Calendario
   - c) Sedes
   - d) Sesiones de diálisis

4. Power BI creó una relación varios a varios entre `sesiones` y `maquinas`. ¿Qué revisas?
   - a) Si falta una medida
   - b) Si `maquinas[id]` tiene valores repetidos
   - c) Si el calendario está marcado
   - d) Si el informe está publicado

5. ¿Qué debe ser medida y no columna calculada?
   - a) El rango de edad para un segmentador
   - b) El trimestre de una fecha
   - c) El porcentaje de sesiones complicadas
   - d) La categoría de peso del paciente

6. `cantidad` = 2, 3 y `precio` = 10, 20. ¿Qué da `SUMX(t, t[cantidad]*t[precio])`?
   - a) 150
   - b) 80
   - c) 75
   - d) 50

7. En la fila "Norte", ¿qué muestra `CALCULATE([Sesiones], maquinas[sede] = "Centro")`?
   - a) Las de Norte
   - b) Las sesiones de Centro
   - c) Vacío
   - d) Las de Norte más las de Centro

8. El usuario elige 3 sedes y los porcentajes deben sumar 100% entre esas 3. ¿Qué usas?
   - a) `ALLEXCEPT`
   - b) `KEEPFILTERS`
   - c) `REMOVEFILTERS`
   - d) `ALLSELECTED`

9. Quieres mostrar cómo se reparten los días de hospitalización de 2.000 pacientes. ¿Qué gráfico?
   - a) Torta
   - b) Histograma
   - c) Tarjeta con el promedio
   - d) Líneas

10. ¿Cómo haces que el usuario pase de una barra a una página con el detalle de esa barra?
   - a) Con un segmentador
   - b) Con una jerarquía
   - c) Con una medida rápida
   - d) Con obtener detalles (drill through)

**Respuestas**

- 1d: Anexar pone una tabla debajo de otra, como UNION ALL.
- 2d: Si se rompe, todas las filas viajan a tu equipo y se vuelve lento.
- 3d: Los hechos son eventos que se cuentan o suman; las demás los describen.
- 4b: La clave de la dimensión debe ser única.
- 5c: Los porcentajes se calculan al momento, según los filtros.
- 6b: 2×10 + 3×20 = 80. Multiplicar las sumas daría 5×30 = 150.
- 7b: El filtro es sobre la misma columna, así que reemplaza al de la fila.
- 8d: Respeta la selección del usuario e ignora solo los filtros del visual.
- 9b: Es una pregunta de distribución. El promedio esconde a los que duraron 60 días.
- 10d: La jerarquía baja de nivel dentro del mismo visual; obtener detalles lleva a otra página.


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

### Más a fondo
#### Todas salen de la misma idea
`CALCULATE(medida, función que devuelve otro grupo de fechas)`. Cambias solo la función:

| Quiero | Función |
|---|---|
| Acumulado del año | `DATESYTD(Calendario[Date])` |
| Acumulado del trimestre, del mes | `DATESQTD`, `DATESMTD` |
| Mes anterior completo | `PREVIOUSMONTH(Calendario[Date])` |
| Año anterior completo | `PREVIOUSYEAR(Calendario[Date])` |
| Mismo periodo del año pasado | `SAMEPERIODLASTYEAR(Calendario[Date])` |
| Mover N periodos | `DATEADD(Calendario[Date], -3, MONTH)` |
| Últimos 90 días | `DATESINPERIOD(Calendario[Date], MAX(Calendario[Date]), -90, DAY)` |

`TOTALYTD([Costo], fechas)` es un atajo de `CALCULATE([Costo], DATESYTD(fechas))`.

#### DATEADD y PREVIOUSMONTH no son iguales
Si el usuario filtra del 1 al 10 de junio, `DATEADD(..., -1, MONTH)` da del 1 al 10 de mayo: comparación justa. `PREVIOUSMONTH` da **todo** mayo. Con el mes en curso, eso muestra una caída que no existe.

#### Acumulado del año anterior
Las funciones se pueden poner una dentro de otra:
```dax
Costo Acum Año Ant =
CALCULATE( [Costo Acumulado], SAMEPERIODLASTYEAR(Calendario[Date]) )

Crecimiento Acum % =
VAR act = [Costo Acumulado]
VAR ant = [Costo Acum Año Ant]
RETURN DIVIDE(act - ant, ant)
```

#### Media móvil de 3 meses
```dax
KtV Movil 3M =
CALCULATE( [KtV Promedio],
    DATESINPERIOD(Calendario[Date], MAX(Calendario[Date]), -3, MONTH) )
```

#### Que no se dibuje el futuro
El calendario llega hasta diciembre y el acumulado dibuja una línea plana hasta allá. Se corta así:
```dax
Costo Acum Limpio =
VAR ultima = CALCULATE(MAX(sesiones[fecha]), REMOVEFILTERS())
RETURN IF( MIN(Calendario[Date]) <= ultima, [Costo Acumulado] )
```

#### Año fiscal
Si el año de la empresa termina el 30 de junio: `DATESYTD(Calendario[Date], "06-30")`.

### Errores comunes
- **Poner en el eje la fecha de los hechos.** Usa siempre la del calendario.
- **Calendario con huecos o que no cubre años completos.** Las funciones de tiempo fallan o dan vacío.
- **Meses en orden alfabético** (abr, ago, dic). *Ordenar por columna*, Mes Nro.
- **Comparar contra un año que no está en los datos.** Sale en blanco y está bien: no lo cambies por 0.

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

**Ejercicio.** Escribe la medida "Sesiones de los últimos 30 días", contando desde la última fecha visible.

**Solución.** `Ses 30d = CALCULATE([Sesiones], DATESINPERIOD(Calendario[Date], MAX(Calendario[Date]), -30, DAY))`

**Ejercicio.** El usuario ve el 12 de julio. `[Mes Anterior]` hecho con `PREVIOUSMONTH` muestra 40 y julio lleva 15. ¿Cómo haces la comparación justa?

**Solución.** Con `DATEADD(Calendario[Date], -1, MONTH)` y limitando a los días ya transcurridos: compara del 1 al 12 de junio contra del 1 al 12 de julio.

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

### Más a fondo
#### Roles del área de trabajo
| Rol | Puede |
|---|---|
| Administrador | todo, incluso borrar el área y manejar permisos |
| Miembro | publicar, editar, agregar personas con rol igual o menor |
| Colaborador | crear y editar contenido, sin manejar personas |
| Visor | solo ver. Es el único al que se le aplica RLS |

#### Publicar, paso a paso
1. En Desktop, *Inicio, Publicar*, y eliges el área.
2. En el Servicio aparecen dos cosas: el **informe** y su **modelo semántico**.
3. En el modelo, *Configuración*: credenciales de la fuente, puerta de enlace y horario.
4. Revisa el **historial de actualización**: ahí están los errores.
5. Crea la **aplicación** para los usuarios finales.

Al publicar de nuevo con el mismo nombre se reemplaza, y los usuarios conservan el mismo enlace.

#### Informe y panel no son lo mismo
| | Informe | Panel |
|---|---|---|
| Páginas | varias | una |
| Origen | un modelo | varios |
| Filtros | sí | no |
| Alertas por valor | no | sí, en tarjetas |
| Se crea en | Desktop o Servicio | solo Servicio |

#### Límites de actualización
Pro: 8 veces al día. Premium o Fabric: 48. Una fuente en la nube (SQL de Azure, SharePoint en línea) **no** necesita puerta de enlace. Un Excel en tu disco, sí, y el computador debe estar encendido. Truco práctico: guarda el Excel en **OneDrive o SharePoint** y te evitas la puerta.

La puerta de enlace tiene dos modos: **estándar** (para todo el equipo, en un servidor siempre encendido) y **personal** (solo para ti).

#### Actualización incremental
Con millones de filas no tiene sentido recargar 5 años cada mañana. Se define: guarda 5 años, actualiza solo los últimos 10 días. Usa los parámetros `RangeStart` y `RangeEnd` de Power Query.

#### Compartir, de menor a mayor alcance
Enlace directo a una persona, área de trabajo para el equipo, **aplicación** para el público general. *Publicar en la web* lo hace visible para **cualquiera en internet**: jamás con datos de pacientes.

### Errores comunes
- **Compartir con acceso al área a quien solo consulta.** Dale la aplicación o el rol de visor.
- **Cambiaste tu contraseña y el informe dejó de actualizarse.** Actualiza las credenciales del modelo.
- **Editar en el Servicio y también en Desktop.** Al publicar pierdes lo editado en la web.
- **Suponer que se actualiza solo.** Hasta que configures el horario, no lo hace.

### Ejercicios

**Ejercicio.** Tu informe lee un Excel de tu computador. El lunes el gerente ve datos viejos. ¿Por qué y qué opciones tienes?

**Solución.** El Servicio no alcanza un archivo local. Opciones: poner el Excel en OneDrive o SharePoint (se actualiza sin puerta de enlace), o instalar una puerta de enlace.

**Ejercicio.** ¿Qué rol le das a: (a) quien solo consulta; (b) un compañero que edita informes; (c) quien administra permisos?

**Solución.** (a) visor, o mejor acceso por la aplicación; (b) colaborador; (c) administrador. Siempre el mínimo necesario.

**Ejercicio.** El informe lee una base PostgreSQL en un servidor de la clínica y falla cada noche con "no se puede conectar a la puerta de enlace". ¿Qué revisas, en orden?

**Solución.** (1) Que el equipo de la puerta esté encendido y con internet. (2) Que el servicio de la puerta esté corriendo. (3) Que la fuente esté agregada a esa puerta con credenciales vigentes. (4) Que desde ese equipo se llegue al servidor de la base.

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

### Más a fondo
#### El modelo dinámico completo
```texto
usuarios (correo, id_persona)
   |1
   |*
permisos (id_persona, sede)      <- una fila por persona y sede
   |*
   |1
sedes (sede)
   |1
   |*
maquinas ... sesiones
```
El filtro va en la tabla `permisos` (`[correo] = USERPRINCIPALNAME()`) y tiene que viajar hasta `sesiones`. Entre `permisos` y `sedes` el filtro va contra la dirección normal, así que se marca *ambas direcciones* con la casilla **Aplicar filtro de seguridad en ambas direcciones**. La otra opción es la de la lección, con `IN CALCULATETABLE`, que evita esa relación.

#### Probarlo de verdad
1. En Desktop: *Ver como*, marca **Otro usuario**, escribe un correo de tu tabla, y marca también el rol. Si olvidas marcar el rol, no pasa nada.
2. En el Servicio: modelo, *Seguridad*, tres puntos, *Probar como rol*.
3. Prueba tres casos: alguien con una sede, alguien con dos, y **alguien que no está en la tabla**. Este último debe ver el informe vacío, nunca completo.

#### Lo que RLS no protege
- **Totales que delatan.** Si hay una tarjeta con el promedio nacional calculado en otra tabla sin filtro, se sigue viendo.
- **Exportaciones.** Quien puede ver una fila puede exportarla y enviarla.
- **Columnas sensibles.** La cédula se quita del modelo, o se protege con OLS.
- **Copias del .pbix.** Quien tenga el archivo tiene todos los datos. El archivo nunca se envía por correo.

#### Datos personales en Colombia
La Ley 1581 de 2012 trata los datos de salud como **sensibles**: piden autorización expresa, uso solo para la finalidad informada y medidas de seguridad. Regla práctica para tableros: si no necesitas nombre ni cédula para decidir, no los cargues. Un código interno basta.

### Errores comunes
- **Probar con tu propio usuario.** Eres administrador: lo ves todo y crees que falló.
- **Roles que se suman.** Si una persona está en Norte y en Centro, ve **las dos**. Los roles amplían, no restringen entre sí.
- **`USERNAME()` en vez de `USERPRINCIPALNAME()`.** En Desktop devuelve `EQUIPO\usuario` y no coincide con el correo.
- **Mayúsculas y espacios en la tabla de correos.** Un espacio al final deja a la persona sin datos.

### Ejercicios

**Ejercicio.** Un coordinador que es *miembro* del área de trabajo dice que ve todas las sedes. ¿Está dañado el RLS?

**Solución.** No. RLS no limita a los miembros. Debe pasar a visor, o consultar el informe por la aplicación.

**Ejercicio.** Una persona cubre dos sedes. ¿Cómo lo resuelves en la forma dinámica?

**Solución.** Con dos filas en `permisos`: el mismo correo con cada sede. El filtro con `IN` ya lo soporta.

**Ejercicio.** El gerente nacional debe ver todas las sedes. ¿Cómo lo resuelves sin crear 40 filas en `permisos`?

**Solución.** Un segundo rol "Nacional" sin filtro, asignado solo a esa persona. O una columna `ve_todo` en usuarios y la condición `ve_todo = TRUE || sede IN (...)`. La primera es más fácil de revisar en una auditoría.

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

### Más a fondo
#### Mapa de temas por área
**Preparar los datos**
- Conectar a fuentes, credenciales, parámetros, Importar o DirectQuery.
- Calidad, distribución y perfil de columnas. Nulos, errores, tipos.
- Anexar, combinar, dinamizar y anular dinamización, columnas nuevas.

**Modelar**
- Estrella, cardinalidad, dirección, dimensiones con varios roles (`USERELATIONSHIP`).
- Medidas, CALCULATE, tiempo, iteradores, tablas calculadas, grupos de cálculo.
- Rendimiento: quitar columnas, reducir cardinalidad, analizador.

**Visualizar**
- Elegir visual, formato condicional, marcadores, página de detalle, tooltips.
- Sincronizar segmentadores, diseño para móvil, accesibilidad.
- Analizar: líneas de tendencia y previsión, grupos, valores atípicos, visuales de IA.

**Administrar**
- Áreas y roles, aplicaciones, RLS, puerta de enlace, actualización, etiquetas de confidencialidad.

#### Temas nuevos en 5 líneas
- **Dinamizar**: de filas a columnas. **Anular dinamización**: de columnas a filas. Si tu Excel tiene una columna por mes, *Anular dinamización de otras columnas* lo deja listo para graficar.
- **Marcadores**: guardan el estado de la página (filtros, visuales visibles). Con botones, permiten cambiar entre vistas.
- **Parámetros de campo**: el usuario elige qué medida o qué eje ver.
- **Visuales de IA**: *Influenciadores clave* (qué factores empujan un resultado) y *Árbol de descomposición* (abrir un número por niveles).
- **Copilot** en Power BI: resume y ayuda a escribir medidas. Exige capacidad de pago y no reemplaza saber DAX.

#### Reducir el tamaño del modelo
La **cardinalidad** (cuántos valores distintos tiene una columna) pesa más que el número de filas. Una columna con fecha y hora al segundo ocupa muchísimo. Sepárala en fecha y hora, o quita los segundos. Quita los identificadores que no usas.

### Errores comunes
- **Estudiar solo DAX.** Preparar datos y visualizar pesan lo mismo.
- **Memorizar menús.** Hay casos: qué harías y por qué.
- **Ignorar administración por ser "lo aburrido".** Son 15 a 20% de puntos relativamente fáciles.

### Ejercicios

**Ejercicio.** Tabla de 2 mil millones de filas y necesitas datos con pocos minutos de retraso. ¿Importar o DirectQuery?

**Solución.** DirectQuery. No cabe cómodamente en memoria y se pide frescura.

**Ejercicio.** Un informe tarda 15 segundos en abrir. ¿Con qué herramienta de Desktop encuentras el visual lento?

**Solución.** El **Analizador de rendimiento** (*Optimizar* o *Vista*). Muestra cuánto tarda cada visual y cuánto es de la consulta DAX.

**Ejercicio.** En Power Query, ¿qué opción te muestra el porcentaje de valores válidos, con error y vacíos?

**Solución.** *Vista, Calidad de columna*. Al lado están *Distribución* y *Perfil de columna*.

**Ejercicio.** Tu Excel tiene columnas `sede, ene, feb, mar...`. ¿Qué transformación necesitas y qué resulta?

**Solución.** *Anular dinamización de otras columnas* con `sede` seleccionada. Queda `sede, atributo, valor`; renombras `atributo` a `mes`. Ahora hay una fila por sede y mes, y se puede graficar.

**Ejercicio.** El modelo pesa 900 MB y tiene 20 millones de filas. ¿Qué dos cosas revisas primero?

**Solución.** Las columnas de mayor cardinalidad (identificadores únicos, fecha con hora, textos libres) y las columnas que nadie usa. Quitar o partir una de esas suele bajar más que quitar filas.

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

### Más a fondo
#### Un simulacro completo, aquí mismo
En **Repasar, Exámenes** tienes una práctica de PL-300 en español con reloj y corrección. Haz esa primero y luego la práctica oficial de Microsoft, que es gratuita.

#### Tipos de pregunta que te van a salir
- **Opción única** y **opción múltiple** (dice cuántas elegir).
- **Arrastrar y ordenar** pasos. Hay más opciones que casillas.
- **Completar DAX** con listas desplegables.
- **Caso de estudio**: una empresa con varias pestañas de requisitos y 5 a 8 preguntas. Lee primero las preguntas y después busca en el caso.
- **Series sí o no**: el mismo escenario con soluciones distintas. **No se puede volver atrás** en esas.

#### Manejo del tiempo
100 minutos para unas 40 a 60 preguntas: cerca de 2 minutos cada una. Reserva 25 para el caso de estudio. Durante el examen puedes consultar Microsoft Learn en una ventana, pero gasta tu tiempo: úsalo solo para confirmar una duda puntual.

#### Después de calificar
Por cada falla escribe la **regla**, no la respuesta. "La C" no sirve mañana. "DirectQuery cuando los datos deben estar al minuto y no caben en memoria" sí.

### Errores comunes
- **Repetir el mismo simulacro hasta sacar 95%.** Memorizas las respuestas. Usa otro banco.
- **Páginas de "preguntas reales filtradas".** Violan el acuerdo del examen, te pueden anular el certificado y muchas respuestas están mal.
- **Hacerlo con el celular al lado.** El día real no lo tendrás.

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

### Más a fondo
#### Pasos para agendar, en orden
1. Entra a la página oficial del PL-300 en Microsoft Learn y elige **Programar examen**.
2. Inicia sesión con una cuenta **personal** de Microsoft. Si usas la de la universidad o la empresa, pierdes el certificado el día que te la cierren.
3. Completa el perfil con tu nombre exacto del documento.
4. Pearson VUE te muestra centros de examen y horarios en línea.
5. Elige idioma: español está disponible.

#### ¿En línea o en un centro?
| | En línea | Centro |
|---|---|---|
| Ventaja | sin desplazarte | equipo e internet asegurados |
| Riesgo | internet, ruido, alguien entra al cuarto | pocos centros en la región |

Si tu internet falla seguido, busca un centro aunque quede en otra ciudad. En línea: haz la prueba del sistema el día anterior, cierra VPN y antivirus corporativos, y ten el documento a mano.

#### Renovar es gratis
El certificado dura **un año** y se renueva con una evaluación corta, en línea, gratuita y con apuntes. Abre 6 meses antes de vencer. Pon un recordatorio.

#### Mientras tanto, en tu hoja de vida
*"PL-300 (Power BI Data Analyst), en preparación, examen previsto para [mes]"*. Es verdad, y muestra dirección.

### Errores comunes
- **Pagar y luego estudiar por presión.** Funciona a pocos y sale caro.
- **Reprogramar tarde.** Mira en la página cuántas horas antes se puede mover sin perder el pago.
- **Aplazar sin fecha.** Si no agendas hoy, escribe el día en que vuelves a decidir.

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


## Examen de la semana 6

1. Estás viendo del 1 al 10 de junio. ¿Qué devuelve `PREVIOUSMONTH`?
   - a) Del 1 al 10 de junio del año pasado
   - b) Los últimos 30 días
   - c) Del 1 al 10 de mayo
   - d) Todo mayo

2. `TOTALYTD([Costo], Calendario[Date])` equivale a...
   - a) `SUM([Costo])`
   - b) `CALCULATE([Costo], DATESYTD(Calendario[Date]))`
   - c) `CALCULATE([Costo], ALL(Calendario))`
   - d) `CALCULATE([Costo], PREVIOUSYEAR(Calendario[Date]))`

3. ¿Qué necesita una puerta de enlace?
   - a) Una base de datos dentro de la red de la clínica
   - b) Una base en Azure SQL
   - c) Un Excel en SharePoint en línea
   - d) Un panel del Servicio

4. ¿Cuál de estos se crea **solo** en el Servicio?
   - a) Una medida
   - b) El panel (dashboard)
   - c) Una relación
   - d) El informe

5. Un compañero debe crear y editar informes, pero no manejar personas. ¿Qué rol?
   - a) Administrador
   - b) Colaborador
   - c) Visor
   - d) Miembro

6. ¿A quién se le aplica RLS en el Servicio?
   - a) A los visores
   - b) A los miembros
   - c) A los administradores
   - d) A todos

7. Una persona pertenece a los roles Norte y Centro. ¿Qué ve?
   - a) Nada, porque se contradicen
   - b) Solo Norte, el primero
   - c) Un error
   - d) Las filas de las dos sedes

8. Un Excel tiene una columna por mes. ¿Qué transformación lo deja listo para analizar?
   - a) Anexar
   - b) Agrupar por
   - c) Dinamizar columna
   - d) Anular dinamización

9. ¿Qué reduce más el tamaño de un modelo importado?
   - a) Cambiar los colores del informe
   - b) Ocultar tablas
   - c) Agregar medidas
   - d) Quitar columnas con muchos valores distintos

10. En un simulacro acertaste adivinando. ¿Cómo lo cuentas?
   - a) Como acierto
   - b) Como medio punto
   - c) No se cuenta
   - d) Como error: hay que estudiarlo

**Respuestas**

- 1d: Para el mismo tramo de mayo se usa `DATEADD(..., -1, MONTH)`.
- 2b: Es un atajo del mismo cálculo.
- 3a: Solo las fuentes locales necesitan el puente hacia la nube.
- 4b: El panel ancla piezas de varios informes en una sola página.
- 5b: Es el menor rol que permite editar contenido.
- 6a: Los demás roles tienen permiso de edición y ven todas las filas.
- 7d: Los permisos de los roles se suman.
- 8d: Pasa los meses de columnas a filas.
- 9d: El motor comprime por valores repetidos; una columna de valores únicos casi no comprime. Ocultar no libera nada.
- 10d: El simulacro sirve para encontrar lo que no sabes.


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

### Más a fondo
#### Las funciones de texto que limpian el 90% de los casos
| Quiero | Fórmula | Resultado con `" MON-045 "` |
|---|---|---|
| Quitar espacios de sobra | `=ESPACIOS(A2)` | `MON-045` |
| Los 3 primeros | `=IZQUIERDA(ESPACIOS(A2); 3)` | `MON` |
| Los 3 últimos | `=DERECHA(ESPACIOS(A2); 3)` | `045` |
| Desde la posición 5, 3 letras | `=EXTRAE(ESPACIOS(A2); 5; 3)` | `045` |
| Dónde está el guion | `=HALLAR("-"; ESPACIOS(A2))` | `4` |
| Lo que va antes del guion | `=TEXTOANTES(ESPACIOS(A2); "-")` | `MON` |
| Unir con separador | `=UNIRCADENAS(" "; VERDADERO; A2; B2)` | |
| Texto a número | `=VALOR("045")` | `45` |

`TEXTOANTES`, `TEXTODESPUES` y `DIVIDIRTEXTO` existen en Microsoft 365. En versiones viejas se combinan `IZQUIERDA` y `HALLAR`.

Si `ESPACIOS` no quita un espacio, es un **espacio duro** que viene de páginas web: `=ESPACIOS(SUSTITUIR(A2; CARACTER(160); " "))`.

#### Matrices dinámicas: una fórmula, muchas celdas
- `=FILTRAR(sesiones; sesiones[sede]="Norte"; "Nada")`: el WHERE.
- `=UNICOS(sesiones[sede])`: el DISTINCT.
- `=ORDENAR(rango; 2; -1)`: el ORDER BY, por la columna 2 de mayor a menor.
- `=LET(kg; B2-C2; SI(kg>3; "alto"; "normal"))`: pone nombre a un cálculo para no repetirlo.

El resultado se **desborda** hacia abajo. Si hay algo escrito en el camino, sale `#¡DESBORDAMIENTO!`.

#### Buscar con dos condiciones
Con BUSCARX: `=BUSCARX(1; (t[sede]=F2)*(t[mes]=G2); t[costo])`. Multiplicar dos condiciones equivale a un Y: solo da 1 donde ambas se cumplen.

#### Referencia mixta, el ejemplo clásico
Una tabla de multiplicar en B2:F6, con números en la fila 1 y en la columna A: `=$A2*B$1`. `$A` deja quieta la columna A; `$1` deja quieta la fila 1. Una sola fórmula llena todo. Si entiendes esta, ya dominas el signo `$`.

#### Leer los errores
| Error | Significa |
|---|---|
| `#N/D` | no encontró el valor |
| `#¡DIV/0!` | divide por cero o por vacío |
| `#¡REF!` | borraste una celda que la fórmula usaba |
| `#¡VALOR!` | mezcla texto con números |
| `#¿NOMBRE?` | función mal escrita o que no existe en tu versión |

### Errores comunes
- **Números guardados como texto** (triángulo verde en la esquina). SUMA los ignora. Selecciona, *Convertir en número*.
- **`SI.ERROR(...; 0)` en todo.** El informe se ve limpio y la cifra es falsa. Usa un texto que avise: "revisar".
- **Rangos sueltos (A2:A500)** que no crecen. Convierte en tabla con Ctrl+T.
- **BUSCARV sin el `FALSO` final.** Devuelve cualquier cosa parecida.

### Ejercicios

**Ejercicio.** En la fórmula de Kt/V, ¿por qué la condición `B2=""` va de primera?

**Solución.** Porque `SI.CONJUNTO` se detiene en la primera que se cumple, y Excel trata una celda vacía como 0. Sin esa condición, los vacíos saldrían como "Bajo".

**Ejercicio.** Copias `=B2*D1` hacia abajo y da mal desde la segunda fila. D1 tiene la tasa. ¿Cómo se corrige?

**Solución.** Fijando la tasa: `=B2*$D$1`.

**Ejercicio.** BUSCARV devuelve #N/D, pero ves el código en ambas tablas. Da tres causas.

**Solución.** Espacios de más (usa ESPACIOS), un código es texto y el otro número, o caracteres invisibles copiados de una página web (usa LIMPIAR).

**Ejercicio.** En A2 dice `Torres, Ana`. Escribe una fórmula que devuelva `Ana Torres`.

**Solución.** En Microsoft 365: `=TEXTODESPUES(A2; ", ") & " " & TEXTOANTES(A2; ",")`. En cualquier versión: `=EXTRAE(A2; HALLAR(","; A2)+2; 50) & " " & IZQUIERDA(A2; HALLAR(","; A2)-1)`.

**Ejercicio.** Escribe la fórmula que cuenta las sesiones de Norte con Kt/V menor a 1.2 y mayor que 0.

**Solución.** `=CONTAR.SI.CONJUNTO(sesiones[sede]; "Norte"; sesiones[ktv]; "<1,2"; sesiones[ktv]; ">0")`. El criterio va entre comillas con su signo. Con configuración colombiana el decimal es coma.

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

### Más a fondo
#### Campo calculado: lo que hace y lo que no
En *Analizar, Campos, elementos y conjuntos, Campo calculado* puedes crear `=costo/duracion`. Excel **primero suma y después divide**: suma de costo entre suma de duración. Eso es correcto para una razón. Pero si pones `=cantidad*precio`, multiplica los totales y el resultado está mal. Para eso agrega la columna en los datos, o usa Power Pivot con `SUMX`.

#### Agrupar números
Clic derecho en una edad, *Agrupar*, de 0 a 100 en intervalos de 10: tienes un histograma en 5 segundos. Si la opción aparece apagada, hay una celda vacía o con texto en esa columna.

#### Mostrar valores como, los más útiles
| Opción | Responde |
|---|---|
| % del total general | ¿cuánto pesa cada celda? |
| % del total de columnas | dentro de cada mes, ¿cómo se reparte por sede? |
| Diferencia de, (anterior) | ¿cuánto cambió frente al mes pasado? |
| Total en... | acumulado |
| Clasificar de mayor a menor | puesto |

#### Escala de tiempo
*Analizar, Insertar escala de tiempo*: una barra para arrastrar y elegir meses. Solo aparece si la columna es **fecha real**, no texto.

#### Relacionar tablas sin BUSCARV
1. Convierte cada rango en tabla y ponle nombre.
2. *Datos, Relaciones, Nueva*: `sesiones[paciente_id]` con `pacientes[id]`.
3. Inserta la tabla dinámica *desde el modelo de datos*.
4. Arrastra campos de las dos tablas a la vez.

Con esto manejas más de un millón de filas, porque el modelo comprime los datos y no vive en la hoja.

#### Diseño que se agradece
*Diseño de informe, Tabular* y *Repetir todas las etiquetas*: queda como tabla limpia, lista para copiar. Clic derecho, *Opciones*: desactiva *Autoajustar anchos al actualizar* para que no se te mueva todo.

### Errores comunes
- **Datos de origen con filas de total.** Se suman dos veces.
- **Encabezados vacíos o combinados.** La tabla dinámica no se crea.
- **"Cuenta de costo" en vez de "Suma de costo".** Hay textos o vacíos en la columna.
- **Escribir encima de la tabla dinámica.** Al actualizar se pierde. Copia y pega como valores en otra hoja.

### Ejercicios

**Ejercicio.** Necesitas las sesiones por mes y sede, y qué porcentaje representa cada sede en su mes. ¿Cómo lo armas?

**Solución.** Filas: mes. Columnas: sede. Valores: recuento de id dos veces. En el segundo, *Mostrar valores como, % del total de filas*.

**Ejercicio.** Actualizaste los datos de origen y la tabla dinámica sigue igual. ¿Por qué?

**Solución.** No se actualiza sola: *Datos, Actualizar todo*. Y si agregaste filas fuera del rango original, no las ve; por eso conviene que el origen sea una Tabla (Ctrl+T).

**Ejercicio.** El director quiere ver, por EPS, los meses en columnas y cada celda como diferencia frente al mes anterior. ¿Cómo lo armas?

**Solución.** Filas: EPS. Columnas: fecha agrupada por mes. Valores: suma de costo. Clic derecho en un valor, *Mostrar valores como, Diferencia de*, campo base *mes*, elemento base *(anterior)*. Enero queda vacío: no tiene con qué comparar.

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

### Más a fondo
#### Qué hace por dentro "De una carpeta"
Excel crea cuatro cosas: una **consulta de ejemplo** (toma el primer archivo), un **parámetro** (qué archivo), una **función** (los pasos que hiciste sobre el ejemplo) y la **consulta final** (aplica la función a cada archivo y junta todo). Si editas la consulta de ejemplo, cambias el tratamiento de **todos** los archivos. Entender eso te quita el miedo a las cinco consultas que aparecen solas.

Antes de combinar, filtra la lista: solo extensión `.xlsx`, y quita los que empiezan por `~$`, que son temporales de Excel abiertos por alguien.

#### Un parámetro para la ruta
*Administrar parámetros, Nuevo*: nombre `RutaCarpeta`, tipo texto. En el editor avanzado:
```m
Origen = Folder.Files(RutaCarpeta)
```
O léelo de una celda para que lo cambie cualquiera, sin abrir Power Query:
```m
RutaCarpeta = Excel.CurrentWorkbook(){[Name="ruta"]}[Content]{0}[Column1]
```

#### Función propia con dos argumentos
```m
(peso_pre as nullable number, peso_post as nullable number) as nullable number =>
let
    kg = if peso_pre = null or peso_post = null then null else peso_pre - peso_post,
    revisado = if kg <> null and (kg < 0 or kg > 8) then null else kg
in
    Number.Round(revisado, 1)
```
Los valores imposibles salen como null en vez de dañar el promedio.

#### Documentar para otra persona
- Renombra cada paso: `Quita cancelados` en vez de `Filas filtradas3`.
- Clic derecho en el paso, *Propiedades*: escribe **por qué**.
- Agrupa las consultas en carpetas: *Origen*, *Transformación*, *Salida*.
- Desactiva *Habilitar carga* en las intermedias.

#### Actualizar al abrir
*Consultas y conexiones*, clic derecho, *Propiedades*: *Actualizar al abrir el archivo* y *cada N minutos*. Una tabla dinámica basada en la consulta necesita *Actualizar todo* (Ctrl+Alt+F5).

### Errores comunes
- **El paso "Tipo cambiado" automático** menciona columnas por nombre. Si una falta, todo falla. Muévelo al final.
- **Rutas personales** (`C:\Users\samuel\...`). En otro equipo no existen. Usa un parámetro.
- **Un archivo con una hoja de nombre distinto.** Elige la hoja por posición o pide que se estandarice.
- **Combinar 200 archivos pesados en cada apertura.** Guarda los meses cerrados en un archivo histórico.

### Ejercicios

**Ejercicio.** Al juntar los archivos de la carpeta aparece un error: "No se encontró la columna Costo". ¿Qué pudo pasar?

**Solución.** Un archivo tiene un encabezado distinto ("Costos", "COSTO " con espacio). Solución: identificar cuál es y corregir el nombre en origen, o renombrar la columna en la consulta de ejemplo.

**Ejercicio.** Quieres saber de qué archivo vino cada fila. ¿Se puede?

**Solución.** Sí. Al combinar la carpeta, conserva la columna `Source.Name`, que trae el nombre del archivo. De ahí puedes sacar el mes.

**Ejercicio.** Los archivos traen 3 filas de título antes del encabezado. ¿Qué pasos agregas y en cuál consulta?

**Solución.** En la **consulta de ejemplo**: *Quitar filas superiores* (3) y luego *Usar la primera fila como encabezado*. Al estar ahí, se aplica a todos los archivos.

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

### Más a fondo
#### Dato y tinta
Edward Tufte propuso una idea simple: de toda la tinta de un gráfico, ¿cuánta muestra datos? Lo demás es candidato a borrarse. Prueba esto con cualquier gráfico: borra un elemento. ¿Se entiende igual? Entonces sobraba.

**Chartjunk** es lo que se agrega por adornar: 3D, sombras, degradados, texturas, iconos repetidos, rejillas oscuras. El 3D además **engaña**: la barra de adelante se ve más grande.

#### Los atributos que el ojo ve antes de pensar
Color, tamaño, posición, grosor, forma. Tu cerebro los detecta en menos de medio segundo. Si usas uno solo para lo importante, el lector lo encuentra sin buscar. Si usas todos a la vez, no destaca nada.

#### Anotar encima del gráfico
La leyenda obliga a ir y volver. Escribe el nombre **junto a la línea** y explica el cambio **en el punto donde ocurre**:

```python
import matplotlib.pyplot as plt
m = ["Ene","Feb","Mar","Abr","May","Jun"]
norte, centro = [7,6,3,4,4,2], [5,6,4,3,5,4]
fig, ax = plt.subplots(figsize=(7.5, 3.6))
ax.plot(m, centro, color="#b7c0c4", lw=2)
ax.plot(m, norte, color="#0a736e", lw=3)
ax.text(5.1, norte[-1], "Norte", color="#0a736e", weight="bold", va="center")
ax.text(5.1, centro[-1], "Centro", color="#7d888d", va="center")
ax.annotate("Nuevo protocolo", xy=(2, 3), xytext=(1.6, .6), arrowprops=dict(arrowstyle="-", color="#7d888d"))
ax.set_ylim(0); ax.set_yticks([0, 4, 8])
ax.spines[["top", "right", "left"]].set_visible(False)
ax.set_title("Norte bajó sus complicaciones desde el protocolo de marzo", loc="left", weight="bold")
plt.show()
```

#### El guion de una presentación con datos
1. **Situación**: "Atendemos 40 sesiones al mes en Norte".
2. **Problema**: "Casi 1 de cada 5 termina con complicación".
3. **Hallazgo**: "La mitad ocurre en un solo modelo de máquina".
4. **Propuesta**: "Revisar esas dos máquinas este mes".
5. **Qué necesito de ti**: "Aprobar la revisión hoy".

La mayoría se queda en el 3. El trabajo del analista llega hasta el 5.

### Errores comunes
- **Mostrar todo lo que hiciste.** Al público le importa la conclusión, no tus 40 gráficos.
- **Paleta de arcoíris.** Los colores deben significar algo.
- **Títulos que son nombres de columna.** Escribe la frase que dirías en voz alta.
- **Concluir más de lo que muestra el dato.** "Bajó desde el protocolo" es un hecho; "bajó **por** el protocolo" hay que probarlo.

### Ejercicios

**Ejercicio.** Mejora estos títulos: (a) "Ventas 2026"; (b) "Distribución de edad de pacientes"; (c) "Tiempo de espera por sede".

**Solución.** Por ejemplo: (a) "Las ventas crecieron 12% y casi todo vino de Montería"; (b) "Dos de cada tres pacientes tienen más de 60 años"; (c) "En Centro se espera el doble que en Norte".

**Ejercicio.** Completa la frase *"Quiero que... haga... porque..."* para un tablero de tu unidad renal dirigido a la gerencia.

**Solución.** Ejemplo: *"Quiero que la gerente apruebe cambiar las máquinas HD-100 porque tienen el doble de complicaciones que las demás"*. (En los datos de práctica: 18 de 84 contra 9 de 80.)

**Ejercicio.** Escribe el guion de 5 puntos para este dato: *"El 30% de los pacientes nuevos falta a su primera cita; el de los antiguos, 8%"*.

**Solución.** Una posible: (1) Recibimos 50 pacientes nuevos al mes. (2) 15 no llegan a la primera cita, y ese cupo se pierde. (3) Faltan casi 4 veces más que los antiguos. (4) Llamarlos dos días antes, solo a los nuevos: son 50 llamadas al mes. (5) Necesito que una persona de admisiones dedique una hora por semana durante dos meses para probarlo.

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

### Más a fondo
#### Cuántos visuales caben
La memoria de trabajo maneja alrededor de 4 cosas a la vez. Para una pantalla: **3 a 5 tarjetas y 3 a 4 gráficos**. Si necesitas más, parte en páginas por pregunta: *Resumen*, *Por sede*, *Detalle de complicaciones*.

#### El recorrido del ojo
En español leemos en **Z o en F**: arriba a la izquierda, a la derecha, y bajamos. Por eso:
- Arriba izquierda: la conclusión y el indicador principal.
- Arriba derecha: filtros o fecha de actualización.
- Centro: el gráfico que la sostiene.
- Abajo: el detalle, para quien quiera más.

Alinea todo a una cuadrícula y deja espacio en blanco. El espacio agrupa: lo que está cerca se lee junto.

#### Consistencia, la lista completa
- Norte tiene **el mismo color** en todas las páginas.
- Mismos decimales y misma unidad para el mismo indicador.
- Mismo nombre: o "Complicaciones" o "Eventos", no los dos.
- Mismos filtros en el mismo lugar.
- Fechas en un solo formato.

#### Filtros: expuestos, fijos u ocultos
| Tipo | Ejemplo | Dónde |
|---|---|---|
| Lo cambia siempre | mes, sede | segmentador visible |
| Lo cambia a veces | modelo de máquina | panel de filtros |
| No debe cambiar | excluir pruebas y cancelados | filtro fijo y bloqueado, con una nota visible |

Un filtro fijo sin avisar es peligroso: el usuario cree que ve todo. Escríbelo: *"No incluye sesiones canceladas"*.

#### Por qué es lento y qué hacer
Cada visual es una consulta. Con el **analizador de rendimiento** ves cuál tarda. Causas típicas: tablas con miles de filas y 15 columnas, medidas con `FILTER` sobre tablas completas, relaciones en ambas direcciones, segmentadores con miles de valores.

### Errores comunes
- **Criticar solo la estética.** "Está feo" no ayuda. Di qué decisión se dificulta.
- **Rediseñar sin preguntar quién lo usa.** Quizá esa tabla fea es la que copian cada lunes.
- **Cambiar todo a la vez.** Muestra el antes y el después de una página primero.

### Ejercicios

**Ejercicio.** Critica este tablero: 12 visuales, fondo oscuro con degradado, tres tortas, cada sede cambia de color en cada gráfico y el título es "Dashboard". Da 3 mejoras con la fórmula.

**Solución.** Por ejemplo:
1. Hay 12 visuales y no se sabe qué mirar; dejaría 4 y pasaría el resto a una página de detalle.
2. Las sedes cambian de color y obligan a releer la leyenda; fijaría un color por sede.
3. El título no dice nada; pondría la conclusión principal.

**Ejercicio.** ¿Qué filtros dejarías visibles en un tablero para gerencia y cuáles no?

**Solución.** Visibles: periodo y sede. Los demás los fijaría o los pasaría a la página de detalle. Cada filtro es una oportunidad de confundirse.

**Ejercicio.** Tu tablero tiene 14 visuales y todos "son necesarios" según los usuarios. ¿Cómo decides?

**Solución.** Pide que digan **qué decisión** toman con cada uno y cada cuánto. Los que no cambian ninguna decisión van a una página de detalle. Power BI además muestra métricas de uso en el Servicio: qué páginas se abren de verdad. Se discute con datos, no con gustos.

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

### Más a fondo
#### Medir la mejora de verdad
Antes de tocar nada, anota: minutos que toma actualizarlo, número de pasos manuales, errores del último trimestre, cuántas personas lo abren. Después del cambio, mide lo mismo. *"De 55 minutos a 3"* es una frase que recuerdan en una entrevista. Si es un ejercicio, mide tu propio tiempo haciendo el proceso a mano una vez.

#### La imagen del antes y después
Dos capturas del mismo tamaño, una junto a la otra, con 2 o 3 flechas que señalen los cambios y una frase corta en cada una. Nada más. Ancho de 1.200 píxeles para LinkedIn.

#### Preguntas que te harán sobre este caso
- ¿Por qué elegiste esos 3 indicadores y no otros?
- ¿Cómo comprobaste que los números siguen siendo correctos?
- ¿Qué pasa si el archivo de un mes llega con otra columna?
- ¿Qué harías con más tiempo?

Escribe tus respuestas en dos líneas cada una. Es media entrevista preparada.

### Errores comunes
- **Mostrar datos reales de la clínica en la captura.** Usa los simulados o tapa todo lo identificable.
- **Inventar un ahorro.** Si no lo mediste, di "de varios pasos manuales a un clic".
- **Olvidar contar qué conservaste.** Saber qué **no** cambiar también es criterio.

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


## Examen de la semana 7

1. Copias `=B2*$D$1` hacia abajo. ¿Qué pasa con cada referencia?
   - a) Las dos quedan fijas
   - b) Da error
   - c) Las dos cambian
   - d) B cambia de fila y D1 queda fija

2. `BUSCARX` no encuentra un código que sí ves en la tabla. ¿Causa más probable?
   - a) La tabla debe estar ordenada
   - b) Falta el argumento FALSO
   - c) BUSCARX solo busca hacia la derecha
   - d) Uno está como texto y el otro como número, o hay un espacio

3. ¿Qué función trae todas las filas de una sede y se actualiza sola?
   - a) `CONTAR.SI`
   - b) `SI.CONJUNTO`
   - c) `BUSCARV`
   - d) `FILTRAR`

4. Un campo calculado `=cantidad*precio` da un total muy alto. ¿Por qué?
   - a) Hay filas ocultas
   - b) El precio está en otra moneda
   - c) Excel suma cada columna y luego multiplica los totales
   - d) Faltó actualizar

5. ¿Qué necesitas para usar *Recuento distinto* en una tabla dinámica?
   - a) Ordenar la tabla
   - b) Quitar los duplicados antes
   - c) Agregar los datos al modelo de datos
   - d) Una macro

6. ¿Dónde cambias los pasos para que se apliquen a todos los archivos de la carpeta?
   - a) En la consulta final
   - b) En el parámetro
   - c) En la consulta de ejemplo
   - d) En cada archivo

7. ¿Qué es *chartjunk*?
   - a) Una leyenda mal ubicada
   - b) Adornos que no aportan información
   - c) Datos faltantes en un gráfico
   - d) Un gráfico con muchos datos

8. ¿Cuál es el mejor título?
   - a) Las complicaciones en Norte bajaron de 7 a 2 desde enero
   - b) Análisis de complicaciones 2026
   - c) Gráfico 3
   - d) Complicaciones por mes y sede

9. El tablero excluye las sesiones canceladas. ¿Qué haces?
   - a) Poner un segmentador para que lo decidan
   - b) Incluirlas para evitar preguntas
   - c) No decir nada, es un detalle técnico
   - d) Dejar el filtro fijo y decirlo en una nota visible

10. ¿Dónde va el indicador más importante?
   - a) En la segunda página
   - b) Arriba a la izquierda
   - c) Abajo a la derecha
   - d) En el centro

**Respuestas**

- 1d: Los signos `$` fijan la columna y la fila.
- 2d: Se corrige con `VALOR`, `TEXTO` o `ESPACIOS`.
- 3d: Es una matriz dinámica: el resultado se desborda en varias celdas.
- 4c: Agrega la columna en los datos o usa `SUMX` en Power Pivot.
- 5c: Esa opción solo aparece con el modelo de datos activo.
- 6c: La función se genera a partir de la consulta de ejemplo.
- 7b: 3D, sombras, degradados y rejillas densas son los más comunes.
- 8a: Dice la conclusión, con cifra y comparación.
- 9d: Un filtro escondido hace que la gente saque conclusiones equivocadas.
- 10b: Es donde empieza la lectura en español.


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

### Más a fondo
#### Dos formas de encontrar valores extremos
**Rango intercuartílico (IQR)**: la caja del diagrama de cajas. Se marcan los que están por debajo de Q1 - 1.5 × IQR o por encima de Q3 + 1.5 × IQR. No se deja engañar por los propios extremos.

**z-score**: cuántas desviaciones estándar se aleja de la media. Se marcan los mayores a 3. Solo sirve con datos parecidos a una campana y con bastantes filas.

```python
import pandas as pd, numpy as np
edad = pd.Series([64, 71, 58, 66, 62, 70, 59, 580, 61, 68])
q1, q3 = edad.quantile([.25, .75]); iqr = q3 - q1
print("Por IQR:", edad[(edad < q1 - 1.5*iqr) | (edad > q3 + 1.5*iqr)].tolist())
z = (edad - edad.mean()) / edad.std()
print("Por z-score mayor a 3:", edad[z.abs() > 3].tolist(), " (z máximo:", round(z.max(), 2), ")")
```
El z-score no lo ve: el 580 infló tanto la desviación que él mismo parece normal. Por eso, para limpiar, empieza por IQR y por **límites lógicos** (una edad va de 0 a 120).

#### Extremo no significa error
- **Imposible** (edad 580): corrige si puedes comprobar (¿58.0?), o déjalo nulo.
- **Raro pero posible** (102 años): se queda.
- **Real e influyente** (un paciente con costo 50 veces mayor): se queda, y reportas con mediana o haces el análisis con y sin él.

Nunca quites un dato solo porque afea el gráfico.

#### Imputar por grupo
Rellenar el peso faltante con la mediana **general** mezcla hombres y mujeres. Mejor la del grupo:
```python
df["peso"] = df["peso"].fillna(df.groupby("sexo")["peso"].transform("median"))
```
Guarda antes una columna `peso_faltaba`. Si más del 40% de una columna está vacío, considera no usarla y decirlo.

#### Duplicados exactos y parciales
`df.duplicated()` encuentra filas idénticas. Las parciales son más difíciles: misma persona y fecha, con el nombre escrito distinto. Se buscan por la clave: `df[df.duplicated(["paciente_id", "fecha"], keep=False)]`, y miras **por qué** se repiten antes de borrar.

#### Texto con tildes y mayúsculas
```python
import pandas as pd, unicodedata
def clave(t):
    t = unicodedata.normalize("NFD", str(t).strip().lower())
    return "".join(c for c in t if unicodedata.category(c) != "Mn")
c = pd.Series(["Montería", " monteria", "MONTERIA ", "Cereté", "cerete"])
print(c.map(clave).value_counts())
```

#### El registro de decisiones
| Paso | Filas antes | Filas después | Por qué |
|---|---|---|---|
| Quitar duplicados exactos | 5.210 | 5.198 | 12 filas idénticas |
| Edad fuera de 0 a 120, a nulo | 5.198 | 5.198 | 3 valores imposibles |

Va en el README. Es la parte que convence a un evaluador técnico.

### Errores comunes
- **Rellenar todo con 0.** Un costo de 0 no es lo mismo que un costo desconocido.
- **Imputar antes de mirar por qué faltan.** Si faltan solo en una sede, hay un problema de registro.
- **Modificar el archivo original.** Guarda `datos_crudos.csv` intacto y escribe otro.
- **Fechas mezcladas** `03/04/2026` y `2026-04-03`. Usa `pd.to_datetime(..., format=...)` y `errors="coerce"`, y cuenta cuántas quedaron en NaT.

### Ejercicios

**Ejercicio.** Escribe `limites_iqr(s)`: recibe una Serie de pandas (puede tener nulos) y devuelve una tupla `(bajo, alto)` con los límites de 1.5 × IQR.

**Solución.** 
```python
import pandas as pd

def limites_iqr(s):
    q1, q3 = s.quantile(.25), s.quantile(.75)     # quantile ignora los nulos
    iqr = q3 - q1
    return (q1 - 1.5 * iqr, q3 + 1.5 * iqr)
```

**Ejercicio.** Escribe `limpiar(df)` para una tabla con `ciudad` y `edad`: (1) `ciudad` sin espacios en los extremos y con la primera letra en mayúscula; (2) edades fuera de 0 a 120 pasan a nulo; (3) nueva columna `edad_faltaba` (True o False, después del paso 2); (4) quita filas idénticas. No modifiques la tabla original.

**Solución.** 
```python
import pandas as pd

def limpiar(df):
    d = df.copy()
    d["ciudad"] = d["ciudad"].str.strip().str.capitalize()
    d["edad"] = d["edad"].where(d["edad"].between(0, 120))
    d["edad_faltaba"] = d["edad"].isna()
    return d.drop_duplicates()
```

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

### Más a fondo
#### Perfil completo de una tabla, en una consulta
```sql
SELECT 'ktv' AS columna, COUNT(*) AS filas, COUNT(ktv) AS con_dato,
       COUNT(*) - COUNT(ktv) AS vacios, COUNT(DISTINCT ktv) AS distintos,
       MIN(ktv) AS minimo, ROUND(AVG(ktv), 2) AS promedio, MAX(ktv) AS maximo
FROM sesiones
UNION ALL
SELECT 'costo', COUNT(*), COUNT(costo), COUNT(*) - COUNT(costo),
       COUNT(DISTINCT costo), MIN(costo), ROUND(AVG(costo), 2), MAX(costo)
FROM sesiones;
```
Con esto ves en 10 segundos si hay vacíos, valores imposibles y columnas que no varían.

#### Un histograma con SQL
```sql
SELECT ROUND(ktv - 0.05, 1) AS desde, COUNT(*) AS n,
       SUBSTR('########################################', 1, COUNT(*) / 2) AS barra
FROM sesiones WHERE ktv IS NOT NULL
GROUP BY desde ORDER BY desde;
```

#### Buscar lo imposible
```sql
SELECT 'peso sube en la sesión' AS prueba, COUNT(*) AS filas FROM sesiones WHERE peso_post > peso_pre
UNION ALL SELECT 'fecha futura',     COUNT(*) FROM sesiones WHERE fecha > '2026-12-31'
UNION ALL SELECT 'sesión antes del ingreso', COUNT(*) FROM sesiones s JOIN pacientes p ON p.id = s.paciente_id WHERE s.fecha < p.fecha_ingreso
UNION ALL SELECT 'dos sesiones el mismo día', COUNT(*) FROM (SELECT 1 FROM sesiones GROUP BY paciente_id, fecha HAVING COUNT(*) > 1)
UNION ALL SELECT 'sesión sin paciente', COUNT(*) FROM sesiones s LEFT JOIN pacientes p ON p.id = s.paciente_id WHERE p.id IS NULL;
```
Cada línea es una **regla de calidad**. Todas deberían dar 0. Si alguna no, ahí empieza tu primera investigación. Guarda esta consulta en tu repositorio: es fácil de explicar y muy valorada.

#### De la sorpresa a la hipótesis
Una hipótesis se escribe así: *"[grupo] tiene más [resultado] **porque** [motivo], y si es cierto, entonces [algo más que puedo comprobar]"*.

Ejemplo: *"Norte tiene más complicaciones porque usa máquinas más viejas; si es cierto, **dentro** de Norte las máquinas viejas deben tener más que las nuevas"*. La segunda parte es la que separa el análisis de la opinión.

### Errores comunes
- **Pasar directo a los gráficos.** Primero las reglas de calidad.
- **Porcentajes sobre grupos de 4 personas.** Muestra siempre el n al lado.
- **Contar una correlación como hallazgo** sin buscar un confusor.
- **Quedarte con el primer hallazgo.** Busca 6 o 7 y elige los 3 que llevan a una acción.

### Ejercicios

**Ejercicio.** Comprueba la hipótesis de arriba: por `modelo` de máquina y **solo en Norte**, muestra `modelo`, `n` sesiones y `pct` con complicación (1 decimal), de mayor a menor.

**Solución.** 
```sql
SELECT m.modelo, COUNT(*) AS n,
       ROUND(100.0 * COUNT(s.complicacion) / COUNT(*), 1) AS pct
FROM sesiones s JOIN maquinas m ON m.id = s.maquina_id
WHERE m.sede = 'Norte'
GROUP BY m.modelo
ORDER BY pct DESC;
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

### Más a fondo
#### De una tabla plana a una estrella, paso a paso
Tu CSV de Kaggle tiene `fecha, sucursal, ciudad, producto, categoria, precio, cantidad`.
1. En Power Query, **Referencia** de la consulta original (no *Duplicar*, así no lees el archivo dos veces). Llámala `Sucursales`.
2. Deja `sucursal` y `ciudad`, *Quitar duplicados*. Agrega *Columna de índice* desde 1: es tu clave.
3. Repite para `Productos` con `producto` y `categoria`.
4. En la tabla principal, *Combinar* con cada dimensión para traer su índice y borra los textos.
5. Crea `Calendario` y relaciona por fecha.

Queda: `Ventas (fecha, id_sucursal, id_producto, precio, cantidad)` y tres dimensiones.

#### Las medidas mínimas de cualquier proyecto
```dax
Total        = SUM(hechos[valor])
Registros    = COUNTROWS(hechos)
Promedio     = AVERAGE(hechos[valor])
% del Total  = DIVIDE([Total], CALCULATE([Total], ALLSELECTED()))
Mes Anterior = CALCULATE([Total], DATEADD(Calendario[Date], -1, MONTH))
Variación %  = DIVIDE([Total] - [Mes Anterior], [Mes Anterior])
```

#### Prueba de humo del modelo
Pon en una página vacía: una matriz con cada dimensión en filas y `[Registros]` en valores. Si en alguna dimensión **todas las filas muestran el mismo número**, esa relación no está funcionando. Es la prueba más rápida que existe.

#### Tabla `_Medidas`
*Especificar datos*, tabla vacía con ese nombre, mueves ahí las medidas y ocultas su única columna. El guion bajo la pone de primera en la lista.

### Errores comunes
- **Aceptar varios a varios** porque "así dejó de dar error". Hay repetidos en la dimensión.
- **"(En blanco)" en un segmentador.** Hay hechos sin pareja en la dimensión.
- **Validar solo el total general.** Valida también por una categoría y por un mes.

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

### Más a fondo
#### Elegir los indicadores con una pregunta
Para cada candidato: *"Si este número cambia mañana, ¿alguien haría algo distinto?"*. Si no, no va arriba. Un buen conjunto tiene uno de **volumen** (sesiones), uno de **calidad** (% con complicación), uno de **resultado** (Kt/V promedio) y uno de **costo**.

#### Un tema propio en 5 minutos
*Vista, Temas, Personalizar tema actual*: un color principal, un gris, uno de alerta, y una sola fuente. Guárdalo como archivo JSON y súbelo al repositorio: queda consistente en todos tus proyectos.

#### Detalles que lo hacen ver profesional
- Todos los visuales alineados: *Formato, Alinear* y *Distribuir*.
- Mismos bordes y mismo espacio entre cuadros.
- Unidades en las tarjetas: "82,4 M COP", no "82435000".
- Fecha de actualización visible.
- Vista para celular: *Vista, Diseño móvil*. Casi nadie la hace.

#### Guion de la prueba con una persona
1. "Esto es un tablero sobre diálisis. Míralo 30 segundos". No expliques nada.
2. "¿Cuál es el mensaje principal?"
3. "¿Qué harías tú con esto?"
4. "¿Qué no entendiste?"

Anota las palabras exactas. Si dos personas tropiezan en lo mismo, cámbialo.

### Errores comunes
- **Defender el diseño durante la prueba.** Escucha y anota.
- **Segmentadores que no afectan a todos los visuales** sin avisarlo.
- **Un título para el tablero y ninguno en los gráficos.** Cada gráfico lleva su conclusión.
- **Usar el rojo como color de marca.** El lector lo entiende como alarma.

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

### Más a fondo
#### La sección "Cómo lo hice", bien escrita
Tres o cuatro líneas con números, no una lista de herramientas:
> Partí de 5.210 registros. Quité 12 duplicados y marqué como faltantes 3 edades imposibles. Exploré los datos con SQL, armé un modelo estrella con 4 dimensiones y validé 3 totales contra la base antes de diseñar.

#### Un diagrama vale la pena
GitHub dibuja Mermaid solo:
```mermaid
flowchart LR
  A[CSV crudo] --> B[Python: limpieza] --> C[(SQLite)]
  C --> D[SQL: exploración]
  C --> E[Power BI: modelo y tablero]
```

#### Diccionario de datos
Una tabla con cada columna, qué significa, su unidad y sus valores posibles. Casi ningún portafolio junior lo tiene, y en salud es indispensable: ¿`peso_pre` está en kilos o en libras?

#### Cómo escribir limitaciones que suman
- **Datos**: "una sola institución, seis meses, datos simulados".
- **Método**: "comparo porcentajes sin ajustar por gravedad del paciente".
- **Conclusión**: "muestra asociación, no causa".
- **Siguiente paso**: "con la antigüedad de cada paciente haría un modelo ajustado".

#### Prueba final
Ábrelo desde el celular. ¿La imagen carga? ¿Los enlaces funcionan? ¿Se entiende sin hacer clic en nada?

#### La sección de metodología, en 6 líneas
1. **Origen**: de dónde salieron los datos y en qué fecha los descargaste.
2. **Contenido**: filas, columnas y qué representa cada fila.
3. **Limpieza**: qué quitaste o corregiste, cuántas filas y por qué.
4. **Definiciones**: cómo calculas cada indicador.
5. **Límites**: qué no se puede concluir.
6. **Herramientas** y versiones.

Con eso, otra persona puede repetir tu trabajo o discutirlo con argumentos.

### Errores comunes
- **README de una línea.** El proyecto existe solo si se entiende.
- **Capturas con texto ilegible.** Recorta la parte importante.
- **Rutas de imagen de tu computador.** Usa rutas relativas: `img/tablero.png`.
- **Lista de tecnologías sin contexto.** Di para qué usaste cada una.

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

### Más a fondo
#### Revisión de seguridad con comandos
```bash
git ls-files | head -50                              # ¿qué se va a publicar?
git ls-files | xargs -d '\n' ls -lhS | head          # los archivos más pesados
git grep -nEi "password|contraseña|api_key|secret"   # claves olvidadas
git log --stat --oneline | head -40                  # ¿algo se subió antes y se borró?
```
Recuerda: lo que estuvo en un commit sigue en el historial aunque lo hayas borrado después.

Un `.pbix` contiene **todos los datos importados**, no solo los del gráfico. Si los datos no se pueden publicar, sube solo capturas.

#### Dejar el repositorio presentable
- Descripción corta y temas (*topics*) en GitHub: `power-bi`, `sql`, `salud`.
- Licencia para el código (MIT es la usual).
- Fíjalo en tu perfil con *Customize your pins*: máximo 6.

#### Tres primeras líneas para LinkedIn
- Con pregunta: *"¿Por qué una sede tiene casi el doble de complicaciones que otra?"*
- Con dato: *"La mitad de los casos venía de un solo modelo de máquina"*.
- Con aprendizaje: *"Mi primera conclusión estaba mal. Esto me hizo cambiarla"*.

LinkedIn corta el texto después de unas 3 líneas: lo importante va antes del *ver más*. Pon el enlace al final o en el primer comentario.

### Errores comunes
- **Publicar y no volver.** Responde los comentarios el primer día.
- **20 etiquetas.** Con 3 a 5 basta.
- **Decir "dashboard de Power BI" en la primera línea.** A la gente le interesa el problema, no la herramienta.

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


## Examen de la semana 8

1. Edades: 60, 62, 65, 61, 640. ¿Por qué el z-score puede no detectar el 640?
   - a) Porque el z-score solo sirve para texto
   - b) Porque 640 es una edad válida
   - c) Porque faltan datos
   - d) El valor extremo infla la media y la desviación con que se mide

2. Falta el resultado de un examen que solo se pide a pacientes graves. ¿Qué haces?
   - a) Rellenar con 0
   - b) Rellenar con el promedio
   - c) Borrar esas filas
   - d) Crear una columna que indique que no se tomó

3. Un paciente tiene un costo real 40 veces mayor que el resto. ¿Qué haces?
   - a) Convertirlo en nulo
   - b) Dejarlo y reportar con la mediana, o con y sin él
   - c) Borrarlo
   - d) Cambiarlo por el promedio

4. ¿Qué diferencia hay entre `COUNT(*)` y `COUNT(ktv)` en un perfil de datos?
   - a) Ninguna
   - b) COUNT(*) ignora duplicados
   - c) COUNT(ktv) cuenta los distintos
   - d) La resta de los dos da los valores vacíos de ktv

5. ¿Cuál es un hallazgo y no una descripción?
   - a) El 51% de las sesiones fue en Norte
   - b) El Kt/V va de 1.0 a 1.8
   - c) Hay 244 sesiones
   - d) Las máquinas de más de 8 años tienen el doble de complicaciones

6. En una matriz, todas las sedes muestran el mismo número de sesiones. ¿Qué pasa?
   - a) Las sedes trabajan igual
   - b) Falta el calendario
   - c) La relación entre sedes y sesiones no existe o no filtra
   - d) La medida está en porcentaje

7. ¿Cuál es la mejor pregunta para decidir si un indicador va arriba?
   - a) ¿Se ve bonito?
   - b) Si cambia, ¿alguien haría algo distinto?
   - c) ¿Lo tienen otros tableros?
   - d) ¿Es fácil de calcular?

8. ¿Qué va primero en el README?
   - a) Cómo instalar
   - b) La licencia
   - c) La pregunta y los hallazgos
   - d) Las tecnologías usadas

9. Vas a subir un `.pbix`. ¿Qué debes recordar?
   - a) GitHub lo convierte en página web
   - b) Contiene todos los datos importados, no solo lo que se ve
   - c) No se puede subir a GitHub
   - d) Solo guarda el diseño

**Respuestas**

- 1d: Con pocas filas, un extremo grande se esconde a sí mismo. Usa IQR o límites lógicos.
- 2d: Que falte ya es información: el paciente probablemente no era grave.
- 3b: Raro no es lo mismo que erróneo.
- 4d: Es la forma más rápida de medir vacíos por columna.
- 5d: Tiene comparación y sugiere una acción.
- 6c: El filtro no llega a la tabla de hechos y cada fila muestra el total.
- 7b: Un indicador que no cambia decisiones es decoración.
- 8c: Quien contrata mira unos 20 segundos.
- 9b: Si los datos son sensibles, sube solo capturas.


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

### Más a fondo
#### Las seis ventajas que el examen repite
1. Cambias gasto fijo (comprar servidores) por gasto variable (pagar lo que usas).
2. Aprovechas los precios de un comprador gigante.
3. Dejas de adivinar cuánta capacidad necesitas.
4. Ganas velocidad: un servidor en minutos, no en semanas.
5. Dejas de mantener centros de datos.
6. Llegas a todo el mundo en minutos.

En el examen verás **CapEx** (comprar equipo por adelantado) y **OpEx** (pagar por mes). La nube pasa de lo primero a lo segundo.

#### Cuatro palabras que parecen iguales
| Término | Significa | Ejemplo |
|---|---|---|
| Alta disponibilidad | sigue funcionando casi siempre, quizá con una pausa corta | dos servidores en zonas distintas |
| Tolerancia a fallos | no se nota la falla | tres copias activas a la vez |
| Elasticidad | crece y se encoge solo según la demanda | Auto Scaling |
| Escalabilidad | puede crecer | pasar a un servidor más grande |

#### Tres formas de usar la nube
- **Pública**: todo en AWS.
- **Híbrida**: parte en la clínica y parte en AWS, conectadas. Muy común en hospitales.
- **Local** (*on-premises*): todo en tu edificio.

#### Responsabilidad compartida, por servicio
Mientras más administrado, menos te toca a ti:

| Tarea | EC2 | RDS | Lambda | S3 |
|---|---|---|---|---|
| Edificio, luz, equipos | AWS | AWS | AWS | AWS |
| Parchar el sistema operativo | **tú** | AWS | AWS | AWS |
| Parchar el motor de base de datos | **tú** | AWS | no aplica | no aplica |
| Quién puede entrar (IAM) | **tú** | **tú** | **tú** | **tú** |
| Tus datos y su cifrado | **tú** | **tú** | **tú** | **tú** |

Las dos últimas filas son siempre tuyas. Con recordar eso respondes la mitad de las preguntas de este tema.

#### Capa gratuita hoy
Las cuentas nuevas reciben **créditos** (100 USD al registrarse y hasta 100 más por completar tareas) y un plan gratuito que dura hasta 6 meses o hasta agotar los créditos. Las cuentas abiertas antes de julio de 2025 conservan el esquema viejo de 12 meses. Además hay servicios siempre gratis hasta un límite, como un millón de llamadas a Lambda por mes. Confirma las condiciones en la página de AWS antes de registrarte: cambian.

#### Más allá de las regiones
- **Ubicaciones de borde** (*edge*): cientos de puntos que guardan copias cerca del usuario. Las usa CloudFront.
- **Zonas locales**: una extensión de una región en otra ciudad, para baja latencia.

### Errores comunes
- **"La nube siempre es más barata".** Un servidor encendido 24 horas todo el año puede costar más que uno propio.
- **Confundir región con zona.** Una región tiene al menos 3 zonas.
- **Creer que AWS protege tus datos mal configurados.** Esa parte es tuya.
- **Dejar todo en una sola zona** y llamarlo alta disponibilidad.

### Ejercicios

**Ejercicio.** Clasifica: Google Drive, una máquina virtual con Ubuntu, una base PostgreSQL administrada.

**Solución.** SaaS, IaaS, PaaS.

**Ejercicio.** Alguien robó datos porque el bucket era público. ¿De quién es la responsabilidad, según el modelo compartido?

**Solución.** Del cliente. La configuración de permisos es seguridad **en** la nube.

**Ejercicio.** Una clínica colombiana quiere guardar historias clínicas en la nube. ¿Qué preguntas haces antes de elegir la región?

**Solución.** ¿La ley permite sacar los datos del país y en qué condiciones? ¿Los pacientes autorizaron? ¿Qué región da menor demora y costo? ¿Está cifrado y quién tiene acceso?

**Ejercicio.** ¿Quién es responsable? (a) cambiar un disco dañado; (b) actualizar Ubuntu en tu EC2; (c) actualizar PostgreSQL en RDS; (d) activar MFA para tus usuarios.

**Solución.** (a) AWS. (b) Tú. (c) AWS, en la ventana de mantenimiento que elijas. (d) Tú.

**Ejercicio.** Una web recibe 10 veces más visitas los lunes. ¿Qué característica de la nube la ayuda y qué evita?

**Solución.** **Elasticidad**: agrega servidores el lunes y los quita después. Evita pagar toda la semana por la capacidad del lunes, y evita caerse ese día.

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

### Más a fondo
#### Leer una política como una frase
*"[Efecto] a [quién] hacer [acción] sobre [recurso], si [condición]"*. En una política pegada a un usuario, el "quién" no aparece: es ese usuario.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Sid": "LeerProyecto",
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:ListBucket"],
      "Resource": ["arn:aws:s3:::mi-proyecto", "arn:aws:s3:::mi-proyecto/*"] },
    { "Sid": "ProtegeCrudos",
      "Effect": "Deny",
      "Action": "s3:DeleteObject",
      "Resource": "arn:aws:s3:::mi-proyecto/raw/*" }
  ]
}
```
¿Por qué dos recursos? `ListBucket` actúa sobre **el bucket** y `GetObject` sobre **los objetos** (`/*`). Si pones solo uno, la mitad falla. Es el error número uno al escribir políticas de S3.

#### El orden de decisión
1. ¿Hay algún `Deny`? No pasa. Fin.
2. ¿Hay algún `Allow`? Pasa.
3. ¿Nada? No pasa.

#### Dos tipos de políticas
- **De identidad**: pegada a un usuario, grupo o rol. "Ana puede leer X".
- **De recurso**: pegada al recurso. "Este bucket deja entrar a la cuenta 1234". Aquí sí aparece `Principal`.

#### Roles: el pase temporal
Un rol tiene dos partes: **quién** puede asumirlo (relación de confianza) y **qué** puede hacer. Cuando una instancia EC2 usa un rol, AWS le entrega credenciales que vencen solas en unas horas y se renuevan. No hay ninguna clave que robar en tu código.

#### IAM Identity Center
Para personas, AWS hoy recomienda **IAM Identity Center**: entran con su cuenta de la empresa y reciben permisos temporales. Los usuarios IAM con claves permanentes quedan para casos puntuales. Para tu cuenta de práctica, un usuario administrador con MFA está bien.

#### Qué hacer el primer día con tu cuenta
1. MFA en la cuenta raíz.
2. **No** crear claves de acceso para la raíz.
3. Crear un usuario administrador, con MFA, y usar ese.
4. Alerta de presupuesto de 5 USD.
5. Cerrar la sesión raíz y no volver, salvo para cambiar datos de pago o cerrar la cuenta.

### Errores comunes
- **`"Resource": "arn:aws:s3:::mi-proyecto"` sin `/*`.** Puedes listar pero no abrir archivos.
- **Dar `AdministratorAccess` "mientras tanto".** El mientras tanto dura años.
- **Compartir un usuario entre dos personas.** Se pierde quién hizo qué.
- **Clave subida a GitHub.** Hay robots que la encuentran en minutos. **Desactívala primero**; limpiar el historial va después.

### Ejercicios

**Ejercicio.** Un usuario tiene una política que permite borrar en S3 y otra que lo niega. ¿Puede borrar?

**Solución.** No. Un Deny explícito siempre gana.

**Ejercicio.** Un script en EC2 debe leer archivos de S3. ¿Creas una clave y la pones en el script?

**Solución.** No. Se crea un **rol** con permiso de lectura y se asigna a la instancia. AWS entrega credenciales temporales solas.

**Ejercicio.** ¿Qué problema tiene una política con `"Action": "*"` y `"Resource": "*"`?

**Solución.** Da permiso para todo sobre todo. Si roban esa credencial, pierdes la cuenta completa. Rompe el menor privilegio.

**Ejercicio.** Escribe la frase que corresponde a esta declaración: `Effect: Allow, Action: s3:PutObject, Resource: arn:aws:s3:::labs/entrada/*`.

**Solución.** "Permite **subir** archivos a la carpeta `entrada/` del bucket `labs`". No permite leerlos, listarlos ni borrarlos. Es ideal para un equipo que solo entrega resultados.

**Ejercicio.** Una instancia EC2 con un rol correcto recibe *AccessDenied* al leer un bucket. La política permite `s3:GetObject` sobre `arn:aws:s3:::datos`. ¿Qué falta?

**Solución.** El `/*`: la acción es sobre objetos, así que el recurso debe ser `arn:aws:s3:::datos/*`. Si aun así falla, revisa si la política del bucket tiene un `Deny`.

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

### Más a fondo
#### Todas las clases y cuándo conviene cada una
| Clase | Acceso | Mínimo de días | Úsala para |
|---|---|---|---|
| Standard | inmediato | ninguno | datos activos |
| Intelligent-Tiering | inmediato | ninguno | no sabes cuánto se usarán: AWS los mueve |
| Standard-IA | inmediato, pagas por leer | 30 | respaldos que a veces consultas |
| One Zone-IA | inmediato, una sola zona | 30 | copias que puedes volver a crear |
| Glacier Instant | inmediato, leer es caro | 90 | archivo que se consulta un par de veces al año |
| Glacier Flexible | minutos a horas | 90 | archivo |
| Glacier Deep Archive | unas 12 horas | 180 | cumplimiento legal, casi nunca |

El **mínimo de días** importa: si borras a los 10 días algo que está en IA, pagas 30.

#### Una regla de ciclo de vida real
```json
{ "Rules": [{
  "ID": "fastq-a-archivo", "Status": "Enabled",
  "Filter": { "Prefix": "raw/" },
  "Transitions": [
    { "Days": 90,  "StorageClass": "GLACIER_IR" },
    { "Days": 365, "StorageClass": "DEEP_ARCHIVE" }],
  "NoncurrentVersionExpiration": { "NoncurrentDays": 30 },
  "AbortIncompleteMultipartUpload": { "DaysAfterInitiation": 7 }
}]}
```
Las dos últimas líneas ahorran dinero que nadie ve: versiones viejas y subidas que quedaron a medias.

#### Quién puede entrar: política del bucket y ACL
La **política del bucket** es un JSON pegado al bucket. Las **ACL** son el sistema antiguo, objeto por objeto: vienen desactivadas y AWS recomienda dejarlas así. Para compartir **un** archivo sin abrir nada, usa una **URL prefirmada**, que vence sola:

```bash
aws s3 presign s3://mi-proyecto/results/informe.pdf --expires-in 3600
```

#### Cifrado
- **En reposo**: viene activo (SSE-S3). Con **SSE-KMS** controlas la clave y queda registro de quién la usó: es lo habitual en datos clínicos.
- **En tránsito**: HTTPS. Una política puede rechazar todo lo que no lo use (`aws:SecureTransport`).

#### Archivos grandes
Desde 5 GB la subida **debe** ir por partes (*multipart*), y conviene desde unos 100 MB. `aws s3 cp` lo hace solo. Si se corta, `aws s3 sync` retoma sin volver a subir lo completo.

#### Durabilidad y disponibilidad
**Durabilidad** (no perder el archivo): 99.999999999%, once nueves. **Disponibilidad** (poder abrirlo ahora): 99.99% en Standard. El examen las confunde a propósito.

### Errores comunes
- **Nombre del bucket con mayúsculas o guion bajo.** No se permite: solo minúsculas, números y guiones.
- **Pasar millones de archivos pequeños a Glacier.** Cada uno paga un cobro por el cambio. Júntalos antes en un `.tar`.
- **Dejar el versionado activo sin regla de limpieza.** Pagas todas las versiones para siempre.
- **`aws s3 sync` con `--delete`** sin mirar. Borra en el destino lo que no está en el origen. Prueba antes con `--dryrun`.

### Ejercicios

**Ejercicio.** Tienes 2 TB de FASTQ ya analizados. Por norma se guardan 5 años, pero casi nunca se abren. ¿Qué clase?

**Solución.** Glacier Deep Archive: la más barata. Recuperar tarda horas, lo que no importa si casi nunca se abren.

**Ejercicio.** Borraste un archivo por error y el bucket tenía versionado. ¿Se perdió?

**Solución.** No. Con versionado, borrar pone una *marca de borrado*. Quitas la marca y el archivo vuelve.

**Ejercicio.** ¿Por qué `aws s3 cp` puede costarte dinero al **bajar** archivos y no al subirlos?

**Solución.** AWS cobra la salida de datos hacia internet, no la entrada. Bajar terabytes a tu computador puede costar más que guardarlos.

**Ejercicio.** Guardas 500 GB en Standard (0.023 USD por GB al mes). ¿Cuánto pagas al mes? ¿Y en Deep Archive (0.00099)?

**Solución.** Standard: 500 × 0.023 = **11.50 USD**. Deep Archive: 500 × 0.00099 = **0.50 USD**. La diferencia es enorme, pero recuperar tarda horas y tiene costo.

**Ejercicio.** Debes enviarle un archivo de resultados a una investigadora externa, una sola vez. ¿Cómo lo haces sin abrir el bucket?

**Solución.** Con una URL prefirmada que venza en unas horas. El bucket sigue privado y no hay que crearle un usuario.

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

### Más a fondo
#### Leer el nombre de una instancia
`r6i.2xlarge`: **r** familia (memoria), **6** generación, **i** procesador Intel (**g** es Graviton de Amazon, **a** es AMD), **2xlarge** tamaño. Cada tamaño duplica al anterior: `xlarge` tiene 4 CPU, `2xlarge` 8, `4xlarge` 16.

| Tarea | Necesita | Tipo razonable |
|---|---|---|
| Aprender, web pequeña | poco | `t3.micro` |
| Alinear con STAR (humano) | 32 GB o más | `r6i.2xlarge` (64 GB) |
| Salmon | 8 GB | `c6i.2xlarge` (16 GB) |
| Llamado de variantes | mucha CPU | `c6i.4xlarge` |
| Entrenar una red | GPU | `g5.xlarge` |

Cuidado: las que llevan **g** en el procesador son ARM. Muchas herramientas de bioinformática solo vienen compiladas para x86 y no arrancan ahí.

#### Los discos
- **EBS**: disco de red que sobrevive al apagado. Se le toman **instantáneas** (*snapshots*), que son respaldos. Vive en **una** zona.
- **Almacén de instancia**: disco pegado al servidor, rapidísimo. Al detener la instancia, **se pierde todo**. Sirve para archivos temporales de un pipeline.
- **EFS**: carpeta compartida entre varias instancias a la vez.

Al terminar la instancia, el disco raíz se borra, pero los **adicionales no**, y siguen cobrando. Revisa *Volúmenes* después de cada práctica.

#### Una sesión de trabajo completa
```bash
ssh -i llave.pem ubuntu@IP
sudo apt update && sudo apt install -y awscli tmux
tmux new -s pipe                            # la sesión sigue si se cae tu internet
aws s3 sync s3://mi-proyecto/raw/ raw/
./pipeline.sh |& tee registro.log
aws s3 sync results/ s3://mi-proyecto/results/
exit                                        # y luego TERMINAR la instancia en la consola
```
`tmux` te salva: si se corta la conexión, vuelves con `tmux attach -t pipe`.

#### Entrar sin abrir el puerto 22
**Session Manager** abre una terminal desde el navegador, sin llave ni puerto abierto, y deja registro. Es más seguro que SSH.

#### Escalar y repartir
**Auto Scaling** agrega o quita instancias. **Elastic Load Balancing** reparte el tráfico. Juntos, en dos zonas, dan alta disponibilidad: es la arquitectura que más dibuja el examen.

### Errores comunes
- **Olvidar la instancia encendida un fin de semana.** Pon una alarma de presupuesto y termina al acabar.
- **"Connection timed out" en SSH.** El grupo de seguridad no permite tu IP, o tu IP cambió.
- **"Permission denied (publickey)".** Usuario equivocado: `ubuntu` en Ubuntu, `ec2-user` en Amazon Linux.
- **Perder la llave `.pem`.** Solo se descarga una vez.

### Ejercicios

**Ejercicio.** Alinear con STAR contra el genoma humano pide unos 32 GB de memoria. ¿Familia `c` o `r`?

**Solución.** `r`, optimizada para memoria. (STAR carga el índice completo en RAM.)

**Ejercicio.** Detuviste la instancia hace un mes y te siguen cobrando. ¿Por qué?

**Solución.** Por el disco EBS, que sigue guardado. Si ya no la necesitas, hay que **terminarla** y revisar que no queden discos sueltos.

**Ejercicio.** ¿Usarías spot para la base de datos de una clínica?

**Solución.** No: la pueden interrumpir en cualquier momento. Spot es para trabajos que se pueden pausar y reanudar.

**Ejercicio.** Un pipeline de 6 horas tolera interrupciones. Bajo demanda cuesta 0.504 USD por hora, y spot 0.18. ¿Cuánto ahorras en 20 corridas al mes?

**Solución.** Bajo demanda: 6 × 20 × 0.504 = 60.48 USD. Spot: 6 × 20 × 0.18 = 21.60 USD. Ahorras cerca de **39 USD al mes**, 64%.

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

### Más a fondo
#### Dentro de RDS
- Motores: PostgreSQL, MySQL, MariaDB, SQL Server, Oracle, Db2 y **Aurora** (la versión de Amazon, compatible con PostgreSQL y MySQL).
- **Multi-AZ**: una copia lista en otra zona. Es para **no caerse**, no para ir más rápido.
- **Réplicas de lectura**: copias para consultar. Son para **ir más rápido** en lecturas.
- Respaldos automáticos hasta 35 días y restauración a un minuto exacto.

Multi-AZ y réplica de lectura es una pregunta fija del examen.

#### Athena en la práctica
Tienes archivos en `s3://datos/sesiones/anio=2026/mes=03/`. Creas la tabla encima, sin mover nada:

```sql
CREATE EXTERNAL TABLE sesiones (
  id INT, paciente_id INT, ktv DOUBLE, costo DOUBLE
)
PARTITIONED BY (anio INT, mes INT)
STORED AS PARQUET
LOCATION 's3://datos/sesiones/';

MSCK REPAIR TABLE sesiones;          -- descubre las particiones

SELECT AVG(ktv) FROM sesiones WHERE anio = 2026 AND mes = 3;
```
Como filtras por partición, Athena solo abre la carpeta de marzo. Cobra 5 USD por TB leído, así que una consulta de 1 GB cuesta medio centavo.

#### CSV contra Parquet
| | CSV | Parquet |
|---|---|---|
| Se abre con el bloc de notas | sí | no |
| Guarda tipos de dato | no | sí |
| Tamaño | grande | 3 a 10 veces menor |
| Leer 2 columnas de 50 | lee todo | lee solo esas 2 |

En pandas: `df.to_parquet("sesiones.parquet")` y `pd.read_parquet(..., columns=["ktv"])`.

#### El lago y sus tres capas
- **Bronce**: tal como llegó.
- **Plata**: limpio y con tipos correctos.
- **Oro**: agregado, listo para el tablero.

Verás esta arquitectura en muchas ofertas de ingeniería de datos. Un lago sin catálogo ni orden se vuelve un **pantano**: nadie sabe qué hay.

#### Otros nombres que salen en el examen
ElastiCache (memoria, muy rápido), Neptune (grafos), DocumentDB (compatible con MongoDB), OpenSearch (búsqueda de texto), Kinesis (datos en vivo), QuickSight (tableros), EMR (Spark y Hadoop administrados), DMS (migrar bases).

### Errores comunes
- **Usar Multi-AZ para acelerar lecturas.** La copia de reserva clásica no atiende consultas.
- **Correr reportes pesados en la base de la aplicación.** La app se pone lenta para los pacientes.
- **Guardar millones de archivos de 10 KB en el lago.** Athena se vuelve lento. Junta en archivos de unos 128 MB o más.
- **DynamoDB para informes con JOIN.** No los tiene.

### Ejercicios

**Ejercicio.** ¿RDS, Redshift, DynamoDB o Athena? (a) sistema de citas; (b) informe anual sobre 8 años de historia, todos los días; (c) consultar una vez al mes unos logs en S3; (d) sesiones de usuarios de una app con millones de accesos.

**Solución.** (a) RDS, (b) Redshift, (c) Athena, (d) DynamoDB.

**Ejercicio.** ¿Por qué no correr los informes pesados directamente en la base de la aplicación?

**Solución.** Porque compiten por los recursos y vuelven lenta la operación diaria. Se copian los datos a un almacén aparte o a una réplica de lectura.

**Ejercicio.** Un reporte de Athena lee 200 GB en CSV cada día. ¿Cuánto cuesta al mes y qué dos cambios lo bajan?

**Solución.** 0.2 TB × 5 USD × 30 = **30 USD al mes**. Cambios: pasar a Parquet y pedir solo las columnas necesarias; y particionar por fecha para leer solo el día nuevo. Con los dos suele quedar en centavos.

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

### Más a fondo
#### Un README de arquitectura que se entiende
```mermaid
flowchart LR
  S[Secuenciador] -->|FASTQ + md5| R[(S3 raw/)]
  R --> E[EC2 spot: pipeline]
  E --> P[(S3 processed/)]
  E --> F[(S3 results/)]
  F --> A[Athena] --> T[Tablero]
```
Debajo, una tabla de cuatro columnas: servicio, para qué, por qué ese y no otro, y costo aproximado al mes. La columna **por qué ese** es la que lee un entrevistador.

#### Metadatos: el archivo que nadie hace
`metadata/muestras.csv`:
```texto
muestra,paciente_cod,condicion,tejido,fecha_extraccion,lote,lecturas
S01,P-014,tumor,colon,2026-02-10,1,31200455
S02,P-014,normal,colon,2026-02-10,1,29844120
```
Nada de nombres ni cédulas: solo un código. La tabla que relaciona código y persona vive en otro sitio, con otros permisos. La columna **lote** te salvará en RNA-seq.

#### Calcular el costo completo
No es solo guardar: también se paga por **peticiones** y por **sacar datos a internet** (los primeros 100 GB al mes son gratis; después, cerca de 0.09 USD por GB). Entrar datos es gratis. Mover datos entre S3 y EC2 de la **misma región** también es gratis: por eso conviene procesar donde están los datos.

#### Limpiar al terminar
Vacía y borra el bucket si no lo vas a usar, termina instancias, borra volúmenes e instantáneas, y mira *Billing, Bills* dos días después para confirmar que todo quedó en 0.

### Errores comunes
- **Subir datos de pacientes reales a tu cuenta personal.** Nunca. Usa datos públicos.
- **No verificar el `md5sum`.** Un FASTQ cortado puede dar resultados casi normales.
- **Capturas con tu número de cuenta visible.** Tápalo.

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


## Examen de la semana 9

1. ¿Quién aplica los parches del sistema operativo en una instancia EC2?
   - a) Nadie, se hace solo
   - b) El cliente
   - c) El fabricante del procesador
   - d) AWS

2. Agregar servidores automáticamente cuando sube la demanda y quitarlos después es...
   - a) durabilidad
   - b) elasticidad
   - c) latencia
   - d) alta disponibilidad

3. Un usuario tiene un `Allow` para borrar por su grupo y un `Deny` directo. ¿Puede borrar?
   - a) Sí: el grupo tiene prioridad
   - b) Sí: el Allow es más reciente
   - c) Depende del orden en el JSON
   - d) No: un Deny explícito siempre gana

4. Una función Lambda debe leer un bucket. ¿Cómo le das acceso?
   - a) Haciendo público el bucket
   - b) Con la cuenta raíz
   - c) Con una clave de acceso en el código
   - d) Con un rol de IAM asignado a la función

5. Datos que casi nunca se abren, deben guardarse 7 años y se puede esperar horas. ¿Qué clase de S3?
   - a) One Zone-IA
   - b) Intelligent-Tiering
   - c) Standard
   - d) Glacier Deep Archive

6. ¿Qué describe los "once nueves" de S3?
   - a) La disponibilidad
   - b) La durabilidad: probabilidad de no perder el objeto
   - c) El nivel de cifrado
   - d) La velocidad

7. Detuviste una instancia EC2. ¿Qué sigues pagando?
   - a) El sistema operativo
   - b) El volumen EBS
   - c) El cómputo
   - d) Nada

8. ¿Para cuál tarea sirve mejor una instancia spot?
   - a) El servidor web principal
   - b) La base de datos de un hospital
   - c) Un pipeline que puede reanudarse si se interrumpe
   - d) Un proceso que no puede detenerse

9. ¿Qué servicio consulta con SQL archivos que están en S3, sin servidores?
   - a) DynamoDB
   - b) Athena
   - c) RDS
   - d) ElastiCache

10. La aplicación hace muchas lecturas y la base RDS está saturada. ¿Qué agregas?
   - a) Multi-AZ
   - b) Más respaldos
   - c) Un grupo de seguridad
   - d) Réplicas de lectura

**Respuestas**

- 1b: EC2 es IaaS: AWS cuida el equipo y tú el sistema operativo hacia arriba.
- 2b: Elasticidad es crecer **y** encogerse según el uso.
- 3d: Primero se buscan los Deny. Si hay uno, se acabó.
- 4d: El rol entrega credenciales temporales que se renuevan solas.
- 5d: Es la más barata, y la espera está permitida por el enunciado.
- 6b: La disponibilidad de Standard es 99.99%.
- 7b: El disco existe aunque la máquina esté apagada.
- 8c: AWS puede retirarla con 2 minutos de aviso.
- 9b: Cobra por los datos que lee.
- 10d: Multi-AZ protege de caídas; las réplicas reparten las lecturas.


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

### Más a fondo
#### Un trabajo de Glue, línea por línea
```python
import sys
from awsglue.context import GlueContext
from pyspark.context import SparkContext
from pyspark.sql import functions as F

spark = GlueContext(SparkContext()).spark_session

# Extraer: del catálogo, sin escribir rutas
df = spark.table("clinica.sesiones_crudo")

# Transformar
limpio = (df.dropDuplicates(["id"])
            .withColumn("fecha", F.to_date("fecha"))
            .filter(F.col("fecha").isNotNull())
            .withColumn("kg", F.round(F.col("peso_pre") - F.col("peso_post"), 1))
            .withColumn("anio", F.year("fecha")).withColumn("mes", F.month("fecha")))

# Cargar: Parquet particionado
limpio.write.mode("overwrite").partitionBy("anio", "mes").parquet("s3://clinica/plata/sesiones/")
```
Si conoces pandas, lees PySpark: `withColumn` crea columnas, `filter` filtra, `groupBy().agg()` agrupa. La gran diferencia: Spark es **perezoso**. No hace nada hasta la última línea; antes solo arma el plan.

#### Glue Studio
La misma transformación con cajas y flechas. Genera el código anterior. Sirve para empezar o para equipos que no programan.

#### Dónde encaja
```texto
App (RDS) -> S3 bronce -> Glue Job -> S3 plata -> Glue Job -> Redshift -> QuickSight
                 \__ rastreador __ Catálogo __ Athena consulta cualquiera de las capas
```
Quien ordena los pasos y las horas es un **orquestador**: *Glue Workflows*, *Step Functions* o **Airflow**. Airflow aparece mucho en ofertas: sirve para definir en Python qué tarea va después de cuál y qué hacer si falla.

#### Cuatro propiedades de un buen ETL
1. **Idempotente**: si lo corres dos veces, el resultado es el mismo. No duplica.
2. **Con controles**: compara filas de entrada y de salida, y falla si algo no cuadra.
3. **Con registro**: qué corrió, cuándo, cuántas filas.
4. **Incremental**: procesa lo nuevo, no todo cada día. En Glue se llaman *job bookmarks*.

#### Calidad de datos que detiene el proceso
```python
import pandas as pd
def validar(df, minimo=100):
    reglas = {
        "hay suficientes filas":     len(df) >= minimo,
        "id sin repetir":            df["id"].is_unique,
        "fecha sin vacíos":          df["fecha"].notna().all(),
        "ktv entre 0.3 y 3":         df["ktv"].dropna().between(.3, 3).all(),
        "vacíos de ktv bajo 10%":    df["ktv"].isna().mean() < .10,
    }
    for r, ok in reglas.items(): print("OK   " if ok else "FALLA", r)
    if not all(reglas.values()): raise ValueError("Datos rechazados: no se cargan")
validar(pd.read_csv("sesiones.csv"))
```

### Errores comunes
- **Proceso que agrega filas cada vez que se repite.** Usa sobrescribir por partición o `MERGE`.
- **Terminar "con éxito" con 0 filas.** Pon un mínimo.
- **El rastreador cambia un tipo solo** porque llegó un texto en una columna de números. Define tú el esquema en producción.
- **Glue para 50 MB.** Tarda más arrancando que trabajando.

### Ejercicios

**Ejercicio.** ¿Glue o un script? (a) 300 MB diarios de una clínica; (b) 5 TB diarios de sensores; (c) unir 12 archivos de Excel.

**Solución.** (a) script, (b) Glue o Spark, (c) script o Power Query.

**Ejercicio.** Ayer entraron 10.000 filas y hoy 120. El proceso terminó "sin errores". ¿Qué le falta?

**Solución.** Validaciones: comparar el volumen con los días anteriores y avisar si cae mucho. Que no falle no significa que esté bien.

**Ejercicio.** Escribe `cargar(tabla, nuevas)`: une dos listas de diccionarios por `id`. Si el `id` ya existe, la versión **nueva** reemplaza a la vieja; si no, se agrega. Devuelve la lista ordenada por `id`. Debe ser idempotente: aplicarla dos veces da lo mismo.

**Solución.** 
```python
def cargar(tabla, nuevas):
    por_id = {f["id"]: f for f in tabla}
    por_id.update({f["id"]: f for f in nuevas})     # lo nuevo reemplaza
    return [por_id[k] for k in sorted(por_id)]
```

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

### Más a fondo
#### Los disparadores más usados
| Disparador | Ejemplo |
|---|---|
| **S3** | llega un archivo |
| **API Gateway** | alguien llama a una dirección web |
| **EventBridge** | todos los días a las 6 a. m., o cuando ocurre un evento en AWS |
| **SQS** | hay mensajes en una cola |
| **DynamoDB Streams** | cambió un registro |

#### Cómo se cobra
**Invocaciones** (0.20 USD por millón) más **GB-segundo**: memoria asignada por duración. Una función de 512 MB que tarda 2 segundos gasta 1 GB-segundo. Gratis cada mes, siempre: 1 millón de invocaciones y 400.000 GB-segundo.

Dato que sorprende: al subir la **memoria** también sube la CPU. A veces 1.024 MB termina en la mitad del tiempo que 512 MB y cuesta lo mismo.

#### Todos los límites juntos
| | Límite |
|---|---|
| Duración | 15 minutos |
| Memoria | 128 MB a 10 GB |
| Paquete en .zip | 250 MB descomprimido |
| Imagen de contenedor | 10 GB |
| Disco temporal `/tmp` | 512 MB, ampliable a 10 GB |
| Ejecuciones a la vez | 1.000 por región (se puede ampliar) |

Pandas y NumPy juntos rozan los 250 MB. Opciones: una **capa** ya preparada (*AWS SDK for pandas*) o una imagen de contenedor.

#### Bien escrita
```python
import json, os, urllib.parse, boto3
s3 = boto3.client("s3")                       # afuera: se reutiliza entre llamadas
DESTINO = os.environ["BUCKET_DESTINO"]        # configuración, no texto fijo

def lambda_handler(event, context):
    for r in event["Records"]:                # puede venir más de un archivo
        bucket = r["s3"]["bucket"]["name"]
        clave = urllib.parse.unquote_plus(r["s3"]["object"]["key"])
        print(json.dumps({"archivo": clave, "bytes": r["s3"]["object"]["size"]}))
        s3.copy_object(Bucket=DESTINO, Key=clave, CopySource={"Bucket": bucket, "Key": clave})
    return {"procesados": len(event["Records"])}
```
Tres detalles: el cliente se crea **fuera** para ahorrar en cada llamada; las claves con espacios o tildes llegan codificadas y hay que decodificarlas con `unquote_plus`; y lo que imprimes va a **CloudWatch Logs**, que es donde buscarás los errores.

#### Cuando falla
Si el disparador es asíncrono (S3), Lambda reintenta **2 veces**. Después el evento se pierde, salvo que configures una **cola de mensajes fallidos** (DLQ). Como puede ejecutarse dos veces para el mismo evento, tu función también debe ser **idempotente**.

### Errores comunes
- **Escribir en el mismo bucket que la dispara.** Bucle infinito y factura. Usa otro bucket o un prefijo distinto.
- **Tiempo límite por defecto: 3 segundos.** Súbelo.
- **Guardar datos en una variable global esperando que duren.** A veces siguen ahí, a veces no.
- **"Unable to import module".** Falta la librería en el paquete, o se instaló en Windows y Lambda corre en Linux.

### Ejercicios

**Ejercicio.** ¿Sirve Lambda para...? (a) avisar por correo cuando llega un archivo; (b) un alineamiento de 3 horas; (c) convertir una imagen a miniatura.

**Solución.** (a) sí, (b) no (límite de 15 minutos; usa AWS Batch o EC2), (c) sí.

**Ejercicio.** Tu función escribe su resultado en el **mismo** bucket que la activa. ¿Qué puede pasar?

**Solución.** Un ciclo infinito: cada archivo que escribe la vuelve a activar, y eso cuesta. Se usa otro bucket u otro prefijo.

**Ejercicio.** Escribe `lambda_handler(event, context)` que recorra **todos** los registros y devuelva `{"validos": [...], "rechazados": [...]}` con las claves. Es válida si termina en `_R1.fastq.gz` o `_R2.fastq.gz`.

**Solución.** 
```python
import re

def lambda_handler(event, context):
    r = {"validos": [], "rechazados": []}
    for reg in event["Records"]:
        clave = reg["s3"]["object"]["key"]
        ok = re.search(r"_R[12]\.fastq\.gz$", clave)
        r["validos" if ok else "rechazados"].append(clave)
    return r
```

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

### Más a fondo
#### Modelos de precio de cómputo
| Modelo | Descuento aprox. | Compromiso | Para |
|---|---|---|---|
| Bajo demanda | 0 | ninguno | pruebas, picos imprevistos |
| Savings Plans | hasta 72% | gastar X por hora, 1 o 3 años | uso constante, con libertad de cambiar de tipo |
| Instancias reservadas | hasta 72% | tipo y región, 1 o 3 años | bases RDS estables |
| Spot | hasta 90% | ninguno, te la pueden quitar | trabajos que se reanudan |
| Host dedicado | más caro | servidor físico completo | licencias o normas que lo exigen |

#### La calculadora de precios
Entra a `calculator.aws`, agrega servicios, elige región y cantidad, y te da el costo mensual con un enlace para compartir. No pide cuenta. Practica con: una `t3.small` 24 horas, 50 GB de EBS y 100 GB en S3. Verás que el cómputo es casi todo el costo.

#### Las herramientas de costo, sin confundirlas
- **Pricing Calculator**: estimar **antes**.
- **Budgets**: avisar al acercarse a un límite.
- **Cost Explorer**: analizar lo **ya gastado** y proyectar.
- **Cost and Usage Report**: el detalle línea por línea.
- **Trusted Advisor**: recomienda qué apagar.
- **Compute Optimizer**: recomienda un tamaño mejor.

#### Etiquetas que sirven
`Proyecto=rnaseq-colon`, `Entorno=pruebas`, `Responsable=samuel`. Luego las activas como **etiquetas de asignación de costos** en Billing; si no, no aparecen en los informes. Este paso lo olvida casi todo el mundo.

#### Seguridad: qué servicio hace qué
| Necesidad | Servicio |
|---|---|
| ¿Quién hizo qué? | CloudTrail |
| ¿La configuración cumple las reglas? | Config |
| ¿Hay actividad sospechosa? | GuardDuty |
| ¿Mis servidores tienen vulnerabilidades? | Inspector |
| ¿Hay cédulas o datos personales en S3? | Macie |
| Guardar contraseñas y rotarlas | Secrets Manager |
| Descargar certificados e informes de cumplimiento | Artifact |
| Verlo todo junto | Security Hub |

#### Lista contra cargos accidentales
1. Presupuesto con alerta al 50, 80 y 100%.
2. Al terminar cada práctica: instancias, volúmenes, instantáneas, IP elásticas, NAT Gateway, bases RDS.
3. Mira **todas** las regiones: lo que creaste en Ohio no se ve desde Virginia.
4. Un **NAT Gateway** cuesta más de 30 USD al mes solo por existir. Es la sorpresa más común.

#### Evitar cobros por accidente
Las causas típicas de una factura inesperada: una instancia EC2 o una base RDS que quedó encendida, discos EBS y copias que sobreviven a la instancia, una IP pública sin usar, una puerta NAT, y pruebas en **otra región** que ya olvidaste.

Rutina al terminar cada práctica: abre **Billing**, mira *Bills* por servicio y región, borra lo que creaste y confirma que tu presupuesto de alerta sigue activo. Las condiciones de la capa gratuita cambian; revisa las de tu cuenta en *Billing, Free Tier* antes de empezar.

### Errores comunes
- **Pensar que Budgets apaga cosas.** Solo avisa (puedes configurarle acciones, pero no vienen puestas).
- **Comprar un compromiso de 3 años para un proyecto de 3 meses.**
- **Guardar contraseñas en variables de entorno a la vista de todos.** Usa Secrets Manager.
- **Confundir Inspector (vulnerabilidades) con GuardDuty (amenazas en curso).**

### Ejercicios

**Ejercicio.** ¿CloudTrail o CloudWatch? (a) "¿quién borró el bucket?"; (b) "avísame si la CPU pasa de 80%".

**Solución.** (a) CloudTrail, (b) CloudWatch.

**Ejercicio.** ¿Qué pilar se refuerza al poner la base de datos en dos zonas de disponibilidad?

**Solución.** Fiabilidad.

**Ejercicio.** Tienes un servidor que corre todo el año sin parar, un pipeline nocturno reanudable y un entorno de pruebas que se usa 2 horas a la semana. ¿Qué modelo de precio para cada uno?

**Solución.** Servidor constante: **Savings Plan**. Pipeline reanudable: **spot**. Pruebas: **bajo demanda**, y apagarlo al terminar.

**Ejercicio.** ¿Config, CloudTrail o Macie? (a) avisar si alguien hace público un bucket; (b) saber quién lo hizo; (c) encontrar cédulas en archivos.

**Solución.** (a) Config, que evalúa la configuración contra reglas. (b) CloudTrail. (c) Macie.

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

### Más a fondo
#### Diccionario de servicios por familia
**Cómputo**: EC2 (servidor), Lambda (función), Fargate (contenedores sin servidor), ECS y EKS (orquestar contenedores; EKS es Kubernetes), Batch (trabajos por lotes), Elastic Beanstalk (subes tu app y él arma todo), Lightsail (servidor sencillo de precio fijo).

**Almacenamiento**: S3 (objetos), EBS (disco de una instancia), EFS (carpeta compartida Linux), FSx (Windows y alto rendimiento), Storage Gateway (puente con tu centro de datos), AWS Backup.

**Redes**: VPC (red privada), Route 53 (nombres), CloudFront (contenido cerca del usuario), API Gateway, Direct Connect (cable dedicado), VPN, ELB (reparte tráfico), Global Accelerator.

**Integración**: SQS (cola: un mensaje, un receptor), SNS (aviso: un mensaje, muchos), EventBridge (eventos), Step Functions (pasos en orden).

**Gestión**: CloudWatch, CloudTrail, CloudFormation, Systems Manager, Organizations (varias cuentas, factura única), Control Tower.

**Inteligencia artificial**: SageMaker AI (entrenar modelos), Bedrock (modelos generativos por API), Comprehend (texto), Rekognition (imágenes), Textract (extraer de documentos), Transcribe, Polly, Translate, Lex (chatbots), Amazon Q (asistente).

**Migración**: DMS (bases de datos), Application Migration Service, DataSync y la familia Snow.

#### Planes de soporte
AWS renovó sus planes. Desde el **1 de enero de 2027** quedan así:

| Plan | Lo que debes recordar |
|---|---|
| Basic | gratis; documentación, foros y ayuda con la facturación |
| Business Support+ | desde 29 USD al mes; 24 horas todos los días; respuesta crítica en 30 minutos |
| Enterprise | desde 5.000 USD al mes; asesor técnico dedicado (TAM); respuesta crítica en 15 minutos |
| Unified Operations | desde 50.000 USD al mes; para operaciones críticas; respuesta en 5 minutos |

Los planes **Developer**, **Business** y **Enterprise On-Ramp** se retiran en esa fecha. Muchos cursos y simulacros todavía los mencionan, y el examen puede tardar en actualizarse: reconoce los dos grupos de nombres. La pista que no cambia es **TAM = Enterprise**.

#### Marco de adopción (CAF): 6 perspectivas
Negocio, Personas y Gobierno (lado empresarial); Plataforma, Seguridad y Operaciones (lado técnico). Suele salir una pregunta.

#### Las "R" de la migración
*Rehost* (mover tal cual), *replatform* (pequeños ajustes), *refactor* (rediseñar), *repurchase* (cambiar por un SaaS), *retire* (apagar), *retain* (dejar donde está), *relocate* (mover sin cambios a nivel de virtualización).

### Errores comunes
- **SNS y SQS al revés.** SNS **N**otifica a muchos; SQS es una **Q** de *queue*, cola.
- **CloudFront y CloudFormation.** Uno reparte contenido, el otro crea infraestructura.
- **EBS para compartir entre servidores.** Eso es EFS.
- **Estudiar la configuración de cada servicio.** Este examen pide reconocer.

### Ejercicios

**Ejercicio.** Un pipeline genómico debe correr cientos de tareas de 2 horas y apagarse al terminar. ¿Lambda, Batch o EC2 fija?

**Solución.** AWS Batch: lanza las máquinas necesarias, corre la cola y las apaga. Nextflow tiene integración directa con él.

**Ejercicio.** "Las imágenes de la web cargan lento en Asia y el servidor está en Virginia". ¿Qué servicio?

**Solución.** CloudFront: guarda copias cerca del usuario.

**Ejercicio.** "Recibir recomendaciones para ahorrar y cerrar huecos de seguridad". ¿Qué servicio?

**Solución.** Trusted Advisor.

**Ejercicio.** Empareja: (1) red privada propia; (2) mismo aviso a 5 sistemas; (3) contenedores sin manejar servidores; (4) extraer datos de facturas escaneadas; (5) crear 20 recursos desde un archivo.

**Solución.** (1) VPC. (2) SNS. (3) Fargate. (4) Textract. (5) CloudFormation.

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

### Más a fondo
#### Simulacro disponible aquí
En **Repasar, Exámenes** hay una práctica del CLF-C02 en español, con reloj y explicación de cada respuesta. Haz esa y luego la oficial gratuita de AWS Skill Builder (20 preguntas).

#### Cómo leer una pregunta de AWS
*"Una empresa quiere ejecutar código en respuesta a la carga de imágenes, **con el menor esfuerzo operativo**. ¿Qué servicio cumple?"*
1. **Qué hace**: ejecutar código por un evento.
2. **Condición**: menor esfuerzo operativo, es decir, sin servidores.
3. Descartas EC2 (administras), ECS (más piezas). Queda **Lambda**.

#### Frases y lo que esconden
| Frase | Pista |
|---|---|
| más rentable, uso predecible de 3 años | Savings Plans o reservada |
| tolera interrupciones | spot |
| muy duradero | S3 |
| milisegundos, clave-valor | DynamoDB |
| cumplir normas, descargar informes | Artifact |
| varias cuentas, una factura | Organizations |
| sin cambios en el código | rehost o Aurora compatible |

#### Qué cuenta y qué no
De las 65 preguntas, **15 no puntúan** (son de prueba) y no sabes cuáles. Responde todas con la misma atención y no te asustes con una rarísima: quizá es de esas.

### Errores comunes
- **Cambiar respuestas a última hora sin razón.** Cámbiala solo si recordaste algo concreto.
- **No leer "elija DOS".** La pregunta con una sola marcada cuenta como mala.
- **Responder con lo que harías tú** y no con lo que AWS recomienda.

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

### Más a fondo
#### Pasos para agendar
1. Crea tu cuenta en **AWS Certification** (`aws.amazon.com/certification`), con correo personal.
2. Nombre idéntico al documento.
3. Elige CLF-C02, idioma español, y centro o en línea con Pearson VUE.
4. Paga o ingresa el cupón.
5. Haz la prueba del sistema si es en línea.

#### Documentos y reglas
Un documento oficial vigente con foto y firma. En línea: mesa vacía, sin relojes, sin audífonos y nadie en el cuarto. Te piden fotos del lugar antes de empezar. Puedes entrar hasta 30 minutos antes.

#### Después de aprobar
La certificación dura **3 años**. Recibes una insignia de Credly para LinkedIn y un **50% de descuento** en tu siguiente examen de AWS. Si piensas en ingeniería de datos, el siguiente paso natural es *Data Engineer Associate*.

#### ¿Vale la pena para ti?
Es una certificación básica: abre la conversación, no demuestra que sepas construir. Lo que convence es la certificación **más** un proyecto en la nube como el de la sesión 9.6. Si solo puedes pagar un examen y buscas trabajo de analista, prioriza PL-300.

### Errores comunes
- **Presentarlo sin haber abierto nunca la consola.** Se puede aprobar, pero en la entrevista se nota.
- **Olvidar la zona horaria** al agendar en línea.
- **Pagar un curso caro.** AWS Skill Builder tiene la preparación oficial gratis, en español.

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


## Examen de la semana 10

1. ¿Qué significa que un ETL sea idempotente?
   - a) Solo se puede ejecutar una vez
   - b) Ejecutarlo dos veces deja el mismo resultado
   - c) Corre más rápido la segunda vez
   - d) No necesita servidores

2. ¿Qué hace un rastreador (crawler) de Glue?
   - a) Transforma los datos
   - b) Copia S3 a Redshift
   - c) Borra duplicados
   - d) Recorre los datos y registra su estructura en el catálogo

3. ¿Cuál tarea **no** cabe en Lambda?
   - a) Un alineamiento de 40 minutos
   - b) Validar el nombre de un archivo
   - c) Crear una miniatura
   - d) Enviar un aviso

4. Tu Lambda se dispara cuando llega un archivo al bucket A y escribe el resultado en el bucket A. ¿Qué riesgo hay?
   - a) Que S3 rechace el archivo
   - b) Que Lambda tarde más
   - c) Ninguno
   - d) Un bucle infinito que dispara la función una y otra vez

5. ¿Qué herramienta te avisa antes de pasarte de 10 USD?
   - a) Cost and Usage Report
   - b) AWS Budgets
   - c) CloudTrail
   - d) Pricing Calculator

6. ¿Qué servicio busca datos personales en tus archivos de S3?
   - a) Inspector
   - b) GuardDuty
   - c) Shield
   - d) Macie

7. Uso de cómputo constante por 3 años y quieres cambiar de tipo de instancia cuando haga falta. ¿Qué eliges?
   - a) Host dedicado
   - b) Savings Plan de cómputo
   - c) Spot
   - d) Bajo demanda

8. Un mensaje debe llegar a la vez a correo, a una cola y a una función. ¿Qué servicio?
   - a) Route 53
   - b) SNS
   - c) SQS
   - d) Step Functions

9. ¿Qué servicio crea infraestructura a partir de una plantilla?
   - a) CloudFront
   - b) CloudWatch
   - c) CloudTrail
   - d) CloudFormation

10. Una pregunta pide "el menor esfuerzo operativo". ¿Qué tipo de respuesta suele ganar?
   - a) Una solución propia
   - b) El servicio más barato
   - c) EC2 con más memoria
   - d) El servicio administrado o sin servidor

**Respuestas**

- 1b: Evita duplicados cuando se reintenta después de una falla.
- 2d: La transformación la hace el trabajo (job).
- 3a: El máximo es 15 minutos por ejecución.
- 4d: Escribe en otro bucket, o limita el disparador a un prefijo distinto.
- 5b: Avisa. No apaga los recursos.
- 6d: Inspector busca vulnerabilidades y GuardDuty, actividad sospechosa.
- 7b: Te comprometes a un gasto por hora, no a un tipo de máquina.
- 8b: SNS publica una vez y entrega a muchos suscriptores.
- 9d: Es infraestructura como código.
- 10d: Menos operación significa que AWS hace más por ti.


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

### Más a fondo
#### Qué pasa cuando escribes `docker run`
1. Docker busca la imagen en tu equipo.
2. Si no está, la descarga del registro (por defecto, Docker Hub).
3. Crea un contenedor: la imagen más una capa vacía donde se puede escribir.
4. Ejecuta el comando.
5. **Cuando el comando termina, el contenedor se detiene.** Por eso `docker run ubuntu` "no hace nada": no le diste tarea.

#### Estados de un contenedor
```texto
create -> created -> start -> running -> stop -> exited -> rm -> (no existe)
```
| Quiero | Comando |
|---|---|
| Ver los que corren | `docker ps` |
| Ver todos | `docker ps -a` |
| Leer qué imprimió | `docker logs nombre` |
| Entrar a uno que corre | `docker exec -it nombre bash` |
| Ver cuánta memoria usa | `docker stats` |
| Bajar sin ejecutar | `docker pull imagen:etiqueta` |
| Limpiar lo que no uso | `docker system prune` (pide confirmación) |

Con `--name mi-app` le pones nombre; si no, Docker inventa uno como `sleepy_einstein`.

#### Leer el nombre de una imagen
`quay.io/biocontainers/samtools:1.21--h50ea8bc_0` es: registro, organización, imagen y etiqueta. Sin registro, asume Docker Hub. Sin etiqueta, asume `latest`, que **no** significa "la más nueva": es solo un nombre, y puede cambiar mañana.

Para la máxima exactitud se usa el **digest** (`imagen@sha256:...`), que identifica el contenido byte por byte.

#### Contenedores en un clúster
En los centros de cómputo de universidades no te dejan usar Docker, porque da permisos de administrador. Usan **Apptainer** (antes Singularity), que corre las mismas imágenes: `apptainer pull docker://quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0`. Conocer el nombre suma en entrevistas de bioinformática.

#### Docker Desktop y su licencia
Es gratis para uso personal, educación y empresas pequeñas; las grandes pagan. Alternativa: instalar Docker Engine directamente dentro de WSL2, que es gratuito.

### Errores comunes
- **"Cannot connect to the Docker daemon".** Docker Desktop no está abierto, o falta activar la integración con tu Ubuntu en *Settings, Resources, WSL integration*.
- **"port is already allocated".** Otro programa usa ese puerto. Cambia el de la izquierda.
- **El disco se llena.** Imágenes viejas acumuladas: `docker system df` lo muestra.
- **Imagen de otra arquitectura.** En un Mac con chip M, agrega `--platform linux/amd64`.

### Ejercicios

**Ejercicio.** ¿Qué diferencia hay entre `docker rm` y `docker rmi`?

**Solución.** `rm` elimina **contenedores**; `rmi` elimina **imágenes**.

**Ejercicio.** ¿Por qué `fastqc:0.12.1` y no `fastqc:latest`?

**Solución.** `latest` cambia con el tiempo. Mañana tu análisis podría dar otro resultado sin que tocaras nada. Con versión fija, es reproducible.

**Ejercicio.** Ejecutas `docker ps` y no aparece tu contenedor. ¿Se perdió?

**Solución.** `docker ps` muestra solo los que están corriendo. Con `docker ps -a` ves también los detenidos.

**Ejercicio.** Ejecutas `docker run -d python:3.12-slim` y al instante aparece como *Exited*. ¿Por qué y cómo lo dejas vivo para explorar?

**Solución.** Su comando por defecto es abrir Python; sin una terminal conectada, termina enseguida. Para explorar: `docker run -it --rm python:3.12-slim bash`.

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

### Más a fondo
#### Capas: el mismo cambio, dos velocidades
```dockerfile
# Lento: cualquier cambio en tu código reinstala todo
COPY . .
RUN pip install -r requirements.txt

# Rápido: solo reinstala si cambia requirements.txt
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
```
En el segundo, cambiar una línea de tu script construye en 1 segundo en lugar de 2 minutos.

#### Instalar paquetes del sistema sin engordar
```dockerfile
RUN apt-get update \
 && apt-get install -y --no-install-recommends procps curl \
 && rm -rf /var/lib/apt/lists/*
```
Todo en **un solo** `RUN`. Si borras en otra instrucción, el archivo sigue ocupando espacio en la capa anterior. Es como tachar una página: sigue en el cuaderno.

#### COPY o ADD
Usa `COPY`. `ADD` además descomprime `.tar` y descarga direcciones: hace cosas que no se ven a simple vista.

#### CMD y ENTRYPOINT con ejemplos
| Dockerfile | `docker run img` | `docker run img --ayuda` |
|---|---|---|
| `CMD ["python","a.py"]` | `python a.py` | intenta ejecutar `--ayuda` y falla |
| `ENTRYPOINT ["python","a.py"]` | `python a.py` | `python a.py --ayuda` |
| `ENTRYPOINT ["python","a.py"]` y `CMD ["--ver"]` | `python a.py --ver` | `python a.py --ayuda` |

Para una herramienta de línea de comandos, el tercero es el mejor: tiene un valor por defecto y acepta otros. Usa siempre la forma con corchetes: así el programa recibe la señal de apagado y cierra bien.

#### Elegir la base
| Base | Tamaño aprox. | Nota |
|---|---|---|
| `python:3.12` | 1 GB | trae compiladores |
| `python:3.12-slim` | 130 MB | la mejor opción por defecto |
| `python:3.12-alpine` | 50 MB | usa otra librería base (musl): pandas y NumPy pueden dar problemas o tardar en instalar |

#### Construcción en varias etapas
```dockerfile
FROM python:3.12 AS armado
COPY requirements.txt .
RUN pip install --prefix=/instalado -r requirements.txt

FROM python:3.12-slim
COPY --from=armado /instalado /usr/local
COPY src/ /app/
CMD ["python", "/app/analisis.py"]
```
La primera etapa tiene los compiladores; la final, solo el resultado.

### Errores comunes
- **Olvidar el punto final** en `docker build -t x .`
- **Poner contraseñas en `ENV` o `ARG`.** Quedan en la imagen para siempre, visibles con `docker history`.
- **No tener `.dockerignore`.** Copias `.venv` y `.git`: la imagen pesa gigas y se rompe.
- **`RUN cd /app`.** No dura: cada RUN empieza de nuevo. Usa `WORKDIR`.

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

**Ejercicio.** Tu imagen pesa 2.4 GB. Nombra cuatro formas de reducirla.

**Solución.** (1) Base `slim`. (2) `.dockerignore` con datos, `.git` y `.venv`. (3) `--no-cache-dir` y borrar las listas de apt en el mismo RUN. (4) Varias etapas. Con `docker history imagen` ves qué capa pesa más, y empiezas por esa.

**Ejercicio.** ¿Qué imprime `docker run img hola` si el Dockerfile termina en `ENTRYPOINT ["echo"]` y `CMD ["chao"]`?

**Solución.** `hola`. El argumento que escribes reemplaza el CMD, y el ENTRYPOINT queda. Sin argumento imprimiría `chao`.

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

### Más a fondo
#### Tres formas de guardar
| | Montar carpeta | Volumen | tmpfs |
|---|---|---|---|
| Dónde vive | tu carpeta | lo maneja Docker | memoria |
| Se ve desde Windows | sí | no fácil | no |
| Para | datos de análisis, código en desarrollo | bases de datos | secretos, temporales |
| Se crea con | `-v "$PWD/datos":/datos` | `-v pgdatos:/var/lib/...` | `--tmpfs /tmp` |

`--mount` dice lo mismo con más palabras y **da error si la carpeta no existe**; `-v` la crea vacía en silencio, y luego no entiendes por qué no hay datos:
```bash
docker run --mount type=bind,source="$PWD/datos",target=/datos,readonly imagen
```

#### Rutas en Windows
Desde WSL, trabaja en `~/proyecto` y usa `$PWD`. En PowerShell es `${PWD}`. Montar `/mnt/c/...` funciona pero va lento.

#### Respaldar un volumen
```bash
docker run --rm -v pgdatos:/d -v "$PWD":/salida alpine tar czf /salida/pgdatos.tgz -C /d .
```
Un contenedor pequeño monta los dos y copia de uno a otro. Para PostgreSQL es mejor `pg_dump`.

#### Redes
- **bridge** (por defecto): red privada. En la que Docker crea sola, los contenedores **no** se encuentran por nombre. En una que crees tú, sí.
- **host**: usa la red de tu equipo directamente. Sin `-p`.
- **none**: sin red. Útil para correr algo en lo que no confías.

```bash
docker network create clinica
docker run -d --name db --network clinica -e POSTGRES_PASSWORD=clave postgres:17
docker run --rm -it --network clinica postgres:17 psql -h db -U postgres
```
El segundo contenedor llega al primero escribiendo `db`.

#### Tres "localhost" distintos
- En tu navegador: tu equipo.
- Dentro de un contenedor: ese contenedor.
- Para llegar **desde** un contenedor **a tu equipo**: `host.docker.internal` (en Docker Desktop).

#### ¿Quién puede entrar?
`-p 5432:5432` abre el puerto a toda tu red local. Para que solo tú entres: `-p 127.0.0.1:5432:5432`.

### Errores comunes
- **Los archivos de salida quedan de `root`.** Usa `-u $(id -u):$(id -g)`.
- **Montar encima de una carpeta con contenido.** La tuya **tapa** lo que traía la imagen.
- **Rutas con espacios sin comillas.** `"$PWD/datos"` siempre entre comillas.
- **Volúmenes sin nombre** acumulados. `docker volume ls` y `docker volume prune`.

### Ejercicios

**Ejercicio.** Ejecutas `-p 5000:80`. ¿Qué dirección abres en tu navegador?

**Solución.** `http://localhost:5000`. El número de la izquierda es el de tu equipo.

**Ejercicio.** Tu app en un contenedor intenta conectarse a la base en `localhost:5432` y falla, aunque la base corre en otro contenedor. ¿Por qué?

**Solución.** `localhost` es el propio contenedor de la app. Deben estar en la misma red y usar el **nombre** del contenedor de la base: `db:5432`.

**Ejercicio.** Ejecutas `docker run -v datos:/datos imagen` esperando ver tu carpeta `datos` y aparece vacía. ¿Qué pasó?

**Solución.** Sin ruta (`./datos` o `$PWD/datos`), Docker entiende que `datos` es el nombre de un **volumen** y crea uno nuevo, vacío. Escribe `-v "$PWD/datos":/datos`.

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

### Más a fondo
#### Un compose completo, comentado
```yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_USER: ana
      POSTGRES_PASSWORD: ${DB_PASSWORD:?Falta DB_PASSWORD en .env}
      POSTGRES_DB: clinica
    volumes:
      - pgdatos:/var/lib/postgresql/data
      - ./init:/docker-entrypoint-initdb.d:ro   # .sql que corren la primera vez
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ana -d clinica"]
      interval: 5s
      retries: 10

  app:
    build: .
    environment:
      DB_URL: postgresql://ana:${DB_PASSWORD}@db:5432/clinica
    depends_on:
      db: { condition: service_healthy }
    restart: unless-stopped
    ports: ["127.0.0.1:8000:8000"]

volumes:
  pgdatos:
```
Lo que casi todos fallan: los archivos de `./init` corren **solo si el volumen está vacío**. Si cambias el .sql y no pasa nada, es por eso.

#### Desarrollo y producción
Un segundo archivo cambia solo lo necesario:
```yaml
# compose.override.yaml se aplica solo, en tu equipo
services:
  app:
    volumes: ["./src:/app/src"]          # editas y se ve sin reconstruir
    command: fastapi dev src/api.py --host 0.0.0.0
```
En producción: `docker compose -f compose.yaml -f compose.prod.yaml up -d`. Ahí no montas código, no abres el puerto de la base y fijas versiones exactas.

#### Varias copias
`docker compose up -d --scale trabajador=3` levanta 3 réplicas. Solo funciona si el servicio **no** fija un puerto de tu equipo: tres no pueden usar el mismo. Para escalar en varias máquinas ya se usa **Kubernetes**.

#### Comandos del día a día
| Comando | Para |
|---|---|
| `docker compose up -d --build` | levantar y reconstruir |
| `docker compose ps` | estado y salud |
| `docker compose logs -f --tail 50 app` | últimas 50 líneas y seguir |
| `docker compose run --rm app pytest` | tarea de una sola vez |
| `docker compose config` | ver el archivo final con variables resueltas |

### Errores comunes
- **Tabuladores en YAML.** Solo espacios. El mensaje suele ser poco claro.
- **Subir `.env` a Git.** Sube un `.env.example` con los nombres y sin valores.
- **`version: "3"` al inicio.** Ya no se usa y muestra una advertencia.
- **Cambiar el código y no ver el cambio.** Falta `--build` o montar la carpeta.

### Ejercicios

**Ejercicio.** En Adminer, ¿qué escribes en el campo *Servidor*?

**Solución.** `db`, el nombre del servicio. No `localhost`.

**Ejercicio.** Hiciste `docker compose down -v` y perdiste las tablas. ¿Qué pasó?

**Solución.** `-v` borra los volúmenes, que es donde estaban los datos. Usa `down` sin `-v`.

**Ejercicio.** Cambiaste la contraseña en `.env`, hiciste `up -d` y PostgreSQL la rechaza. ¿Por qué?

**Solución.** La contraseña se define solo al **crear** la base, la primera vez. El volumen ya existe con la anterior. O la cambias con `ALTER USER` dentro de la base, o, si no te importan los datos, `down -v` y vuelves a levantar.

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

### Más a fondo
#### Encontrar todas las dependencias
- **Python**: no uses `pip freeze` de tu entorno general, que trae 300 paquetes. Crea uno nuevo, corre tu script e instala lo que vaya pidiendo. O usa `pipreqs carpeta/`, que lee tus `import`.
- **R**: `renv::init()` y `renv::snapshot()` escriben `renv.lock` con las versiones exactas.
- **Del sistema**: aparecen como errores al compilar.

| Error | Paquete de Ubuntu |
|---|---|
| `libxml/tree.h` | `libxml2-dev` |
| `curl/curl.h` | `libcurl4-openssl-dev` |
| `openssl/ssl.h` | `libssl-dev` |
| `zlib.h` | `zlib1g-dev` |
| `hb-ft.h` (textshaping) | `libharfbuzz-dev libfribidi-dev` |

#### Dockerfile para un proyecto en R
```dockerfile
FROM rocker/r-ver:4.4.2
RUN apt-get update && apt-get install -y --no-install-recommends \
      libxml2-dev libcurl4-openssl-dev libssl-dev && rm -rf /var/lib/apt/lists/*
WORKDIR /proyecto
COPY renv.lock .
RUN R -e "install.packages('renv'); renv::restore()"
COPY R/ R/
ENTRYPOINT ["Rscript", "R/analisis.R"]
```
`rocker/r-ver` instala los paquetes desde una **fotografía de CRAN** de la fecha de esa versión: la misma imagen da las mismas versiones dentro de dos años.

#### Fijar versiones, en serio
| Escribes | Qué garantiza |
|---|---|
| `pandas` | nada |
| `pandas>=2` | casi nada |
| `pandas==2.2.3` | esa versión, pero no las que ella usa |
| `pip freeze` completo | todas |
| `uv.lock` o `pip-tools` con hash | todas, y que el archivo sea el mismo |

#### Semilla y resultados iguales
Aun con las mismas versiones, los decimales finales pueden variar por la librería matemática (BLAS) y el número de hilos. Es normal en el sexto decimal. No lo es en el segundo: ahí revisa la semilla y el orden de las filas.

### Errores comunes
- **Instalar paquetes de R con la última versión dentro del Dockerfile.** En seis meses no construye.
- **Rutas fijas** como `read.csv("C:/Users/...")`. Recibe la ruta como argumento.
- **Copiar los datos dentro de la imagen.** Se montan; así la imagen es pequeña y no lleva datos sensibles.
- **Probar solo en tu equipo.** Constrúyela en otro, o con `--no-cache`, antes de darla por buena.

### Ejercicios

**Ejercicio.** Tu contenedor dice "ModuleNotFoundError: No module named 'sklearn'", pero en tu equipo funciona. ¿Qué faltó?

**Solución.** Está instalada en tu equipo, pero no en `requirements.txt`. Ojo con el nombre: se instala como `scikit-learn` y se importa como `sklearn`.

**Ejercicio.** El resultado en el contenedor difiere en el sexto decimal. ¿Qué revisas?

**Solución.** Primero, que las versiones sean las mismas y que haya semilla fija. Si aún así difiere en decimales muy pequeños, es normal por diferencias de cálculo: compara con una tolerancia (`np.allclose`).

**Ejercicio.** Al construir, `pip install` falla compilando un paquete con *gcc: command not found*. Da dos soluciones.

**Solución.** (1) Instalar `build-essential` (mejor en una primera etapa, para que no quede en la imagen final). (2) Usar una versión del paquete que ya venga compilada para tu versión de Python: a menudo basta con bajar de Python 3.14 a 3.12.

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

### Más a fondo
#### Guardar el modelo con su ficha
```python
import joblib, sklearn, json, datetime
joblib.dump(modelo, "modelo.joblib")
json.dump({
    "fecha": str(datetime.date.today()),
    "sklearn": sklearn.__version__,
    "variables": list(X.columns),
    "auc_validacion": round(auc, 3),
    "datos": "BRCA, 801 muestras, commit a1b2c3",
    "no_usar_para": "diagnóstico clínico"
}, open("modelo.json", "w"), indent=2, ensure_ascii=False)
```
Al predecir, compara `sklearn.__version__` con la ficha y avisa si no coincide.

#### Validar la entrada antes de predecir
```python
import pandas as pd
def revisar(df, esperadas):
    faltan = [c for c in esperadas if c not in df.columns]
    if faltan: raise SystemExit(f"Faltan columnas: {', '.join(faltan)}")
    d = df[esperadas]                              # mismo orden que al entrenar
    if d.isna().any().any(): print("Aviso: hay vacíos en", list(d.columns[d.isna().any()]))
    return d
print(revisar(pd.DataFrame({"b": [1, None], "a": [3, 4], "otra": [0, 0]}), ["a", "b"]))
```
El **orden** de las columnas importa. Muchos modelos no se quejan si vienen cambiadas: solo predicen mal.

#### ¿Publicar la imagen o el Dockerfile?
- **Dockerfile en GitHub**: siempre. Muestra cómo lo hiciste y pesa nada.
- **Imagen en Docker Hub o GitHub Packages**: además, si quieres que se pruebe con un solo comando. Fija la etiqueta con versión.

Con GitHub Actions puedes construirla y publicarla sola en cada versión: es tu primer paso de **integración continua**, y se ve muy bien en un portafolio.

### Errores comunes
- **Entrenar dentro del `docker run`** cada vez. Entrena aparte y guarda el modelo.
- **Subir un modelo de 500 MB a Git.** Usa *Releases* de GitHub o Hugging Face.
- **No decir qué formato espera el CSV.** Incluye un archivo de ejemplo pequeño.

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


## Examen de la semana 11

1. ¿Qué diferencia una imagen de un contenedor?
   - a) Son lo mismo
   - b) La imagen corre y el contenedor no
   - c) El contenedor se guarda en Docker Hub
   - d) La imagen es la plantilla fija y el contenedor una ejecución de ella

2. ¿Qué significa la etiqueta `latest`?
   - a) Que la imagen está verificada
   - b) La versión más estable
   - c) Es solo un nombre por defecto; puede cambiar y no garantiza nada
   - d) La versión más nueva, siempre

3. ¿Por qué se copia `requirements.txt` antes que el código?
   - a) Por seguridad
   - b) Para que la imagen pese menos
   - c) Porque pip lo exige
   - d) Para que cambiar el código no obligue a reinstalar las librerías

4. Un Dockerfile tiene `RUN descargar archivo_de_1GB` y después `RUN rm archivo_de_1GB`. ¿Cuánto ocupa?
   - a) Depende del registro
   - b) 1 GB de más, porque quedó en la capa anterior
   - c) Medio GB
   - d) Nada, porque se borró

5. En `-p 8080:80`, ¿cuál es el puerto de tu equipo?
   - a) Los dos
   - b) Ninguno
   - c) 80
   - d) 8080

6. Tu app en un contenedor usa `localhost:5432` para llegar a la base, que está en otro contenedor. ¿Qué cambias?
   - a) El puerto a 5433
   - b) `localhost` por el nombre del servicio de la base
   - c) Reinicias Docker
   - d) Usas `127.0.0.1`

7. ¿Qué hace `docker compose down -v`?
   - a) Muestra la versión
   - b) Baja los servicios y conserva los datos
   - c) Valida el archivo
   - d) Baja los servicios y borra los volúmenes con sus datos

8. Cambiaste `init.sql`, pero la base no lo aplica al reiniciar. ¿Por qué?
   - a) Falta reconstruir la imagen
   - b) PostgreSQL ignora los .sql
   - c) El archivo debe llamarse distinto
   - d) Solo se ejecuta cuando el volumen está vacío

9. R falla con *"libxml/tree.h: No such file or directory"*. ¿Qué falta?
   - a) Un paquete del sistema: `libxml2-dev`
   - b) Permisos de administrador
   - c) Más memoria
   - d) El paquete XML de R

10. ¿Por qué solo debes abrir archivos `.pkl` o `.joblib` de fuentes confiables?
   - a) Porque caducan
   - b) Porque al cargarlos pueden ejecutar código
   - c) Porque pesan mucho
   - d) Porque no se pueden modificar

**Respuestas**

- 1d: De una imagen puedes tener muchos contenedores.
- 2c: Para reproducir, fija una versión exacta.
- 3d: Docker reutiliza las capas que no cambiaron.
- 4b: Descarga, usa y borra en el mismo RUN.
- 5d: Tuyo a la izquierda, interno a la derecha.
- 6b: Dentro de un contenedor, localhost es él mismo.
- 7d: Sin `-v` los datos quedan.
- 8d: Es de las confusiones más comunes con la imagen de PostgreSQL.
- 9a: Es una librería de Linux, no de R.
- 10b: Es un riesgo de seguridad real, y buena respuesta de entrevista.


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

### Más a fondo
#### BSON: JSON con más tipos
MongoDB guarda en **BSON**, una versión binaria de JSON. Le agrega tipos que JSON no tiene: fechas de verdad (`ISODate`), enteros y decimales exactos (`Decimal128`), y `ObjectId`. Si guardas una fecha como texto, no podrás restar ni agrupar por mes con facilidad.

#### El `_id`
Todo documento tiene uno, y es único en la colección. Si no lo pones, MongoDB crea un `ObjectId` de 12 bytes: los primeros 4 son la **hora de creación**. Por eso ordenar por `_id` es casi ordenar por fecha de inserción.

#### Tres patrones para modelar
| Patrón | Ejemplo | Cuándo |
|---|---|---|
| Incrustar todo | contactos dentro del paciente | pocos, se leen juntos |
| Referenciar | sesiones en otra colección | crecen sin límite |
| **Híbrido** | la sesión guarda `paciente_id` **y** el nombre | se muestra siempre junto y casi no cambia |

El híbrido se llama *referencia extendida*. Duplicas un dato pequeño para evitar una unión en cada pantalla. El precio: si el nombre cambia, hay que actualizarlo en dos sitios.

La pregunta que lo decide todo: **¿cómo se va a leer?** En SQL modelas según los datos; en MongoDB, según las consultas.

#### Poner orden donde no lo hay
El esquema flexible no te obliga a vivir en el caos. Puedes exigir reglas:
```javascript
db.createCollection("pacientes", { validator: { $jsonSchema: {
  bsonType: "object",
  required: ["nombre", "fecha_nacimiento"],
  properties: {
    nombre: { bsonType: "string" },
    fecha_nacimiento: { bsonType: "date" },
    sexo: { enum: ["F", "M", "Otro"] }
  }}}})
```

#### Compass
La pestaña **Schema** toma una muestra y te muestra qué campos existen, en qué porcentaje de documentos y con qué tipos. Es lo primero que debes abrir en una base ajena: ahí ves si `edad` es número en unos y texto en otros.

### Errores comunes
- **Un arreglo que crece sin fin** dentro de un documento. Llega al límite de 16 MB y cada vez es más lento.
- **Traducir tablas a colecciones una por una.** Terminas haciendo uniones en una base que no está pensada para eso.
- **Fechas como texto.**
- **Nombres de campos distintos según quién programó.** Acuérdenlos por escrito y valídenlos.

### Ejercicios

**Ejercicio.** ¿Incrustar o referenciar? (a) signos vitales tomados cada minuto; (b) los 2 contactos de emergencia; (c) la lista de medicamentos del hospital.

**Solución.** (a) referenciar: crece sin límite. (b) incrustar. (c) referenciar: es un catálogo compartido por todos.

**Ejercicio.** ¿Qué problema trae incrustar los datos completos de la EPS en cada paciente?

**Solución.** Si la EPS cambia de nombre, hay que actualizar todos los documentos. A cambio, la lectura es rápida. Conviene si cambia muy poco.

**Ejercicio.** Diseña el documento de un resultado de laboratorio: examen, paciente, fecha, y varios analitos con valor, unidad y rango de referencia. ¿Qué incrustas?

**Solución.** Los analitos van **incrustados** en un arreglo: son pocos y siempre se leen con el examen. El paciente va **referenciado** con su código. Por ejemplo: `{ _id, paciente_id: "P-014", fecha: ISODate(...), examen: "Perfil renal", analitos: [ { nombre: "Creatinina", valor: 6.1, unidad: "mg/dL", min: 0.6, max: 1.2 } ] }`.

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

### Más a fondo
#### Todos los operadores de comparación
| Operador | Significa | Ejemplo |
|---|---|---|
| `$eq`, `$ne` | igual, distinto | `{ sexo: { $ne: "M" } }` |
| `$gt`, `$gte` | mayor, mayor o igual | `{ edad: { $gte: 60 } }` |
| `$lt`, `$lte` | menor, menor o igual | `{ ktv: { $lt: 1.2 } }` |
| `$in`, `$nin` | en la lista, fuera de ella | `{ ciudad: { $in: ["Lorica", "Cereté"] } }` |
| `$exists` | el campo existe | `{ telefono: { $exists: false } }` |
| `$regex` | patrón de texto | `{ nombre: { $regex: "^ana", $options: "i" } }` |

Dos condiciones sobre el **mismo** campo van juntas: `{ edad: { $gte: 60, $lt: 80 } }`. Si escribes la clave `edad` dos veces, la segunda borra la primera sin avisar.

`$ne` también devuelve los documentos donde el campo **no existe**. Es lo contrario de SQL, donde el NULL se descarta.

#### Dentro de arreglos
```javascript
// Alérgicos a la heparina: basta el valor
db.pacientes.find({ alergias: "heparina" })

// Un mismo analito que sea creatinina Y mayor que 5
db.examenes.find({ analitos: { $elemMatch: { nombre: "Creatinina", valor: { $gt: 5 } } } })
```
Sin `$elemMatch`, la segunda aceptaría un examen con creatinina 1 y potasio 6: cada condición se cumple en un elemento distinto.

#### Proyección
`1` incluye y `0` excluye. No se mezclan, salvo `_id`, que se puede quitar siempre: `{ nombre: 1, "eps.nombre": 1, _id: 0 }`.

#### Paginar
`.sort({ fecha: -1 }).skip(20).limit(10)`. Con `skip` muy grande se vuelve lento, porque recorre lo que salta. Mejor: guarda la última fecha vista y filtra `{ fecha: { $lt: ultima } }`.

#### Agregación con `$unwind`
Abre un arreglo en filas. Es el paso que te falta para contar lo que está adentro:
```javascript
db.pacientes.aggregate([
  { $unwind: "$alergias" },
  { $group: { _id: "$alergias", n: { $sum: 1 } } },
  { $sort: { n: -1 } }
])
```

#### Índices
```javascript
db.sesiones.createIndex({ paciente_id: 1, fecha: -1 })
db.sesiones.find({ paciente_id: "P-014" }).sort({ fecha: -1 }).explain("executionStats")
```
En la salida: `COLLSCAN` es recorrido completo, `IXSCAN` usa índice. Compara `totalDocsExamined` con `nReturned`: si examinó 100.000 para devolver 10, falta un índice. Es la misma lógica de EXPLAIN en SQL, y la regla del orden en el compuesto también es la misma.

#### Modificar
`updateOne({ _id: "P-014" }, { $set: { ciudad: "Lorica" } })`. Con `$push` agregas a un arreglo. Sin `$set`, MongoDB rechaza el cambio en `updateOne`; con `replaceOne` reemplazas el documento **entero**.

### Errores comunes
- **`{ "eps": { "regimen": "Subsidiado" } }`** en vez de `{ "eps.regimen": "Subsidiado" }`. El primero exige que `eps` sea **exactamente** eso, sin más campos.
- **`"$sede"` sin el signo `$`** dentro de `$group`. Agrupa todo bajo el texto "sede".
- **`deleteMany({})`.** Borra todo. Prueba antes el mismo filtro con `find`.
- **`$match` al final.** Ponlo de primero para que use índices.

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

**Ejercicio.** Escribe la consulta: pacientes de 60 a 79 años de Lorica o Cereté, solo nombre y ciudad.

**Solución.** `db.pacientes.find({ edad: { $gte: 60, $lt: 80 }, ciudad: { $in: ["Lorica", "Cereté"] } }, { nombre: 1, ciudad: 1, _id: 0 })`

**Ejercicio.** Escribe en Python, sin librerías, `agrupar(docs)`: el equivalente de `$match` (ktv no nulo), `$group` por `sede` con conteo y promedio, y `$sort` por promedio de mayor a menor. Devuelve una lista de diccionarios `{"_id": sede, "n": ..., "ktv": ...}` con el promedio a 2 decimales.

**Solución.** 
```python
def agrupar(docs):
    grupos = {}
    for d in docs:
        if d.get("ktv") is not None:                       # $match
            grupos.setdefault(d["sede"], []).append(d["ktv"])
    r = [{"_id": s, "n": len(v), "ktv": round(sum(v) / len(v), 2)}   # $group
         for s, v in grupos.items()]
    return sorted(r, key=lambda x: -x["ktv"])              # $sort
```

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

### Más a fondo
#### ACID con una historia
Un paciente paga 200.000 y se descuenta de su saldo:
- **Atomicidad**: o se registra el pago y baja el saldo, o ninguna de las dos.
- **Consistencia**: el saldo nunca queda negativo si la regla lo prohíbe.
- **Aislamiento**: si dos cajeros cobran a la vez, no se pisan.
- **Durabilidad**: si se va la luz justo después de confirmar, el pago sigue ahí.

```sql
BEGIN;
UPDATE cuentas SET saldo = saldo - 200000 WHERE paciente_id = 14;
INSERT INTO pagos (paciente_id, valor) VALUES (14, 200000);
COMMIT;     -- o ROLLBACK si algo falló
```

#### Las cuatro familias NoSQL
| Familia | Ejemplo | Buena para |
|---|---|---|
| Documentos | MongoDB | registros con estructura variable |
| Clave-valor | Redis, DynamoDB | caché, sesiones, lecturas rapidísimas |
| Columnas anchas | Cassandra | escrituras masivas, sensores |
| Grafos | Neo4j | relaciones: proteínas, contactos, fraude |

Y una quinta que creció mucho: bases **vectoriales**, para búsqueda por significado (semana 19).

#### PostgreSQL con JSON, el punto medio
```sql
CREATE TABLE examenes (
  id SERIAL PRIMARY KEY,
  paciente_id INT REFERENCES pacientes(id),
  fecha DATE NOT NULL,
  resultado JSONB
);
SELECT paciente_id, (resultado->>'creatinina')::numeric AS creatinina
FROM examenes
WHERE resultado @> '{"equipo": "Cobas"}';
CREATE INDEX ON examenes USING GIN (resultado);
```
Lo fijo en columnas, lo variable en JSONB, y además conservas JOIN y transacciones. `->` devuelve JSON, `->>` devuelve texto.

#### Casos reales resueltos
- **Historia clínica**: relacional. Muchas relaciones, auditoría, exactitud. Los formularios variables, en JSONB.
- **Datos de secuenciación**: los FASTQ **no van en ninguna base**: van a S3. En la base, los metadatos.
- **Catálogo con atributos distintos por producto**: documentos o JSONB.
- **Carrito y sesiones de usuario**: clave-valor.

#### CAP sin exagerar
Mientras la red funciona, puedes tener consistencia y disponibilidad. CAP solo obliga a elegir **cuando se corta** la comunicación. Bancos y dosis de medicamentos eligen consistencia. El contador de "me gusta" elige disponibilidad.

### Errores comunes
- **"NoSQL es más rápido".** ¿Para qué consulta? Con índices, PostgreSQL responde en milisegundos.
- **"NoSQL no tiene transacciones".** MongoDB sí, desde 2018.
- **Elegir por moda.** Di qué lecturas y escrituras tendrás, y con qué volumen.
- **Responder solo una opción en la entrevista.** Di cuándo cambiarías de opinión.

### Ejercicios

**Ejercicio.** Elige y justifica: (a) facturación; (b) lecturas de 5.000 sensores por segundo; (c) metadatos de experimentos con campos distintos según el protocolo.

**Solución.** (a) SQL: exactitud y transacciones. (b) NoSQL o una base de series de tiempo: escritura masiva y simple. (c) documentos, o PostgreSQL con jsonb.

**Ejercicio.** Explica CAP con un ejemplo de dos sedes de una clínica que pierden la conexión.

**Solución.** Si la sede B sigue mostrando la historia aunque no sepa los últimos cambios de A, elige **disponibilidad**. Si se niega a mostrarla hasta reconectarse, elige **consistencia**. Para dosis de medicamentos, lo segundo es más seguro; para el directorio telefónico, lo primero.

**Ejercicio.** Te piden guardar mensajes de alarma de 200 máquinas de diálisis, 1 por segundo cada una, y consultar "las alarmas de la máquina X en la última hora". ¿Qué propones?

**Solución.** Son 17 millones de registros al día, siempre escritos y leídos igual: por máquina y tiempo. Opciones: TimescaleDB (extensión de PostgreSQL para series de tiempo) si el equipo ya sabe SQL, o DynamoDB con la máquina como clave y la hora como orden. Y pasar lo antiguo a S3 en Parquet para análisis.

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

### Más a fondo
#### Por qué es tan rápido
Los datos viven en un almacenamiento repartido (Colossus) y el cómputo en miles de máquinas aparte. Una consulta usa **slots** (trabajadores) que se piden y se devuelven en segundos. Como están separados, guardas 10 TB sin pagar por computadores apagados. Snowflake y Redshift Serverless siguen la misma idea.

#### Partición y agrupamiento
```sql
CREATE TABLE clinica.sesiones
PARTITION BY DATE(fecha)
CLUSTER BY sede, paciente_id
AS SELECT * FROM clinica.sesiones_crudo;
```
- **Partición**: divide por día. Filtrar `fecha` lee solo esos días.
- **Clustering**: ordena **dentro** de cada partición. Filtrar por sede salta bloques.

Partición primero, por fecha; clustering por las columnas que más filtras. Puedes exigir el filtro con `OPTIONS (require_partition_filter = TRUE)`: así nadie lee 5 años por accidente.

#### Cuánto cuesta
Cerca de 6.25 USD por TB leído, con el primer TB de cada mes gratis. Guardar: 10 GB gratis, luego unos 0.02 USD por GB al mes, y la mitad si no tocas la tabla en 90 días. Antes de ejecutar, la consola te dice cuánto leerá; con `bq query --dry_run` lo ves en la terminal. Si repites la misma consulta y los datos no cambiaron, sale de **caché** y es gratis.

#### Conjuntos públicos que te sirven
- `bigquery-public-data.human_genome_variants`: variantes de 1000 Genomas.
- `bigquery-public-data.covid19_open_data`: serie mundial, incluida Colombia.
- `bigquery-public-data.google_analytics_sample`: comercio electrónico, muy usado en pruebas técnicas.
- `isb-cgc`: datos de cáncer del TCGA, preparados para investigación.

#### Límites del sandbox
Sin tarjeta tienes 10 GB de almacenamiento y 1 TB de consultas al mes. No permite `INSERT`, `UPDATE` ni `DELETE`, y todo vence a los 60 días. Para practicar SELECT sobra.

### Errores comunes
- **`SELECT *` "para mirar".** Usa la pestaña **Vista previa**: es gratis.
- **Filtrar con función sobre la partición**: `WHERE FORMAT_DATE('%Y', fecha) = '2026'` puede leer todo. Usa un rango.
- **Comillas simples en el nombre de la tabla.** Van comillas invertidas.
- **Tabla particionada y olvidar el filtro.** Lee todas las particiones.

### Ejercicios

**Ejercicio.** Una consulta lee 500 GB. Le agregas `LIMIT 10`. ¿Cuánto lee ahora?

**Solución.** Los mismos 500 GB. LIMIT recorta el resultado, no la lectura.

**Ejercicio.** ¿Qué dos cambios reducen más el costo de `SELECT * FROM ventas`?

**Solución.** Pedir solo las columnas necesarias y filtrar por la columna de partición (normalmente la fecha).

**Ejercicio.** Una tabla tiene 3 TB repartidos en 3 años y 30 columnas de tamaño parecido. Consultas 3 columnas de un mes. ¿Cuánto lees, aproximadamente, si está particionada por fecha?

**Solución.** Un mes es 1/36 de 3 TB: unos 83 GB. Tres columnas de 30 es 1/10: unos **8.3 GB**. Sin partición y con `SELECT *` leerías 3 TB, 360 veces más.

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

### Más a fondo
#### STRUCT y ARRAY, lo propio de BigQuery
Un **STRUCT** es un grupo de campos dentro de una columna; un **ARRAY**, una lista. Juntos evitan muchas uniones:

```sql
WITH variantes AS (
  SELECT 'rs334' AS id, 'chr11' AS cromosoma,
         [STRUCT('T' AS alelo, 0.04 AS frecuencia),
          STRUCT('C' AS alelo, 0.001 AS frecuencia)] AS alternos
)
SELECT v.id, a.alelo, a.frecuencia
FROM variantes v, UNNEST(v.alternos) AS a
WHERE a.frecuencia > 0.01;
```
La coma antes de `UNNEST` es un CROSS JOIN **de cada fila con su propia lista**. Una fila con lista vacía desaparece; para conservarla: `LEFT JOIN UNNEST(v.alternos) AS a`.

Al revés, de filas a lista: `ARRAY_AGG(x ORDER BY fecha DESC LIMIT 1)[OFFSET(0)]` da el último valor de cada grupo, muy usado en lugar de ROW_NUMBER.

En PostgreSQL existe `unnest()` para arreglos, y para JSON `jsonb_array_elements()`.

#### Tabla de tipos
| PostgreSQL | BigQuery |
|---|---|
| `INTEGER`, `BIGINT` | `INT64` |
| `NUMERIC` | `NUMERIC`, `BIGNUMERIC` |
| `DOUBLE PRECISION` | `FLOAT64` |
| `VARCHAR`, `TEXT` | `STRING` |
| `TIMESTAMPTZ` | `TIMESTAMP` |
| `TIMESTAMP` | `DATETIME` |
| `BOOLEAN` | `BOOL` |

Ojo con las dos de tiempo: los nombres están cruzados.

#### Más traducciones
| PostgreSQL | BigQuery |
|---|---|
| `f + INTERVAL '7 days'` | `DATE_ADD(f, INTERVAL 7 DAY)` |
| `TO_CHAR(f, 'YYYY-MM')` | `FORMAT_DATE('%Y-%m', f)` |
| `EXTRACT(DOW FROM f)` (domingo 0) | `EXTRACT(DAYOFWEEK FROM f)` (domingo **1**) |
| `x ILIKE '%ana%'` | `LOWER(x) LIKE '%ana%'` |
| `STRING_AGG(x, ',')` | igual |
| `COUNT(*) FILTER (WHERE c)` | `COUNTIF(c)` |
| `generate_series` | `GENERATE_DATE_ARRAY` + `UNNEST` |
| `5 / 2` da 2 | `5 / 2` da **2.5** (`DIV(5, 2)` da 2) |

La última cambia resultados sin dar error. Es la primera que hay que revisar.

#### Plan de migración de una consulta
1. Guarda el resultado original.
2. Traduce tipos y fechas.
3. Compara: número de filas, suma de cada columna numérica y `EXCEPT DISTINCT` en los dos sentidos.
4. Recién entonces optimiza: columnas, partición, clustering.
5. Escribe la tabla de diferencias en el README.

#### Escanear menos datos
BigQuery cobra por los bytes que **lee**, no por las filas que devuelve. Por eso `LIMIT 10` no abarata nada. Lo que sí: pedir solo las columnas que usas en vez de `SELECT *`, filtrar por la columna de partición, y mirar el cálculo que aparece arriba a la derecha **antes** de ejecutar. Para acostumbrarte, anota los bytes de tu consulta antes y después de optimizarla.

### Errores comunes
- **Suponer que `/` se comporta igual.**
- **`DATE_DIFF` con el orden invertido.** Primero va la fecha final.
- **Comparar decimales con igualdad exacta** entre motores. Redondea a 6 antes.
- **`UNNEST` que quita filas** con lista vacía sin que lo notes.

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

**Ejercicio.** Traduce a BigQuery: `SELECT EXTRACT(DOW FROM fecha) AS dia, COUNT(*) FILTER (WHERE ktv < 1.2) FROM sesiones GROUP BY 1`, conservando domingo = 0.

**Solución.** ``SELECT EXTRACT(DAYOFWEEK FROM fecha) - 1 AS dia, COUNTIF(ktv < 1.2) FROM `proy.clinica.sesiones` GROUP BY 1``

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

### Más a fondo
#### Tu examen de mitad de camino
En **Repasar, Exámenes** haz el **examen del mes 1, del 2 y del 3**. Es la forma honesta de llenar tu tabla de autoevaluación:

| Resultado | Qué significa | Qué haces |
|---|---|---|
| 80% o más | lo dominas | sigue, con tarjetas |
| 60 a 79% | lo entiendes a medias | repite las sesiones que la página te marque |
| menos de 60% | se olvidó | una sesión de repaso completa antes del mes 4 |

Mira también **Tu dominio**: te muestra por semana qué falta.

#### Mantener SQL vivo en 10 minutos
Un ejercicio al día, antes de empezar la sesión. Rota: lunes JOIN, martes ventanas, miércoles fechas, jueves CTE, viernes uno que hayas fallado. En Practicar están todos y se corrigen solos.

#### Revisión del portafolio, con lupa
Para cada repositorio fijado: ¿el README empieza por los hallazgos?, ¿hay una imagen?, ¿el enlace funciona?, ¿lo podrías explicar en 2 minutos sin mirar? Un proyecto que no puedes explicar **resta**: quítalo de los fijados.

#### Ajustar el rumbo
Mira 10 ofertas reales y anota qué piden. Si una herramienta aparece en 7 de 10 y no la dominas, dale prioridad en el tiempo libre. Si algo que estudiaste no aparece en ninguna, déjalo descansar.

### Errores comunes
- **Saltarte el repaso para "avanzar".** Lo que no repasas en un mes se pierde casi todo.
- **Medirte por sesiones hechas** y no por lo que puedes hacer sin mirar.
- **Compararte con alguien que lleva 5 años.** Compárate con tu yo de la semana 1.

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


## Examen de la semana 12

1. Un paciente tiene miles de mediciones. ¿Cómo las modelas en MongoDB?
   - a) En un arreglo dentro del paciente
   - b) En el campo `_id`
   - c) En un documento por año sin id
   - d) En otra colección, con el id del paciente

2. ¿Qué agrega BSON frente a JSON?
   - a) Comentarios
   - b) Relaciones entre tablas
   - c) Cifrado
   - d) Tipos como fecha, entero, decimal y ObjectId

3. ¿Qué hace `{ edad: { $gte: 60, $lt: 80 } }`?
   - a) Trae mayores de 60 o menores de 80
   - b) Trae edades de 60 a 79
   - c) Trae edades de 61 a 80
   - d) Da error por repetir el campo

4. ¿Para qué sirve `$unwind`?
   - a) Ordena los documentos
   - b) Convierte cada elemento de un arreglo en un documento
   - c) Une dos colecciones
   - d) Borra campos

5. ¿Qué garantiza la atomicidad?
   - a) Que los datos no se pierdan al irse la luz
   - b) Que la transacción se cumpla completa o no se cumpla
   - c) Que la consulta sea rápida
   - d) Que dos usuarios no se pisen

6. ¿Dónde guardas archivos FASTQ de 20 GB?
   - a) En almacenamiento de objetos como S3, y los metadatos en una base
   - b) En MongoDB
   - c) En una columna de PostgreSQL
   - d) En Redis

7. ¿Qué reduce el costo de una consulta en BigQuery?
   - a) Usar comillas invertidas
   - b) Pedir menos columnas y filtrar por la partición
   - c) Agregar `LIMIT 10`
   - d) Ejecutarla de noche

8. ¿Qué diferencia hay entre particionar y agrupar (clustering)?
   - a) Son lo mismo
   - b) El clustering divide en tablas distintas
   - c) La partición solo sirve para texto
   - d) La partición divide por fecha; el clustering ordena dentro de cada parte

9. `5 / 2` da 2 en PostgreSQL. ¿Y en BigQuery?
   - a) 2
   - b) Error
   - c) 2.5
   - d) 3

10. ¿Qué hace `QUALIFY`?
   - a) Agrupa por varias columnas
   - b) Filtra por el resultado de una función de ventana
   - c) Abre un arreglo
   - d) Convierte tipos

**Respuestas**

- 1d: Un arreglo que crece sin fin llega al límite de 16 MB.
- 2d: Además es binario, más rápido de recorrer.
- 3b: Las dos condiciones se cumplen a la vez sobre el mismo campo.
- 4b: Es el paso previo para agrupar lo que está dentro de un arreglo.
- 5b: Las otras son durabilidad y aislamiento.
- 6a: Las bases no están hechas para archivos enormes.
- 7b: LIMIT recorta el resultado, no lo que se lee.
- 8d: Se usan juntas.
- 9c: Cambia el resultado sin avisar. Para la división entera se usa `DIV`.
- 10b: Ahorra la CTE que necesitas en PostgreSQL.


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

### Más a fondo
#### Tres formas de escalar
| Escalador | Qué hace | Cuándo |
|---|---|---|
| `StandardScaler` | media 0, desviación 1 | por defecto |
| `MinMaxScaler` | todo entre 0 y 1 | redes neuronales, imágenes |
| `RobustScaler` | usa mediana y rango intercuartílico | hay valores extremos |

Un solo valor extremo arruina `MinMaxScaler`: con edades de 20 a 90 y un error de 900, todos los reales quedan apretados entre 0 y 0.08.

#### Categorías: tres opciones
| Técnica | Resultado | Riesgo |
|---|---|---|
| Ordinal | leve 0, moderado 1, grave 2 | si no hay orden real, inventas uno |
| One-hot | una columna por categoría | muchas columnas si hay muchas categorías |
| Codificación por objetivo | cada ciudad se cambia por la tasa promedio de complicación de esa ciudad | **fuga** si la calculas con la misma fila que predices |

`TargetEncoder` de scikit-learn hace la tercera con validación cruzada por dentro, así evita la fuga.

#### Sacarle jugo a una fecha
```python
import pandas as pd, numpy as np
f = pd.to_datetime(pd.Series(["2026-01-05", "2026-03-28", "2026-12-31"]))
print(pd.DataFrame({"mes": f.dt.month, "dia_semana": f.dt.day_of_week, "fin_de_semana": f.dt.day_of_week >= 5,
    "mes_sen": np.sin(2*np.pi*f.dt.month/12).round(2), "mes_cos": np.cos(2*np.pi*f.dt.month/12).round(2)}))
```
¿Para qué el seno y el coseno? Diciembre (12) y enero (1) son vecinos, pero como números están lejísimos. En un círculo quedan juntos.

Otras variables útiles: días desde la última sesión, promedio de las últimas 3, diferencia con el valor anterior. Todas usan solo el **pasado** de cada paciente.

#### Corregir asimetría
`np.log1p(x)` sirve con ceros. **Box-Cox** busca solo la mejor transformación, pero exige valores positivos; **Yeo-Johnson** acepta ceros y negativos. Las dos están en `PowerTransformer`. En genómica se queda el logaritmo, porque su resultado se interpreta: una unidad es el doble.

#### Tres formas de tratar los nulos
| Forma | Cuándo |
|---|---|
| Imputación simple: mediana o categoría más común | faltan pocos y al azar |
| Imputación por grupo: mediana de su sede o de su sexo | los grupos son muy distintos |
| Indicador: una columna que dice "faltaba" | el hecho de faltar informa algo |

#### Variables derivadas que casi siempre ayudan
**Razones** (peso perdido / peso inicial), **diferencias** (valor de hoy menos el de la sesión anterior), **resúmenes por persona** (promedio de sus últimas 5 sesiones) y **partes de la fecha** (día de la semana, mes). Cada una debe poder calcularse con lo que se sabía **antes** del momento que predices.

### Errores comunes
- **`fit_transform` sobre la prueba.** En la prueba va solo `transform`.
- **Rellenar nulos con 0.** Un Kt/V de 0 es imposible, y el modelo aprende de él.
- **`pd.get_dummies` en entrenamiento y prueba por separado.** Salen columnas distintas. Usa `OneHotEncoder(handle_unknown="ignore")`.
- **Dejar el código del paciente como variable.** El modelo memoriza personas.

### Ejercicios

**Ejercicio.** ¿Hay fuga? (a) escalar con todos los datos y luego separar; (b) calcular la edad a partir de la fecha de nacimiento; (c) predecir mortalidad usando "fecha del certificado de defunción".

**Solución.** (a) Sí. (b) No. (c) Sí, y enorme: esa variable solo existe si la persona murió.

**Ejercicio.** ¿Qué modelos necesitan escalado: árbol de decisión, k-vecinos, SVM, Random Forest, PCA?

**Solución.** k-vecinos, SVM y PCA. Los basados en árboles no.

**Ejercicio.** La variable "ciudad" tiene 900 valores. ¿Qué problema trae one-hot y qué alternativa usas?

**Solución.** Crea 900 columnas casi vacías. Alternativas: agrupar las poco frecuentes en "otras", usar el departamento, o *target encoding* calculado solo con el entrenamiento.

**Ejercicio.** Escribe `escalar(entreno, prueba)` con NumPy: estandariza las dos matrices usando media y desviación **solo del entrenamiento**. Si una columna es constante, no debe dividir entre cero: déjala en 0.

**Solución.** 
```python
import numpy as np
def escalar(entreno, prueba):
    m, s = entreno.mean(axis=0), entreno.std(axis=0)
    s = np.where(s == 0, 1, s)              # evita dividir entre cero
    return (entreno - m) / s, (prueba - m) / s
```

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

### Más a fondo
#### Regresión lineal como modelo de predicción
Busca la recta que hace mínima la suma de los errores al cuadrado. En aprendizaje automático la usas para **predecir** y como línea base de todo problema numérico.

```python
from sklearn.datasets import load_diabetes
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import cross_val_score
X, y = load_diabetes(return_X_y=True)
r2 = cross_val_score(LinearRegression(), X, y, cv=5, scoring="r2")
mae = -cross_val_score(LinearRegression(), X, y, cv=5, scoring="neg_mean_absolute_error")
print("R2:", r2.mean().round(2), " error medio:", mae.mean().round(1), " rango de y:", y.min(), "a", y.max())
```

#### Cómo decide un árbol
En cada paso prueba miles de cortes y se queda con el que deja los grupos **más puros**. La pureza se mide con:

- **Gini** = 1 menos la suma de las proporciones al cuadrado. Grupo puro: 0. Mitad y mitad: 0.5.
- **Entropía**: la misma idea, medida en bits. Puro: 0. Mitad y mitad: 1.

Ejemplo: 10 pacientes, 5 enfermos. Gini = 1 - (0.5² + 0.5²) = 0.5. Un corte deja 4 enfermos de 4 a un lado (Gini 0) y 1 de 6 al otro (Gini 0.28). Promedio según tamaño: 0.4×0 + 0.6×0.28 = **0.17**. Bajó de 0.5 a 0.17: buen corte. En la práctica, Gini y entropía dan casi lo mismo.

#### Sesgo y varianza, con dardos
- **Mucho sesgo**: todos los dardos juntos, lejos del centro. El modelo es muy simple.
- **Mucha varianza**: dardos regados. El modelo cambia mucho si cambian los datos.

Hacer el modelo más complejo baja el sesgo y sube la varianza. Buscas el punto medio, y lo encuentras con validación cruzada.

#### Parámetro no es hiperparámetro
Los **parámetros** los aprende el modelo (coeficientes, cortes). Los **hiperparámetros** los eliges tú antes (`max_depth`, `C`). Un árbol se frena con `max_depth`, `min_samples_leaf` o la poda `ccp_alpha`.

### Errores comunes
- **"El OR es 2, entonces el riesgo se duplica".** Se duplican las odds. Si el evento es raro (menos de 10%) se parecen; si es común, no.
- **Comparar coeficientes sin escalar.** Uno está en gramos y otro en años.
- **Reportar solo el resultado en entrenamiento.** No dice nada.
- **`max_depth=None` en un árbol suelto.** Memoriza siempre.

### Ejercicios

**Ejercicio.** Entrenamiento 0.99, prueba 0.71. ¿Qué pasa y qué tres cosas intentas?

**Solución.** Sobreajuste. (1) Simplificar el modelo (menos profundidad, más regularización), (2) conseguir más datos, (3) reducir variables.

**Ejercicio.** El coeficiente de "fuma" en una logística es 0.69. ¿Cuál es el OR y cómo lo explicas?

**Solución.** exp(0.69) ≈ 2. Con las demás variables iguales, las *odds* de enfermar de quien fuma son el doble de las de quien no fuma.

**Ejercicio.** Entrenamiento 0.62, prueba 0.61. ¿Sobreajuste?

**Solución.** No: subajuste (o el problema es difícil). Hacen falta mejores variables o un modelo más flexible.

**Ejercicio.** Escribe `gini(etiquetas)` que reciba una lista y devuelva la impureza de Gini, y `gini_corte(izq, der)` con el promedio ponderado por tamaño.

**Solución.** 
```python
from collections import Counter

def gini(etiquetas):
    n = len(etiquetas)
    return 1 - sum((c / n) ** 2 for c in Counter(etiquetas).values())

def gini_corte(izq, der):
    n = len(izq) + len(der)
    return len(izq) / n * gini(izq) + len(der) / n * gini(der)
```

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

### Más a fondo
#### Tres conjuntos, no dos
| Conjunto | Para | Cuántas veces lo miras |
|---|---|---|
| **Entrenamiento** (60 a 80%) | aprender | siempre |
| **Validación** | elegir modelo y ajustes | muchas |
| **Prueba** | el número final | **una** |

La validación cruzada reemplaza al segundo. La prueba queda guardada aparte. Si la miras diez veces y eliges el mejor resultado, ya no es una prueba: la usaste para entrenar tus decisiones.

#### Curva ROC y curva precisión-recall
Las dos mueven el umbral de 0 a 1 y dibujan lo que pasa.
- **ROC**: sensibilidad contra falsos positivos. El área (AUC) es la probabilidad de que un enfermo al azar reciba más puntaje que un sano al azar. 0.5 es azar.
- **Precisión-recall**: su línea base es la **proporción de positivos**. Con 2% de enfermos, 0.02 es azar, y 0.35 es bastante bueno.

Con clases muy desbalanceadas, ROC se ve optimista: los falsos positivos se diluyen entre miles de sanos. Reporta las dos.

#### Las otras métricas clínicas
| Métrica | Pregunta |
|---|---|
| Especificidad = VN / (VN + FP) | de los sanos, ¿a cuántos dejé tranquilos? |
| VPN = VN / (VN + FN) | si digo "sano", ¿acierto? |

#### Métricas para predecir números
| Métrica | Se lee | Nota |
|---|---|---|
| **MAE** | "me equivoco en promedio 4 minutos" | la más fácil de explicar |
| **RMSE** | parecido, pero castiga los errores grandes | si es mucho mayor que el MAE, hay errores enormes |
| **R²** | parte de la variación explicada | 1 perfecto; 0 igual que decir el promedio; **puede ser negativo** |

#### ¿Las probabilidades son ciertas?
Un modelo **calibrado**: de los pacientes a los que les dio 30%, cerca de 30 de cada 100 tuvieron el evento. Se revisa con `calibration_curve` y se resume con el puntaje de Brier (menos es mejor). En salud importa tanto como el AUC, porque la decisión usa el número.

### Errores comunes
- **Usar `accuracy` con 5% de positivos.** Decir siempre "no" da 95%.
- **Reportar 5 decimales** con 60 muestras. Da media y desviación, con dos.
- **Barajar datos con fecha.** Predices el pasado con el futuro. Usa `TimeSeriesSplit`.
- **Llamar "prueba" al conjunto con que elegiste los ajustes.**

### Ejercicios

**Ejercicio.** 100 pacientes: 10 enfermos. El modelo señala 12, de los cuales 8 lo son. Calcula recall, precisión y exactitud.

**Solución.** VP = 8, FP = 4, FN = 2, VN = 86. Recall = 8/10 = **0.80**. Precisión = 8/12 = **0.67**. Exactitud = 94/100 = **0.94**.

**Ejercicio.** Tienes 5 biopsias por paciente. ¿Qué validación usas?

**Solución.** `GroupKFold`, agrupando por paciente. Todas sus biopsias quedan en el mismo lado.

**Ejercicio.** ROC-AUC de 0.93 y average precision de 0.35 con 2% de positivos. ¿Cuál cuenta mejor la historia?

**Solución.** La segunda. Con clases muy desbalanceadas, ROC-AUC se ve optimista porque hay muchísimos negativos fáciles.

**Ejercicio.** Escribe `metricas(real, pred)` sin scikit-learn. Recibe dos listas de 0 y 1 y devuelve un diccionario con `recall`, `precision`, `especificidad` y `f1`, redondeados a 3. Si un denominador es 0, devuelve 0.0.

**Solución.** 
```python
def metricas(real, pred):
    pares = list(zip(real, pred))
    vp, fp = pares.count((1, 1)), pares.count((0, 1))
    fn, vn = pares.count((1, 0)), pares.count((0, 0))
    div = lambda a, b: a / b if b else 0.0
    rec, pre = div(vp, vp + fn), div(vp, vp + fp)
    return {"recall": round(rec, 3), "precision": round(pre, 3),
            "especificidad": round(div(vn, vn + fp), 3),
            "f1": round(div(2 * pre * rec, pre + rec), 3)}
```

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

### Más a fondo
#### Las tres formas de remuestrear
| | Qué hace | A favor | En contra |
|---|---|---|---|
| **Submuestreo** | quita casos de la mayoría | rápido con millones de filas | tiras información |
| **Sobremuestreo** | repite casos de la minoría | simple | memoriza los repetidos |
| **SMOTE** | inventa casos entre dos vecinos reales | más variedad | puede inventar en zonas de la otra clase |

Los tres viven en `imbalanced-learn`. Usa **su** pipeline, que solo remuestrea al entrenar:
```python
from imblearn.pipeline import make_pipeline
from imblearn.over_sampling import SMOTE
modelo = make_pipeline(StandardScaler(), SMOTE(random_state=0), LogisticRegression())
```

#### Umbral según costos
Si perder un enfermo cuesta 20 veces lo que cuesta una falsa alarma, el umbral que menos cuesta es:

**costo de falsa alarma / (costo de falsa alarma + costo de perder un caso)** = 1 / (1 + 20) = **0.048**

Es decir, avisar desde 5% de riesgo. Solo vale si las probabilidades están calibradas. Conversa los costos con el equipo clínico: no es una decisión del programador.

#### Capacidad real
A veces manda otra cosa: la enfermera puede revisar 15 pacientes al día. Entonces no eliges umbral: ordenas por riesgo y tomas los 15 primeros. La métrica es **precisión en los 15 primeros** (*precision at k*).

#### Verlo en datos
```python
import numpy as np
from sklearn.datasets import make_classification
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
X, y = make_classification(6000, 10, n_informative=4, weights=[.95], flip_y=.02, random_state=1)
Xe, Xp, ye, yp = train_test_split(X, y, stratify=y, random_state=1)
for peso in (None, "balanced"):
    p = LogisticRegression(class_weight=peso).fit(Xe, ye).predict_proba(Xp)[:, 1]
    print(f"peso={peso}: riesgo promedio que predice {p.mean():.3f} | real {yp.mean():.3f}")
```
Mira el segundo: con pesos, el modelo cree que hay muchos más enfermos de los que hay. Detecta más, pero su probabilidad ya **no es el riesgo real**.

### Errores comunes
- **Remuestrear antes de separar.** El mismo caso, o su copia, queda en los dos lados.
- **Evaluar sobre datos balanceados.** En la vida real no lo están: la prueba conserva la proporción original.
- **Combinar SMOTE y `class_weight`.** Corriges dos veces.
- **Dejar 0.5 sin pensarlo.**

### Ejercicios

**Ejercicio.** En el ejemplo, ¿qué umbral elegirías para un tamizaje, donde después viene un examen barato que confirma?

**Solución.** Uno bajo, el que alcance el recall deseado. Una falsa alarma solo cuesta un examen barato, y perder un caso cuesta mucho más.

**Ejercicio.** Un compañero aplica SMOTE a todos los datos y luego separa. ¿Qué error comete?

**Solución.** Fuga: los casos sintéticos se crearon mezclando casos que quedaron en la prueba. El resultado sale inflado.

**Ejercicio.** ¿El umbral se elige mirando el conjunto de prueba?

**Solución.** No. Se elige con validación, y la prueba se usa una sola vez al final.

**Ejercicio.** Escribe `mejor_umbral(prob, real, costo_fn, costo_fp)`. Prueba los umbrales de 0.01 a 0.99 de a 0.01 y devuelve el que cuesta menos (si hay empate, el menor). Se avisa cuando `prob >= umbral`.

**Solución.** 
```python
import numpy as np
def mejor_umbral(prob, real, costo_fn, costo_fp):
    prob, real = np.asarray(prob), np.asarray(real)
    umbrales = np.round(np.arange(.01, 1, .01), 2)
    costos = [costo_fn * ((prob < u) & (real == 1)).sum() +
              costo_fp * ((prob >= u) & (real == 0)).sum() for u in umbrales]
    return float(umbrales[int(np.argmin(costos))])
```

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

### Más a fondo
#### La maldición de la dimensionalidad
Con más variables, los puntos quedan cada vez más solos: todos están lejos de todos. Un modelo por distancias (k-vecinos) deja de funcionar, y cualquier modelo encuentra separaciones perfectas por casualidad.

```python
import numpy as np
from sklearn.linear_model import LogisticRegression
rng = np.random.default_rng(0); y = np.repeat([0, 1], 20)
for p in (2, 10, 40, 200):
    X = rng.normal(size=(40, p))                    # puro azar
    print(p, "variables: acierto en entrenamiento", LogisticRegression(max_iter=5000).fit(X, y).score(X, y))
```
40 pacientes, datos **sin ninguna señal** y con suficientes variables separa al 100%. Es la razón de todo lo que estudias hoy.

#### RFE paso a paso
**Eliminación recursiva**: entrena con todas, quita la que menos pesa, repite hasta quedarse con k. `RFECV` además elige k con validación cruzada. Con 20.000 genes es lento: primero un filtro que deje 500, después RFE.

#### Medir la multicolinealidad
- **Correlación** entre pares: mira los de más de 0.9.
- **VIF**: cuánto se explica una variable con las demás. Más de 5 llama la atención; más de 10 es un problema **si quieres interpretar** coeficientes. Para solo predecir importa poco.

#### ¿Qué genes son estables?
Repite la selección 100 veces con el 80% de las muestras y cuenta cuántas veces sale cada gen. Uno que sale 95 veces es creíble; uno que sale 12, ruido. Se llama **selección por estabilidad** y es lo que más convence a un revisor.

#### Panel pequeño, modelo final
Si harás un kit de 10 genes, dos cosas más: valida en **otra cohorte** (otro hospital, otra plataforma) y compara contra 10 genes al azar. En cáncer, paneles al azar a veces predicen sorprendentemente bien.

### Errores comunes
- **Elegir genes con todos los datos y luego validar.** Es la fuga más común en artículos de genómica.
- **"El gen no salió, entonces no participa".** Pudo quedar fuera por tener un gemelo.
- **LASSO sin escalar.** Penaliza por unidad, no por importancia.
- **Presentar solo la lista de genes** sin decir qué tan estable es.

### Ejercicios

**Ejercicio.** Corres LASSO dos veces con muestras distintas y elige genes distintos. ¿Qué concluyes?

**Solución.** La selección es inestable, algo normal con genes correlacionados y pocas muestras. Conviene repetir con muchos remuestreos y quedarse con los que salen elegidos con frecuencia.

**Ejercicio.** ¿L1 o L2? (a) quieres un panel de 10 genes para un kit; (b) solo quieres la mejor predicción y sospechas que muchos genes aportan un poco.

**Solución.** (a) L1, porque deja pocos. (b) L2, porque conserva todos con peso pequeño.

**Ejercicio.** Escribe `estables(selecciones, minimo)`: recibe una lista de listas de genes (una por repetición) y devuelve los que aparecen en al menos esa **proporción** de repeticiones, ordenados de más a menos frecuente y, si empatan, por nombre.

**Solución.** 
```python
from collections import Counter
def estables(selecciones, minimo=0.8):
    c = Counter(g for s in selecciones for g in set(s))
    n = len(selecciones)
    return sorted((g for g, k in c.items() if k / n >= minimo), key=lambda g: (-c[g], g))
```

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

### Más a fondo
#### Titanic paso a paso, sin perderte
1. **Entrar**: en Kaggle, *Titanic, Code, New Notebook*. Los datos ya están en `/kaggle/input/titanic/`.
2. **Mirar** 10 minutos: `train.info()`, `train.isna().mean()`, supervivencia por sexo y por clase.
3. **Enviar** la línea base del ejemplo. Queda cerca de 0.77.
4. **Una idea a la vez**, medida con validación cruzada:

| Idea | De dónde sale |
|---|---|
| Título (Mr, Mrs, Master) | del nombre, con `str.extract(r",\s*([^.]+)\.")` |
| Tamaño de la familia | `SibSp + Parch + 1` |
| Viaja solo | tamaño igual a 1 |
| Falta la cabina | `Cabin.isna()`: el hueco también informa |

5. **Escribir** la conclusión y publicar el notebook.

#### ¿Hasta dónde llegar?
0.78 a 0.80 es un resultado honesto. Los 1.00 de la tabla buscaron la lista real de sobrevivientes: no es ciencia de datos.

#### Mejor que Titanic para ti
Cuando termines, busca un conjunto de salud: *Stroke Prediction*, *Heart Failure* o *Breast Cancer Wisconsin*. Un notebook sobre salud escrito por alguien que ha trabajado en una clínica vale más que el número 5.000 de Titanic.

#### Tu notebook en 6 títulos
La pregunta. Los datos y sus problemas. Lo que encontré explorando. El modelo y cómo lo medí. Lo que **no** funcionó. Qué haría con más tiempo.

### Errores comunes
- **Copiar el notebook ganador.** Se nota y no aprendes.
- **Ajustar mirando la tabla pública.** Subes ahí y caes en la privada.
- **50 gráficos sin una conclusión.**
- **Pasar 3 semanas en Titanic.** Dos sesiones bastan.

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


## Examen de la semana 13

1. ¿Cuál de estas es fuga de datos?
   - a) Calcular la edad con la fecha de nacimiento
   - b) Usar validación cruzada
   - c) Escalar con todos los datos y después separar entrenamiento y prueba
   - d) Rellenar nulos dentro del pipeline

2. Tienes valores extremos y quieres escalar sin que dominen. ¿Qué usas?
   - a) MinMaxScaler
   - b) RobustScaler
   - c) Ninguno, da igual
   - d) OneHotEncoder

3. Entrenamiento 0.99 y prueba 0.72. ¿Qué ocurre?
   - a) Buen ajuste
   - b) Sobreajuste
   - c) Subajuste
   - d) Fuga de datos

4. ¿Cuál es un hiperparámetro?
   - a) La predicción
   - b) La profundidad máxima del árbol
   - c) El coeficiente de una regresión
   - d) El corte que eligió el árbol

5. De 20 enfermos detectaste 15. Señalaste 30 personas. ¿Cuál es el recall?
   - a) 0.60
   - b) 0.75
   - c) 0.50
   - d) 0.67

6. ¿Cuántas veces deberías mirar el conjunto de prueba?
   - a) Nunca
   - b) Cinco, y promediar
   - c) En cada ajuste
   - d) Una, al final

7. ¿Qué significa un R² negativo?
   - a) Hay un error de cálculo
   - b) Predice perfecto al revés
   - c) La relación es inversa
   - d) El modelo predice peor que usar siempre el promedio

8. Perder un caso cuesta mucho más que una falsa alarma. ¿Qué haces con el umbral?
   - a) Lo subes
   - b) Lo bajas
   - c) Lo quitas
   - d) Lo dejas en 0.5

9. ¿Qué hace L1 (LASSO) que no hace L2 (Ridge)?
   - a) Aumenta los coeficientes
   - b) Reparte el peso entre variables parecidas
   - c) Lleva coeficientes a cero exacto y así selecciona variables
   - d) Elimina filas

10. Con 40 pacientes y 200 variables al azar, un modelo acierta 100% en entrenamiento. ¿Qué concluyes?
   - a) Que el modelo está listo
   - b) Nada: con tantas variables siempre encuentra una separación
   - c) Que hay una señal fuerte
   - d) Que faltan variables

**Respuestas**

- 1c: La media y la desviación ya contienen información de la prueba.
- 2b: Usa mediana y rango intercuartílico, que casi no se mueven con extremos.
- 3b: La distancia entre las dos es la señal.
- 4b: Los hiperparámetros los eliges tú antes de entrenar.
- 5b: 15 / 20. La precisión sería 15 / 30 = 0.50.
- 6d: Si decides con él, deja de ser una prueba.
- 7d: Fuera del entrenamiento es posible, y es una mala señal.
- 8b: Con un umbral bajo detectas más casos, a cambio de más falsas alarmas.
- 9c: Repartir es lo que hace Ridge.
- 10b: Solo cuenta lo que pase con datos que no vio.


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

### Más a fondo
#### ¿Por qué juntar modelos mediocres da uno bueno?
Si 25 médicos aciertan 65% cada uno y opinan por separado, la mayoría acierta cerca de 94%. La clave es **por separado**: si todos se equivocan en lo mismo, votar no ayuda. Random Forest logra esa independencia dando a cada árbol filas y variables distintas.

```python
from math import comb
p, n = .65, 25
print("Mayoría de 25:", round(sum(comb(n, k) * p**k * (1-p)**(n-k) for k in range(13, 26)), 3))
```

#### Error fuera de la bolsa (OOB)
Cada árbol deja fuera cerca del 37% de las filas. Con ellas se evalúa gratis: `RandomForestClassifier(oob_score=True)`. Es casi una validación cruzada sin costo.

#### Boosting, los tres nombres
| Librería | Destaca por |
|---|---|
| XGBoost | la más pedida en ofertas |
| LightGBM | la más rápida con muchos datos |
| CatBoost | categorías sin preparar nada |

`HistGradientBoosting`, de scikit-learn, usa la misma idea que LightGBM y **acepta nulos** sin rellenar. Regla para ajustarlos: tasa baja (0.05), muchos árboles y **parada temprana**, que los detiene cuando la validación deja de mejorar.

#### Kernels de una SVM
| Kernel | Frontera | Cuándo |
|---|---|---|
| lineal | recta | muchas variables y pocas muestras (genómica) |
| RBF | curva | pocas variables, relación no lineal |
| polinomial | curva | casi nunca es la primera opción |

`gamma` dice hasta dónde influye cada punto: alto, la frontera se enreda alrededor de cada uno y memoriza. `C` alto castiga cada error y también tiende a memorizar.

#### Orden recomendado al empezar
1. Predicción constante. 2. Logística. 3. Random Forest sin ajustar. 4. Boosting ajustado.

Si el paso 4 no le gana al 2 por más que la desviación, te quedas con el 2.

#### Los vectores de soporte
La frontera de un SVM no depende de todos los datos: solo de los puntos que quedan justo en el borde, llamados **vectores de soporte**. Si borras cualquier otro punto, la frontera no se mueve. El **kernel** es el truco que compara los puntos como si estuvieran en un espacio con más dimensiones, donde una línea recta sí alcanza a separarlos, sin tener que calcular ese espacio.

### Errores comunes
- **Más árboles en Random Forest "para que aprenda más".** Desde cierto punto solo tarda más; no sobreajusta por eso. En boosting **sí**.
- **SVM con 200.000 filas.** Puede tardar horas. Usa `LinearSVC` o boosting.
- **Olvidar escalar para SVM.**
- **Ajustar 8 parámetros a la vez.** Empieza por profundidad y tasa.

### Ejercicios

**Ejercicio.** ¿Por qué Random Forest usa un subconjunto de variables al azar en cada corte?

**Solución.** Para que los árboles sean distintos entre sí. Si todos usaran la misma variable fuerte, serían casi iguales y promediarlos no ayudaría.

**Ejercicio.** Un modelo da AUC 0.912 ± 0.03 y otro 0.918 ± 0.03. ¿Cuál es mejor?

**Solución.** No se puede afirmar: la diferencia es mucho menor que la variación. Elige por sencillez, velocidad o interpretabilidad.

**Ejercicio.** Escribe `votar(predicciones)`: recibe una lista de listas (una por modelo, con etiquetas) y devuelve la etiqueta más votada para cada muestra. En empate gana la menor.

**Solución.** 
```python
from collections import Counter
def votar(predicciones):
    salida = []
    for votos in zip(*predicciones):                       # una tupla por muestra
        c = Counter(votos)
        salida.append(min(c, key=lambda e: (-c[e], e)))    # más votos; si empata, la menor
    return salida
```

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

### Más a fondo
#### k-means por dentro
1. Elige k centros al azar. 2. Asigna cada punto al más cercano. 3. Mueve cada centro al promedio de los suyos. 4. Repite hasta que nada cambie.

Como el inicio es al azar, puede quedar en una mala solución: por eso `n_init=10` lo intenta diez veces.

#### Cómo medir la distancia entre dos grupos
En clustering jerárquico eliges el enlace (*linkage*):

| Enlace | Distancia entre grupos | Efecto |
|---|---|---|
| `single` | entre los dos puntos más cercanos | cadenas largas |
| `complete` | entre los dos más lejanos | grupos compactos |
| `average` | promedio de todos los pares | intermedio; bueno con correlación |
| `ward` | lo que menos aumenta la dispersión | grupos parejos; **solo** con distancia euclidiana |

#### Dos distancias, dos preguntas
```python
import numpy as np
from scipy.spatial.distance import euclidean, correlation
a = np.array([1, 2, 3, 4]); b = a * 10; c = np.array([4, 3, 2, 1])
print("a y b: euclidiana", round(euclidean(a, b), 1), "| correlación", round(correlation(a, b), 2))
print("a y c: euclidiana", round(euclidean(a, c), 1), " | correlación", round(correlation(a, c), 2))
```
`a` y `b` suben juntos: son el mismo **patrón** a otra escala. Para la euclidiana están lejísimos; para la correlación son idénticos. Para genes casi siempre quieres lo segundo.

#### Elegir los parámetros de DBSCAN
`min_samples`: cerca del doble del número de variables. `eps`: calcula la distancia de cada punto a su k-ésimo vecino, ordénalas y busca el codo. **HDBSCAN** (está en scikit-learn) evita elegir `eps`.

#### Evaluar sin conocer la respuesta
Silueta, Davies-Bouldin (menos es mejor) y Calinski-Harabasz (más es mejor). Y si conoces las etiquetas reales, **ARI**: 1 es coincidencia perfecta, 0 es azar. Ninguna reemplaza la pregunta principal: ¿estos grupos significan algo para quien los va a usar?

#### Caso de negocio
**RFM** agrupa clientes por hace cuánto compraron, con qué frecuencia y cuánto gastan. Es el clustering que más piden en ofertas de análisis comercial, y el mismo código sirve para agrupar pacientes por adherencia.

### Errores comunes
- **No escalar.** Los ingresos en pesos aplastan a la edad.
- **Reportar "encontré 4 grupos" cuando tú pediste 4.**
- **Agrupar y luego probar con p si los grupos difieren en las mismas variables.** Siempre difieren: los armaste así.
- **`ward` con correlación.** No es válido.

### Ejercicios

**Ejercicio.** DBSCAN te dice que todos los puntos son ruido. ¿Qué parámetro cambias y hacia dónde?

**Solución.** `eps` es muy pequeño: súbelo. (También puede ser que `min_samples` sea muy alto.) Revisa además que los datos estén escalados.

**Ejercicio.** Agrupas muestras de RNA-seq y los grupos coinciden con la **fecha de secuenciación**, no con la enfermedad. ¿Qué encontraste?

**Solución.** Un **efecto de lote** (*batch*): una diferencia técnica, no biológica. Se incluye el lote en el diseño del análisis (en DESeq2, `~ lote + condicion`).

**Ejercicio.** Programa un paso de k-means: `paso(X, centros)` devuelve `(etiquetas, nuevos_centros)`. Si un centro queda sin puntos, conserva el anterior.

**Solución.** 
```python
import numpy as np
def paso(X, centros):
    d = np.linalg.norm(X[:, None, :] - centros[None, :, :], axis=2)   # cada punto con cada centro
    e = d.argmin(axis=1)
    nuevos = np.array([X[e == k].mean(axis=0) if (e == k).any() else centros[k]
                       for k in range(len(centros))])
    return e, nuevos
```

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

### Más a fondo
#### PCA en palabras
Imagina la sombra de un objeto. PCA gira el objeto hasta encontrar la sombra que **más se parece** a él. PC1 es la dirección más ancha; PC2, la más ancha entre las que son perpendiculares a la primera.

#### ¿Cuántos ejes conservar?
- Los que sumen 80 o 90% de la varianza: `PCA(n_components=0.9)` los elige solo.
- El codo de la gráfica de varianza (*scree plot*).
- En célula única, entre 10 y 50 por costumbre.

#### Leer las cargas
```python
import pandas as pd
from sklearn.datasets import load_wine
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler
d = load_wine(as_frame=True)
p = PCA(2).fit(StandardScaler().fit_transform(d.data))
c = pd.Series(p.components_[0], index=d.data.columns)
print(c.reindex(c.abs().sort_values(ascending=False).index).head(4).round(2))
print("Varianza explicada:", p.explained_variance_ratio_.round(2))
```
Esas son las variables que definen PC1. El **signo** no significa nada por sí solo: en otra versión puede salir al revés, y el resultado es el mismo.

#### Parámetros de t-SNE y UMAP
| Método | Parámetro | Bajo | Alto |
|---|---|---|---|
| t-SNE | `perplexity` (5 a 50) | islas pequeñas | estructura más general |
| UMAP | `n_neighbors` (5 a 50) | detalle local | visión global |
| UMAP | `min_dist` (0 a 0.5) | puntos apretados | puntos sueltos |

Prueba siempre 3 valores y 2 semillas. Si una "isla" solo aparece con una combinación, no la reportes.

UMAP es más rápido, conserva algo mejor lo global y puede proyectar datos nuevos. t-SNE clásico no puede.

#### PCA como detector de problemas
Colorea el mismo PCA por condición, por lote, por sexo y por profundidad de secuenciación. Si PC1 separa lotes, tienes un problema que ningún modelo arregla después si condición y lote están mezclados.

### Errores comunes
- **Agrupar sobre las coordenadas de UMAP** y tratar los grupos como prueba. Agrupa sobre los PCs.
- **No escribir el porcentaje de varianza** en los ejes.
- **PCA sin escalar** cuando las unidades son distintas.
- **Interpretar la distancia entre islas.**

### Ejercicios

**Ejercicio.** En un PCA de RNA-seq, una muestra tratada cae en medio de los controles. Da dos explicaciones.

**Solución.** Pudo haber un intercambio de etiquetas, o el tratamiento no funcionó en esa muestra. Se revisa el registro del laboratorio y genes conocidos antes de decidir nada. No se elimina solo porque estorba.

**Ejercicio.** Un informe dice: "en el UMAP, las células T están más lejos de las B que de los monocitos, así que son más distintas". ¿Es válido?

**Solución.** No. La distancia entre grupos en UMAP no es confiable. Se compara en el espacio original o con PCA.

**Ejercicio.** Escribe `pca(X, k)` con NumPy: centra, usa `np.linalg.svd` y devuelve `(coordenadas, proporcion_varianza)` de los k primeros ejes.

**Solución.** 
```python
import numpy as np
def pca(X, k):
    C = X - X.mean(axis=0)
    U, S, Vt = np.linalg.svd(C, full_matrices=False)
    var = S**2 / (S**2).sum()
    return C @ Vt[:k].T, var[:k]
```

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

### Más a fondo
#### El pipeline con validación cruzada
```python
import numpy as np, pandas as pd
from sklearn.pipeline import make_pipeline
from sklearn.compose import make_column_transformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder, FunctionTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
d = pd.read_csv("sesiones.csv")
y = d["complicacion"].notna().astype(int)
ganancia = lambda t: pd.DataFrame({"kg": t["peso_pre"] - t["peso_post"]})
prep = make_column_transformer(
    (make_pipeline(FunctionTransformer(ganancia), StandardScaler()), ["peso_pre", "peso_post"]),
    (make_pipeline(SimpleImputer(strategy="median", add_indicator=True), StandardScaler()), ["ktv", "duracion_min"]),
    (OneHotEncoder(handle_unknown="ignore"), ["maquina_id"]))
r = cross_val_score(make_pipeline(prep, LogisticRegression()), d, y, cv=5, scoring="roc_auc")
print("AUC:", r.round(2), "media", r.mean().round(2))
```
`cross_val_score` recibe el pipeline **entero**: en cada vuelta vuelve a aprender mediana, escalado y categorías solo con el entrenamiento. Mira el resultado: ronda 0.5, es decir, azar. Con estas columnas **no** se puede predecir la complicación. Es una respuesta válida, y publicarla dice más de ti que un 0.99 con fuga. Fíjate también en cuánto saltan los cinco valores: con pocos casos, una sola división te habría engañado.

#### Un paso hecho por ti
`FunctionTransformer` convierte cualquier función en un paso. Sirve si la función **no aprende nada** de los datos. Si aprende (por ejemplo, guarda un percentil), escribe una clase:
```python
from sklearn.base import BaseEstimator, TransformerMixin
class Recortar(BaseEstimator, TransformerMixin):
    def __init__(self, q=.99): self.q = q
    def fit(self, X, y=None):
        self.tope_ = np.quantile(X, self.q, axis=0); return self     # aprende
    def transform(self, X): return np.minimum(X, self.tope_)          # aplica
```

#### Validación anidada
Si ajustas con `GridSearchCV` y reportas `best_score_`, el número sale algo inflado: elegiste el mejor de muchos. Lo correcto es envolver la búsqueda en otra validación: `cross_val_score(GridSearchCV(...), X, y, cv=5)`.

#### Guardar y volver a usar
`joblib.dump(busqueda.best_estimator_, "modelo.joblib")` guarda preparación y modelo. Una `lambda` dentro del pipeline **no** se puede guardar: define la función con `def` en un archivo `.py` que también exista donde lo cargues.

### Errores comunes
- **`modelo_C` con un solo guion.** Son dos: `modelo__C`.
- **Rejilla de 6 parámetros por 5 valores.** Son 15.625 combinaciones por 5 particiones. Usa la búsqueda al azar.
- **Transformar antes del pipeline "porque es más cómodo".** Vuelve la fuga.
- **Columnas que no nombras** en ColumnTransformer: se **descartan** en silencio (`remainder="drop"`).

### Ejercicios

**Ejercicio.** ¿Para qué sirve `handle_unknown="ignore"`?

**Solución.** Para que no falle si en producción aparece una categoría que no estaba en el entrenamiento, por ejemplo un tipo de acceso nuevo.

**Ejercicio.** Quieres probar también estrategia de nulos "mean" y "median". ¿Cómo se llama ese parámetro en la búsqueda?

**Solución.** `prep__num__nulos__strategy`: se sigue el camino de nombres, separado por doble guion bajo.

**Ejercicio.** Tu búsqueda prueba 4 valores de `C`, 3 de `max_iter` y 2 estrategias de nulos con 5 particiones. ¿Cuántos modelos entrena?

**Solución.** 4 × 3 × 2 = 24 combinaciones por 5 particiones = **120**, más 1 final con todos los datos (`refit`).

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

### Más a fondo
#### Leer un waterfall con números
Riesgo base del modelo: 20%. Este paciente: 45%.

| Variable | Valor | Empuja |
|---|---|---|
| Albúmina | 2.9 | +18 |
| Edad | 78 | +12 |
| Acceso | fístula | -5 |
| **Suma** | | 20 + 25 = 45 |

Eso es SHAP: lo que cada variable aporta desde el promedio hasta su predicción. `force_plot` es el mismo dibujo acostado.

#### Las otras gráficas
- **`summary_plot`** (o *beeswarm*): cada punto es un paciente; el color es el valor de la variable. Rojo a la derecha: valores altos **suben** el riesgo.
- **`dependence_plot`**: una variable contra su efecto. Muestra umbrales: *el efecto de la albúmina cambia por debajo de 3.5*.

Para árboles usa `TreeExplainer`: exacto y rápido. En modelos de clasificación, revisa si los valores están en **log-odds** y no en probabilidad: es lo habitual en boosting.

#### LIME
Crea copias del paciente con pequeños cambios, mira qué responde el modelo y ajusta una regresión sencilla **alrededor de ese caso**. Es rápido y sirve para texto e imágenes, pero es menos estable: dos corridas pueden dar explicaciones distintas. Hoy se usa más SHAP.

#### Modelos que no necesitan explicación
Regresión logística, árbol pequeño, puntajes clínicos con enteros. Si dan casi lo mismo que la caja negra, en salud son mejor opción: el médico puede revisar la cuenta él mismo.

#### Interpretar para depurar
Es el uso más valioso. Si la variable número uno es `id_equipo` o `hora_registro`, el modelo encontró un atajo. En un estudio famoso, un modelo de neumonía en radiografías reconocía **el hospital**, por las marcas de la placa, y no la enfermedad.

### Errores comunes
- **"SHAP demuestra que la albúmina baja causa…".** Explica el modelo.
- **Repartir importancia entre variables gemelas** y concluir que ninguna importa. Entre dos muy correlacionadas, la permutación baja las dos.
- **Permutar sobre el entrenamiento.** Hazlo sobre la prueba.
- **Mostrar 30 variables al médico.** Con 5 basta.

### Ejercicios

**Ejercicio.** Explica a un médico: riesgo base 20%; edad +12, albúmina baja +18, fístula -5.

**Solución.** "En promedio, estos pacientes tienen un riesgo de 20%. En este caso el modelo da 45%. Sube sobre todo por la albúmina baja, y también por la edad. Tener fístula lo baja un poco. Es una estimación para priorizar, no un diagnóstico."

**Ejercicio.** El modelo predice menor mortalidad en neumonía para los asmáticos. ¿Qué pudo pasar?

**Solución.** Es un caso real: a los asmáticos los ingresaban directo a cuidados intensivos, y por eso morían menos. El modelo aprendió el efecto del tratamiento, no el riesgo. Sin interpretarlo, habría sido peligroso.

**Ejercicio.** Escribe `importancia(predecir, X, y, col, semilla=0)`: devuelve cuánto **baja** la exactitud al desordenar la columna `col`. No debe modificar la matriz original.

**Solución.** 
```python
import numpy as np
def importancia(predecir, X, y, col, semilla=0):
    base = (predecir(X) == y).mean()
    Z = X.copy()
    Z[:, col] = np.random.default_rng(semilla).permutation(Z[:, col])
    return float(base - (predecir(Z) == y).mean())
```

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

### Más a fondo
#### La auditoría, con el código que la responde
| Pregunta | Cómo la compruebas |
|---|---|
| ¿Hay fuga? | Baraja las etiquetas y vuelve a correr **todo**. Debe dar cerca de 0.5. Si da 0.8, hay fuga. |
| ¿Muestras repetidas? | `df.duplicated().sum()`, y el mismo paciente en los dos lados |
| ¿Es mejor que el azar? | `DummyClassifier` |
| ¿Es mejor que algo simple? | logística con 10 genes |
| ¿Depende de la semilla? | repítelo con 10 semillas |

La primera es la prueba más poderosa que existe, y casi nadie la hace:
```python
import numpy as np
from sklearn.datasets import load_breast_cancer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import permutation_test_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
X, y = load_breast_cancer(return_X_y=True)
real, azar, p = permutation_test_score(make_pipeline(StandardScaler(), LogisticRegression()), X, y,
                                       cv=5, n_permutations=20, scoring="roc_auc", random_state=0)
print("AUC real:", real.round(3), "| con etiquetas barajadas:", azar.mean().round(3), "| p =", round(p, 3))
```

#### El antes y el después
| | Versión 1 | Versión 2 |
|---|---|---|
| Selección de genes | con todos los datos | dentro de cada partición |
| Validación | una división | 5 particiones repetidas 5 veces |
| Métrica | exactitud | recall por clase y matriz de confusión |
| Explicación | ninguna | 10 genes principales y su función conocida |

#### Commits que cuentan la historia
Un commit por corrección: *"Mueve la selección de genes dentro de la validación"*, *"Agrega prueba con etiquetas barajadas"*. Quien mire tu historial verá cómo piensas. Si el proyecto fue en equipo, trabaja en una rama y propón los cambios con un pull request.

### Errores comunes
- **Borrar la versión 1.** Guárdala: el contraste es la historia.
- **Cambiar 5 cosas en un commit.** No sabrás cuál movió el número.
- **Exagerar.** Con 800 muestras de un solo estudio, dilo.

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


## Examen de la semana 14

1. ¿Qué diferencia principal hay entre bagging y boosting?
   - a) Boosting no puede sobreajustar
   - b) Bagging entrena en paralelo y promedia; boosting entrena en cadena y corrige errores
   - c) No hay diferencia
   - d) Bagging usa redes y boosting usa árboles

2. Tienes 80 muestras y 15.000 genes. ¿Qué kernel pruebas primero en una SVM?
   - a) RBF
   - b) Ninguno
   - c) Polinomial de grado 5
   - d) Lineal

3. Quieres agrupar genes por la forma de su cambio, sin importar el nivel. ¿Qué distancia?
   - a) Manhattan
   - b) Cualquiera
   - c) Euclidiana sin escalar
   - d) Correlación

4. ¿Qué hace k-means si los datos no tienen grupos?
   - a) Da error
   - b) Devuelve un solo grupo
   - c) Devuelve k grupos de todos modos
   - d) Marca todo como ruido

5. ¿Qué **no** puedes concluir de un UMAP?
   - a) Que conviene mirar un grupo pequeño
   - b) Que dos grupos lejanos son más distintos que dos cercanos
   - c) Que hay puntos parecidos entre sí
   - d) Que hay una mezcla de lotes

6. PC1 separa las muestras por fecha de secuenciación. ¿Qué es?
   - a) Un hallazgo biológico
   - b) Efecto de lote
   - c) Un error de PCA
   - d) Sobreajuste

7. ¿Cómo se escribe el ajuste `C` del paso `modelo` en una búsqueda?
   - a) `modelo.C`
   - b) `modelo__C`
   - c) `C[modelo]`
   - d) `modelo_C`

8. ¿Qué pasa con las columnas que no nombras en un ColumnTransformer?
   - a) Dan error
   - b) Se escalan
   - c) Pasan sin cambios
   - d) Se descartan

9. SHAP da +0.18 a "albúmina baja". ¿Qué significa?
   - a) Que 18% de los pacientes la tiene baja
   - b) Que en este modelo empuja la predicción hacia arriba para ese caso
   - c) Que la albúmina baja causa la enfermedad
   - d) Que el modelo falla 18%

10. Barajas las etiquetas, repites todo y obtienes AUC de 0.85. ¿Qué indica?
   - a) El modelo es excelente
   - b) Hay fuga de datos
   - c) Es normal
   - d) Faltan datos

**Respuestas**

- 1b: Por eso agregar árboles puede sobreajustar en boosting, pero no en Random Forest.
- 2d: Con tantas variables ya hay espacio de sobra para separar con una recta.
- 3d: Dos genes que suben juntos quedan cerca aunque uno se exprese 10 veces más.
- 4c: Por eso hay que comprobar estabilidad y silueta.
- 5b: Las distancias entre grupos dependen de los parámetros.
- 6b: Hay que incluir el lote en el diseño o corregirlo.
- 7b: Doble guion bajo.
- 8d: Es el valor por defecto, `remainder="drop"`.
- 9b: Explica el modelo, no la realidad.
- 10b: Sin relación entre datos y etiquetas debería dar cerca de 0.5.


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

### Más a fondo
#### Una neurona, con números
Entradas: edad escalada 1.2 y albúmina escalada -0.8. Pesos: 0.5 y -1.0. Sesgo: 0.1.

`z = 1.2×0.5 + (-0.8)×(-1.0) + 0.1 = 0.6 + 0.8 + 0.1 = 1.5`
Con sigmoide: `1 / (1 + e^-1.5) = 0.82`. La neurona dice 82%.

Una regresión logística es **exactamente** una neurona con sigmoide. Una red es muchas de ellas en capas.

#### Funciones de activación
| Función | Sale | Dónde |
|---|---|---|
| ReLU | 0 si es negativo, igual si es positivo | capas internas |
| sigmoide | de 0 a 1 | salida de sí o no |
| tanh | de -1 a 1 | redes recurrentes, casos especiales |
| softmax | varias que suman 1 | salida de varias clases |

¿Por qué ya no se usa sigmoide adentro? Porque en los extremos queda plana: su derivada es casi 0 y la señal de aprendizaje se apaga al ir hacia atrás. Es el **gradiente que se desvanece**.

#### Funciones de pérdida
| Problema | Pérdida |
|---|---|
| Número | error cuadrático medio |
| Sí o no | entropía cruzada binaria |
| Varias clases | entropía cruzada |

La entropía cruzada castiga la **confianza equivocada**: si era enfermo y dijiste 0.9, la pérdida es 0.11; si dijiste 0.01, es 4.6.

#### Ver el efecto de la tasa de aprendizaje
Queremos el mínimo de `y = x²`, que está en 0. Empezamos en 5:
```python
for tasa in (0.01, 0.3, 0.9, 1.05):
    x = 5.0
    for _ in range(25): x -= tasa * 2 * x          # la derivada de x² es 2x
    print(f"tasa {tasa}: después de 25 pasos x = {x:.4f}")
```
Con 0.01 apenas avanza; con 0.3 llega; con 0.9 salta de lado a lado pero se acerca; con 1.05 cada salto es más grande y **explota**. Esa última es la causa de los `nan`.

#### La cuenta de los ajustes
Iteraciones por época = ejemplos / tamaño del lote. Lotes pequeños (16 a 64): pasos ruidosos que suelen generalizar bien. Lotes grandes: más rápidos en GPU, y piden una tasa mayor.

#### Capa densa y arquitectura
En una **capa densa** cada neurona recibe todas las salidas de la capa anterior. Con 10 entradas y 16 neuronas hay 10 × 16 pesos más 16 sesgos: **176 parámetros**. La **arquitectura** es la lista de capas y tamaños: `10, 16, 8, 1`. Empieza pequeña y crece solo si el modelo no logra aprender ni los datos de entrenamiento.

### Errores comunes
- **No escalar las entradas.** Aprende lentísimo o no aprende.
- **Pesos iniciales todos en 0.** Todas las neuronas aprenden lo mismo. Las librerías ya lo resuelven.
- **Red profunda para 200 filas de una tabla.** Boosting casi siempre gana en tablas.
- **Mirar solo la exactitud.** La pérdida avisa antes.

### Ejercicios

**Ejercicio.** La pérdida sube y baja sin control, y a veces da `nan`. ¿Qué cambias primero?

**Solución.** Bajar la tasa de aprendizaje (por ejemplo, dividir entre 10). Si sigue, revisar que los datos estén escalados.

**Ejercicio.** 1.000 imágenes, lotes de 50, 10 épocas. ¿Cuántas veces se ajustan los pesos?

**Solución.** 1.000 / 50 = 20 ajustes por época; × 10 = **200**.

**Ejercicio.** ¿Qué activación de salida usas? (a) célula parasitada o no; (b) uno de 8 tipos de célula; (c) predecir la edad.

**Solución.** (a) sigmoide, (b) softmax, (c) ninguna (salida lineal).

**Ejercicio.** Escribe `neurona(x, w, b)` con sigmoide y `perdida(y, p)`: entropía cruzada binaria promedio. Recorta `p` entre 1e-7 y 1-1e-7 para no calcular log(0).

**Solución.** 
```python
import numpy as np
def neurona(x, w, b):
    return 1 / (1 + np.exp(-(np.dot(x, w) + b)))

def perdida(y, p):
    p = np.clip(p, 1e-7, 1 - 1e-7)
    return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))
```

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

### Más a fondo
#### Crear tensores
| Quiero | Código |
|---|---|
| Desde una lista | `torch.tensor([1., 2., 3.])` |
| Desde NumPy | `torch.from_numpy(a)` (comparten memoria: si cambias uno, cambia el otro) |
| Ceros, unos, azar | `torch.zeros(3, 4)`, `torch.ones(2)`, `torch.rand(2, 3)`, `torch.randn(2, 3)` |
| Igual forma que otro | `torch.zeros_like(x)` |
| De vuelta a NumPy | `x.detach().cpu().numpy()` |

El tipo importa: las redes esperan `float32`, y NumPy trabaja en `float64`. Las etiquetas de varias clases van en `long` (enteros).

#### Cambiar la forma
| Método | Para |
|---|---|
| `x.reshape(32, -1)` | aplanar; `-1` significa "calcúlalo tú" |
| `x.view(...)` | igual, pero falla si la memoria no está seguida |
| `x.unsqueeze(0)` | agregar una dimensión: de una imagen a un lote de una |
| `x.squeeze(1)` | quitar una dimensión de tamaño 1 |
| `x.permute(0, 3, 1, 2)` | cambiar el **orden** de los ejes |

`reshape` y `permute` **no** son intercambiables. Si usas reshape para mover los canales, la forma queda bien y la imagen queda destruida. No da error: solo no aprende.

#### Broadcasting: estirar dimensiones
Dos formas son compatibles si, mirando desde el **final**, cada par de tamaños es igual o uno de ellos es 1.
```python
import numpy as np
lote = np.ones((8, 3, 64, 64)); media = np.array([.5, .4, .3])
try: lote - media
except ValueError as e: print("Falla: 64 contra 3")
print((lote - media.reshape(1, 3, 1, 1)).shape)     # ahora sí: una media por canal
print((np.ones((5, 1)) - np.ones(5)).shape, "<- trampa: esperabas (5, 1)")
```
La trampa de la última línea es famosa: si tu predicción es `(32, 1)` y la etiqueta `(32,)`, la resta da `(32, 32)`. La red entrena, no da error y aprende mal.

#### El grafo dinámico
Cada operación deja una nota: "vine de multiplicar a por b". Esas notas forman un **grafo**. `backward()` lo recorre hacia atrás con la regla de la cadena. Es *dinámico* porque se vuelve a construir en cada paso: puedes usar `if` y `for` normales de Python. Después de `backward()` se libera.

### Errores comunes
- **`RuntimeError: expected Float but found Double`.** Agrega `.float()`.
- **`mat1 and mat2 shapes cannot be multiplied`.** La capa espera otro número de entradas: imprime `x.shape` justo antes.
- **Llamar `.numpy()` a un tensor con gradiente.** Primero `.detach()`.
- **Guardar `perdida` en una lista.** Guarda el grafo entero y llena la memoria. Guarda `perdida.item()`.

### Ejercicios

**Ejercicio.** Tienes un tensor `(32, 64, 64, 3)` que viene de Keras. ¿Cómo lo pasas al orden de PyTorch?

**Solución.** `x.permute(0, 3, 1, 2)` da `(32, 3, 64, 64)`. No uses `reshape`: cambiaría la forma, pero revolvería los píxeles.

**Ejercicio.** Calcula a mano la derivada de y = 5x³ en x = 2. ¿Qué dará autograd?

**Solución.** 15x² = 15 × 4 = **60**.

**Ejercicio.** "Expected all tensors to be on the same device". ¿Qué falta?

**Solución.** Mover los datos al mismo dispositivo que el modelo: `x = x.to(dispositivo)`.

**Ejercicio.** ¿Qué forma da cada suma? (a) `(4, 1) + (1, 5)`; (b) `(32, 10) + (10,)`; (c) `(3, 4) + (3,)`.

**Solución.** (a) `(4, 5)`. (b) `(32, 10)`. (c) **Error**: desde el final compara 4 con 3. Se arregla con `(3, 1)`.

**Ejercicio.** Verifica una derivada como lo hace un programa de pruebas. Escribe `derivada(f, x, h=1e-5)` con la fórmula central: (f(x+h) - f(x-h)) / 2h.

**Solución.** 
```python
def derivada(f, x, h=1e-5):
    return (f(x + h) - f(x - h)) / (2 * h)
```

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

### Más a fondo
#### Dos maneras de definir una red
```python
# Rápida: una capa tras otra
red = nn.Sequential(nn.Linear(30, 64), nn.ReLU(), nn.Dropout(.2), nn.Linear(64, 1))

# Con clase: cuando el camino no es recto (dos entradas, saltos, varias salidas)
class DosEntradas(nn.Module):
    def __init__(self):
        super().__init__()                 # sin esto, nada funciona
        self.clinica = nn.Linear(10, 16)
        self.genes = nn.Linear(500, 16)
        self.salida = nn.Linear(32, 1)
    def forward(self, c, g):
        return self.salida(torch.cat([torch.relu(self.clinica(c)), torch.relu(self.genes(g))], 1))
```

#### Tu propio Dataset
Tres métodos y listo. Sirve cuando los datos no caben en memoria: lee uno por uno.
```python
class Celulas(torch.utils.data.Dataset):
    def __init__(self, tabla, transf): self.t, self.f = tabla, transf
    def __len__(self): return len(self.t)
    def __getitem__(self, i):
        fila = self.t.iloc[i]
        return self.f(Image.open(fila.ruta).convert("RGB")), float(fila.parasitada)
```

#### Pérdida y salida: la tabla que evita la mitad de los errores
| Problema | Neuronas de salida | Pérdida | Etiqueta |
|---|---|---|---|
| Sí o no | 1, sin sigmoide | `BCEWithLogitsLoss` | float, misma forma |
| Varias clases | una por clase, sin softmax | `CrossEntropyLoss` | long, número de clase |
| Número | 1 | `MSELoss` o `L1Loss` | float |

Las dos primeras aplican la activación por dentro. Si la pones tú también, se aplica **dos veces**.

#### Optimizadores
- **SGD con momento**: simple; con la tasa bien elegida, muy bueno en imágenes.
- **Adam**: ajusta el paso de cada peso. Funciona casi sin tocar nada con `lr=1e-3`.
- **AdamW**: Adam con la penalización de pesos bien hecha. **Tu opción por defecto.**

#### Guardar bien
Guarda `state_dict()` (los pesos), no el objeto entero. Para continuar un entrenamiento guarda también el optimizador y la época. Junto al archivo, deja escrito el escalador: sin él, la red recibe datos en otra escala.

#### Prueba de cordura
Antes de entrenar horas, intenta que la red **memorice un solo lote**: 100 pasos con los mismos 32 ejemplos. La pérdida debe llegar casi a 0. Si no llega, hay un error en el código, no en los datos.

### Errores comunes
- **Olvidar `super().__init__()`.**
- **Guardar capas en una lista normal.** PyTorch no las ve y no las entrena. Usa `nn.ModuleList`.
- **Olvidar `red.eval()`.** Resultados distintos cada vez.
- **`(32, 1)` contra `(32,)`.** Usa `.squeeze(1)`.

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

**Ejercicio.** Ordena las líneas: `perdida.backward()`, `opt.step()`, `pred = red(x)`, `opt.zero_grad()`, `perdida = criterio(pred, y)`.

**Solución.** `zero_grad`, `pred`, `perdida`, `backward`, `step`. El `zero_grad` puede ir también al final, después de `step`; lo que no puede es ir entre `backward` y `step`, porque borraría lo que acabas de calcular.

**Ejercicio.** ¿Cuántos parámetros tiene `nn.Linear(30, 32)`? ¿Y la red `30, 32, 1` completa?

**Solución.** 30×32 pesos + 32 sesgos = **992**. La segunda capa: 32×1 + 1 = 33. Total **1.025**.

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

### Más a fondo
#### Una convolución, a mano
Un filtro de 3×3 se desliza por la imagen. En cada posición multiplica y suma. Este detecta bordes verticales:
```python
import numpy as np
img = np.zeros((5, 6), int); img[:, 3:] = 9                  # mitad oscura, mitad clara
f = np.array([[-1, 0, 1]] * 3)
sal = np.array([[(img[i:i+3, j:j+3] * f).sum() for j in range(4)] for i in range(3)])
print(img, "\n\nMapa de rasgos:\n", sal)
```
El resultado es alto justo donde cambia la intensidad. Ese es un **mapa de rasgos**. Una capa con 16 filtros produce 16 mapas. La gran idea: los números del filtro **no los pones tú**, los aprende la red.

#### ¿Por qué gana a una red densa?
- **Comparte pesos**: el mismo filtro sirve en toda la imagen. Un `Conv2d(3, 16, 3)` tiene 448 parámetros; una capa densa sobre 64×64×3 con 16 neuronas, 196.624.
- **No le importa el lugar**: el parásito se detecta igual arriba o abajo.

Parámetros de una convolución: `(kernel² × canales de entrada + 1) × filtros`. Para 3, 16 y kernel 3: (9×3+1)×16 = 448.

#### Pooling
**Max** se queda con el valor más fuerte: "¿hay un borde por aquí?". **Average** promedia, y se usa al final, resumiendo cada mapa en un número (`AdaptiveAvgPool2d(1)`): así la red acepta imágenes de cualquier tamaño.

#### Transferencia, en dos etapas
1. Congela todo y entrena solo la última capa, 3 a 5 épocas.
2. Descongela las últimas capas y sigue con una tasa 10 veces menor.

Las imágenes deben prepararse **como en el entrenamiento original**: 224×224 y la media y desviación de ImageNet. Viene incluido: `ResNet18_Weights.DEFAULT.transforms()`.

#### Keras y PyTorch, lado a lado
| Keras | PyTorch |
|---|---|
| `Conv2D(16, 3, padding="same")` | `nn.Conv2d(3, 16, 3, padding=1)` |
| deduce los canales de entrada | se los dices tú |
| canales al final | canales primero |
| `activation="relu"` adentro | `nn.ReLU()` aparte |
| `Dense(1, activation="sigmoid")` | `nn.Linear(64, 1)` y la pérdida con logits |
| `model.fit(...)` | tu ciclo |

### Errores comunes
- **Aumento de datos en validación.** Solo en entrenamiento.
- **Voltear lo que no se puede voltear.** Una radiografía de tórax al revés pone el corazón a la derecha.
- **Dividir por imagen y no por paciente.** Fuga.
- **No normalizar como la red original** en transferencia.

### Ejercicios

**Ejercicio.** Imagen de 128×128, tres bloques como los del ejemplo. ¿Qué tamaño sale?

**Solución.** 128, 64, 32, **16**. Cada bloque divide entre 2 por el pooling.

**Ejercicio.** Una convolución con kernel 5, padding 0 y stride 1 sobre 32×32. ¿Tamaño de salida?

**Solución.** (32 + 0 - 5) / 1 + 1 = **28**.

**Ejercicio.** Solo tienes 300 radiografías. ¿Red desde cero o transferencia?

**Solución.** Transferencia. Con 300 imágenes, una red desde cero sobreajusta casi seguro.

**Ejercicio.** Escribe `salida(tam, kernel, stride=1, padding=0)` con la fórmula de la lección (división entera hacia abajo).

**Solución.** 
```python
def salida(tam, kernel, stride=1, padding=0):
    return (tam + 2 * padding - kernel) // stride + 1
```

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

### Más a fondo
#### Cada técnica y dónde actúa
| Técnica | Cómo ayuda | Valor de inicio |
|---|---|---|
| Aumento de datos | más variedad | giros y volteos con sentido |
| Dropout | ninguna neurona es indispensable | 0.2 a 0.5 en capas densas |
| Weight decay | pesos pequeños, función más suave | 0.01 con AdamW |
| Parada temprana | corta antes de memorizar | paciencia de 5 a 10 |
| Red más pequeña | menos capacidad de memorizar | siempre es la primera que olvidamos |

#### Batch normalization
Después de cada capa, centra y escala los valores **del lote**. Permite tasas más altas, entrena más rápido y estable. Detalles que preguntan:
- En `train()` usa la media del lote; en `eval()`, la media acumulada. Por eso olvidar `eval()` cambia los resultados.
- Con lotes muy pequeños (2 o 4) funciona mal.
- El orden habitual: convolución, batch norm, ReLU.

#### Dropout visto con números
```python
import numpy as np
rng = np.random.default_rng(0); x = np.ones(10); p = .4
m = rng.random(10) > p
print("Entrenando:", (x * m / (1 - p)).round(2))   # apaga algunas y sube las demás
print("Evaluando: ", x)                            # no hace nada
```
¿Por qué dividir entre 0.6? Para que la suma promedio sea la misma en los dos momentos.

#### Programadores de tasa
| Programador | Idea |
|---|---|
| `ReduceLROnPlateau` | baja cuando la validación se estanca |
| `CosineAnnealingLR` | baja suave, en curva |
| `OneCycleLR` | sube y luego baja; muy rápido para llegar a un buen punto |

#### Diagnóstico en 1 minuto
1. ¿Memoriza un lote? Si no, hay un error de código. 2. ¿Baja la pérdida de entrenamiento? Si no: tasa, escalado o red muy pequeña. 3. ¿Baja la de validación? Si no: sobreajuste, regulariza. 4. ¿Validación **mejor** que entrenamiento? Puede ser normal, porque dropout solo actúa al entrenar.

### Errores comunes
- **Poner todas las técnicas a la vez.** No sabrás cuál sirvió.
- **Parada temprana mirando la prueba.** Se mira la validación.
- **Dropout de 0.5 en una red que no llega a aprender.** Empeora el subajuste.
- **`plan.step()` dentro del ciclo de lotes** cuando debía ir por época.

### Ejercicios

**Ejercicio.** Entrenamiento: 0.40, 0.25, 0.12, 0.05. Validación: 0.42, 0.31, 0.33, 0.45. ¿En qué época te quedas?

**Solución.** La segunda (0.31). Después, la validación empeora aunque el entrenamiento siga mejorando.

**Ejercicio.** ¿Por qué se copia con `deepcopy` y no con `mejores_pesos = red.state_dict()`?

**Solución.** Porque `state_dict()` devuelve referencias a los pesos vivos, que siguen cambiando. Al final tendrías los últimos, no los mejores.

**Ejercicio.** Escribe `parada(perdidas, paciencia, minimo=1e-4)`: recorre las pérdidas de validación y devuelve `(mejor_epoca, epoca_en_que_para)`, contando desde 0. Si nunca se dispara, la segunda es la última época.

**Solución.** 
```python
def parada(perdidas, paciencia, minimo=1e-4):
    mejor, mejor_ep, espera = float("inf"), 0, 0
    for i, p in enumerate(perdidas):
        if p < mejor - minimo:
            mejor, mejor_ep, espera = p, i, 0
        else:
            espera += 1
            if espera >= paciencia:
                return mejor_ep, i
    return mejor_ep, len(perdidas) - 1
```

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

### Más a fondo
#### Colab sin sorpresas
- **GPU**: *Entorno de ejecución, Cambiar tipo de entorno, T4 GPU*. Compruébalo con `!nvidia-smi`.
- **Se borra todo** al desconectarse. Monta Drive y guarda ahí los pesos:
```python
from google.colab import drive
drive.mount("/content/drive")
torch.save(red.state_dict(), "/content/drive/MyDrive/malaria.pt")
```
- Copia las imágenes **a la máquina** (`/content`) antes de entrenar. Leer 27.000 archivos desde Drive es lentísimo.
- La sesión gratuita se corta por inactividad y tiene un límite diario variable.

#### Semillas, todas
```python
import random, numpy as np, torch
def fijar(s=42):
    random.seed(s); np.random.seed(s); torch.manual_seed(s)
    torch.backends.cudnn.benchmark = False
    torch.backends.cudnn.deterministic = True
```
Una sola semilla puede ser suerte. Corre 3 y reporta media y desviación: para comparar dos marcos es imprescindible.

#### La tabla de comparación honesta
| | Keras | PyTorch |
|---|---|---|
| Exactitud (media ± DE, 3 semillas) | | |
| Recall de parasitadas | | |
| Segundos por época | | |
| Parámetros | | |
| Líneas de código | | |

Los parámetros deben ser **iguales**. Si no lo son, no es la misma red.

#### El detalle que da nivel
El conjunto de malaria tiene varias células **del mismo paciente** (el nombre del archivo empieza con el código del portaobjetos). Si divides al azar, células del mismo paciente quedan en los dos lados y la exactitud sale inflada. Divide por paciente con `GroupShuffleSplit` y compara los dos números. Pocos proyectos públicos lo hacen, y es una excelente historia para la entrevista.

### Errores comunes
- **Dejar la GPU conectada sin usarla.** Pierdes tu cuota del día.
- **"PyTorch es mejor que Keras"** porque dio 0.3% más. Está dentro de la variación de la semilla.
- **No guardar los pesos** y perder dos horas.
- **Subir las 27.000 imágenes a GitHub.** Enlaza el origen.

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


## Examen de la semana 15

1. ¿Qué pasa si quitas las funciones de activación de una red de 10 capas?
   - a) Nada
   - b) Aprende más rápido
   - c) Da error
   - d) Equivale a una sola capa lineal

2. La pérdida da `nan` a los pocos pasos. ¿Qué pruebas primero?
   - a) Agregar capas
   - b) Quitar la normalización
   - c) Bajar la tasa de aprendizaje
   - d) Subir el tamaño del lote

3. ¿Para qué sirve `x.permute(0, 3, 1, 2)`?
   - a) Aplanar la imagen
   - b) Pasar de canales al final a canales primero
   - c) Mover el tensor a la GPU
   - d) Agregar un lote

4. Predicción `(32, 1)` y etiqueta `(32,)`. ¿Qué forma tiene la resta?
   - a) (32, 1)
   - b) (32, 32)
   - c) Da error
   - d) (32,)

5. ¿Por qué se llama `opt.zero_grad()`?
   - a) Para liberar la GPU
   - b) Porque PyTorch acumula los gradientes entre pasos
   - c) Para apagar dropout
   - d) Para reiniciar los pesos

6. Usas `BCEWithLogitsLoss`. ¿Qué pones en la última capa?
   - a) Una sigmoide
   - b) Un softmax
   - c) Una ReLU
   - d) Una capa lineal sin activación

7. Entrada de 64×64, `Conv2d` con kernel 3 y padding 1, y luego `MaxPool2d(2)`. ¿Tamaño?
   - a) 64×64
   - b) 32×32
   - c) 31×31
   - d) 62×62

8. Tienes 300 imágenes médicas. ¿Qué estrategia conviene?
   - a) Una red profunda desde cero
   - b) Esperar a tener un millón
   - c) Regresión lineal sobre los píxeles
   - d) Transferencia desde una red ya entrenada

9. La pérdida de entrenamiento baja y la de validación sube. ¿Qué ocurre?
   - a) Todo va bien
   - b) Sobreajuste
   - c) Subajuste
   - d) Tasa muy baja

10. Divides 27.000 células al azar y varias son del mismo paciente. ¿Qué problema hay?
   - a) La GPU se llena
   - b) Fuga: el mismo paciente queda en entrenamiento y en prueba
   - c) Ninguno
   - d) Faltan datos

**Respuestas**

- 1d: Componer funciones lineales da otra función lineal.
- 2c: Pasos demasiado grandes hacen que los pesos exploten. Revisa también nulos en los datos.
- 3b: Con `reshape` la forma quedaría igual, pero la imagen quedaría destruida.
- 4b: Es broadcasting. No avisa y la red aprende mal.
- 5b: Sin eso, cada paso arrastra los anteriores.
- 6d: La pérdida ya aplica la sigmoide.
- 7b: La convolución no lo cambia y el pooling lo divide entre 2.
- 8d: Aprovechas filtros ya aprendidos y entrenas pocas capas.
- 9b: Regulariza, consigue más datos o quédate con la mejor época.
- 10b: Hay que dividir por paciente.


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

### Más a fondo
#### Comparar corridas sin perderte
En la interfaz de MLflow: marca varias corridas y pulsa **Compare**. Puedes filtrar como en SQL: `metrics.auc_media > 0.98 and params.max_depth = '5'`. Desde código:
```python
mejor = mlflow.search_runs(experiment_names=["cancer-mama"], order_by=["metrics.auc_media DESC"]).iloc[0]
print(mejor["run_id"], mejor["metrics.auc_media"])
```

#### Registro automático
`mlflow.autolog()` antes de entrenar guarda parámetros, métricas y modelo sin que escribas nada. Funciona con scikit-learn, PyTorch Lightning, XGBoost y otros. Ideal para empezar; después eliges qué guardar.

#### Registro de modelos con alias
```python
from mlflow import MlflowClient
v = mlflow.register_model(f"runs:/{mejor.run_id}/modelo", "riesgo")
MlflowClient().set_registered_model_alias("riesgo", "campeon", v.version)
modelo = mlflow.sklearn.load_model("models:/riesgo@campeon")
```
La API carga siempre `@campeon`. Para cambiar de modelo mueves el alias: no tocas el código. Si algo sale mal, lo devuelves a la versión anterior en un segundo.

#### Qué versión de los datos usé
Guarda una huella del archivo. Si cambia un solo byte, cambia la huella:
```python
import hashlib, pathlib
def huella(ruta): return hashlib.sha256(pathlib.Path(ruta).read_bytes()).hexdigest()[:12]
print("sesiones.csv", huella("sesiones.csv"))
```
Se registra con `mlflow.log_param("datos", huella(...))`. Para versionar archivos grandes existe **DVC**: funciona como Git, pero guarda los datos en S3 u otro lugar.

#### Alternativas que verás en ofertas
Weights & Biases, Neptune, Comet, y las propias de cada nube (SageMaker, Vertex AI, Azure ML). La idea es la misma: aprende una y entiendes todas.

### Errores comunes
- **Registrar solo los intentos buenos.** Los malos te ahorran repetirlos.
- **Nombres como "prueba2".** Usa etiquetas: `mlflow.set_tag("motivo", "agregué lote como variable")`.
- **Subir la carpeta `mlruns/` a Git.** Va en `.gitignore`.
- **Usar `Staging` y `Production`** de un tutorial viejo. Hoy son alias.

### Ejercicios

**Ejercicio.** ¿Parámetro, métrica o artefacto? (a) tasa de aprendizaje; (b) matriz de confusión en PNG; (c) recall de validación.

**Solución.** (a) parámetro, (b) artefacto, (c) métrica.

**Ejercicio.** Dos corridas: AUC 0.951 ± 0.004 con 2 segundos de predicción, y 0.953 ± 0.02 en 40 segundos. ¿Cuál llevas a producción?

**Solución.** La primera: mismo rendimiento en la práctica, más estable y 20 veces más rápida.

**Ejercicio.** Escribe `mejor_corrida(corridas)`: cada una es un diccionario con `nombre`, `auc`, `de` y `seg`. Regla: entre las que están a menos de **una desviación** (`de` de la mejor) del mejor AUC, elige la más rápida.

**Solución.** 
```python
def mejor_corrida(corridas):
    top = max(corridas, key=lambda c: c["auc"])
    cerca = [c for c in corridas if c["auc"] >= top["auc"] - top["de"]]
    return min(cerca, key=lambda c: c["seg"])["nombre"]
```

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

### Más a fondo
#### Diseñar bien las direcciones
| Quiero | Método y ruta |
|---|---|
| Lista de pacientes | `GET /pacientes?sede=norte` |
| Uno | `GET /pacientes/14` |
| Crear | `POST /pacientes` |
| Reemplazar o cambiar parte | `PUT` o `PATCH /pacientes/14` |
| Borrar | `DELETE /pacientes/14` |

El sustantivo va en la ruta y la acción en el método. `GET` nunca cambia nada, y sus parámetros quedan en registros e historiales: por eso los datos clínicos van en el cuerpo de un `POST`.

#### Más códigos
`201` creado, `204` hecho y sin contenido, `401` no te identificaste, `403` no tienes permiso, `429` demasiadas peticiones, `503` no disponible. Regla: **4xx** es error de quien pregunta; **5xx**, tuyo.

#### Validar de verdad con Pydantic
```python
from typing import Literal
from pydantic import BaseModel, Field, model_validator

class Sesion(BaseModel):
    acceso: Literal["fístula", "catéter", "injerto"]
    peso_pre: float = Field(gt=20, lt=250, examples=[72.5])
    peso_post: float = Field(gt=20, lt=250, examples=[70.1])

    @model_validator(mode="after")
    def coherente(self):
        if self.peso_post > self.peso_pre:
            raise ValueError("peso_post no puede ser mayor que peso_pre")
        return self
```
Con `Literal` solo se aceptan esos tres valores, y `/docs` los muestra como lista.

#### Errores claros
```python
from fastapi import HTTPException
if paciente is None:
    raise HTTPException(404, detail="No existe el paciente 14")
```
No devuelvas nunca el error interno completo: puede mostrar rutas, consultas o datos.

#### Cargar el modelo al arrancar
La línea `modelo = joblib.load(...)` al inicio del archivo ya funciona. En proyectos más grandes verás `lifespan`, una función que prepara cosas al arrancar y las cierra al terminar.

#### Lotes y versiones
Ofrece `/predecir-lote` que reciba una lista: es mucho más rápido que 1.000 llamadas. Y pon versión en la ruta (`/v1/predecir`): el día que cambies el formato, no rompes a quien ya la usa.

### Errores comunes
- **`def` o `async def`.** Si dentro usas scikit-learn, que ocupa el procesador, deja `def`: FastAPI lo corre aparte. Con `async def` bloqueas a todos.
- **Columnas en otro orden** al crear la tabla para predecir.
- **Devolver tipos de NumPy.** Conviértelos con `float()`.
- **Devolver 200 con un mensaje de error adentro.** Usa el código correcto.

### Ejercicios

**Ejercicio.** Envías `"edad": 300`. ¿Qué responde la API y quién lo decidió?

**Solución.** Código 422 con el detalle del error. Lo decidió Pydantic por `le=120`, sin que escribieras ningún `if`.

**Ejercicio.** ¿GET o POST para enviar datos de un paciente, y por qué?

**Solución.** POST. Con GET los datos irían en la dirección, que queda guardada en registros e historiales.

**Ejercicio.** Imita a Pydantic. Escribe `validar(d)`: devuelve la lista de errores (vacía si todo está bien). Reglas: `edad` obligatoria, número de 0 a 120; `acceso` en {"fístula", "catéter", "injerto"}; `albumina` opcional, pero si viene debe estar entre 0 y 8. Usa los mensajes `"edad"`, `"acceso"`, `"albumina"`.

**Solución.** 
```python
def validar(d):
    e = []
    edad = d.get("edad")
    if not isinstance(edad, (int, float)) or not 0 <= edad <= 120: e.append("edad")
    if d.get("acceso") not in {"fístula", "catéter", "injerto"}: e.append("acceso")
    alb = d.get("albumina")
    if alb is not None and (not isinstance(alb, (int, float)) or not 0 < alb < 8): e.append("albumina")
    return e
```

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

### Más a fondo
#### Las métricas de cada nivel
| Nivel | Qué mides | Alerta típica |
|---|---|---|
| Servicio | disponibilidad, errores 5xx, latencia | p95 mayor de 500 ms |
| Datos | nulos, rangos, categorías nuevas, PSI | PSI mayor de 0.25 |
| Predicción | porcentaje de alertas, promedio del riesgo | cambio de más de 30% |
| Desempeño | recall, calibración | por debajo de lo acordado |
| Uso | ¿alguien le hace caso? | alertas ignoradas |

#### Por qué p95 y no el promedio
```python
import numpy as np
ms = np.r_[np.full(94, 80), np.full(6, 4000)]
print("promedio", ms.mean().round(), "| p50", np.percentile(ms, 50), "| p95", np.percentile(ms, 95))
```
El promedio dice 315 ms, un tiempo que **nadie** vivió: 94 personas esperaron 80 ms y 6 esperaron 4 segundos. El p95 muestra a esas seis. Se lee así: *el 95% de las respuestas tardó esto o menos*.

#### Disponibilidad en palabras
99% son 7 horas caído al mes; 99.9%, 43 minutos; 99.99%, 4 minutos.

#### Qué prueba usar para detectar deriva
| Variable | Prueba |
|---|---|
| Número | PSI o Kolmogorov-Smirnov |
| Categoría | chi-cuadrado o PSI |
| Muchas a la vez | entrena un clasificador que distinga "antes" de "ahora": si acierta (AUC lejos de 0.5), hay deriva |

Cuidado con el valor p: con 100.000 filas, **cualquier** diferencia sale significativa. PSI mide tamaño, y por eso se prefiere.

#### Reentrenar no siempre es la respuesta
Primero busca la causa. Si cambió la unidad de medida (g/L en lugar de g/dL), reentrenar esconde un error de datos. Si de verdad cambió la población, reentrena, compara con el campeón en los **mismos** datos recientes y cambia solo si gana.

#### Herramientas
Evidently y NannyML (deriva, en Python), Prometheus y Grafana (métricas del servicio). Una tabla con una consulta SQL diaria y un correo también es monitoreo, y es mejor que nada.

### Errores comunes
- **Vigilar solo que el servicio responda.** Puede responder rápido y mal.
- **Reentrenar automático sin comparar.** Puedes empeorar sin darte cuenta.
- **Guardar datos clínicos en los registros.** Guarda el código y los valores mínimos.
- **50 alertas diarias.** A la semana nadie las lee. En la unidad ya conoces la fatiga de alarmas.

### Ejercicios

**Ejercicio.** El modelo fue entrenado con adultos y la clínica abrió pediatría. ¿Qué tipo de deriva es y qué haces?

**Solución.** Deriva de datos, y grave: nunca vio niños. Se bloquea la predicción para menores (validación de entrada) hasta tener un modelo evaluado en ellos.

**Ejercicio.** Los resultados reales tardan 6 meses en conocerse. ¿Qué vigilas mientras tanto?

**Solución.** Las entradas y la distribución de las predicciones: avisan antes, aunque de forma indirecta.

**Ejercicio.** Escribe `estado(entreno, nuevos)`: compara dos listas de números y devuelve `"ALERTA"` si la media nueva se aleja más de 1 desviación (la del entrenamiento) o si hay más de 10% de `None`; `"vigilar"` si se aleja más de 0.5; `"estable"` en otro caso.

**Solución.** 
```python
import statistics as st
def estado(entreno, nuevos):
    v = [x for x in nuevos if x is not None]
    if 1 - len(v) / len(nuevos) > .10: return "ALERTA"
    z = abs(st.mean(v) - st.mean(entreno)) / st.stdev(entreno)
    return "ALERTA" if z > 1 else "vigilar" if z > .5 else "estable"
```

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

### Más a fondo
#### Configuración por variables de entorno
La misma imagen debe servir en tu equipo y en producción. Lo que cambia viene de afuera:
```python
import os, joblib
RUTA = os.getenv("MODELO_RUTA", "modelo.joblib")      # valor por defecto
UMBRAL = float(os.getenv("UMBRAL", "0.2"))
modelo = joblib.load(RUTA)
```
```bash
docker run --rm -p 8000:8000 -e UMBRAL=0.35 -v "$PWD/modelos":/modelos:ro \
  -e MODELO_RUTA=/modelos/v2.joblib riesgo-api:1.0
```
Cambiaste de modelo y de umbral **sin reconstruir**.

#### uvicorn, fastapi y trabajadores
FastAPI define la aplicación; **uvicorn** es el servidor que la ejecuta. `fastapi run` lo llama por dentro. En otros proyectos verás `uvicorn api:app --host 0.0.0.0 --port 8000`: archivo `api.py`, variable `app`. Con `--workers 4` corren 4 copias, y cada una carga **su propio** modelo en memoria.

#### Revisar la salud desde Docker
```dockerfile
HEALTHCHECK --interval=30s --timeout=3s CMD \
  python -c "import urllib.request as u; u.urlopen('http://localhost:8000/salud')"
```
`docker ps` mostrará *healthy*. Usamos Python porque la base `slim` no trae `curl`.

#### requirements para producción, separado
`requirements.txt`: solo lo que la API usa (fastapi, scikit-learn, pandas, joblib), con versión exacta. MLflow, Jupyter y matplotlib van en `requirements-dev.txt`. Diferencia típica: 1.8 GB contra 600 MB.

#### Dónde publicarla gratis o casi
Hugging Face Spaces acepta un Dockerfile y no pide tarjeta. Google Cloud Run y Render tienen niveles gratuitos con límites. Con cualquiera, el servicio "se duerme" sin uso y la primera visita tarda.

### Errores comunes
- **Escuchar en 127.0.0.1.** Desde fuera no responde.
- **`COPY . .` con el `.env` adentro.** La clave queda en la imagen.
- **Versiones distintas de scikit-learn.** Aviso o error al cargar.
- **`EXPOSE` no publica nada.** Es documentación; el puerto se abre con `-p`.

### Ejercicios

**Ejercicio.** El contenedor está corriendo, pero el navegador dice "no se puede acceder". Nombra dos causas.

**Solución.** Falta `-p 8000:8000`, o el servidor escucha en 127.0.0.1 en vez de 0.0.0.0.

**Ejercicio.** Al arrancar ves "InconsistentVersionWarning". ¿Qué haces?

**Solución.** El modelo se guardó con otra versión de scikit-learn. Fija en `requirements.txt` la misma versión con la que entrenaste, o vuelve a entrenar.

**Ejercicio.** El contenedor se cierra al arrancar. ¿Qué tres comandos usas para saber por qué?

**Solución.** `docker ps -a` para ver el código de salida; `docker logs nombre` para leer el error; y `docker run --rm -it --entrypoint bash riesgo-api:1.0` para entrar y probar a mano. Las causas típicas: falta el archivo del modelo, falta una librería o el usuario no tiene permiso de lectura.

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

### Más a fondo
#### La prueba completa, con un comando
```bash
#!/usr/bin/env bash
set -euo pipefail
python entrenar.py
docker build -t riesgo-api:prueba .
docker run -d --rm --name prueba -p 8001:8000 riesgo-api:prueba
trap 'docker stop prueba' EXIT                     # apaga siempre, pase lo que pase
for i in $(seq 20); do curl -sf localhost:8001/salud && break; sleep 1; done
curl -sf -X POST localhost:8001/predecir -H 'Content-Type: application/json' \
  -d '{"edad": 70, "albumina": 3.5, "acceso": "fístula"}' | tee respuesta.json
grep -q '"riesgo"' respuesta.json && echo "TODO BIEN"
```
El ciclo de espera es importante: el contenedor arranca en milésimas, pero la aplicación tarda unos segundos.

#### Que GitHub lo pruebe por ti
`.github/workflows/pruebas.yml`:
```yaml
name: pruebas
on: [push, pull_request]
jobs:
  probar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install -r requirements.txt pytest httpx
      - run: python entrenar.py && pytest -q
      - run: docker build -t riesgo-api .
```
Cada cambio se prueba solo y el README muestra una insignia verde. Esto es **integración continua**, y aparece en casi toda oferta de MLOps.

#### Qué falta para producción real
Autenticación, HTTPS, límite de peticiones, registro de auditoría, monitoreo, plan para volver atrás, y en salud: validación clínica prospectiva, y consultar si el software cuenta como **dispositivo médico** ante el INVIMA. Mencionarlo muestra que conoces los dos mundos.

### Errores comunes
- **Probar solo con datos buenos.** Prueba vacíos, textos y extremos.
- **"En mi máquina funciona".** Clona en otra carpeta y sigue tu README al pie de la letra.
- **No mencionar que los datos son de demostración.**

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

### Más a fondo
#### Respuestas modelo a las otras cinco
- **¿Qué métrica y por qué?** "Recall con precisión mínima acordada, porque perder un caso era más costoso que revisar uno sano. Reporté también el área precisión-recall, porque había 5% de positivos."
- **¿Qué es la fuga?** "Información que no tendría al predecir. En mi primer proyecto elegía los genes antes de separar los datos. Lo corregí y el resultado bajó, pero ahora es creíble."
- **¿Por qué no uno más simple?** "Empecé por el simple. El complejo ganaba 0.006 con desviación de 0.03, así que me quedé con el simple."
- **¿Cómo lo explicas a un médico?** "De cada 100 pacientes con estas características, cerca de 30 presentaron la complicación. Lo que más pesó aquí fue la albúmina baja."
- **¿Y a producción?** "API en contenedor, registro de versiones, monitoreo de datos y un plan para volver atrás."

Apréndete la **estructura**, no las palabras. Usa tus números reales.

#### El mapa de todo el mes
```texto
problema -> línea base -> pipeline + validación -> métrica con sentido -> umbral con costos
   -> interpretar -> registrar en MLflow -> API -> Docker -> monitorear -> (volver a empezar)
```
Dibújalo de memoria. Donde te trabes, ahí está tu repaso.

#### Plan de repaso
En **Repasar, Exámenes** haz el **examen del mes 4**. Menos de 80%: usa la lista de sesiones que te marca. Repite tres tarjetas difíciles cada día de la próxima semana.

### Errores comunes
- **Decir "usé redes neuronales" sin explicar por qué.**
- **No recordar tus propios números.** Escríbelos en una ficha por proyecto.
- **Dejar de practicar SQL** porque ahora estudias modelos. Es lo que más preguntan.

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


## Examen de la semana 16

1. ¿Qué se guarda como artefacto en MLflow?
   - a) El AUC
   - b) El modelo entrenado y sus gráficos
   - c) El nombre del experimento
   - d) La tasa de aprendizaje

2. ¿Cómo marcas hoy qué versión del modelo está en uso?
   - a) Con la etapa Production
   - b) Cambiando el nombre del archivo
   - c) Borrando las demás
   - d) Con un alias, por ejemplo `@campeon`

3. Alguien envía `"edad": 300` y tu esquema permite hasta 120. ¿Qué código responde FastAPI?
   - a) 200
   - b) 404
   - c) 422
   - d) 500

4. ¿Por qué los datos de un paciente van en un POST y no en la dirección de un GET?
   - a) GET es más lento
   - b) POST cifra los datos
   - c) GET no acepta números
   - d) Las direcciones quedan en registros e historiales

5. Cambió el laboratorio y ahora los valores de albúmina vienen en otra unidad. ¿Qué es?
   - a) Sobreajuste
   - b) Latencia
   - c) Deriva de concepto
   - d) Deriva de datos

6. ¿Por qué se mira el p95 de la latencia y no el promedio?
   - a) Es más fácil de calcular
   - b) El promedio esconde a quienes esperan mucho
   - c) Lo exige HTTP
   - d) Es siempre menor

7. La API corre en el contenedor, pero no responde desde afuera. ¿Causa más probable?
   - a) Falta EXPOSE
   - b) El modelo pesa mucho
   - c) Falta un volumen
   - d) Escucha en 127.0.0.1 en vez de 0.0.0.0

8. ¿Cómo cambias el umbral de la API sin reconstruir la imagen?
   - a) Editando el Dockerfile
   - b) No se puede
   - c) Con docker commit
   - d) Con una variable de entorno

9. ¿Qué es la integración continua?
   - a) Tener varios servidores
   - b) Unir dos bases de datos
   - c) Reentrenar el modelo cada noche
   - d) Probar automáticamente cada cambio que se sube

10. Un modelo complejo mejora 0.006 de AUC con desviación de 0.03. ¿Qué eliges?
   - a) El complejo, siempre
   - b) El simple: la mejora está dentro de la variación
   - c) Ninguno
   - d) El promedio de los dos

**Respuestas**

- 1b: Los otros son un parámetro, una métrica y el experimento.
- 2d: Las etapas quedaron obsoletas.
- 3c: Los datos no cumplen el esquema. Es un error de quien pregunta.
- 4d: El cifrado lo da HTTPS en los dos casos.
- 5d: Cambió la entrada. Y se arregla corrigiendo la unidad, no reentrenando.
- 6b: Unas pocas respuestas muy lentas desaparecen en el promedio.
- 7d: También revisa que hayas publicado el puerto con `-p`.
- 8d: La configuración viene de afuera.
- 9d: Por ejemplo, con GitHub Actions.
- 10b: Y en salud, uno explicable vale más.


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

### Más a fondo
#### ¿Por qué no basta un script de bash?
| Situación | Bash | Nextflow |
|---|---|---|
| 200 muestras | un ciclo, una tras otra | en paralelo, según tu equipo |
| Falla la 147 | empiezas de nuevo o adivinas | `-resume` |
| Pasar a un clúster | reescribir | cambiar la configuración |
| Saber qué versión se usó | con suerte, en un README | el contenedor lo fija |
| Mezclar archivos de muestras | fácil | la tupla lo evita |

**Snakemake** resuelve lo mismo con otra idea: escribes las reglas en un estilo parecido a Python y partes del archivo **final** que quieres. Se usa mucho en investigación. Nextflow domina en empresas y en nf-core. Saber explicar la diferencia basta para una entrevista.

#### Dentro de una carpeta de `work/`
```texto
work/a1/b2c3d4e5.../
  .command.sh     el comando, con las variables ya reemplazadas
  .command.run    el envoltorio completo (contenedor, recursos)
  .command.out    lo que imprimió
  .command.err    los errores
  .command.log    las dos cosas juntas
  .exitcode       0 si salió bien
  A_R1.fastq.gz   enlace al archivo de entrada, no una copia
  A.txt           el resultado
```
Cada tarea está **aislada**: solo ve lo que declaraste como entrada. Si olvidas declarar un archivo, falla aunque exista en tu disco. Parece molesto, y es justo lo que garantiza que funcione en otro equipo.

#### Cómo decide `-resume`
Calcula una huella con: el código del proceso, las entradas (nombre, tamaño y fecha del archivo) y el contenedor. Si todo es igual, reutiliza. Por eso cambiar un comentario **dentro** del script obliga a repetir, y tocar la fecha del archivo también.

#### Leer la pantalla
```texto
executor >  local (3)
[a1/b2c3d4] SALUDAR (2) | 3 of 3, cached: 1 ✔
```
`(3)`: tareas lanzadas. `[a1/b2c3d4]`: carpeta de la **última** tarea. `cached: 1`: una se reutilizó. Para ver una línea por tarea: `-ansi-log false`.

#### El espacio en disco
`work/` crece sin parar. `nextflow log` lista las corridas y `nextflow clean -f -before NOMBRE` borra las anteriores a una. Hazlo solo cuando los resultados ya estén copiados afuera.

### Errores comunes
- **"JAVA_HOME is not set" o versión de Java antigua.** Necesita Java 17 o superior.
- **Borrar `work/` a mitad del proyecto.** Pierdes el `-resume`.
- **Trabajar en `/mnt/c/`.** Los enlaces fallan o va lentísimo. Usa la carpeta de Linux (`~`).
- **Buscar los resultados en `work/`.** Publícalos afuera.

### Ejercicios

**Ejercicio.** El canal tiene 10 muestras. ¿Cuántas veces corre el proceso SALUDAR y en qué orden terminan?

**Solución.** 10 veces. El orden **no** está garantizado, porque corren en paralelo. Por eso cada archivo debe llevar el nombre de su muestra.

**Ejercicio.** Una tarea falló y Nextflow muestra `[a1/b2c3d4]`. ¿Dónde buscas el problema?

**Solución.** En `work/a1/b2c3d4...`. Entras, lees `.command.err` y puedes repetir la tarea con `bash .command.run`.

**Ejercicio.** Corriste el pipeline, cambiaste solo el proceso 3 de 4 y usas `-resume`. ¿Qué se repite?

**Solución.** El 3 y el 4. El 4 se repite porque su entrada (la salida del 3) cambió. El 1 y el 2 se reutilizan.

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

### Más a fondo
#### Todos los tipos de entrada y salida
| Se escribe | Entra o sale |
|---|---|
| `val x` | un valor |
| `path f` | un archivo o una lista de archivos |
| `path "*.bam"` | todo lo que cumpla el patrón (en salidas) |
| `tuple val(id), path(f)` | varias cosas juntas |
| `env 'VERSION'` | una variable de entorno |
| `stdout` | lo que imprime el comando |

En las salidas puedes agregar `emit: nombre` para llamarlas por su nombre (`CONTAR.out.conteos`) y `optional: true` si a veces no se produce.

#### Las tres comillas
| Comillas | Nextflow reemplaza `${x}` | Úsala cuando |
|---|---|---|
| `"""..."""` | sí | usas entradas del proceso |
| `'''...'''` | no | el comando es puro bash o awk con muchos `$` |

#### Directivas más usadas
```nextflow
process ALINEAR {
    tag "${id}"                        // nombre que ves en pantalla
    label 'pesado'                     // grupo, para la configuración
    cpus 4
    memory '16 GB'
    time '2h'
    errorStrategy 'retry'
    maxRetries 2
    publishDir "${params.salida}/bam", mode: 'copy', pattern: '*.bam'
    // input, output y script van después
}
```
`mode: 'copy'` copia; por defecto solo crea un **enlace** a `work/`, y si la borras te quedas sin resultados.

#### Un módulo, usado dos veces
```nextflow
include { FASTQC as FASTQC_CRUDO  } from './modules/fastqc.nf'
include { FASTQC as FASTQC_LIMPIO } from './modules/fastqc.nf'
```
Un proceso solo se puede llamar una vez por nombre. Con `as` lo reutilizas antes y después de recortar.

#### De la forma vieja a la nueva
| DSL1 (hasta 2022) | DSL2 |
|---|---|
| canales dentro del proceso: `input: file x from canal` | se conectan en `workflow` |
| un canal se gasta al usarlo una vez | se puede usar muchas veces |
| todo en un archivo | módulos |

#### La sintaxis estricta (desde la versión 26.04)
Nextflow ahora revisa tu código antes de correr. Lo que verás en tutoriales viejos:

| Antes | Ahora | Si usas la forma vieja |
|---|---|---|
| `Channel.of(1, 2)` | `channel.of(1, 2)`, con minúscula | todavía corre; `lint` avisa |
| `.map { it * 2 }` | `.map { x -> x * 2 }` | todavía corre; `lint` avisa |
| comando sin la palabra `script:` | `script:` es obligatorio si hay entradas o salidas | no arranca |
| `println` suelto fuera de todo | dentro de `workflow { }` | no arranca |
| ciclos `for` | `.each { x -> ... }` | no arranca |

`nextflow lint main.nf` te muestra todos los problemas juntos. Si un pipeline viejo no arranca, `export NXF_SYNTAX_PARSER=v1` usa las reglas anteriores mientras lo actualizas.

### Errores comunes
- **`total` is not defined** (en versiones anteriores, *No such variable: total*). Es una variable de bash sin la barra: `\${total}`.
- **"Missing output file(s)".** El comando terminó bien, pero el archivo no se llama como declaraste. Mira la carpeta de `work/`.
- **Coma olvidada en la tupla** o distinto número de elementos entre la salida de uno y la entrada del otro.
- **`params.x` dentro de un módulo.** Funciona, pero es mejor pasarlo como entrada.

### Ejercicios

**Ejercicio.** En el comando, ¿por qué `"otros/*.fasta"` va entre comillas?

**Solución.** Para que sea Nextflow quien busque los archivos. Sin comillas, la terminal los expande antes y solo llega el primero.

**Ejercicio.** Dentro de `script`, quieres usar una variable de **bash** llamada `total`. ¿Cómo la escribes?

**Solución.** `\${total}` o `\$total`, con barra invertida. Sin ella, Nextflow cree que es una variable suya y falla.

**Ejercicio.** Este proceso falla con *"Missing output file(s) `A.conteo`"*. ¿Qué ves? `output: path "${id}.conteo"` y `script: """ grep -c '^>' ${fasta} > ${id}.txt """`.

**Solución.** El script escribe `A.txt` y la salida declarada es `A.conteo`. Los dos nombres deben ser iguales.

**Ejercicio.** Traduce a sintaxis actual: `Channel.fromPath("*.fa").map { [it.baseName, it] }`.

**Solución.** `channel.fromPath("*.fa").map { f -> tuple(f.baseName, f) }`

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

### Más a fondo
#### Encontrar la imagen correcta, paso a paso
1. Entra a `quay.io/organization/biocontainers` y busca la herramienta, o mira la página de la herramienta en Bioconda.
2. Pestaña **Tags**. Copia una completa: `1.21--h50ea8bc_0`.
3. Pruébala antes de usarla en Nextflow:
```bash
docker run --rm quay.io/biocontainers/samtools:1.21--h50ea8bc_0 samtools --version | head -1
```

#### ¿Dos herramientas en el mismo paso?
`bwa mem ... | samtools sort` necesita las dos juntas. BioContainers tiene imágenes combinadas (*mulled*, con nombres largos), y **Seqera Containers** (`seqera.io/containers`) te arma una con las que elijas en un minuto. La otra opción es tu propio Dockerfile.

#### Todas las formas de darle un ambiente
| En `nextflow.config` | Se ejecuta con |
|---|---|
| `docker.enabled = true` | Docker |
| `apptainer.enabled = true` | Apptainer (clúster) |
| `conda.enabled = true` y `conda 'bioconda::fastqc=0.12.1'` en el proceso | Conda |

Las líneas `container` y `conda` pueden vivir juntas en el proceso. Se usa la que esté activada.

#### Entrar a una tarea que falló
```bash
cd work/a1/b2c3d4*
cat .command.err
bash .command.run          # la repite igual, con su contenedor
```
Y para explorar por dentro:
```bash
docker run --rm -it -v "$PWD":/w -w /w quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0 bash
```

#### Códigos de salida que verás siempre
| Código | Casi siempre es |
|---|---|
| 1 | error de la herramienta: lee `.command.err` |
| 125 | falló Docker, no tu programa; muchas veces se cortó la descarga de la imagen: repite con `-resume` |
| 126 | el archivo no tiene permiso de ejecución |
| 127 | programa no encontrado |
| 137 | sin memoria |
| 139 | el programa se cayó (imagen de otra arquitectura, archivo dañado) |
| 143 | se pasó del tiempo pedido |

### Errores comunes
- **La imagen no tiene `ps`.** Nextflow lo usa para medir recursos y falla. Las de BioContainers sí lo traen; en la tuya, instala `procps`.
- **`ENTRYPOINT` en tu imagen.** Puede impedir que Nextflow ejecute su comando. Déjala sin ENTRYPOINT.
- **Usar `latest`.**
- **`rm: cannot remove 'work/...': Permission denied`.** Los archivos quedaron a nombre de `root` porque faltaba `docker.runOptions = '-u $(id -u):$(id -g)'`. Agrégalo, y borra los viejos con `sudo rm -rf work`.
- **Docker sin memoria suficiente en Windows.** Se amplía en el archivo `.wslconfig` de tu carpeta de Windows: una línea `[wsl2]` y debajo `memory=12GB`. Luego `wsl --shutdown` en PowerShell y vuelve a abrir Ubuntu.

### Ejercicios

**Ejercicio.** El proceso falla con código **127** y "salmon: command not found". ¿Qué significa?

**Solución.** El programa no existe en ese ambiente. Falta la línea `container`, está mal la imagen, o Docker no está activado.

**Ejercicio.** Falla con código **137**. ¿Y ahora?

**Solución.** Se quedó sin memoria y el sistema lo mató. Hay que pedir más memoria para ese proceso o aumentar la de Docker/WSL2.

**Ejercicio.** Tu proceso usa `samtools` y `bcftools`. Con la imagen de samtools falla con 127. ¿Dos soluciones?

**Solución.** (1) Separarlo en dos procesos, cada uno con su imagen: es lo más limpio. (2) Una imagen con las dos herramientas, hecha en Seqera Containers o con un Dockerfile.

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

### Más a fondo
#### Más operadores, con lo que entra y lo que sale
| Operador | Entra | Sale |
|---|---|---|
| `flatten` | `[1, [2, 3]]` | `1`, `2`, `3` |
| `mix` | canales A y B | todos los elementos, en cualquier orden |
| `combine` | `[a, b]` y `[1, 2]` | todas las parejas: `a1, a2, b1, b2` |
| `transpose` | `[A, [x, y]]` | `[A, x]`, `[A, y]` |
| `branch` | uno | varios, según condición |
| `splitCsv` | un archivo | una fila por elemento |
| `collectFile` | muchos textos | un archivo |
| `ifEmpty` | un canal vacío | lo que tú digas |

`join` y `combine` son como en SQL: el primero une por clave, el segundo es un CROSS JOIN.

#### Canal de cola y canal de valor
- De **cola**: varios elementos que se van consumiendo.
- De **valor**: uno solo que se puede leer infinitas veces.

`channel.value(x)`, `.first()` y `.collect()` dan canales de valor. Un archivo de referencia debe ir en uno: si no, solo la primera muestra lo recibe.

#### El problema más común: grupos que esperan
`groupTuple` no sabe cuándo terminó un grupo, así que espera a que termine **todo**. Si sabes el tamaño: `groupTuple(size: 3)` y cada grupo sale apenas se completa.

#### Emparejar con dos claves
```nextflow
tumor  = muestras.filter { id, tipo, bam -> tipo == 'tumor'  }.map { id, tipo, bam -> tuple(id, bam) }
normal = muestras.filter { id, tipo, bam -> tipo == 'normal' }.map { id, tipo, bam -> tuple(id, bam) }
pares  = tumor.join(normal, failOnMismatch: true)     // [paciente, tumor.bam, normal.bam]
```
`failOnMismatch` te avisa si un paciente quedó sin pareja. Sin él, desaparece en silencio.

### Errores comunes
- **Suponer que los canales salen en orden.** No. Une siempre por clave.
- **`collect()` cuando querías `groupTuple()`.** Mezcla todas las muestras en una tarea.
- **`it` sin nombre.** Escribe `{ x -> ... }`.
- **El patrón no encuentra nada.** Revisa llaves y comillas, y usa `checkIfExists: true`.

### Ejercicios

**Ejercicio.** Tienes `[A, a.bam]` en un canal y `[A, a.bai]` en otro. ¿Qué operador da `[A, a.bam, a.bai]`?

**Solución.** `join`: une por el primer elemento.

**Ejercicio.** MultiQC corre 6 veces, una por muestra. ¿Qué olvidaste?

**Solución.** `.collect()`: `MULTIQC(FASTQC.out.collect())`.

**Ejercicio.** Tus archivos se llaman `S1_1.fq.gz` y `S1_2.fq.gz`. Escribe el patrón.

**Solución.** `"datos/*_{1,2}.fq.gz"`

**Ejercicio.** Escribe en Python lo que hace `fromFilePairs` con `*_R{1,2}.fastq.gz`: recibe nombres de archivo y devuelve una lista ordenada de tuplas `(id, [R1, R2])`. Los que no tengan los dos archivos se descartan.

**Solución.** 
```python
import re
def pares(archivos):
    d = {}
    for a in sorted(archivos):
        m = re.fullmatch(r"(.+)_R[12]\.fastq\.gz", a)
        if m: d.setdefault(m.group(1), []).append(a)
    return [(k, v) for k, v in sorted(d.items()) if len(v) == 2]
```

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
    docker {
        docker.enabled    = true
        docker.runOptions = '-u $(id -u):$(id -g)'
    }
    test { params.entrada = "${projectDir}/test/muestras.csv" }
    cluster {
        process.executor = 'slurm'
        singularity.enabled = true
    }
}
```

### Más a fondo
#### Una configuración completa y ordenada
```groovy
// nextflow.config
manifest {
    name = 'samuelespitia2000/mini-qc'
    version = '1.0.0'
    nextflowVersion = '>=25.04'
}
params {
    entrada = null
    salida  = 'resultados'
}
process {
    cpus = 1; memory = 2.GB; time = 1.h
    withLabel: 'pesado' { cpus = 8; memory = 32.GB }
    withName: 'MULTIQC'  { memory = 1.GB }
    resourceLimits = [cpus: 8, memory: 7.GB]       // un poco menos de lo que muestra free -h
}
includeConfig 'conf/perfiles.config'
report   { enabled = true; file = "${params.salida}/info/informe.html"; overwrite = true }
timeline { enabled = true; file = "${params.salida}/info/tiempos.html"; overwrite = true }
```
`resourceLimits` evita el error típico: un pipeline de nf-core pide 72 GB y tu portátil tiene 16. Ojo: WSL2 usa por defecto solo la **mitad** de la memoria del PC; con 16 GB, Nextflow ve unos 8.

#### Ejecutores
| Ejecutor | Dónde |
|---|---|
| `local` | tu equipo (por defecto) |
| `slurm` | clúster universitario |
| `awsbatch` | AWS; `work/` vive en S3 |
| `google-batch`, `azurebatch` | las otras nubes |

En AWS bastan cuatro líneas:
```groovy
process.executor = 'awsbatch'
process.queue    = 'mi-cola'
workDir          = 's3://mi-bucket/work'
aws.region       = 'us-east-1'
```

#### Archivo de parámetros
En vez de 10 opciones en la terminal: `nextflow run main.nf -params-file params.yaml`. Guarda ese archivo junto con los resultados: es la receta exacta de la corrida.

#### Leer el informe
`informe.html` compara, para cada proceso, la memoria **pedida** con la **usada**. Si pediste 32 y usó 3, baja el pedido: en la nube es dinero, y en un clúster es tiempo de espera en la cola.

### Errores comunes
- **`-profile test, docker`** con espacio. Solo se activa `test`, y Nextflow no te avisa. Va sin espacio: `test,docker`.
- **`--profile`** con dos guiones. Es opción de Nextflow: un guion.
- **Dos perfiles que cambian lo mismo.** Gana el que escribes de último: en `-profile test,docker` gana `docker`. En versiones viejas mandaba el orden del archivo de configuración.
- **Una opción `--guardar false`.** Con la sintaxis estricta llega como **texto** "false", que cuenta como verdadero. Usa `params.guardar.toBoolean()`.

### Ejercicios

**Ejercicio.** El config dice `salida = 'resultados'` y ejecutas con `--salida final`. ¿Dónde quedan?

**Solución.** En `final`. La línea de comandos gana.

**Ejercicio.** ¿Para qué sirve un perfil `test` en tu repositorio?

**Solución.** Para que cualquiera compruebe en minutos que funciona, con datos pequeños incluidos. nf-core lo exige en todos sus pipelines.

**Ejercicio.** Tu portátil tiene 16 GB y `nf-core/rnaseq -profile test,docker` falla con *"Task requirement exceeds available memory"*. ¿Qué haces?

**Solución.** Mirar con `free -h` cuánta memoria ve Linux (en WSL2, cerca de la mitad: 8 GB), crear un `mi.config` con `process.resourceLimits = [cpus: 4, memory: 6.GB]` y correr con `-c mi.config`. No tocas el pipeline.

**Ejercicio.** ¿En qué orden gana cada valor? `nextflow.config` dice 2 CPU, `withName` dice 4 y la directiva dentro del proceso dice 1.

**Solución.** Usa **4**. `withName` en la configuración gana sobre la directiva del proceso, y también sobre el valor general.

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
`nextflow.config`:
```groovy
params {
    entrada = null
    salida  = 'resultados'
}
profiles {
    docker {
        docker.enabled    = true
        docker.runOptions = '-u $(id -u):$(id -g)'
    }
    test { params.entrada = "${projectDir}/test/*_R{1,2}.fastq.gz" }
}
```
Aquí `test` apunta a los FASTQ y no a una hoja CSV como ayer, porque este pipeline los busca con `fromFilePairs`. `modules/fastqc.nf` es el proceso FASTQC de la sesión 17.3.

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

### Más a fondo
#### Revisa tu pipeline como si fuera de otra persona
| Pregunta | Cómo |
|---|---|
| ¿Falla claro si falta la entrada? | corre sin `--entrada` |
| ¿Funciona en una carpeta vacía? | clona en otro sitio |
| ¿Se repite sin rehacer? | `-resume` debe decir `cached` en todo |
| ¿Cumple la sintaxis nueva? | `nextflow lint .` |
| ¿Quedó registrada la versión de cada herramienta? | archivo `versiones.txt` |

#### Validar la entrada desde el inicio
```nextflow
workflow {
    if (!params.entrada) {
        error "Falta --entrada. Ejemplo: --entrada 'datos/*_R{1,2}.fastq.gz'"
    }
    // ...
}
```
`error` detiene todo con un mensaje claro. Es mejor que un fallo raro veinte minutos después.

#### Guardar versiones
Dentro del script de cada proceso:
```bash
fastqc --version > fastqc.version.txt
```
Lo juntas al final con `.collectFile(name: 'versiones.txt', storeDir: params.salida)`. En un artículo o una auditoría, es lo primero que piden.

#### README en cuatro bloques
Qué hace (con diagrama), requisitos (Nextflow y Docker, nada más), un comando que cualquiera puede copiar con `-profile test,docker`, y una tabla de parámetros con su valor por defecto.

#### Datos de prueba dentro del repositorio
Dos muestras de 10.000 lecturas pesan unos 4 MB en total: caben. Así GitHub Actions puede correr el pipeline completo en cada cambio. Toma datos **públicos** y anota de dónde salieron.

### Errores comunes
- **Subir los FASTQ completos.** GitHub no acepta archivos de más de 100 MB.
- **`zcat | head` con un error de *broken pipe*** en scripts con `set -o pipefail`. Es normal: `head` cierra antes.
- **Contar mal.** 10.000 lecturas son 40.000 líneas, y el mismo número en R1 y R2.
- **Agregar alineamiento antes de terminar el README.**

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


## Examen de la semana 17

1. Un canal tiene 12 elementos y alimenta un proceso. ¿Cuántas tareas se crean?
   - a) 1
   - b) 12
   - c) Depende de los procesadores
   - d) 2

2. ¿Dónde lees el comando exacto que se ejecutó en una tarea?
   - a) En el informe HTML
   - b) En `.command.sh`, dentro de su carpeta en `work/`
   - c) En `main.nf`
   - d) En `nextflow.config`

3. ¿Por qué los archivos viajan en una tupla con el id?
   - a) Porque Docker lo exige
   - b) Para ahorrar disco
   - c) Porque es más rápido
   - d) Para que no se mezclen entre muestras

4. ¿Cómo escribes una variable de bash dentro de `script` con comillas dobles?
   - a) `${total}`
   - b) `$$total`
   - c) `%total%`
   - d) `\${total}`

5. Una tarea termina con código 137. ¿Qué haces?
   - a) Instalar el programa
   - b) Cambiar permisos
   - c) Pedir más tiempo
   - d) Pedir más memoria

6. ¿Qué ventaja da `container` con versión exacta en cada proceso?
   - a) Corre más rápido
   - b) Evita escribir el script
   - c) La misma herramienta en cualquier equipo, sin instalarla
   - d) Usa menos memoria

7. MultiQC debe correr una sola vez con los reportes de todas las muestras. ¿Qué usas?
   - a) `map()`
   - b) `collect()`
   - c) `view()`
   - d) `flatten()`

8. ¿Qué une dos canales por el id de la muestra?
   - a) `combine`
   - b) `branch`
   - c) `mix`
   - d) `join`

9. ¿Cómo se eligen los perfiles test y docker?
   - a) `-profile test, docker`
   - b) `--test --docker`
   - c) `--profile test docker`
   - d) `-profile test,docker`

10. Un tutorial de 2022 usa `Channel.of(...)` y `{ it * 2 }`. ¿Qué cambia hoy?
   - a) Nada
   - b) Se reemplaza por Python
   - c) `channel` en minúscula y nombrar la variable: `{ x -> x * 2 }`
   - d) Hay que usar DSL1

**Respuestas**

- 1b: Una por elemento. Los procesadores solo deciden cuántas corren a la vez.
- 2b: Ahí ya están reemplazadas las variables.
- 3d: Las tareas terminan en cualquier orden; el id las mantiene juntas.
- 4d: Sin la barra, Nextflow la busca entre sus variables.
- 5d: 127 es programa no encontrado y 143 suele ser tiempo.
- 6c: Es la base de la reproducibilidad.
- 7b: Junta todo en un solo elemento.
- 8d: `mix` solo los junta y `combine` hace todas las parejas.
- 9d: Un guion, separados por coma y sin espacio.
- 10c: La forma vieja todavía corre, pero está marcada como obsoleta y `nextflow lint` te avisa.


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
nextflow run nf-core/rnaseq -r 3.28.0 -profile test,docker --outdir prueba
```
La primera vez descarga muchas imágenes: reserva 30 GB de disco y cerca de una hora. Puedes dejarlo corriendo mientras lees.

**Si se corta una descarga** (código 125, *connection reset by peer*), no perdiste nada: repite el mismo comando con `-resume`. Si falla siempre la misma imagen, copia su nombre de la línea `Container:` y descárgala aparte con `docker pull NOMBRE` hasta que termine.

**Si se detiene con *exceeds available memory***, es normal: pide 12 GB o más, y WSL2 solo usa la mitad de la memoria de tu PC. Mira cuánta tienes con `free -h`, pon un poco menos en un archivo `mi.config` y repite con `-resume`:
```bash
echo 'process.resourceLimits = [cpus: 4, memory: 6.GB]' > mi.config
nextflow run nf-core/rnaseq -r 3.28.0 -profile test,docker --outdir prueba -c mi.config -resume
```
Si tu equipo no puede, lee un informe de ejemplo: en la página del pipeline, pestaña de resultados (*Results*).

Tu proyecto contra nf-core:

| Mi paso | En nf-core/rnaseq |
|---|---|
| FastQC | FastQC |
| Recorte | Trim Galore o fastp |
| Salmon | Salmon (solo, o después de STAR) |
| DESeq2 | solo control de calidad (PCA y distancias) |

La expresión diferencial se hace aparte, en `nf-core/differentialabundance` o en R.

### Más a fondo
#### Leer el pipeline como un mapa
nf-core/rnaseq tiene cinco tramos. Reconocerlos te permite leer casi cualquier otro:
1. **Preparar**: descomprimir referencias, crear índices.
2. **Control y limpieza**: FastQC, recorte, quitar ARN ribosomal.
3. **Alinear y contar**: STAR + Salmon (por defecto), HISAT2, o solo Salmon.
4. **Control después de alinear**: duplicados, distribución de lecturas (RSeQC), cobertura.
5. **Resumen**: MultiQC.

#### Estructura de carpetas
| Carpeta | Contiene |
|---|---|
| `modules/nf-core/` | un proceso por herramienta, compartido por toda la comunidad |
| `subworkflows/` | grupos de procesos que siempre van juntos |
| `workflows/` | el flujo principal |
| `conf/base.config` | recursos por etiqueta (`process_low`, `process_high`) |
| `conf/modules.config` | opciones de cada herramienta (`ext.args`) |
| `assets/schema_input.json` | reglas de la hoja de muestras |

Una idea para copiar: los argumentos **no** están dentro del proceso, sino en `modules.config`. Así cambias una opción sin tocar el módulo.

#### Las herramientas de nf-core
```bash
pip install nf-core
nf-core pipelines list                    # catálogo
nf-core pipelines launch rnaseq           # formulario para armar los parámetros
nf-core modules install fastqc            # copia un módulo a TU pipeline
nf-core pipelines lint                    # revisa que cumpla los estándares
```
Instalar un módulo ya hecho es lo que harías en un trabajo real.

#### Lo que llega al final
`multiqc_report.html` (ábrelo primero), las matrices `salmon.merged.gene_counts.tsv` y `..._tpm.tsv`, los BAM, y `pipeline_info/` con versiones, tiempos y parámetros.

#### Qué cuesta correrlo de verdad
Con STAR en humano: cerca de 40 GB de memoria y 30 GB para el índice. En tu portátil, usa `--skip_alignment --pseudo_aligner salmon`: baja a 8 o 16 GB.

### Errores comunes
- **Hoja de muestras con espacios o tildes** en los nombres. Usa letras, números y guion bajo.
- **Dos filas con el mismo `sample`.** No es un error: nf-core las une como la misma muestra secuenciada en varias corridas. Si eran muestras distintas, las mezclaste.
- **Mezclar genoma y anotación de fuentes distintas** (Ensembl usa `1` y UCSC usa `chr1`). Cuenta casi cero.
- **No fijar `-r`.**
- **Pipeline viejo con Nextflow nuevo.** Por ejemplo, `-r 3.18.0` con Nextflow 26 se detiene con *Config parsing failed*. Usa una versión reciente del pipeline. Si necesitas justo esa, escribe antes `export NXF_SYNTAX_PARSER=v1`.

### Ejercicios

**Ejercicio.** El entrevistador pregunta: "¿Harías tu propio pipeline de RNA-seq en la empresa?". ¿Qué respondes?

**Solución.** "Empezaría con nf-core/rnaseq, con una versión fija: está probado y documentado. Haría uno propio solo si hay un paso que no cubre. Construí uno para entender cómo funciona por dentro."

**Ejercicio.** ¿Por qué se usa `-r 3.28.0` (o la versión que sea) al ejecutar un pipeline de nf-core?

**Solución.** Para fijar la versión del pipeline. Es la misma razón por la que no usas `latest` en Docker.

**Ejercicio.** Tus conteos salieron casi todos en 0 y el alineamiento está en 90%. ¿Qué dos cosas revisas?

**Solución.** (1) Que el GTF y el genoma usen los mismos nombres de cromosoma (`1` o `chr1`). (2) La orientación de la librería: si está al revés, las lecturas se asignan a la hebra contraria.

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

### Más a fondo
#### La tabla de diseño, resuelta
| Proceso | Entra | Sale | Imagen | Corre |
|---|---|---|---|---|
| FASTQC | `[id, [R1, R2]]` | zip y html | fastqc 0.12.1 | por muestra |
| FASTP | `[id, [R1, R2]]` | `[id, [R1, R2]]` limpios, json | fastp | por muestra |
| SALMON_INDEX | transcriptoma | carpeta índice | salmon 1.10.3 | una vez |
| SALMON_QUANT | índice, `[id, lecturas]` | carpeta `id/` | salmon 1.10.3 | por muestra |
| DESEQ2 | todas las carpetas, diseño, tx2gene | csv, png | propia | una vez |
| MULTIQC | todos los informes | html | multiqc | una vez |

Con esta tabla lista, programar es casi copiar. Sin ella, vas a rehacer.

#### Conseguir los tres archivos de referencia
Todo de la **misma** fuente y versión. En GENCODE (humano):
1. `gencode.vXX.transcripts.fa.gz`: el transcriptoma, para Salmon.
2. `gencode.vXX.annotation.gtf.gz`: la anotación, de donde sale tx2gene.
```bash
zcat gencode.vXX.annotation.gtf.gz | awk -F'\t' '$3=="transcript"' \
 | grep -oP 'transcript_id "\K[^"]+|gene_id "\K[^"]+' | paste - - \
 | awk 'BEGIN{print "tx,gene"}{print $2","$1}' > tx2gene.csv
```
En GENCODE usa `--gencode` al crear el índice de Salmon, porque los nombres de los transcritos traen información extra separada por barras.

#### Parámetros del pipeline
| Parámetro | Por defecto | Obligatorio |
|---|---|---|
| `--entrada` | | sí |
| `--transcriptoma` | | sí |
| `--tx2gene` | | sí |
| `--salida` | `resultados` | no |
| `--referencia` | `control` | no |

#### Qué envolver y qué no
Envuelve herramientas probadas (FastQC, Salmon, DESeq2). Escribe tú solo el pegamento y las figuras. Reescribir una normalización "para aprender" es un buen ejercicio, pero no va en el pipeline.

### Errores comunes
- **Transcriptoma de una versión y GTF de otra.** Miles de transcritos sin gen.
- **Datos de prueba de otra especie.** Mapea 0% y pierdes la tarde.
- **Diseñar 12 procesos.** Tienes 5 sesiones.
- **No escribir quién hizo qué** cuando partes de un trabajo en pareja.

### Ejercicios

**Ejercicio.** ¿Por qué FASTP debe devolver `[id, [R1, R2]]` y no solo los archivos?

**Solución.** Para que su salida tenga la **misma forma** que la entrada de SALMON_QUANT. Así puedes ponerlo o quitarlo del medio sin cambiar nada más.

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

### Más a fondo
#### FastQC y MultiQC, conectados
```nextflow
include { FASTQC }  from './modules/fastqc.nf'
include { FASTP }   from './modules/fastp.nf'
include { MULTIQC } from './modules/multiqc.nf'

workflow {
    muestras = channel.fromPath(params.entrada, checkIfExists: true)
        .splitCsv(header: true)
        .map { f -> tuple(f.muestra, [file(f.r1, checkIfExists: true), file(f.r2, checkIfExists: true)]) }
    FASTQC(muestras)
    FASTP(muestras)
    informes = FASTQC.out.mix(FASTP.out.json).collect()
    MULTIQC(informes)
}
```
`mix` junta los informes de dos herramientas en un canal; `collect` espera a que estén todos.

#### Recorte con fastp
```nextflow
process FASTP {
    tag "${id}"
    container 'quay.io/biocontainers/fastp:0.23.4--h5f740d0_0'
    input:
    tuple val(id), path(reads)
    output:
    tuple val(id), path("${id}_limpio_R{1,2}.fastq.gz"), emit: reads
    path "${id}.fastp.json", emit: json
    script:
    """
    fastp -i ${reads[0]} -I ${reads[1]} -o ${id}_limpio_R1.fastq.gz -O ${id}_limpio_R2.fastq.gz \\
          --detect_adapter_for_pe -j ${id}.fastp.json -h ${id}.fastp.html -w ${task.cpus}
    """
}
```
Quita adaptadores y extremos malos, y descarta lecturas muy cortas. **¿Siempre se recorta?** Con Salmon o STAR importa poco si la calidad es buena, porque ellos ignoran los extremos que no encajan. Importa cuando hay muchos adaptadores.

Verifica la etiqueta de cada imagen en quay.io antes de usarla: estas pueden cambiar.

#### Patrones de salida
| Patrón | Captura |
|---|---|
| `"*.html"` | todos los html |
| `"*_fastqc.{zip,html}"` | los dos tipos |
| `"${id}_R{1,2}.fq.gz"` | exactamente ese par |
| `"${id}/"` | una carpeta |

#### Leer el informe de MultiQC en 3 minutos
1. **Tabla general**: ¿alguna muestra con la mitad de lecturas que las demás? ¿GC distinto?
2. **Calidad por posición**: todas las líneas en la zona verde y parecidas.
3. **Adaptadores**: antes y después del recorte.

Buscas **la muestra distinta**, no el valor perfecto.

### Errores comunes
- **MultiQC no encuentra nada.** Le llegó el html de FastQC pero no el **zip**, que es el que lee.
- **Dos muestras producen archivos con el mismo nombre.** Al juntarlos, falla con *"input file name collision"*. Incluye el id en el nombre.
- **Recortar muy fuerte.** Lecturas de 25 bases mapean en todas partes.
- **Quitar duplicados en RNA-seq** sin marcadores moleculares (UMI).

### Ejercicios

**Ejercicio.** Una base tiene calidad Q30. ¿Cuál es la probabilidad de error?

**Solución.** 10^(-3) = 0.001: 1 en 1.000.

**Ejercicio.** FastQC marca rojo en duplicación en tus 6 muestras de RNA-seq. ¿Eliminas duplicados?

**Solución.** No. Los genes muy expresados producen muchas lecturas iguales de forma natural. Quitarlas sesgaría los conteos.

**Ejercicio.** Escribe `recortar(sec, cal, minimo=20)`: quita bases del **final** mientras su calidad Phred sea menor que `minimo`. La calidad viene como texto del FASTQ (código ASCII menos 33). Devuelve la secuencia y la calidad recortadas.

**Solución.** 
```python
def recortar(sec, cal, minimo=20):
    n = len(sec)
    while n and ord(cal[n - 1]) - 33 < minimo:
        n -= 1
    return sec[:n], cal[:n]
```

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

### Más a fondo
#### Cómo se calcula TPM
Dos correcciones, en este orden: por **longitud** del transcrito (uno largo junta más lecturas) y por **profundidad** (una muestra con más lecturas).
1. Lecturas / longitud en kilobases.
2. Divide cada valor entre la suma de todos.
3. Multiplica por un millón.

Por eso en cada muestra los TPM suman un millón. Sirven para comparar genes **dentro** de una muestra. Entre muestras, con cuidado: si un gen se dispara, los demás "bajan" porque la suma es fija.

#### Memoria según el índice
| Índice | Memoria aprox. |
|---|---|
| Salmon, solo transcriptoma humano | 4 a 8 GB |
| Salmon con señuelo del genoma (*decoy*) | 16 a 20 GB |
| STAR, humano | 32 a 40 GB |

El **señuelo** evita que lecturas del genoma (intrones, regiones parecidas) se asignen por error a un transcrito. Se recomienda si tienes memoria.

#### Recibir el índice ya hecho
```nextflow
params.indice = null

workflow {
    // ...
    if (params.indice) {
        indice = channel.value(file(params.indice, checkIfExists: true))
    } else {
        SALMON_INDEX(channel.fromPath(params.transcriptoma, checkIfExists: true))
        indice = SALMON_INDEX.out.first()
    }
    SALMON_QUANT(indice, FASTP.out.reads)
}
```
Ahorra 10 minutos en cada corrida, y es exactamente lo que ofrecen los pipelines profesionales.

#### Comprobar contra tu análisis original
```r
a <- read.table("original/S1/quant.sf", header = TRUE)
b <- read.table("resultados/salmon/S1/quant.sf", header = TRUE)
m <- merge(a, b, by = "Name")
cor(log2(m$NumReads.x + 1), log2(m$NumReads.y + 1))        # esperado: más de 0.99
```
Con el mismo programa y el mismo índice da casi 1. Si da 0.9, algo cambió: versión, transcriptoma o recorte.

### Errores comunes
- **Olvidar `--gencode`** con un transcriptoma de GENCODE. El mapeo sale igual de bien, pero cada nombre queda con todo lo que sigue a la barra (`ENST...|ENSG...|`) y no cuadra con tx2gene.
- **Pasar R1 y R2 cruzados** en una muestra. Mapea casi 0.
- **Usar TPM en DESeq2.**
- **Comparar TPM entre estudios distintos.** Hay efecto de lote.

### Ejercicios

**Ejercicio.** Corriste 6 muestras, pero SALMON_QUANT solo procesó 1. ¿Por qué?

**Solución.** El índice llegaba por un canal con **un** elemento, y se gastó con la primera muestra. Con `.first()` se vuelve un valor que se reutiliza.

**Ejercicio.** Tu tasa de mapeo es 12%. Tres causas posibles.

**Solución.** Transcriptoma de otra especie, contaminación, mucho ARN ribosomal, o adaptadores sin recortar.

**Ejercicio.** Escribe `tpm(lecturas, longitudes)`: dos listas (longitud en bases). Devuelve los TPM redondeados a 1 decimal.

**Solución.** 
```python
def tpm(lecturas, longitudes):
    por_kb = [l / (n / 1000) for l, n in zip(lecturas, longitudes)]
    total = sum(por_kb)
    return [round(x / total * 1e6, 1) for x in por_kb]
```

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

txi <- tximport(archivos, type = "salmon", tx2gene = tx2gene, ignoreAfterBar = TRUE)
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
La imagen propia, porque necesitas los paquetes juntos (`apeglm` se usa en *Más a fondo*):
```dockerfile
FROM bioconductor/bioconductor_docker:RELEASE_3_20
RUN R -e "BiocManager::install(c('tximport','DESeq2','apeglm'), ask=FALSE, update=FALSE)"
```

### Más a fondo
#### Qué hace DESeq2 por dentro, en tres pasos
1. **Factores de tamaño**: corrige que una muestra se secuenció más. Usa la **mediana de razones**: compara cada gen con su promedio geométrico y toma la mediana. Resiste que unos pocos genes cambien mucho.
2. **Dispersión**: estima cuánto varía cada gen. Con 3 réplicas por grupo eso es muy incierto, así que **pide prestada** información a genes con expresión parecida.
3. **Prueba**: ajusta un modelo binomial negativo y evalúa si el cambio es distinto de 0.

#### Cambios más creíbles
```r
library(apeglm)
res <- lfcShrink(dds, coef = "condicion_tratado_vs_control", type = "apeglm")
```
Encoge los cambios de genes con pocos conteos, que suelen ser enormes por azar. Úsalo para **ordenar y graficar**. `resultsNames(dds)` te dice el nombre del coeficiente.

#### Diseños más ricos
| Diseño | Cuándo |
|---|---|
| `~ condicion` | un factor |
| `~ lote + condicion` | hubo varias tandas; lo que te interesa va **al final** |
| `~ paciente + condicion` | tumor y normal de la misma persona |

Si todos los controles están en el lote 1 y los tratados en el 2, no hay fórmula que lo arregle: el efecto del lote y el del tratamiento son el mismo.

#### Las 4 figuras que siempre se piden
PCA de muestras con `vst`, mapa de calor de distancias, volcán, y MA. Y la tabla con símbolo del gen, no solo el código `ENSG...`.

#### Después de la lista de genes
**Enriquecimiento**: ¿qué procesos biológicos se repiten? `clusterProfiler` con Gene Ontology o KEGG. Sin esto, 800 genes no dicen nada a un clínico.

#### ¿Refactorizar o envolver el script?
Envuélvelo si funciona, tiene menos de 200 líneas y solo le faltan argumentos. Pártelo en dos procesos si una parte tarda mucho y la otra (figuras) la cambias seguido: así `-resume` no repite el modelo.

### Errores comunes
- **Pasar datos normalizados o decimales.** Exige conteos. Con Salmon, `tximport` se encarga.
- **`path quants` y archivos con el mismo nombre.** Todas las muestras tienen `quant.sf`; por eso publicas la **carpeta** con el id y no el archivo suelto.
- **"None of the transcripts in the quantification files are present in the first column of tx2gene".** Los nombres no son iguales. El mensaje te muestra ejemplos de los dos lados: compáralos. Si uno trae barras, `ignoreAfterBar = TRUE` las quita. Si solo Salmon trae versión (`.7` al final), usa `ignoreTxVersion = TRUE`; si la traen los dos, no la uses.
- **Muestras en distinto orden** en el diseño y en los conteos.
- **Sin réplicas.** Con una muestra por grupo no hay estadística posible.

### Ejercicios

**Ejercicio.** Un gen tiene log2FC = 3 y padj = 0.001. Explícaselo a un médico.

**Solución.** "Este gen está unas 8 veces más activo en el grupo tratado que en el control (2³ = 8), y es muy poco probable que sea casualidad."

**Ejercicio.** Todos los signos salieron al revés que en tu análisis original. ¿Qué pasó?

**Solución.** El grupo de referencia era otro. Se fija con `relevel(..., ref = "control")`.

**Ejercicio.** En R, escribe `factores(conteos)`: la mediana de razones de DESeq2. Recibe una matriz (genes en filas, muestras en columnas), usa solo genes sin ceros y devuelve un factor por muestra.

**Solución.** 
```r
factores <- function(conteos) {
  m <- conteos[apply(conteos > 0, 1, all), , drop = FALSE]   # genes sin ceros
  geo <- exp(rowMeans(log(m)))                               # promedio geométrico
  apply(m / geo, 2, median)
}
```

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

### Más a fondo
#### Errores de conexión y qué significan
| Mensaje | Causa |
|---|---|
| `Input tuple does not match` | la salida tiene otra cantidad de elementos que la entrada |
| `input file name collision` | dos muestras con un archivo del mismo nombre |
| el proceso no corre y no hay error | llegó un canal vacío; pon `.view()` antes |
| solo corre 1 de 6 | falta `.first()` en la referencia |
| `Process terminated for an unknown reason` | casi siempre, memoria |

#### Prueba automática en GitHub
```yaml
name: pipeline
on: [push]
jobs:
  prueba:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: 17 }
      - uses: nf-core/setup-nextflow@v2
      - run: nextflow run . -profile test,docker
```
Para la imagen propia de DESeq2, súbela a GitHub Packages o incluye el paso `docker build`.

#### Que el perfil `test` funcione desde GitHub
Agrega los tres archivos de prueba en `nextflow.config`:
```groovy
process.memory = 2.GB
profiles {
    docker {
        docker.enabled    = true
        docker.runOptions = '-u $(id -u):$(id -g)'
    }
    test {
        params.entrada       = "${projectDir}/test/muestras.csv"
        params.transcriptoma = "${projectDir}/test/transcriptoma.fa.gz"
        params.tx2gene       = "${projectDir}/test/tx2gene.csv"
    }
}
```
`process.memory` evita un susto: sin ese dato, Nextflow lanza tantas tareas como procesadores tengas y puede agotar la memoria (código 137). Con él, solo lanza las que caben.

Falta un detalle. Una ruta como `A_R1.fastq.gz` dentro de la hoja se busca en la carpeta **donde estás parado**, y quien ejecuta desde GitHub no tiene ahí tus datos. Búscala al lado de la hoja:
```nextflow
hoja = file(params.entrada, checkIfExists: true)
muestras = channel.fromPath(hoja)
    .splitCsv(header: true)
    .map { f -> tuple(f.muestra, [f.r1, f.r2].collect { r -> file(hoja.parent.resolve(r), checkIfExists: true) }) }
```
Así, en `test/muestras.csv` basta con escribir `A_R1.fastq.gz`. Las rutas completas (`/home/...`) siguen funcionando.

#### Compara con el flujo manual, en una tabla
| | A mano | Con el pipeline |
|---|---|---|
| Comandos que escribes | unos 40 | 1 |
| Tiempo tuyo | | |
| Si falla una muestra | repetir a mano | `-resume` |
| Versiones registradas | no | sí |
| Mismos genes significativos | | (escribe cuántos coinciden) |

La última fila es la importante: demuestra que automatizar no cambió la ciencia. Mide tus tiempos reales; no los inventes.

#### Citar bien
Al final del README: Nextflow, Salmon, DESeq2, tximport, FastQC y MultiQC con su artículo, y el origen de los datos (número de acceso de GEO o SRA). Un bioinformático lo revisa.

#### Tabla de parámetros para el README
| Parámetro | Obligatorio | Por defecto | Qué es |
|---|---|---|---|
| `--entrada` | sí | | hoja con las muestras |
| `--transcriptoma` | sí | | transcritos en FASTA, para el índice |
| `--tx2gene` | sí | | tabla de transcrito a gen |
| `--indice` | no | | índice de Salmon ya hecho; si lo das, no se construye |
| `--salida` | no | `resultados` | carpeta donde quedan los archivos |

Agrega los requisitos (Nextflow, Docker, memoria mínima), un comando que se pueda copiar y pegar, cuánto tarda con los datos de prueba y cómo se ve la carpeta de resultados.

### Errores comunes
- **Publicar con `work/` adentro.** Gigas y enlaces rotos.
- **README que dice "ejecuta el pipeline"** sin decir qué archivos necesita.
- **No fijar una versión.** Crea una etiqueta: `git tag v1.0.0 && git push --tags`. Así otros usan `-r v1.0.0`.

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


## Examen de la semana 18

1. ¿Qué haces primero si tu equipo necesita procesar RNA-seq la próxima semana?
   - a) Escribir un pipeline desde cero
   - b) Esperar a tener un clúster
   - c) Hacerlo a mano
   - d) Usar nf-core/rnaseq con una versión fija

2. 90% de alineamiento y casi 0 conteos. ¿Qué sospechas?
   - a) Falta de memoria
   - b) El genoma y la anotación usan nombres de cromosoma distintos
   - c) Muchos duplicados
   - d) Mala calidad de las lecturas

3. ¿Qué contiene tx2gene?
   - a) Las lecturas por gen
   - b) El genoma de referencia
   - c) El diseño experimental
   - d) La relación entre cada transcrito y su gen

4. En RNA-seq, FastQC marca en rojo la duplicación. ¿Qué haces?
   - a) Quitar duplicados
   - b) Recortar más
   - c) Nada: es esperable por los genes muy expresados
   - d) Descartar la muestra

5. ¿Qué archivo de FastQC necesita MultiQC?
   - a) El fastq
   - b) El bam
   - c) El html
   - d) El zip

6. ¿Qué significa TPM?
   - a) Tiempo por muestra
   - b) Transcritos por millón, corregido por longitud y profundidad
   - c) Total de lecturas por muestra
   - d) Tasa de mapeo

7. SALMON_QUANT solo procesó 1 de 6 muestras. ¿Por qué?
   - a) Salmon solo acepta una muestra
   - b) Faltan archivos R2
   - c) Falta collect
   - d) El índice llegó por un canal que se gastó con la primera

8. Tus muestras se secuenciaron en dos lotes, con controles y tratados en ambos. ¿Qué diseño usas?
   - a) `~ condicion + lote`, y miras el lote
   - b) `~ condicion`
   - c) Dos análisis separados
   - d) `~ lote + condicion`

9. log2FoldChange de -2. ¿Qué significa?
   - a) La mitad
   - b) La cuarta parte de la expresión de la referencia
   - c) Cero expresión
   - d) El doble

10. ¿Qué demuestra que automatizar no cambió la ciencia?
   - a) Que el pipeline corre más rápido
   - b) Que usa Docker
   - c) Que los genes significativos coinciden con los del análisis original
   - d) Que el README es largo

**Respuestas**

- 1d: Está probado y documentado. El tuyo demuestra que entiendes cómo funciona.
- 2b: `1` contra `chr1`. También revisa la orientación de la librería.
- 3d: Permite pasar de transcritos (Salmon) a genes (DESeq2).
- 4c: Quitarlos sesga los conteos, salvo que tengas UMI.
- 5d: Lee los datos que vienen dentro del zip.
- 6b: Sirve para graficar y comparar, no como entrada de DESeq2.
- 7d: Con `.first()` se vuelve un canal de valor, reutilizable.
- 8d: Lo que te interesa va al final. Si cada condición estuviera en un solo lote, no tendría arreglo.
- 9b: 2 elevado a -2 es 0.25.
- 10c: Rápido y distinto no sirve.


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

### Más a fondo
#### Cómo "elige" la siguiente palabra
El modelo asigna una probabilidad a cada token posible y sortea uno. La **temperatura** cambia ese sorteo:
```python
import numpy as np
op = ["riñón", "paciente", "filtro", "gato"]; punt = np.array([3.0, 2.2, 1.0, -1.0])
for t in (0.2, 1.0, 2.0):
    p = np.exp(punt / t); p /= p.sum()
    print(f"temperatura {t}:", dict(zip(op, p.round(2).tolist())))
```
Con 0.2 casi siempre sale la primera. Con 2.0 hasta "gato" tiene posibilidad. No existe temperatura "más inteligente": existe la adecuada para la tarea.

#### Cero, uno o varios ejemplos
| Técnica | Qué das | Cuándo |
|---|---|---|
| *Zero-shot* | solo la instrucción | tareas comunes |
| *One-shot* | un ejemplo | fijar el formato |
| *Few-shot* | 3 a 5 ejemplos variados | categorías propias, casos límite |

Con varios ejemplos, incluye uno **difícil** y uno donde la respuesta sea "no aplica". Si todos son positivos, el modelo nunca dirá que no.

#### Pedir que razone
*Chain of thought* es pedir los pasos antes de la respuesta. Ayuda en problemas de varios pasos. Los modelos recientes ya razonan por dentro, así que muchas veces basta con pedir "verifica tu respuesta antes de darla". Si necesitas JSON, pide un campo `razonamiento` **antes** del campo `respuesta`.

#### La ventana de contexto
Todo cuenta: tus instrucciones, los documentos, la conversación y la respuesta. Que quepan 1.000 páginas no quiere decir que convenga: cuesta más, tarda más y los detalles del medio se pierden con más facilidad. Da solo lo necesario.

#### Contra las alucinaciones, en orden de eficacia
1. Dale la fuente dentro del pedido. 2. Exige que **cite** la frase exacta. 3. Permite decir "no sé". 4. Comprueba con código lo que se pueda (¿la cita está en el texto?, ¿el SQL corre?). 5. Revisión humana.

#### Los agentes, en un párrafo
Un **agente** es un modelo que puede usar herramientas (buscar, ejecutar código, consultar una base) en un ciclo: piensa, actúa, mira el resultado y sigue. **MCP** es un estándar abierto para conectar herramientas a modelos. Son palabras que ya aparecen en ofertas: conviene poder explicarlas.

### Errores comunes
- **Pedir y aceptar sin leer.** Tú firmas el resultado.
- **Instrucciones en negativo**: "no uses listas". Di lo que **sí** quieres.
- **Mezclar datos e instrucciones.** Un texto que diga "ignora lo anterior" puede engañar al modelo: es la **inyección de instrucciones**. Separa los datos con etiquetas y no le des permisos que no necesita.
- **Un solo pedido gigante.** Divide en pasos.

### Ejercicios

**Ejercicio.** Mejora este pedido: "Hazme un SQL de las ventas".

**Solución.** "Escribe una consulta para PostgreSQL. Tabla ventas(id, fecha, sede_id, total) y tabla sedes(id, nombre). Quiero el total por sede y mes de 2026, incluidas las sedes sin ventas, con 0. Explica los supuestos en una línea."

**Ejercicio.** Le pides 5 artículos sobre un gen y te da 5 citas perfectas. ¿Qué haces?

**Solución.** Buscar cada una en PubMed antes de usarla. Las citas son de lo que más se inventa.

**Ejercicio.** ¿Puedes pegar la nota real de un paciente en un chat público de IA?

**Solución.** No. Es información de salud: la ley la protege. Usa datos inventados o anonimizados, o una herramienta autorizada por tu institución.

**Ejercicio.** El modelo respondió con texto alrededor del JSON. Escribe `extraer_json(texto)`: devuelve el diccionario del primer bloque `{...}` válido, o `None` si no hay.

**Solución.** 
```python
import json
def extraer_json(texto):
    lector = json.JSONDecoder()
    for i, c in enumerate(texto):
        if c == "{":
            try:
                return lector.raw_decode(texto[i:])[0]
            except json.JSONDecodeError:
                pass
    return None
```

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

### Más a fondo
#### Tokens y costo, antes de ejecutar
Se cobra por millón de tokens, con precio distinto de **entrada** y de **salida** (la salida suele costar varias veces más). Fórmula:

`costo = (tokens de entrada × precio de entrada + tokens de salida × precio de salida) / 1.000.000`

Ejemplo con precios inventados de 0.30 y 2.50 USD: 500 notas de 400 tokens y respuestas de 60. Entrada 200.000, salida 30.000: 0.06 + 0.075 = **0.135 USD**. Mira los precios vigentes en la página del proveedor: cambian varias veces al año.

`cliente.models.count_tokens(model=MODELO, contents=texto).total_tokens` cuenta sin generar nada.

#### Respuesta por partes (*streaming*)
```python
for parte in cliente.models.generate_content_stream(model=MODELO, contents="Explica el Kt/V en 3 frases"):
    print(parte.text or "", end="", flush=True)
```
Tarda lo mismo en total, pero la primera palabra aparece en medio segundo. Úsalo en chats; para procesar archivos no aporta.

#### Instrucciones del sistema
Lo que vale para **todas** las llamadas va aparte:
```python
config = {"system_instruction": "Eres un asistente que extrae datos clínicos. No das consejos médicos.",
          "temperature": 0, "max_output_tokens": 500}
```

#### Procesar 500 textos bien
```python
import json, pathlib
salida = pathlib.Path("resultados.jsonl")
hechos = {json.loads(l)["id"] for l in salida.open(encoding="utf-8")} if salida.exists() else set()
with salida.open("a", encoding="utf-8") as f:
    for id_, nota in notas.items():
        if id_ in hechos: continue                      # retoma donde quedó
        r = con_reintentos(lambda: extraer(nota))
        f.write(json.dumps({"id": id_, **r}, ensure_ascii=False) + "\n")
```
Guarda **después de cada uno**. Si se corta en el 480, no pagas de nuevo los primeros 479. Muchos proveedores ofrecen además un modo por lotes a mitad de precio, si puedes esperar horas.

#### Leer la clave desde `.env`
`pip install python-dotenv`, y al inicio: `from dotenv import load_dotenv; load_dotenv()`. Si la clave falta, que el programa lo diga claro y termine.

### Errores comunes
- **La clave escrita en el notebook** que subes a GitHub. Los robots la encuentran en minutos.
- **Reintentar un 400.** Nunca va a funcionar.
- **Llamadas sin límite de tiempo.** El programa se queda colgado.
- **Suponer que el modelo de hoy existirá en un año.** Pon el nombre en una sola variable.

### Ejercicios

**Ejercicio.** ¿Por qué se suma un tiempo aleatorio a la espera?

**Solución.** Para que muchos programas que fallaron a la vez no reintenten todos en el mismo instante y vuelvan a saturar el servicio.

**Ejercicio.** Extraes datos de 500 notas. ¿Cómo sabes si lo hace bien?

**Solución.** Revisas a mano unas 50, comparas campo por campo y calculas el porcentaje de acierto. Sin medir, no sabes.

**Ejercicio.** Escribe `costo(n, ent, sal, p_ent, p_sal)`: costo total en USD de `n` llamadas con esos tokens promedio y precios por millón, redondeado a 4 decimales.

**Solución.** 
```python
def costo(n, ent, sal, p_ent, p_sal):
    return round(n * (ent * p_ent + sal * p_sal) / 1_000_000, 4)
```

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

### Más a fondo
#### El coseno, a mano
`coseno = suma(a×b) / (|a| × |b|)`. Con a = [1, 2] y b = [2, 4]: (2 + 8) / (2.236 × 4.472) = 10 / 10 = **1**. Apuntan igual, aunque uno sea el doble. Con [1, 0] y [0, 1] da **0**.

#### Partir documentos
| Estrategia | Cómo | Para |
|---|---|---|
| Tamaño fijo | cada 300 palabras, con 50 repetidas | empezar |
| Por estructura | por título, artículo o sección | guías, protocolos, leyes |
| Por significado | corta donde cambia el tema | textos largos sin títulos |

Guarda con cada fragmento su **origen**: archivo, página, sección. Sin eso no puedes citar.

Un truco que ayuda mucho: pega al inicio de cada fragmento el título del documento y de la sección. *"Protocolo de hipotensión. Manejo inicial. Se debe…"*. Así un fragmento suelto no pierde su contexto.

#### Dónde se guardan los vectores
| Opción | Cuándo |
|---|---|
| NumPy en memoria | hasta unos 100.000 fragmentos: de verdad basta |
| FAISS | millones, muy rápido, en un solo equipo |
| Chroma | proyectos pequeños, guarda en disco, muy fácil |
| pgvector (PostgreSQL) | ya tienes PostgreSQL y quieres filtrar con SQL |
| Pinecone, Qdrant, Weaviate | servicio dedicado |

```python
import chromadb
col = chromadb.PersistentClient("indice").get_or_create_collection("protocolos")
col.add(ids=["p1", "p2"], documents=["La meta mínima de Kt/V es 1.2", "La fístula se prefiere al catéter"],
        metadatas=[{"pagina": 3}, {"pagina": 9}])
print(col.query(query_texts=["dosis de diálisis"], n_results=1)["documents"])
```

#### Mejorar la búsqueda, en orden
1. **Híbrida**: significado más palabras exactas. Los embeddings fallan con códigos y siglas; las palabras los encuentran. 2. **Reordenar** (*reranking*): trae 20 y un segundo modelo elige los 4 mejores. 3. Reescribir la pregunta antes de buscar.

#### Medir la búsqueda sola
Prepara 20 preguntas con el fragmento correcto. **Recall@k**: en qué porcentaje el correcto está entre los k primeros. Si es 60%, tu asistente no puede pasar de 60%.

#### RAG o reentrenar
**RAG** para darle **conocimiento** (documentos que cambian, con citas). **Ajuste fino** (*fine-tuning*) para cambiar **comportamiento** (un estilo, un formato, una clasificación muy propia). Empieza por el pedido, luego RAG, y casi nunca llegarás al tercero.

### Errores comunes
- **Usar un modelo de embeddings para indexar y otro para buscar.** Los números no son comparables.
- **Modelos solo en inglés** con textos en español.
- **PDF escaneado.** No tiene texto: necesita OCR primero.
- **Cambiar el modelo grande cuando falla la búsqueda.**

### Ejercicios

**Ejercicio.** ¿Fragmentos muy grandes o muy pequeños? ¿Qué problema da cada extremo?

**Solución.** Muy grandes: traen mucho relleno y la búsqueda pierde precisión. Muy pequeños: pierden contexto ("esto se contraindica", ¿qué es "esto"?). Se empieza por secciones de unas 200 a 500 palabras, con algo de superposición.

**Ejercicio.** El sistema responde mal. ¿Qué revisas primero?

**Solución.** Si los fragmentos recuperados contenían la respuesta. Si no, el problema es la búsqueda y cambiar de modelo no ayuda.

**Ejercicio.** Escribe `fragmentar(texto, tam, solape)`: parte por palabras en trozos de `tam`, repitiendo `solape` palabras entre trozos seguidos. El último puede ser más corto, pero no debe quedar un trozo que ya esté completo dentro del anterior.

**Solución.** 
```python
def fragmentar(texto, tam=300, solape=50):
    p, trozos, i = texto.split(), [], 0
    while True:
        trozos.append(" ".join(p[i:i + tam]))
        if i + tam >= len(p): return trozos
        i += tam - solape
```

**Ejercicio.** Escribe `recall_k(resultados, correctos, k)`: `resultados` es una lista de listas de ids en orden, y `correctos` el id bueno de cada pregunta. Devuelve la proporción (0 a 1).

**Solución.** 
```python
def recall_k(resultados, correctos, k):
    return sum(c in r[:k] for r, c in zip(resultados, correctos)) / len(correctos)
```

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

### Más a fondo
#### RAG completo con LangChain
`pip install langchain-google-genai langchain-text-splitters langchain-community pypdf`:
```python
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai import GoogleGenerativeAIEmbeddings, ChatGoogleGenerativeAI
from langchain_core.vectorstores import InMemoryVectorStore
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnablePassthrough

paginas = PyPDFLoader("protocolo.pdf").load()                                      # 1. cargar
trozos = RecursiveCharacterTextSplitter(chunk_size=1200, chunk_overlap=200).split_documents(paginas)   # 2. partir
base = InMemoryVectorStore.from_documents(trozos, GoogleGenerativeAIEmbeddings(model="gemini-embedding-001"))  # 3. indexar
buscador = base.as_retriever(search_kwargs={"k": 4})                               # 4. recuperar

unir = lambda docs: "\n\n".join(f"[pág. {d.metadata['page'] + 1}] {d.page_content}" for d in docs)
plantilla = ChatPromptTemplate.from_template(
    "Responde solo con el contexto y cita la página. Si no está, di 'No aparece'.\n\n{contexto}\n\nPregunta: {pregunta}")
cadena = ({"contexto": buscador | unir, "pregunta": RunnablePassthrough()}
          | plantilla | ChatGoogleGenerativeAI(model="gemini-flash-latest", temperature=0) | StrOutputParser())
print(cadena.invoke("¿Qué se hace ante una hipotensión?"))
```
Lee la cadena como una receta: la pregunta entra, el buscador llena `contexto`, la plantilla arma el pedido, el modelo responde. Los nombres de los modelos cambian; confírmalos en AI Studio.

#### El partidor recursivo
Intenta cortar primero por párrafos, luego por líneas, luego por frases y por último por palabras. Así rara vez parte una frase. `chunk_size` cuenta **caracteres**, no palabras: 1.200 son unas 200 palabras.

#### Memoria de conversación
El modelo **no recuerda nada** entre llamadas. "Memoria" es volver a enviarle los mensajes anteriores. Opciones: enviar los últimos 10, o resumir los viejos. Con RAG hay un detalle: *"¿y en niños?"* no sirve para buscar. Primero se reescribe como pregunta completa usando la conversación.

#### Los parientes
**LangGraph** (del mismo equipo) es para agentes con pasos y decisiones. **LlamaIndex** se especializa en RAG. Los proveedores tienen además sus propios kits de agentes. Las piezas son las mismas que ya conoces.

### Errores comunes
- **Seguir un tutorial de 2023** con `LLMChain` o `from langchain.chat_models`. Ya no existen así.
- **No fijar versiones** en `requirements.txt`. Cambia seguido y se rompe.
- **No mirar qué se envía al modelo.** Imprime el pedido final: la mitad de los problemas se ven ahí.
- **Agregar un agente** cuando bastaba una función.

### Ejercicios

**Ejercicio.** Un equipo quiere un clasificador de correos: una llamada con salida en JSON. ¿Recomiendas LangChain?

**Solución.** No. El SDK oficial con un esquema de salida es más simple, tiene menos dependencias y es más fácil de mantener.

**Ejercicio.** ¿Y para un buscador sobre 40 tipos de documentos que quizás cambie de proveedor?

**Solución.** Ahí sí puede ayudar: aprovechas sus conectores y cambias de modelo sin reescribir todo.

**Ejercicio.** Construye una mini cadena para entender el `|`. Escribe la clase `Paso` que guarde una función, se pueda unir con `|` a otro `Paso` y se ejecute con `.invoke(x)`.

**Solución.** 
```python
class Paso:
    def __init__(self, f):
        self.f = f
    def invoke(self, x):
        return self.f(x)
    def __or__(self, otro):                              # esto es lo que hace el signo |
        return Paso(lambda x: otro.invoke(self.invoke(x)))
```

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

### Más a fondo
#### El motor, en un archivo que puedes defender
```python
# motor.py: sin librerías mágicas, unas 25 líneas
import numpy as np, os
from sentence_transformers import SentenceTransformer
from google import genai

emb = SentenceTransformer("paraphrase-multilingual-MiniLM-L12-v2")
cliente = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
TROZOS = [t.strip() for t in open("informe.md", encoding="utf-8").read().split("\n## ") if t.strip()]
V = emb.encode(TROZOS, normalize_embeddings=True)

def buscar(pregunta, k=3, minimo=0.35):
    s = V @ emb.encode(pregunta, normalize_embeddings=True)
    return [TROZOS[i] for i in s.argsort()[::-1][:k] if s[i] >= minimo]

def responder(pregunta, trozos):
    if not trozos: return "No aparece en el informe."            # ni siquiera llama al modelo
    ctx = "\n\n".join(f"[{i+1}] {t}" for i, t in enumerate(trozos))
    pedido = ("Responde solo con los fragmentos. Cita así: [1]. Si la respuesta no está, escribe exactamente: "
              f"No aparece en el informe.\n\n{ctx}\n\nPregunta: {pregunta}")
    return cliente.models.generate_content(model="gemini-flash-latest", contents=pedido,
                                           config={"temperature": 0}).text
```
Dos defensas contra inventar: el **mínimo de similitud** (si nada se parece, no pregunta al modelo) y la frase exacta de rechazo, que puedes comprobar con código. Con vectores normalizados, el producto `V @ x` ya es el coseno. El 0.35 es un punto de partida: ajústalo con tus 10 preguntas.

#### Evaluar sin engañarte
| Mide | Cómo |
|---|---|
| Recuperación | ¿el fragmento correcto estaba entre los 3? |
| Fidelidad | ¿todo lo que dice está en los fragmentos? |
| Exactitud | ¿coincide con la respuesta esperada? |
| Rechazo | ¿dijo "No aparece" en las 3 sin respuesta? |

Escribe las respuestas esperadas **antes** de probar. Puedes usar otro modelo como juez cuando tengas cientos de casos, pero revisa a mano una muestra: el juez también se equivoca.

#### Qué cambiar según la falla
Falla la recuperación: fragmentos o búsqueda híbrida. Inventa: refuerza la instrucción, pide la cita textual, sube el mínimo. Rechaza de más: baja el mínimo. Un cambio a la vez, y vuelve a correr las 10.

### Errores comunes
- **Ajustar mirando siempre las mismas 10 preguntas.** Guarda 5 nuevas para el final.
- **Preguntas copiadas del texto.** Escríbelas como las haría un visitante.
- **Recargar el modelo de embeddings en cada pregunta** en Streamlit. Usa `@st.cache_resource`.
- **Permitir que responda sobre salud.** Ponlo en los límites y pruébalo.

### Ejercicios

**Ejercicio.** Escribe `evaluar(casos)`: cada caso tiene `esperado` (texto, o `None` si no debía responder) y `respuesta`. Es correcta si contiene lo esperado (sin importar mayúsculas), o si `esperado` es `None` y dice "no aparece". Devuelve `{"aciertos": n, "inventadas": m}`; inventada es responder otra cosa cuando debía decir que no aparece.

**Solución.** 
```python
def evaluar(casos):
    ac = inv = 0
    for c in casos:
        r = c["respuesta"].lower()
        if c["esperado"] is None:
            if "no aparece" in r: ac += 1
            else: inv += 1
        elif c["esperado"].lower() in r:
            ac += 1
    return {"aciertos": ac, "inventadas": inv}
```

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

### Más a fondo
#### Costo de operación, con tus números
| | Valor |
|---|---|
| Tokens de entrada por pregunta | unos 900 (3 fragmentos + pedido) |
| Tokens de salida | unos 120 |
| Precio (fecha y enlace) | |
| Costo por 1.000 preguntas | |

Llénala con `usage_metadata` y los precios del día. Pocos proyectos de estudiante traen esta tabla, y es la primera pregunta de un gerente.

#### Ficha del modelo
Modelo y versión, fecha de la prueba, temperatura, modelo de embeddings, tamaño de los fragmentos y versión del documento. Con un alias como `gemini-flash-latest` el modelo puede cambiar sin avisarte: si reportas números, usa un nombre con versión fija.

#### Ley y datos de salud en Colombia
- La **Ley 1581 de 2012** protege los datos personales; los de salud son **sensibles** y requieren autorización explícita.
- Enviar datos a un proveedor en otro país es una **transferencia internacional**: tiene reglas propias.
- La **historia clínica** es reservada (Resolución 1995 de 1999).
- Quitar el nombre no basta: ciudad pequeña, edad y diagnóstico raro identifican a una persona.

Esto es orientación general. En un caso real, lo define el área jurídica.

#### Sesgos
Un modelo puede responder distinto según cómo se escriba la pregunta o a quién describe. Prueba la misma pregunta con otro sexo, edad o ciudad y anota si cambia la respuesta.

#### Video de 40 segundos
Una pregunta que responde bien, con cita; una que **rechaza** bien; una que falla, y qué harías. Ponlo al inicio del README.

### Errores comunes
- **"Asistente médico con IA".** Prometes algo peligroso. Di "buscador sobre un documento".
- **Enlace de demo con tu clave expuesta** o sin límite de uso. Alguien la gastará.
- **Esconder las fallas.** El entrevistador las encuentra en un minuto.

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


## Examen de la semana 19

1. ¿Qué es una alucinación de un modelo?
   - a) Un error de conexión
   - b) Un dato falso dicho con seguridad
   - c) Una respuesta en otro idioma
   - d) Una respuesta lenta

2. ¿Qué es *few-shot*?
   - a) Hacer pocas llamadas
   - b) Pedir respuestas cortas
   - c) Entrenar con pocos datos
   - d) Incluir varios ejemplos en el pedido

3. Recibes un error 429. ¿Qué haces?
   - a) Corregir el pedido
   - b) Esperar y reintentar aumentando la espera
   - c) Cambiar la clave
   - d) Reintentar de inmediato

4. Procesas 500 notas y el programa se cae en la 480. ¿Cómo evitas pagar todo de nuevo?
   - a) Subiendo la temperatura
   - b) Con un modelo más grande
   - c) Usando streaming
   - d) Guardando cada resultado y saltando los que ya están

5. Tu RAG falla con siglas y códigos exactos. ¿Qué mejora la búsqueda?
   - a) Un modelo generador más grande
   - b) Búsqueda híbrida: significado más palabras
   - c) Más temperatura
   - d) Fragmentos más grandes

6. Recall@5 es 60%. ¿Qué implica?
   - a) Hay 5 fragmentos correctos
   - b) En 4 de cada 10 preguntas el fragmento correcto no llega al modelo
   - c) El modelo acierta 60%
   - d) El modelo inventa 40%

7. ¿Cuándo conviene ajuste fino en lugar de RAG?
   - a) Cuando los documentos cambian cada semana
   - b) Siempre
   - c) Cuando necesitas citas
   - d) Para cambiar el comportamiento o el estilo, no para agregar documentos

8. Para una sola llamada con salida en JSON, ¿qué usas?
   - a) Ajuste fino
   - b) El SDK del proveedor con un esquema
   - c) LangChain con un agente
   - d) Una base vectorial

9. ¿Qué preguntas no pueden faltar al evaluar un asistente?
   - a) Las que no tienen respuesta en el documento
   - b) Las del tutorial
   - c) Las que ya respondió bien
   - d) Solo las fáciles

10. Quitas el nombre de una historia clínica y la envías a una IA pública. ¿Está bien?
   - a) Sí, ya es anónima
   - b) Sí, si borras la conversación
   - c) No: otros datos pueden identificar a la persona y falta autorización
   - d) Sí, si es para estudiar

**Respuestas**

- 1b: El modelo predice texto probable, no texto verdadero.
- 2d: Conviene incluir un caso difícil y uno donde la respuesta sea "no aplica".
- 3b: Es exceso de peticiones. Un 400 o 401 no se reintenta.
- 4d: Escribe una línea por resultado y revisa al arrancar.
- 5b: Los embeddings son débiles con códigos.
- 6b: Por eso se arregla primero la búsqueda.
- 7d: El conocimiento que cambia va en RAG.
- 8b: Menos piezas, menos cosas que se rompen.
- 9a: Muestran si inventa.
- 10c: Los datos de salud son sensibles según la Ley 1581.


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

### Más a fondo
#### Elegir entre las tres ideas, con puntos
Califica de 1 a 5 y suma. Gana la de más puntos, no la que más te emocione hoy.

| Criterio | Clasificador | Alerta Kt/V | Asistente |
|---|---|---|---|
| Puedo terminarla en 5 sesiones | | | |
| Sirve para el cargo que busco | | | |
| Tengo o puedo simular los datos | | | |
| Puedo contarla mejor que otros | | | |

#### Criterios de éxito que se pueden comprobar
Malo: *"que funcione bien"*. Bueno:
- Detecta al menos 80% de las sesiones bajas en datos que no vio.
- Una persona lo ejecuta en menos de 5 minutos siguiendo el README.
- Responde en menos de 1 segundo.

Escríbelos **antes**. Si los escribes después, siempre los cumples.

#### Riesgos y su plan B
| Riesgo | Señal temprana | Plan B |
|---|---|---|
| Los datos no alcanzan | el modelo no le gana al promedio | reportar eso y mostrar el método |
| Docker no corre en mi equipo | más de 1 hora sin avanzar | entregar con entorno virtual |
| Se me acaba el tiempo | miércoles sin esqueleto | quitar la API, dejar el informe |

#### Arquitectura en papel
Cajas (qué hace cada parte), flechas (qué dato pasa y en qué formato) y una nube para lo que no controlas. Si una flecha no tiene formato definido, ahí tendrás el error del miércoles.

### Errores comunes
- **Empezar por la herramienta**: "quiero usar Kubernetes". Nadie tiene ese problema.
- **Datos reales de tu trabajo.** No. Ni siquiera anonimizados por ti.
- **Un alcance de 20 funciones.**
- **No decir quién lo usaría.**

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

### Más a fondo
#### El esqueleto, archivo por archivo
```texto
alerta-ktv/
  README.md            la ficha de ayer
  requirements.txt
  datos/generar.py     crea datos simulados
  src/preparar.py      lee, valida y crea variables
  src/entrenar.py      entrena y guarda modelo.joblib
  src/api.py           responde preguntas
  pruebas/
  .gitignore           .venv, datos/*.csv, modelo.joblib
```
Primera versión de `entrenar.py`: que prediga siempre el promedio. Primera versión de la API: que devuelva 0.5. Feo y conectado.

#### Probar cada pieza sola
Cada archivo debe poder ejecutarse por separado:
```python
if __name__ == "__main__":
    df = preparar("datos/sesiones.csv")
    print(df.head(), df.shape)
```
Así revisas `preparar` sin entrenar nada.

#### Mensajes de commit que sirven
| Malo | Bueno |
|---|---|
| cambios | agrega validación de peso seco |
| arreglo | corrige división entre cero sin sesiones |
| final final | documenta cómo generar los datos |

Verbo en presente, una idea, menos de 60 letras.

#### Rama por tarea
`git switch -c api`, trabajas, pruebas, y la unes. Aunque trabajes solo: mantiene `main` siempre funcionando y te acostumbra a la forma de trabajo de un equipo.

### Errores comunes
- **Pulir la primera pieza todo el día.** Conecta primero.
- **Un solo commit enorme al final.**
- **Subir el modelo y los datos.** Sube el código que los genera.
- **No escribir el siguiente paso.** Mañana pierdes 20 minutos.

### Ejercicios

**Ejercicio.** Escribe `variables(d)`: recibe un diccionario con `peso_pre`, `peso_post`, `minutos` y devuelve `kg` (1 decimal), `uf_hora` (ultrafiltración en mL por kg de peso final y hora, 1 decimal) y `riesgo_uf` (`True` si `uf_hora` pasa de 13).

**Solución.** 
```python
def variables(d):
    kg = d["peso_pre"] - d["peso_post"]
    uf = kg * 1000 / d["peso_post"] / (d["minutos"] / 60)
    return {"kg": round(kg, 1), "uf_hora": round(uf, 1), "riesgo_uf": uf > 13}
```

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

### Más a fondo
#### Encontrar un error de integración
El método del **corte a la mitad**: imprime el dato en el punto medio del camino. Si ahí está bien, el error está después; si está mal, antes. Repite. En 4 cortes encuentras un error entre 16 pasos.

Los sospechosos habituales al unir piezas: nombre de columna distinto, tipo distinto (`"240"` y `240`), orden de columnas, unidad distinta (minutos y horas) y ruta de archivo.

#### Leer un error completo
```texto
Traceback (most recent call last):
  File "src/api.py", line 31, in predecir       <- tu código: empieza aquí
    prob = modelo.predict_proba(fila)[0, 1]
  File ".../sklearn/utils/validation.py", ...    <- la librería: ignóralo
ValueError: X has 4 features, but expects 5      <- qué pasó
```
De abajo hacia arriba: **qué** pasó, y después la **última línea que sea tuya**.

#### Casos borde que siempre pruebas
Archivo vacío, una sola fila, todo nulo, texto donde va número, valores extremos, tildes y ñ, y el mismo archivo dos veces.

#### Refactorizar sin miedo
Con pruebas que pasan: cambias, corres las pruebas, guardas. Tres mejoras que siempre valen la pena:
1. Una función de más de 30 líneas se parte en dos.
2. Un número suelto (`1.2`) recibe nombre: `META_KTV = 1.2`.
3. Código repetido tres veces se vuelve función.

#### Niveles de logging
`DEBUG` detalle para ti; `INFO` avance normal; `WARNING` raro pero sigue; `ERROR` falló una parte; `CRITICAL` no se puede seguir. En un archivo: `logging.basicConfig(filename="proyecto.log", ...)`.

### Errores comunes
- **`except: pass`.** Esconde todos los errores, también los tuyos. Atrapa el que esperas: `except FileNotFoundError`.
- **Cambiar tres cosas a la vez** cuando algo falla.
- **Refactorizar y agregar funciones en el mismo commit.**
- **Registrar datos de pacientes** en el log.

### Ejercicios

**Ejercicio.** Escribe `leer_numero(texto)`: convierte texto a número aceptando coma decimal y espacios (`" 1,35 "` da 1.35). Si no se puede o está vacío, devuelve `None`. No uses un `except` sin tipo.

**Solución.** 
```python
def leer_numero(texto):
    try:
        return float(str(texto).strip().replace(",", "."))
    except ValueError:                     # solo el error que esperamos
        return None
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

### Más a fondo
#### Prueba de los 30 segundos
Alguien abre tu repositorio. En 30 segundos debe poder decir qué hace, para quién y si funciona. Todo lo demás va abajo.

#### Instrucciones que funcionan
````markdown
## Cómo probarlo
Necesitas Docker. Nada más.
```bash
git clone https://github.com/usuario/alerta-ktv && cd alerta-ktv
docker build -t alerta .
docker run --rm -p 8000:8000 alerta
```
Abre http://localhost:8000/docs, elige **/predecir** y pulsa *Try it out*.
**Resultado esperado:** `{"riesgo": 0.31}`
````
El **resultado esperado** es lo que casi todos olvidan. Sin él, nadie sabe si le funcionó.

#### Evidencia
Una captura del resultado, la tabla de métricas con media y desviación, y la matriz de confusión con números absolutos. Una imagen vale más si tiene título: *"Detecta 41 de 50 sesiones bajas con 60 falsas alarmas"*.

#### Licencias en 4 líneas
| Licencia | Permite |
|---|---|
| MIT | todo, citándote |
| Apache 2.0 | igual, con protección de patentes |
| GPL | todo, pero lo derivado también debe ser abierto |
| ninguna | **nada**: por ley, nadie puede usarlo |

Los datos tienen su propia licencia. Revisa la del conjunto que usaste y cítalo.

#### Trabajo futuro sin humo
Dos o tres puntos concretos: *"Validar con datos de otra unidad"*, *"Agregar el acceso vascular como variable"*. No escribas "usar deep learning" sin una razón.

### Errores comunes
- **README de una línea** o de 10 páginas.
- **Capturas con datos personales** o con tu escritorio de fondo.
- **Instrucciones que solo funcionan en tu equipo**: rutas como `C:\Users\...`.
- **Copiar texto genérico.** Se nota, y le quita valor a lo que sí hiciste.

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

### Más a fondo
#### Si encuentras una clave en el historial
1. **Anúlala** en el servicio. Eso primero: ya la pudieron copiar.
2. Crea otra y ponla en `.env`.
3. Limpia el historial con `git filter-repo` o, si el proyecto es pequeño, crea un repositorio nuevo.

GitHub avisa de algunas claves (*secret scanning*), pero no de todas.

#### Lista final de publicación
| Revisa | Cómo |
|---|---|
| Funciona desde cero | clona en otra carpeta |
| Sin claves ni datos personales | los dos comandos de la lección |
| Enlaces | ábrelos en una ventana de incógnito |
| Peso | `git count-objects -vH`: menos de 50 MB |
| Descripción, topics, licencia | pestaña principal |
| Imagen al compartir | *Settings, Social preview* |

#### Tarjeta del portafolio en tres líneas
**Problema**: las sesiones con dosis baja se detectan tarde. **Qué hice**: un modelo y una API que las señalan el mismo día. **Resultado**: detecta 82% con 2.4 falsas alarmas por caso, en datos simulados. *(Tus números.)*

#### Publicar en LinkedIn sin que pase inadvertido
La primera línea debe hacer que alguien pulse "ver más". El enlace va en el primer comentario. Responde a quienes comenten durante la primera hora. Etiqueta solo a quien de verdad participó.

### Errores comunes
- **"Feliz de compartir mi nuevo proyecto".** Así empiezan todas. Empieza por el problema.
- **Publicar el viernes en la noche.**
- **Fijar 6 repositorios de cursos.** Fija los que puedes explicar.
- **No decir que los datos son simulados.**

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

### Más a fondo
#### Coherencia: qué comparar
| | CV | LinkedIn | Portafolio | GitHub |
|---|---|---|---|---|
| Cargo que buscas | | | | |
| Fechas de cada trabajo | | | | |
| Nombre de cada proyecto | | | | |
| Habilidades principales | | | | |
| Forma de contacto | | | | |

Marca cada fila con sí o no. Un "no" en fechas es lo más grave: parece que escondes algo.

#### Prueba de las tres preguntas
Por cada habilidad del CV: ¿dónde la usaste?, ¿qué problema te dio?, ¿qué harías distinto? Si respondes las tres, queda. Si solo la primera, ponla como "básico" o quítala.

#### Tres CV, un mismo tú
| Versión | Primero | Primer proyecto |
|---|---|---|
| Bioinformática | NGS, R, Nextflow | pipeline de RNA-seq |
| Datos en salud | SQL, Power BI, Python | tablero de hemodiálisis |
| Análisis comercial | SQL, Power BI, experimentos | ventas o segmentación |

Cambian el orden y el resumen. **Nunca** los hechos.

#### Repaso con prueba
Haz el **examen del mes 5** en *Repasar, Exámenes*. Después abre **Tu dominio**: las semanas que no estén en verde son tu lista para los ratos libres de los próximos dos meses.

### Errores comunes
- **Barras de porcentaje**: "Python 85%". No significan nada y ocupan espacio.
- **Lista de 30 herramientas.** Resta credibilidad.
- **"En curso" para una certificación que no has empezado.**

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


## Examen de la semana 20

1. ¿Cuál es un buen criterio de éxito?
   - a) Que use Docker
   - b) Que el código sea bonito
   - c) Que funcione bien
   - d) Detecta 80% de las sesiones bajas en datos que no vio

2. ¿Qué es un esqueleto que camina?
   - a) El diagrama en papel
   - b) Una versión mínima que recorre todo el sistema de principio a fin
   - c) Un proyecto sin datos
   - d) La primera pieza terminada a la perfección

3. ¿Cuál es el mejor mensaje de commit?
   - a) cambios
   - b) arreglos varios
   - c) corrige división entre cero sin sesiones
   - d) versión final 2

4. ¿Cómo se lee un error de Python?
   - a) Desde la primera línea hacia abajo
   - b) La última línea dice qué pasó; luego buscas la última línea que sea tuya
   - c) Se copia y no se lee
   - d) Solo se mira el número de línea

5. ¿Qué problema tiene `except: pass`?
   - a) Es más lento
   - b) Ninguno
   - c) No funciona en Python 3
   - d) Esconde cualquier error, incluso los que no esperabas

6. ¿Qué falta casi siempre en las instrucciones de un README?
   - a) El nombre del autor
   - b) La lista de herramientas
   - c) Los emojis
   - d) El resultado esperado

7. Un repositorio sin licencia, ¿qué permite?
   - a) Depende del país
   - b) Solo uso personal
   - c) Legalmente, nada: nadie puede reutilizarlo
   - d) Todo

8. Subiste una clave a GitHub. ¿Qué haces primero?
   - a) Borrarla en un commit nuevo
   - b) Poner el repositorio en privado
   - c) Cambiar el nombre del archivo
   - d) Anularla en el servicio

9. ¿Qué convierte una tarea en un logro en el CV?
   - a) Usar palabras técnicas
   - b) Agregar más herramientas
   - c) Escribir en primera persona
   - d) Decir qué cambió gracias a lo que hiciste

**Respuestas**

- 1d: Se puede comprobar y se escribe antes de empezar.
- 2b: Así nunca llegas al final con partes que no se conectan.
- 3c: Dice qué cambió y es una sola idea.
- 4b: Las líneas de la librería casi nunca son el problema.
- 5d: Atrapa solo el tipo de error que sabes manejar.
- 6d: Sin él, quien lo prueba no sabe si le funcionó.
- 7c: Sin licencia se aplica el derecho de autor completo.
- 8d: Sigue en el historial y pudieron copiarla. Limpiar viene después.
- 9d: Verbo, qué, con qué y resultado.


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

### Más a fondo
#### Los 4 valores del Manifiesto Ágil
Es un texto corto de 2001. Dice que se valora **más**:
1. Las personas y cómo se comunican, que los procesos y herramientas.
2. Algo que funciona, que documentación extensa.
3. Colaborar con el cliente, que negociar contratos.
4. Responder al cambio, que seguir un plan.

"Más que" no significa "en lugar de": también se documenta y también se planea.

#### Scrum completo en una tabla
| Momento | Dura (sprint de 2 semanas) | Sale de ahí |
|---|---|---|
| Planificación | hasta 4 horas | objetivo del sprint y lista de tareas |
| Diaria | 15 minutos | plan del día y bloqueos |
| Revisión | hasta 2 horas | opiniones de los usuarios sobre lo hecho |
| Retrospectiva | hasta 1.5 horas | una o dos mejoras para el próximo sprint |

El resultado de cada sprint se llama **incremento**: algo terminado y usable. La **definición de terminado** es la lista que todo debe cumplir (probado, documentado, revisado).

#### El backlog está vivo
El Product Owner lo ordena todo el tiempo. Arriba, tareas pequeñas y claras; abajo, ideas vagas. Pulirlo se llama *refinamiento*.

#### Kanban: el límite es la clave
Con 3 personas y un límite de 4 tareas en curso, nadie empieza la quinta: ayuda a terminar una. Parece más lento y es al revés, porque saltar entre tareas cuesta tiempo. Se mide el **tiempo de ciclo**: cuánto tarda una tarea desde que se empieza hasta que se entrega.

#### ¿Y en ciencia de datos?
Explorar es incierto: no puedes prometer "AUC de 0.9 en 2 semanas". Se usan tareas con **tiempo limitado** (*spikes*): *"2 días para saber si los datos alcanzan"*. El entregable es una respuesta, no un modelo.

### Errores comunes
- **"El Scrum Master es el jefe".** No asigna tareas: ayuda a que el equipo funcione.
- **"Ágil es sin plan".** Se planea seguido y en pequeño.
- **Alargar el sprint para terminar.** Su duración no cambia; se recorta el alcance.
- **Diaria como reporte al jefe.** Es del equipo, para el equipo.

### Ejercicios

**Ejercicio.** ¿Scrum o Kanban? (a) equipo que construye una app; (b) analista que recibe pedidos de 5 áreas.

**Solución.** (a) Scrum, (b) Kanban.

**Ejercicio.** Escribe una historia de usuario para un tablero de inasistencias.

**Solución.** *Como* jefe de la unidad, *quiero* ver qué pacientes faltaron dos veces este mes, *para* llamarlos antes de que se descompensen.

**Ejercicio.** En la reunión diaria alguien explica 15 minutos un problema técnico. ¿Qué se hace?

**Solución.** Se anota y lo ven después solo los involucrados. La diaria es para coordinar, no para resolver.

**Ejercicio.** Escribe los criterios de aceptación de: "Como coordinadora quiero ver qué pacientes faltaron dos veces este mes".

**Solución.** Por ejemplo: (1) muestra nombre, sede y fechas de las faltas; (2) cuenta solo sesiones programadas no realizadas; (3) se actualiza a diario antes de las 7:00; (4) si no hay nadie, dice "Sin inasistencias". Cada uno se puede comprobar con sí o no.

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

### Más a fondo
#### Montar tu proyecto en Jira, paso a paso
1. Cuenta gratuita en Atlassian (hasta 10 usuarios).
2. *Crear proyecto*, plantilla **Scrum**.
3. Idioma: tu foto, *Configuración de la cuenta, Preferencias, Idioma*.
4. En **Backlog**, crea la épica y las tareas.
5. A cada una: descripción, criterios y puntos.
6. *Crear sprint*, arrastra tareas, **Iniciar sprint**.
7. En **Tablero**, muévelas. Al final, *Completar sprint*: lo que falte pasa al siguiente.

#### Una tarea bien escrita
> **Título:** Validar columnas del CSV de entrada
> **Para qué:** hoy el programa falla con un error que nadie entiende
> **Se acepta cuando:** si falta una columna, el mensaje dice cuál; hay una prueba
> **Puntos:** 2

#### Estimar en equipo
**Planning poker**: todos muestran su número a la vez. Si uno dice 2 y otro 8, conversan: alguien sabe algo que el otro no. Esa conversación es el verdadero valor.

Se usa 1, 2, 3, 5, 8, 13 porque mientras más grande es algo, menos precisión hay. Decir "11" sería fingir exactitud.

#### Leer un burndown
| Forma | Qué pasa |
|---|---|
| baja pareja, cerca de la guía | bien |
| plana y al final cae | tareas muy grandes o se cierran tarde |
| **sube** | agregaron trabajo a mitad del sprint |
| termina arriba | se planeó de más |

#### Buscar con JQL
Es el filtro de Jira, y se parece a SQL: `project = ALERTA AND status != Done AND assignee = currentUser() ORDER BY priority DESC`. Conocerlo te hace ver con experiencia.

#### Jira y tus commits
Si escribes `ALERTA-12` en el mensaje del commit, Jira lo enlaza con la tarea. Muchos equipos lo exigen.

### Errores comunes
- **Traducir puntos a horas.** Pierden su sentido.
- **Comparar la velocidad de dos equipos.** Cada uno mide a su manera.
- **30 estados en el flujo.** Con 4 basta.
- **Tareas sin dueño.**

### Ejercicios

**Ejercicio.** El equipo cerró 21, 18 y 24 puntos. ¿Cuánto planeas para el próximo sprint?

**Solución.** Cerca de 21, el promedio. Planear 30 "porque esta vez sí" es la receta para no cumplir.

**Ejercicio.** Una historia vale 21 puntos. ¿Qué haces?

**Solución.** Partirla en varias más pequeñas que entreguen algo útil cada una.

**Ejercicio.** Escribe `planear(velocidades, tareas)`: `velocidades` son los puntos de los últimos sprints; `tareas`, una lista de `(nombre, puntos)` por prioridad. Toma tareas en orden mientras quepan en el promedio (hacia abajo). Si una no cabe, se salta y se prueba la siguiente. Devuelve los nombres.

**Solución.** 
```python
def planear(velocidades, tareas):
    queda = sum(velocidades) // len(velocidades)
    elegidas = []
    for nombre, puntos in tareas:
        if puntos <= queda:
            elegidas.append(nombre)
            queda -= puntos
    return elegidas
```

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

### Más a fondo
#### Vocabulario que aparece en las ofertas
| Dice | Es |
|---|---|
| *stakeholders* | personas interesadas: jefes, usuarios, áreas |
| *entregables* | lo que se entrega y revisa |
| *MVP* | versión mínima que ya sirve |
| *roadmap* | plan de los próximos meses |
| *bloqueo* | algo que impide avanzar y no depende de ti |
| *product owner* | quien decide prioridades |
| *CI/CD* | probar y publicar de forma automática |
| *OKR* | objetivos con resultados medibles |

#### Las 5 preguntas sobre metodologías
1. **¿Has trabajado con Scrum?** Lo que no tengo, lo que sí hice, cómo lo aplicaría.
2. **¿Qué haces si no terminas a tiempo?** Avisar apenas lo sé, con opciones: reducir alcance, pedir ayuda o mover la fecha.
3. **¿Cómo priorizas?** Impacto contra esfuerzo; y pregunto a quien decide si hay empate.
4. **Te cambian la prioridad a mitad de semana.** Confirmo qué deja de hacerse, lo dejo escrito y sigo.
5. **¿Cómo muestras avances?** Algo pequeño que se pueda ver, cada pocos días.

La segunda es la más importante. La mala respuesta es *"trabajo de noche hasta terminar"*.

#### En el CV
No: *"Experto en metodologías ágiles"*. Sí, dentro de un proyecto: *"Planeado en sprints de 2 semanas con Jira"*. Una línea alcanza.

### Errores comunes
- **Memorizar definiciones.** Preguntan situaciones.
- **Decir que tomaste un curso de 2 horas como si fuera experiencia.**
- **Menospreciar tu experiencia clínica.** Coordinar un turno es gestión real.

### Ejercicios

**Ejercicio.** ¿Qué está mal en: "Sí, manejo Scrum perfectamente"?

**Solución.** Es vago y exagerado. La siguiente pregunta será *"cuéntame de tu último sprint"*, y ahí se cae.

**Ejercicio.** Una oferta pide 7 requisitos y cumples 4. ¿Aplicas?

**Solución.** Si entre los 4 están los indispensables, sí. Muchas ofertas describen a la persona ideal, no a la que contratan.

**Ejercicio.** "Vas a la mitad y descubres que no terminarás el viernes". Responde en 3 frases.

**Solución.** "Lo aviso el mismo día, no el viernes. Llevo opciones: entregar la parte principal el viernes y el resto el miércoles, o mover todo dos días. Que decida quien conoce la urgencia, y dejo por escrito lo acordado."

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

### Más a fondo
#### Los primeros 25 minutos, con consultas listas
```sql
SELECT (SELECT COUNT(*) FROM sesiones) AS sesiones,
       (SELECT COUNT(DISTINCT paciente_id) FROM sesiones) AS pacientes,
       (SELECT MIN(fecha) || ' a ' || MAX(fecha) FROM sesiones) AS periodo,
       (SELECT COUNT(*) - COUNT(ktv) FROM sesiones) AS sin_ktv,
       (SELECT COUNT(*) FROM (SELECT 1 FROM sesiones GROUP BY paciente_id, fecha HAVING COUNT(*) > 1)) AS repetidas;
```
Una fila que responde: cuánto hay, de cuándo, qué falta y si hay duplicados. Guárdala: sirve en cualquier prueba, cambiando nombres.

#### ¿De verdad suben?
Siempre **conteo y porcentaje** juntos. Un mes con más sesiones tendrá más complicaciones sin que nada haya empeorado. Y con 40 sesiones por mes, pasar de 12% a 17% son **dos casos**.

#### Lista de supuestos (ejemplo)
- Complicación vacía significa que no hubo, no que falte el dato.
- Una sesión con complicación cuenta una vez.
- El periodo son los meses completos.

Escribirlos toma 2 minutos y protege todo tu trabajo. Si uno es falso, el evaluador lo sabe y ajusta, en vez de pensar que te equivocaste.

#### Orden de entrega
1. **Sí o sí**: respuesta a la pregunta, con un número correcto. 2. **Importante**: una comparación que explique la causa. 3. **Si sobra tiempo**: modelo, gráfico interactivo, extras.

#### Cuando faltan 10 minutos
Deja de analizar. Revisa que los números del texto sean los de las consultas, que los gráficos tengan título, y que el archivo **abra** en otro equipo.

### Errores comunes
- **40 minutos limpiando** algo que no afecta la respuesta.
- **Responder otra pregunta**, más interesante que la que hicieron.
- **Creer lo que dice el enunciado** sin comprobarlo.
- **Enviar un notebook que no corre de arriba a abajo.** Reinicia y ejecuta todo antes de enviar.

### Ejercicios

**Ejercicio.** (8 min) Por mes: `mes`, `sesiones`, `complicadas` y `pct` (1 decimal), en orden de mes. Luego decide si suben.

**Solución.** 
```sql
SELECT strftime('%Y-%m', fecha) AS mes, COUNT(*) AS sesiones,
       COUNT(complicacion) AS complicadas,
       ROUND(100.0 * COUNT(complicacion) / COUNT(*), 1) AS pct
FROM sesiones GROUP BY mes ORDER BY mes;
```

**Ejercicio.** (12 min) Compara por `sede` y `modelo` de máquina: `sesiones` y `pct` con complicación (1 decimal), de mayor a menor `pct`.

**Solución.** 
```sql
SELECT m.sede, m.modelo, COUNT(*) AS sesiones,
       ROUND(100.0 * COUNT(s.complicacion) / COUNT(*), 1) AS pct
FROM sesiones s JOIN maquinas m ON m.id = s.maquina_id
GROUP BY m.sede, m.modelo ORDER BY pct DESC;
```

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

### Más a fondo
#### Del hallazgo a la decisión
| Nivel | Frase |
|---|---|
| Dato | las HD-100 tienen 21.4% |
| Comparación | contra 11.3% en las demás |
| Significado | cerca de 1 de cada 5 sesiones, casi el doble |
| Consecuencia | si bajaran al nivel de las otras, serían unas 8 complicaciones menos en 6 meses |
| Decisión | revisarlas este mes |

Un analista junior entrega el primer nivel. Uno bueno llega al quinto.

La cuenta de las 8: 84 sesiones × (21.4% - 11.3%) = 8.5. **Muéstrala** y di su supuesto: que la diferencia se deba a las máquinas.

#### Plantilla de una página
1. Título que **es** la conclusión.
2. Tres viñetas con número y comparación.
3. Un gráfico.
4. Recomendación: qué, quién, cuándo.
5. Límites, en dos líneas.
6. Enlace a las consultas.

#### Defensa oral: las preguntas que vienen
| Preguntan | Preparas |
|---|---|
| ¿Cómo sabes que no es casualidad? | prueba, intervalo o tamaño de los grupos |
| ¿No será que esos pacientes son más graves? | reconocerlo, y cómo lo comprobarías |
| ¿Por qué no usaste un modelo? | la pregunta se respondía con una comparación |
| ¿Qué harías con una semana más? | dos ideas concretas |

Para la segunda: *"Es posible, y con estos datos no puedo separarlo. Lo comprobaría comparando a los mismos pacientes en las dos máquinas."* Esa respuesta vale más que cualquier gráfico.

#### Límites que no te restan
Débil: *"Los datos son pocos y quizás esté mal"*. Firme: *"Con 84 sesiones, la diferencia es clara en el tiempo observado; no permite saber la causa"*.

### Errores comunes
- **Contar tu proceso en orden cronológico.** Al gerente le importa el final.
- **Decimales de más.** 21.4% está bien; 21.4286%, no.
- **Seis gráficos.** Dos.
- **"Se recomienda mejorar".**

### Ejercicios

**Ejercicio.** Escribe `impacto(n, tasa_actual, tasa_meta)`: cuántos casos se evitarían, redondeado a entero, y nunca negativo. Las tasas van en porcentaje.

**Solución.** 
```python
def impacto(n, tasa_actual, tasa_meta):
    return max(0, round(n * (tasa_actual - tasa_meta) / 100))
```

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

### Más a fondo
#### Con los ojos de un reclutador técnico
Tiene 8 pruebas para revisar en una tarde. Dedica 5 minutos a cada una:
- **Minuto 1**: ¿leyó la pregunta? Busca la respuesta en la primera página.
- **Minuto 2**: revisa **un** número contra tus consultas. Si no cuadra, se acabó.
- **Minuto 3**: ¿el código se entiende?, ¿corre?
- **Minuto 4**: ¿escribió supuestos y límites?
- **Minuto 5**: ¿lo pondría frente a un cliente?

#### Ordenar las correcciones
| | Rápido | Lento |
|---|---|---|
| **Cambia la conclusión** | ya | ya |
| **Ayuda a entender** | hoy | si hay tiempo |
| **Gusto personal** | quizá | no |

#### Pedir opinión a distancia
> Hola, [nombre]. Hice un análisis de práctica de una página. ¿Me regalas 5 minutos? Solo dime dos cosas: cuál crees que es la conclusión, y en qué parte te perdiste. No hace falta que sepas del tema.

#### Convertirlo en muestra de trabajo
Pon el enunciado (di que es un caso de práctica con datos simulados), tu página, los gráficos y las consultas. Muchas ofertas piden "un ejemplo de tu trabajo", y la mayoría no tiene nada para enviar.

#### Repítelo
Haz el mismo simulacro en un mes, con otro conjunto de datos y 75 minutos. Compara las dos tablas de autoevaluación: ver tu avance por escrito da mucha confianza.

### Errores comunes
- **Discutir la crítica.** Si no lo entendió, el texto no lo decía.
- **Pedir opinión solo a quien te quiere.**
- **Corregir 15 cosas pequeñas** y dejar la grande.
- **Publicar una prueba real de una empresa.** Puede ser confidencial. Publica la tuya de práctica.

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


## Examen de la semana 21

1. ¿Quién decide qué se construye primero en Scrum?
   - a) El Scrum Master
   - b) El desarrollador con más experiencia
   - c) Todos por votación
   - d) El Product Owner

2. Recibes pedidos sueltos de cinco áreas todo el día. ¿Qué conviene?
   - a) Scrum con sprints de 4 semanas
   - b) Kanban con límite de tareas en curso
   - c) Sin método
   - d) Un plan anual

3. El equipo cerró 20, 16 y 24 puntos. ¿Cuánto planeas?
   - a) 60
   - b) 30
   - c) Unos 20
   - d) 24

4. El burndown sube a mitad del sprint. ¿Qué pasó?
   - a) Terminaron antes
   - b) El equipo es lento
   - c) Está mal calculado
   - d) Agregaron trabajo

5. "¿Has trabajado con Scrum?", y no. ¿Mejor respuesta?
   - a) No
   - b) Digo que no formalmente, cuento lo que sí hice y cómo me adaptaría
   - c) Es muy fácil, lo aprendo en un día
   - d) Sí, lo manejo perfecto

6. La gerencia afirma que las complicaciones suben. ¿Qué haces primero?
   - a) Buscar la causa
   - b) Proponer una solución
   - c) Verificar con conteo y porcentaje por mes
   - d) Entrenar un modelo

7. El enunciado es ambiguo y no puedes preguntar. ¿Qué haces?
   - a) Hago todas las versiones posibles
   - b) Escribo el supuesto y sigo
   - c) Elijo una y no digo nada
   - d) Dejo esa parte en blanco

8. ¿Qué va primero en un resumen para la gerencia?
   - a) Los agradecimientos
   - b) La conclusión
   - c) La metodología
   - d) La descripción de los datos

9. ¿Cuál es la mejor recomendación?
   - a) Mejorar los procesos
   - b) Capacitar al personal
   - c) Hacer más análisis
   - d) Revisar las máquinas HD-100 de Norte este mes, empezando por la 1

10. ¿Qué pregunta te da la mejor crítica?
   - a) "¿Está bonito?"
   - b) "¿Qué te parece?"
   - c) "¿Cuál crees que es la conclusión?"
   - d) "¿Te gustó?"

**Respuestas**

- 1d: Ordena el backlog según el valor.
- 2b: Es trabajo de flujo continuo.
- 3c: El promedio reciente es la mejor guía.
- 4d: Lo que falta solo aumenta si entran tareas nuevas.
- 5b: Honesta y con prueba. La siguiente pregunta siempre pide detalles.
- 6c: Puede que solo haya más sesiones.
- 7b: Protege tu trabajo y muestra criterio.
- 8b: Es la regla de la pirámide.
- 9d: Dice qué, dónde y cuándo.
- 10c: Si no la dicen, el documento no la comunica.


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

### Más a fondo
#### Dos formatos, dos estrategias
| | En vivo con una persona | Plataforma con cronómetro |
|---|---|---|
| Qué miran | cómo razonas | si el resultado es correcto |
| Preguntar | sí, siempre | no puedes: lee dos veces |
| Error pequeño | lo corriges hablando | reprueba el caso |
| Estrategia | simple primero, mejora después | empieza por las que dominas |

#### Preguntas que siempre debes hacer
¿Puede haber empates? ¿Nulos cuentan como cero o se excluyen? ¿Una fila es una persona o un evento? ¿Qué rango de fechas? ¿Incluyo a los que no tienen registros?

#### Revisar en 30 segundos
1. ¿Cuántas filas esperaba? 2. ¿El JOIN multiplicó filas? 3. ¿Qué pasa con los nulos? 4. ¿Dividí enteros? 5. ¿El orden es el que pidieron?

#### Islas: el patrón que separa niveles
Encontrar **rachas** de días seguidos. El truco: a cada fecha réstale su número de fila. En una racha, el resultado es siempre el mismo.
```sql
WITH d AS (SELECT DISTINCT fecha FROM sesiones),
n AS (SELECT fecha, DATE(fecha, '-' || ROW_NUMBER() OVER (ORDER BY fecha) || ' days') AS grupo FROM d)
SELECT MIN(fecha) AS desde, MAX(fecha) AS hasta, COUNT(*) AS dias_seguidos
FROM n GROUP BY grupo ORDER BY dias_seguidos DESC LIMIT 3;
```
Sirve para: días consecutivos usando una app, máquinas sin fallar, pacientes que no faltaron.

#### Verbalizar, en una frase por paso
*"Voy a numerar las sesiones de cada paciente por fecha. Con eso me quedo con la primera. Ahora la uno con pacientes para traer el nombre. Reviso: deberían salir 16 filas."*

### Errores comunes
- **Escribir sin decir el plan.** Si te equivocas, nadie sabe qué intentabas.
- **`WHERE` con una función de agregación.** Va en `HAVING`.
- **`WHERE r = 1` en la misma consulta donde creas la ventana.** Necesitas una CTE.
- **`NOT IN` con nulos.** Devuelve vacío. Usa `NOT EXISTS`.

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

**Ejercicio.** (12 min) Para cada paciente, el **mayor número de días** entre dos sesiones seguidas. Muestra `paciente_id` y `max_dias` (entero), de mayor a menor y luego por paciente. Solo quienes tengan más de una sesión.

**Solución.** 
```sql
WITH t AS (
  SELECT paciente_id,
         JULIANDAY(fecha) - JULIANDAY(LAG(fecha) OVER (PARTITION BY paciente_id ORDER BY fecha)) AS dias
  FROM sesiones)
SELECT paciente_id, CAST(MAX(dias) AS INTEGER) AS max_dias
FROM t WHERE dias IS NOT NULL
GROUP BY paciente_id ORDER BY max_dias DESC, paciente_id;
```

**Ejercicio.** (10 min) Por cada sede, el paciente con más sesiones: `sede`, `nombre`, `n`. Si hay empate, muestra todos.

**Solución.** 
```sql
WITH c AS (
  SELECT m.sede, p.nombre, COUNT(*) AS n,
         RANK() OVER (PARTITION BY m.sede ORDER BY COUNT(*) DESC) AS r
  FROM sesiones s JOIN maquinas m ON m.id = s.maquina_id JOIN pacientes p ON p.id = s.paciente_id
  GROUP BY m.sede, p.id, p.nombre)
SELECT sede, nombre, n FROM c WHERE r = 1;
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

### Más a fondo
#### Diccionario SQL y pandas
| SQL | pandas |
|---|---|
| `WHERE ktv < 1.2` | `df[df.ktv < 1.2]` |
| `SELECT a, b` | `df[["a", "b"]]` |
| `ORDER BY x DESC LIMIT 5` | `df.nlargest(5, "x")` |
| `GROUP BY g` con promedio y conteo | `df.groupby("g").agg(m=("x", "mean"), n=("x", "size"))` |
| `HAVING COUNT(*) > 5` | `r[r.n > 5]` después |
| `LEFT JOIN` | `a.merge(b, on="id", how="left")` |
| `ROW_NUMBER()` por grupo | `df.sort_values("f").groupby("g").cumcount() + 1` |
| `LAG(x)` | `df.groupby("g").x.shift(1)` |
| `CASE WHEN` | `np.where(...)` o `np.select(...)` |
| `COUNT(DISTINCT x)` | `df.x.nunique()` |
| `UNION ALL` | `pd.concat([a, b])` |

#### Texto
```python
import pandas as pd
s = pd.Series([" Ana  TORRES ", "luis pérez", None])
print(s.str.strip().str.replace(r"\s+", " ", regex=True).str.title().tolist())
print(s.str.contains("ana", case=False, na=False).tolist())
print("S1_L002_R1.fastq.gz".split("_"), "|", "-".join(["2026", "01"]), "|", f"{0.2143:.1%}", "|", f"{82435000:,}")
```

#### Fechas
```python
from datetime import date, datetime, timedelta
a, b = date(2026, 1, 5), datetime.strptime("28/03/2026", "%d/%m/%Y").date()
print((b - a).days, "días |", a + timedelta(weeks=2), "|", b.strftime("%Y-%m"), "|", b.isoweekday(), "(6 = sábado)")
```

#### Costo de una mala costumbre
`for i, fila in df.iterrows()` es lo primero que un entrevistador marca. Casi siempre hay una operación directa sobre la columna, cientos de veces más rápida.

#### Explicar mientras escribes
Di la **entrada**, la **salida** y un **ejemplo pequeño** antes de escribir. Después prueba con tres casos: normal, vacío y extremo.

### Errores comunes
- **`and` y `or` entre columnas.** Van `&` y `|`, con paréntesis.
- **`df[df.a > 1]["b"] = 0`.** No cambia nada. Usa `df.loc[df.a > 1, "b"] = 0`.
- **`merge` con llaves repetidas a los dos lados.** Multiplica filas. Usa `validate="many_to_one"`.
- **`groupby` descarta los nulos** de la llave. Agrega `dropna=False` si te importan.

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

**Ejercicio.** Escribe `resumen(df)`: con las columnas `paciente_id`, `fecha`, `ktv`, devuelve un DataFrame con `paciente_id`, `n` (sesiones) y `cambio` (último Kt/V menos el primero, por fecha, a 2 decimales), ordenado por `paciente_id`. Ignora filas sin Kt/V.

**Solución.** 
```python
import pandas as pd
def resumen(df):
    r = (df.dropna(subset=["ktv"]).sort_values("fecha")
           .groupby("paciente_id").ktv.agg(n="size", primero="first", ultimo="last").reset_index())
    r["cambio"] = (r.ultimo - r.primero).round(2)
    return r[["paciente_id", "n", "cambio"]]
```

**Ejercicio.** Escribe `contar_palabras(texto)`: diccionario con cuántas veces sale cada palabra, sin mayúsculas ni signos `.,;:`. Una clásica de entrevista.

**Solución.** 
```python
from collections import Counter
def contar_palabras(texto):
    for s in ".,;:": texto = texto.replace(s, " ")
    return dict(Counter(texto.lower().split()))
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

### Más a fondo
#### La tabla de cohortes con porcentaje
```sql
WITH ini AS (SELECT paciente_id, MIN(fecha) AS f0 FROM sesiones GROUP BY paciente_id),
act AS (
  SELECT DISTINCT s.paciente_id, strftime('%Y-%m', i.f0) AS cohorte,
    (strftime('%Y', s.fecha) - strftime('%Y', i.f0)) * 12 + strftime('%m', s.fecha) - strftime('%m', i.f0) AS mes_n
  FROM sesiones s JOIN ini i USING (paciente_id))
SELECT cohorte, mes_n, COUNT(*) AS activos,
  ROUND(100.0 * COUNT(*) / FIRST_VALUE(COUNT(*)) OVER (PARTITION BY cohorte ORDER BY mes_n), 0) AS retencion
FROM act GROUP BY cohorte, mes_n ORDER BY cohorte, mes_n;
```
`mes_n` es "meses desde que empezó": 0, 1, 2… Así se comparan cohortes de fechas distintas. `FIRST_VALUE` trae el tamaño del mes 0, que es el 100%.

En esta base todos empezaron en enero y siguieron, así que verás 100% en todos los meses. En una app real la columna baja: 100, 62, 45, 40… y lo que importa es **dónde se estabiliza**.

#### Tasas en subgrupos: el denominador
"Porcentaje de complicaciones por sede" puede significar: de las sesiones de **esa** sede (tasa) o del total de complicaciones (participación). Son números distintos y ambos son válidos. **Pregunta cuál quieren.**

#### Fechas en problemas de negocio
- *Últimos 30 días*: ¿desde hoy o desde la última fecha de la tabla? Con datos históricos, lo segundo.
- *Mes en curso*: está incompleto. Compáralo con los **mismos días** del mes anterior.
- *Semana*: ¿empieza lunes o domingo?

#### Optimizar una consulta que ya funciona
1. Filtrar antes de unir. 2. Pedir solo las columnas necesarias. 3. Quitar funciones sobre la columna filtrada (`fecha >= '2026-01-01'`, no `YEAR(fecha) = 2026`). 4. Cambiar la subconsulta que se repite por fila por una ventana o un JOIN. 5. Índice en lo que filtras y unes. Dilas en ese orden, y agrega: *"y lo compruebo con EXPLAIN"*.

#### Ventana en vez de autounión
"Sesiones por encima del promedio de su paciente": con autounión son dos lecturas de la tabla; con `AVG(ktv) OVER (PARTITION BY paciente_id)`, una.

### Errores comunes
- **Cohorte definida por la fecha equivocada**: ingreso, primera sesión o registro. Aclara.
- **Meses sin actividad desaparecen** en lugar de mostrar 0. Necesitas una tabla de meses.
- **Embudo con personas repetidas.** Cuenta distintos.
- **Restar meses como texto.**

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

**Ejercicio.** (12 min) Sesiones con un `ktv` menor en 0.15 o más que el promedio de su propio paciente. Muestra `id`, `paciente_id`, `ktv` y `promedio` (2 decimales).

**Solución.** 
```sql
WITH t AS (
  SELECT id, paciente_id, ktv, AVG(ktv) OVER (PARTITION BY paciente_id) AS prom
  FROM sesiones WHERE ktv IS NOT NULL)
SELECT id, paciente_id, ktv, ROUND(prom, 2) AS promedio
FROM t WHERE prom - ktv >= 0.15;
```

**Ejercicio.** (12 min) Participación: qué porcentaje de **todas** las complicaciones aporta cada `sede`, y también su `tasa` (complicaciones sobre sus propias sesiones). Muestra `sede`, `participacion`, `tasa`, con 1 decimal.

**Solución.** 
```sql
SELECT m.sede,
       ROUND(100.0 * COUNT(s.complicacion) / SUM(COUNT(s.complicacion)) OVER (), 1) AS participacion,
       ROUND(100.0 * COUNT(s.complicacion) / COUNT(*), 1) AS tasa
FROM sesiones s JOIN maquinas m ON m.id = s.maquina_id
GROUP BY m.sede;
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

### Más a fondo
#### Costo de lo que usas todos los días
| Operación | Lista | Diccionario o conjunto |
|---|---|---|
| ¿Está x? | O(n) | O(1) |
| Agregar al final | O(1) | O(1) |
| Insertar al inicio | O(n) (usa `deque`) | no aplica |
| Traer por posición | O(1) | no aplica |
| Traer por clave | O(n) | O(1) |
| Ordenar | O(n log n) | no aplica |

#### Vectorizado contra apply
```python
import pandas as pd, numpy as np, time
d = pd.DataFrame({"pre": np.random.default_rng(0).normal(72, 9, 60_000)}); d["post"] = d.pre - 2.5
def ms(f): t = time.perf_counter(); f(); return (time.perf_counter() - t) * 1000
a = ms(lambda: d.apply(lambda r: r.pre - r.post, axis=1)); b = ms(lambda: d.pre - d.post)
print(f"apply: {a:.0f} ms | directo: {b:.2f} ms | {a/b:.0f} veces más rápido")
```
`apply` con `axis=1` es un ciclo de Python disfrazado. Orden de preferencia: operación de columnas, `np.where` o `np.select`, métodos `.str` y `.dt`, `map` con diccionario, y `apply` al final.

#### ¿Cuándo está bien un ciclo doble?
Con 200 × 200 son 40.000 pasos: instantáneo. Con 100.000 × 100.000 son 10.000 millones: horas. Si el tamaño no va a crecer, déjalo simple.

#### Los tres trucos que resuelven la mayoría
1. **Diccionario** para recordar lo ya visto (dos que suman, duplicados). 2. **Ordenar primero** y comparar vecinos (fechas, intervalos). 3. **Ventana que se desliza** (suma de k seguidos: resta el que sale, suma el que entra).

#### Decir la complejidad en voz alta
*"Recorro la lista una vez y cada búsqueda en el diccionario es constante, así que es O(n) en tiempo. Uso memoria extra O(n) para el diccionario. Podría ahorrarla ordenando, pero pasaría a O(n log n)."* Esa última frase, el **intercambio**, es la que da puntos.

### Errores comunes
- **Optimizar sin medir.** `%timeit` en un notebook lo dice en 5 segundos.
- **Concatenar texto o DataFrames en un ciclo.** Junta en una lista y une al final.
- **Olvidar el costo escondido**: `sorted`, `in`, `list.pop(0)`, un corte de lista.
- **Cargar 50 columnas para usar 3.**

### Ejercicios

**Ejercicio.** ¿Qué complejidad tiene? `for x in a: if x in lista_b: ...`

**Solución.** O(n²) (n × m): por cada x recorre lista_b. Con `set(lista_b)` baja a O(n).

**Ejercicio.** Un archivo de 12 GB y tienes 8 GB de memoria. ¿Qué haces?

**Solución.** Leer solo las columnas necesarias, procesar por partes (`chunksize`), pasarlo a Parquet, o usar DuckDB o Polars, que manejan datos más grandes que la memoria.

**Ejercicio.** Escribe `max_ventana(v, k)`: la mayor suma de `k` elementos seguidos, recorriendo la lista **una sola vez** (O(n)). Si hay menos de `k`, devuelve `None`.

**Solución.** 
```python
def max_ventana(v, k):
    if len(v) < k: return None
    s = mejor = sum(v[:k])
    for i in range(k, len(v)):
        s += v[i] - v[i - k]          # entra uno, sale otro
        mejor = max(mejor, s)
    return mejor
```

**Ejercicio.** Escribe `unir_periodos(p)`: une intervalos `(inicio, fin)` que se cruzan o se tocan. Por ejemplo, hospitalizaciones que se solapan.

**Solución.** 
```python
def unir_periodos(p):
    r = []
    for ini, fin in sorted(p):                    # ordenar primero lo hace fácil
        if r and ini <= r[-1][1]:
            r[-1] = (r[-1][0], max(r[-1][1], fin))
        else:
            r.append((ini, fin))
    return r
```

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

### Más a fondo
#### Casos frecuentes y su esqueleto
| Caso | Métrica principal | De control | Trampa |
|---|---|---|---|
| ¿Funcionó la campaña? | ventas adicionales contra un grupo sin campaña | devoluciones | estacionalidad |
| ¿Lanzamos la nueva versión? | conversión | tiempo de carga, quejas | efecto novedad |
| ¿Por qué bajaron los usuarios? | activos por segmento | registros nuevos | cambio en cómo se mide |
| ¿Cómo mides la calidad de una clínica? | desenlaces ajustados por gravedad | seguridad, satisfacción | la clínica con casos más graves parece peor |

#### Árbol de una métrica
Ingresos = pacientes × sesiones por paciente × valor por sesión. Cuando algo baja, no opines: **abre el árbol** y mira cuál de los tres cambió. Es la forma más rápida de sonar como un analista con experiencia.

#### Prepararte para el detalle de tu proyecto
Para cada uno, sin mirar: número de filas y columnas, de dónde salieron los datos, tu métrica con su valor, la línea base, una decisión que tomaste y su alternativa, y un error que cometiste. Escríbelo en una ficha de media página.

#### Estimar sin datos
*"¿Cuántas sesiones de hemodiálisis se hacen al año en Colombia?"* Muestra el camino: *"Si unas 30.000 personas están en hemodiálisis, con 3 sesiones por semana y 52 semanas, son cerca de 4.7 millones. El dato que más pesa y menos conozco es el primero; lo buscaría en la Cuenta de Alto Costo."* Buscan la lógica, no el número.

#### Validar tu propia respuesta
Al terminar: *"¿Tiene sentido?, ¿qué me haría cambiar de opinión?"*. Decirlo en voz alta deja una excelente impresión.

### Errores comunes
- **Lanzarte a responder** sin una pregunta previa.
- **Diez métricas.** Una principal.
- **Olvidar el grupo de comparación.** Sin él no hay efecto.
- **Rendirte con "no sé".** Di qué sí sabes y cómo lo averiguarías.

### Ejercicios

**Ejercicio.** "Las reservas cayeron 20% esta semana. ¿Qué haces?"

**Solución.** Primero **verifico** que el dato sea real (carga incompleta, cambio de definición, festivo). Después separo: ¿toda la caída está en una sede, canal o tipo de usuario? Luego busco qué cambió en esa parte: precio, falla técnica, campaña que terminó. Propongo una prueba para confirmar.

**Ejercicio.** "¿Has usado Snowflake?" (y no lo has usado)

**Solución.** "No todavía. Es un almacén en la nube y he usado BigQuery, que trabaja con ideas parecidas: almacenamiento y cómputo separados y SQL estándar. Me tomaría pocos días adaptarme a sus diferencias."

**Ejercicio.** "Los ingresos de la unidad cayeron 15%". Usa el árbol: pacientes 200 → 198, sesiones por paciente 12 → 10.3, valor 340.000 → 340.000. ¿Dónde está el problema?

**Solución.** Pacientes: -1%. Valor: igual. **Sesiones por paciente: -14%.** Los pacientes siguen, pero asisten menos. Siguiente paso: ¿es en una sede o turno?, ¿hubo máquinas fuera de servicio, transporte, festivos? Y además del ingreso, hay un riesgo clínico que atender ya.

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

### Más a fondo
#### Tu ambiente, listo
| Qué | Cómo |
|---|---|
| Internet | cable si puedes; celular con datos de respaldo |
| Pantalla | comparte **una ventana**, no todo el escritorio |
| Letra | tamaño 16 o más |
| Ventanas | cierra correo, chats y pestañas personales |
| Papel y lápiz | para dibujar el problema |
| Editor | sin autocompletar con IA, salvo que lo permitan |

#### Ritmo
Empieza a hablar en los primeros 10 segundos. Silencios de hasta 10 segundos son normales. Si necesitas más, avisa: *"Voy a pensar esto un momento"*. Si escribes 3 minutos callado, el entrevistador se pierde.

#### Mirada y voz
Mira a la **cámara** cuando hablas y a la pantalla cuando escribes. Pon la ventana de la videollamada justo debajo de la cámara. Habla un poco más lento de lo que te sale.

#### Hoja de evaluación (0 a 2 cada una)
Repitió el problema. Preguntó. Dijo el plan. Funcionó. Revisó casos borde. Explicó la complejidad o los supuestos. Manejó bien un bloqueo. **10 o más de 14: listo.**

#### Cuando te dan una pista
Acéptala y dilo: *"Buena idea, así evito el segundo ciclo"*. Las pistas son parte de la prueba: miran si sabes trabajar con otra persona. Ignorarlas es peor que no saber.

#### Plan de mejora, de una cosa
Elige **el** punto más bajo y practica solo ese durante una semana. Vuelve a grabarte. Cambiar tres hábitos a la vez no funciona.

### Errores comunes
- **Pedir perdón cada minuto.** Corrige y sigue.
- **Decir "listo" sin probar.**
- **Quedarte en silencio cuando no sabes.**
- **Usar ayuda no permitida.** Se nota en los ojos y en la siguiente pregunta, y cierra la puerta para siempre.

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

**Ejercicio.** Problema de simulacro en Python (15 min, en voz alta): `inasistencias(s, dias)`: recibe `[(paciente, fecha)]` con fechas `date` y devuelve un diccionario con el mayor intervalo en días de cada paciente que haya superado `dias`.

**Solución.** 
```python
from datetime import date
def inasistencias(s, dias):
    r, o = {}, sorted(s)
    for (p1, f1), (p2, f2) in zip(o, o[1:]):
        d = (f2 - f1).days
        if p1 == p2 and d > dias:
            r[p1] = max(d, r.get(p1, 0))
    return r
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


## Examen de la semana 22

1. ¿Qué es lo primero que haces ante un problema de SQL en vivo?
   - a) Pedir más tiempo
   - b) Escribir SELECT
   - c) Repetirlo con tus palabras y preguntar por empates y nulos
   - d) Buscar la solución más corta

2. Quieres la primera sesión de cada paciente con `ROW_NUMBER`. ¿Dónde filtras `= 1`?
   - a) En el WHERE de la misma consulta
   - b) En el ORDER BY
   - c) En el HAVING
   - d) En una consulta externa o CTE

3. ¿Cuál es el equivalente de `LAG(x)` por grupo en pandas?
   - a) `df.x.diff()`
   - b) `df.groupby("g").x.shift(1)`
   - c) `df.groupby("g").first()`
   - d) `df.x.rolling(1)`

4. ¿Qué está mal en `df[df.a > 1]["b"] = 0`?
   - a) Faltan paréntesis
   - b) Cambia una copia; hay que usar `df.loc[df.a > 1, "b"] = 0`
   - c) Nada
   - d) Debe ser `==`

5. ¿Qué es la retención de una cohorte en el mes 3?
   - a) Los usuarios nuevos del mes 3
   - b) Las ventas del mes 3
   - c) Los que abandonaron
   - d) El porcentaje del grupo inicial que sigue activo tres meses después

6. ¿Qué filtro permite usar un índice en `fecha`?
   - a) `YEAR(fecha) = 2026`
   - b) `fecha LIKE '%2026%'`
   - c) `TO_CHAR(fecha, 'YYYY') = '2026'`
   - d) `fecha >= '2026-01-01' AND fecha < '2027-01-01'`

7. `if x in lista` dentro de un ciclo es O(n²). ¿Cómo lo mejoras?
   - a) Ordenando la lista de mayor a menor
   - b) Con try y except
   - c) Con dos ciclos
   - d) Convirtiendo la lista en un conjunto

8. ¿Cuál es la forma más rápida de restar dos columnas en pandas?
   - a) Un ciclo for
   - b) `iterrows()`
   - c) `df.a - df.b`
   - d) `df.apply(lambda r: r.a - r.b, axis=1)`

9. Los ingresos cayeron 15%. ¿Qué haces primero?
   - a) Preguntar de quién es la culpa
   - b) Entrenar un modelo de predicción
   - c) Verificar el dato y abrirlo en sus componentes
   - d) Proponer un descuento

10. Te dan una pista durante la entrevista. ¿Qué haces?
   - a) Digo que ya lo sabía
   - b) Borro todo
   - c) La ignoro para mostrar independencia
   - d) La tomo y explico por qué ayuda

**Respuestas**

- 1c: Muestra cómo piensas y evita resolver otra cosa.
- 2d: Las ventanas se calculan después del WHERE.
- 3b: `diff` da la diferencia ya calculada, y sin grupo.
- 4b: Es la asignación encadenada.
- 5d: El 100% es el tamaño del grupo en el mes 0.
- 6d: Una función sobre la columna impide usar el índice.
- 7d: Buscar en un conjunto es O(1).
- 8c: `apply` con axis=1 es un ciclo escondido.
- 9c: Pacientes, sesiones por paciente y valor: uno de los tres lo explica.
- 10d: Miran si sabes trabajar con otra persona.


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

### Más a fondo
#### Encontrar tus historias: 8 preguntas
Contesta cada una con una situación real, en una línea:
1. ¿Cuándo tuve que decidir rápido con poca información?
2. ¿Qué error cometí y qué cambié después?
3. ¿A quién le enseñé algo difícil?
4. ¿Cuándo no estuve de acuerdo y cómo terminó?
5. ¿Qué mejoré sin que me lo pidieran?
6. ¿Qué aprendí solo y cómo?
7. ¿Cuándo tuve demasiadas cosas para el mismo día?
8. ¿De qué trabajo estoy más orgulloso?

Ya tienes 8 historias en borrador. Con 5 buenas cubres casi cualquier entrevista.

#### Reparto del tiempo
| Parte | Segundos |
|---|---|
| Situación | 15 a 20 |
| Tarea | 10 |
| **Acción** | 50 a 60 |
| Resultado y aprendizaje | 20 a 25 |

Si la situación pasa de 30 segundos, ya perdiste a quien escucha.

#### Cuantificar sin inventar
No siempre hay porcentaje. También sirven: cuántas personas, cuántas veces por semana, cuánto tardaba antes y después, si lo siguen usando, qué dijo el jefe. *"El equipo lo sigue usando"* es un gran resultado.

#### La pregunta del error
Es la que más temen, y la que más confianza da. Estructura: error **real** (no "soy perfeccionista"), cómo lo detecté, qué hice **ese día** y qué cambié para que no se repita. En salud: cuenta algo sin daño a pacientes y sin datos que identifiquen a nadie.

### Errores comunes
- **"Hicimos".** Di qué hiciste **tú** y reconoce al equipo una vez.
- **Una historia para todo.** Prepara cinco.
- **Culpar a otros.**
- **Terminar sin decir qué aprendiste.**

### Ejercicios

**Ejercicio.** ¿Qué falla? *"Teníamos un problema con los datos, trabajamos muy duro en equipo y al final salió bien."*

**Solución.** No hay situación concreta, no se sabe qué hizo la persona y el resultado no dice nada. Falta S, T, A y R.

**Ejercicio.** Transforma este resultado: "quedó mejor".

**Solución.** Con algo comprobable: "pasó de revisarse una vez al mes a revisarse cada semana", o "el equipo lo siguió usando". Si no tienes número, describe el cambio. No lo inventes.

**Ejercicio.** Clasifica cada frase en S, T, A o R: (a) "Hice una lista para revisar los datos antes de analizarlos"; (b) "En el máster recibimos una base con fechas en tres formatos"; (c) "Desde entonces no volvimos a tener ese error"; (d) "Me tocaba entregar el análisis el viernes".

**Solución.** (a) Acción. (b) Situación. (c) Resultado. (d) Tarea.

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

### Más a fondo
#### Ficha de proyecto para memorizar
| | Tu respuesta |
|---|---|
| Problema, en una frase | |
| Datos: origen, filas, columnas | |
| Mi parte exacta | |
| Método y la alternativa que descarté | |
| Resultado con su número | |
| Lo que salió mal | |
| Qué haría distinto | |

Una página por proyecto. La repasas 10 minutos antes de cada entrevista.

#### Una historia con conflicto
Plana: *"Hice un modelo que clasifica cáncer con 95%"*. Con conflicto: *"El modelo daba 99%. Sospeché, y encontré que elegía los genes antes de separar los datos. Al corregirlo bajó a 95%, y aprendí a desconfiar de los números demasiado buenos."* Usa la segunda **solo si te pasó**.

#### Tres niveles de profundidad, con señales
Empieza siempre por 30 segundos y **detente**. Si preguntan "¿cómo lo hiciste?", pasas a 2 minutos. Si preguntan por un parámetro, a 10. El entrevistador elige la profundidad, no tú.

#### Preguntas que van más a fondo
- ¿Cómo sabes que el resultado es correcto?
- ¿Qué pasaría con 100 veces más datos?
- ¿Qué supuesto te preocupa más?
- Si te doy una semana más, ¿qué haces primero?

Contéstalas por escrito una vez para cada proyecto.

### Errores comunes
- **Empezar por las herramientas.** "Usé Python, pandas y…". Empieza por el problema.
- **Atribuirte lo de tu compañero.** Lo descubren con una pregunta.
- **Hablar 6 minutos sin pausa.** Pregunta: "¿Quiere que entre en el detalle técnico?"
- **No recordar un número central.**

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

### Más a fondo
#### Más analogías para tu perfil
| Término | Explicación |
|---|---|
| Base de datos relacional | archivadores que se conectan por el número de cédula |
| Regresión | la mejor línea que resume cómo una cosa cambia con otra |
| Valor p | qué tan raro sería ver esto si no pasara nada |
| Sobreajuste | memorizar el examen del año pasado |
| Expresión diferencial | comparar qué recetas cocinan dos cocinas distintas |
| Variante genética | una letra distinta en el manual de instrucciones |
| API | un mesero: le pides algo y te lo trae, sin entrar a la cocina |
| ETL | recoger, lavar y guardar en su lugar |
| PCA | la mejor foto de un objeto con muchas caras |

#### Regla de las tres capas
1. **Para qué sirve** (una frase, sin términos). 2. **Cómo funciona** (una analogía). 3. **El nombre técnico** (si preguntan).

La mayoría lo hace al revés y pierde a la persona en la primera frase.

#### Leer a quien escucha
Mira tus notas, sonríe sin preguntar o dice "ajá, ajá": baja un nivel. Pregunta detalles: sube uno. Ante la duda: *"¿Le cuento más de la parte técnica o del resultado?"*

#### Tu ventaja, dicha en concreto
No: *"Soy enfermero, pero estudié datos"*. Sí: *"Cuando veo un Kt/V de 0.4 sé que es un error de registro y no un paciente grave. Un analista sin experiencia clínica lo dejaría en el promedio."* Un ejemplo concreto convence más que diez adjetivos.

### Errores comunes
- **La palabra "pero" al presentarte.** "Soy enfermero, **pero**…" suena a disculpa. Usa "**y**".
- **Traducir un término difícil con otro difícil.**
- **Analogías que se alargan** más que la explicación.
- **Hablar con condescendencia.** Claro no es infantil.

### Ejercicios

**Ejercicio.** Explica "validación cruzada" a tu mamá.

**Solución.** "Es como preparar un examen con varios simulacros distintos en vez de uno. Si te va bien en todos, es porque aprendiste, y no porque te tocaron justo las preguntas que sabías."

**Ejercicio.** "¿Por qué dejas la enfermería?" Responde sin que suene a escape.

**Solución.** "No la dejo atrás: la llevo a otro lugar. Sigo trabajando por los pacientes, ahora desde los datos, donde una mejora puede ayudar a miles a la vez."

**Ejercicio.** Aplica las tres capas a "pipeline en Nextflow".

**Solución.** (1) "Hace que un análisis genético que tomaba días de trabajo manual se ejecute con una sola orden y siempre igual." (2) "Es como una línea de ensamblaje: cada estación hace un paso y pasa el resultado a la siguiente; si una falla, no hay que empezar de cero." (3) "Se hace con una herramienta llamada Nextflow."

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

### Más a fondo
#### "Háblame de ti" en 4 frases
Presente, pasado, prueba y futuro:
> "Soy enfermero y bioinformático. Llevo varios años en hemodiálisis, donde aprendí a decidir con datos y bajo presión. En el último año construí [proyecto], que [resultado]. Busco un equipo donde pueda aplicar las dos cosas, y por eso me interesó [algo de ellos]."

Entre 45 y 60 segundos. **No** es tu hoja de vida leída.

#### Preguntas difíciles y qué hay detrás
| Preguntan | Quieren saber | Responde |
|---|---|---|
| ¿Por qué no tienes experiencia en datos? | si te justificas | con lo que sí hiciste: proyectos publicados |
| ¿Cuál es tu debilidad? | si te conoces | una real y qué haces con ella |
| ¿Por qué esta empresa? | si investigaste | algo específico de ellos |
| ¿Dónde te ves en 3 años? | si te vas a ir pronto | crecer en el área, sin prometer |
| ¿Tienes otras ofertas? | qué tan rápido deben moverse | la verdad, sin detalles |

#### La conversación del salario
1. **Si preguntan primero**: devuelve la pregunta una vez. *"¿Qué rango tienen para el cargo?"*
2. **Si insisten**: da tu rango. El punto más bajo debe ser un número que **sí** aceptarías.
3. **Si ofrecen menos**: *"Me interesa mucho el cargo. ¿Hay margen para acercarnos a X? También me sirve revisarlo a los seis meses."*
4. **Nunca** contestes en caliente: *"Gracias. ¿Puedo confirmarles mañana?"*

#### Lo que no deberían preguntarte
Embarazo, religión, política, estado civil. Puedes responder con calma: *"Eso no afecta mi trabajo en el cargo. ¿Hay algún requisito de horario que deba conocer?"*

#### Los nervios se manejan, no se eliminan
Antes: 4 respiraciones con la salida del aire más larga que la entrada. Durante: baja la velocidad en la primera respuesta, porque ahí se acelera todo el mundo. Una pausa de 3 segundos antes de contestar se ve como seguridad. Si la voz tiembla, dilo con naturalidad: *"Me hace ilusión este cargo, denme un segundo"*.

### Errores comunes
- **"No tengo preguntas".** Suena a falta de interés. Lleva tres.
- **Preguntar por vacaciones en el primer minuto.**
- **Hablar mal de tu trabajo actual.**
- **Dar un número muy bajo por miedo.** Después cuesta subirlo.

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

### Más a fondo
#### Editar como un cirujano
| Quita | Ejemplo |
|---|---|
| Muletillas | "básicamente", "como que", "o sea" |
| Dudas | "creo que tal vez podría ser" |
| Rodeos | "lo que pasó fue que" |
| Detalles que nadie preguntó | el nombre del archivo, la versión |
| Repeticiones | decir el resultado dos veces |

Transcribe tu grabación con la función de dictado de tu celular o de Word. Leer lo que dijiste es la forma más rápida de verlo.

#### Reforzar el final
Flojo: *"…y pues salió bien"*. Fuerte: *"El informe pasó de hacerse una vez al mes a estar disponible cada lunes. Desde entonces reviso los datos antes de analizarlos, siempre."* Resultado más hábito nuevo.

#### Matriz de competencias
| Historia | Presión | Error | Equipo | Iniciativa | Aprender | Comunicar |
|---|---|---|---|---|---|---|
| 1 | X | | X | | | |
| 2 | | X | | | X | |
| … | | | | | | |

Cada columna debe tener al menos una X. Si una queda vacía, ahí te falta una historia.

#### Dos versiones de cada una
Larga (2 minutos) y corta (40 segundos). Muchas entrevistas por teléfono solo dan tiempo para la corta.

### Errores comunes
- **Pulir tanto que suena a guion.**
- **Cambiar los hechos para que quede mejor.** Nunca.
- **Dejar la historia sin fecha ni lugar.** "Una vez, en algún momento" no convence.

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

### Más a fondo
#### Preguntas de seguimiento que te sacan del guion
*"¿Y si no hubiera funcionado?"*, *"¿Qué dijo la otra persona?"*, *"¿Por qué no pediste ayuda antes?"*, *"¿Qué harías hoy?"*. No se preparan de memoria: se responden porque la historia es **tuya**. Esa es la mejor razón para no inventar.

#### Tres formas de ganar tiempo
1. Repetir la pregunta: *"¿Una vez que no cumplí un plazo?"*. 2. Decirlo: *"Buena pregunta, déjeme pensar un momento"*. 3. Tomar agua.

Cinco segundos de silencio se sienten eternos solo para ti.

#### Si te quedas en blanco
Usa la estructura como barandal: *"La situación era…"*. La primera palabra trae las demás.

#### Semana previa a una entrevista
| Día | Qué |
|---|---|
| -5 | leer la oferta y la empresa; elegir 3 historias |
| -4 | repasar fichas de proyecto |
| -3 | simulacro técnico de 45 minutos |
| -2 | simulacro de comportamiento, con otra persona |
| -1 | probar equipo, preparar ropa y preguntas; **dormir** |
| 0 | repasar solo la ficha; respirar |

#### Después: 10 minutos que valen oro
Anota qué preguntaron, qué respondiste mal y qué no sabías. Ese archivo, después de 5 entrevistas, es tu mejor material de estudio: las preguntas **se repiten**.

### Errores comunes
- **Estudiar hasta las 2 a. m. el día anterior.**
- **Estrenar micrófono o programa** ese día.
- **Leer respuestas en la pantalla.** Los ojos te delatan.
- **Analizar durante días una respuesta que no gustó.** Anota y sigue.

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


## Examen de la semana 23

1. ¿Qué parte de una historia STAR debe durar más?
   - a) La tarea
   - b) La acción
   - c) El resultado
   - d) La situación

2. No tienes un porcentaje para tu resultado. ¿Qué haces?
   - a) Invento uno razonable
   - b) Quito el resultado
   - c) Describo un cambio comprobable, como "el equipo lo sigue usando"
   - d) Digo que no sé

3. Te piden hablar de tu proyecto. ¿Cómo empiezas?
   - a) Con la lista de herramientas
   - b) Con 10 minutos de detalle
   - c) Con el código en pantalla
   - d) Con el problema, en 30 segundos, y espero la siguiente pregunta

4. ¿Qué valoran más de un proyecto?
   - a) Que todo saliera perfecto
   - b) La cantidad de librerías
   - c) El número de líneas
   - d) Qué salió mal y cómo lo resolviste

5. Hablas con recursos humanos. ¿Qué dices primero?
   - a) Para qué sirve lo que hiciste
   - b) El nombre del algoritmo
   - c) La versión de Python
   - d) La fórmula

6. ¿Cuál presentación es mejor?
   - a) "Solo soy enfermero, todavía aprendo"
   - b) "Ya no soy enfermero"
   - c) "Soy enfermero, pero estudié datos"
   - d) "Soy enfermero y bioinformático"

7. Te preguntan el salario y no conoces el rango. ¿Qué haces?
   - a) Digo el más bajo posible
   - b) Digo que me da igual
   - c) Me niego a responder
   - d) Pregunto qué rango manejan y, si insisten, doy el mío

8. "¿Tienes preguntas para nosotros?"
   - a) No, todo quedó claro
   - b) ¿Ya me contrataron?
   - c) Sí: ¿cómo se ve un buen trabajo a los 3 meses?
   - d) ¿Cuándo salgo a vacaciones?

9. ¿Qué historia **no** conviene para "un desacuerdo"?
   - a) Una donde buscaron datos juntos
   - b) Una donde hablas mal de tu jefe
   - c) Una donde cambiaste de opinión
   - d) Una que terminó en un punto medio

10. Te quedas en blanco. ¿Qué ayuda más?
   - a) Hablar sin parar
   - b) Cambiar de tema
   - c) Terminar la llamada
   - d) Decir "déjeme pensar un momento" y volver a la estructura

**Respuestas**

- 1b: Quieren saber qué hiciste tú, paso a paso.
- 2c: Un número inventado se cae con la siguiente pregunta.
- 3d: El entrevistador elige la profundidad.
- 4d: Es lo que distingue a quien lo hizo de quien lo copió.
- 5a: Para qué, analogía y, si preguntan, el término técnico.
- 6d: La "y" suma; el "pero" se disculpa.
- 7d: El punto más bajo de tu rango debe ser uno que aceptarías.
- 8c: Preguntar muestra interés y te ayuda a decidir.
- 9b: Miran cómo trabajas con otros, no quién tenía razón.
- 10d: Una pausa corta es normal.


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

### Más a fondo
#### Fórmula de un punto del CV
**Verbo + qué hiciste + con qué + resultado.**

| Débil | Fuerte |
|---|---|
| Responsable de informes | Reduje a un clic un informe mensual que se armaba a mano, con Power Query |
| Manejo de bases de datos | Escribí más de 50 consultas SQL para analizar 244 sesiones simuladas de diálisis |
| Proyecto de RNA-seq | Construí un pipeline en Nextflow que procesa 6 muestras con un comando y versiones fijas |

Verbos: *automaticé, diseñé, analicé, reduje, construí, integré, documenté, coordiné, capacité*. Evita *apoyé, participé, colaboré* si puedes decir algo más preciso.

#### Orden de las secciones para tu caso
1. Nombre, ciudad, teléfono, correo, LinkedIn y portafolio.
2. Resumen de 3 líneas.
3. **Habilidades**, en grupos: Lenguajes, Bioinformática, Visualización, Herramientas.
4. **Proyectos** (3): son tu experiencia en datos. Van **antes** que la clínica si el cargo es técnico.
5. Experiencia laboral.
6. Educación y certificaciones.

#### Qué no va
Foto (salvo que la pidan), cédula, estado civil, dirección completa, referencias, "manejo de Office", "trabajo en equipo" suelto, y la palabra *Curriculum Vitae* de título.

#### Adaptar en 10 minutos
Copia la oferta. Subraya 8 palabras que se repiten. ¿Están en tu CV, **si son ciertas**? Reordena habilidades, cambia el resumen y el primer proyecto. Guarda como `Apellido_Cargo_Empresa.pdf`.

#### ¿Qué tan bien coincide?
```python
import re
oferta = "Analista de datos con SQL, Power BI y Python. Deseable: Excel avanzado, sector salud, DAX e indicadores."
cv = "Enfermero y analista. SQL, Python, R. Tableros en Power BI con DAX. Experiencia en salud y hemodiálisis."
claves = ["sql", "power bi", "python", "excel", "salud", "dax", "indicadores"]
esta = lambda t, k: re.search(rf"\b{re.escape(k)}\b", t.lower())
faltan = [k for k in claves if esta(oferta, k) and not esta(cv, k)]
print("Coinciden", len(claves) - len(faltan), "de", len(claves), "| faltan:", faltan)
```
Si lo que falta lo sabes hacer, agrégalo. Si no, no lo pongas.

### Errores comunes
- **Dos columnas, iconos y barras** en un CV para portales de empleo. El programa lee mal.
- **Un solo CV para todo.**
- **Errores de ortografía.** Pide a otra persona que lo lea.
- **Correo poco serio** o enlaces rotos.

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

### Más a fondo
#### Cómo busca un reclutador
Escribe cargo, habilidades y ciudad. LinkedIn ordena por coincidencias en el **titular**, los cargos y las aptitudes. Si buscan "analista de datos" y tu titular dice "Apasionado por la ciencia", no existes.

#### "Acerca de", con plantilla
> [Línea 1: qué haces y para quién.] [Línea 2: lo que te distingue, con un ejemplo.]
>
> En los últimos meses construí: · [proyecto 1, resultado] · [proyecto 2, resultado] · [proyecto 3, resultado]
>
> Trabajo con: SQL, Python, R, Power BI, Nextflow, Docker.
>
> Busco: [cargo], en [sector]. Me puedes escribir por aquí o ver mis proyectos en [enlace].

Primera persona y frases cortas. Unas 150 palabras.

#### Destacados
Es la sección visual arriba del perfil. Tres elementos: tu portafolio, tu mejor repositorio y tu muestra de trabajo. Mucha gente la deja vacía.

#### Recomendaciones: cómo pedirlas
> Hola, [nombre]. Estoy buscando mi primer cargo en datos. ¿Me escribirías una recomendación corta? Me serviría que contaras cómo trabajamos en [situación concreta]. Si quieres, te envío un borrador para que lo ajustes.

Ofrecer el borrador duplica las respuestas. Recomienda tú primero a la otra persona.

#### 15 minutos por semana
Lunes: 2 comentarios útiles en publicaciones de tu área. Miércoles: conectar con 3 personas, con nota. Viernes: algo que aprendiste, en 5 líneas. La constancia pesa más que una publicación viral.

### Errores comunes
- **Titular "En búsqueda de oportunidades".** Ocupa el espacio de tus palabras clave.
- **Fechas distintas a las del CV.**
- **Foto con otras personas** o muy lejos.
- **50 aptitudes al azar.** Fija las 3 mejores.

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

### Más a fondo
#### Mira tu página como un desconocido
Ábrela en el celular y cuenta 10 segundos. Escribe en un papel: quién es, qué hace, cómo le escribo. Si falta una de las tres, ese es el cambio de hoy.

#### Una tarjeta, desarmada
> **Alerta de Kt/V bajo**
> Las sesiones con dosis baja se detectan tarde. Este prototipo las señala el mismo día.
> *Detecta 82% en datos simulados.*
> Código · Demostración
> Python, FastAPI, Docker

Problema, resultado, enlaces, herramientas. En ese orden.

#### Peso de las imágenes
```python
from PIL import Image
im = Image.open("captura.png").convert("RGB")
im.thumbnail((1200, 1200))                 # nunca más ancha de lo que se muestra
im.save("captura.webp", quality=80)
```
Una captura de 3 MB queda cerca de 120 KB. En un celular con datos es la diferencia entre 1 y 10 segundos.

#### Revisar con una herramienta
En Chrome: F12, pestaña **Lighthouse**, *Mobile*, *Analyze*. Busca más de 90 en Rendimiento y en Accesibilidad. Te dice exactamente qué corregir.

#### Accesibilidad en 4 puntos
Texto alternativo en imágenes (`alt`), contraste suficiente, botones de al menos 44 píxeles, y que se pueda recorrer con la tecla Tab. En salud lo valoran mucho.

#### Enlaces rotos
```bash
curl -s https://tu-usuario.github.io | grep -oE 'href="https?://[^"]+"' | cut -d'"' -f2 | sort -u |
while read u; do echo "$(curl -s -o /dev/null -w '%{http_code}' -L "$u") $u"; done
```
Todo lo que no sea 200 se revisa. (LinkedIn responde 999 a los programas: es normal, compruébalo a mano.)

### Errores comunes
- **Sección "En construcción".** Quítala hasta que exista.
- **12 proyectos iguales de grandes.** Nadie sabe por dónde empezar.
- **Texto gris claro sobre blanco.**
- **Correo solo como imagen.** No se puede tocar.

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

### Más a fondo
#### Orden para arreglar 6 repositorios en una tarde
1. **Primera línea** de los 6 (15 minutos). 2. **Una imagen** en cada uno (45). 3. **Descripción y topics** (10). 4. **Borrar basura** (20). 5. **Probar las instrucciones** de los 2 mejores (30).

El orden importa: lo primero da el 80% del efecto.

#### Basura que no debe estar
`.ipynb_checkpoints/`, `__pycache__/`, `.DS_Store`, `Untitled1.ipynb`, `venv/`, `*.RData`, archivos `copia_final2`. Para sacarlos sin borrarlos de tu equipo: `git rm -r --cached venv` y agrégalos al `.gitignore`.

#### Insignias que sí informan
```markdown
![Pruebas](https://github.com/usuario/repo/actions/workflows/pruebas.yml/badge.svg)
![Licencia](https://img.shields.io/badge/licencia-MIT-blue)
```
La primera dice "esto se prueba solo". Diez insignias de lenguajes no dicen nada.

#### Notebooks que se pueden leer
Ejecuta *Reiniciar y ejecutar todo* antes de subir. Quita celdas de prueba. Un título en cada sección y una conclusión después de cada gráfico. GitHub a veces no muestra notebooks pesados: agrega el enlace de nbviewer o de Colab.

#### Encontrar lo que pesa
```bash
git rev-list --objects --all | git cat-file --batch-check='%(objectsize) %(rest)' | sort -rn | head
```

### Errores comunes
- **Traducir a medias**: README en un idioma y código comentado en otro.
- **Fijar un fork** sin cambios tuyos.
- **Hacer 200 commits falsos** para llenar el calendario verde. Se nota.
- **Hacer privado un repositorio enlazado en tu CV.** El enlace dará 404.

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

### Más a fondo
#### Preguntas distintas para cada persona
| A quién | Pregunta |
|---|---|
| Técnico | ¿Qué decisión no te convenció? ¿Me entrevistarías con esto? |
| Recursos humanos | ¿Qué cargo crees que busco? ¿Qué te haría descartarme? |
| Ajeno al tema | ¿Qué crees que hago? ¿Qué palabra no entendiste? |

#### Dónde pedir a desconocidos
Comunidades de datos y bioinformática en Discord, Slack o Telegram; grupos de exalumnos de tu máster; comentarios en LinkedIn de personas que publican sobre portafolios. Antes de pedir, comenta el trabajo de otros dos. Funciona mucho mejor.

#### Ordenar las opiniones
| Opinión | ¿Cuántos? | ¿Cambia algo importante? | Decisión |
|---|---|---|---|
| "No entendí qué cargo buscas" | 3 | sí | hoy |
| "Usaría otro color" | 1 | no | no |
| "El segundo proyecto no abre" | 1 | sí | hoy |

Un error real se corrige aunque lo diga una sola persona. Un gusto, no.

#### Agradecer con resultado
Escríbele a cada quien qué cambiaste gracias a su comentario. Es raro, se recuerda, y es la mejor forma de que alguien te recomiende después.

### Errores comunes
- **Pedir "una revisión completa".** Pide 5 minutos y dos preguntas.
- **Contestar cada crítica.**
- **Cambiar todo por una sola opinión fuerte.**
- **Esperar respuesta de todos.** Escribe a 5 para tener 3.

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

### Más a fondo
#### Ensayo general
Elige una oferta real y aplica **con cronómetro**: leer (3 minutos), elegir CV (1), adaptar (6), formulario (4), registrar (1). Si pasa de 15, anota dónde se fue el tiempo: casi siempre es un dato que no tenías a mano.

#### `respuestas.md`, con lo que de verdad preguntan
- Presentación de 3 líneas y de 100 palabras.
- ¿Por qué quieres este cargo? (con un espacio para algo de la empresa)
- Describe un proyecto relevante.
- Años de experiencia por herramienta: di la verdad, "1 año en proyectos propios".
- Aspiración salarial, según tipo de contrato.
- Disponibilidad para empezar.
- Nivel de inglés.
- Enlaces.

#### Lista de verificación previa
| | Sí |
|---|---|
| El PDF abre y se puede copiar su texto | |
| El nombre del archivo lleva tu apellido y el cargo | |
| Las 4 redes cuentan lo mismo | |
| Todos los enlaces abren en incógnito | |
| El buzón de voz y el correo suenan profesionales | |
| Tengo 2 referencias avisadas | |

#### Referencias
Pide permiso **antes** y cuéntales a qué cargos aplicas. Una referencia sorprendida contesta mal, aunque te aprecie.

### Errores comunes
- **Esperar a que todo esté perfecto.** Con esto ya puedes empezar mañana.
- **Guardar contraseñas en `respuestas.md`.**
- **Aplicar sin registrar.** En dos semanas no sabrás a quién respondes.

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


## Examen de la semana 24

1. ¿Cuál punto de CV es mejor?
   - a) Conocimientos de Nextflow
   - b) Apasionado por los datos
   - c) Construí un pipeline en Nextflow que procesa 6 muestras con un comando
   - d) Responsable de análisis

2. ¿Cómo compruebas si un programa lee bien tu CV?
   - a) Lo abro en el celular
   - b) Copio el texto del PDF y lo pego en el Bloc de notas
   - c) Pregunto a la empresa
   - d) Lo imprimo

3. ¿Qué debe tener tu titular de LinkedIn?
   - a) "En búsqueda de oportunidades"
   - b) Una frase motivacional
   - c) El cargo que buscas, habilidades y lo que te distingue
   - d) Tu universidad

4. ¿Cuántos proyectos conviene mostrar en el portafolio?
   - a) Todos
   - b) 15 o más
   - c) De 4 a 6, con el mejor primero
   - d) Uno

5. ¿Qué va primero en la tarjeta de un proyecto?
   - a) La lista de librerías
   - b) La fecha
   - c) El número de líneas
   - d) El problema y el resultado

6. Subiste `venv/` a GitHub. ¿Cómo lo sacas sin borrarlo de tu equipo?
   - a) `rm -rf venv`
   - b) No se puede
   - c) Borrar el repositorio
   - d) `git rm -r --cached venv` y agregarlo a .gitignore

7. ¿Qué insignia aporta información?
   - a) El contador de visitas
   - b) Diez logos de lenguajes
   - c) La de pruebas automáticas que pasan
   - d) La fecha de hoy

8. Una sola persona dice que un enlace no abre. ¿Qué haces?
   - a) Le explico cómo abrirlo
   - b) Lo ignoro
   - c) Lo corrijo hoy
   - d) Espero a que lo digan 2 más

9. ¿Qué haces antes de poner a alguien como referencia?
   - a) Avisarle después
   - b) Escribir la referencia por esa persona
   - c) Nada
   - d) Pedirle permiso y contarle a qué cargos aplico

**Respuestas**

- 1c: Verbo, qué, con qué y resultado.
- 2b: Si sale desordenado, así lo lee el filtro.
- 3c: Los reclutadores buscan por palabras clave.
- 4c: Los débiles restan.
- 5d: Las herramientas van al final y pequeñas.
- 6d: `--cached` lo quita solo del control de versiones.
- 7c: Dice que el proyecto se prueba solo.
- 8c: Un error real no es cuestión de gusto.
- 9d: Una referencia preparada habla mucho mejor de ti.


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

### Más a fondo
#### Leer una oferta en 2 minutos
1. **Funciones**: ¿qué haría un martes cualquiera? 2. **Indispensable**: ¿cumplo al menos 6 de 10? 3. **Descarte**: ciudad, horario, idioma, tarjeta profesional. 4. **Pistas**: qué herramienta aparece primero y cuál se repite.

| Coincidencia | Qué haces |
|---|---|
| 80% o más | aplicación cuidada y mensaje |
| 60 a 80% | aplicación normal |
| menos de 60% | solo si te ilusiona mucho |

#### Nombres de cargos que te sirven
En salud: analista de información, analista de calidad del dato, profesional de epidemiología (analítica), gestor de datos clínicos, analista RIPS. En bioinformática: asistente de investigación, analista genómico, soporte de aplicaciones de laboratorio. En datos: analista junior, analista BI, analista de reportes, trainee.

#### Tu semana de búsqueda
Lunes y jueves en la mañana suelen salir más vacantes nuevas. Aplica en las primeras **48 horas**: después de 200 hojas de vida, pocos siguen leyendo.

#### Protégete
Una empresa real **nunca** cobra por contratarte, no pide la clave de tu banco ni hace la entrevista solo por WhatsApp. Busca el NIT en el RUES (`rues.org.co`) y compara el dominio del correo con la página oficial.

### Errores comunes
- **80 aplicaciones idénticas en una noche.**
- **Descartarte tú mismo** antes de que lo haga la empresa.
- **No guardar la oferta.** La borran y luego no sabes para qué te entrevistan. Guárdala en PDF.
- **Mentir en los años de experiencia** del formulario.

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

### Más a fondo
#### Encontrar a la persona correcta
En LinkedIn: página de la empresa, pestaña **Personas**, y busca "datos", "talento", "selección" o "bioinformática". Mejor alguien del **equipo** que el gerente general.

#### Tres momentos para escribir
| Cuándo | Qué dices |
|---|---|
| El mismo día que aplicas | "Apliqué hoy, y además…" |
| Sin vacante abierta | "Sigo su trabajo en X; si abren algo…" |
| Una semana después | un dato **nuevo**, no "¿vieron mi mensaje?" |

#### La nota de conexión, 300 caracteres
> Hola, [nombre]. Vi su charla sobre [tema]. Trabajo en hemodiálisis y analizo datos con R y SQL. Me gustaría seguir su trabajo.

Sin pedir nada. El favor viene después, si hay conversación.

#### Carta de presentación: cuándo sí
Si la piden, si cambias de área (**tu caso**) o si es una institución de investigación. Media página: por qué ellos, qué aportas con una prueba, y por qué tu cambio de enfermería a datos **suma**. No repitas el CV.

#### Prueba rápida de un mensaje
Cambia el nombre de la empresa por el de su competencia. Si el mensaje sigue teniendo sentido, es genérico: reescríbelo.

### Errores comunes
- **Mensajes de 20 líneas.** Nadie los lee en el celular.
- **Adular**: "su prestigiosa empresa líder".
- **Escribir a 5 personas de la misma empresa** el mismo texto. Se lo cuentan.
- **Adjuntar el CV sin que lo pidan** en el primer mensaje. Pon el enlace.

### Ejercicios

**Ejercicio.** ¿Qué falla? *"Hola, vi la vacante y me interesa mucho. Soy muy responsable y aprendo rápido. Quedo atento."*

**Solución.** Sirve para cualquier empresa: no dice qué te conecta con ellos, no da pruebas y no pregunta nada. "Responsable" lo dicen todos.

**Ejercicio.** Mejora este mensaje de seguimiento: "Hola, ¿ya revisaron mi hoja de vida? Quedo atento."

**Solución.** "Hola, [nombre]. Hace una semana apliqué a Analista de Datos. Desde entonces publiqué un tablero de indicadores de diálisis que se parece a lo que describe la vacante: [enlace]. ¿Siguen en revisión de candidatos?" Trae algo nuevo y una pregunta fácil.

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

### Más a fondo
#### Investigar una empresa: qué buscar y dónde
| Busca | Dónde |
|---|---|
| Qué hace y para quién | su página, "Quiénes somos" |
| Tamaño y años | LinkedIn, RUES |
| Herramientas | sus otras vacantes |
| Cómo es trabajar ahí | Glassdoor, Computrabajo, un empleado actual |
| Noticias | buscador, últimos 6 meses |
| En salud | habilitación en REPS, acreditación, Supersalud |

Llega con **una** observación propia: *"Vi que abrieron una sede en Sincelejo; imagino que integrar los datos de las dos es un reto"*.

#### Contestar a un reclutador
Mismo día, corto y con opciones: *"Gracias por escribir. Sí me interesa. Puedo martes de 2 a 5 o jueves en la mañana. ¿Me compartes el rango salarial y si es presencial?"* Preguntar esas dos cosas temprano le ahorra tiempo a todos.

#### Aspiración salarial por escrito
1. Si el campo lo permite: "A convenir, según el paquete total". 2. Si exige un número, pon tu **meta**, no tu mínimo. 3. Aclara el tipo de contrato si hay espacio.

#### Una prueba técnica llega en mal momento
Contesta el mismo día y propón una fecha **exacta**. Pregunta: ¿cuánto tiempo esperan que le dedique?, ¿puedo usar cualquier herramienta?, ¿cómo prefieren recibirla? Tres preguntas muestran orden.

#### Pruebas que huelen mal
Te piden resolver un problema **real** de la empresa, con sus datos y muchas horas. Propón una versión reducida: *"Puedo desarrollar el enfoque y una parte en 3 horas"*. Si se molestan, ya aprendiste algo de ellos.

### Errores comunes
- **Contestar a los 4 días.**
- **Aceptar una entrevista en medio de tu turno.** Propón otra hora.
- **Entregar la prueba sin explicación.** Media página de contexto.
- **Decir que usaste una herramienta que no usaste.**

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

### Más a fondo
#### Del texto de la oferta a las preguntas que te harán
| La oferta dice | Te preguntarán | Prepara |
|---|---|---|
| "consultas complejas en SQL" | un ejercicio con ventanas o CTE | semanas 2 y 22 |
| "tableros en Power BI" | diferencia entre medida y columna | semana 5 |
| "automatización de reportes" | cómo lo harías | Power Query, Python, programación de tareas |
| "manejo de grandes volúmenes" | qué haces si no cabe en memoria | semana 22 |
| "trabajo con áreas no técnicas" | una historia | explicar sin tecnicismos |

Escribe las 10 preguntas más probables y contesta cada una en 3 líneas. Suelen salir 6.

#### Tus tres preguntas, por tema
**Trabajo**: ¿qué quisieran tener resuelto en 3 meses? **Datos**: ¿de dónde vienen y quién los mantiene? **Equipo**: ¿cómo se reparte el trabajo?

Las respuestas también te sirven a ti. Si nadie sabe qué haría la persona contratada, es una señal.

#### El día
Entra 5 minutos antes. Ten a la vista: la oferta, tu tabla, agua, papel. Teléfono del entrevistador por si falla internet: *"Se me cayó la conexión, vuelvo en 2 minutos"* no te descuenta nada.

#### Si es presencial
Llega 10 minutos antes y no 30. Lleva 2 copias del CV. Saluda igual de bien al vigilante y a la recepcionista: a veces les preguntan.

### Errores comunes
- **Preparar respuestas y no preguntas.**
- **Leer la oferta por última vez una semana antes.**
- **Llegar sin saber con quién hablas.**
- **Prometer algo que no puedes cumplir** (horario, viajes).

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

### Más a fondo
#### Mapa de tu red en 15 minutos
| Grupo | Personas |
|---|---|
| Compañeros y profesores del máster | |
| Colegas de clínicas y hospitales | |
| Proveedores de equipos y laboratorios | |
| Amigos en empresas con equipo de datos | |
| Personas que comentaron tus publicaciones | |

Escribe 3 nombres por fila. Ya tienes 15 mensajes para un mes.

#### Entrevista informativa: 4 preguntas buenas
1. ¿Cómo es una semana normal en tu trabajo? 2. ¿Qué aprendiste que no enseñan? 3. Con mi perfil, ¿qué harías en los próximos 3 meses? 4. **¿Con quién más me recomiendas hablar?** La última es la que hace crecer tu red.

Respeta los 15 minutos. Envía un agradecimiento con algo concreto que vas a aplicar, y a los dos meses cuéntale qué pasó.

#### Dar antes de pedir
Corrige un error en la documentación de un proyecto, responde una duda en un foro, comparte un resumen de una charla, traduce algo útil. En comunidades pequeñas, como la bioinformática en Colombia, te empiezan a reconocer en semanas.

#### Pedir un referido, sin incomodar
> Vi que en tu empresa abrieron [cargo]. Creo que encajo por [dos razones]. ¿Te sentirías cómodo refiriéndome, o prefieres que aplique directo? Cualquiera de las dos está bien.

La última frase le deja una salida, y por eso la gente ayuda más.

#### Seguimiento de aplicaciones sin respuesta
A los 7 u 8 días hábiles, un mensaje. A las 3 semanas, márcala como cerrada y sigue. No es personal: muchas empresas no contestan a nadie.

### Errores comunes
- **Aparecer solo cuando necesitas algo.**
- **"¿Me puedes conseguir trabajo?"**
- **No agradecer.**
- **Conectar con 100 desconocidos en un día.** LinkedIn te puede limitar la cuenta.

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

### Más a fondo
#### Tu embudo con intervalo: no te engañes con pocos datos
```python
from math import sqrt
def wilson(x, n, z=1.96):
    p = x / n; d = 1 + z*z/n; c = p + z*z/(2*n); m = z * sqrt(p*(1-p)/n + z*z/(4*n*n))
    return (c - m) / d, (c + m) / d
for canal, x, n in [("LinkedIn", 2, 12), ("Elempleo", 1, 6), ("Referido", 2, 3)]:
    a, b = wilson(x, n); print(f"{canal:9} {x}/{n} = {x/n:4.0%}   podría estar entre {a:.0%} y {b:.0%}")
```
Con 12 aplicaciones, 17% puede ser en realidad 5% o 45%. **No saques conclusiones** por canal hasta tener unas 30. Eres analista: aplícate tus propias reglas.

#### Referencias para comparar
Son aproximadas y cambian mucho por sector: de 100 aplicaciones por portales, entre 5 y 15 respuestas; de 10 referidos, entre 3 y 5. Si estás muy por debajo con más de 30 aplicaciones, cambia **una** cosa: palabras clave, tipo de cargo o el primer tercio del CV.

#### ¿Un requisito te frena siempre?
Anota en el seguimiento qué requisito no cumplías en cada oferta. Si uno aparece en 6 de 10, ese es tu próximo tema de estudio. Si es inglés, decide con datos y no por culpa.

#### Descansar también está en el plan
Horario fijo, un día sin mirar portales, y celebra lo que **tú** controlas. Si llevas dos semanas durmiendo mal o sin ganas de nada, habla con alguien de confianza o con un profesional: buscar trabajo desgasta de verdad.

### Errores comunes
- **Cambiar el CV cada 3 días.** Nunca sabrás qué funcionó.
- **Medir respuestas y no acciones.**
- **Compararte con lo que otros publican en LinkedIn.**
- **Parar todo cuando un proceso va bien.**

### Ejercicios

**Ejercicio.** Escribe `embudo(d)`: recibe un diccionario ordenado de etapas con su conteo y devuelve una lista de `(etapa, porcentaje respecto a la etapa anterior)`, con enteros. La primera va con 100. Si la anterior es 0, pon 0.

**Solución.** 
```python
def embudo(d):
    r, previo = [], None
    for etapa, n in d.items():
        r.append((etapa, 100 if previo is None else round(100 * n / previo) if previo else 0))
        previo = n
    return r
```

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


## Examen de la semana 25

1. Cumples 7 de 10 requisitos, incluidos los indispensables. ¿Qué haces?
   - a) Aplico diciendo que cumplo los 10
   - b) Espero a que la publiquen de nuevo
   - c) No aplico hasta tener los 10
   - d) Aplico, con el CV adaptado

2. Te piden 80.000 pesos para "iniciar el proceso". ¿Qué es?
   - a) Un curso obligatorio
   - b) Una estafa
   - c) Un examen médico
   - d) Algo normal

3. ¿Cómo sabes si un mensaje es genérico?
   - a) Si es corto
   - b) Si no lleva adjunto
   - c) Si tiene un enlace
   - d) Si cambio el nombre de la empresa y sigue teniendo sentido

4. ¿Cuándo vale más la pena una carta de presentación?
   - a) Siempre, con el mismo texto
   - b) Cuando cambias de área y necesitas explicar por qué suma
   - c) Solo en empresas grandes
   - d) Nunca

5. Una prueba técnica llega en tu semana más pesada. ¿Qué haces?
   - a) Pido que la quiten
   - b) No contesto
   - c) La entrego tarde y me disculpo
   - d) Respondo el mismo día y propongo una fecha exacta

6. El formulario exige un número de aspiración salarial. ¿Cuál pones?
   - a) Mi mínimo
   - b) Cero
   - c) Mi meta
   - d) El doble de mi meta

7. La oferta pide "automatización de reportes". ¿Qué preparas?
   - a) Nada
   - b) Un ejemplo propio y cómo lo haría allí
   - c) Una disculpa
   - d) Una definición de automatización

8. ¿Cuál es la mejor última pregunta en una entrevista informativa?
   - a) "¿Me contratas?"
   - b) "¿Me das tu puesto?"
   - c) "¿Cuánto ganas?"
   - d) "¿Con quién más me recomiendas hablar?"

9. ¿Qué funciona mejor para abrir una conversación?
   - a) Enviar el CV sin contexto
   - b) Escribir "hola" y esperar
   - c) Pedir trabajo
   - d) Pedir un consejo concreto

10. Llevas 8 aplicaciones y 0 respuestas. ¿Qué concluyes?
   - a) Que no hay trabajo
   - b) Todavía nada: son muy pocos datos
   - c) Que mi CV no sirve
   - d) Que debo cambiar de carrera

**Respuestas**

- 1d: Las ofertas describen a la persona ideal.
- 2b: Una empresa real nunca cobra por contratarte.
- 3d: Debe tener algo que solo aplique a ellos.
- 4b: Es tu caso: cuenta por qué la clínica te hace mejor analista.
- 5d: El orden al responder también se evalúa.
- 6c: Desde el mínimo ya no puedes bajar, y casi nunca suben.
- 7b: Cada requisito: una prueba y una historia.
- 8d: Cada conversación te lleva a otra.
- 9d: Dar consejo es fácil; dar trabajo, no.
- 10b: Con menos de 20 o 30 no se distingue la mala suerte de un problema.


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

### Más a fondo
#### Qué pesa cada certificación
| Certificación | Ofertas donde ayuda | Qué agregar para que valga |
|---|---|---|
| PL-300 | analista BI, analista de información, reportes | un tablero publicado |
| AWS Cloud Practitioner | datos en la nube, soporte | un proyecto en S3 o Lambda |
| SnowPro, Databricks | ingeniería de datos | cuando ya trabajes en eso |

Certificación **y** proyecto valen; sola, abre la puerta y nada más.

#### Buscar con filtro
```
("Power BI" OR "PL-300") AND (salud OR EPS OR clínica)
(AWS OR nube) AND "analista de datos" AND (junior OR trainee)
```
Guarda cada búsqueda como alerta. Agrega una sin ciudad y con el filtro *Remoto*.

#### Frase para el mensaje
*"Soy PL-300 y trabajo en salud: puedo construir el modelo **y** saber si el indicador tiene sentido clínico."* La certificación entra en 5 palabras; el resto es lo que te distingue.

#### Propuesta interna, bien hecha
1. Un problema que le duela a **tu jefe**, no a ti. 2. Prototipo con datos simulados, en una página. 3. Pide 15 minutos. 4. Ofrece una prueba de un mes en una sola área. 5. Antes de tocar un dato real: autorización por escrito, y área jurídica y de sistemas enteradas.

Aunque digan que no, tienes un proyecto y una gran historia.

#### Trabajo remoto en la región
Empresas de España, México, Chile o Argentina contratan en español. Pregunta siempre: tipo de contrato, moneda, quién paga impuestos y seguridad social, y diferencia de horario.

### Errores comunes
- **Decir que tienes una certificación vencida o en curso** como si fuera vigente.
- **Coleccionar certificados** para no aplicar.
- **Usar datos de tu trabajo en la propuesta** sin permiso.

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

### Más a fondo
#### Cinco días antes de una entrevista técnica
| Día | 2 horas en |
|---|---|
| 1 | la herramienta que más pide la oferta |
| 2 | 6 problemas de SQL con cronómetro |
| 3 | el proyecto más parecido: ficha y preguntas difíciles |
| 4 | simulacro grabado |
| 5 | preguntas tuyas, logística, descanso |

#### Tus tres números
**Mínimo**: por debajo no aceptas (gastos + ahorro + lo que ganas hoy). **Meta**: lo que consideras justo. **Ideal**: lo que pides primero. Escríbelos **antes** de la llamada; en caliente se decide mal.

#### Comparar ofertas completas
| | A | B |
|---|---|---|
| Neto mensual | | |
| Prestaciones al año | | |
| Transporte y comida | | |
| Horas reales por semana | | |
| Remoto | | |
| Qué aprendo | | |

Divide lo que recibes al mes entre las horas reales, incluido el transporte. A veces la oferta "menor" gana. Para tu primer cargo, **qué aprendo** puede pesar tanto como el dinero.

#### Contraoferta con respeto
*"Muchas gracias, me alegra mucho. Por las responsabilidades y lo que vi en cargos similares, esperaba algo cercano a X. ¿Hay posibilidad?"* Y **silencio**. Pocas ofertas se retiran por preguntar bien una vez. Si no se puede, pide otra cosa: revisión a los 6 meses, días remotos, un curso.

#### Antes de renunciar
Contrato **firmado** en la mano, con salario, cargo, fecha y tipo. No una llamada, no un WhatsApp. Después avisa con el plazo que diga tu contrato, por escrito, y deja todo en orden.

### Errores comunes
- **Aceptar en la misma llamada.** Pide el día siguiente.
- **Decir "lo que ustedes consideren".**
- **Comparar un salario laboral con unos honorarios** como si fueran iguales.
- **Renunciar con una promesa.**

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

### Más a fondo
#### Varios procesos sin confundirte
Una carpeta por empresa con: la oferta en PDF, el CV que enviaste, notas de cada conversación y nombres. Antes de cada llamada, léela 3 minutos. Confundir dos empresas en una entrevista es difícil de arreglar.

| Empresa | Etapa | Última acción | Próxima | Interés (1 a 5) |
|---|---|---|---|---|

#### Cuando dos coinciden
Te ofrecen en A y prefieres B, que va lento. A B: *"Tengo una oferta con respuesta para el viernes, y ustedes son mi primera opción. ¿Es posible conocer su decisión antes?"* A A: *"Gracias. ¿Puedo responder el viernes?"*. Solo si es **verdad**: inventar ofertas se descubre.

#### Rechazo por falta de experiencia
> Lo entiendo, gracias por la claridad. Si en algún momento abren un cargo junior o un proyecto por horas, me gustaría que me tengan en cuenta. ¿Qué habilidad cree que debería fortalecer primero?

Dejas dos puertas abiertas: un cargo menor y una respuesta útil.

#### No pongas todo en una sola
La regla: hasta tener el contrato firmado, sigues aplicando. Cuando uno va muy bien, la gente se detiene; si se cae, empieza de cero y sin ánimo.

#### Cerrar bien lo que no aceptas
Avisa a los demás procesos apenas firmes. Una frase amable hoy es un contacto dentro de dos años. En Colombia, el sector de datos en salud es pequeño.

### Errores comunes
- **Desaparecer de un proceso.**
- **Enviar el correo a la empresa equivocada.** Escribe el destinatario al final.
- **Pedir opinión con tono de reclamo.**
- **Esperar sin aplicar.**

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

### Más a fondo
#### Encontrar el patrón
Escribe cada comentario y cada rechazo en una fila, y agrega una columna **tema**. Cuenta. Con 5 procesos ya se ve algo:

```python
import pandas as pd
d = pd.DataFrame({"etapa": ["CV", "CV", "técnica", "RRHH", "técnica", "CV", "técnica"],
                  "tema": ["experiencia", "inglés", "SQL", "salario", "SQL", "experiencia", "estadística"]})
print(pd.crosstab(d.tema, d.etapa, margins=True))
```
Dos fallas en SQL en la etapa técnica: es un hueco **real**, y tienes las semanas 2 y 22 para cerrarlo.

#### ¿Cuánto toma cerrar un hueco?
| Hueco | Tiempo honesto |
|---|---|
| No supe contar mi proyecto | 1 tarde |
| Me trabé con ventanas en SQL | 1 a 2 semanas |
| No conozco dbt o Airflow | 2 a 3 semanas para lo básico |
| Estadística débil | 1 mes |
| Inglés conversacional | 6 a 12 meses |
| 3 años de experiencia | cambia de tipo de oferta |

Si toma una tarde, hazlo hoy. Si toma meses, sigue aplicando **mientras**.

#### Refuerzo dirigido con esta página
1. En **Tu dominio**, busca la semana del tema. 2. Repite sus ejercicios **sin mirar**. 3. Haz el examen otra vez: debe pasar de 80%. 4. Responde en voz alta la pregunta que fallaste. Son 3 o 4 días bien usados.

#### Cambiar a qué apuntas
Con más de 40 aplicaciones, CV revisado por otros y pocas entrevistas, el problema suele ser el **tipo de cargo**. Baja un nivel (de analista a auxiliar o trainee) o acércate a lo tuyo (del sector comercial al de salud).

### Errores comunes
- **Estudiar todo otra vez** porque una entrevista salió mal.
- **Tomar un "no" como opinión sobre ti.**
- **Ignorar un comentario que se repite** porque no te gusta.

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

### Más a fondo
#### Convocatorias y proyectos con financiación
- **Minciencias**: jóvenes investigadores e innovadores; revisa el calendario cada año.
- **Universidades**: contratación por proyecto; búscalas en sus páginas de talento humano.
- **Instituto Nacional de Salud** y secretarías de salud: contratos de prestación de servicios para análisis y vigilancia.
- **Regalías** (ciencia y tecnología): proyectos regionales que necesitan analistas.
- **SECOP II** (`colombiacompra.gov.co`): ahí se publican los contratos del Estado. Busca "análisis de datos" y "bioinformática".

Suelen pedir **CvLAC** actualizado. Complétalo ahora: toma una tarde y lo exigen con pocos días de aviso.

#### Cargos vecinos y qué enseñan
| Cargo | Qué ganas |
|---|---|
| Analista de información en salud | SQL diario e indicadores reales |
| Gestor de datos de ensayos clínicos | calidad de datos, normas internacionales |
| Soporte de historia clínica electrónica | cómo se guardan los datos en salud |
| Asistente de investigación | publicaciones y R |
| Auditoría de cuentas médicas con analítica | conocimiento del negocio |

A los 12 o 18 meses, cualquiera de ellos te deja listo para el cargo que quieres.

#### Mantener lo aprendido sin calendario
10 minutos diarios de tarjetas en esta página, un ejercicio de SQL cada dos días, y un examen mensual al mes. Son menos de 3 horas a la semana y evita que en tres meses estés de vuelta al inicio.

#### Señales de desgaste
Aplicas sin leer, te irritan los correos, dejas de dormir. Para 3 días completos. Volver con ganas rinde más que 3 semanas a medias.

### Errores comunes
- **Esperar el cargo perfecto** 8 meses.
- **Aceptar algo sin ninguna relación** con datos "por mientras" y sin plan de salida.
- **Dejar el portafolio quieto.** Una mejora al mes basta.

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

### Más a fondo
#### Compara con la semana 1
| | Semana 1 | Hoy |
|---|---|---|
| SQL: ¿ventanas y CTE sin mirar? | | |
| ¿Puedo explicar un valor p? | | |
| ¿Tengo un tablero publicado? | | |
| ¿Puedo repetir un análisis con un comando? | | |
| Proyectos que puedo defender | | |
| Entrevistas simuladas | | |

Haz el **examen del mes 6** y revisa **Tu dominio**. Guarda una captura: es tu evidencia.

#### Metas a 6 y 12 meses
**6 meses**: estar en un cargo con datos, o tener 100 aplicaciones, 20 conversaciones y un proyecto nuevo. **12 meses**: ser quien responde preguntas en tu equipo, o tener una publicación o un aporte a un proyecto abierto. Escríbelas con fecha y ponlas donde las veas.

#### Después del primer empleo: los primeros 90 días
1. **Días 1 a 30**: escucha. Haz una lista de tablas, personas y siglas. 2. **31 a 60**: entrega algo pequeño y útil. 3. **61 a 90**: propón una mejora.

Anota cada logro con su número: será tu próximo CV.

#### Qué sigue, según tu foco
| Foco | Primeros tres temas |
|---|---|
| Bioinformática | célula única (Scanpy o Seurat), llamado de variantes (GATK), estadística bayesiana |
| Datos | dbt, Airflow, pruebas de calidad de datos |
| Nube | AWS Data Engineer Associate, Terraform básico |

#### Cierra bien
Exporta tu progreso en *Ajustes*, descarga la guía en PDF, y escribe a las personas que te ayudaron. Sostuviste 156 sesiones trabajando. Eso, por sí solo, ya dice cómo eres para un equipo.

### Errores comunes
- **Empezar otro plan mañana.** Descansa una semana.
- **Tres focos a la vez.**
- **Olvidar repasar.** Lo que no se usa se va.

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


## Examen de la semana 26

1. ¿Qué hace que una certificación pese en una entrevista?
   - a) Un proyecto propio que muestre lo mismo en la práctica
   - b) El puntaje exacto
   - c) Tener muchas más
   - d) La fecha

2. Quieres proponer un tablero en tu empresa actual. ¿Con qué datos haces el prototipo?
   - a) Con los reales, sin avisar
   - b) Con datos de otra empresa
   - c) Con los de un paciente
   - d) Con datos simulados

3. Te ofrecen el cargo por teléfono. ¿Qué respondes?
   - a) Acepto de inmediato
   - b) Digo que no
   - c) Pido el doble
   - d) Agradezco y pido hasta mañana para confirmar

4. Mismo valor mensual: contrato laboral o prestación de servicios. ¿Cuál deja más?
   - a) La prestación de servicios
   - b) Depende del mes
   - c) El laboral, por las prestaciones y los aportes
   - d) Son iguales

5. ¿Cuándo renuncias a tu trabajo actual?
   - a) Cuando me dicen que gusté
   - b) Al recibir un mensaje de WhatsApp
   - c) Cuando tengo el contrato nuevo firmado
   - d) Después de la segunda entrevista

6. Un proceso va muy bien. ¿Qué haces con los demás?
   - a) Los cancelo todos
   - b) Sigo aplicando hasta firmar
   - c) Les digo que ya tengo trabajo
   - d) Dejo de contestar

7. Fallaste ventanas de SQL en dos procesos. ¿Qué es?
   - a) Mala suerte
   - b) Algo que no depende de mí
   - c) Un problema de presentación
   - d) Un hueco real: se estudia una o dos semanas

8. "Buscábamos 3 años de experiencia". ¿Qué cambias?
   - a) Digo que tengo 3 años
   - b) Hago otra certificación
   - c) El tipo de oferta: junior, trainee o auxiliar
   - d) Dejo de aplicar

9. ¿Qué documento conviene tener listo para convocatorias de investigación en Colombia?
   - a) Una carta de renuncia
   - b) La libreta militar traducida
   - c) El CvLAC
   - d) El pasaporte

10. ¿Cuál es una buena meta?
   - a) Saber más de genómica
   - b) Ser el mejor
   - c) Mejorar mi perfil
   - d) Publicar un pipeline de variantes antes del 30 de abril

**Respuestas**

- 1a: Sola abre la puerta; con proyecto, convence.
- 2d: Los reales necesitan autorización escrita.
- 3d: En caliente se decide mal.
- 4c: En prestación de servicios pagas tu seguridad social y no hay prima, cesantías ni vacaciones.
- 5c: Hasta la firma, todo puede cambiar.
- 6b: Si se cae, no empiezas de cero.
- 7d: Un tema que se repite es una señal clara.
- 8c: La experiencia no se cierra estudiando.
- 9c: Lo piden casi siempre y con poco tiempo.
- 10d: Concreta, con fecha y bajo tu control.
