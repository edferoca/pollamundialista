import { useState, useEffect } from 'react';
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
  ArrowRight
} from 'lucide-react';
import { Partido, PrediccionType } from './types';
import { createClient } from '@supabase/supabase-js';

// ============================================================================
// CONFIGURACIÓN DE SUPABASE: PUEDES CONECTAR TU PROPIA BASE DE DATOS AQUÍ
// ============================================================================
// Coloca las credenciales de tu proyecto de Supabase. El sistema cargará y guardará
// automáticamente los datos del usuario de WhatsApp en la tabla "apuestas".
const SUPABASE_URL = (import.meta as any).env?.VITE_SUPABASE_URL || "";
const SUPABASE_KEY = (import.meta as any).env?.VITE_SUPABASE_KEY || "";

// Comprobamos si las credenciales ingresadas son de ejemplo o válidas
const esLocalMode = !SUPABASE_URL || SUPABASE_URL.startsWith("https://tu-proyecto") || !SUPABASE_KEY;

// Inicializamos el cliente de Supabase si disponemos de credenciales
const supabase = !esLocalMode ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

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

  // Estado de apuestas guardadas del usuario { [partido_id]: 'LOCAL' | 'EMPATE' | 'VISITANTE' }
  const [apuestas, setApuestas] = useState<Record<number, PrediccionType>>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [supabaseError, setSupabaseError] = useState<string | null>(null);

  // Estados visuales de guardado táctil
  const [savingApuesta, setSavingApuesta] = useState<number | null>(null);
  const [recentSaved, setRecentSaved] = useState<Record<number, string>>({});

  // Pestaña activa ('predicciones' | 'resultados')
  const [viewMode, setViewMode] = useState<'predicciones' | 'resultados'>('predicciones');

  // Menú colapsable de instrucciones SQL de Supabase
  const [showSqlHelp, setShowSqlHelp] = useState<boolean>(false);

  // Estados colapsables de fases
  const [openPhases, setOpenPhases] = useState<Record<string, boolean>>({
    'Fase de Grupos': true,
    'Octavos de Final': true,
    'Cuartos de Final': true,
    'Gran Final': true
  });

  // Marcadores simulados (para probar puntos en la pestaña "Resultados y Puntos")
  const [simulatedScores, setSimulatedScores] = useState<Record<number, { L: number; V: number }>>({
    1: { L: 2, V: 1 },  // Argentina vs Arabia Saudita
    2: { L: 3, V: 0 },  // Francia vs Polonia
    4: { L: 4, V: 1 },  // Brasil vs Camerún
    5: { L: 2, V: 0 },  // España vs Japón
    7: { L: 1, V: 1 },  // Inglaterra vs EEUU
    8: { L: 1, V: 2 },  // Marruecos vs Ecuador
    10: { L: 2, V: 2 }, // Colombia vs Italia
    11: { L: 3, V: 1 }  // Alemania vs Canadá
  });

  // ============================================================================
  // CARGA DE DATOS DESDE SUPABASE O LOCALSTORAGE
  // ============================================================================
  useEffect(() => {
    if (!whatsappId) return;

    const cargarApuestas = async () => {
      setIsLoading(true);
      setSupabaseError(null);

      if (esLocalMode || !supabase) {
        // Modo local: Leer desde localStorage usando el identificador de WhatsApp
        try {
          const saved = localStorage.getItem(`polla_apuestas_${whatsappId}`);
          if (saved) {
            setApuestas(JSON.parse(saved));
          } else {
            // Intenta migrar datos antiguos globales si existen
            const legacy = localStorage.getItem('polla_predictions');
            if (legacy) {
              setApuestas(JSON.parse(legacy));
            } else {
              setApuestas({});
            }
          }
        } catch (e) {
          console.error("Error leyendo LocalStorage local:", e);
        }
        setIsLoading(false);
        return;
      }

      // Modo Supabase: Carga directa para el whatsapp_id activo
      try {
        const { data, error } = await supabase
          .from('apuestas')
          .select('partido_id, prediccion')
          .eq('whatsapp_id', whatsappId);

        if (error) {
          throw error;
        }

        if (data) {
          const loadedMap: Record<number, PrediccionType> = {};
          data.forEach(item => {
            loadedMap[item.partido_id] = item.prediccion as PrediccionType;
          });
          setApuestas(loadedMap);
          // Actualizamos espejo de seguridad en localStorage
          localStorage.setItem(`polla_apuestas_${whatsappId}`, JSON.stringify(loadedMap));
        }
      } catch (err: any) {
        console.error("Error al cargar de Supabase:", err);
        setSupabaseError(`No se pudo conectar a Supabase (${err.message || String(err)}). Se están mostrando datos offline.`);
        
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
    { id: 1, equipo_local: 'Argentina', equipo_visitante: 'Arabia Saudita', fecha_hora: '2026-06-11T18:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 2, equipo_local: 'Francia', equipo_visitante: 'Polonia', fecha_hora: '2026-06-12T15:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 3, equipo_local: 'Argentina', equipo_visitante: 'Francia', fecha_hora: '2026-06-16T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    
    { id: 4, equipo_local: 'Brasil', equipo_visitante: 'Camerún', fecha_hora: '2026-06-12T18:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 5, equipo_local: 'España', equipo_visitante: 'Japón', fecha_hora: '2026-06-13T15:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 6, equipo_local: 'Brasil', equipo_visitante: 'España', fecha_hora: '2026-06-17T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    
    { id: 7, equipo_local: 'Inglaterra', equipo_visitante: 'Estados Unidos', fecha_hora: '2026-06-13T18:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 8, equipo_local: 'Marruecos', equipo_visitante: 'Ecuador', fecha_hora: '2026-06-14T15:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 9, equipo_local: 'Inglaterra', equipo_visitante: 'Marruecos', fecha_hora: '2026-06-18T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    
    { id: 10, equipo_local: 'Colombia', equipo_visitante: 'Italia', fecha_hora: '2026-06-14T18:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 11, equipo_local: 'Alemania', equipo_visitante: 'Canadá', fecha_hora: '2026-06-15T15:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 12, equipo_local: 'Alemania', equipo_visitante: 'Colombia', fecha_hora: '2026-06-19T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },

    // Eliminación directa (Octavos)
    { id: 13, equipo_local: '1A', equipo_visitante: '2B', fecha_hora: '2026-06-22T18:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
    { id: 14, equipo_local: '1B', equipo_visitante: '2A', fecha_hora: '2026-06-23T18:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
    { id: 15, equipo_local: '1C', equipo_visitante: '2D', fecha_hora: '2026-06-24T18:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
    { id: 16, equipo_local: '1D', equipo_visitante: '2C', fecha_hora: '2026-06-25T18:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },

    // Cuartos
    { id: 17, equipo_local: 'Ganador Octavos 1', equipo_visitante: 'Ganador Octavos 3', fecha_hora: '2026-06-28T18:00:00Z', estado: 'pendiente', fase: 'Cuartos de Final' },
    { id: 18, equipo_local: 'Ganador Octavos 2', equipo_visitante: 'Ganador Octavos 4', fecha_hora: '2026-06-29T18:00:00Z', estado: 'pendiente', fase: 'Cuartos de Final' },

    // Gran Final Mundialista
    { id: 19, equipo_local: 'Ganador Cuartos 1', equipo_visitante: 'Ganador Cuartos 2', fecha_hora: '2026-07-05T20:00:00Z', estado: 'pendiente', fase: 'Gran Final' }
  ];

  const flags: Record<string, string> = {
    'Argentina': '🇦🇷', 'Brasil': '🇧🇷', 'México': '🇲🇽', 'Ecuador': '🇪🇨',
    'Alemania': '🇩🇪', 'España': '🇪🇸', 'Francia': '🇫🇷', 'Inglaterra': '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    'Italia': '🇮🇹', 'Estados Unidos': '🇺🇸', 'Japón': '🇯🇵', 'Marruecos': '🇲🇦',
    'Croacia': '🇭🇷', 'Portugal': '🇵🇹', 'Uruguay': '🇺🇾', 'Canadá': '🇨🇦',
    'Colombia': '🇨🇴', 'Chile': '🇨🇱', 'Bélgica': '🇧🇪', 'Países Bajos': '🇳🇱',
    'Arabia Saudita': '🇸🇦', 'Senegal': '🇸🇳', 'Polonia': '🇵🇱', 'Camerún': '🇨🇲'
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
    'Arabia Saudita': 'KSA', 'Senegal': 'SEN', 'Polonia': 'POL', 'Camerún': 'CMR'
  };

  const getFlagEmoji = (countryName: string): string => {
    const norm = countryName.trim();
    if (flags[norm]) return flags[norm];
    for (const [key, val] of Object.entries(flags)) {
      if (norm.toLowerCase().includes(key.toLowerCase())) return val;
    }
    return '⚽';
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
  const getGroupStandings = (groupName: 'A' | 'B' | 'C' | 'D', partidosList: Partido[], currentApuestas: Record<number, PrediccionType>) => {
    const groupTeamsMap: Record<string, string[]> = {
      A: ['Argentina', 'Francia', 'Arabia Saudita', 'Polonia'],
      B: ['Brasil', 'España', 'Japón', 'Camerún'],
      C: ['Inglaterra', 'Estados Unidos', 'Marruecos', 'Ecuador'],
      D: ['Colombia', 'Alemania', 'Italia', 'Canadá']
    };

    const teams = groupTeamsMap[groupName];
    const pts: Record<string, number> = {};
    teams.forEach(t => { pts[t] = 0; });

    const groupMatchesMap: Record<string, number[]> = {
      A: [1, 2, 3],
      B: [4, 5, 6],
      C: [7, 8, 9],
      D: [10, 11, 12]
    };

    const matchIds = groupMatchesMap[groupName];
    matchIds.forEach(matchId => {
      const match = partidosList.find(p => p.id === matchId);
      if (!match) return;

      const prediction = currentApuestas[matchId];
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

  const getResolvedPartidos = (rawPartidos: Partido[], currentApuestas: Record<number, PrediccionType>): Partido[] => {
    const resolved = rawPartidos.map(p => ({ ...p }));

    const gA = getGroupStandings('A', resolved, currentApuestas);
    const gB = getGroupStandings('B', resolved, currentApuestas);
    const gC = getGroupStandings('C', resolved, currentApuestas);
    const gD = getGroupStandings('D', resolved, currentApuestas);

    const getTeamByPlaceholder = (code: string): string => {
      const index = code.startsWith('1') ? 0 : 1;
      const gr = code.slice(1);
      if (gr === 'A') return gA[index];
      if (gr === 'B') return gB[index];
      if (gr === 'C') return gC[index];
      if (gr === 'D') return gD[index];
      return code;
    };

    const getKnockoutWinner = (matchId: number, placeholder: string): string => {
      const match = resolved.find(p => p.id === matchId);
      if (!match) return placeholder;

      const prediction = currentApuestas[matchId];
      if (prediction === 'LOCAL') return match.equipo_local;
      if (prediction === 'VISITANTE') return match.equipo_visitante;
      if (prediction === 'EMPATE') return match.equipo_local; // Ventaja penales local

      const score = simulatedScores[matchId];
      if (score) {
        if (score.L >= score.V) return match.equipo_local;
        return match.equipo_visitante;
      }
      return placeholder;
    };

    // Estructurar Octavos dinámicamente
    resolved.forEach(p => {
      if (p.id === 13) {
        p.equipo_local = getTeamByPlaceholder('1A');
        p.equipo_visitante = getTeamByPlaceholder('2B');
      } else if (p.id === 14) {
        p.equipo_local = getTeamByPlaceholder('1B');
        p.equipo_visitante = getTeamByPlaceholder('2A');
      } else if (p.id === 15) {
        p.equipo_local = getTeamByPlaceholder('1C');
        p.equipo_visitante = getTeamByPlaceholder('2D');
      } else if (p.id === 16) {
        p.equipo_local = getTeamByPlaceholder('1D');
        p.equipo_visitante = getTeamByPlaceholder('2C');
      }
    });

    // Estructurar Cuartos
    resolved.forEach(p => {
      if (p.id === 17) {
        p.equipo_local = getKnockoutWinner(13, 'Ganador Octavos 1');
        p.equipo_visitante = getKnockoutWinner(15, 'Ganador Octavos 3');
      } else if (p.id === 18) {
        p.equipo_local = getKnockoutWinner(14, 'Ganador Octavos 2');
        p.equipo_visitante = getKnockoutWinner(16, 'Ganador Octavos 4');
      }
    });

    // Estructurar la Final
    resolved.forEach(p => {
      if (p.id === 19) {
        p.equipo_local = getKnockoutWinner(17, 'Ganador Cuartos 1');
        p.equipo_visitante = getKnockoutWinner(18, 'Ganador Cuartos 2');
      }
    });

    return resolved;
  };

  // ============================================================================
  // GUARDAR PRONÓSTICO (LOCALSTORAGE + SUPABASE)
  // ============================================================================
  const handleMakePrediction = async (partidoId: number, prediction: PrediccionType) => {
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

    // 2. Intentar subir inmediatamente a Supabase si está disponible
    if (esLocalMode || !supabase) {
      return; // Fin en modo local
    }

    try {
      const { error } = await supabase
        .from('apuestas')
        .upsert({
          whatsapp_id: whatsappId,
          partido_id: partidoId,
          prediccion: prediction,
          updated_at: new Date().toISOString()
        }, { onConflict: 'whatsapp_id,partido_id' });

      if (error) {
        throw error;
      }
    } catch (err: any) {
      console.error("Error guardando en Supabase:", err);
      setSupabaseError(`No se pudo subir a Supabase (${err.message || String(err)}). Tu cambio se guardó localmente en este navegador.`);
    }
  };

  const handleRandomizeScores = () => {
    const randomized: Record<number, { L: number; V: number }> = {};
    for (let i = 1; i <= 19; i++) {
      randomized[i] = {
        L: Math.floor(Math.random() * 4),
        V: Math.floor(Math.random() * 3)
      };
    }
    setSimulatedScores(randomized);
  };

  const resolvedPartidos = getResolvedPartidos(initialPartidos, apuestas);

  // Calcular puntos ganados (Simulado para pestaña de resultados)
  let totalPoints = 0;
  let totalHits = 0;
  resolvedPartidos.forEach(m => {
    const pred = apuestas[m.id];
    if (pred) {
      const score = simulatedScores[m.id];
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

  const phasesList = ['Fase de Grupos', 'Octavos de Final', 'Cuartos de Final', 'Gran Final'];

  return (
    <div id="polla-app-root" className="min-h-screen bg-[#07090c] text-gray-100 flex flex-col overflow-x-hidden selection:bg-[#ebd635]/30">
      
      {/* Cabecera Principal */}
      <header className="bg-gradient-to-b from-[#121820] to-[#07090c] border-b border-[#18202a] py-6 px-4 select-none">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-4xl">🏆</span>
            <div className="text-center sm:text-left">
              <h1 className="font-display font-black text-2xl text-transparent bg-clip-text bg-gradient-to-r from-gray-100 to-[#ebd635] leading-none uppercase tracking-tight">
                Polla Copa 2026
              </h1>
              <p className="text-[10px] text-emerald-400 font-mono tracking-widest uppercase font-bold mt-1.5">
                Plataforma con Sincronización en la Nube
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full px-3 py-1 text-[10px] uppercase tracking-wider font-mono font-bold shadow-sm">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              <span>Conexión Activa</span>
            </span>
          </div>
        </div>
      </header>

      {/* Grid del contenido principal */}
      <main className="flex-grow max-w-4xl w-full mx-auto px-4 py-6 flex flex-col">

        {/* MÓDULO DE IDENTIFICACIÓN DE WHATSAPP */}
        <div className="bg-[#0f1520] border border-[#202e48]/50 p-4 rounded-2xl mb-4 relative overflow-hidden shadow-lg">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-[#ebd635]/15 text-[#ebd635] p-2.5 rounded-xl border border-[#ebd635]/30 shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[9px] font-mono tracking-wider text-gray-400 uppercase font-bold">USUARIO WHATSAPP SELECCIONADO</span>
                <h2 className="font-mono text-sm font-black text-white flex items-center gap-2">
                  {whatsappId}
                  <span className="bg-[#1e2736] text-[#ebd635] text-[8px] font-bold px-1.5 py-0.5 rounded border border-gray-700">
                    Único
                  </span>
                </h2>
              </div>
            </div>

            {/* Selector interactivo para simular el cambio de usuario de WhatsApp */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-grow sm:flex-grow-0">
                <input
                  type="text"
                  value={tempWhatsappInput}
                  onChange={(e) => setTempWhatsappInput(e.target.value)}
                  placeholder="Número de WhatsApp"
                  className="bg-[#0c1015] border border-[#1e2736] rounded-xl px-3 py-1.5 text-xs font-mono text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#ebd635] w-full sm:w-48 shadow-inner"
                />
              </div>
              <button
                onClick={() => {
                  const val = tempWhatsappInput.trim();
                  if (val) {
                    setWhatsappId(val);
                    localStorage.setItem('polla_active_whatsapp', val);
                    const newUrl = `${window.location.pathname}?usuario=${encodeURIComponent(val)}`;
                    window.history.replaceState(null, '', newUrl);
                  }
                }}
                className="bg-[#1e2632] hover:bg-[#ebd635] hover:text-[#07090c] text-gray-200 border border-[#2c384a] rounded-xl px-3.5 py-1.5 text-xs font-bold transition flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>Cargar</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center mt-3 pt-3 border-t border-[#18202a] justify-between gap-2.5">
            <div className="flex items-center gap-2">
              {esLocalMode ? (
                <span className="inline-flex items-center gap-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-full px-2.5 py-0.5 text-[9px] uppercase tracking-wider font-mono font-bold">
                  ⚠️ SIN SUPABASE (MODO LOCAL)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full px-2.5 py-0.5 text-[9px] uppercase tracking-wider font-mono font-bold">
                  🟢 CONECTADO CON SUPABASE
                </span>
              )}

              {isLoading ? (
                <span className="text-[10px] text-gray-400 flex items-center gap-1 font-mono">
                  <RefreshCw className="w-3 h-3 animate-spin text-[#ebd635]" />
                  Descargando datos...
                </span>
              ) : (
                <span className="text-[10px] text-gray-400 font-mono">
                  {Object.keys(apuestas).length} pronósticos almacenados
                </span>
              )}
            </div>

            <button
              onClick={() => setShowSqlHelp(!showSqlHelp)}
              className="text-gray-400 hover:text-white flex items-center gap-1 text-[10px] font-mono hover:underline cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Estructura SQL de Supabase
            </button>
          </div>

          {/* Sección desplegable con el SQL para la base de datos de Supabase */}
          <AnimatePresence>
            {showSqlHelp && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden mt-3 text-xs bg-[#090e14] border border-[#1e2632] rounded-xl p-3 text-gray-300 font-mono"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[#ebd635] font-bold text-[10px] uppercase">⚙️ Generar Tabla en Supabase</span>
                </div>
                <p className="text-[9px] text-gray-400 mb-2 leading-relaxed">
                  Crea tu tabla ejecutando este código en el <strong className="text-white">Query Editor</strong> de Supabase:
                </p>
                <pre className="bg-[#05070a] p-3 rounded border border-gray-800 text-[10px] text-emerald-400 overflow-x-auto whitespace-pre leading-relaxed select-all">
{`CREATE TABLE public.apuestas (
  whatsapp_id text NOT NULL,
  partido_id integer NOT NULL,
  prediccion text NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  PRIMARY KEY (whatsapp_id, partido_id)
);

-- Otorga políticas públicas de lectura/escritura seguras (para testing)
ALTER TABLE public.apuestas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acceso Publico" ON public.apuestas FOR ALL TO public USING (true) WITH CHECK (true);`}
                </pre>
                <p className="text-[9px] text-gray-400 mt-2">
                  Coloca tu URL y Key de Supabase al principio del archivo <code className="text-white bg-slate-800 px-1 rounded">src/App.tsx</code> para enlazarla de inmediato.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Banner de errores de Supabase */}
          {supabaseError && (
            <div className="mt-3 p-2.5 text-[10px] font-mono text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-2 animate-pulse">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <div>
                <strong>Aviso del servidor:</strong> {supabaseError}
              </div>
            </div>
          )}
        </div>

        {/* Selector de pestañas */}
        <div className="grid grid-cols-2 gap-2 mb-4 bg-[#0d1219] p-1.5 rounded-2xl border border-[#1e2633] shrink-0">
          <button
            onClick={() => setViewMode('predicciones')}
            className={`py-3 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              viewMode === 'predicciones'
                ? 'bg-gradient-to-b from-[#ebd635] to-[#dbc225] text-slate-950 font-black shadow-md'
                : 'text-gray-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <span>🔮</span>
            <span>MIS PRONÓSTICOS</span>
          </button>
          <button
            onClick={() => setViewMode('resultados')}
            className={`py-3 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              viewMode === 'resultados'
                ? 'bg-gradient-to-b from-[#ebd635] to-[#dbc225] text-slate-950 font-black shadow-md'
                : 'text-gray-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <span>📊</span>
            <span>RESULTADOS Y PUNTOS</span>
          </button>
        </div>

        {/* Mensaje de pronósticos */}
        {viewMode === 'predicciones' && (
          <div className="p-4 bg-[#0f1520] border border-[#202e48]/50 text-gray-300 rounded-2xl mb-4 flex items-start gap-3 shadow-md shrink-0">
            <span className="text-base mt-0.5">💡</span>
            <div>
              <h4 className="font-display font-extrabold text-[11px] uppercase tracking-wide leading-tight text-[#ebd635]">
                Tus decisiones actualizan los brackets
              </h4>
              <p className="text-[11px] text-gray-400 leading-relaxed mt-1">
                Al seleccionar tu pronóstico (Gana Local 1, Empate X, Gana Visita 2) se guardara vinculado a tu usuario único de WhatsApp <strong className="text-white">{whatsappId}</strong>. Además, la progresión del torneo calculará los cruces de Octavos, Cuartos y la Gran Final en cascada a raíz de tus elecciones.
              </p>
            </div>
          </div>
        )}

        {/* Panel para probar cálculo de puntos */}
        {viewMode === 'resultados' && (
          <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-4 shadow-md mb-4 flex items-center justify-between shrink-0">
            <div>
              <p className="text-[9px] uppercase font-mono tracking-wider text-emerald-100">Mi Rendimiento Calculado</p>
              <h3 className="font-display font-black text-3xl tracking-tight leading-none text-white mt-1">
                {totalPoints} <span className="text-xs font-semibold text-emerald-100">PTS</span>
              </h3>
              <p className="text-[10px] text-emerald-100 mt-1">
                Aciertos exactos: <strong>{totalHits} / {resolvedPartidos.length}</strong> (Obtienes 3 PTS por acierto de pronóstico)
              </p>
            </div>
            
            <button
              onClick={handleRandomizeScores}
              className="bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs py-2 px-3.5 rounded-xl transition cursor-pointer flex items-center gap-1 font-mono active:scale-95"
              title="Simula marcadores en tiempo real para verificar el puntaje automático con los datos cargados"
            >
              🎲 Simular Marcadores
            </button>
          </div>
        )}

        {/* Acordeón de partidos por fases */}
        <div className="flex flex-col gap-4">
          {phasesList.map(phaseName => {
            const phaseMatches = resolvedPartidos.filter(m => m.fase === phaseName);
            if (phaseMatches.length === 0) return null;
            const isOpen = openPhases[phaseName] ?? true;

            const toggleOpen = () => {
              setOpenPhases(p => ({ ...p, [phaseName]: !isOpen }));
            };

            const phaseIcons: Record<string, string> = {
              'Fase de Grupos': '📅',
              'Octavos de Final': '⚡',
              'Cuartos de Final': '🔥',
              'Gran Final': '👑'
            };

            return (
              <div key={phaseName} className="border border-[#1e2633] rounded-2xl bg-[#090e14] shadow-md overflow-hidden">
                
                {/* Cabecera del acordeón */}
                <button
                  onClick={toggleOpen}
                  className="w-full flex items-center justify-between px-4 py-3.5 bg-[#0e1620] text-left font-display font-bold text-xs uppercase tracking-wide text-gray-200 border-b border-[#18212e] cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span>{phaseIcons[phaseName] || '⚽'}</span>
                    <span>{phaseName}</span>
                    <span className="bg-[#18212e] text-[#ebd635] text-[9px] px-2 py-0.5 rounded-full font-mono font-bold">
                      {phaseMatches.length} partidos
                    </span>
                  </div>
                  <span className="text-gray-400 font-mono text-[9px]">
                    {isOpen ? '▲ OCULTAR' : '▼ MOSTRAR'}
                  </span>
                </button>

                {/* Contenido colapsable */}
                {isOpen && (
                  <div className="p-4 flex flex-col gap-4 divide-y divide-[#161f2b]">
                    {phaseMatches.map((partido) => {
                      const currentSelection = apuestas[partido.id];
                      const betSaved = currentSelection !== undefined;
                      const score = simulatedScores[partido.id] || { L: 0, V: 0 };

                      let actualOutcome = 'EMPATE';
                      if (score.L > score.V) actualOutcome = 'LOCAL';
                      else if (score.L < score.V) actualOutcome = 'VISITANTE';

                      const isHit = currentSelection === actualOutcome;

                      return (
                        <div key={partido.id} className="pt-4 first:pt-0 group relative transition duration-150">
                          
                          {/* Fila del ID del juego y fecha */}
                          <div className="flex items-center justify-between gap-2.5 text-[9px] text-gray-500 font-mono mb-2">
                            <span className="flex items-center gap-1 font-medium bg-[#0f1520] px-2.5 py-0.5 rounded-md border border-[#1e2733] text-gray-400">
                              ⚽ Juego #{partido.id}
                            </span>
                            <span className="tracking-tight font-bold text-[#ebd635]">
                              {formatMatchDate(partido.fecha_hora)}
                            </span>
                          </div>

                          {/* Equipos */}
                          <div className="flex items-center justify-between gap-1 mb-3.5 select-none py-1">
                            
                            {/* Equipo Local */}
                            <div className="flex-1 flex flex-col items-center justify-center text-center">
                              <span className="text-3xl mb-1 filter drop-shadow">
                                {getFlagEmoji(partido.equipo_local)}
                              </span>
                              <span className="font-mono font-bold text-xs text-slate-200 tracking-tight leading-none uppercase">
                                {getTeamInitials(partido.equipo_local)}
                              </span>
                              <span className="text-[9px] text-gray-400 mt-1 truncate max-w-[85px]" title={partido.equipo_local}>
                                {partido.equipo_local}
                              </span>
                            </div>

                            {/* Resultados en modo marcador VS pronósticos */}
                            {viewMode === 'resultados' ? (
                              <div className="flex flex-col items-center justify-center px-2 min-w-[110px]">
                                <div className="flex items-center gap-1.5 bg-[#0f151f] border border-[#182230] shadow-md px-2.5 py-1 rounded-xl">
                                  
                                  {/* Contador de goles Local */}
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={() => {
                                        const newVal = Math.max(0, score.L - 1);
                                        setSimulatedScores(s => ({ ...s, [partido.id]: { L: newVal, V: score.V } }));
                                      }}
                                      className="w-4 h-4 rounded-md bg-[#1d2735] hover:bg-[#ebd635] hover:text-black text-gray-300 font-mono text-[10px] font-bold flex items-center justify-center cursor-pointer transition"
                                    >-</button>
                                    <span className="font-mono font-black text-xs text-white min-w-4 text-center">{score.L}</span>
                                    <button
                                      onClick={() => {
                                        const newVal = score.L + 1;
                                        setSimulatedScores(s => ({ ...s, [partido.id]: { L: newVal, V: score.V } }));
                                      }}
                                      className="w-4 h-4 rounded-md bg-[#1d2735] hover:bg-[#ebd635] hover:text-black text-gray-300 font-mono text-[10px] font-bold flex items-center justify-center cursor-pointer transition"
                                    >+</button>
                                  </div>

                                  <span className="text-[#ebd635] font-black text-xs">:</span>

                                  {/* Contador de goles Visitante */}
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={() => {
                                        const newVal = Math.max(0, score.V - 1);
                                        setSimulatedScores(s => ({ ...s, [partido.id]: { L: score.L, V: newVal } }));
                                      }}
                                      className="w-4 h-4 rounded-md bg-[#1d2735] hover:bg-[#ebd635] hover:text-black text-gray-300 font-mono text-[10px] font-bold flex items-center justify-center cursor-pointer transition"
                                    >-</button>
                                    <span className="font-mono font-black text-xs text-white min-w-4 text-center">{score.V}</span>
                                    <button
                                      onClick={() => {
                                        const newVal = score.V + 1;
                                        setSimulatedScores(s => ({ ...s, [partido.id]: { L: score.L, V: newVal } }));
                                      }}
                                      className="w-4 h-4 rounded-md bg-[#1d2735] hover:bg-[#ebd635] hover:text-black text-gray-300 font-mono text-[10px] font-bold flex items-center justify-center cursor-pointer transition"
                                    >+</button>
                                  </div>

                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center px-4 self-center">
                                <span className="text-[9px] font-mono px-2.5 py-0.5 rounded-md bg-[#121921] border border-[#1e2733] text-gray-400 font-black tracking-wider">
                                  VS
                                </span>
                              </div>
                            )}

                            {/* Equipo Visitante */}
                            <div className="flex-1 flex flex-col items-center justify-center text-center">
                              <span className="text-3xl mb-1 filter drop-shadow">
                                {getFlagEmoji(partido.equipo_visitante)}
                              </span>
                              <span className="font-mono font-bold text-xs text-slate-200 tracking-tight leading-none uppercase">
                                {getTeamInitials(partido.equipo_visitante)}
                              </span>
                              <span className="text-[9px] text-gray-400 mt-1 truncate max-w-[85px]" title={partido.equipo_visitante}>
                                {partido.equipo_visitante}
                              </span>
                            </div>

                          </div>

                          {/* Acciones de voto / Feedback */}
                          {viewMode === 'resultados' ? (
                            
                            // Visualización del acierto en la pestaña de resultados
                            <div className="flex items-center justify-between border-t border-[#121820] pt-2.5 font-mono text-[10px]">
                              <div>
                                <span className="text-gray-400 uppercase text-[8px] font-bold">Tu Pronóstico:</span>
                                <strong className="text-[#ebd635] uppercase ml-1">
                                  {currentSelection ? `OPCIÓN ${currentSelection}` : '❌ SIN APUESTA'}
                                </strong>
                              </div>

                              <div>
                                {currentSelection ? (
                                  isHit ? (
                                    <span className="inline-flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold text-[9px] py-1 px-2.5 rounded-full">
                                      🎉 ACERTADO (+3 PTS)
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 bg-rose-500/10 border border-rose-500/30 text-rose-400 font-bold text-[9px] py-1 px-2.5 rounded-full">
                                      👎 FALLADO (0 PTS)
                                    </span>
                                  )
                                ) : (
                                  <span className="inline-flex items-center gap-1 bg-gray-500/10 border border-gray-500/30 text-gray-400 text-[9px] py-1 px-2.5 rounded-full">
                                    ➖ VACÍO (0 PTS)
                                  </span>
                                )}
                              </div>
                            </div>

                          ) : (
                            
                            // Botones para predecir (1 - X - 2)
                            <div className="flex flex-col gap-1.5 border-t border-[#121820] pt-2.5">
                              <div className="grid grid-cols-3 gap-2">
                                
                                <button
                                  onClick={() => handleMakePrediction(partido.id, 'LOCAL')}
                                  disabled={savingApuesta !== null}
                                  className={`rounded-xl py-2 px-1 text-center font-display text-[10px] uppercase font-bold transition flex flex-col items-center justify-center gap-0.5 cursor-pointer outline-none ${
                                    currentSelection === 'LOCAL'
                                      ? 'bg-emerald-600 border border-emerald-500 text-white shadow-emerald-500/10'
                                      : 'bg-[#121822] text-gray-300 hover:text-white border border-[#1e2632] hover:bg-slate-800/40'
                                  }`}
                                >
                                  <span>Gana Local</span>
                                  <span className="font-mono text-[11px] font-bold">1</span>
                                </button>

                                <button
                                  onClick={() => handleMakePrediction(partido.id, 'EMPATE')}
                                  disabled={savingApuesta !== null}
                                  className={`rounded-xl py-2 px-1 text-center font-display text-[10px] uppercase font-bold transition flex flex-col items-center justify-center gap-0.5 cursor-pointer outline-none ${
                                    currentSelection === 'EMPATE'
                                      ? 'bg-amber-600 border border-amber-500 text-white shadow-amber-500/10'
                                      : 'bg-[#121822] text-gray-300 hover:text-[#ebd635] border border-[#1e2632] hover:bg-slate-800/40'
                                  }`}
                                >
                                  <span>Empate</span>
                                  <span className="font-mono text-[11px] font-bold">X</span>
                                </button>

                                <button
                                  onClick={() => handleMakePrediction(partido.id, 'VISITANTE')}
                                  disabled={savingApuesta !== null}
                                  className={`rounded-xl py-2 px-1 text-center font-display text-[10px] uppercase font-bold transition flex flex-col items-center justify-center gap-0.5 cursor-pointer outline-none ${
                                    currentSelection === 'VISITANTE'
                                      ? 'bg-blue-600 border border-blue-500 text-white shadow-blue-500/10'
                                      : 'bg-[#121822] text-gray-300 hover:text-white border border-[#1e2632] hover:bg-slate-800/40'
                                  }`}
                                >
                                  <span>Gana Visita</span>
                                  <span className="font-mono text-[11px] font-bold">2</span>
                                </button>

                              </div>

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
                                        {currentSelection === 'LOCAL' ? '1 (Local)' : currentSelection === 'EMPATE' ? 'X (Empate)' : '2 (Vista)'}
                                      </strong>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>

                            </div>
                          )}

                        </div>
                      );
                    })}
                  </div>
                )}

              </div>
            );
          })}
        </div>

      </main>

      {/* Pie de página */}
      <footer className="mt-auto py-6 border-t border-[#18202a] bg-[#090b0d] text-[10px] font-mono text-gray-500">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <span>🏆 Polla Copa 2026 — Sincronizada con Supabase</span>
          <span>Actualizado en tiempo real</span>
        </div>
      </footer>

    </div>
  );
}
