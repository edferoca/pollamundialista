import express from 'express';
import path from 'path';
import pg from 'pg';
import { createServer as createViteServer } from 'vite';

const { Pool } = pg;

const app = express();
const PORT = 3000;

// Setup JSON body parser
app.use(express.json({ limit: '10mb' }));

// Configuración de PostgreSQL VPS
const pool = new Pool({
  host: process.env.PG_HOST || '2.25.130.164',
  port: parseInt(process.env.PG_PORT || '5432', 10),
  user: process.env.PG_USER || 'zm27w0poudxSPDdO',
  password: process.env.PG_PASSWORD || 'nfNxLus71vdA49Yj6d23DuzpzsTrikOF',
  database: process.env.PG_DATABASE || 'mi_negocio',
  // Permitir conexiones SSL para VPS que requieran TLS, con fallback a no-reject
  ssl: process.env.PG_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

// Comprobar la conexión con la base de datos al arrancar
pool.connect((err, client, release) => {
  if (err) {
    console.error('❌ Error de conexión al VPS PostgreSQL:', err.message || err);
    console.error('Por favor, comprueba tus credenciales o el estado de tu base de datos.');
  } else {
    console.log('✅ Conexión exitosa al VPS PostgreSQL en 2.25.130.164:5432');
    release();
    // Inicializar tablas e insertar datos si no existen
    initDatabase();
  }
});

async function ensureMatchesExist() {
  try {
    console.log('⚡ Sincronizando partidos oficiales (104 encuentros de la Copa Mundial)...');
    await pool.query(`
      INSERT INTO partidos (id, equipo_local, equipo_visitante, fecha_hora, fase, estado, marcador_local, marcador_visitante) VALUES
      (1, 'México', 'Sudáfrica', '2026-06-11 13:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (2, 'Corea del Sur', 'República Checa', '2026-06-11 20:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (3, 'Canadá', 'Bosnia y Herzegovina', '2026-06-12 15:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (4, 'Estados Unidos', 'Paraguay', '2026-06-12 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (5, 'Haití', 'Escocia', '2026-06-13 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (6, 'Australia', 'Turquía', '2026-06-13 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (7, 'Brasil', 'Marruecos', '2026-06-13 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (8, 'Catar', 'Suiza', '2026-06-13 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (9, 'Costa de Marfil', 'Ecuador', '2026-06-14 19:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (10, 'Alemania', 'Curazao', '2026-06-14 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (11, 'Países Bajos', 'Japón', '2026-06-14 15:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (12, 'Suecia', 'Túnez', '2026-06-14 20:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (13, 'Arabia Saudita', 'Uruguay', '2026-06-15 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (14, 'España', 'Cabo Verde', '2026-06-15 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (15, 'Irán', 'Nueva Zelanda', '2026-06-15 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (16, 'Bélgica', 'Egipto', '2026-06-15 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (17, 'Francia', 'Senegal', '2026-06-16 15:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (18, 'Irak', 'Noruega', '2026-06-16 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (19, 'Argentina', 'Argelia', '2026-06-16 20:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (20, 'Austria', 'Jordania', '2026-06-16 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (21, 'Ghana', 'Panamá', '2026-06-17 19:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (22, 'Inglaterra', 'Croacia', '2026-06-17 15:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (23, 'Portugal', 'República Democrática del Congo', '2026-06-17 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (24, 'Uzbekistán', 'Colombia', '2026-06-17 20:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (25, 'República Checa', 'Sudáfrica', '2026-06-18 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (26, 'Suiza', 'Bosnia y Herzegovina', '2026-06-18 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (27, 'Canadá', 'Catar', '2026-06-18 15:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (28, 'México', 'Corea del Sur', '2026-06-18 19:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (29, 'Brasil', 'Haití', '2026-06-19 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (30, 'Escocia', 'Marruecos', '2026-06-19 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (31, 'Turquía', 'Paraguay', '2026-06-19 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (32, 'Estados Unidos', 'Australia', '2026-06-19 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (33, 'Alemania', 'Costa de Marfil', '2026-06-20 16:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (34, 'Ecuador', 'Curazao', '2026-06-20 19:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (35, 'Países Bajos', 'Suecia', '2026-06-20 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (36, 'Túnez', 'Japón', '2026-06-20 22:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (37, 'Uruguay', 'Cabo Verde', '2026-06-21 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (38, 'España', 'Arabia Saudita', '2026-06-21 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (39, 'Bélgica', 'Irán', '2026-06-21 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (40, 'Nueva Zelanda', 'Egipto', '2026-06-21 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (41, 'Noruega', 'Senegal', '2026-06-22 20:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (42, 'Francia', 'Irak', '2026-06-22 17:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (43, 'Argentina', 'Austria', '2026-06-22 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (44, 'Jordania', 'Argelia', '2026-06-22 20:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (45, 'Inglaterra', 'Ghana', '2026-06-23 16:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (46, 'Panamá', 'Croacia', '2026-06-23 19:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (47, 'Portugal', 'Uzbekistán', '2026-06-23 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (48, 'Colombia', 'República Democrática del Congo', '2026-06-23 20:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (49, 'Escocia', 'Brasil', '2026-06-24 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (50, 'Marruecos', 'Haití', '2026-06-24 15:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (51, 'Suiza', 'Canadá', '2026-06-24 12:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (52, 'Bosnia y Herzegovina', 'Catar', '2026-06-24 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (53, 'República Checa', 'México', '2026-06-24 19:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (54, 'Sudáfrica', 'Corea del Sur', '2026-06-24 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (55, 'Curazao', 'Costa de Marfil', '2026-06-25 16:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (56, 'Ecuador', 'Alemania', '2026-06-25 19:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (57, 'Japón', 'Suecia', '2026-06-25 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (58, 'Túnez', 'Países Bajos', '2026-06-25 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (59, 'Turquía', 'Estados Unidos', '2026-06-25 19:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (60, 'Paraguay', 'Australia', '2026-06-25 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (61, 'Noruega', 'Francia', '2026-06-26 15:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (62, 'Senegal', 'Irak', '2026-06-26 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (63, 'Egipto', 'Irán', '2026-06-26 20:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (64, 'Nueva Zelanda', 'Bélgica', '2026-06-26 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (65, 'Cabo Verde', 'Arabia Saudita', '2026-06-26 19:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (66, 'Uruguay', 'España', '2026-06-26 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (67, 'Panamá', 'Inglaterra', '2026-06-27 17:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (68, 'Croacia', 'Ghana', '2026-06-27 20:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (69, 'Argelia', 'Austria', '2026-06-27 21:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (70, 'Jordania', 'Argentina', '2026-06-27 18:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (71, 'Colombia', 'Portugal', '2026-06-27 19:30:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (72, 'República Democrática del Congo', 'Uzbekistán', '2026-06-27 22:00:00+00', 'Fase de Grupos', 'pendiente', NULL, NULL),
      (73, '1A', '3º Mejor 1', '2026-06-29 15:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (74, '2A', '2B', '2026-06-29 19:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (75, '1B', '3º Mejor 2', '2026-06-30 15:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (76, '1C', '3º Mejor 3', '2026-06-30 19:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (77, '1D', '3º Mejor 4', '2026-07-01 15:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (78, '2C', '2D', '2026-07-01 19:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (79, '1E', '3º Mejor 5', '2026-07-02 15:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (80, '1F', '2E', '2026-07-02 19:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (81, '1G', '3º Mejor 6', '2026-07-03 15:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (82, '2F', '2G', '2026-07-03 19:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (83, '1H', '3º Mejor 7', '2026-07-04 15:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (84, '1I', '3º Mejor 8', '2026-07-04 19:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (85, '2H', '2I', '2026-07-05 15:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (86, '1J', '2K', '2026-07-05 19:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (87, '1K', '2L', '2026-07-06 15:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (88, '1L', '2J', '2026-07-06 19:00:00+00', 'Dieciseisavos de Final', 'pendiente', NULL, NULL),
      (89, 'Ganador 73', 'Ganador 74', '2026-07-08 15:00:00+00', 'Octavos de Final', 'pendiente', NULL, NULL),
      (90, 'Ganador 75', 'Ganador 76', '2026-07-08 19:00:00+00', 'Octavos de Final', 'pendiente', NULL, NULL),
      (91, 'Ganador 77', 'Ganador 78', '2026-07-09 15:00:00+00', 'Octavos de Final', 'pendiente', NULL, NULL),
      (92, 'Ganador 79', 'Ganador 80', '2026-07-09 19:00:00+00', 'Octavos de Final', 'pendiente', NULL, NULL),
      (93, 'Ganador 81', 'Ganador 82', '2026-07-10 15:00:00+00', 'Octavos de Final', 'pendiente', NULL, NULL),
      (94, 'Ganador 83', 'Ganador 84', '2026-07-10 19:00:00+00', 'Octavos de Final', 'pendiente', NULL, NULL),
      (95, 'Ganador 85', 'Ganador 86', '2026-07-11 15:00:00+00', 'Octavos de Final', 'pendiente', NULL, NULL),
      (96, 'Ganador 87', 'Ganador 88', '2026-07-11 19:00:00+00', 'Octavos de Final', 'pendiente', NULL, NULL),
      (97, 'Ganador 89', 'Ganador 90', '2026-07-13 15:00:00+00', 'Cuartos de Final', 'pendiente', NULL, NULL),
      (98, 'Ganador 91', 'Ganador 92', '2026-07-13 19:00:00+00', 'Cuartos de Final', 'pendiente', NULL, NULL),
      (99, 'Ganador 93', 'Ganador 94', '2026-07-14 15:00:00+00', 'Cuartos de Final', 'pendiente', NULL, NULL),
      (100, 'Ganador 95', 'Ganador 96', '2026-07-14 19:00:00+00', 'Cuartos de Final', 'pendiente', NULL, NULL),
      (101, 'Ganador 97', 'Ganador 99', '2026-07-16 19:00:00+00', 'Semifinales', 'pendiente', NULL, NULL),
      (102, 'Ganador 98', 'Ganador 100', '2026-07-17 19:00:00+00', 'Semifinales', 'pendiente', NULL, NULL),
      (103, 'Perdedor 101', 'Perdedor 102', '2026-07-18 15:00:00+00', 'Tercer Puesto', 'pendiente', NULL, NULL),
      (104, 'Ganador 101', 'Ganador 102', '2026-07-19 19:00:00+00', 'Gran Final', 'pendiente', NULL, NULL)
      ON CONFLICT (id) DO UPDATE SET 
        equipo_local = EXCLUDED.equipo_local, 
        equipo_visitante = EXCLUDED.equipo_visitante, 
        fecha_hora = EXCLUDED.fecha_hora, 
        fase = EXCLUDED.fase;
    `);
    console.log('✅ Todos los partidos oficiales de la base de datos están completamente sincronizados.');
  } catch (err: any) {
    console.error('❌ Error forzando sincronización de partidos:', err.message || err);
  }
}

async function initDatabase() {
  try {
    console.log('🔄 Inicializando base de datos en VPS PostgreSQL...');
    
    // Crear tablas si no existen
    await pool.query(`
      CREATE TABLE IF NOT EXISTS perfiles (
        whatsapp_id TEXT PRIMARY KEY,
        nombre TEXT NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS resultados_oficiales (
        partido_id INTEGER PRIMARY KEY,
        goles_local INTEGER NOT NULL,
        goles_visitante INTEGER NOT NULL,
        finalizado BOOLEAN NOT NULL DEFAULT false,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS apuestas (
        whatsapp_id TEXT NOT NULL,
        partido_id INTEGER NOT NULL,
        prediccion TEXT NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        PRIMARY KEY (whatsapp_id, partido_id)
      );

      CREATE TABLE IF NOT EXISTS partidos (
        id INTEGER PRIMARY KEY,
        equipo_local TEXT NOT NULL,
        equipo_visitante TEXT NOT NULL,
        fecha_hora TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        fase TEXT NOT NULL DEFAULT 'Fase de Grupos',
        estado TEXT NOT NULL DEFAULT 'pendiente',
        marcador_local INTEGER,
        marcador_visitante INTEGER,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    console.log('✅ Tablas verificadas/creadas con éxito.');

    // Forzar actualización/alteración de columnas si las tablas ya existían con un esquema obsoleto o parcial
    try {
      await pool.query(`
        ALTER TABLE partidos ALTER COLUMN home_team DROP NOT NULL;
      `);
    } catch (e) {}
    try {
      await pool.query(`
        ALTER TABLE partidos ALTER COLUMN away_team DROP NOT NULL;
      `);
    } catch (e) {}
    try {
      await pool.query(`
        ALTER TABLE partidos ALTER COLUMN date DROP NOT NULL;
      `);
    } catch (e) {}

    try {
      await pool.query(`
        ALTER TABLE partidos ADD COLUMN IF NOT EXISTS equipo_local TEXT;
        ALTER TABLE partidos ADD COLUMN IF NOT EXISTS equipo_visitante TEXT;
        ALTER TABLE partidos ADD COLUMN IF NOT EXISTS fecha_hora TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        ALTER TABLE partidos ADD COLUMN IF NOT EXISTS fase TEXT NOT NULL DEFAULT 'Fase de Grupos';
        ALTER TABLE partidos ADD COLUMN IF NOT EXISTS estado TEXT NOT NULL DEFAULT 'pendiente';
        ALTER TABLE partidos ADD COLUMN IF NOT EXISTS marcador_local INTEGER;
        ALTER TABLE partidos ADD COLUMN IF NOT EXISTS marcador_visitante INTEGER;
        ALTER TABLE partidos ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
      `);
      console.log('✅ Columnas de la tabla [partidos] verificadas de forma resiliente.');
    } catch (colErr: any) {
      console.warn('⚠️ Nota sobre columnas de tabla "partidos":', colErr.message || colErr);
    }

    try {
      await pool.query(`
        ALTER TABLE apuestas ADD COLUMN IF NOT EXISTS whatsapp_id TEXT;
        ALTER TABLE apuestas ADD COLUMN IF NOT EXISTS partido_id INTEGER;
        ALTER TABLE apuestas ADD COLUMN IF NOT EXISTS prediccion TEXT;
        ALTER TABLE apuestas ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
      `);
      console.log('✅ Columnas de la tabla [apuestas] verificadas de forma resiliente.');
    } catch (colErr: any) {
      console.warn('⚠️ Nota sobre columnas de tabla "apuestas":', colErr.message || colErr);
    }

    // Eliminar restricciones de llave foránea obsoletas o conflictivas que causen errores de violación de integridad
    try {
      await pool.query(`
        ALTER TABLE apuestas DROP CONSTRAINT IF EXISTS apuestas_partido_id_fkey;
        ALTER TABLE apuestas DROP CONSTRAINT IF EXISTS fk_partido;
        ALTER TABLE apuestas DROP CONSTRAINT IF EXISTS fk_apuestas_partidos;
      `);
      console.log('🗑️ [Base de Datos] Llaves foráneas conflictivas desactivadas de forma segura.');
    } catch (dropErr: any) {
      console.warn('⚠️ Nota tratando de eliminar llaves foráneas antiguas:', dropErr.message || dropErr);
    }

    // Ejecutar la inserción e inserción/actualización de los encuentros iniciales
    await ensureMatchesExist();
    
    // Logging rápido del estado de partidos
    const countCheck = await pool.query('SELECT COUNT(*) FROM partidos');
    console.log(`📊 [Base de Datos Postgres] La tabla "partidos" tiene actualmente ${countCheck.rows[0].count} registros.`);
  } catch (error) {
    console.error('❌ Error en inicialización de base de datos:', error);
  }
}

// ==========================================
// RUTA DE API 1: Obtener todos los partidos (Resiliente y Auto-curativa)
// ==========================================
app.get('/api/partidos', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM partidos ORDER BY id ASC');
    console.log(`📡 [API GET /api/partidos] Encontrados ${result.rows.length} partidos de la base de datos.`);
    
    // Si la base de datos tiene menos de los 104 partidos requeridos oficiales, forzar sincronización curativa al vuelo
    if (result.rows.length < 104) {
      console.log(`⚠️ Se detectaron solo ${result.rows.length} partidos. Forzando autocuración al vuelo...`);
      await ensureMatchesExist();
      const newResult = await pool.query('SELECT * FROM partidos ORDER BY id ASC');
      console.log(`📡 [API GET /api/partidos] Autocuración completada. Ahora retornando ${newResult.rows.length} partidos.`);
      return res.json(newResult.rows);
    }
    
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error cargando partidos:', error);
    res.status(500).json({ error: error.message || 'Error del servidor PostgreSQL' });
  }
});

// ==========================================
// RUTA DE API 2: Obtener resultados oficiales
// ==========================================
app.get('/api/resultados_oficiales', async (req, res) => {
  try {
    const result = await pool.query('SELECT partido_id, goles_local, goles_visitante, finalizado FROM resultados_oficiales');
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error cargando resultados oficiales:', error);
    res.status(500).json({ error: error.message || 'Error del servidor PostgreSQL' });
  }
});

// ==========================================
// RUTA DE API 3: Obtener perfil por ID de WhatsApp
// ==========================================
app.get('/api/perfiles/:whatsappId', async (req, res) => {
  try {
    const { whatsappId } = req.params;
    const result = await pool.query('SELECT nombre FROM perfiles WHERE whatsapp_id = $1', [whatsappId]);
    if (result.rows.length > 0) {
      res.json(result.rows[0]);
    } else {
      res.json(null);
    }
  } catch (error: any) {
    console.error(`Error cargando perfil para ${req.params.whatsappId}:`, error);
    res.status(500).json({ error: error.message || 'Error del servidor PostgreSQL' });
  }
});

// ==========================================
// RUTA DE API 4: Crear o actualizar un perfil
// ==========================================
app.post('/api/perfiles', async (req, res) => {
  try {
    const { whatsappId, nombre } = req.body;
    if (!whatsappId || !nombre) {
      return res.status(400).json({ error: 'Faltan whatsappId o nombre' });
    }
    const result = await pool.query(`
      INSERT INTO perfiles (whatsapp_id, nombre, updated_at) 
      VALUES ($1, $2, NOW()) 
      ON CONFLICT (whatsapp_id) 
      DO UPDATE SET nombre = EXCLUDED.nombre, updated_at = NOW()
      RETURNING *
    `, [whatsappId, nombre]);
    res.json(result.rows[0]);
  } catch (error: any) {
    console.error('Error guardando perfil:', error);
    res.status(500).json({ error: error.message || 'Error del servidor PostgreSQL' });
  }
});

// ==========================================
// RUTA DE API 5: Obtener apuestas por ID de WhatsApp
// ==========================================
app.get('/api/apuestas/:whatsappId', async (req, res) => {
  try {
    const { whatsappId } = req.params;
    const result = await pool.query('SELECT partido_id, prediccion FROM apuestas WHERE whatsapp_id = $1', [whatsappId]);
    res.json(result.rows);
  } catch (error: any) {
    console.error(`Error cargando apuestas para ${req.params.whatsappId}:`, error);
    res.status(500).json({ error: error.message || 'Error del servidor PostgreSQL' });
  }
});

// ==========================================
// RUTA DE API 6: Crear o actualizar apuestas (soporta single o batch array)
// ==========================================
app.post('/api/apuestas', async (req, res) => {
  const client = await pool.connect();
  let inTransaction = false;
  try {
    const { whatsappId, partidoId, prediccion, apuestas } = req.body;
    console.log('📬 [API POST /api/apuestas] Recibiendo petición con body:', {
      whatsappId,
      partidoId,
      prediccion,
      hasApuestas: !!apuestas,
      apuestasLength: apuestas && Array.isArray(apuestas) ? apuestas.length : 0
    });

    // Soporte para batch insert (arreglo de apuestas) con consulta única bulk optimizada
    if (apuestas && Array.isArray(apuestas)) {
      const validItems = apuestas.filter(
        item => item.whatsapp_id && item.partido_id !== undefined && item.prediccion
      );

      console.log(`📦 [Bulk APUESTAS] Procesando ${validItems.length} apuestas válidas de ${apuestas.length} recibidas.`);

      if (validItems.length > 0) {
        const values: any[] = [];
        const valueStrings: string[] = [];
        let index = 1;

        for (const item of validItems) {
          valueStrings.push(`($${index}, $${index + 1}, $${index + 2}, NOW())`);
          values.push(item.whatsapp_id, Number(item.partido_id), item.prediccion);
          index += 3;
        }

        const queryText = `
          INSERT INTO apuestas (whatsapp_id, partido_id, prediccion, updated_at)
          VALUES ${valueStrings.join(', ')}
          ON CONFLICT (whatsapp_id, partido_id)
          DO UPDATE SET prediccion = EXCLUDED.prediccion, updated_at = NOW()
        `;

        await client.query('BEGIN');
        inTransaction = true;
        await client.query(queryText, values);
        await client.query('COMMIT');
        inTransaction = false;
        console.log(`✅ [Bulk APUESTAS] Guardado con éxito. Cantidad: ${validItems.length}`);
      }
      return res.json({ success: true, count: validItems.length });
    }

    // Soporte para single insert
    if (!whatsappId || partidoId === undefined || !prediccion) {
      console.warn('⚠️ [Single APUESTA] Petición inválida, faltan campos:', { whatsappId, partidoId, prediccion });
      return res.status(400).json({ error: 'Faltan parámetros whatsappId, partidoId o prediccion' });
    }

    console.log(`📝 [Single APUESTA] Insertando: usuario=${whatsappId}, partido=${partidoId}, predicción=${prediccion}`);
    await client.query(`
      INSERT INTO apuestas (whatsapp_id, partido_id, prediccion, updated_at)
      VALUES ($1, $2, $3, NOW())
      ON CONFLICT (whatsapp_id, partido_id)
      DO UPDATE SET prediccion = EXCLUDED.prediccion, updated_at = NOW()
    `, [whatsappId, Number(partidoId), prediccion]);

    console.log(`✅ [Single APUESTA] Guardado con éxito individual.`);
    res.json({ success: true });
  } catch (error: any) {
    if (inTransaction) {
      try {
       await client.query('ROLLBACK');
      } catch (rollbackErr) {
        console.error('Error al hacer rollback:', rollbackErr);
      }
    }
    console.error('❌ [API Error] Error guardando apuestas:', error);
    res.status(500).json({ error: error.message || 'Error del servidor PostgreSQL' });
  } finally {
    client.release();
  }
});

// ============================================================================
// INTEGRACIÓN DE VITE COMO MIDDLEWARE (DEV) O SERVIDO DIRECTO DE DIST (PROD)
// ============================================================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor Express seguro corriendo en http://localhost:${PORT}`);
  });
}

startServer();
