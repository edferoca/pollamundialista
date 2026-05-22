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


