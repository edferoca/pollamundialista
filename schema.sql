-- ============================================================================
-- SQL SETUP FOR COPA MUNDIAL 2026 - POLLA DEPORTIVA
-- Ejecuta este script en el editor SQL de tu panel de Supabase
-- ============================================================================

-- 1. Crear tabla de apuestas de los usuarios
CREATE TABLE IF NOT EXISTS apuestas (
    whatsapp_id TEXT NOT NULL,
    partido_id INTEGER NOT NULL,
    prediccion TEXT NOT NULL, -- Guarda 'LOCAL', 'EMPATE' o 'VISITANTE'
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    PRIMARY KEY (whatsapp_id, partido_id)
);

-- Habilitar Row Level Security (RLS) en apuestas
ALTER TABLE apuestas ENABLE ROW LEVEL SECURITY;

-- Crear políticas para permitir manipulación pública libre (ideal para Prototipado rápido)
DROP POLICY IF EXISTS "Permitir lectura de todas las apuestas" ON apuestas;
CREATE POLICY "Permitir lectura de todas las apuestas" 
ON apuestas FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Permitir insertar apuestas" ON apuestas;
CREATE POLICY "Permitir insertar apuestas" 
ON apuestas FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir actualizar apuestas" ON apuestas;
CREATE POLICY "Permitir actualizar apuestas" 
ON apuestas FOR UPDATE
USING (true)
WITH CHECK (true);


-- 2. Crear tabla de resultados oficiales reales
CREATE TABLE IF NOT EXISTS resultados_oficiales (
    partido_id INTEGER PRIMARY KEY,
    goles_local INTEGER NOT NULL,
    goles_visitante INTEGER NOT NULL,
    finalizado BOOLEAN NOT NULL DEFAULT false,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Habilitar Row Level Security (RLS) en resultados_oficiales
ALTER TABLE resultados_oficiales ENABLE ROW LEVEL SECURITY;

-- Crear políticas de acceso amplio (lectura y escritura) para resultados_oficiales
DROP POLICY IF EXISTS "Permitir lectura de resultados oficiales" ON resultados_oficiales;
CREATE POLICY "Permitir lectura de resultados oficiales" 
ON resultados_oficiales FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Permitir insertar o modificar resultados oficiales" ON resultados_oficiales;
CREATE POLICY "Permitir insertar o modificar resultados oficiales" 
ON resultados_oficiales FOR ALL 
USING (true)
WITH CHECK (true);


-- 3. Crear Alias de tipo Vista para prevenir el error "relation static_resultados_oficiales does not exist"
-- Esto mapea cualquier consulta dirigida a 'static_resultados_oficiales' directamente a los resultados dinámicos.
CREATE OR REPLACE VIEW static_resultados_oficiales AS 
SELECT * FROM resultados_oficiales;


-- 4. Poblar resultados iniciales por defecto (todos del partido 1 al 19 en modo pendiente)
-- Esto previene valores nulos y asegura que la sincronización siempre encuentre registros vigentes
INSERT INTO resultados_oficiales (partido_id, goles_local, goles_visitante, finalizado) VALUES
(1, 0, 0, false),
(2, 0, 0, false),
(3, 0, 0, false),
(4, 0, 0, false),
(5, 0, 0, false),
(6, 0, 0, false),
(7, 0, 0, false),
(8, 0, 0, false),
(9, 0, 0, false),
(10, 0, 0, false),
(11, 0, 0, false),
(12, 0, 0, false),
(13, 0, 0, false),
(14, 0, 0, false),
(15, 0, 0, false),
(16, 0, 0, false),
(17, 0, 0, false),
(18, 0, 0, false),
(19, 0, 0, false)
ON CONFLICT (partido_id) DO NOTHING;


-- 5. Crear tabla de perfiles de usuario (para guardar el nombre asociado al WhatsApp)
CREATE TABLE IF NOT EXISTS perfiles (
    whatsapp_id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Habilitar Row Level Security (RLS) en perfiles en Supabase
ALTER TABLE perfiles ENABLE ROW LEVEL SECURITY;

-- Políticas libres para perfiles
DROP POLICY IF EXISTS "Permitir lectura de perfiles" ON perfiles;
CREATE POLICY "Permitir lectura de perfiles" 
ON perfiles FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Permitir insercion upsert de perfiles" ON perfiles;
CREATE POLICY "Permitir insercion upsert de perfiles" 
ON perfiles FOR ALL
USING (true)
WITH CHECK (true);

-- Otorgar privilegios públicos explícitos para que la API de Supabase (anon y authenticated) acceda sin restricciones
GRANT ALL ON TABLE perfiles TO anon;
GRANT ALL ON TABLE perfiles TO authenticated;
GRANT ALL ON TABLE perfiles TO service_role;


-- 6. Crear tabla de partidos (para cargar los equipos, fecha, fase y resultados desde allí)
CREATE TABLE IF NOT EXISTS partidos (
    id INTEGER PRIMARY KEY,
    equipo_local TEXT NOT NULL,
    equipo_visitante TEXT NOT NULL,
    fecha_hora TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    fase TEXT NOT NULL DEFAULT 'Fase de Grupos',
    estado TEXT NOT NULL DEFAULT 'pendiente', -- 'pendiente' o 'finalizado'
    marcador_local INTEGER,
    marcador_visitante INTEGER,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Habilitar Row Level Security (RLS) en partidos
ALTER TABLE partidos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir lectura de todos los partidos" ON partidos;
CREATE POLICY "Permitir lectura de todos los partidos" 
ON partidos FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Permitir actualizar partidos" ON partidos;
CREATE POLICY "Permitir actualizar partidos" 
ON partidos FOR ALL 
USING (true)
WITH CHECK (true);

-- Otorgar privilegios públicos explícitos
GRANT ALL ON TABLE partidos TO anon;
GRANT ALL ON TABLE partidos TO authenticated;
GRANT ALL ON TABLE partidos TO service_role;

-- Poblar la tabla de partidos con los 19 encuentros por defecto (Fútbol Mundial 2026)
INSERT INTO partidos (id, equipo_local, equipo_visitante, fecha_hora, fase, estado, marcador_local, marcador_visitante) VALUES
(1, 'Argentina', 'Arabia Saudita', '2026-06-11 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
(2, 'Francia', 'Polonia', '2026-06-12 15:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
(3, 'Argentina', 'Francia', '2026-06-16 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
(4, 'Brasil', 'Camerún', '2026-06-12 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
(5, 'España', 'Japón', '2026-06-13 15:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
(6, 'Brasil', 'España', '2026-06-17 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
(7, 'Inglaterra', 'Estados Unidos', '2026-06-13 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
(8, 'Marruecos', 'Ecuador', '2026-06-14 15:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
(9, 'Inglaterra', 'Marruecos', '2026-06-18 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
(10, 'Colombia', 'Italia', '2026-06-14 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
(11, 'Alemania', 'Canadá', '2026-06-15 15:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
(12, 'Alemania', 'Colombia', '2026-06-19 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
(13, '1A', '2B', '2026-06-22 18:00:00+00', 'Octavos de Final', 'pendiente', NULL, NULL),
(14, '1B', '2A', '2026-06-23 18:00:00+00', 'Octavos de Final', 'pendiente', NULL, NULL),
(15, '1C', '2D', '2026-06-24 18:00:00+00', 'Octavos de Final', 'pendiente', NULL, NULL),
(16, '1D', '2C', '2026-06-25 18:00:00+00', 'Octavos de Final', 'pendiente', NULL, NULL),
(17, 'Ganador Octavos 1', 'Ganador Octavos 3', '2026-06-28 18:00:00+00', 'Cuartos de Final', 'pendiente', NULL, NULL),
(18, 'Ganador Octavos 2', 'Ganador Octavos 4', '2026-06-29 18:00:00+00', 'Cuartos de Final', 'pendiente', NULL, NULL),
(19, 'Ganador Cuartos 1', 'Ganador Cuartos 2', '2026-07-05 20:00:00+00', 'Gran Final', 'pendiente', NULL, NULL)
ON CONFLICT (id) DO NOTHING;


