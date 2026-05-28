import { useState, useEffect, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Sparkles, 
  CheckCircle2, 
  RefreshCw,
  User,
  Database,
  Smartphone,
  AlertCircle,
  HelpCircle,
  Clock,
  ArrowRight,
  Lock,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Partido, PrediccionType } from './types';
// ============================================================================
// CONFIGURACIÓN DE BASE DE DATOS POSTGRESQL REAL
// ============================================================================
const esLocalMode = false;


export default function App() {
  // 1. Obtener el usuario de WhatsApp de los parámetros de la URL (?usuario=XXXX o ?whatsapp=XXXX o ?user=XXXX)
  const [whatsappId, setWhatsappId] = useState<string>(() => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const queryUser = searchParams.get('usuario') || 
                        searchParams.get('user') || 
                        searchParams.get('whatsapp') || 
                        searchParams.get('whatsapp_id');
      if (queryUser) {
        // Persistimos en localStorage para recordar la sesión de pruebas
        localStorage.setItem('polla_active_whatsapp', queryUser);
        return queryUser;
      }
      const saved = localStorage.getItem('polla_active_whatsapp');
      return saved || '+573159998877'; // Valor por defecto si carga sin URL params
    } catch {
      return '+573159998877';
    }
  });

  // Entrada temporal para modificar el usuario interactivamente desde la web (de utilidad para pruebas)
  const [tempWhatsappInput, setTempWhatsappInput] = useState(whatsappId);

  // Estado para controlar si el usuario ha cerrado la sesión para fijar pronósticos
  const [isSessionClosed, setIsSessionClosed] = useState<boolean>(() => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const queryUser = searchParams.get('usuario') || 
                        searchParams.get('user') || 
                        searchParams.get('whatsapp') || 
                        searchParams.get('whatsapp_id');
      
      if (queryUser) {
        localStorage.removeItem(`polla_session_closed_${queryUser}`);
        return false;
      }
      
      const savedUser = localStorage.getItem('polla_active_whatsapp') || '+573159998877';
      return localStorage.getItem(`polla_session_closed_${savedUser}`) === 'true';
    } catch {
      return false;
    }
  });

  // Escuchar cambios de whatsappId para verificar si tiene sesión cerrada por defecto
  useEffect(() => {
    if (!whatsappId) return;
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const queryUser = searchParams.get('usuario') || 
                        searchParams.get('user') || 
                        searchParams.get('whatsapp') || 
                        searchParams.get('whatsapp_id');
      if (queryUser) {
        localStorage.removeItem(`polla_session_closed_${whatsappId}`);
        setIsSessionClosed(false);
      } else {
        const isClosed = localStorage.getItem(`polla_session_closed_${whatsappId}`) === 'true';
        setIsSessionClosed(isClosed);
      }
    } catch {}
  }, [whatsappId]);

  // Manejador para cerrar la sesión y fijar los pronósticos
  const handleCloseSession = () => {
    try {
      localStorage.setItem(`polla_session_closed_${whatsappId}`, 'true');
      setIsSessionClosed(true);
    } catch (e) {
      console.error(e);
    }
  };

  // Estado de apuestas guardadas del usuario { [partido_id]: 'LOCAL' | 'EMPATE' | 'VISITANTE' }
  const [apuestas, setApuestas] = useState<Record<string | number, PrediccionType>>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [supabaseError, setSupabaseError] = useState<string | null>(null);

  // Estado de conexión a PostgreSQL
  const [postgresStatus, setPostgresStatus] = useState<{
    isConnected: boolean;
    host: string;
    name: string;
    error?: string | null;
  }>({ isConnected: false, host: '', name: '' });

  const checkDatabaseStatus = async () => {
    try {
      const response = await fetch('/api/status');
      if (response.ok) {
        const data = await response.json();
        setPostgresStatus({
          isConnected: data.isPostgresConnected,
          host: data.dbDetails?.host || '',
          name: data.dbDetails?.name || '',
          error: data.dbDetails?.error
        });
      } else {
        setPostgresStatus(prev => ({ ...prev, isConnected: false }));
      }
    } catch {
      setPostgresStatus(prev => ({ ...prev, isConnected: false }));
    }
  };

  useEffect(() => {
    checkDatabaseStatus();
    const interval = setInterval(checkDatabaseStatus, 8000);
    return () => clearInterval(interval);
  }, []);

  // Estados visuales de guardado táctil
  const [savingApuesta, setSavingApuesta] = useState<string | number | null>(null);
  const [recentSaved, setRecentSaved] = useState<Record<string | number, string>>({});
  const [randomizedSuccess, setRandomizedSuccess] = useState<boolean>(false);

  // Pestaña activa ('predicciones' | 'resultados')
  const [viewMode, setViewMode] = useState<'predicciones' | 'resultados'>('predicciones');

  // Menú colapsable de instrucciones SQL de Supabase
  const [showSqlHelp, setShowSqlHelp] = useState<boolean>(false);

  // Estado del nombre de la persona (editable y cargado de Supabase/LocalStorage)
  const [personaNombre, setPersonaNombre] = useState<string>(() => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const queryName = searchParams.get('nombre') || searchParams.get('name');
      if (queryName) {
        return queryName;
      }
      return '';
    } catch {
      return '';
    }
  });
  const [nombreInput, setNombreInput] = useState<string>('');
  const [nombreError, setNombreError] = useState<string | null>(null);
  const [isSavingNombre, setIsSavingNombre] = useState<boolean>(false);
  const [nombreSavedMsg, setNombreSavedMsg] = useState<boolean>(false);

  // Estado de la mini guía interactiva (desplegable)
  const [showGuide, setShowGuide] = useState<boolean>(false);

  // Estados colapsables de fases
  const [openPhases, setOpenPhases] = useState<Record<string, boolean>>({
    'Fase de Grupos': false,
    'Dieciseisavos de Final': false,
    'Octavos de Final': false,
    'Cuartos de Final': false,
    'Semifinales': false,
    'Tercer Puesto': false,
    'Gran Final': false
  });

  // Marcadores simulados (para probar puntos en la pestaña "Resultados y Puntos")
  const [simulatedScores, setSimulatedScores] = useState<Record<string | number, { L: number; V: number }>>({
    1: { L: 2, V: 1 },  // Argentina vs Arabia Saudita
    2: { L: 3, V: 0 },  // Francia vs Polonia
    4: { L: 4, V: 1 },  // Brasil vs Camerún
    5: { L: 2, V: 0 },  // España vs Japón
    7: { L: 1, V: 1 },  // Inglaterra vs EEUU
    8: { L: 1, V: 2 },  // Marruecos vs Ecuador
    10: { L: 2, V: 2 }, // Colombia vs Italia
    11: { L: 3, V: 1 }  // Alemania vs Canadá
  });

  // Estado para simular resultados de demostración (apagado por defecto)
  const [simulateResults, setSimulateResults] = useState<boolean>(false);

  // Marcadores reales oficiales (por defecto vacíos porque no ha empezado el mundial real de 2026)
  const [officialScores, setOfficialScores] = useState<Record<string | number, { L: number; V: number; finalizado: boolean }>>(() => {
    try {
      const saved = localStorage.getItem('polla_official_scores_2026');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Estado dinámico de partidos cargados desde la tabla 'partidos' de Supabase
  const [partidos, setPartidos] = useState<Partido[]>(() => {
    try {
      const saved = localStorage.getItem('polla_partidos_list');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isSyncingScores, setIsSyncingScores] = useState<boolean>(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  // Función para sincronizar partidos y resultados en tiempo real desde PostgreSQL (tabla 'partidos')
  const fetchOfficialScores = async () => {
    setIsSyncingScores(true);
    setSyncStatusMsg("Sincronizando partidos y resultados oficiales con PostgreSQL...");
    
    let logroSincronizarPartidos = false;

    try {
      const response = await fetch('/api/partidos');
      if (!response.ok) {
        throw new Error(await response.text());
      }
      const dbData = await response.json();

      if (dbData && dbData.length > 0) {
        setPartidos(dbData);
        localStorage.setItem('polla_partidos_list', JSON.stringify(dbData));

        // Sincronizar también officialScores a partir de estos partidos
        const fetchedScores: Record<string | number, { L: number; V: number; finalizado: boolean }> = {};
        dbData.forEach((item: any) => {
          if (item.estado === 'finalizado' && item.marcador_local !== null && item.marcador_visitante !== null) {
            fetchedScores[item.id] = {
              L: Number(item.marcador_local),
              V: Number(item.marcador_visitante),
              finalizado: true
            };
          }
        });

        setOfficialScores(fetchedScores);
        localStorage.setItem('polla_official_scores_2026', JSON.stringify(fetchedScores));
        logroSincronizarPartidos = true;
        setSyncStatusMsg("¡Partidos y resultados cargados con éxito desde PostgreSQL! ✓");
      } else {
        setPartidos([]);
        localStorage.removeItem('polla_partidos_list');
        setSyncStatusMsg("La base de datos de PostgreSQL está vacía. Lista para recibir registros.");
      }
    } catch (err: any) {
      console.warn("Fallo cargando de PostgreSQL /api/partidos:", err.message || err);
      setSyncStatusMsg(`Sincronización. Base de datos no conectada (${err.message || String(err)}).`);
    }

    if (logroSincronizarPartidos) {
      setIsSyncingScores(false);
      return;
    }

    // Fallback de datos locales offline
    try {
      const saved = localStorage.getItem('polla_partidos_list');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.length > 0) {
          setPartidos(parsed);
          setSyncStatusMsg("Sincronizado offline. Se cargaron los partidos guardados localmente.");
        }
      }
    } catch (e) {
      // safe fallback
    }
    setIsSyncingScores(false);
  };

  const autoSeedMatches = async () => {
    setIsSyncingScores(true);
    setSyncStatusMsg("Sembrando 104 partidos del Mundial 2026 en PostgreSQL...");
    try {
      const res = await fetch("/api/partidos/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchData: initialPartidos })
      });
      if (res.ok) {
        setSyncStatusMsg("¡Partidos sembrados con éxito! ✓");
        await fetchOfficialScores();
      } else {
        throw new Error(await res.text());
      }
    } catch (e: any) {
      setSyncStatusMsg("Error al sembrar partidos: " + e.message);
    } finally {
      setIsSyncingScores(false);
    }
  };

  // Cargar resultados iniciales automáticamente al arrancar
  useEffect(() => {
    fetchOfficialScores();
  }, []);

  // Cargar perfil del usuario (nombre asignado a su número de WhatsApp)
  useEffect(() => {
    if (!whatsappId) return;

    const cargarPerfil = async () => {
      // 0. Revisar primero si viene por parámetro en la URL para capturarlo y guardarlo automáticamente
      let queryName = "";
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const urlName = searchParams.get('nombre') || searchParams.get('name');
        if (urlName) {
          queryName = urlName;
          setPersonaNombre(urlName);
          setNombreInput(urlName);
          localStorage.setItem(`polla_nombre_${whatsappId}`, urlName);
          
          await fetch("/api/perfiles", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ whatsapp_id: whatsappId, nombre: urlName })
          });
          
          setNombreSavedMsg(true);
          setTimeout(() => setNombreSavedMsg(false), 3000);
        }
      } catch (urlErr) {
        console.error("Error leyendo URL params de nombre para inicializar:", urlErr);
      }

      if (queryName) return;

      // 1. Cargar localmente sino vino por URL
      try {
        const saved = localStorage.getItem(`polla_nombre_${whatsappId}`);
        if (saved) {
          setPersonaNombre(saved);
          setNombreInput(saved);
        }
      } catch (e) {
        console.error("Error leyendo LocalStorage para nombre:", e);
      }

      // 2. Intentar descargar de Postgres
      try {
        const res = await fetch(`/api/perfiles/${encodeURIComponent(whatsappId)}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.nombre) {
            setPersonaNombre(data.nombre);
            setNombreInput(data.nombre);
            localStorage.setItem(`polla_nombre_${whatsappId}`, data.nombre);
          }
        }
      } catch (err: any) {
        console.warn("No se pudo cargar el nombre desde PostgreSQL perfiles:", err.message);
      }
    };

    cargarPerfil();
  }, [whatsappId]);

  // Sincronizar el input de texto local con el nombre del perfil
  useEffect(() => {
    setNombreInput(personaNombre);
  }, [personaNombre]);

  // Guardar el nombre de la persona en Postgres y localmente con debounce y autoGuardado inteligente
  const handleSaveNombre = async (nuevoNombre: string) => {
    setNombreError(null);
    setPersonaNombre(nuevoNombre);
    try {
      localStorage.setItem(`polla_nombre_${whatsappId}`, nuevoNombre);
    } catch (e) {
      console.error(e);
    }

    setIsSavingNombre(true);
    try {
      const res = await fetch("/api/perfiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsapp_id: whatsappId, nombre: nuevoNombre })
      });
      if (!res.ok) {
        throw new Error(await res.text());
      }
      setNombreError(null);
      setNombreSavedMsg(true);
      setTimeout(() => setNombreSavedMsg(false), 2000);
    } catch (err: any) {
      console.error("Error directo al guardar nombre en PostgreSQL:", err);
      setNombreError(err.message || String(err));
    } finally {
      setIsSavingNombre(false);
    }
  };

  // Guardado inteligente automático (debounce) tras detener de teclear por 700ms
  useEffect(() => {
    if (nombreInput === personaNombre) return;

    const timer = setTimeout(() => {
      handleSaveNombre(nombreInput);
    }, 700);

    return () => clearTimeout(timer);
  }, [nombreInput, personaNombre]);

  // ============================================================================
  // CARGA DE DATOS DESDE POSTGRESQL O LOCALSTORAGE
  // ============================================================================
  useEffect(() => {
    if (!whatsappId) return;

    const cargarApuestas = async () => {
      setIsLoading(true);
      setSupabaseError(null);

      try {
        const response = await fetch(`/api/apuestas?whatsapp_id=${encodeURIComponent(whatsappId)}`);
        if (!response.ok) {
          throw new Error(await response.text());
        }
        const data = await response.json();
        if (data) {
          const loadedMap: Record<string | number, PrediccionType> = {};
          data.forEach((item: any) => {
            loadedMap[item.partido_id] = item.prediccion as PrediccionType;
          });
          setApuestas(loadedMap);
          localStorage.setItem(`polla_apuestas_${whatsappId}`, JSON.stringify(loadedMap));
        }
      } catch (err: any) {
        console.error("Error al cargar de PostgreSQL:", err);
        setSupabaseError(`No se pudo conectar a PostgreSQL (${err.message || String(err)}). Se están mostrando datos offline.`);
        
        // Fallback robusto a localStorage
        try {
          const saved = localStorage.getItem(`polla_apuestas_${whatsappId}`);
          if (saved) setApuestas(JSON.parse(saved));
        } catch {}
      } finally {
        setIsLoading(false);
      }
    };

    cargarApuestas();
  }, [whatsappId]);

  // Actualizar la barra de texto temporal si cambia el ID de usuario activo
  useEffect(() => {
    setTempWhatsappInput(whatsappId);
  }, [whatsappId]);


  // ============================================================================
  // MODELADO DE PARTIDOS EN LA COPA MUNDIAL 2026
  // ============================================================================
  const initialPartidos: Partido[] = [
    // Fase de Grupos
    { id: 1, equipo_local: 'México', equipo_visitante: 'Sudáfrica', fecha_hora: '2026-06-11T13:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 2, equipo_local: 'Corea del Sur', equipo_visitante: 'República Checa', fecha_hora: '2026-06-11T20:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 3, equipo_local: 'Canadá', equipo_visitante: 'Bosnia y Herzegovina', fecha_hora: '2026-06-12T15:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 4, equipo_local: 'Estados Unidos', equipo_visitante: 'Paraguay', fecha_hora: '2026-06-12T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 5, equipo_local: 'Haití', equipo_visitante: 'Escocia', fecha_hora: '2026-06-13T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 6, equipo_local: 'Australia', equipo_visitante: 'Turquía', fecha_hora: '2026-06-13T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 7, equipo_local: 'Brasil', equipo_visitante: 'Marruecos', fecha_hora: '2026-06-13T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 8, equipo_local: 'Catar', equipo_visitante: 'Suiza', fecha_hora: '2026-06-13T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 9, equipo_local: 'Costa de Marfil', equipo_visitante: 'Ecuador', fecha_hora: '2026-06-14T19:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 10, equipo_local: 'Alemania', equipo_visitante: 'Curazao', fecha_hora: '2026-06-14T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 11, equipo_local: 'Países Bajos', equipo_visitante: 'Japón', fecha_hora: '2026-06-14T15:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 12, equipo_local: 'Suecia', equipo_visitante: 'Túnez', fecha_hora: '2026-06-14T20:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 13, equipo_local: 'Arabia Saudita', equipo_visitante: 'Uruguay', fecha_hora: '2026-06-15T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 14, equipo_local: 'España', equipo_visitante: 'Cabo Verde', fecha_hora: '2026-06-15T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 15, equipo_local: 'Irán', equipo_visitante: 'Nueva Zelanda', fecha_hora: '2026-06-15T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 16, equipo_local: 'Bélgica', equipo_visitante: 'Egipto', fecha_hora: '2026-06-15T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 17, equipo_local: 'Francia', equipo_visitante: 'Senegal', fecha_hora: '2026-06-16T15:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 18, equipo_local: 'Irak', equipo_visitante: 'Noruega', fecha_hora: '2026-06-16T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 19, equipo_local: 'Argentina', equipo_visitante: 'Argelia', fecha_hora: '2026-06-16T20:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 20, equipo_local: 'Austria', equipo_visitante: 'Jordania', fecha_hora: '2026-06-16T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 21, equipo_local: 'Ghana', equipo_visitante: 'Panamá', fecha_hora: '2026-06-17T19:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 22, equipo_local: 'Inglaterra', equipo_visitante: 'Croacia', fecha_hora: '2026-06-17T15:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 23, equipo_local: 'Portugal', equipo_visitante: 'República Democrática del Congo', fecha_hora: '2026-06-17T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 24, equipo_local: 'Uzbekistán', equipo_visitante: 'Colombia', fecha_hora: '2026-06-17T20:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 25, equipo_local: 'República Checa', equipo_visitante: 'Sudáfrica', fecha_hora: '2026-06-18T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 26, equipo_local: 'Suiza', equipo_visitante: 'Bosnia y Herzegovina', fecha_hora: '2026-06-18T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 27, equipo_local: 'Canadá', equipo_visitante: 'Catar', fecha_hora: '2026-06-18T15:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 28, equipo_local: 'México', equipo_visitante: 'Corea del Sur', fecha_hora: '2026-06-18T19:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 29, equipo_local: 'Brasil', equipo_visitante: 'Haití', fecha_hora: '2026-06-19T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 30, equipo_local: 'Escocia', equipo_visitante: 'Marruecos', fecha_hora: '2026-06-19T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 31, equipo_local: 'Turquía', equipo_visitante: 'Paraguay', fecha_hora: '2026-06-19T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 32, equipo_local: 'Estados Unidos', equipo_visitante: 'Australia', fecha_hora: '2026-06-19T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 33, equipo_local: 'Alemania', equipo_visitante: 'Costa de Marfil', fecha_hora: '2026-06-20T16:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 34, equipo_local: 'Ecuador', equipo_visitante: 'Curazao', fecha_hora: '2026-06-20T19:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 35, equipo_local: 'Países Bajos', equipo_visitante: 'Suecia', fecha_hora: '2026-06-20T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 36, equipo_local: 'Túnez', equipo_visitante: 'Japón', fecha_hora: '2026-06-20T22:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 37, equipo_local: 'Uruguay', equipo_visitante: 'Cabo Verde', fecha_hora: '2026-06-21T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 38, equipo_local: 'España', equipo_visitante: 'Arabia Saudita', fecha_hora: '2026-06-21T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 39, equipo_local: 'Bélgica', equipo_visitante: 'Irán', fecha_hora: '2026-06-21T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 40, equipo_local: 'Nueva Zelanda', equipo_visitante: 'Egipto', fecha_hora: '2026-06-21T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 41, equipo_local: 'Noruega', equipo_visitante: 'Senegal', fecha_hora: '2026-06-22T20:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 42, equipo_local: 'Francia', equipo_visitante: 'Irak', fecha_hora: '2026-06-22T17:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 43, equipo_local: 'Argentina', equipo_visitante: 'Austria', fecha_hora: '2026-06-22T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 44, equipo_local: 'Jordania', equipo_visitante: 'Argelia', fecha_hora: '2026-06-22T20:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 45, equipo_local: 'Inglaterra', equipo_visitante: 'Ghana', fecha_hora: '2026-06-23T16:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 46, equipo_local: 'Panamá', equipo_visitante: 'Croacia', fecha_hora: '2026-06-23T19:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 47, equipo_local: 'Portugal', equipo_visitante: 'Uzbekistán', fecha_hora: '2026-06-23T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 48, equipo_local: 'Colombia', equipo_visitante: 'República Democrática del Congo', fecha_hora: '2026-06-23T20:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 49, equipo_local: 'Escocia', equipo_visitante: 'Brasil', fecha_hora: '2026-06-24T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 50, equipo_local: 'Marruecos', equipo_visitante: 'Haití', fecha_hora: '2026-06-24T15:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 51, equipo_local: 'Suiza', equipo_visitante: 'Canadá', fecha_hora: '2026-06-24T12:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 52, equipo_local: 'Bosnia y Herzegovina', equipo_visitante: 'Catar', fecha_hora: '2026-06-24T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 53, equipo_local: 'República Checa', equipo_visitante: 'México', fecha_hora: '2026-06-24T19:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 54, equipo_local: 'Sudáfrica', equipo_visitante: 'Corea del Sur', fecha_hora: '2026-06-24T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 55, equipo_local: 'Curazao', equipo_visitante: 'Costa de Marfil', fecha_hora: '2026-06-25T16:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 56, equipo_local: 'Ecuador', equipo_visitante: 'Alemania', fecha_hora: '2026-06-25T19:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 57, equipo_local: 'Japón', equipo_visitante: 'Suecia', fecha_hora: '2026-06-25T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 58, equipo_local: 'Túnez', equipo_visitante: 'Países Bajos', fecha_hora: '2026-06-25T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 59, equipo_local: 'Turquía', equipo_visitante: 'Estados Unidos', fecha_hora: '2026-06-25T19:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 60, equipo_local: 'Paraguay', equipo_visitante: 'Australia', fecha_hora: '2026-06-25T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 61, equipo_local: 'Noruega', equipo_visitante: 'Francia', fecha_hora: '2026-06-26T15:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 62, equipo_local: 'Senegal', equipo_visitante: 'Irak', fecha_hora: '2026-06-26T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 63, equipo_local: 'Egipto', equipo_visitante: 'Irán', fecha_hora: '2026-06-26T20:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 64, equipo_local: 'Nueva Zelanda', equipo_visitante: 'Bélgica', fecha_hora: '2026-06-26T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 65, equipo_local: 'Cabo Verde', equipo_visitante: 'Arabia Saudita', fecha_hora: '2026-06-26T19:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 66, equipo_local: 'Uruguay', equipo_visitante: 'España', fecha_hora: '2026-06-26T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 67, equipo_local: 'Panamá', equipo_visitante: 'Inglaterra', fecha_hora: '2026-06-27T17:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 68, equipo_local: 'Croacia', equipo_visitante: 'Ghana', fecha_hora: '2026-06-27T20:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 69, equipo_local: 'Argelia', equipo_visitante: 'Austria', fecha_hora: '2026-06-27T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 70, equipo_local: 'Jordania', equipo_visitante: 'Argentina', fecha_hora: '2026-06-27T18:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 71, equipo_local: 'Colombia', equipo_visitante: 'Portugal', fecha_hora: '2026-06-27T19:30:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    { id: 72, equipo_local: 'República Democrática del Congo', equipo_visitante: 'Uzbekistán', fecha_hora: '2026-06-27T22:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },

    // Dieciseisavos de Final (73 a 88)
    { id: 73, equipo_local: '1A', equipo_visitante: '3º Mejor 1', fecha_hora: '2026-06-29T15:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 74, equipo_local: '2A', equipo_visitante: '2B', fecha_hora: '2026-06-29T19:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 75, equipo_local: '1B', equipo_visitante: '3º Mejor 2', fecha_hora: '2026-06-30T15:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 76, equipo_local: '1C', equipo_visitante: '3º Mejor 3', fecha_hora: '2026-06-30T19:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 77, equipo_local: '1D', equipo_visitante: '3º Mejor 4', fecha_hora: '2026-07-01T15:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 78, equipo_local: '2C', equipo_visitante: '2D', fecha_hora: '2026-07-01T19:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 79, equipo_local: '1E', equipo_visitante: '3º Mejor 5', fecha_hora: '2026-07-02T15:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 80, equipo_local: '1F', equipo_visitante: '2E', fecha_hora: '2026-07-02T19:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 81, equipo_local: '1G', equipo_visitante: '3º Mejor 6', fecha_hora: '2026-07-03T15:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 82, equipo_local: '2F', equipo_visitante: '2G', fecha_hora: '2026-07-03T19:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 83, equipo_local: '1H', equipo_visitante: '3º Mejor 7', fecha_hora: '2026-07-04T15:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 84, equipo_local: '1I', equipo_visitante: '3º Mejor 8', fecha_hora: '2026-07-04T19:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 85, equipo_local: '2H', equipo_visitante: '2I', fecha_hora: '2026-07-05T15:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 86, equipo_local: '1J', equipo_visitante: '2K', fecha_hora: '2026-07-05T19:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 87, equipo_local: '1K', equipo_visitante: '2L', fecha_hora: '2026-07-06T15:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },
    { id: 88, equipo_local: '1L', equipo_visitante: '2J', fecha_hora: '2026-07-06T19:00:00Z', estado: 'pendiente', fase: 'Dieciseisavos de Final' },

    // Octavos de Final (89 a 96)
    { id: 89, equipo_local: 'Ganador 73', equipo_visitante: 'Ganador 74', fecha_hora: '2026-07-08T15:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
    { id: 90, equipo_local: 'Ganador 75', equipo_visitante: 'Ganador 76', fecha_hora: '2026-07-08T19:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
    { id: 91, equipo_local: 'Ganador 77', equipo_visitante: 'Ganador 78', fecha_hora: '2026-07-09T15:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
    { id: 92, equipo_local: 'Ganador 79', equipo_visitante: 'Ganador 80', fecha_hora: '2026-07-09T19:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
    { id: 93, equipo_local: 'Ganador 81', equipo_visitante: 'Ganador 82', fecha_hora: '2026-07-10T15:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
    { id: 94, equipo_local: 'Ganador 83', equipo_visitante: 'Ganador 84', fecha_hora: '2026-07-10T19:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
    { id: 95, equipo_local: 'Ganador 85', equipo_visitante: 'Ganador 86', fecha_hora: '2026-07-11T15:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
    { id: 96, equipo_local: 'Ganador 87', equipo_visitante: 'Ganador 88', fecha_hora: '2026-07-11T19:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },

    // Cuartos de Final (97 a 100)
    { id: 97, equipo_local: 'Ganador 89', equipo_visitante: 'Ganador 90', fecha_hora: '2026-07-13T15:00:00Z', estado: 'pendiente', fase: 'Cuartos de Final' },
    { id: 98, equipo_local: 'Ganador 91', equipo_visitante: 'Ganador 92', fecha_hora: '2026-07-13T19:00:00Z', estado: 'pendiente', fase: 'Cuartos de Final' },
    { id: 99, equipo_local: 'Ganador 93', equipo_visitante: 'Ganador 94', fecha_hora: '2026-07-14T15:00:00Z', estado: 'pendiente', fase: 'Cuartos de Final' },
    { id: 100, equipo_local: 'Ganador 95', equipo_visitante: 'Ganador 96', fecha_hora: '2026-07-14T19:00:00Z', estado: 'pendiente', fase: 'Cuartos de Final' },

    // Semifinales (101 a 102)
    { id: 101, equipo_local: 'Ganador 97', equipo_visitante: 'Ganador 99', fecha_hora: '2026-07-16T19:00:00Z', estado: 'pendiente', fase: 'Semifinales' },
    { id: 102, equipo_local: 'Ganador 98', equipo_visitante: 'Ganador 100', fecha_hora: '2026-07-17T19:00:00Z', estado: 'pendiente', fase: 'Semifinales' },

    // Tercer Puesto (103)
    { id: 103, equipo_local: 'Perdedor 101', equipo_visitante: 'Perdedor 102', fecha_hora: '2026-07-18T15:00:00Z', estado: 'pendiente', fase: 'Tercer Puesto' },

    // Gran Final (104)
    { id: 104, equipo_local: 'Ganador 101', equipo_visitante: 'Ganador 102', fecha_hora: '2026-07-19T19:00:00Z', estado: 'pendiente', fase: 'Gran Final' }
  ];

  const flags: Record<string, string> = {
    'Argentina': '🇦🇷', 'Brasil': '🇧🇷', 'México': '🇲🇽', 'Ecuador': '🇪🇨',
    'Alemania': '🇩🇪', 'España': '🇪🇸', 'Francia': '🇫🇷', 'Inglaterra': '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    'Italia': '🇮🇹', 'Estados Unidos': '🇺🇸', 'Japón': '🇯🇵', 'Marruecos': '🇲🇦',
    'Croacia': '🇭🇷', 'Portugal': '🇵🇹', 'Uruguay': '🇺🇾', 'Canadá': '🇨🇦',
    'Colombia': '🇨🇴', 'Chile': '🇨🇱', 'Bélgica': '🇧🇪', 'Países Bajos': '🇳🇱',
    'Arabia Saudita': '🇸🇦', 'Senegal': '🇸🇳', 'Polonia': '🇵🇱', 'Camerún': '🇨🇲',
    'Sudáfrica': '🇿🇦', 'Corea del Sur': '🇰🇷', 'República Checa': '🇨🇿',
    'Bosnia y Herzegovina': '🇧🇦', 'Paraguay': '🇵🇾', 'Haití': '🇭🇹',
    'Escocia': '🏴󠁧󠁢󠁳󠁣󠁴󠁿', 'Australia': '🇦🇺', 'Turquía': '🇹🇷',
    'Catar': '🇶🇦', 'Suiza': '🇨🇭', 'Costa de Marfil': '🇨🇮',
    'Curazao': '🇨🇼', 'Suecia': '🇸🇪', 'Túnez': '🇹🇳', 'Cabo Verde': '🇨🇻',
    'Irán': '🇮🇷', 'Nueva Zelanda': '🇳🇿', 'Egipto': '🇪🇬', 'Irak': '🇮🇶',
    'Noruega': '🇳🇴', 'Argelia': '🇩🇿', 'Austria': '🇦🇹', 'Jordania': '🇯🇴',
    'Ghana': '🇬🇭', 'Panamá': '🇵🇦', 'República Democrática del Congo': '🇨🇩',
    'Uzbekistán': '🇺🇿'
  };

  const teamPower: Record<string, number> = {
    'Argentina': 100, 'Brasil': 98, 'Francia': 95, 'Inglaterra': 94,
    'España': 92, 'Alemania': 90, 'Italia': 88, 'Colombia': 85,
    'Ecuador': 80, 'Estados Unidos': 75, 'Marruecos': 70, 'Polonia': 65,
    'Japón': 60, 'Arabia Saudita': 50, 'Camerún': 45, 'Canadá': 40
  };

  const abbrevs: Record<string, string> = {
    'Argentina': 'ARG', 'Brasil': 'BRA', 'México': 'MEX', 'Ecuador': 'ECU',
    'Alemania': 'GER', 'España': 'ESP', 'Francia': 'FRA', 'Inglaterra': 'ENG',
    'Italia': 'ITA', 'Estados Unidos': 'USA', 'Japón': 'JPN', 'Marruecos': 'MAR',
    'Croacia': 'CRO', 'Portugal': 'POR', 'Uruguay': 'URU', 'Canadá': 'CAN',
    'Colombia': 'COL', 'Chile': 'CHI', 'Bélgica': 'BEL', 'Países Bajos': 'NED',
    'Arabia Saudita': 'KSA', 'Senegal': 'SEN', 'Polonia': 'POL', 'Camerún': 'CMR',
    'Sudáfrica': 'RSA', 'Corea del Sur': 'KOR', 'República Checa': 'CZE',
    'Bosnia y Herzegovina': 'BIH', 'Paraguay': 'PAR', 'Haití': 'HAI',
    'Escocia': 'SCO', 'Australia': 'AUS', 'Turquía': 'TUR',
    'Catar': 'QAT', 'Suiza': 'SUI', 'Costa de Marfil': 'CIV',
    'Curazao': 'CUW', 'Suecia': 'SWE', 'Túnez': 'TUN', 'Cabo Verde': 'CPV',
    'Irán': 'IRN', 'Nueva Zelanda': 'NZL', 'Egipto': 'EGY', 'Irak': 'IRQ',
    'Noruega': 'NOR', 'Argelia': 'ALG', 'Austria': 'AUT', 'Jordania': 'JOR',
    'Ghana': 'GHA', 'Panamá': 'PAN', 'República Democrática del Congo': 'COD',
    'Uzbekistán': 'UZB'
  };


  const getFlagEmoji = (countryName: string, partido?: Partido, isLocal: boolean = true): ReactNode => {
    let flagVal = '';
    if (partido) {
      const dbFlag = isLocal ? partido.flag_local : partido.flag_visitante;
      if (dbFlag) flagVal = dbFlag.trim();
    }
    
    if (!flagVal) {
      const norm = countryName.trim();
      if (flags[norm]) {
        flagVal = flags[norm];
      } else {
        for (const [key, val] of Object.entries(flags)) {
          if (norm.toLowerCase().includes(key.toLowerCase())) {
            flagVal = val;
            break;
          }
        }
      }
    }

    if (!flagVal) {
      flagVal = '⚽';
    }

    const isUrl = typeof flagVal === 'string' && (
      flagVal.startsWith('http://') || 
      flagVal.startsWith('https://') || 
      flagVal.startsWith('/') || 
      (flagVal.includes('/') && flagVal.includes('.'))
    );

    if (isUrl) {
      return (
        <img 
          src={flagVal} 
          alt={countryName} 
          className="w-12 h-8 object-cover rounded shadow-md border border-[#0d4727]/30 inline-block align-middle" 
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      );
    }

    return flagVal;
  };

  const getTeamInitials = (countryName: string): string => {
    const norm = countryName.trim();
    if (abbrevs[norm]) return abbrevs[norm];
    for (const [key, val] of Object.entries(abbrevs)) {
      if (norm.toLowerCase().includes(key.toLowerCase())) return val;
    }
    return countryName.slice(0, 3).toUpperCase();
  };

  const formatMatchDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      const options: Intl.DateTimeFormatOptions = {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      };
      const formatted = date.toLocaleDateString('es-ES', options);
      return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    } catch {
      return dateString;
    }
  };

  // ============================================================================
  // CÁLCULO EN TIEMPO REAL DE GRUPOS Y LLAVES SEGÚN APUESTAS
  // ============================================================================
  const getGroupStandings = (groupName: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J' | 'K' | 'L', partidosList: Partido[], currentApuestas: Record<string | number, PrediccionType>) => {
    const groupTeamsMap: Record<string, string[]> = {
      'A': ['México', 'Sudáfrica', 'Corea del Sur', 'República Checa'],
      'B': ['Canadá', 'Bosnia y Herzegovina', 'Catar', 'Suiza'],
      'C': ['Haití', 'Escocia', 'Brasil', 'Marruecos'],
      'D': ['Estados Unidos', 'Paraguay', 'Australia', 'Turquía'],
      'E': ['Costa de Marfil', 'Ecuador', 'Alemania', 'Curazao'],
      'F': ['Países Bajos', 'Japón', 'Suecia', 'Túnez'],
      'G': ['Irán', 'Nueva Zelanda', 'Bélgica', 'Egipto'],
      'H': ['Arabia Saudita', 'Uruguay', 'España', 'Cabo Verde'],
      'I': ['Francia', 'Senegal', 'Irak', 'Noruega'],
      'J': ['Argentina', 'Argelia', 'Austria', 'Jordania'],
      'K': ['Ghana', 'Panamá', 'Inglaterra', 'Croacia'],
      'L': ['Portugal', 'República Democrática del Congo', 'Uzbekistán', 'Colombia']
    };

    const teams = groupTeamsMap[groupName];
    const pts: Record<string, number> = {};
    teams.forEach(t => { pts[t] = 0; });

    const matchIds = partidosList
      .filter(p => {
        const faseLower = String(p.fase || '').toLowerCase();
        return (faseLower.includes('grupo') || faseLower.includes('group')) && 
               teams.includes(p.equipo_local) && 
               teams.includes(p.equipo_visitante);
      })
      .map(p => p.id);

    matchIds.forEach(matchId => {
      const match = partidosList.find(p => String(p.id) === String(matchId));
      if (!match) return;

      const prediction = currentApuestas[matchId] || currentApuestas[String(matchId)];
      let homeWin = false;
      let isDraw = false;
      let awayWin = false;
      let played = false;

      // Priorizar el pronóstico del usuario para calcular las llaves, si no, usar marcadores simulados
      if (prediction) {
        played = true;
        if (prediction === 'LOCAL') homeWin = true;
        else if (prediction === 'EMPATE') isDraw = true;
        else if (prediction === 'VISITANTE') awayWin = true;
      } else {
        const score = simulatedScores[matchId];
        if (score) {
          played = true;
          if (score.L > score.V) homeWin = true;
          else if (score.L < score.V) awayWin = true;
          else isDraw = true;
        }
      }

      if (played) {
        if (homeWin) {
          pts[match.equipo_local] += 3;
        } else if (awayWin) {
          pts[match.equipo_visitante] += 3;
        } else if (isDraw) {
          pts[match.equipo_local] += 1;
          pts[match.equipo_visitante] += 1;
        }
      }
    });

    return [...teams].sort((teamA, teamB) => {
      const pDiff = pts[teamB] - pts[teamA];
      if (pDiff !== 0) return pDiff;
      // Desempate por poder del equipo (simulado)
      return (teamPower[teamB] || 0) - (teamPower[teamA] || 0);
    });
  };

  const getResolvedPartidos = (rawPartidos: Partido[], currentApuestas: Record<string | number, PrediccionType>): Partido[] => {
      // 1. Validar entrada
      if (!rawPartidos || !Array.isArray(rawPartidos)) return [];

      const resolved = rawPartidos.map(p => ({ ...p }));

      // 2. Definir Standings de los 12 grupos
      const standings: Record<string, string[]> = {
          A: getGroupStandings('A', resolved, currentApuestas),
          B: getGroupStandings('B', resolved, currentApuestas),
          C: getGroupStandings('C', resolved, currentApuestas),
          D: getGroupStandings('D', resolved, currentApuestas),
          E: getGroupStandings('E', resolved, currentApuestas),
          F: getGroupStandings('F', resolved, currentApuestas),
          G: getGroupStandings('G', resolved, currentApuestas),
          H: getGroupStandings('H', resolved, currentApuestas),
          I: getGroupStandings('I', resolved, currentApuestas),
          J: getGroupStandings('J', resolved, currentApuestas),
          K: getGroupStandings('K', resolved, currentApuestas),
          L: getGroupStandings('L', resolved, currentApuestas)
      };

      // Helper para calcular puntos de un equipo en la fase de grupos para desempate de mejores terceros
      const getTeamPoints = (teamName: string, matches: Partido[]): number => {
          let points = 0;
          matches.forEach(p => {
              if (p.fase !== 'Fase de Grupos') return;
              if (p.equipo_local !== teamName && p.equipo_visitante !== teamName) return;
              
              const pIdStr = String(p.id);
              const prediction = currentApuestas[pIdStr] || currentApuestas[p.id];
              let homeWin = false;
              let isDraw = false;
              let awayWin = false;
              let played = false;

              if (prediction) {
                  played = true;
                  if (prediction === 'LOCAL') homeWin = true;
                  else if (prediction === 'EMPATE') isDraw = true;
                  else if (prediction === 'VISITANTE') awayWin = true;
              } else {
                  const score = (typeof simulatedScores !== 'undefined') ? (simulatedScores[pIdStr] || simulatedScores[p.id]) : null;
                  if (score) {
                      played = true;
                      if (score.L > score.V) homeWin = true;
                      else if (score.L < score.V) awayWin = true;
                      else isDraw = true;
                  }
              }

              if (played) {
                  const isLocal = p.equipo_local === teamName;
                  if (homeWin) {
                      if (isLocal) points += 3;
                  } else if (awayWin) {
                      if (!isLocal) points += 3;
                  } else if (isDraw) {
                      points += 1;
                  }
              }
          });
          return points;
      };

      // Obtener los 8 mejores terceros de los 12 grupos
      const thirdPlaceTeams = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'].map(gr => {
          const team = (standings[gr] && standings[gr][2]) ? standings[gr][2] : `3º ${gr}`;
          const ptsVal = getTeamPoints(team, resolved);
          const power = teamPower[team] || 0;
          return { team, pts: ptsVal, power };
      });

      // Ordenar terceros por puntos descente y luego poder de equipo
      thirdPlaceTeams.sort((a, b) => {
          if (b.pts !== a.pts) return b.pts - a.pts;
          return b.power - a.power;
      });

      const bestThirds = thirdPlaceTeams.slice(0, 8).map(x => x.team);

      const getTeamByPlaceholder = (code: string): string => {
          if (code.startsWith('3º Mejor ')) {
              const idx = parseInt(code.replace('3º Mejor ', ''), 10) - 1;
              return bestThirds[idx] || code;
          }
          const pos = code.startsWith('1') ? 0 : 1;
          const gr = code.slice(1);
          return (standings[gr] && standings[gr][pos]) ? standings[gr][pos] : `? ${code}`;
      };

      const getKnockoutWinner = (matchId: string | number, placeholder: string): string => {
          const match = resolved.find(p => String(p.id) === String(matchId));
          if (!match) return placeholder;

          const prediction = currentApuestas[matchId] || currentApuestas[String(matchId)];
          if (prediction === 'LOCAL') return match.equipo_local;
          if (prediction === 'VISITANTE') return match.equipo_visitante;
          
          const score = (typeof simulatedScores !== 'undefined') ? (simulatedScores[matchId] || simulatedScores[String(matchId)]) : null;
          return score ? (score.L >= score.V ? match.equipo_local : match.equipo_visitante) : placeholder;
      };

      const getKnockoutLoser = (matchId: string | number, placeholder: string): string => {
          const match = resolved.find(p => String(p.id) === String(matchId));
          if (!match) return placeholder;

          const prediction = currentApuestas[matchId] || currentApuestas[String(matchId)];
          if (prediction === 'LOCAL') return match.equipo_visitante;
          if (prediction === 'VISITANTE') return match.equipo_local;
          
          const score = (typeof simulatedScores !== 'undefined') ? (simulatedScores[matchId] || simulatedScores[String(matchId)]) : null;
          return score ? (score.L >= score.V ? match.equipo_visitante : match.equipo_local) : placeholder;
      };

      // 3. Aplicar lógica de Fases
      resolved.forEach(p => {
          const pIdStr = String(p.id);

          // Dieciseisavos de Final (73 a 88)
          const dieciseisavosMap: Record<string, { local: string, visit: string }> = {
              '73': { local: '1A', visit: '3º Mejor 1' },
              '74': { local: '2A', visit: '2B' },
              '75': { local: '1B', visit: '3º Mejor 2' },
              '76': { local: '1C', visit: '3º Mejor 3' },
              '77': { local: '1D', visit: '3º Mejor 4' },
              '78': { local: '2C', visit: '2D' },
              '79': { local: '1E', visit: '3º Mejor 5' },
              '80': { local: '1F', visit: '2E' },
              '81': { local: '1G', visit: '3º Mejor 6' },
              '82': { local: '2F', visit: '2G' },
              '83': { local: '1H', visit: '3º Mejor 7' },
              '84': { local: '1I', visit: '3º Mejor 8' },
              '85': { local: '2H', visit: '2I' },
              '86': { local: '1J', visit: '2K' },
              '87': { local: '1K', visit: '2L' },
              '88': { local: '1L', visit: '2J' }
          };

          if (dieciseisavosMap[pIdStr]) {
              p.equipo_local = getTeamByPlaceholder(dieciseisavosMap[pIdStr].local);
              p.equipo_visitante = getTeamByPlaceholder(dieciseisavosMap[pIdStr].visit);
          }
          
          // Octavos de final (89 to 96)
          else if (pIdStr === '89') {
              p.equipo_local = getKnockoutWinner(73, 'Ganador 73');
              p.equipo_visitante = getKnockoutWinner(74, 'Ganador 74');
          } else if (pIdStr === '90') {
              p.equipo_local = getKnockoutWinner(75, 'Ganador 75');
              p.equipo_visitante = getKnockoutWinner(76, 'Ganador 76');
          } else if (pIdStr === '91') {
              p.equipo_local = getKnockoutWinner(77, 'Ganador 77');
              p.equipo_visitante = getKnockoutWinner(78, 'Ganador 78');
          } else if (pIdStr === '92') {
              p.equipo_local = getKnockoutWinner(79, 'Ganador 79');
              p.equipo_visitante = getKnockoutWinner(80, 'Ganador 80');
          } else if (pIdStr === '93') {
              p.equipo_local = getKnockoutWinner(81, 'Ganador 81');
              p.equipo_visitante = getKnockoutWinner(82, 'Ganador 82');
          } else if (pIdStr === '94') {
              p.equipo_local = getKnockoutWinner(83, 'Ganador 83');
              p.equipo_visitante = getKnockoutWinner(84, 'Ganador 84');
          } else if (pIdStr === '95') {
              p.equipo_local = getKnockoutWinner(85, 'Ganador 85');
              p.equipo_visitante = getKnockoutWinner(86, 'Ganador 86');
          } else if (pIdStr === '96') {
              p.equipo_local = getKnockoutWinner(87, 'Ganador 87');
              p.equipo_visitante = getKnockoutWinner(88, 'Ganador 88');
          }
          
          // Cuartos de final (97 to 100)
          else if (pIdStr === '97') {
              p.equipo_local = getKnockoutWinner(89, 'Ganador 89');
              p.equipo_visitante = getKnockoutWinner(90, 'Ganador 90');
          } else if (pIdStr === '98') {
              p.equipo_local = getKnockoutWinner(91, 'Ganador 91');
              p.equipo_visitante = getKnockoutWinner(92, 'Ganador 92');
          } else if (pIdStr === '99') {
              p.equipo_local = getKnockoutWinner(93, 'Ganador 93');
              p.equipo_visitante = getKnockoutWinner(94, 'Ganador 94');
          } else if (pIdStr === '100') {
              p.equipo_local = getKnockoutWinner(95, 'Ganador 95');
              p.equipo_visitante = getKnockoutWinner(96, 'Ganador 96');
          }
          
          // Semifinales (101 to 102)
          else if (pIdStr === '101') {
              p.equipo_local = getKnockoutWinner(97, 'Ganador 97');
              p.equipo_visitante = getKnockoutWinner(99, 'Ganador 99');
          } else if (pIdStr === '102') {
              p.equipo_local = getKnockoutWinner(98, 'Ganador 98');
              p.equipo_visitante = getKnockoutWinner(100, 'Ganador 100');
          }
          
          // Tercer Puesto (103)
          else if (pIdStr === '103') {
              p.equipo_local = getKnockoutLoser(101, 'Perdedor 101');
              p.equipo_visitante = getKnockoutLoser(102, 'Perdedor 102');
          }
          
          // Gran Final (104)
          else if (pIdStr === '104') {
              p.equipo_local = getKnockoutWinner(101, 'Ganador 101');
              p.equipo_visitante = getKnockoutWinner(102, 'Ganador 102');
          }
      });

      return resolved;
  };

  // ============================================================================
  // GUARDAR PRONÓSTICO (LOCALSTORAGE + POSTGRESQL)
  // ============================================================================
  const handleMakePrediction = async (partidoId: string | number, prediction: PrediccionType) => {
    if (!whatsappId) return;

    setSavingApuesta(partidoId);

    // 1. Guardar de forma optimista e instantánea en el estado y localStorage
    setApuestas(prev => {
      const next = { ...prev, [partidoId]: prediction };
      try {
        localStorage.setItem(`polla_apuestas_${whatsappId}`, JSON.stringify(next));
      } catch (err) {
        console.error(err);
      }
      return next;
    });

    setRecentSaved(prev => ({ ...prev, [partidoId]: prediction }));

    setTimeout(() => {
      setSavingApuesta(null);
    }, 200);

    // 2. Intentar subir inmediatamente a Postgres
    try {
      let dbPartidoId: string | number = partidoId;
      const parsedNum = Number(partidoId);
      if (!isNaN(parsedNum) && String(parsedNum) === String(partidoId).trim()) {
        dbPartidoId = parsedNum;
      }

      const res = await fetch("/api/apuestas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          whatsapp_id: whatsappId,
          partido_id: dbPartidoId,
          prediccion: prediction
        })
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }
    } catch (err: any) {
      console.error("Error guardando en PostgreSQL:", err);
      setSupabaseError(`No se pudo subir a PostgreSQL (${err.message || String(err)}). Tu cambio se guardó localmente en este navegador.`);
    }
  };

  const handleRandomizeScores = () => {
    const randomized: Record<string | number, { L: number; V: number }> = {};
    partidos.forEach(p => {
      randomized[p.id] = {
        L: Math.floor(Math.random() * 4),
        V: Math.floor(Math.random() * 3)
      };
    });
    setSimulatedScores(randomized);
  };

  const handleAutoFillRandomPredictions = async () => {
    if (!whatsappId) return;

    const listToRandomize = partidos;
    const newApuestas = { ...apuestas };

    listToRandomize.forEach(p => {
      const options: PrediccionType[] = p.fase === 'Fase de Grupos'
        ? ['LOCAL', 'EMPATE', 'VISITANTE']
        : ['LOCAL', 'VISITANTE'];
      
      const randomValue = options[Math.floor(Math.random() * options.length)];
      newApuestas[p.id] = randomValue;
    });

    setApuestas(newApuestas);
    setRandomizedSuccess(true);
    setTimeout(() => setRandomizedSuccess(false), 3000);

    try {
      localStorage.setItem(`polla_apuestas_${whatsappId}`, JSON.stringify(newApuestas));
    } catch (err) {
      console.error(err);
    }

    setIsLoading(true);
    try {
      const batchData = Object.entries(newApuestas).map(([partidoId, prediction]) => {
        let dbPartidoId: string | number = partidoId;
        const parsedNum = Number(partidoId);
        if (!isNaN(parsedNum) && String(parsedNum) === String(partidoId).trim()) {
          dbPartidoId = parsedNum;
        }
        return {
          partido_id: dbPartidoId,
          prediccion: prediction
        };
      });

      const res = await fetch("/api/apuestas/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          whatsapp_id: whatsappId,
          batchData
        })
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }
    } catch (err: any) {
      console.error("Error guardando autocompletado en PostgreSQL:", err);
      setSupabaseError(`No se pudo subir a PostgreSQL (${err.message || String(err)}). Se guardaron tus pronósticos de forma local.`);
    } finally {
      setIsLoading(false);
    }
  };

  // Para los pronósticos/predicciones (brackets de juego), usamos los partidos dinámicos cargados de PostgreSQL.
  const partidosParaResolver = partidos.map(p => {
    if (simulateResults) {
      return { ...p, estado: 'finalizado' as const };
    }
    const official = officialScores[p.id] || officialScores[String(p.id)];
    if (!simulateResults && official && official.finalizado) {
      return { ...p, estado: 'finalizado' as const };
    }
    return { ...p, estado: 'pendiente' as const };
  });

  // Antes: const resolvedPartidos = getResolvedPartidos(partidosParaResolver, apuestas);
  // CAMBIA A ESTO:
  const resolvedPartidos = getResolvedPartidos(partidosParaResolver, apuestas) || [];

  // Calcular puntos ganados (Simulado o real para pestaña de resultados)
  // Compara los pronósticos del usuario con los partidos de la tabla 'partidos' de Supabase (si está poblada), o con la lista local de respaldo
  let totalPoints = 0;
  let totalHits = 0;
  const currentMatchesListForScores = partidos && partidos.length > 0 ? partidos : resolvedPartidos;

  currentMatchesListForScores.forEach(m => {
    const pred = apuestas[m.id] || apuestas[String(m.id)];
    const isFinished = m.estado === 'finalizado' || m.estado === 'FINISHED' || m.status === 'FINISHED';
    if (pred && isFinished) {
      const score = simulateResults 
        ? (simulatedScores[m.id] || simulatedScores[String(m.id)]) 
        : (officialScores[m.id] || officialScores[String(m.id)]
            ? { L: (officialScores[m.id] || officialScores[String(m.id)]).L, V: (officialScores[m.id] || officialScores[String(m.id)]).V } 
            : (m.marcador_local !== undefined && m.marcador_local !== null && m.marcador_visitante !== undefined && m.marcador_visitante !== null
                ? { L: Number(m.marcador_local), V: Number(m.marcador_visitante) }
                : null
              )
          );
      if (score) {
        let outcome = 'EMPATE';
        if (score.L > score.V) outcome = 'LOCAL';
        else if (score.L < score.V) outcome = 'VISITANTE';

        if (pred === outcome) {
          totalPoints += 3;
          totalHits += 1;
        }
      }
    }
  });

  const phasesList = ['Fase de Grupos', 'Dieciseisavos de Final', 'Octavos de Final', 'Cuartos de Final', 'Semifinales', 'Tercer Puesto', 'Gran Final'];

  if (isSessionClosed) {
    return (
      <div id="polla-app-root" className="min-h-screen bg-stadium-pitch text-gray-100 flex flex-col overflow-x-hidden selection:bg-emerald-500/20">
        
        {/* Cabecera Principal */}
        <header className="bg-gradient-to-b from-[#0a2313]/95 via-[#021008]/98 to-[#020805] border-b border-[#0d3b1f] py-6 px-4 select-none relative z-10 shadow-[0_4px_25px_rgba(0,0,0,0.4)] backdrop-blur-sm">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 animate-bounce-slow">
                <span className="text-4xl filter drop-shadow-[0_4px_10px_rgba(235,214,53,0.4)]">🏆</span>
                <span className="text-2xl -ml-2 -mt-1.5 filter drop-shadow-[0_2px_4px_rgba(16,185,129,0.3)]">⚽</span>
              </div>
              <div className="text-center sm:text-left">
                <h1 className="font-display font-black text-2xl text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-200 to-[#ebd635] leading-none uppercase tracking-tight">
                  Polla Copa 2026
                </h1>
                <p className="text-[10px] text-emerald-400 font-mono tracking-widest uppercase font-bold mt-1.5 flex items-center justify-center sm:justify-start gap-1">
                  <span>🏟️</span><span>ESTADIO VIRTUAL — SINCRONIZACIÓN OFICIAL</span>
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-full px-3 py-1 text-[10px] uppercase tracking-wider font-mono font-bold shadow-sm">
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-ping"></span>
                <span>Conexión Asegurada</span>
              </span>
            </div>
          </div>
        </header>

        {/* Grid de contenido de participación confirmada */}
        <main className="flex-grow max-w-xl w-full mx-auto px-4 py-12 flex flex-col justify-center items-center relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full bg-[#03140a]/92 border border-[#0d4727] p-8 rounded-3xl text-center shadow-2xl relative overflow-hidden backdrop-blur-md"
          >
            {/* Cabezal de luz */}
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 via-[#ebd635] to-teal-500"></div>

            <div className="mx-auto w-16 h-16 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center justify-center mb-6 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <h2 className="font-display font-black text-2xl text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-300 uppercase tracking-tight leading-none">
              ¡Gracias por participar!
            </h2>
            <p className="text-[10px] text-emerald-300 font-mono uppercase tracking-widest font-bold mt-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full w-fit mx-auto">
              Pronósticos Registrados ✓
            </p>

            <div className="mt-8 bg-[#010905] border border-[#0c331d]/60 rounded-2xl p-5 text-left flex flex-col gap-4 shadow-inner">
              <div className="flex gap-3">
                <span className="text-lg bg-[#ebd635]/15 p-1 rounded-md shrink-0 h-fit">🕒</span>
                <div>
                  <h4 className="text-[10px] font-mono text-[#ebd635] uppercase font-black tracking-wide">Plazo de Modificación</h4>
                  <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                    Tienes hasta el <strong className="text-white">día de inicio del Mundial (11 de junio de 2026)</strong> para modificar o actualizar los partidos de tus pronósticos.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-[#0a2617]">
                <span className="text-lg bg-emerald-500/15 p-1 rounded-md shrink-0 h-fit">💬</span>
                <div>
                  <h4 className="text-[10px] font-mono text-emerald-400 uppercase font-black tracking-wide">¿Cómo volver a ingresar?</h4>
                  <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                    Si deseas acceder nuevamente para consultar tus puntajes oficiales o ajustar tus selecciones, puedes hacerlo únicamente utilizando el <strong className="text-[#ebd635]">enlace único de acceso enviado a tu chat de WhatsApp</strong>.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-4">
              <button
                onClick={() => {
                  try {
                    localStorage.removeItem(`polla_session_closed_${whatsappId}`);
                    setIsSessionClosed(false);
                  } catch (e) {
                    console.error(e);
                  }
                }}
                className="w-full bg-gradient-to-r from-[#ebd635] to-[#dbc225] hover:brightness-110 border border-[#ebd635]/30 text-slate-950 font-black text-xs py-3.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg select-none font-sans uppercase tracking-tight active:scale-95"
              >
                <span>🔮</span>
                <span>Ver pronósticos / resultados</span>
              </button>
            </div>

            <div className="mt-6 pt-4 border-t border-[#092917] text-[10px] font-mono text-gray-400 flex items-center justify-center gap-1.5">
              <span>Usuario:</span>
              <span className="text-emerald-300 font-bold bg-[#061e11] border border-[#0c301b] px-2 py-0.5 rounded-md">{whatsappId}</span>
            </div>
          </motion.div>
        </main>

        {/* Pie de página */}
        <footer className="mt-auto py-6 border-t border-[#0b2916] bg-[#010604] text-[10px] font-mono text-emerald-600">
          <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <span>⚽ Polla Copa 2026 — Sincronizada con PostgreSQL ({postgresStatus.name || 'Offline Backup'})</span>
            <span>Actualizado en tiempo real</span>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div id="polla-app-root" className="min-h-screen bg-stadium-pitch text-gray-100 flex flex-col overflow-x-hidden selection:bg-emerald-500/20">
      
      {/* Cabecera Principal */}
      <header className="bg-gradient-to-b from-[#0a2313]/95 via-[#021008]/98 to-[#020805] border-b border-[#0d3b1f] py-6 px-4 select-none relative z-10 shadow-[0_4px_25px_rgba(0,0,0,0.4)] backdrop-blur-sm">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-4xl filter drop-shadow-[0_4px_10px_rgba(235,214,53,0.4)]">🏆</span>
            </div>
            <div className="text-center sm:text-left">
              <h1 className="font-display font-black text-2xl text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-200 to-[#ebd635] leading-none uppercase tracking-tight">
                Polla Copa 2026
              </h1>
              <p className="text-[10px] text-emerald-400 font-mono tracking-widest uppercase font-bold mt-1.5 flex items-center justify-center sm:justify-start gap-1">
                <span>ESTADIO VIRTUAL - EYM ltda.</span>
              </p>
            </div>
          </div>
          

        </div>
      </header>

      {/* Grid del contenido principal */}
      <main className="flex-grow max-w-4xl w-full mx-auto px-4 py-6 flex flex-col relative z-10">

        {/* PANEL DE ESTADO Y DIAGNÓSTICO DE BASE DE DATOS POSTGRESQL */}
        <div className="mb-4 bg-slate-950/80 border border-emerald-500/30 rounded-2xl p-4 shadow-2xl relative overflow-hidden backdrop-blur-md">
          {/* Fondo estético */}
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full filter blur-2xl pointer-events-none"></div>
          
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={`p-2.5 rounded-xl border ${postgresStatus.isConnected ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400' : 'bg-rose-500/10 border-rose-500/40 text-rose-300'}`}>
                <Database className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-black uppercase text-white tracking-wider font-sans">
                    Diagnóstico de Servidor PostgreSQL
                  </h3>
                  <span className={`inline-flex items-center gap-1 text-[9px] uppercase font-mono font-bold px-2 py-0.5 rounded-full border ${postgresStatus.isConnected ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-300 animate-pulse'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${postgresStatus.isConnected ? 'bg-emerald-500' : 'bg-rose-400'}`}></span>
                    {postgresStatus.isConnected ? 'CONECTADO REAL' : 'DESCONECTADO'}
                  </span>
                </div>
                
                <p className="text-[11px] text-gray-300 mt-1 max-w-xl leading-relaxed">
                  {postgresStatus.isConnected 
                    ? `¡Conexión establecida con éxito! Almacenando de forma persistente en host "${postgresStatus.host}" y base de datos "${postgresStatus.name}". Los datos de los usuarios se sincronizan automáticamente.`
                    : `No se puede conectar al servidor PostgreSQL en ${postgresStatus.host || '2.25.130.164'}. Se está usando almacenamiento local temporal autónomo. Asegúrese de que el puerto 5432 esté abierto a internet y la contraseña sea válida.`}
                </p>

                {postgresStatus.error && !postgresStatus.isConnected && (
                  <div className="mt-2 text-[10px] bg-rose-950/40 border border-rose-900/35 text-rose-200 px-2 py-1 rounded font-mono break-all">
                    <strong>Motivo:</strong> {postgresStatus.error}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 w-full md:w-auto mt-2 md:mt-0">
              <button
                type="button"
                onClick={async () => {
                  setSyncStatusMsg("Verificando conexión con el servidor...");
                  await checkDatabaseStatus();
                  await fetchOfficialScores();
                }}
                className="w-full md:w-auto bg-emerald-950 hover:bg-emerald-900 border border-emerald-800/45 text-emerald-300 text-[10px] uppercase font-black tracking-wider px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 select-none"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Probar Enlace</span>
              </button>
            </div>
          </div>
        </div>

        {/* MÓDULO DE IDENTIFICACIÓN DE WHATSAPP */}
        <div className="bg-white/18 border border-white/30 p-4 rounded-2xl mb-4 relative overflow-hidden shadow-xl backdrop-blur-lg transition-all duration-300">
          {/* Luz sutil de fondo */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full filter blur-2xl pointer-events-none"></div>
          
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 relative z-10 mb-4 items-center">
            {/* Registro Unificado (WhatsApp + Nombre) */}
            <div className="md:col-span-9 flex flex-col md:flex-row md:items-center gap-4 bg-black/35 border border-white/10 p-3.5 rounded-xl">
              {/* Información de WhatsApp del Usuario */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="bg-[#ebd635]/20 text-[#ebd635] p-3 rounded-full border border-[#ebd635]/40 shadow-inner">
                  <User className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[9px] font-mono tracking-wider text-[#ebd635] uppercase font-black block">USUARIO / TELÉFONO</span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-xs font-mono font-black text-white shrink-0">{whatsappId}</span>
                    {esLocalMode ? (
                      <span className="inline-flex items-center bg-amber-500/20 border border-amber-500/30 text-amber-300 rounded-full px-1.5 py-0.5 text-[8px] tracking-wider uppercase font-mono font-bold">
                        LOCAL
                      </span>
                    ) : (
                      <span className="inline-flex items-center bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 rounded-full px-1.5 py-0.5 text-[8px] tracking-wider uppercase font-mono font-bold">
                        SYNC
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Input Enfocado para el Nombre */}
              <div className="flex-grow">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[9px] font-mono tracking-wider text-emerald-200 uppercase font-black">NOMBRE COMPLETO</span>
                  {isSavingNombre ? (
                    <span className="text-[8px] text-[#ebd635] animate-pulse font-mono font-bold uppercase tracking-wider flex items-center gap-1">
                      <RefreshCw className="w-2.5 h-2.5 animate-spin" /> GUARDANDO...
                    </span>
                  ) : nombreSavedMsg ? (
                    <span className="text-[8px] text-emerald-400 font-mono font-bold uppercase tracking-wider flex items-center gap-1">
                      ✓ GUARDADO AUTOMÁTICO
                    </span>
                  ) : (
                    <span className="text-[8px] text-gray-400 font-mono font-bold uppercase tracking-wider">
                      GUARDADO INTELIGENTE
                    </span>
                  )}
                </div>
                <div className="relative flex gap-1.5">
                  <input
                    type="text"
                    value={nombreInput}
                    onChange={(e) => setNombreInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleSaveNombre(nombreInput);
                      }
                    }}
                    placeholder="Completa tu nombre de participante..."
                    className="w-full bg-black/40 border border-white/20 hover:border-white/40 focus:border-[#ebd635] text-white text-xs font-bold rounded-xl px-3.5 py-2.5 focus:outline-none transition-all placeholder:text-slate-400/70 placeholder:font-normal focus:shadow-[0_0_12px_rgba(235,214,53,0.15)] shadow-inner"
                  />
                  <button
                    onClick={() => handleSaveNombre(nombreInput)}
                    disabled={isSavingNombre || nombreInput === personaNombre}
                    className="px-4 py-2.5 rounded-xl text-xs font-black uppercase text-black bg-gradient-to-r from-[#ebd635] to-[#dbc225] hover:brightness-110 disabled:opacity-40 disabled:bg-white/10 disabled:text-gray-400 font-sans tracking-tight transition-all cursor-pointer select-none shrink-0"
                    title="Guardar Nombre"
                  >
                    Guardar
                  </button>
                </div>
                {nombreError && (
                  <div className="text-[9px] text-rose-300 font-medium font-mono leading-tight mt-1 items-start gap-1 p-1 bg-red-950/40 border border-red-900/40 rounded">
                    <span className="font-bold">⚠️ Error base de datos:</span> {nombreError}
                  </div>
                )}
              </div>
            </div>

            {/* Columna Contador Pronósticos */}
            <div className="md:col-span-3 flex items-center justify-center bg-white/10 border border-white/20 px-4 py-4 rounded-xl backdrop-blur-md shadow-md h-full min-h-[58px] self-stretch">
              <div className="text-center">
                <span className="font-mono font-black text-2xl text-[#ebd635] leading-none block">
                  {Object.keys(apuestas).length}
                </span>
                <span className="text-[9px] text-white font-sans font-black uppercase tracking-widest leading-none mt-1.5 block">
                  PRONÓSTICOS GUARDADOS
                </span>
              </div>
            </div>
          </div>

          {/* Estado de conexión con Supabase */}
          {isLoading && (
            <div className="flex flex-wrap items-center mt-3 pt-3 border-t border-white/20 justify-between gap-2.5 relative z-10">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-emerald-200 flex items-center gap-1 font-mono">
                  <RefreshCw className="w-3 h-3 animate-spin text-[#ebd635]" />
                  Descargando datos...
                </span>
              </div>
            </div>
          )}

          {/* Botón movido para abajo que ocupa todo el ancho de la sección */}
          <div className="mt-4 relative z-10">
            <button
              onClick={handleCloseSession}
              className="w-full bg-gradient-to-r from-rose-700 via-rose-600 to-red-700 hover:from-rose-600 hover:to-red-650 border border-rose-500/30 text-white font-bold text-xs py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md select-none font-sans tracking-wide active:scale-95"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Cerrar y Guardar Pronósticos</span>
            </button>
          </div>

        </div>

        {/* Selector de pestañas */}
        <div className="grid grid-cols-2 gap-2 mb-4 bg-white/10 p-1.5 rounded-2xl border border-white/25 shrink-0 backdrop-blur-md">
          <button
            onClick={() => setViewMode('predicciones')}
            className={`py-3 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              viewMode === 'predicciones'
                ? 'bg-gradient-to-b from-[#ebd635] to-[#dbc225] text-slate-950 font-black shadow-md shadow-[#ebd635]/20 scale-[1.01]'
                : 'text-white hover:text-white hover:bg-white/10'
            }`}
          >
            <span>🔮</span>
            <span>MIS PRONÓSTICOS</span>
          </button>
          <button
            onClick={() => setViewMode('resultados')}
            className={`py-3 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              viewMode === 'resultados'
                ? 'bg-gradient-to-b from-[#ebd635] to-[#dbc225] text-slate-950 font-black shadow-md shadow-[#ebd635]/20 scale-[1.01]'
                : 'text-white hover:text-white hover:bg-white/10'
            }`}
          >
            <span>📊</span>
            <span>RESULTADOS Y PUNTOS</span>
          </button>
        </div>

        {/* Guía Interactiva Desplegable (Copa 2026) */}
        <div className="bg-white/18 border border-white/30 text-white rounded-2xl mb-4 shadow-xl overflow-hidden backdrop-blur-lg transition-all duration-300">
          <button
            onClick={() => setShowGuide(!showGuide)}
            className="w-full p-4 flex items-center justify-between text-left cursor-pointer focus:outline-none hover:bg-white/5 active:bg-white/10 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-lg">💡</span>
              <div>
                <h4 className="font-display font-black text-xs uppercase tracking-wider text-[#ebd635] leading-none">
                  GUÍA RÁPIDA DE USO: ¿Qué hacer aquí?
                </h4>
                <p className="text-[10px] text-slate-200 mt-1">
                  Haz clic aquí para <strong>{showGuide ? "ocultar" : "ver"}</strong> las instrucciones sencillas de juego.
                </p>
              </div>
            </div>
            {showGuide ? (
              <ChevronUp className="w-4 h-4 text-[#ebd635]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#ebd635]" />
            )}
          </button>

          <AnimatePresence>
            {showGuide && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="border-t border-white/15 bg-white/5 px-4 pb-4 pt-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  {/* Predicciones */}
                  <div className="flex gap-2.5 bg-black/25 p-3 rounded-xl border border-white/10">
                    <span className="text-base select-none mt-0.5">🔮</span>
                    <div className="flex-1">
                      <h5 className="font-bold text-[#ebd635] text-[11px] uppercase tracking-wide">1. Tus Pronósticos</h5>
                      <p className="text-[11px] text-slate-100 mt-1 leading-relaxed">
                        Selecciona por fase y partido a tu elegido en la sección de pronósticos (<strong>Gana Local 1</strong>, <strong>Empate🤝</strong> o <strong>Gana Visita 2</strong>).
                      </p>
                    </div>
                  </div>

                  {/* Resultados */}
                  <div className="flex gap-2.5 bg-black/25 p-3 rounded-xl border border-white/10">
                    <span className="text-base select-none mt-0.5">📊</span>
                    <div className="flex-1">
                      <h5 className="font-bold text-emerald-300 text-[11px] uppercase tracking-wide">2. Tus Resultados</h5>
                      <p className="text-[11px] text-slate-100 mt-1 leading-relaxed">
                        En la sección de resultados se verán tu avance, aciertos reales y puntos acumulados en vivo.
                      </p>
                    </div>
                  </div>

                  {/* Almacenamiento */}
                  <div className="flex gap-2.5 bg-black/25 p-3 rounded-xl border border-white/10">
                    <span className="text-base select-none mt-0.5">💾</span>
                    <div className="flex-1">
                      <h5 className="font-bold text-rose-450 text-[11px] uppercase tracking-wide">3. Guardar Todo</h5>
                      <p className="text-[11px] text-slate-100 mt-1 leading-relaxed">
                        Para guardar y cerrar con éxito, presiona en el botón rojo <strong>"Cerrar y Guardar Pronósticos"</strong> al inicio o al final de la página.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Panel consolidado de puntos de partidos finalizados */}
        {viewMode === 'resultados' && (
          <>
            <div className={`bg-gradient-to-r ${simulateResults ? 'from-emerald-700 to-teal-800' : 'from-[#0b2f1a] to-[#041d10]'} text-white rounded-2xl p-4 shadow-lg mb-4 flex items-center justify-between shrink-0 transition-colors duration-300 border border-emerald-500/20`}>
              <div>
                <p className="text-[9px] uppercase font-mono tracking-wider text-emerald-200">{simulateResults ? '🏟️ Mi Rendimiento Oficial (Simulado)' : '🏟️ Mi Rendimiento Oficial'}</p>
                <h3 className="font-display font-black text-3xl tracking-tight leading-none text-white mt-1">
                  {totalPoints} <span className="text-xs font-semibold text-emerald-200">PTS</span>
                </h3>
                <p className="text-[10px] text-emerald-200 mt-1">
                  Aciertos exactos: <strong>{totalHits} / {resolvedPartidos.filter(p => p.estado === 'finalizado').length}</strong> partidos jugados (3 PTS por acierto de pronóstico)
                </p>
              </div>
              
              <div className="bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 text-[10px] font-mono tracking-tight text-emerald-300">
                {simulateResults ? '🧪 Simulación Activa' : '📂 Datos Reales'}
              </div>
            </div>



            {/* Sincronizador de Resultados Oficiales Reales */}
            {!simulateResults && (
              <div className="bg-white/18 border border-white/30 p-4 rounded-2xl mb-4 shadow-md shrink-0 backdrop-blur-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-display font-extrabold text-[11px] uppercase tracking-wide leading-tight text-emerald-350 flex items-center gap-2 font-black">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      <span>SINCRONIZACIÓN DE MARCADORES REALES</span>
                    </h4>
                    <p className="text-[10px] text-slate-100 mt-1">
                      {syncStatusMsg || "Conectado al feed oficial de la Copa Mundial 2026. Los resultados reales se compararán aquí en tiempo real de forma automática."}
                    </p>
                  </div>
                  <div className="flex items-center shrink-0">
                    <button
                      onClick={fetchOfficialScores}
                      disabled={isSyncingScores}
                      className="font-mono text-[10px] font-black px-3.5 py-2.5 rounded-xl transition-all border border-white/25 bg-white/10 text-white hover:text-[#ebd635] hover:bg-white/20 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      <RefreshCw className={`w-3 h-3 ${isSyncingScores ? 'animate-spin text-[#ebd635]' : ''}`} />
                      <span>{isSyncingScores ? 'ACTUALIZANDO...' : 'RECARGAR FEEDS'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Ayuda Inteligente de Relleno Aleatorio */}
        {viewMode === 'predicciones' && (
          <div className="bg-[#051e0e]/85 border border-emerald-500/40 p-4 sm:p-5 rounded-2xl mb-4 shadow-xl relative overflow-hidden backdrop-blur-md">
            {/* Ambient gold-green backlight */}
            <div className="absolute -top-12 -right-12 w-28 h-28 bg-emerald-500/10 rounded-full filter blur-xl pointer-events-none"></div>
            
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="text-3xl select-none shrink-0 bg-[#ebd635]/15 p-2 rounded-xl border border-[#ebd635]/30">
                  ✨
                </div>
                <div>
                  <h4 className="font-display font-black text-[11.5px] sm:text-xs uppercase tracking-wider text-[#ebd635] leading-none">
                    ¿Si no sabes algo de fútbol? ¡Déjanos ayudarte! 🤝⚽
                  </h4>
                  <p className="text-[10px] text-emerald-250 mt-1.5 leading-relaxed max-w-md">
                    Presiona el botón para rellenar automáticamente todos los partidos de forma <strong>siempre aleatoria y diferente</strong>. ¡Completa tu polla de inmediato!
                  </p>
                </div>
              </div>
              
              <div className="w-full sm:w-auto flex flex-col items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleAutoFillRandomPredictions}
                  className="w-full sm:w-auto bg-gradient-to-r from-emerald-500 to-[#ebd635] hover:from-[#10b981] hover:to-[#ffe741] text-slate-950 font-black text-[10.5px] uppercase tracking-widest px-4 py-3 rounded-xl transition-all duration-300 cursor-pointer shadow-md shadow-emerald-500/20 active:scale-95 flex items-center justify-center gap-1.5 font-sans"
                >
                  <span>🎲 RELLENAR AL AZAR</span>
                </button>
                <AnimatePresence>
                  {randomizedSuccess && (
                    <motion.span
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      className="text-[9px] text-[#ebd635] font-mono font-bold uppercase tracking-wider mt-1"
                    >
                      ✓ ¡Completado!
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}

        {viewMode === 'predicciones' && partidos.length === 0 && (
          <div className="bg-[#0b2916] border border-emerald-500/40 rounded-2xl p-6 text-center select-none shadow-xl relative overflow-hidden backdrop-blur-md mb-4">
            <div className="absolute top-0 right-0 w-36 h-36 bg-[#ebd635]/10 rounded-full filter blur-2xl pointer-events-none"></div>
            <span className="text-5xl filter drop-shadow-[0_4px_10px_rgba(235,214,53,0.3)] block">🏆</span>
            <h3 className="font-display font-black text-lg text-white uppercase mt-4">
              Base de Datos Vacía
            </h3>
            <p className="text-xs text-emerald-250 mt-2 max-w-md mx-auto leading-relaxed">
              La base de datos de producción de PostgreSQL está correctamente configurada y acoplada, pero aún no tiene partidos registrados de la Copa Mundial 2026.
            </p>
            {postgresStatus.isConnected && (
              <div className="mt-5">
                <button
                  type="button"
                  onClick={autoSeedMatches}
                  disabled={isSyncingScores}
                  className="bg-gradient-to-r from-[#ebd635] to-[#dbc225] hover:brightness-110 text-slate-950 font-black text-xs uppercase tracking-wider px-6 py-3 rounded-xl transition-all shadow-lg active:scale-95 disabled:opacity-50 cursor-pointer inline-flex items-center gap-2 font-sans"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncingScores ? 'animate-spin' : ''}`} />
                  <span>Sembrar 104 Partidos del Mundial 2026</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Acordeón de partidos por fases */}
        <div className="flex flex-col gap-4">
          {phasesList.map(phaseName => {
            const currentMatchesList = (viewMode === 'resultados' && partidos && partidos.length > 0) 
              ? partidos 
              : (resolvedPartidos || []); 
            const phaseMatches = currentMatchesList
              .filter(m => m.fase === phaseName)
              .sort((a, b) => {
                const dateA = a.fecha_hora ? new Date(a.fecha_hora).getTime() : 0;
                const dateB = b.fecha_hora ? new Date(b.fecha_hora).getTime() : 0;
                return dateA - dateB;
              });
            if (phaseMatches.length === 0) return null;
            const isOpen = openPhases[phaseName] ?? true;

            const toggleOpen = () => {
              setOpenPhases(p => ({ ...p, [phaseName]: !isOpen }));
            };

            const phaseIcons: Record<string, string> = {
              'Fase de Grupos': '📅',
              'Dieciseisavos de Final': '⚔️',
              'Octavos de Final': '⚡',
              'Cuartos de Final': '🔥',
              'Semifinales': '✨',
              'Tercer Puesto': '🥉',
              'Gran Final': '👑'
            };

            return (
              <div key={phaseName} className="border border-white/30 rounded-2xl bg-white/18 shadow-xl overflow-hidden backdrop-blur-lg">
                
                {/* Cabecera del acordeón */}
                <button
                  onClick={toggleOpen}
                  className="w-full flex items-center justify-between px-4 py-3.5 bg-gradient-to-r from-white/15 via-white/5 to-transparent text-left font-display font-bold text-xs uppercase tracking-wide text-gray-200 border-b border-white/15 border-l-4 border-l-[#ebd635] cursor-pointer hover:from-white/20 transition-all font-sans"
                >
                  <div className="flex items-center gap-2">
                    <span>{phaseIcons[phaseName] || '⚽'}</span>
                    <span>{phaseName}</span>
                    <span className="bg-white/10 text-[#ebd635] text-[9.5px] px-2.5 py-0.5 rounded-full font-mono font-bold border border-white/10">
                      {phaseMatches.length} partidos
                    </span>
                  </div>
                  <span className="text-white bg-white/15 hover:bg-white/25 border border-white/25 sm:text-xs text-[10.5px] font-black uppercase tracking-widest px-3.5 py-1.5 rounded-xl transition-all shadow-md select-none flex items-center gap-1 shrink-0">
                    {isOpen ? '▲ OCULTAR' : '▼ MOSTRAR'}
                  </span>
                </button>

                {/* Contenido colapsable */}
                {isOpen && (
                   <div className="p-4 flex flex-col gap-4 divide-y divide-white/10">
                    {phaseMatches.map((partido) => {
                      const currentSelection = apuestas[partido.id] || apuestas[String(partido.id)];
                      const betSaved = currentSelection !== undefined;
                      const score = simulateResults 
                        ? (simulatedScores[partido.id] || simulatedScores[String(partido.id)] || { L: 0, V: 0 }) 
                        : (officialScores[partido.id] || officialScores[String(partido.id)]
                            ? { L: (officialScores[partido.id] || officialScores[String(partido.id)]).L, V: (officialScores[partido.id] || officialScores[String(partido.id)]).V } 
                            : (partido.marcador_local !== undefined && partido.marcador_local !== null && partido.marcador_visitante !== undefined && partido.marcador_visitante !== null
                                ? { L: Number(partido.marcador_local), V: Number(partido.marcador_visitante) }
                                : { L: 0, V: 0 }
                              )
                          );

                      let actualOutcome = 'EMPATE';
                      if (score.L > score.V) actualOutcome = 'LOCAL';
                      else if (score.L < score.V) actualOutcome = 'VISITANTE';

                      const isHit = currentSelection === actualOutcome;

                      return (
                        <div key={partido.id} className="pt-4 first:pt-0 group relative transition duration-150">
                          
                          {/* Fila del ID del juego y fecha */}
                          <div className="flex items-center justify-between gap-2.5 text-[9px] text-[#ebd635]/80 font-mono mb-2">
                            <span className="flex items-center gap-1 font-medium bg-[#051c0e] px-2.5 py-0.5 rounded-md border border-[#0d4727]/60 text-emerald-300">
                              ⚽ Juego #{partido.id}
                            </span>
                            <span className="tracking-tight font-bold text-[#ebd635]">
                              {formatMatchDate(partido.fecha_hora)}
                            </span>
                          </div>

                          {/* Equipos */}
                          <div className="flex items-center justify-between gap-3 mb-3.5 select-none py-1">
                            
                            {/* Equipo Local */}
                            <button
                              type="button"
                              onClick={() => viewMode !== 'resultados' && handleMakePrediction(partido.id, 'LOCAL')}
                              disabled={savingApuesta !== null || viewMode === 'resultados'}
                              className={`flex-1 flex flex-col items-center justify-center text-center p-3.5 sm:p-5 rounded-2xl border transition-all duration-300 outline-none ${
                                viewMode !== 'resultados' ? 'cursor-pointer active:scale-95 hover:border-emerald-500/60 hover:bg-[#062414]/50' : 'cursor-default'
                              }  ${
                                currentSelection === 'LOCAL'
                                  ? 'border-white bg-white/20 text-white shadow-lg shadow-white/10 scale-[1.04] font-black ring-2 ring-white/10'
                                  : 'border-[#0a2f1b] bg-[#010a04]/90 text-gray-200'
                              }`}
                            >
                              <span className="text-3xl mb-1 filter drop-shadow">
                                {getFlagEmoji(partido.equipo_local, partido, true)}
                              </span>
                              <span className="font-mono font-bold text-xs text-slate-100 tracking-tight leading-none uppercase">
                                {getTeamInitials(partido.equipo_local)}
                              </span>
                              <span className="text-[9.5px] text-gray-400 mt-1.5 truncate max-w-[85px]" title={partido.equipo_local}>
                                {partido.equipo_local}
                              </span>
                            </button>

                            {/* Resultados en modo marcador VS pronósticos */}
                            {viewMode === 'resultados' && partido.estado === 'finalizado' ? (
                              <div className="flex flex-col items-center justify-center px-1 min-w-[65px] shrink-0">
                                <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 shadow-md px-2.5 py-1 rounded-xl">
                                  <span className="font-mono font-black text-sm text-[#ebd635]">{score.L}</span>
                                  <span className="text-emerald-500 font-extrabold text-[10px]">:</span>
                                  <span className="font-mono font-black text-sm text-[#ebd635]">{score.V}</span>
                                </div>
                                <span className="text-[7.5px] font-mono uppercase text-emerald-400 font-bold mt-1 tracking-wider bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                                  Finalizado
                                </span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center px-1 shrink-0">
                                <span className="text-[9.5px] font-mono px-2.5 py-1.5 rounded-xl bg-[#04150c] border border-[#0d4727] text-emerald-400 font-extrabold tracking-wider shadow-[0_0_10px_rgba(16,185,129,0.05)]">
                                  VS
                                </span>
                              </div>
                            )}

                            {/* Equipo Visitante */}
                            <button
                              type="button"
                              onClick={() => viewMode !== 'resultados' && handleMakePrediction(partido.id, 'VISITANTE')}
                              disabled={savingApuesta !== null || viewMode === 'resultados'}
                              className={`flex-1 flex flex-col items-center justify-center text-center p-3.5 sm:p-5 rounded-2xl border transition-all duration-300 outline-none ${
                                viewMode !== 'resultados' ? 'cursor-pointer active:scale-95 hover:border-emerald-500/60 hover:bg-[#062414]/50' : 'cursor-default'
                              } ${
                                currentSelection === 'VISITANTE'
                                  ? 'border-white bg-white/20 text-white shadow-lg shadow-white/10 scale-[1.04] font-black ring-2 ring-white/10'
                                  : 'border-[#0a2f1b] bg-[#010a04]/90 text-gray-200'
                              }`}
                            >
                              <span className="text-3xl mb-1 filter drop-shadow">
                                {getFlagEmoji(partido.equipo_visitante, partido, false)}
                              </span>
                              <span className="font-mono font-bold text-xs text-slate-100 tracking-tight leading-none uppercase">
                                {getTeamInitials(partido.equipo_visitante)}
                              </span>
                              <span className="text-[9.5px] text-gray-400 mt-1.5 truncate max-w-[85px]" title={partido.equipo_visitante}>
                                {partido.equipo_visitante}
                              </span>
                            </button>

                          </div>

                          {/* Acciones de voto / Feedback */}
                          {viewMode === 'resultados' ? (
                            
                            // Visualización del acierto en la pestaña de resultados (Solo si el partido finalizó)
                            partido.estado === 'finalizado' ? (
                              <div className="flex items-center justify-between border-t border-[#0d4727]/30 pt-2.5 font-mono text-[10px]">
                                <div>
                                  <span className="text-gray-400 uppercase text-[8px] font-bold">Tu Pronóstico:</span>
                                  <strong className="text-[#ebd635] uppercase ml-1">
                                    {currentSelection ? `OPCIÓN ${currentSelection}` : '❌ SIN APUESTA'}
                                  </strong>
                                </div>

                                <div>
                                  {currentSelection ? (
                                    isHit ? (
                                      <span className="inline-flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-bold text-[9px] py-1 px-2.5 rounded-full">
                                        🎉 ACERTADO (+3 PTS)
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 bg-rose-500/10 border border-rose-500/30 text-rose-400 font-bold text-[9px] py-1 px-2.5 rounded-full">
                                        👎 FALLADO (0 PTS)
                                      </span>
                                    )
                                  ) : (
                                    <span className="inline-flex items-center gap-1 bg-emerald-950/20 border border-emerald-900/30 text-gray-400 text-[9px] py-1 px-2.5 rounded-full">
                                      ➖ VACÍO (0 PTS)
                                    </span>
                                  )}
                                </div>
                              </div>
                            ) : (
                              // Bloque informativo para partidos pendientes
                              <div className="border-t border-[#0d4727]/30 pt-2.5 flex flex-col gap-1 select-none">
                                <div className="flex items-center justify-between font-mono text-[10px] text-emerald-400">
                                  <div className="flex items-center gap-1">
                                    <span className="text-amber-400">🕒</span>
                                    <span>Tu elección guardada:</span>
                                    <strong className="text-[#ebd635] uppercase ml-1">
                                      {currentSelection ? `${currentSelection === 'LOCAL' ? `Gana ${partido.equipo_local}` : currentSelection === 'EMPATE' ? 'Empate' : `Gana ${partido.equipo_visitante}`}` : '❌ SIN APUESTA'}
                                    </strong>
                                  </div>
                                  <span className="text-amber-400 font-bold bg-amber-400/5 border border-amber-400/20 px-2 py-0.5 rounded text-[8px] uppercase tracking-wider">
                                    Por Jugar
                                  </span>
                                </div>
                                <div className="text-[9.5px] text-[#a7f3d0]/80 bg-[#020b05] border border-[#0d4727]/40 rounded-xl p-2.5 mt-1 font-sans leading-relaxed">
                                  ⚽ El partido se actualizará en tiempo real con los resultados oficiales y puntos de acierto cuando finalice el encuentro. ¡Asegura tu pronóstico en la pestaña de predicciones!
                                </div>
                              </div>
                            )
                          ) : (
                            
                            // Botones para predecir (1 - X - 2)
                            (partido.fase === 'Fase de Grupos' || betSaved) && (
                              <div className="flex flex-col gap-1.5 border-t border-[#0d4727]/30 pt-2.5">
                                {partido.fase === 'Fase de Grupos' && (
                                  <div className="w-full">
                                    
                                    <button
                                      type="button"
                                      onClick={() => handleMakePrediction(partido.id, 'EMPATE')}
                                      disabled={savingApuesta !== null}
                                      className={`w-full rounded-2xl py-3 px-4 text-center font-display text-[11.5px] uppercase font-black tracking-widest transition-all duration-300 cursor-pointer outline-none active:scale-95 shadow-md flex items-center justify-center gap-1.5 ${
                                        currentSelection === 'EMPATE'
                                          ? 'bg-white/20 border-2 border-white text-white shadow-lg shadow-white/10'
                                          : 'bg-[#020b05] text-gray-300 hover:text-[#ebd635] border border-[#0d4727] hover:bg-[#04150c]'
                                      }`}
                                    >
                                      <span>🤝 EMPATE</span>
                                    </button>

                                  </div>
                                )}
  
                                {/* Animación indicadora de guardado exitoso */}
                                <AnimatePresence>
                                  {betSaved && (
                                    <motion.div
                                      initial={{ opacity: 0, height: 0 }}
                                      animate={{ opacity: 1, height: 'auto' }}
                                      exit={{ opacity: 0, height: 0 }}
                                      className="overflow-hidden text-center mt-1"
                                    >
                                      <div className="inline-flex items-center justify-center gap-1 bg-[#047857]/10 border border-[#047857]/30 text-emerald-400 rounded-xl py-1.5 px-3 text-[10px] font-mono leading-none w-full font-bold">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                        <span>✓ Guardado para {whatsappId}:</span>
                                        <strong className="uppercase text-[#ebd635]">
                                          {currentSelection === 'LOCAL' ? `Gana ${partido.equipo_local}` : currentSelection === 'EMPATE' ? 'Empate' : `Gana ${partido.equipo_visitante}`}
                                        </strong>
                                      </div>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
  
                              </div>
                            )
                          )}

                        </div>
                      );
                    })}

                    {/* Botón para ocultar al final de la lista de partidos */}
                    <div className="pt-4 border-t border-[#0d4727]/30 flex justify-center sm:justify-end">
                      <button
                        onClick={toggleOpen}
                        className="text-[10px] font-mono uppercase tracking-wider bg-[#04160e] hover:bg-[#ebd635] hover:text-slate-950 text-emerald-400 border border-[#0d4727] hover:border-transparent font-bold py-2 px-4 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 animate-pulse"
                      >
                        <span>▲ OCULTAR {phaseName}</span>
                      </button>
                    </div>

                  </div>
                )}

              </div>
            );
          })}
        </div>

        {/* Botón idéntico al final de todas las elecciones */}
        <div className="mt-8 mb-4 relative z-10">
          <button
            onClick={handleCloseSession}
            className="w-full bg-gradient-to-r from-rose-700 via-rose-600 to-red-700 hover:from-rose-600 hover:to-red-650 border border-rose-500/30 text-white font-bold text-xs sm:text-sm py-4 px-6 rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xl select-none font-sans tracking-wide active:scale-95 border-b-4 border-b-rose-900"
          >
            <Lock className="w-4 h-4" />
            <span>CERRAR Y GUARDAR PRONÓSTICOS</span>
          </button>
        </div>

      </main>

      {/* Pie de página */}
      <footer className="mt-auto py-6 border-t border-[#0d4727]/40 bg-[#010604] text-[10px] font-mono text-emerald-600/80">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 box-border">
          <span>🏆 Polla Copa 2026 — Sincronizada con PostgreSQL ({postgresStatus.isConnected ? `${postgresStatus.name}` : 'Offline Backup'})</span>
          <div className="flex items-center gap-3">
            {postgresStatus.isConnected ? (
              <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full px-2.5 py-0.5 text-[9px] uppercase tracking-wider font-mono font-bold shadow-sm">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                <span>pg: conectado</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-full px-2.5 py-0.5 text-[9px] uppercase tracking-wider font-mono font-bold shadow-sm">
                <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                <span>pg: desconectado</span>
              </span>
            )}
            <button 
              onClick={async () => {
                if (window.confirm("¿Estás seguro de que deseas vaciar las apuestas y los perfiles de la base de datos PostgreSQL? Este cambio es irreversible y reiniciará la base de datos.")) {
                  try {
                    const res = await fetch("/api/reset", { method: "POST" });
                    if (res.ok) {
                      alert("¡Base de datos de pruebas reiniciada con éxito! Se vaciaron los perfiles y las apuestas.");
                      window.location.reload();
                    } else {
                      alert("Error al reiniciar la base de datos. Comprueba la consola del servidor.");
                    }
                  } catch (e: any) {
                    alert("Error: " + e.message);
                  }
                }
              }}
              className="text-[9px] bg-red-950/45 hover:bg-red-900 border border-red-900/40 text-red-200 px-2 py-1 rounded transition-colors cursor-pointer"
            >
              Reiniciar DB ⚠️
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
}
