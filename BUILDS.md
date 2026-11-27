# BUILDS Y ENTRENAMIENTO — LifeRPG

Guía de diseño y referencia sobre el sistema de **Entrenamiento y Builds del Personaje** de LifeRPG: qué hace la app en conjunto, cómo funciona cada clase física actual y qué caminos existen para expandir las builds más adelante.

---

## 🧭 Contexto breve de LifeRPG

**LifeRPG** convierte la gestión de tu vida real en un RPG con estética *Neo-Retro Dark World* (inspirada en *Undertale* / *Deltarune*). Todo gira alrededor de un principio simple: **las acciones reales producen progreso medible**.

- **Contable y Cofres:** Organizás tus ingresos por porcentajes en cofres con sprites pixel art propios, registrás gastos y seguís deudas/pactos.
- **Inventario:** Controlás cosas reales que usás (ropa, herramientas, consumibles) con barra de durabilidad y costo de reposición conectado a tus cofres.
- **Misiones y Tienda:** Cumplís rutinas y proyectos con rangos calibrados (`E` a `S`), rachas y programación tipo alarma, ganando **XP** y **Oro del Aventurero** para canjear por premios reales en la **Tienda**.
- **Entrenamiento (Builds):** Tu clase física define qué rutinas especializadas entrenás en la vida real, con cronómetro integrado, registro de sesiones y maestría por clase.

---

## 🛡️ Las 5 Builds actuales

Cada Build representa un estilo de entrenamiento físico real con un perfil de atributos distinto (`Fuerza`, `Resistencia`, `Agilidad`, `Movilidad`), frecuencia semanal sugerida y rutinas listas para ejecutar en vivo.

### 1. ⚔️ Guerrero — *Fuerza Bruta e Hipertrofia*
- **Perfil:** Fuerza `95` · Movilidad `55` · Resistencia `45` · Agilidad `40`
- **Frecuencia sugerida:** Lunes, Miércoles y Viernes
- **Para quién es:** Ideal si buscás levantar más peso, ganar masa muscular, progresar en cargas y priorizar ejercicios compuestos.
- **Rutinas base:**
  - **Asalto de Empuje** *(Rango C · ~40 min · +50 XP / +22 G)*: Press de banca / flexiones lastradas, press militar, fondos y plancha con carga.
  - **Forja de Hierro y Pierna** *(Rango B · ~50 min · +90 XP / +40 G)*: Sentadilla profunda o búlgara, dominadas o remo, peso muerto rumano y paseo del granjero.

### 2. 🪽 Runner — *Resistencia Cardiovascular*
- **Perfil:** Resistencia `95` · Agilidad `75` · Movilidad `70` · Fuerza `45`
- **Frecuencia sugerida:** Martes, Jueves y Sábado
- **Para quién es:** Pensada para mejorar tu VO2 máx, aguantar más tiempo corriendo o en cardio continuo y fortalecer tobillos, gemelos y rodillas frente al impacto.
- **Rutinas base:**
  - **Travesía de Fondo (Zona 2)** *(Rango D · ~40 min · +30 XP / +12 G)*: Activación articular, 30 min de trote conversacional, gemelos excéntricos y estiramiento de cadena posterior.
  - **Asalto de Intervalos VO2** *(Rango C · ~35 min · +50 XP / +22 G)*: Calentamiento progresivo, 6 pasadas rápidas de 2 min con recuperación activa y plancha lateral anti-rotación.

### 3. 🗡️ Asesino — *Calistenia, Agilidad y Core*
- **Perfil:** Agilidad `95` · Movilidad `80` · Fuerza `70` · Resistencia `65`
- **Frecuencia sugerida:** Lunes, Miércoles y Viernes
- **Para quién es:** Ideal si entrenás sin máquinas, buscás fuerza relativa (dominar tu propio peso corporal), explosividad, agilidad y abdomen sólido.
- **Rutinas base:**
  - **Senda de Sombra** *(Rango C · ~35 min · +50 XP / +22 G)*: Flexiones explosivas, zancadas con salto, elevaciones de piernas colgado y hollow body hold.
  - **Escalada Ágil** *(Rango B · ~45 min · +90 XP / +40 G)*: Dominadas estrictas, flexiones en pica, sentadilla pistol asistida y cuelgue escapular (*dead hang*).

### 4. 🪷 Monje — *Movilidad, Postura y Recuperación*
- **Perfil:** Movilidad `98` · Agilidad `65` · Resistencia `55` · Fuerza `35`
- **Frecuencia sugerida:** Domingo, Miércoles y Sábado (o días de descarga)
- **Para quién es:** Perfecta para aliviar rigidez por trabajar sentado, recuperar articulaciones, mejorar postura/respiración y sostener la constancia sin quemar el sistema nervioso.
- **Rutinas base:**
  - **Templo del Flujo** *(Rango E · ~20 min · +15 XP / +6 G)*: Cat-Cow y rotaciones torácicas, sentadilla profunda sostenida, *World's Greatest Stretch* y respiración 4-7-8.
  - **Equilibrio de Acero** *(Rango D · ~30 min · +30 XP / +12 G)*: Equilibrio unipodal, puente de glúteo con pausa, rotaciones externas de hombro y descompresión cervical/lumbar.

### 5. 🛡️ Paladín — *Acondicionamiento Híbrido*
- **Perfil:** Fuerza `80` · Resistencia `80` · Agilidad `70` · Movilidad `65`
- **Frecuencia sugerida:** Lunes, Martes, Jueves y Viernes
- **Para quién es:** La clase todoterreno para quien quiere combinar fuerza funcional y pulsaciones altas mediante circuitos metabólicos intensos.
- **Rutinas base:**
  - **Prueba del Bastión** *(Rango B · ~40 min · +90 XP / +40 G)*: Circuito de kettlebell swings / saltos, flexiones estrictas, sentadilla goblet y burpees controlados.
  - **Marcha con Escudo** *(Rango C · ~35 min · +50 XP / +22 G)*: Zancadas largas, remo alterno, *bear crawl* y *mountain climbers* controlados.

---

## ⚙️ Mecánica actual dentro de la app

- **Build principal vs. Entrenamiento cruzado:** Podés equipar una Build principal, pero también explorar y entrenar rutinas de cualquier otra clase (por ejemplo, hacer días de *Guerrero* y recuperar el domingo como *Monje*).
- **Maestría por clase:** Cada sesión completada suma al contador de esa Build y desbloquea títulos: `Iniciado` (0–2) → `Adepto` (3–7) → `Veterano` (8–14) → `Maestro de Clase` (15+).
- **Recompensas calibradas:** Las sesiones pagan XP y Oro del Aventurero según su rango (`E` a `S`), evitando recompensas arbitrarias, y disparan el autocompletado de misiones con trigger de entrenamiento (`training_any`).
- **Puente directo con Misiones:** Con **"+ A Misiones"** enviás cualquier rutina de tu build al tablero semanal con sus días sugeridos y ejercicios como subtareas.

---

## 💡 Ideas para ampliar el sistema de Builds

Ideas ordenadas de menor a mayor complejidad para seguir haciendo crecer esta sección:

### 1. Especializaciones / Subclases (Evolución de Build)
Cuando alcanzás cierto nivel de Maestría en una Build (ej. `Veterano` con 8+ sesiones), desbloquear **2 especializaciones** por clase:
- **Guerrero** → *Berserker* (fuerza máxima, bajas reps, descansos largos) o *Coloso* (hipertrofia y volumen).
- **Runner** → *Velocista* (sprints y potencia anaeróbica) o *Maratonista* (fondo largo y cadencia).
- **Asesino** → *Acróbata* (skills de calistenia: muscle-up, pino, front lever) o *Sombrío* (HIIT y agilidad).
- **Monje** → *Meditador* (respiración, sueño y recuperación) o *Articulador* (movilidad profunda / splits).
- **Paladín** → *Cruzado* (circuitos tipo CrossFit/Hyrox) o *Guardián* (core pesado y prevención de lesiones).

### 2. Sistema de Multiclase (Build Primaria + Secundaria)
Permitir combinar una **Build Primaria (70%) + Build Secundaria (30%)** para generar automáticamente una semana balanceada sin tener que elegir rutinas sueltas:
- Ej: `Guerrero + Monje` → 3 días de fuerza + 2 sesiones cortas de movilidad de 20 min.
- Ej: `Runner + Asesino` → 3 días de carrera + 2 días de core y calistenia preventiva.

### 3. Progresión real de marcas y sobrecarga progresiva
- Guardar en cada ejercicio de los logs el **peso usado, reps reales o distancia/ritmo** de la sesión anterior.
- Mostrar en pantalla tu último registro (*"Última vez: 4×8 con 50 kg"*) para que la próxima sesión te desafíe a superar 1 repetición o 2.5 kg.
- **Pruebas de Ascenso (Rank Trials):** Al cumplir ciertos hitos físicos reales (ej. correr 5 km sin parar, lograr 10 dominadas estrictas o sostener 90s de plancha), desbloquear un logro especial y subir el rango de tu rutina.

### 4. Sinergia directa con Inventario (Equipamiento real)
Conectar ítems de tu **Inventario** a tus Builds para que desgasten durabilidad al entrenar:
- Equipar `"Zapatillas de running"` en la Build **Runner** → cada sesión de carrera descuenta durabilidad realista y te avisa cuando toque rotar o reponer calzado.
- Equipar `"Bandas elásticas"`, `"Kettlebell"` o `"Soga"` como requisitos opcionales de una rutina.

### 5. Nuevas Builds temáticas posibles
- **Titán / Powerlifter:** Centrada exclusivamente en los 3 básicos (sentadilla, banca, peso muerto) con bloques por porcentaje.
- **Tritón / Nadador:** Entrenamientos por largos, series aeróbicas en agua y salud escapular.
- **Jinete / Ciclista:** Cadencia, resistencia en umbral, potencia de piernas y estiramiento de flexores de cadera.

### 6. Conexión con el futuro Combate (Horizonte 4 de `IDEAS.md`)
Cuando se implemente el módulo de **Combate contra monstruos**:
- Tu **Build equipada** definiría tu estilo frente al jefe: un **Guerrero** reduce más HP en rondas de fuerza pura; un **Runner** resiste peleas largas de cardio sin perder tanta vida; un **Asesino** brilla en rondas rápidas contrarreloj; un **Monje** reduce la **fatiga acumulada** del día siguiente tras una derrota o sesión intensa.
