import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Database, 
  Smartphone, 
  CheckCircle2, 
  HelpCircle, 
  Calendar, 
  AlertTriangle, 
  Lock, 
  Settings, 
  Trophy, 
  Copy, 
  Sparkles, 
  Download, 
  UserCheck, 
  RefreshCw, 
  Globe, 
  Users,
  Check
} from 'lucide-react';
import { Partido, Apuesta, PrediccionType } from './types';
import { getGeneratedHtml } from './generatedHtml';

export default function App() {
  // Query parameters & WhatsApp ID ID State
  const [whatsappId, setWhatsappId] = useState<string>('');
  const [isUrlParamValid, setIsUrlParamValid] = useState<boolean>(false);
  const [showSimulateInput, setShowSimulateInput] = useState<string>('573204387562'); // Default mock whatsapp
  
  // Supabase states
  const [supabaseUrl, setSupabaseUrl] = useState<string>(() => {
    const metaEnv = (import.meta as any).env || {};
    return metaEnv.VITE_SUPABASE_URL || localStorage.getItem('supabase_url') || '';
  });
  const [supabaseKey, setSupabaseKey] = useState<string>(() => {
    const metaEnv = (import.meta as any).env || {};
    return metaEnv.VITE_SUPABASE_KEY || localStorage.getItem('supabase_key') || '';
  });
  const [isSupabaseConfigured, setIsSupabaseConfigured] = useState<boolean>(false);
  const [showConfigPanel, setShowConfigPanel] = useState<boolean>(false);
  const [isCheckingConnection, setIsCheckingConnection] = useState<boolean>(false);
  const [connectionMessage, setConnectionMessage] = useState<{ text: string; error: boolean } | null>(null);

  // App data states
  const [partidos, setPartidos] = useState<Partido[]>([]);
  const [apuestas, setApuestas] = useState<Record<number, PrediccionType>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savingApuesta, setSavingApuesta] = useState<number | null>(null);
  const [recentSaved, setRecentSaved] = useState<Record<number, string>>({}); // Mapping: partido_id -> prediction string

  // View tab switcher ("predicciones" vs "resultados")
  const [viewMode, setViewMode] = useState<'predicciones' | 'resultados'>('predicciones');
  const [isOpenMenu, setIsOpenMenu] = useState<boolean>(false);
  const [isOpenUserMenu, setIsOpenUserMenu] = useState<boolean>(false);

  // Accordion toggle state for each World Cup phase
  const [openPhases, setOpenPhases] = useState<Record<string, boolean>>({
    'Fase de Grupos': true,
    'Octavos de Final': true,
    'Cuartos de Final': true,
    'Gran Final': true
  });

  // Simulated scores in local state: ID -> { marcador_local, marcador_visitante }
  // Preset some actual match results to make the Results section instantly interesting!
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

  // Demo / Sandbox Mode state (active if Supabase credentials aren't set)
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [demoPartidos, setDemoPartidos] = useState<Partido[]>([
    // Fase de Grupos - Grupo A
    { id: 1, equipo_local: 'Argentina', equipo_visitante: 'Arabia Saudita', fecha_hora: '2026-06-11T18:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 2, equipo_local: 'Francia', equipo_visitante: 'Polonia', fecha_hora: '2026-06-12T15:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 3, equipo_local: 'Argentina', equipo_visitante: 'Francia', fecha_hora: '2026-06-16T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    // Fase de Grupos - Grupo B
    { id: 4, equipo_local: 'Brasil', equipo_visitante: 'Camerún', fecha_hora: '2026-06-12T18:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 5, equipo_local: 'España', equipo_visitante: 'Japón', fecha_hora: '2026-06-13T15:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 6, equipo_local: 'Brasil', equipo_visitante: 'España', fecha_hora: '2026-06-17T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    // Fase de Grupos - Grupo C
    { id: 7, equipo_local: 'Inglaterra', equipo_visitante: 'Estados Unidos', fecha_hora: '2026-06-13T18:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 8, equipo_local: 'Marruecos', equipo_visitante: 'Ecuador', fecha_hora: '2026-06-14T15:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 9, equipo_local: 'Inglaterra', equipo_visitante: 'Marruecos', fecha_hora: '2026-06-18T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },
    // Fase de Grupos - Grupo D
    { id: 10, equipo_local: 'Colombia', equipo_visitante: 'Italia', fecha_hora: '2026-06-14T18:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 11, equipo_local: 'Alemania', equipo_visitante: 'Canadá', fecha_hora: '2026-06-15T15:00:00Z', estado: 'finalizado', fase: 'Fase de Grupos' },
    { id: 12, equipo_local: 'Alemania', equipo_visitante: 'Colombia', fecha_hora: '2026-06-19T21:00:00Z', estado: 'pendiente', fase: 'Fase de Grupos' },

    // Octavos de Final
    { id: 13, equipo_local: '1A', equipo_visitante: '2B', fecha_hora: '2026-06-22T18:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
    { id: 14, equipo_local: '1B', equipo_visitante: '2A', fecha_hora: '2026-06-23T18:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
    { id: 15, equipo_local: '1C', equipo_visitante: '2D', fecha_hora: '2026-06-24T18:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
    { id: 16, equipo_local: '1D', equipo_visitante: '2C', fecha_hora: '2026-06-25T18:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },

    // Cuartos de Final
    { id: 17, equipo_local: 'Ganador Octavos 1', equipo_visitante: 'Ganador Octavos 3', fecha_hora: '2026-06-28T18:00:00Z', estado: 'pendiente', fase: 'Cuartos de Final' },
    { id: 18, equipo_local: 'Ganador Octavos 2', equipo_visitante: 'Ganador Octavos 4', fecha_hora: '2026-06-29T18:00:00Z', estado: 'pendiente', fase: 'Cuartos de Final' },

    // Gran Final
    { id: 19, equipo_local: 'Ganador Cuartos 1', equipo_visitante: 'Ganador Cuartos 2', fecha_hora: '2026-07-05T20:00:00Z', estado: 'pendiente', fase: 'Gran Final' }
  ]);
  const [demoApuestas, setDemoApuestas] = useState<Record<number, PrediccionType>>({});

  // Code Tab state for generated single-file index.html
  const [showCodeModal, setShowCodeModal] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Parse URL on mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const user = urlParams.get('user');
    if (user && user.trim() !== '') {
      setWhatsappId(user.trim());
      setIsUrlParamValid(true);
    } else {
      setIsUrlParamValid(false);
    }
  }, []);

  // Validate credentials on configuration change
  useEffect(() => {
    const isValidUrl = (url: string) => {
      if (!url) return false;
      const trimmed = url.trim();
      return trimmed.startsWith('http://') || trimmed.startsWith('https://');
    };

    if (supabaseUrl && supabaseKey && isValidUrl(supabaseUrl)) {
      setIsSupabaseConfigured(true);
      setErrorMsg(null);
    } else {
      setIsSupabaseConfigured(false);
      setIsDemoMode(true); // Automatically enable Demo mode if not configured
      if (supabaseUrl && !isValidUrl(supabaseUrl)) {
        setErrorMsg('La URL de Supabase configurada no es válida. Debe comenzar con http:// o https://');
      }
    }
  }, [supabaseUrl, supabaseKey]);

  // Fetch Partidos and Apuestas from Supabase
  const fetchData = async (currentWhatsappId = whatsappId) => {
    if (!supabaseUrl || !supabaseKey) {
      setErrorMsg('Configura la URL y KEY de Supabase para conectar con tus datos reales.');
      return;
    }

    const isValidUrl = supabaseUrl.trim().startsWith('http://') || supabaseUrl.trim().startsWith('https://');
    if (!isValidUrl) {
      setErrorMsg('La URL de Supabase no es válida. Debe comenzar con http:// o https://');
      setIsDemoMode(true);
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createClient(supabaseUrl, supabaseKey);

      // 1. Fetch partidos: inside schemas 'polla' (load all matches)
      const { data: listPartidos, error: partidosErr } = await supabase
        .schema('polla')
        .from('partidos')
        .select('*');

      if (partidosErr) {
        throw new Error(`Error cargando partidos de la polla: ${partidosErr.message}`);
      }

      if (listPartidos && listPartidos.length > 0) {
        setPartidos(listPartidos);
      } else {
        // Fallback to the prepopulated 19 matches structure if database partidos table is empty
        setPartidos(demoPartidos);
      }

      // 2. Fetch existing bets for this user in 'polla.apuestas'
      if (currentWhatsappId) {
        const { data: listApuestas, error: apuestasErr } = await supabase
          .schema('polla')
          .from('apuestas')
          .select('*')
          .eq('whatsapp_id', currentWhatsappId);

        if (apuestasErr) {
          // Sometimes the apuestas table might be empty or query fails but matches load successfully, we log it
          console.warn(`Error de apuestas: ${apuestasErr.message}`);
        } else if (listApuestas) {
          // Pre-populate state dictionary: partido_id -> prediccion
          const betsDict: Record<number, PrediccionType> = {};
          listApuestas.forEach((ap: any) => {
            betsDict[ap.partido_id] = ap.prediccion as PrediccionType;
          });
          setApuestas(betsDict);
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error de conexión con Supabase. Inténtalo de nuevo.');
      setIsDemoMode(true); // fall back safely
    } finally {
      setLoading(false);
    }
  };

  // Trigger loading of database records when whatsappId or config matches
  useEffect(() => {
    if (isSupabaseConfigured && whatsappId && !isDemoMode) {
      fetchData();
    }
  }, [whatsappId, isSupabaseConfigured, isDemoMode]);

  // Test Connection helper
  const testSupabaseConnection = async () => {
    if (!supabaseUrl || !supabaseKey) {
      setConnectionMessage({ text: 'Por favor, llena ambos campos obligatorios.', error: true });
      return;
    }

    const isValidUrl = supabaseUrl.trim().startsWith('http://') || supabaseUrl.trim().startsWith('https://');
    if (!isValidUrl) {
      setConnectionMessage({ text: 'La URL de Supabase debe comenzar con http:// o https://', error: true });
      return;
    }

    setIsCheckingConnection(true);
    setConnectionMessage(null);

    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      // Try simple query on partidos inside schema custom 'polla'
      const { data, error } = await supabase
        .schema('polla')
        .from('partidos')
        .select('count', { count: 'exact', head: true });

      if (error) {
        throw new Error(error.message);
      }

      setConnectionMessage({ text: '¡Conexión Exitosa con el esquema polla!', error: false });
      localStorage.setItem('supabase_url', supabaseUrl);
      localStorage.setItem('supabase_key', supabaseKey);
      setIsSupabaseConfigured(true);
      setErrorMsg(null);
      setIsDemoMode(false);
      // load records immediately
      fetchData();
    } catch (err: any) {
      console.error(err);
      setConnectionMessage({ 
        text: `Error de conexión: ${err.message}. Verifica que exista el esquema 'polla' y la tabla 'partidos'.`, 
        error: true 
      });
    } finally {
      setIsCheckingConnection(false);
    }
  };

  // Reset Saved settings
  const handleClearConfig = () => {
    localStorage.removeItem('supabase_url');
    localStorage.removeItem('supabase_key');
    setSupabaseUrl('');
    setSupabaseKey('');
    setIsSupabaseConfigured(false);
    setPartidos([]);
    setApuestas({});
    setIsDemoMode(true);
    setConnectionMessage(null);
  };

  // Reset session, simulated logout (Requirement 6)
  const handleLogout = () => {
    setWhatsappId('');
    setIsUrlParamValid(false);
    setApuestas({});
    setDemoApuestas({});
    setIsOpenUserMenu(false);
    // Clear url query parameter gracefully
    const url = new URL(window.location.href);
    url.searchParams.delete('user');
    window.history.pushState({}, '', url.pathname);
  };

  // Safe Upsert of predictions
  const handleMakePrediction = async (partidoId: number, prediccion: PrediccionType) => {
    // Check if betting period is active (Requirement 6)
    if (new Date() >= new Date('2026-06-11T18:00:00Z')) {
      alert('⚠️ El período de pronósticos ha cerrado porque el Mundial ya ha comenzado.');
      return;
    }

    if (isDemoMode) {
      setSavingApuesta(partidoId);
      // Simulate real-world delay for flawless visual interaction
      setTimeout(() => {
        setDemoApuestas(prev => ({ ...prev, [partidoId]: prediccion }));
        setRecentSaved(prev => ({ ...prev, [partidoId]: prediccion }));
        setSavingApuesta(null);
      }, 500);
      return;
    }

    if (!supabaseUrl || !supabaseKey || !whatsappId) {
      alert('Error en el envío: Hace falta el ID de WhatsApp o credenciales de Supabase.');
      return;
    }

    const isValidUrl = supabaseUrl.trim().startsWith('http://') || supabaseUrl.trim().startsWith('https://');
    if (!isValidUrl) {
      alert('Error en el envío: La URL de Supabase no es válida. Debe comenzar con http:// o https://');
      return;
    }

    setSavingApuesta(partidoId);
    setErrorMsg(null);

    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      
      const apuestaPayload = {
        whatsapp_id: whatsappId,
        partido_id: partidoId,
        prediccion: prediccion
      };

      // Upsert based on composite key (whatsapp_id, partido_id) inside schema custom 'polla'
      const { data, error } = await supabase
        .schema('polla')
        .from('apuestas')
        .upsert(apuestaPayload, { onConflict: 'whatsapp_id,partido_id' });

      if (error) {
        throw new Error(`No se pudo registrar la apuesta: ${error.message}`);
      }

      // Success
      setApuestas(prev => ({
        ...prev,
        [partidoId]: prediccion
      }));
      setRecentSaved(prev => ({
        ...prev,
        [partidoId]: prediccion
      }));

    } catch (err: any) {
      console.error("Upsert fail:", err);
      alert(`⚠️ Falló el registro: ${err.message}`);
    } finally {
      setSavingApuesta(null);
    }
  };

  // Format dates beautiful and custom-styled
  const formatMatchDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      
      // Formatting options for an elegant Spanish output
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
    } catch (e) {
      return dateString;
    }
  };

  // Country Flags automatic mapping for sports aesthetic
  const getFlagEmoji = (countryName: string): string => {
    const flags: Record<string, string> = {
      'Argentina': '🇦🇷',
      'Brasil': '🇧🇷',
      'México': '🇲🇽',
      'Ecuador': '🇪🇨',
      'Alemania': '🇩🇪',
      'España': '🇪🇸',
      'Francia': '🇫🇷',
      'Inglaterra': '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
      'Italia': '🇮🇹',
      'Estados Unidos': '🇺🇸',
      'Japón': '🇯🇵',
      'Marruecos': '🇲🇦',
      'Croacia': '🇭🇷',
      'Portugal': '🇵🇹',
      'Uruguay': '🇺🇾',
      'Canadá': '🇨🇦',
      'Colombia': '🇨🇴',
      'Chile': '🇨🇱',
      'Bélgica': '🇧🇪',
      'Países Bajos': '🇳🇱',
      'Arabia Saudita': '🇸🇦',
      'Senegal': '🇸🇳',
      'Polonia': '🇵🇱',
      'Camerún': '🇨🇲'
    };
    
    const normalized = countryName.trim();
    if (flags[normalized]) return flags[normalized];
    
    for (const [key, val] of Object.entries(flags)) {
      if (normalized.toLowerCase().includes(key.toLowerCase())) {
        return val;
      }
    }
    return '⚽';
  };

  // Get 3-letter initials for countries
  const getTeamInitials = (countryName: string): string => {
    const abbrevs: Record<string, string> = {
      'Argentina': 'ARG', 'Brasil': 'BRA', 'México': 'MEX', 'Ecuador': 'ECU',
      'Alemania': 'GER', 'España': 'ESP', 'Francia': 'FRA', 'Inglaterra': 'ENG',
      'Italia': 'ITA', 'Estados Unidos': 'USA', 'Japón': 'JPN', 'Marruecos': 'MAR',
      'Croacia': 'CRO', 'Portugal': 'POR', 'Uruguay': 'URU', 'Canadá': 'CAN',
      'Colombia': 'COL', 'Chile': 'CHI', 'Bélgica': 'BEL', 'Países Bajos': 'NED',
      'Arabia Saudita': 'KSA', 'Senegal': 'SEN', 'Polonia': 'POL', 'Camerún': 'CMR'
    };
    const norm = countryName.trim();
    if (abbrevs[norm]) return abbrevs[norm];
    for (const [key, val] of Object.entries(abbrevs)) {
      if (norm.toLowerCase().includes(key.toLowerCase())) {
        return val;
      }
    }
    return countryName.slice(0, 3).toUpperCase();
  };

  // Seed Power Index to elegantly break standings ties before points exist
  const teamPower: Record<string, number> = {
    'Argentina': 100, 'Brasil': 98, 'Francia': 95, 'Inglaterra': 94,
    'España': 92, 'Alemania': 90, 'Italia': 88, 'Colombia': 85,
    'Ecuador': 80, 'Estados Unidos': 75, 'Marruecos': 70, 'Polonia': 65,
    'Japón': 60, 'Arabia Saudita': 50, 'Camerún': 45, 'Canadá': 40
  };

  // Compile Group standings dynamically based on predictions + finished games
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

    // Group Match ID mappings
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

      let prediction = currentApuestas[matchId];
      let homeWin = false;
      let isDraw = false;
      let awayWin = false;
      let played = false;

      if (prediction) {
        played = true;
        if (prediction === 'LOCAL') homeWin = true;
        else if (prediction === 'EMPATE') isDraw = true;
        else if (prediction === 'VISITANTE') awayWin = true;
      } else if (match.estado === 'finalizado' || simulatedScores[matchId]) {
        played = true;
        const score = simulatedScores[matchId] || { L: 0, V: 0 };
        if (score.L > score.V) homeWin = true;
        else if (score.L < score.V) awayWin = true;
        else isDraw = true;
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

    // Sort by: Points, then Weight Seeding Power standard
    return [...teams].sort((teamA, teamB) => {
      const pDiff = pts[teamB] - pts[teamA];
      if (pDiff !== 0) return pDiff;
      return (teamPower[teamB] || 0) - (teamPower[teamA] || 0);
    });
  };

  // Recalculates team assignments for knockout stages in a chain reaction!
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
      if (prediction === 'EMPATE') return match.equipo_local; // Local wins penalties shootout default

      // Or fallback simulated outcome scoreboard
      const score = simulatedScores[matchId];
      if (score) {
        if (score.L >= score.V) return match.equipo_local;
        return match.equipo_visitante;
      }

      return placeholder;
    };

    // 1. Setup Octavos matches (13, 14, 15, 16)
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

    // 2. Setup Cuartos matches (17, 18) based on Octavos winners
    resolved.forEach(p => {
      if (p.id === 17) {
        p.equipo_local = getKnockoutWinner(13, 'Ganador Octavos 1');
        p.equipo_visitante = getKnockoutWinner(15, 'Ganador Octavos 3');
      } else if (p.id === 18) {
        p.equipo_local = getKnockoutWinner(14, 'Ganador Octavos 2');
        p.equipo_visitante = getKnockoutWinner(16, 'Ganador Octavos 4');
      }
    });

    // 3. Setup Final based on Cuartos winners
    resolved.forEach(p => {
      if (p.id === 19) {
        p.equipo_local = getKnockoutWinner(17, 'Ganador Cuartos 1');
        p.equipo_visitante = getKnockoutWinner(18, 'Ganador Cuartos 2');
      }
    });

    return resolved;
  };

  // Helper to randomize outcomes for all games to play with results tab
  const handleRandomizeScores = () => {
    const randomized: Record<number, { L: number; V: number }> = {};
    for (let i = 1; i <= 19; i++) {
      // Plausible football score weighted slightly towards home advantage
      const h = Math.floor(Math.random() * 4);
      const a = Math.floor(Math.random() * 3);
      randomized[i] = { L: h, V: a };
    }
    setSimulatedScores(randomized);
  };

  // Simulated enter via dashboard
  const handleSimulateUrlEntrance = () => {
    if (!showSimulateInput.trim()) return;
    setWhatsappId(showSimulateInput.trim());
    setIsUrlParamValid(true);
    // Push parameter to window search without refreshing
    const newurl = `${window.location.protocol}//${window.location.host}${window.location.pathname}?user=${showSimulateInput.trim()}`;
    window.history.pushState({ path: newurl }, '', newurl);
  };

  // Code template of the single-file HTML as requested
  const generatedHtmlCode = getGeneratedHtml(supabaseUrl, supabaseKey);
  const _ignoredTemplate = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Polla Mundialista 2026</title>
  
  <!-- Tailwind CSS v4 CDN -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4/dist/index.global.css">
  
  <!-- Google Fonts: Outfit & Inter & JetBrains Mono -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  
  <style>
    :root {
      --font-sans: "Inter", sans-serif;
      --font-display: "Outfit", sans-serif;
      --font-mono: "JetBrains Mono", monospace;
    }
    body {
      font-family: var(--font-sans);
      background-color: #0A0A0B;
      color: #FAFAFA;
    }
    .font-display {
      font-family: var(--font-display);
    }
    .font-mono {
      font-family: var(--font-mono);
    }
  </style>
</head>
<body class="bg-[#0A0A0B] text-gray-100">

  <!-- Main Container -->
  <div class="min-h-screen max-w-md mx-auto flex flex-col relative px-4 py-8">
    
    <!-- Top Layout Header / Brand -->
    <header class="flex items-center justify-between mb-6 pb-4 border-b border-[#27272A]">
      <div class="flex items-center gap-3">
        <span class="text-3xl leading-none">🏆</span>
        <div>
          <h1 class="font-display font-black text-xl text-[#FACC15] tracking-tight uppercase">Polla Mundialista 2026</h1>
          <p class="text-[9px] text-gray-500 font-mono tracking-widest font-semibold uppercase">FIFA WORLD CUP 2026</p>
        </div>
      </div>
      
      <!-- WhastApp ID Banner indicator -->
      <div id="whatsapp-indicator" class="hidden items-center gap-1.5 bg-[#10b981]/10 border border-[#10b981]/20 rounded-md px-2.5 py-1">
        <span class="w-1.5 h-1.5 bg-[#10b981] rounded-full animate-pulse"></span>
        <span id="whatsapp-badge-text" class="text-[10px] text-[#10b981] font-mono tracking-wider font-semibold"></span>
      </div>
    </header>

    <!-- Error Banner alert / Warns -->
    <div id="alert-banner" class="hidden mb-4 p-4 rounded-xl border flex items-start gap-3 bg-red-950/20 border-red-500/20 text-red-200">
      <span class="text-xl">⚠️</span>
      <div>
        <p class="font-bold text-sm">Error</p>
        <p id="alert-banner-text" class="text-xs"></p>
      </div>
    </div>

    <!-- MAIN VIEWPORT CONTENT -->
    <main class="flex-1 flex flex-col">
      
      <!-- Bloqueo Acceso Restringido (WhatsApp ID error state) -->
      <section id="restricted-gate" class="hidden flex-1 flex-col items-center justify-center text-center py-10 px-2 my-auto">
        <div class="w-16 h-16 bg-[#FACC15]/10 border border-[#FACC15]/20 rounded-xl flex items-center justify-center text-3xl mb-5 shadow-lg shadow-[#FACC15]/2">🔒</div>
        <h2 class="font-display font-black text-lg text-[#FACC15] mb-2 uppercase tracking-tight">Acceso Restringido</h2>
        <p class="text-xs text-gray-400 leading-relaxed max-w-sm mb-6">
          Para ver los partidos y registrar tus apuestas, debes utilizar el enlace con identificador exclusivo que te envió nuestro bot de WhatsApp.
        </p>
        <div class="bg-[#18181B] rounded-lg p-3 text-xs text-gray-400 font-mono border border-[#27272A] w-full">
          Falta el parámetro: <span class="bg-[#FACC15]/10 text-[#FACC15] px-1.5 py-0.5 rounded font-bold font-mono">?user=TU_ID_WHATSAPP</span>
        </div>
      </section>

      <!-- Partidos List Container Section -->
      <section id="partidos-section" class="hidden flex-1 flex flex-col gap-4">
        <div class="flex items-center justify-between mb-2">
          <div class="flex items-center gap-2">
            <span class="text-sm">📅</span>
            <h3 class="font-mono font-bold text-xs tracking-wider text-gray-400 uppercase">Partidos Pendientes</h3>
          </div>
          <span id="match-count-badge" class="bg-[#18181B] border border-[#27272A] text-[10px] text-[#FACC15] font-mono px-2.5 py-0.5 rounded-md font-semibold">0 Pendientes</span>
        </div>

        <!-- Skeleton Loader -->
        <div id="partidos-loader" class="flex flex-col gap-3 py-16 items-center justify-center text-gray-500">
          <svg class="animate-spin h-6 w-6 text-[#FACC15] mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span class="text-xs font-mono">Consultando base de datos...</span>
        </div>

        <!-- No matches container -->
        <div id="no-partidos" class="hidden p-8 text-center bg-[#18181B]/50 rounded-lg border border-[#27272A] my-auto">
          <span class="text-3xl block mb-2">🏟️</span>
          <p class="font-display font-medium text-sm text-gray-400">No hay partidos pendientes</p>
          <p class="text-xs text-gray-500 mt-1">Todos los partidos ya han iniciado o fueron procesados.</p>
        </div>

        <!-- Partidos dynamic items place-holder -->
        <div id="partidos-list" class="flex flex-col gap-4"></div>
      </section>

    </main>

    <!-- App footer -->
    <footer class="mt-8 pt-4 border-t border-[#27272A] flex items-center justify-between text-[10px] text-gray-500 font-mono">
      <span>Polla Mundialista © 2026</span>
      <span>v1.0.8</span>
    </footer>

  </div>

  <!-- Supabase Client Official SDK via CDN -->
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  
  <script>
    // --- CONFÍGURACIÓN CLAVE ---
    // Coloca tu URL y KEY anónima correspondientes de Supabase:
    const SUPABASE_URL = "${supabaseUrl || 'https://tu-proyecto.supabase.co'}";
    const SUPABASE_KEY = "${supabaseKey || 'tu-anon-role-key-aqui'}";
    
    let supabase = null;
    let whatsappId = null;
    let existingPredictions = {}; // dictionary match_id -> choice

    // Flag Emojis selector helper
    function getFlagEmoji(countryName) {
      const flags = {
        'Argentina': '🇦🇷', 'Brasil': '🇧🇷', 'México': '🇲🇽', 'Ecuador': '🇪🇨',
        'Alemania': '🇩🇪', 'España': '🇪🇸', 'Francia': '🇫🇷', 'Inglaterra': '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
        'Italia': '🇮🇹', 'Estados Unidos': '🇺🇸', 'Japón': '🇯🇵', 'Marruecos': '🇲🇦',
        'Croacia': '🇭🇷', 'Portugal': '🇵🇹', 'Uruguay': '🇺🇾', 'Canadá': '🇨🇦',
        'Colombia': '🇨🇴', 'Chile': '🇨🇱', 'Bélgica': '🇧🇪', 'Países Bajos': '🇳🇱'
      };
      const normalized = countryName.trim();
      if (flags[normalized]) return flags[normalized];
      for (const [key, val] of Object.entries(flags)) {
        if (normalized.toLowerCase().includes(key.toLowerCase())) return val;
      }
      return '⚽';
    }

    // Date formatter helper in legible 12-hour local timezone
    function formatMatchDate(dateString) {
      try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        const options = {
          weekday: 'long', day: 'numeric', month: 'short',
          hour: 'numeric', minute: '2-digit', hour12: true
        };
        const formatted = date.toLocaleDateString('es-ES', options);
        return formatted.charAt(0).toUpperCase() + formatted.slice(1);
      } catch (e) {
        return dateString;
      }
    }

    // UI feedback elements management
    function showError(message) {
      const banner = document.getElementById('alert-banner');
      const text = document.getElementById('alert-banner-text');
      banner.classList.remove('hidden');
      text.innerText = message;
    }

    // App Initialization Orchestrator
    async function initApp() {
      // 1. Capture user param from URL
      const urlParams = new URLSearchParams(window.location.search);
      const userParam = urlParams.get('user');

      if (!userParam || userParam.trim() === '') {
        // Blocks display and shows gate
        document.getElementById('restricted-gate').classList.remove('hidden');
        document.getElementById('partidos-section').classList.add('hidden');
        return;
      }

      whatsappId = userParam.trim();
      
      // Setup WhatsApp badge UI indicator
      const badgText = document.getElementById('whatsapp-badge-text');
      const badgBox = document.getElementById('whatsapp-indicator');
      badgText.innerText = '+' + whatsappId;
      badgBox.classList.remove('hidden');
      badgBox.classList.add('flex');

      // Show matches box
      document.getElementById('partidos-section').classList.remove('hidden');

      // 2. Setup database client
      if (!SUPABASE_URL || SUPABASE_URL.includes('your-project') || SUPABASE_URL.includes('tu-proyecto')) {
        document.getElementById('partidos-loader').classList.add('hidden');
        showError('Supabase no está configurado. Reemplaza las constantes SUPABASE_URL y SUPABASE_KEY al inicio del script.');
        return;
      }

      const isValidUrl = SUPABASE_URL.trim().startsWith('http://') || SUPABASE_URL.trim().startsWith('https://');
      if (!isValidUrl) {
        document.getElementById('partidos-loader').classList.add('hidden');
        showError('La constante SUPABASE_URL no contiene un URL HTTP/HTTPS válido.');
        return;
      }

      try {
        supabase = supabaseClient.createClient(SUPABASE_URL, SUPABASE_KEY);
        
        // Load entries
        await loadPartidosAndApuestas();
      } catch(err) {
        console.error(err);
        document.getElementById('partidos-loader').classList.add('hidden');
        showError('Error iniciando el SDK de Supabase: ' + err.message);
      }
    }

    // Load matches with state = 'pendiente' & existing user bets
    async function loadPartidosAndApuestas() {
      const loader = document.getElementById('partidos-loader');
      const container = document.getElementById('partidos-list');
      const noMatches = document.getElementById('no-partidos');
      const countRep = document.getElementById('match-count-badge');
      
      loader.classList.remove('hidden');
      container.innerHTML = '';
      noMatches.classList.add('hidden');

      try {
        // Query Partidos (Schema custom 'polla')
        const { data: listPartidos, error: partidosErr } = await supabase
          .schema('polla')
          .from('partidos')
          .select('*')
          .eq('estado', 'pendiente');

        if (partidosErr) {
          throw new Error('Error de partidos: ' + partidosErr.message);
        }

        // Query Apuestas (Schema custom 'polla')
        const { data: listApuestas, error: apuestasErr } = await supabase
          .schema('polla')
          .from('apuestas')
          .select('*')
          .eq('whatsapp_id', whatsappId);

        if (apuestasErr) {
          console.warn('Advertencia cargando apuestas:', apuestasErr.message);
        } else if (listApuestas) {
          existingPredictions = {};
          listApuestas.forEach(bet => {
            existingPredictions[bet.partido_id] = bet.prediccion;
          });
        }

        loader.classList.add('hidden');

        if (!listPartidos || listPartidos.length === 0) {
          noMatches.classList.remove('hidden');
          countRep.innerText = '0 Pendientes';
          return;
        }

        countRep.innerText = listPartidos.length + ' Pendientes';

        // Render dynamic matches cards
        listPartidos.forEach(partido => {
          const gameId = partido.id;
          const userHasBet = existingPredictions[gameId] !== undefined;
          const userBetVal = existingPredictions[gameId];
          
          const flagLocal = getFlagEmoji(partido.equipo_local);
          const flagVisitante = getFlagEmoji(partido.equipo_visitante);
          const rawDate = partido.fecha_hora;
          const prettyDate = formatMatchDate(rawDate);

          // Card UI Builder
          const cardHtml = \`
            <div class="bg-[#18181B] border border-[#27272A] rounded-lg p-4 shadow-sm transition duration-300 hover:border-[#FACC15]/30 relative" id="card-\\\${gameId}">
              
              <!-- Match date -->
              <div class="flex items-center gap-1.5 text-[10px] text-gray-400 font-mono mb-3 bg-[#111113] border border-[#27272A] px-2.5 py-1 rounded w-fit">
                <span class="text-xs">📅</span>
                <span>\\\${prettyDate}</span>
              </div>

              <!-- Teams grid alignment -->
              <div class="flex items-center justify-between gap-2 mb-4">
                
                <!-- Local team display -->
                <div class="flex-1 flex flex-col items-center justify-center text-center">
                  <span class="text-3xl mb-1 filter drop-shadow-md">\\\${flagLocal}</span>
                  <span class="font-display font-medium text-xs text-gray-200 mt-1 whitespace-nowrap overflow-hidden text-ellipsis max-w-[100px]">\\\${partido.equipo_local}</span>
                </div>

                <!-- Matchup central separator -->
                <div class="flex flex-col items-center justify-center px-2">
                  <span class="text-xs font-mono px-2 py-0.5 rounded bg-[#0A0A0B] border border-[#27272A] text-[#FACC15]/80 font-bold">VS</span>
                </div>

                <!-- Visitante team display -->
                <div class="flex-1 flex flex-col items-center justify-center text-center">
                  <span class="text-3xl mb-1 filter drop-shadow-md">\\\${flagVisitante}</span>
                  <span class="font-display font-medium text-xs text-gray-200 mt-1 whitespace-nowrap overflow-hidden text-ellipsis max-w-[100px]">\\\${partido.equipo_visitante}</span>
                </div>

              </div>

              <!-- Predictions dynamic button action panel -->
              <div class="grid grid-cols-3 gap-2" id="buttons-container-\\\${gameId}">
                <button onclick="savePrediction(\\\${gameId}, 'LOCAL')" 
                  class="bet-btn-local bg-[#0a0a0b] hover:bg-[#FACC15]/10 border border-[#27272A] text-xs font-bold font-mono py-2 px-1.5 rounded-lg text-gray-300 hover:text-[#FACC15] hover:border-[#FACC15]/40 transition duration-200 cursor-pointer">
                  1 (Local)
                </button>
                <button onclick="savePrediction(\\\${gameId}, 'EMPATE')" 
                  class="bet-btn-empate bg-[#0a0a0b] hover:bg-[#FACC15]/10 border border-[#27272A] text-xs font-bold font-mono py-2 px-1.5 rounded-lg text-gray-300 hover:text-[#FACC15] hover:border-[#FACC15]/40 transition duration-200 cursor-pointer">
                  X (Empate)
                </button>
                <button onclick="savePrediction(\\\${gameId}, 'VISITANTE')" 
                  class="bet-btn-visitante bg-[#0a0a0b] hover:bg-[#FACC15]/10 border border-[#27272A] text-xs font-bold font-mono py-2 px-1.5 rounded-lg text-gray-300 hover:text-[#FACC15] hover:border-[#FACC15]/40 transition duration-200 cursor-pointer">
                  2 (Visita)
                </button>
              </div>

              <!-- Message confirmation box placeholder -->
              <div id="confirmation-box-\\\${gameId}" class="mt-3 text-center hidden">
                <div class="inline-flex items-center justify-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-md px-3 py-1.5 text-[11px] text-emerald-400 font-bold font-mono w-full">
                  <span class="leading-none text-xs">✅</span>
                  <span>¡Predicción guardada: <strong id="prediction-text-\\\${gameId}"></strong>!</span>
                </div>
              </div>

            </div>
          \`;

          container.insertAdjacentHTML('beforeend', cardHtml);

          // Apply state instantly on render if prediction existed previously
          if (userHasBet) {
            applyPredictionFeedback(gameId, userBetVal);
          }
        });

      } catch (err) {
        console.error(err);
        loader.classList.add('hidden');
        showError(err.message || 'Error cargando datos. Por favor, reintente.');
      }
    }

    // Front-end state updating of predicted card matching
    function applyPredictionFeedback(partidoId, predictionVal) {
      const container = document.getElementById('buttons-container-' + partidoId);
      const confBox = document.getElementById('confirmation-box-' + partidoId);
      const confTxt = document.getElementById('prediction-text-' + partidoId);

      if (!container || !confBox) return;

      // Lock buttons visually and behaviorally
      container.classList.add('opacity-40', 'pointer-events-none');
      
      // Highlight the choice
      const localBtn = container.querySelector('.bet-btn-local');
      const empateBtn = container.querySelector('.bet-btn-empate');
      const visitanteBtn = container.querySelector('.bet-btn-visitante');

      if (predictionVal === 'LOCAL') {
        localBtn.className = "bg-[#ebd635]/10 border-[#ebd635]/30 text-[#ebd635] text-xs font-semibold py-2 px-1.5 rounded-lg";
      } else if (predictionVal === 'EMPATE') {
        empateBtn.className = "bg-[#ebd635]/10 border-[#ebd635]/30 text-[#ebd635] text-xs font-semibold py-2 px-1.5 rounded-lg";
      } else if (predictionVal === 'VISITANTE') {
        visitanteBtn.className = "bg-[#ebd635]/10 border-[#ebd635]/30 text-[#ebd635] text-xs font-semibold py-2 px-1.5 rounded-lg";
      }

      // Show confirmation alert underneath
      confBox.classList.remove('hidden');
      confTxt.innerText = predictionVal;
    }

    // Upsert Handler Triggered by action buttons
    async function savePrediction(partidoId, chosenPrediction) {
      // Find buttons container
      const container = document.getElementById('buttons-container-' + partidoId);
      if (!container) return;

      // Disable buttons during transition to avoid multiple requests
      container.classList.add('opacity-40', 'pointer-events-none');

      try {
        // Upsert to Custom database schema 'polla' on table 'apuestas'
        const { error } = await supabase
          .schema('polla')
          .from('apuestas')
          .upsert({
            whatsapp_id: whatsappId,
            partido_id: partidoId,
            prediccion: chosenPrediction
          }, { onConflict: 'whatsapp_id,partido_id' });

        if (error) {
          throw new Error(error.message);
        }

        // Apply visual feedback upon success
        applyPredictionFeedback(partidoId, chosenPrediction);

      } catch (err) {
        console.error(err);
        alert('⚠️ Error al registrar apuesta: ' + err.message);
        // Reset container so they can try again
        container.classList.remove('opacity-40', 'pointer-events-none');
      }
    }

    // Trigger Orchestrator
    window.addEventListener('DOMContentLoaded', initApp);
  </script>
</body>
</html>`;

  // Download logic for production asset
  const handleDownloadHtml = () => {
    const element = document.createElement("a");
    const file = new Blob([generatedHtmlCode], {type: 'text/html'});
    element.href = URL.createObjectURL(file);
    element.download = "index.html";
    document.body.appendChild(element); // Required for this to work in FireFox
    element.click();
    document.body.removeChild(element);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(generatedHtmlCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#07090c] text-gray-100 flex flex-col md:flex-row md:items-stretch overflow-x-hidden selection:bg-[#ebd635]/30 selection:text-white">
      
      {/* LEFT SIDEBAR PANEL: INSTRUCTIONS & CONTROLLERS (DESKTOP HIDDEN IN DEPLOY BUT PERFECT FOR BUILD STAGE) */}
      <div className="flex-1 max-w-xl mx-auto w-full p-4 lg:p-8 flex flex-col justify-start gap-6 border-r border-[#151c24] bg-[#0c1015]/80 overflow-y-auto">
        
        {/* Brand & Concept */}
        <div className="flex flex-col gap-2">
          <div className="inline-flex items-center gap-2 bg-[#ebd635]/15 border border-[#ebd635]/25 rounded-md px-2.5 py-1 text-xs text-[#ebd635] w-fit font-mono font-medium tracking-wide">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            <span>AI STUDIO BUILD - PRESTIGIO</span>
          </div>
          <h1 className="text-3xl font-display font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-gray-100 to-[#ebd635]">
            Polla Mundialista 2026
          </h1>
          <p className="text-sm text-gray-400">
            Arquitectura moderna, liviana y eficiente optimizada para flujos de registro rápidos desde mensajería.
          </p>
        </div>

        {/* Database Config Settings Drawer Accordion */}
        <div className="bg-[#121820] border border-[#202935] rounded-2xl p-5 shadow-xl transition-all duration-300">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#202935]/60">
            <h2 className="font-display font-bold text-sm uppercase tracking-wider text-gray-300 flex items-center gap-2">
              <Database className="w-4 h-4 text-[#ebd635]" />
              Conexión de Supabase (Esquema Custom)
            </h2>
            <div className="flex items-center gap-1.5 text-xs">
              <span className={`w-2.5 h-2.5 rounded-full ${isSupabaseConfigured && !isDemoMode ? 'bg-emerald-500 shadow-md shadow-emerald-500/20' : 'bg-amber-500 animate-pulse'}`}></span>
              <span className={`font-mono text-[10px] font-semibold uppercase ${isSupabaseConfigured && !isDemoMode ? 'text-emerald-400' : 'text-amber-400'}`}>
                {isSupabaseConfigured && !isDemoMode ? 'Real DB Activada' : 'Modo Demo Activo'}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5 font-mono">
                Supabase URL
              </label>
              <input 
                type="text" 
                placeholder="https://tu-proyecto-uuid.supabase.co" 
                value={supabaseUrl} 
                onChange={(e) => setSupabaseUrl(e.target.value)}
                className="w-full bg-[#18202b] border border-[#253245] rounded-xl px-4 py-2.5 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#ebd635] focus:ring-1 focus:ring-[#ebd635] transition font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5 font-mono">
                Supabase Anon Key
              </label>
              <input 
                type="password" 
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3Mi..." 
                value={supabaseKey} 
                onChange={(e) => setSupabaseKey(e.target.value)}
                className="w-full bg-[#18202b] border border-[#253245] rounded-xl px-4 py-2.5 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#ebd635] focus:ring-1 focus:ring-[#ebd635] transition font-mono"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-2">
              <button
                type="button"
                onClick={testSupabaseConnection}
                disabled={isCheckingConnection}
                className="flex-1 bg-[#ebd635] hover:bg-[#ebd635]/90 text-[#090b0e] font-bold py-2 px-4 rounded-xl text-xs transition duration-200 cursor-pointer text-center flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isCheckingConnection ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Verificando...</span>
                  </>
                ) : (
                  <>
                    <Database className="w-3.5 h-3.5" />
                    <span>Probar Conexión con 'polla'</span>
                  </>
                )}
              </button>

              {(isSupabaseConfigured || supabaseUrl) && (
                <button
                  type="button"
                  onClick={handleClearConfig}
                  className="bg-transparent border border-[#3e4a5d] text-gray-400 hover:text-white px-3 py-2 rounded-xl text-xs transition cursor-pointer font-mono"
                  title="Limpiar configuración"
                >
                  Limpiar
                </button>
              )}
            </div>

            {/* Connection log messaging feedback */}
            {connectionMessage && (
              <motion.div 
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-3 rounded-lg text-xs leading-relaxed border ${
                  connectionMessage.error 
                    ? 'bg-rose-950/20 border-rose-500/20 text-rose-300' 
                    : 'bg-emerald-950/20 border-emerald-500/20 text-emerald-300'
                }`}
              >
                <div className="flex items-start gap-2">
                  <span className="text-sm">{connectionMessage.error ? '⚠️' : '✅'}</span>
                  <span>{connectionMessage.text}</span>
                </div>
              </motion.div>
            )}

            {/* Schema requirements tip */}
            <div className="bg-[#18202b]/70 border border-[#243144]/60 rounded-xl p-3.5 text-xs text-gray-400">
              <p className="font-bold text-[#ebd635] flex items-center gap-1 mb-1">
                <Globe className="w-3.5 h-3.5" />
                Validación de Estructura Requerida:
              </p>
              <ul className="list-disc pl-4 space-y-1 text-gray-400">
                <li>Esquema: <strong className="text-gray-200">'polla'</strong></li>
                <li>Tabla <strong className="text-gray-200">'partidos'</strong> con columnas: <code className="bg-gray-900 border border-gray-800 text-xs px-1 text-amber-300 font-mono">id, equipo_local, equipo_visitante, fecha_hora, estado</code></li>
                <li>Tabla <strong className="text-gray-200">'apuestas'</strong> con columnas: <code className="bg-gray-900 border border-gray-800 text-xs px-1 text-amber-300 font-mono">whatsapp_id, partido_id, prediccion</code> (conflicto compuesto)</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Action Panel for HTML Export */}
        <div className="bg-gradient-to-br from-[#121820] to-[#0c1015]/60 border border-[#202935] hover:border-[#ebd635]/30 rounded-2xl p-5 shadow-xl transition-all duration-300">
          <div className="flex items-center gap-2 mb-2">
            <Trophy className="w-5 h-5 text-[#ebd635]" />
            <h3 className="font-display font-extrabold text-sm text-gray-200">
              ¿Listo para Exportar o Desplegar?
            </h3>
          </div>
          <p className="text-xs text-gray-400 mb-4 leading-relaxed">
            Hemos codificado el archivo único <code className="bg-gray-900/60 px-1 text-gray-300 font-mono rounded">index.html</code> que compila de manera idéntica los requisitos, estilizado premium con Tailwind v4 y conectividad cdn lista para desplegar en Vercel, Netlify o cualquier CDN estático.
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCodeModal(true)}
              className="bg-transparent border border-[#ebd635]/30 text-[#ebd635] hover:bg-[#ebd635]/10 font-bold py-2.5 px-4 rounded-xl text-xs flex-1 transition text-center flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Ver Código HTML Completo</span>
            </button>
            
            <button
              onClick={handleDownloadHtml}
              className="bg-gray-800 border border-gray-700 hover:bg-gray-700 text-gray-200 font-bold py-2.5 px-3.5 rounded-xl text-xs transition cursor-pointer"
              title="Descargar index.html"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>

      {/* RIGHT PREVIEW SCREEN: SIMULATES THE ACTUAL APP INSIDE A MOBILE DEVICE SHELL */}
      <div className="flex-1 bg-[#090b0e] flex items-center justify-center p-4 py-8 lg:py-16 relative">
        
        {/* Pitch grid lines background mockup */}
        <div className="absolute inset-0 bg-[radial-gradient(#15202d_1.5px,transparent_1.5px)] [background-size:24px_24px] opacity-40 mix-blend-color-dodge pointer-events-none"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border border-white/5 rounded-full pointer-events-none"></div>

        {/* Modern Smartphone Mockup */}
        <div className="w-full max-w-[390px] h-[780px] bg-[#0b0f13] border-[6px] border-gray-800 rounded-[48px] shadow-2xl relative flex flex-col overflow-hidden z-10 border-t-[8px] border-b-[8px]">
          
          {/* Top Notch/Dynamic bar display */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-gray-800 rounded-b-2xl z-50 flex items-center justify-center gap-1">
            <span className="w-3.5 h-3.5 bg-black rounded-full block border border-gray-700"></span>
            <span className="w-2.5 h-1 bg-gray-900 rounded-full block"></span>
          </div>

          {/* Virtual Top status bar inside phone */}
          <div className="h-10 bg-[#0c1015]/90 border-b border-gray-900 flex items-center justify-between px-6 pt-1 text-[10px] text-gray-400 font-mono tracking-wider z-40 select-none">
            <span>18:26 ⚽</span>
            <div className="flex items-center gap-1.5">
              <span>5G</span>
              <div className="w-5 h-2.5 border border-gray-600 rounded-sm p-0.5 flex items-center">
                <div className="bg-emerald-500 h-full w-4/5 rounded-2xs"></div>
              </div>
            </div>
          </div>

          {/* INTERNAL PHONE SCREEN PORT */}
          <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50 relative custom-scrollbar text-slate-800">

            {/* Floating Top Warning if using Demo mode */}
            {isDemoMode && (
              <div className="bg-emerald-600 text-white text-[10px] font-bold py-1 px-4 text-center tracking-wider uppercase font-mono flex items-center justify-center gap-1 shadow-md shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-white shrink-0 animate-spin" />
                <span>Simulador Mundialista - Interactivo</span>
              </div>
            )}

            {/* Inner Content Wrapper */}
            <div className="flex-1 flex flex-col p-4">

              {/* Dynamic App Brand Header */}
              <header className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200 shrink-0">
                <div className="flex items-center gap-2 select-none">
                  <span className="text-2xl leading-none">🏆</span>
                  <div>
                    <h2 className="font-display font-black text-slate-900 leading-tight text-sm tracking-wide uppercase">
                      Polla Copa 2026
                    </h2>
                    <p className="text-[9px] text-emerald-600 font-mono tracking-wider font-bold">
                      PROGRESION DE LLAVES
                    </p>
                  </div>
                </div>

                {/* WhatsApp ID indicator & Dropdown */}
                {isUrlParamValid && (
                  <div className="relative">
                    <button
                      onClick={() => setIsOpenUserMenu(!isOpenUserMenu)}
                      className="inline-flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-full px-2.5 py-1.5 text-[10px] text-emerald-700 font-mono font-bold transition cursor-pointer shadow-3xs"
                      id="user-menu-btn"
                    >
                      <UserCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span>+{whatsappId}</span>
                      <span className="text-[8px] opacity-70">▼</span>
                    </button>
                    {isOpenUserMenu && (
                      <>
                        <div className="fixed inset-0 z-30" onClick={() => setIsOpenUserMenu(false)} />
                        <div
                          className="absolute right-0 mt-1.5 w-44 bg-white border border-slate-200 rounded-xl shadow-lg z-40 p-2 text-left"
                        >
                          <div className="px-2 py-0.5 text-[8px] font-mono uppercase tracking-wider text-slate-400 font-bold border-b border-rose-50 mb-1.5 leading-normal">
                            WhatsApp Activo
                          </div>
                          <div className="px-2 py-0.5 text-xs font-bold text-slate-800 truncate mb-1 leading-normal">
                            +{whatsappId}
                          </div>
                          <div className={`px-2 py-0.5 text-[9px] font-bold ${new Date() < new Date('2026-06-11T18:00:00Z') ? 'text-emerald-600' : 'text-amber-600'} flex items-center gap-1 mb-2 leading-none`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span>
                            <span>
                              {new Date() < new Date('2026-06-11T18:00:00Z') ? 'Predict Activo' : 'Predict Cerrado'}
                            </span>
                          </div>
                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-1.5 px-2 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer text-left border border-slate-105"
                            id="logout-btn"
                          >
                            <span>🚪</span>
                            <span>Salir de la Cuenta</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </header>

              {/* Dynamic Errors inside Preview Screen */}
              {errorMsg && !isDemoMode && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex flex-col gap-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">{errorMsg}</p>
                  </div>
                  <button 
                    onClick={() => { setIsDemoMode(true); setErrorMsg(null); }}
                    className="self-end text-[10px] bg-red-600/10 hover:bg-red-600/20 border border-red-200 text-red-700 px-2 py-0.5 rounded transition font-bold"
                  >
                    Activar Modo Demo de Respaldo
                  </button>
                </div>
              )}

              {/* DYNAMIC VIEW CONSTRAINTS: BLOCKED STATE OR PARTICIPANT LIST */}
              <AnimatePresence mode="wait">
                
                {!isUrlParamValid ? (
                  
                  // Verification Gate block layout (Requirement 2)
                  <motion.div 
                    key="blocked-gate"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex-1 flex flex-col items-center justify-center text-center px-2 py-6 my-auto"
                  >
                    <div className="w-16 h-16 bg-red-50 border border-red-100 rounded-2xl flex items-center justify-center text-3xl mb-4 shadow-md">
                      <Lock className="w-8 h-8 text-red-500" />
                    </div>
                    
                    <h3 className="font-display font-black text-md text-slate-800 mb-2 leading-tight uppercase tracking-wider">
                      Acceso Restringido
                    </h3>
                    
                    <p className="text-xs text-slate-500 leading-relaxed max-w-xs mb-6">
                      El sistema detectó que estás intentando ingresar de manera externa. El acceso está permitido únicamente a través del enlace directo enviado por nuestro bot oficial de WhatsApp.
                    </p>

                    {/* Developer Mock Tool box to easily bypass and test inside preview */}
                    <div className="w-full bg-white border border-slate-200 rounded-2xl p-4 text-left shadow-sm">
                      <h4 className="text-[10px] font-bold font-mono uppercase tracking-wider text-emerald-600 mb-2 flex items-center gap-1">
                        <Smartphone className="w-3.5 h-3.5" />
                        Simulador de Acceso WhatsApp
                      </h4>
                      <p className="text-[10px] text-slate-400 mb-3 leading-snug">
                        Ingresa un número móvil ficticio para simular la redirección de WhatsApp y probar la Web App en el AI Studio.
                      </p>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="whatsapp_id (ej. 57300123456)" 
                          value={showSimulateInput}
                          onChange={(e) => setShowSimulateInput(e.target.value.replace(/\D/g,''))}
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 font-mono focus:outline-none focus:border-emerald-500"
                        />
                        <button
                          onClick={handleSimulateUrlEntrance}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 px-3.5 rounded-xl transition cursor-pointer shrink-0 shadow-sm"
                        >
                          Entrar
                        </button>
                      </div>
                    </div>
                  </motion.div>

                ) : (

                  // Authentic App matches layout (Requirement 3, 4, 5, 6)
                  <motion.div 
                    key="matches-grid"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-1 flex flex-col"
                  >
                    
                    {/* Menu Desplegable de Navegación (User Requirement 5) */}
                    <div className="relative mb-4 shrink-0">
                      <button
                        onClick={() => setIsOpenMenu(!isOpenMenu)}
                        className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-3.5 py-3 text-xs font-bold text-slate-800 shadow-xs hover:border-emerald-500 hover:bg-emerald-50/10 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm">{viewMode === 'predicciones' ? '🔮' : '📊'}</span>
                          <span>{viewMode === 'predicciones' ? 'SECCIÓN: MIS PRONÓSTICOS' : 'SECCIÓN: RESULTADOS Y PUNTOS'}</span>
                        </div>
                        <span className="text-slate-400 text-[10px] font-mono">
                          {isOpenMenu ? '▲ CERRAR' : '▼ ABRIR'}
                        </span>
                      </button>

                      {isOpenMenu && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={() => setIsOpenMenu(false)} />
                          <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden divide-y divide-slate-100">
                            <button
                              onClick={() => { setViewMode('predicciones'); setIsOpenMenu(false); }}
                              className={`w-full flex items-center gap-3 px-4 py-3 text-xs text-left cursor-pointer transition ${viewMode === 'predicciones' ? 'bg-emerald-50 text-emerald-700 font-bold' : 'hover:bg-slate-50 text-slate-700'}`}
                            >
                              <span className="text-base">🔮</span>
                              <div>
                                <p className="font-bold">Mis Pronósticos Mundialistas</p>
                                <p className="text-[9px] text-slate-400 font-normal">Registra y edita tus 19 apuestas</p>
                              </div>
                            </button>
                            <button
                              onClick={() => { setViewMode('resultados'); setIsOpenMenu(false); }}
                              className={`w-full flex items-center gap-3 px-4 py-3 text-xs text-left cursor-pointer transition ${viewMode === 'resultados' ? 'bg-emerald-50 text-emerald-700 font-bold' : 'hover:bg-slate-50 text-slate-700'}`}
                            >
                              <span className="text-base">📊</span>
                              <div>
                                <p className="font-bold">Ver Resultados y Puntuación</p>
                                <p className="text-[9px] text-slate-400 font-normal">Consulta tus aciertos con marcadores reales</p>
                              </div>
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Active Betting Countdown Banner */}
                    {viewMode === 'predicciones' && !loading && (
                      <div className={`p-3.5 rounded-2xl border mb-3 flex items-start gap-2.5 ${
                        new Date() < new Date('2026-06-11T18:00:00Z')
                          ? 'bg-emerald-50/80 border-emerald-100 text-emerald-800' 
                          : 'bg-amber-50/80 border-amber-100 text-amber-800'
                      }`}>
                        <div className="text-sm mt-0.5 animate-bounce">
                          {new Date() < new Date('2026-06-11T18:00:00Z') ? '⏳' : '🔒'}
                        </div>
                        <div>
                          <h4 className="font-display font-extrabold text-[10px] uppercase tracking-wide leading-tight text-slate-800">
                            {new Date() < new Date('2026-06-11T18:00:00Z') ? 'Pronósticos Habilitados' : 'Período de Pronósticos Cerrado'}
                          </h4>
                          <p className="text-[10px] text-slate-500 leading-relaxed mt-1">
                            {new Date() < new Date('2026-06-11T18:00:00Z') 
                              ? `Faltan ${Math.ceil((new Date('2026-06-11T18:00:00Z').getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} días para el pitazo inicial (11 de Junio, 2026). Puedes registrar y cambiar tus predicciones para los 19 partidos.`
                              : 'El primer partido del mundial ha comenzado. Las apuestas están cerradas y son definitivas.'}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Quick back-link banner in results mode to go to forecast (Requirement 6) */}
                    {viewMode === 'resultados' && !loading && new Date() < new Date('2026-06-11T18:00:00Z') && (
                      <button
                        onClick={() => setViewMode('predicciones')}
                        className="w-full p-2.5 bg-gradient-to-r from-emerald-50 to-teal-50 hover:bg-emerald-100 border border-emerald-200 hover:border-emerald-300 rounded-xl text-[10px] font-bold text-emerald-800 flex items-center justify-center gap-1.5 transition cursor-pointer mb-3 uppercase tracking-wider font-mono shadow-3xs"
                      >
                        <span>🔮 ¡Período Abierto! Volver a Pronósticos</span>
                      </button>
                    )}

                    {/* Loader skeleton layout */}
                    {loading && (
                      <div className="flex-1 flex flex-col gap-3 items-center justify-center text-slate-500 py-16">
                        <RefreshCw className="w-5 h-5 animate-spin text-emerald-600" />
                        <span className="text-[10px] font-mono text-slate-400">Consultando base de datos...</span>
                      </div>
                    )}

                    {/* Empty matches list prompt */}
                    {!loading && ((isDemoMode ? demoPartidos.length === 0 : partidos.length === 0)) && (
                      <div className="flex-1 flex flex-col items-center justify-center py-16 text-center bg-white rounded-3xl border border-slate-100 my-auto shadow-xs">
                        <span className="text-4xl block mb-2">🏟️</span>
                        <p className="font-display font-medium text-xs text-slate-800">No hay partidos pendientes</p>
                        <p className="text-[10px] text-slate-400 mt-1 max-w-[200px] leading-relaxed">
                          Vuelve más tarde para los siguientes juegos de la eliminatoria o fase.
                        </p>
                      </div>
                    )}

                    {/* RENDERING THE LAYOUT BASED ON TABS */}
                    {!loading && (isDemoMode ? demoPartidos.length > 0 : partidos.length > 0) && (() => {
                      const baseMatches = isDemoMode ? demoPartidos : partidos;
                      const activeApuestas = isDemoMode ? demoApuestas : apuestas;
                      const isBettingActive = new Date() < new Date('2026-06-11T18:00:00Z');
                      const closedBtnClass = isBettingActive ? '' : ' pointer-events-none opacity-60 ';
                      
                      // Process cascading predictions through brackets
                      const resolvedMatches = getResolvedPartidos(baseMatches, activeApuestas);

                      // Calculate metrics for Resultados tab
                      let totalPoints = 0;
                      let totalHits = 0;

                      resolvedMatches.forEach(m => {
                        const pred = activeApuestas[m.id];
                        if (pred) {
                          const score = simulatedScores[m.id] || { L: 0, V: 0 };
                          let outcome = 'EMPATE';
                          if (score.L > score.V) outcome = 'LOCAL';
                          else if (score.L < score.V) outcome = 'VISITANTE';

                          if (pred === outcome) {
                            totalPoints += 3;
                            totalHits += 1;
                          }
                        }
                      });

                      // Group matches by Phases (Requirement 5)
                      const phasesList = ['Fase de Grupos', 'Octavos de Final', 'Cuartos de Final', 'Gran Final'];

                      return (
                        <div className="flex flex-col gap-3">
                          
                          {/* 1. Resultados Scoreboard Metrics overview inside Results View only */}
                          {viewMode === 'resultados' && (
                            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-4 shadow-sm mb-3 flex items-center justify-between">
                              <div>
                                <p className="text-[9px] uppercase font-mono tracking-wider text-emerald-100">Mi Rendimiento en Vivo</p>
                                <h3 className="font-display font-black text-2xl tracking-tight leading-none text-white mt-1">
                                  {totalPoints} <span className="text-xs font-semibold text-emerald-100">PTS</span>
                                </h3>
                                <p className="text-[9px] text-emerald-100 mt-1">
                                  Aciertos: <strong>{totalHits} / {resolvedMatches.length}</strong> (3 PTS por juego)
                                </p>
                              </div>
                              <button 
                                onClick={handleRandomizeScores}
                                className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-[10px] py-2 px-3 rounded-xl transition cursor-pointer flex items-center gap-1 font-mono active:scale-95 shadow-sm"
                                title="Regenera marcadores reales al azar para simular puntos"
                              >
                                🎲 SIMULAR
                              </button>
                            </div>
                          )}

                          {/* 2. Phases Loop Accordion Container (Requirement 5) */}
                          {phasesList.map(phaseName => {
                            const phaseMatches = resolvedMatches.filter(m => m.fase === phaseName);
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
                              <div key={phaseName} className="border border-slate-200/80 rounded-2xl bg-white shadow-xs overflow-hidden">
                                
                                {/* Accordion Header Action */}
                                <button 
                                  onClick={toggleOpen}
                                  className="w-full flex items-center justify-between px-3.5 py-3 bg-slate-50/80 text-left font-display font-bold text-xs uppercase tracking-wide text-slate-700 hover:bg-slate-100/50 transition border-b border-slate-100 cursor-pointer"
                                >
                                  <div className="flex items-center gap-2">
                                    <span>{phaseIcons[phaseName] || '⚽'}</span>
                                    <span>{phaseName}</span>
                                    <span className="bg-slate-200 text-slate-600 text-[9px] px-1.5 py-0.5 rounded-full font-mono font-bold">
                                      {phaseMatches.length} partidos
                                    </span>
                                  </div>
                                  <span className="text-slate-400 text-[10px] font-mono">
                                    {isOpen ? '▲ OCULTAR' : '▼ MOSTRAR'}
                                  </span>
                                </button>

                                {/* Accordion Collapsible Contents Body */}
                                {isOpen && (
                                  <div className="p-3 flex flex-col gap-3.5 divide-y divide-slate-100">
                                    {phaseMatches.map((partido, index) => {
                                      const currentSelection = activeApuestas[partido.id];
                                      const betSaved = currentSelection !== undefined;
                                      const score = simulatedScores[partido.id] || { L: 0, V: 0 };

                                      // Evaluate match outcome for Results Dashboard
                                      let actualOutcome = 'EMPATE';
                                      if (score.L > score.V) actualOutcome = 'LOCAL';
                                      else if (score.L < score.V) actualOutcome = 'VISITANTE';

                                      const isHit = currentSelection === actualOutcome;

                                      return (
                                        <div key={partido.id} className={`pt-3.5 first:pt-0 group relative transition`}>
                                          
                                          {/* Match Date and Header label */}
                                          <div className="flex items-center justify-between gap-2.5 text-[9px] text-slate-400 font-mono mb-2 rounded-lg">
                                            <span className="flex items-center gap-1 font-medium bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                                              ⚽ Juego #{partido.id}
                                            </span>
                                            <span className="tracking-tight text-slate-500 font-bold">
                                              {formatMatchDate(partido.fecha_hora)}
                                            </span>
                                          </div>

                                          {/* Team Flags, Initials and Match info */}
                                          <div className="flex items-center justify-between gap-1 mb-3.5 select-none py-1">
                                            
                                            {/* Local Team Box */}
                                            <div className="flex-1 flex flex-col items-center justify-center text-center">
                                              <span className="text-3xl mb-1 shadow-2xs transition group-hover:scale-110 duration-200">
                                                {getFlagEmoji(partido.equipo_local)}
                                              </span>
                                              <span className="font-bold text-xs text-slate-800 tracking-tight leading-tight uppercase font-mono mt-0.5">
                                                {getTeamInitials(partido.equipo_local)}
                                              </span>
                                              <span className="text-[9px] text-slate-400 mt-0.5 truncate max-w-[75px]" title={partido.equipo_local}>
                                                {partido.equipo_local}
                                              </span>
                                            </div>

                                            {/* Score Column or Middle Placeholder VS */}
                                            {viewMode === 'resultados' ? (
                                              
                                              // Editable actual results scorecard simulator
                                              <div className="flex flex-col items-center justify-center px-1.5 min-w-[110px]">
                                                <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 shadow-3xs px-2 py-1 rounded-xl">
                                                  
                                                  {/* Local Counter down/up */}
                                                  <div className="flex items-center gap-0.5">
                                                    <button 
                                                      onClick={() => {
                                                        const newVal = Math.max(0, score.L - 1);
                                                        setSimulatedScores(s => ({ ...s, [partido.id]: { L: newVal, V: score.V } }));
                                                      }}
                                                      className="w-4 h-4 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 font-mono text-[9px] font-bold flex items-center justify-center transition"
                                                    >-</button>
                                                    <span className="font-mono font-black text-xs text-slate-800 px-1 min-w-4 text-center">{score.L}</span>
                                                    <button 
                                                      onClick={() => {
                                                        const newVal = score.L + 1;
                                                        setSimulatedScores(s => ({ ...s, [partido.id]: { L: newVal, V: score.V } }));
                                                      }}
                                                      className="w-4 h-4 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 font-mono text-[9px] font-bold flex items-center justify-center transition"
                                                    >+</button>
                                                  </div>

                                                  <span className="text-slate-400 font-bold text-xs">:</span>

                                                  {/* Visitor Counter down/up */}
                                                  <div className="flex items-center gap-0.5">
                                                    <button 
                                                      onClick={() => {
                                                        const newVal = Math.max(0, score.V - 1);
                                                        setSimulatedScores(s => ({ ...s, [partido.id]: { L: score.L, V: newVal } }));
                                                      }}
                                                      className="w-4 h-4 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 font-mono text-[9px] font-bold flex items-center justify-center transition"
                                                    >-</button>
                                                    <span className="font-mono font-black text-xs text-slate-800 px-1 min-w-4 text-center">{score.V}</span>
                                                    <button 
                                                      onClick={() => {
                                                        const newVal = score.V + 1;
                                                        setSimulatedScores(s => ({ ...s, [partido.id]: { L: score.L, V: newVal } }));
                                                      }}
                                                      className="w-4 h-4 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 font-mono text-[9px] font-bold flex items-center justify-center transition"
                                                    >+</button>
                                                  </div>

                                                </div>
                                                <span className="text-[8px] uppercase tracking-wider text-slate-400 font-bold mt-1 font-mono">
                                                  MÉTODO SIMULADO
                                                </span>
                                              </div>

                                            ) : (

                                              <div className="flex flex-col items-center justify-center px-2">
                                                <span className="text-[9px] font-mono px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-500 font-black tracking-wider">
                                                  VS
                                                </span>
                                              </div>

                                            )}

                                            {/* Away/Visitor Team Box */}
                                            <div className="flex-1 flex flex-col items-center justify-center text-center">
                                              <span className="text-3xl mb-1 shadow-2xs transition group-hover:scale-110 duration-200">
                                                {getFlagEmoji(partido.equipo_visitante)}
                                              </span>
                                              <span className="font-bold text-xs text-slate-800 tracking-tight leading-tight uppercase font-mono mt-0.5">
                                                {getTeamInitials(partido.equipo_visitante)}
                                              </span>
                                              <span className="text-[9px] text-slate-400 mt-0.5 truncate max-w-[75px]" title={partido.equipo_visitante}>
                                                {partido.equipo_visitante}
                                              </span>
                                            </div>

                                          </div>

                                          {/* Action Predicciones Controls or Results Status View */}
                                          {viewMode === 'resultados' ? (
                                            
                                            // Status indicator for Results comparisons
                                            <div className="grid grid-cols-2 gap-2 text-center items-center justify-between border-t border-slate-50 pt-2.5 select-none font-mono">
                                              <div className="text-left">
                                                <p className="text-[8px] text-slate-400 font-bold uppercase">Tu apuesta:</p>
                                                <p className="text-[10px] font-black text-slate-700 uppercase">
                                                  {currentSelection ? `Opción ${currentSelection}` : '❌ SIN PRONOSTICAR'}
                                                </p>
                                              </div>

                                              <div className="text-right">
                                                {currentSelection ? (
                                                  isHit ? (
                                                    <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 font-bold text-[9px] py-1 px-2.5 rounded-full shadow-3xs">
                                                      🎉 ACERTADO (+3)
                                                    </span>
                                                  ) : (
                                                    <span className="inline-flex items-center gap-1 bg-red-100 text-red-800 font-bold text-[9px] py-1 px-2.5 rounded-full shadow-3xs">
                                                      👎 FALLADO (0)
                                                    </span>
                                                  )
                                                ) : (
                                                  <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-500 font-bold text-[9px] py-1 px-2.5 rounded-full shadow-3xs">
                                                    ➖ NINGUNO (0)
                                                  </span>
                                                )}
                                              </div>
                                            </div>

                                          ) : (

                                            // Interactive selection grid buttons for localized odds
                                            <div className="flex flex-col gap-2">
                                              <div className="grid grid-cols-3 gap-2">
                                                
                                                <button
                                                  onClick={() => handleMakePrediction(partido.id, 'LOCAL')}
                                                  disabled={savingApuesta !== null || !isBettingActive}
                                                  className={`rounded-xl py-2 px-1 font-display font-extrabold text-xs tracking-tight transition duration-250 cursor-pointer text-center outline-none flex flex-col items-center justify-center gap-0.5 ${closedBtnClass} ${
                                                    currentSelection === 'LOCAL' 
                                                      ? 'bg-emerald-600 text-white border border-emerald-600 font-bold shadow-md shadow-emerald-500/10' 
                                                      : 'bg-slate-50 text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300'
                                                  }`}
                                                >
                                                  <span className="text-[10px] font-mono opacity-80 uppercase">Gana Loc</span>
                                                  <span className="text-xs font-bold font-mono">1</span>
                                                </button>

                                                <button
                                                  onClick={() => isBettingActive ? handleMakePrediction(partido.id, 'EMPATE') : undefined}
                                                  disabled={savingApuesta !== null || !isBettingActive}
                                                  className={`rounded-xl py-2 px-1 font-display font-extrabold text-xs tracking-tight transition duration-250 cursor-pointer text-center outline-none flex flex-col items-center justify-center gap-0.5 ${
                                                    currentSelection === 'EMPATE' 
                                                      ? 'bg-amber-500 text-white border border-amber-500 font-bold shadow-md shadow-amber-500/10' 
                                                      : 'bg-slate-50 text-slate-700 hover:text-amber-700 hover:bg-amber-50 border border-slate-200 hover:border-amber-300'
                                                  }`}
                                                >
                                                  <span className="text-[10px] font-mono opacity-80 uppercase">Empate</span>
                                                  <span className="text-xs font-bold font-mono">X</span>
                                                </button>

                                                <button
                                                  onClick={() => isBettingActive ? handleMakePrediction(partido.id, 'VISITANTE') : undefined}
                                                  disabled={savingApuesta !== null || !isBettingActive}
                                                  className={`rounded-xl py-2 px-1 font-display font-extrabold text-xs tracking-tight transition duration-250 cursor-pointer text-center outline-none flex flex-col items-center justify-center gap-0.5 ${closedBtnClass} ${
                                                    currentSelection === 'VISITANTE' 
                                                      ? 'bg-blue-600 text-white border border-blue-600 font-bold shadow-md shadow-blue-500/10' 
                                                      : 'bg-slate-50 text-slate-700 hover:text-blue-700 hover:bg-blue-50 border border-slate-200 hover:border-blue-300'
                                                  }`}
                                                >
                                                  <span className="text-[10px] font-mono opacity-80 uppercase">Gana Vis</span>
                                                  <span className="text-xs font-bold font-mono">2</span>
                                                </button>

                                              </div>

                                              {/* Animated confirmation check badge inside cards */}
                                              <AnimatePresence>
                                                {betSaved && (
                                                  <motion.div 
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    className="overflow-hidden text-center"
                                                  >
                                                    <div className="inline-flex items-center justify-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-[10px] text-emerald-800 font-bold font-mono w-full select-none shadow-3xs mt-1">
                                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-650 shrink-0" />
                                                      <span>¡Registrado: <strong>{currentSelection === 'LOCAL' ? '1 (Gana Local)' : currentSelection === 'EMPATE' ? 'X (Empate)' : '2 (Gana Visita)'}</strong>!</span>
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
                      );
                    })()}

                  </motion.div>

                )}

              </AnimatePresence>

              {/* Minimal brand footer inside phone */}
              <footer className="mt-auto pt-6 pb-2 border-t border-slate-200 text-[9px] text-slate-400 font-mono flex items-center justify-between">
                <span>🏆 Polla Mundialista FIFA 2026</span>
                <span>Prestigio v1.2</span>
              </footer>

            </div>

          </div>

        </div>

      </div>

      {/* CODE SOURCE DIALOG MODAL LAYOUT */}
      <AnimatePresence>
        {showCodeModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0f141b] border border-gray-800 rounded-3xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b border-gray-800 bg-[#141a23]">
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">📦</span>
                  <div>
                    <h3 className="font-display font-extrabold text-neutral-100 text-sm">
                      index.html - Único Archivo de Producción
                    </h3>
                    <p className="text-[11px] text-gray-400 font-mono">
                      Contiene Tailwind v4 CDN + Supabase CDN + Script Lógico Completo
                    </p>
                  </div>
                </div>
                
                <button 
                  onClick={() => setShowCodeModal(false)}
                  className="bg-gray-800 border border-gray-700 text-gray-400 hover:text-white px-3 py-1.5 rounded-xl text-xs transition cursor-pointer font-mono font-bold"
                >
                  Cerrar
                </button>
              </div>

              {/* Code Box */}
              <div className="flex-1 overflow-y-auto p-4 bg-[#07090c] custom-scrollbar">
                <pre className="font-mono text-xs text-yellow-100 leading-relaxed whitespace-pre-wrap select-all">
                  {generatedHtmlCode}
                </pre>
              </div>

              {/* Bottom Actions */}
              <div className="p-4 border-t border-gray-800 bg-[#0c1016] flex items-center justify-between">
                <p className="text-[11px] text-gray-500 font-mono">
                  Presiona dos veces en el código para seleccionarlo todo de golpe.
                </p>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyCode}
                    className="bg-[#ebd635] hover:bg-[#ebd635]/90 text-black font-bold py-2 px-4 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>¡Copiado con éxito!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar Código</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleDownloadHtml}
                    className="bg-gray-800 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar index.html</span>
                  </button>
                </div>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
