# 013 · Chat con IA sobre los datos

**Contexto.** El chat por reglas (008) no entiende preguntas libres. El usuario aprobó usar la API de Claude.

**Decisión.** El backend responde con Claude y herramientas propias: consultas SQL de solo lectura, modelo de
mora, simulación de El Niño, gráficas, ilustraciones e informes. Los datos de gráficas y tablas salen de las
consultas, no del texto del modelo. El rol se aplica en el servidor: la base del cliente solo tiene su hogar y
no tiene mora. El motor de reglas de 008 queda como respaldo.

**Consecuencias.** Las preguntas y los datos consultados salen hacia la API y tienen costo. El texto libre
puede equivocarse. No hay inicio de sesión: el servidor confía en el rol que envía la app.
