import express from "express";
import path from "path";
import pg from "pg";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Host & Port database credentials
const DEFAULT_DATABASE_URL = "postgresql://zm27w0poudxSPDdO:nfNxLus71vdA49Yj6d23DuzpzsTrikOF@2.25.130.164:5432/mi_negocio";
const connectionString = process.env.DATABASE_URL || DEFAULT_DATABASE_URL;

// Parse details for status route
let parsedHost = "2.25.130.164";
let parsedDbName = "mi_negocio";

try {
  const urlObj = new URL(connectionString);
  parsedHost = urlObj.hostname;
  parsedDbName = urlObj.pathname.replace(/^\//, "");
} catch (e) {
  // Silent fallback
}

// Initialize PostgreSQL connection pool
const { Pool } = pg;
const pool = new Pool({
  connectionString,
  // Safe defaults
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 10000,
  max: 10
});

let isDbConnected = false;
let connectionErrorMsg: string | null = null;

// Background Database verify & structure initialization
async function initDatabase() {
  console.log("Connecting to PostgreSQL at", parsedHost);
  try {
    const client = await pool.connect();
    console.log("Successfully connected to PostgreSQL database:", parsedDbName);
    isDbConnected = true;
    connectionErrorMsg = null;

    // Execute table migrations (DDL)
    await client.query(`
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

    await client.query(`
      CREATE TABLE IF NOT EXISTS perfiles (
        whatsapp_id TEXT PRIMARY KEY,
        nombre TEXT NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS apuestas (
        whatsapp_id TEXT NOT NULL,
        partido_id INTEGER NOT NULL,
        prediccion TEXT NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        PRIMARY KEY (whatsapp_id, partido_id)
      );
    `);

    // Add indexes for performance optimization
    await client.query(`CREATE INDEX IF NOT EXISTS idx_apuestas_whatsapp_id ON apuestas(whatsapp_id);`);

    client.release();
    console.log("Database tables checked and verified.");
  } catch (err: any) {
    console.error("Database initialization failed:", err.message || err);
    isDbConnected = false;
    connectionErrorMsg = err.message || String(err);
  }
}

// 1. Connection check endpoint
app.get("/api/status", (req, res) => {
  res.json({
    isPostgresConnected: isDbConnected,
    dbDetails: {
      host: parsedHost,
      name: parsedDbName,
      error: connectionErrorMsg
    }
  });
});

// Middleware to block API endpoints with 503 if DB is not connected
const requireDatabase = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!isDbConnected) {
    res.status(503).json({
      error: "Base de datos PostgreSQL no conectada.",
      details: connectionErrorMsg
    });
    return;
  }
  next();
};

// 2. PARTIDOS CRUD ENDPOINTS
app.get("/api/partidos", requireDatabase, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM partidos ORDER BY id ASC");
    res.json(result.rows);
  } catch (err: any) {
    res.status(500).json({ error: "No se pudieron obtener los partidos", details: err.message });
  }
});

app.post("/api/partidos", requireDatabase, async (req, res) => {
  const { id, equipo_local, equipo_visitante, fecha_hora, fase, estado, marcador_local, marcador_visitante } = req.body;
  try {
    const query = `
      INSERT INTO partidos (id, equipo_local, equipo_visitante, fecha_hora, fase, estado, marcador_local, marcador_visitante, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
      ON CONFLICT (id) DO UPDATE SET
        equipo_local = EXCLUDED.equipo_local,
        equipo_visitante = EXCLUDED.equipo_visitante,
        fecha_hora = EXCLUDED.fecha_hora,
        fase = EXCLUDED.fase,
        estado = EXCLUDED.estado,
        marcador_local = EXCLUDED.marcador_local,
        marcador_visitante = EXCLUDED.marcador_visitante,
        updated_at = NOW()
      RETURNING *;
    `;
    const result = await pool.query(query, [
      id,
      equipo_local,
      equipo_visitante,
      fecha_hora || new Date().toISOString(),
      fase || 'Fase de Grupos',
      estado || 'pendiente',
      marcador_local !== undefined ? marcador_local : null,
      marcador_visitante !== undefined ? marcador_visitante : null
    ]);
    res.json(result.rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: "No se pudo upsertar el partido", details: err.message });
  }
});

// Batch Save for Matches (Optional helper for initial populations)
app.post("/api/partidos/batch", requireDatabase, async (req, res) => {
  const { batchData } = req.body;
  if (!Array.isArray(batchData)) {
    res.status(400).json({ error: "batchData debe ser un arreglo" });
    return;
  }

  try {
    for (const item of batchData) {
      const query = `
        INSERT INTO partidos (id, equipo_local, equipo_visitante, fecha_hora, fase, estado, marcador_local, marcador_visitante, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
        ON CONFLICT (id) DO UPDATE SET
          equipo_local = EXCLUDED.equipo_local,
          equipo_visitante = EXCLUDED.equipo_visitante,
          fecha_hora = EXCLUDED.fecha_hora,
          fase = EXCLUDED.fase,
          estado = EXCLUDED.estado,
          marcador_local = EXCLUDED.marcador_local,
          marcador_visitante = EXCLUDED.marcador_visitante,
          updated_at = NOW()
      `;
      await pool.query(query, [
        item.id,
        item.equipo_local,
        item.equipo_visitante,
        item.fecha_hora || new Date().toISOString(),
        item.fase || 'Fase de Grupos',
        item.estado || 'pendiente',
        item.marcador_local !== undefined ? item.marcador_local : null,
        item.marcador_visitante !== undefined ? item.marcador_visitante : null
      ]);
    }
    res.json({ success: true, count: batchData.length });
  } catch (err: any) {
    res.status(500).json({ error: "Fallo en guardado por lote de partidos", details: err.message });
  }
});

// 3. APUESTAS (PREDICTIONS) CRUD ENDPOINTS
app.get("/api/apuestas", requireDatabase, async (req, res) => {
  const { whatsapp_id } = req.query;
  if (!whatsapp_id) {
    res.status(400).json({ error: "whatsapp_id es requerido" });
    return;
  }
  try {
    const result = await pool.query(
      "SELECT partido_id, prediccion FROM apuestas WHERE whatsapp_id = $1",
      [String(whatsapp_id).trim()]
    );
    res.json(result.rows);
  } catch (err: any) {
    res.status(500).json({ error: "No se pudieron obtener las apuestas", details: err.message });
  }
});

app.post("/api/apuestas", requireDatabase, async (req, res) => {
  const { whatsapp_id, partido_id, prediccion } = req.body;
  if (!whatsapp_id || partido_id === undefined || !prediccion) {
    res.status(400).json({ error: "whatsapp_id, partido_id y prediccion son obligatorios" });
    return;
  }
  try {
    const query = `
      INSERT INTO apuestas (whatsapp_id, partido_id, prediccion, updated_at)
      VALUES ($1, $2, $3, NOW())
      ON CONFLICT (whatsapp_id, partido_id) DO UPDATE SET
        prediccion = EXCLUDED.prediccion,
        updated_at = NOW()
      RETURNING *;
    `;
    const result = await pool.query(query, [
      String(whatsapp_id).trim(),
      Number(partido_id),
      String(prediccion).trim()
    ]);
    res.json(result.rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: "No se pudo guardar la apuesta", details: err.message });
  }
});

app.post("/api/apuestas/batch", requireDatabase, async (req, res) => {
  const { whatsapp_id, batchData } = req.body;
  if (!whatsapp_id || !Array.isArray(batchData)) {
    res.status(400).json({ error: "whatsapp_id y batchData son requeridos y de tipo válido" });
    return;
  }
  try {
    for (const item of batchData) {
      if (item.partido_id === undefined || !item.prediccion) continue;
      const query = `
        INSERT INTO apuestas (whatsapp_id, partido_id, prediccion, updated_at)
        VALUES ($1, $2, $3, NOW())
        ON CONFLICT (whatsapp_id, partido_id) DO UPDATE SET
          prediccion = EXCLUDED.prediccion,
          updated_at = NOW()
      `;
      await pool.query(query, [
        String(whatsapp_id).trim(),
        Number(item.partido_id),
        String(item.prediccion).trim()
      ]);
    }
    res.json({ success: true, count: batchData.length });
  } catch (err: any) {
    res.status(500).json({ error: "Error en guardado por lote de apuestas", details: err.message });
  }
});

// 4. PERFILES (PROFILES) CRUD ENDPOINTS
app.get("/api/perfiles/:whatsapp_id", requireDatabase, async (req, res) => {
  const { whatsapp_id } = req.params;
  try {
    const result = await pool.query(
      "SELECT nombre FROM perfiles WHERE whatsapp_id = $1",
      [String(whatsapp_id).trim()]
    );
    if (result.rows.length === 0) {
      res.json(null);
    } else {
      res.json(result.rows[0]);
    }
  } catch (err: any) {
    res.status(500).json({ error: "No se pudo obtener el perfil de usuario", details: err.message });
  }
});

app.post("/api/perfiles", requireDatabase, async (req, res) => {
  const { whatsapp_id, nombre } = req.body;
  if (!whatsapp_id || nombre === undefined) {
    res.status(400).json({ error: "whatsapp_id y nombre son obligatorios" });
    return;
  }
  try {
    const query = `
      INSERT INTO perfiles (whatsapp_id, nombre, updated_at)
      VALUES ($1, $2, NOW())
      ON CONFLICT (whatsapp_id) DO UPDATE SET
        nombre = EXCLUDED.nombre,
        updated_at = NOW()
      RETURNING *;
    `;
    const result = await pool.query(query, [
      String(whatsapp_id).trim(),
      String(nombre).trim()
    ]);
    res.json(result.rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: "No se pudo guardar el perfil", details: err.message });
  }
});

// 5. SECURE DATABASE CASCADE RESET
app.post("/api/reset", requireDatabase, async (req, res) => {
  try {
    await pool.query("TRUNCATE TABLE apuestas, perfiles CASCADE");
    console.log("Database reset (apuestas + perfiles) executed successfully.");
    res.json({ success: true, message: "Base de datos reiniciada con éxito (tablas apuestas y perfiles vaciadas)." });
  } catch (err: any) {
    res.status(500).json({ error: "No se pudo reiniciar la base de datos", details: err.message });
  }
});

// Trigger async DB status & tables initialization
initDatabase();

// Vite integration middleware setup
async function startViteServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting development app in Vite Middleware Mode");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting production app in Static Serve Mode");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startViteServer();
