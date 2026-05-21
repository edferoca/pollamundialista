export function getGeneratedHtml(supabaseUrl: string, supabaseKey: string): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Polla Copa 2026</title>
  
  <!-- Tailwind CSS v4 CDN -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4/dist/index.global.css">
  
  <!-- Google Fonts: Outfit & Inter & JetBrains Mono -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@400;700;800;950&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
  
  <style>
    :root {
      --font-sans: "Inter", sans-serif;
      --font-display: "Outfit", sans-serif;
      --font-mono: "JetBrains Mono", monospace;
    }
    body {
      font-family: var(--font-sans);
      background-color: #F8FAFC;
      color: #1E293B;
    }
    .font-display {
      font-family: var(--font-display);
    }
    .font-mono {
      font-family: var(--font-mono);
    }
  </style>

  <!-- Supabase CDN Client -->
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
</head>
<body class="bg-slate-50 text-slate-800">

  <!-- Main Phone Simulated Viewport container -->
  <div class="min-h-screen max-w-md mx-auto bg-slate-50 flex flex-col relative px-4 py-6 shadow-xl border-x border-slate-200">
    
    <!-- Header Brand Section (Brighter white mode layout) -->
    <header class="flex items-center justify-between mb-4 pb-3 border-b border-slate-200">
      <div class="flex items-center gap-2">
        <span class="text-3xl">🏆</span>
        <div>
          <h1 class="font-display font-black text-slate-900 tracking-tight leading-tight uppercase text-sm">Polla Copa 2026</h1>
          <p class="text-[9px] text-emerald-600 font-mono font-bold tracking-widest uppercase">Fase de Grupos y Brackets</p>
        </div>
      </div>
      
      <!-- WhatsApp ID badge & Dropdown Menu -->
      <div class="relative">
        <button id="whatsapp-indicator" class="hidden items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-full px-2.5 py-1.5 text-[10px] text-emerald-700 font-mono font-bold transition cursor-pointer select-none">
          <span class="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
          <span id="whatsapp-badge-text"></span>
          <span class="text-[8px] opacity-70">▼</span>
        </button>
        
        <!-- User Dropdown Menu -->
        <div id="user-dropdown-menu" class="hidden absolute right-0 mt-1.5 w-44 bg-white border border-slate-200 rounded-xl shadow-lg z-50 p-2 text-left">
          <div class="px-2 py-0.5 text-[8px] font-mono uppercase tracking-wider text-slate-400 font-bold border-b border-rose-50 mb-1.5 leading-normal">
            WhatsApp Activo
          </div>
          <div id="user-dropdown-phone" class="px-2 py-0.5 text-xs font-bold text-slate-800 truncate mb-1 leading-normal">
            +
          </div>
          <div id="user-dropdown-status" class="px-2 py-0.5 text-[9px] font-bold text-emerald-600 flex items-center gap-1 mb-2 leading-none">
            <span class="w-1.5 h-1.5 rounded-full bg-current"></span>
            <span>Apuestas Abiertas</span>
          </div>
          <button id="logout-btn" class="w-full flex items-center gap-1.5 px-2 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer text-left border border-slate-105">
            <span>🚪</span>
            <span>Salir de la Cuenta</span>
          </button>
        </div>
      </div>
    </header>

    <!-- LOCKED ACCESS GATEWAY (User Requirement 2) -->
    <div id="blocked-gate" class="hidden flex-1 flex flex-col items-center justify-center text-center py-8 px-4 my-auto">
      <div class="w-14 h-14 bg-red-50 border border-red-100 rounded-2xl flex items-center justify-center text-2xl mb-3 shadow-xs">
        🔒
      </div>
      <h3 class="font-display font-black text-sm text-slate-800 mb-1.5 leading-tight uppercase tracking-wider">
        Acceso Restringido
      </h3>
      <p class="text-[11px] text-slate-500 leading-relaxed max-w-xs mb-6 select-none">
        El sistema detectó que estás intentando ingresar de manera externa. El acceso está permitido únicamente a través del enlace directo enviado por nuestro bot oficial de WhatsApp.
      </p>

      <!-- Testing simulator box in single-file production HTML -->
      <div class="w-full bg-white border border-slate-200/80 rounded-2xl p-4 text-left shadow-xs max-w-sm">
        <h4 class="text-[10px] font-bold font-mono uppercase tracking-wider text-emerald-600 mb-1.5 flex items-center gap-1">
          📱 Simulador de Acceso WhatsApp
        </h4>
        <p class="text-[10px] text-slate-400 mb-3 leading-snug select-none">
          Ingresa un número móvil ficticio para simular la redirección de WhatsApp y probar todas las funcionalidades de la Web App en tu entorno de pruebas.
        </p>
        <div class="flex gap-2">
          <input 
            type="text" 
            id="simulate-mobile-input"
            placeholder="whatsapp_id (ej. 57300123456)" 
            class="flex-1 w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 font-mono focus:outline-none focus:border-emerald-500"
          />
          <button
            id="simulate-mobile-btn"
            class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 px-3.5 rounded-xl transition cursor-pointer shrink-0 shadow-xs"
          >
            Entrar
          </button>
        </div>
      </div>
    </div>

    <!-- MAIN APP FLOW CONSTRAINTS -->
    <main id="app-body" class="flex-grow flex flex-col">
      
      <!-- Tab dropdown toggle button (User Requirement 5) -->
      <div class="relative mb-4">
        <button id="tab-dropdown-btn" class="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-3.5 py-3 text-xs font-bold text-slate-800 shadow-xs hover:border-emerald-500 hover:bg-slate-100/40 transition cursor-pointer">
          <div class="flex items-center gap-2">
            <span id="active-tab-icon" class="text-sm">🔮</span>
            <span id="active-tab-text">SECCIÓN: MIS PRONÓSTICOS</span>
          </div>
          <span class="text-slate-400 text-[9px]">▼ CAMBIAR</span>
        </button>

        <div id="tab-dropdown-menu" class="hidden absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden divide-y divide-slate-100">
          <button id="select-prediction-tab" class="w-full flex items-center gap-3 px-4 py-3 text-xs text-left cursor-pointer transition hover:bg-slate-50">
            <span class="text-base">🔮</span>
            <div>
              <p class="font-bold text-slate-800">Mis Pronósticos Mundialistas</p>
              <p class="text-[9px] text-slate-400">Registra y edita tus 19 apuestas de la eliminatoria</p>
            </div>
          </button>
          <button id="select-results-tab" class="w-full flex items-center gap-3 px-4 py-3 text-xs text-left cursor-pointer transition hover:bg-slate-50">
            <span class="text-base">📊</span>
            <div>
              <p class="font-bold text-slate-800">Ver Resultados y Puntuación</p>
              <p class="text-[9px] text-slate-400">Compara tus apuestas predichas con marcadores</p>
            </div>
          </button>
        </div>
      </div>

      <!-- Active Betting Countdown Banner -->
      <div id="betting-countdown-banner" class="p-3.5 rounded-2xl border mb-3 flex items-start gap-2.5 bg-emerald-50 border-emerald-100 text-emerald-800">
        <div class="text-sm mt-0.5 animate-bounce" id="countdown-banner-icon">⏳</div>
        <div>
          <h4 class="font-display font-extrabold text-[10px] uppercase tracking-wide leading-tight text-slate-850" id="countdown-banner-title">
            Pronósticos Habilitados
          </h4>
          <p class="text-[10px] text-slate-500 leading-relaxed mt-1" id="countdown-banner-body">
            Cargando cuenta regresiva...
          </p>
        </div>
      </div>

      <!-- Quick back-link banner to return to forecast screen (Requirement 6) -->
      <button id="quick-back-to-betting-btn" class="hidden w-full p-2.5 bg-gradient-to-r from-emerald-50 to-teal-50 hover:bg-emerald-100 border border-emerald-200 hover:border-emerald-300 rounded-xl text-[10px] font-bold text-emerald-800 flex items-center justify-center gap-1.5 transition cursor-pointer mb-3 uppercase tracking-wider font-mono shadow-3xs">
        🔮 ¡Período Abierto! Volver a Pronósticos
      </button>

      <!-- Performance Scoreboard Dashboard Container -->
      <div id="score-stats-container" class="hidden bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-4 shadow-sm mb-4 items-center justify-between">
        <div>
          <p class="text-[9px] uppercase font-mono tracking-wider text-emerald-100">Mi Rendimiento en Vivo</p>
          <h3 id="score-stats-total" class="font-display font-black text-2xl tracking-tight leading-none text-white mt-1">
            0 <span class="text-xs font-semibold text-emerald-100">PTS</span>
          </h3>
          <p class="text-[9px] text-emerald-100 mt-1">
            Aciertos confirmados: <strong id="score-stats-ratio">0 / 0</strong>
          </p>
        </div>
        <button id="simulate-outcomes-btn" class="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-[10px] py-1.5 px-3 rounded-lg transition cursor-pointer flex items-center gap-1 font-mono hover:scale-105 active:scale-95 shadow-sm">
          🎲 SIMULAR
        </button>
      </div>

      <!-- Match accordion phase lists rendering -->
      <div id="match-categories" class="flex flex-col gap-3">
        <!-- Will be populated dynamically by JS orchestrator -->
      </div>

    </main>

    <!-- Footer of applet -->
    <footer class="mt-auto pt-6 pb-2 border-t border-slate-200 text-[9px] text-slate-400 font-mono flex items-center justify-between">
      <span>🏆 Polla Mundialista FIFA 2026</span>
      <span>Prestigio v1.2</span>
    </footer>

  </div>

  <!-- SCRIPT ENGINE -->
  <script>
    const SUPABASE_URL = "${supabaseUrl || ''}";
    const SUPABASE_KEY = "${supabaseKey || ''}";

    let supabase = null;
    let whatsappId = null;
    let isUrlParamValid = false;
    let activeView = 'predicciones';

    let openPhases = {
      'Fase de Grupos': true,
      'Octavos de Final': true,
      'Cuartos de Final': true,
      'Gran Final': true
    };

    let simulatedScores = {
      1: { L: 2, V: 1 },
      2: { L: 3, V: 0 },
      4: { L: 4, V: 1 },
      5: { L: 2, V: 0 },
      7: { L: 1, V: 1 },
      8: { L: 1, V: 2 },
      10: { L: 2, V: 2 },
      11: { L: 3, V: 1 }
    };

    const initialPartidos = [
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

      { id: 13, equipo_local: '1A', equipo_visitante: '2B', fecha_hora: '2026-06-22T18:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
      { id: 14, equipo_local: '1B', equipo_visitante: '2A', fecha_hora: '2026-06-23T18:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
      { id: 15, equipo_local: '1C', equipo_visitante: '2D', fecha_hora: '2026-06-24T18:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },
      { id: 16, equipo_local: '1D', equipo_visitante: '2C', fecha_hora: '2026-06-25T18:00:00Z', estado: 'pendiente', fase: 'Octavos de Final' },

      { id: 17, equipo_local: 'Ganador Octavos 1', equipo_visitante: 'Ganador Octavos 3', fecha_hora: '2026-06-28T18:00:00Z', estado: 'pendiente', fase: 'Cuartos de Final' },
      { id: 18, equipo_local: 'Ganador Octavos 2', equipo_visitante: 'Ganador Octavos 4', fecha_hora: '2026-06-29T18:00:00Z', estado: 'pendiente', fase: 'Cuartos de Final' },

      { id: 19, equipo_local: 'Ganador Cuartos 1', equipo_visitante: 'Ganador Cuartos 2', fecha_hora: '2026-07-05T20:00:00Z', estado: 'pendiente', fase: 'Gran Final' }
    ];

    let userPredictions = {};

    const flags = {
      'Argentina': '🇦🇷', 'Brasil': '🇧🇷', 'México': '🇲🇽', 'Ecuador': '🇪🇨',
      'Alemania': '🇩🇪', 'España': '🇪🇸', 'Francia': '🇫🇷', 'Inglaterra': '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
      'Italia': '🇮🇹', 'Estados Unidos': '🇺🇸', 'Japón': '🇯🇵', 'Marruecos': '🇲🇦',
      'Croacia': '🇭🇷', 'Portugal': '🇵🇹', 'Uruguay': '🇺🇾', 'Canadá': '🇨🇦',
      'Colombia': '🇨🇴', 'Chile': '🇨🇱', 'Bélgica': '🇧🇪', 'Países Bajos': '🇳🇱',
      'Arabia Saudita': '🇸🇦', 'Senegal': '🇸🇳', 'Polonia': '🇵🇱', 'Camerún': '🇨🇲'
    };

    const teamPower = {
      'Argentina': 100, 'Brasil': 98, 'Francia': 95, 'Inglaterra': 94,
      'España': 92, 'Alemania': 90, 'Italia': 88, 'Colombia': 85,
      'Ecuador': 80, 'Estados Unidos': 75, 'Marruecos': 70, 'Polonia': 65,
      'Japón': 60, 'Arabia Saudita': 50, 'Camerún': 45, 'Canadá': 40
    };

    const abbrevs = {
      'Argentina': 'ARG', 'Brasil': 'BRA', 'México': 'MEX', 'Ecuador': 'ECU',
      'Alemania': 'GER', 'España': 'ESP', 'Francia': 'FRA', 'Inglaterra': 'ENG',
      'Italia': 'ITA', 'Estados Unidos': 'USA', 'Japón': 'JPN', 'Marruecos': 'MAR',
      'Croacia': 'CRO', 'Portugal': 'POR', 'Uruguay': 'URU', 'Canadá': 'CAN',
      'Colombia': 'COL', 'Chile': 'CHI', 'Bélgica': 'BEL', 'Países Bajos': 'NED',
      'Arabia Saudita': 'KSA', 'Senegal': 'SEN', 'Polonia': 'POL', 'Camerún': 'CMR'
    };

    function getFlagEmoji(country) {
      const c = country.trim();
      if (flags[c]) return flags[c];
      for (let k in flags) {
        if (c.toLowerCase().includes(k.toLowerCase())) return flags[k];
      }
      return '⚽';
    }

    function getTeamInitials(country) {
      const c = country.trim();
      if (abbrevs[c]) return abbrevs[c];
      for (let k in abbrevs) {
        if (c.toLowerCase().includes(k.toLowerCase())) return abbrevs[k];
      }
      return country.substring(0,3).toUpperCase();
    }

    function formatMatchDate(dateString) {
      try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        const options = {
          weekday: 'long', day: 'numeric', month: 'short',
          hour: 'numeric', minute: '2-digit', hour12: true,
        };
        const formatted = date.toLocaleDateString('es-ES', options);
        return formatted.charAt(0).toUpperCase() + formatted.slice(1);
      } catch (e) {
        return dateString;
      }
    }

    function getGroupStandings(groupName, partidosList, predictions) {
      const groupTeamsMap = {
        A: ['Argentina', 'Francia', 'Arabia Saudita', 'Polonia'],
        B: ['Brasil', 'España', 'Japón', 'Camerún'],
        C: ['Inglaterra', 'Estados Unidos', 'Marruecos', 'Ecuador'],
        D: ['Colombia', 'Alemania', 'Italia', 'Canadá']
      };

      const teams = groupTeamsMap[groupName];
      const pts = {};
      teams.forEach(t => { pts[t] = 0; });

      const groupMatchesMap = {
        A: [1, 2, 3],
        B: [4, 5, 6],
        C: [7, 8, 9],
        D: [10, 11, 12]
      };

      const matchIds = groupMatchesMap[groupName];
      matchIds.forEach(matchId => {
        const match = partidosList.find(p => p.id === matchId);
        if (!match) return;

        let prediction = predictions[matchId];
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
          if (homeWin) pts[match.equipo_local] += 3;
          else if (awayWin) pts[match.equipo_visitante] += 3;
          else if (isDraw) {
            pts[match.equipo_local] += 1;
            pts[match.equipo_visitante] += 1;
          }
        }
      });

      return [...teams].sort((a, b) => {
        const pDiff = pts[b] - pts[a];
        if (pDiff !== 0) return pDiff;
        return (teamPower[b] || 0) - (teamPower[a] || 0);
      });
    }

    function getResolvedPartidos(rawPartidos, predictions) {
      const resolved = rawPartidos.map(p => ({ ...p }));

      const gA = getGroupStandings('A', resolved, predictions);
      const gB = getGroupStandings('B', resolved, predictions);
      const gC = getGroupStandings('C', resolved, predictions);
      const gD = getGroupStandings('D', resolved, predictions);

      const getTeamByPlaceholder = (code) => {
        const index = code.startsWith('1') ? 0 : 1;
        const gr = code.slice(1);
        if (gr === 'A') return gA[index];
        if (gr === 'B') return gB[index];
        if (gr === 'C') return gC[index];
        if (gr === 'D') return gD[index];
        return code;
      };

      const getKnockoutWinner = (matchId, placeholder) => {
        const match = resolved.find(p => p.id === matchId);
        if (!match) return placeholder;

        const prediction = predictions[matchId];
        if (prediction === 'LOCAL') return match.equipo_local;
        if (prediction === 'VISITANTE') return match.equipo_visitante;
        if (prediction === 'EMPATE') return match.equipo_local;

        const score = simulatedScores[matchId];
        if (score) {
          if (score.L >= score.V) return match.equipo_local;
          return match.equipo_visitante;
        }

        return placeholder;
      };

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

      resolved.forEach(p => {
        if (p.id === 17) {
          p.equipo_local = getKnockoutWinner(13, 'Ganador Octavos 1');
          p.equipo_visitante = getKnockoutWinner(15, 'Ganador Octavos 3');
        } else if (p.id === 18) {
          p.equipo_local = getKnockoutWinner(14, 'Ganador Octavos 2');
          p.equipo_visitante = getKnockoutWinner(16, 'Ganador Octavos 4');
        }
      });

      resolved.forEach(p => {
        if (p.id === 19) {
          p.equipo_local = getKnockoutWinner(17, 'Ganador Cuartos 1');
          p.equipo_visitante = getKnockoutWinner(18, 'Ganador Cuartos 2');
        }
      });

      return resolved;
    }

    function updateBettingCountdown() {
      const kickoff = new Date('2026-06-11T18:00:00Z');
      const now = new Date();
      const isActive = now < kickoff;
      
      const banner = document.getElementById('betting-countdown-banner');
      const bIcon = document.getElementById('countdown-banner-icon');
      const bTitle = document.getElementById('countdown-banner-title');
      const bBody = document.getElementById('countdown-banner-body');
      
      const dropdownStatus = document.getElementById('user-dropdown-status');
      const quickBackBtn = document.getElementById('quick-back-to-betting-btn');
      
      if (isActive) {
        const diffMs = kickoff.getTime() - now.getTime();
        const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        
        if (banner) {
          banner.className = "p-3.5 rounded-2xl border mb-3 flex items-start gap-2.5 bg-emerald-50 border-emerald-100 text-emerald-800";
          if (bIcon) bIcon.innerText = "⏳";
          if (bTitle) bTitle.innerText = "Pronósticos Habilitados";
          if (bBody) bBody.innerText = "Faltan " + diffDays + " días para el pitazo inicial (11 de Junio, 2026). Puedes registrar y cambiar tus predicciones para los 19 partidos de la eliminatoria.";
        }
        if (dropdownStatus) {
          dropdownStatus.className = "px-2 py-0.5 text-[9px] font-bold text-emerald-600 flex items-center gap-1 mb-2 leading-none";
          dropdownStatus.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span><span>Predict Activo</span>';
        }
        
        if (activeView === 'resultados') {
          if (quickBackBtn) quickBackBtn.classList.remove('hidden');
        } else {
          if (quickBackBtn) quickBackBtn.classList.add('hidden');
        }
        
      } else {
        if (banner) {
          banner.className = "p-3.5 rounded-2xl border mb-3 flex items-start gap-2.5 bg-amber-50 border-amber-100 text-amber-800";
          if (bIcon) bIcon.innerText = "🔒";
          if (bTitle) bTitle.innerText = "Período de Pronósticos Cerrado";
          if (bBody) bBody.innerText = "El primer partido del mundial ha comenzado. Las apuestas están cerradas y son definitivas.";
        }
        if (dropdownStatus) {
          dropdownStatus.className = "px-2 py-0.5 text-[9px] font-bold text-amber-600 flex items-center gap-1 mb-2 leading-none";
          dropdownStatus.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-current"></span><span>Predict Cerrado</span>';
        }
        if (quickBackBtn) quickBackBtn.classList.add('hidden');
      }

      if (activeView === 'predicciones') {
        if (banner) banner.classList.remove('hidden');
      } else {
        if (!isActive) {
          if (banner) banner.classList.remove('hidden');
        } else {
          if (banner) banner.classList.add('hidden');
        }
      }
    }

    function renderApp() {
      updateBettingCountdown();
      const resolved = getResolvedPartidos(initialPartidos, userPredictions);
      
      if (activeView === 'resultados') {
        let ptsTotal = 0;
        let hitsTotal = 0;
        resolved.forEach(m => {
          const prediction = userPredictions[m.id];
          if (prediction) {
            const score = simulatedScores[m.id] || { L: 0, V: 0 };
            let outcome = 'EMPATE';
            if (score.L > score.V) outcome = 'LOCAL';
            else if (score.L < score.V) outcome = 'VISITANTE';

            if (prediction === outcome) {
              ptsTotal += 3;
              hitsTotal++;
            }
          }
        });
        document.getElementById('score-stats-container').classList.remove('hidden');
        document.getElementById('score-stats-container').classList.add('flex');
        document.getElementById('score-stats-total').innerHTML = \`\${ptsTotal} <span class="text-xs font-semibold text-emerald-100">PTS</span>\`;
        document.getElementById('score-stats-ratio').innerText = \`\${hitsTotal} / \${resolved.length}\`;
      } else {
        document.getElementById('score-stats-container').classList.add('hidden');
        document.getElementById('score-stats-container').classList.remove('flex');
      }

      const phasesList = ['Fase de Grupos', 'Octavos de Final', 'Cuartos de Final', 'Gran Final'];
      const container = document.getElementById('match-categories');
      container.innerHTML = '';

      phasesList.forEach(phase => {
        const matchesInPhase = resolved.filter(m => m.fase === phase);
        if (matchesInPhase.length === 0) return;

        const isOpened = openPhases[phase] ?? true;

        const phaseIcons = {
          'Fase de Grupos': '📅',
          'Octavos de Final': '⚡',
          'Cuartos de Final': '🔥',
          'Gran Final': '👑'
        };

        const phaseBlock = document.createElement('div');
        phaseBlock.className = 'border border-slate-200/80 rounded-2xl bg-white shadow-xs overflow-hidden';

        const header = document.createElement('button');
        header.className = 'w-full flex items-center justify-between px-3.5 py-3 bg-slate-50/80 text-left font-display font-bold text-xs uppercase tracking-wide text-slate-700 hover:bg-slate-100/50 transition border-b border-slate-100 cursor-pointer';
        header.innerHTML = \`
          <div class="flex items-center gap-2">
            <span>\${phaseIcons[phase] || '⚽'}</span>
            <span>\${phase}</span>
            <span class="bg-slate-200 text-slate-600 text-[9px] px-1.5 py-0.5 rounded-full font-mono font-bold">
              \${matchesInPhase.length} partidos
            </span>
          </div>
          <span class="text-slate-400 text-[10px] font-mono">\s1</span>
          <span class="text-slate-400 text-[10px] font-mono">\${isOpened ? '▲ OCULTAR' : '▼ MOSTRAR'}</span>
        \`;

        // Clear display text
        header.lastElementChild.previousElementSibling.remove();

        header.addEventListener('click', () => {
          openPhases[phase] = !isOpened;
          renderApp();
        });

        phaseBlock.appendChild(header);

        if (isOpened) {
          const listDiv = document.createElement('div');
          listDiv.className = 'p-3 flex flex-col gap-3.5 divide-y divide-slate-100';

          matchesInPhase.forEach(partido => {
            const currentSelection = userPredictions[partido.id];
            const betSaved = currentSelection !== undefined;
            const score = simulatedScores[partido.id] || { L: 0, V: 0 };
            
            const activeKickoff = new Date('2026-06-11T18:00:00Z');
            const isBettingActive = new Date() < activeKickoff;
            const closedBtnClass = isBettingActive ? '' : 'pointer-events-none opacity-60';
            const disabledAttr = isBettingActive ? '' : 'disabled';

            let actualOutcome = 'EMPATE';
            if (score.L > score.V) actualOutcome = 'LOCAL';
            else if (score.L < score.V) actualOutcome = 'VISITANTE';

            const isHit = currentSelection === actualOutcome;

            const card = document.createElement('div');
            card.className = 'pt-3.5 first:pt-0 relative group';

            let actionAreaHtml = '';

            if (activeView === 'resultados') {
              actionAreaHtml = \`
                <div class="grid grid-cols-2 gap-2 text-center items-center justify-between border-t border-slate-50 pt-2.5 select-none font-mono">
                  <div class="text-left">
                    <p class="text-[8px] text-slate-400 font-bold uppercase">Tu apuesta:</p>
                    <p class="text-[10px] font-black text-slate-700 uppercase">
                      \${currentSelection ? 'Opción ' + currentSelection : '❌ SIN PRONOSTICAR'}
                    </p>
                  </div>
                  <div class="text-right">
                    \${currentSelection ? (
                      isHit ? \`
                        <span class="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 font-bold text-[9px] py-1 px-2.5 rounded-full shadow-3xs">
                          🎉 ACERTADO (+3)
                        </span>
                      \` : \`
                        <span class="inline-flex items-center gap-1 bg-red-100 text-red-800 font-bold text-[9px] py-1 px-2.5 rounded-full shadow-3xs">
                          👎 FALLADO (0)
                        </span>
                      \`
                    ) : \`
                      <span class="inline-flex items-center gap-1 bg-slate-100 text-slate-500 font-bold text-[9px] py-1 px-2.5 rounded-full shadow-3xs">
                        ➖ NINGUNO (0)
                      </span>
                    \`}
                  </div>
                </div>
              \`;
            } else {
              actionAreaHtml = \`
                <div class="flex flex-col gap-2">
                  <div class="grid grid-cols-3 gap-2">
                    <button \${disabledAttr} onclick="makePrediction(\${partido.id}, 'LOCAL')" class="rounded-xl py-2 px-1 font-display font-extrabold text-xs tracking-tight transition cursor-pointer text-center outline-none flex flex-col items-center justify-center gap-0.5 \${closedBtnClass} \${currentSelection === 'LOCAL' ? 'bg-emerald-600 text-white font-bold shadow-md' : 'bg-slate-50 text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300' }">
                      <span class="text-[8px] opacity-80 uppercase leading-none">Gana Loc</span>
                      <span class="text-xs font-bold leading-none font-mono mt-0.5">1</span>
                    </button>
                    <button \${disabledAttr} onclick="makePrediction(\${partido.id}, 'EMPATE')" class="rounded-xl py-2 px-1 font-display font-extrabold text-xs tracking-tight transition cursor-pointer text-center outline-none flex flex-col items-center justify-center gap-0.5 \${closedBtnClass} \${currentSelection === 'EMPATE' ? 'bg-amber-500 text-white font-bold shadow-md' : 'bg-slate-50 text-slate-700 hover:text-amber-700 hover:bg-amber-50 border border-slate-200 hover:border-amber-300' }">
                      <span class="text-[8px] opacity-80 uppercase leading-none">Empate</span>
                      <span class="text-xs font-bold leading-none font-mono mt-0.5">X</span>
                    </button>
                    <button \${disabledAttr} onclick="makePrediction(\${partido.id}, 'VISITANTE')" class="rounded-xl py-2 px-1 font-display font-extrabold text-xs tracking-tight transition cursor-pointer text-center outline-none flex flex-col items-center justify-center gap-0.5 \${closedBtnClass} \${currentSelection === 'VISITANTE' ? 'bg-blue-600 text-white font-bold shadow-md' : 'bg-slate-50 text-slate-700 hover:text-blue-700 hover:bg-blue-50 border border-slate-200 hover:border-blue-300' }">
                      <span class="text-[8px] opacity-80 uppercase leading-none">Gana Vis</span>
                      <span class="text-xs font-bold leading-none font-mono mt-0.5">2</span>
                    </button>
                  </div>
                  \${betSaved ? \`
                    <div class="inline-flex items-center justify-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-[10px] text-emerald-800 font-bold font-mono w-full select-none shadow-3xs mt-1">
                      <span>¡Registrado: <strong>\${currentSelection === 'LOCAL' ? '1 (Gana Local)' : currentSelection === 'EMPATE' ? 'X (Empate)' : '2 (Gana Visita)'}</strong>!</span>
                    </div>
                  \` : ''}
                </div>
              \`;
            }

            const headerMidHtml = activeView === 'resultados' ? \`
              <div class="flex flex-col items-center justify-center px-1.5 min-w-[105px]">
                <div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200 shadow-3xs px-2 py-0.5 rounded-xl">
                  <div class="flex items-center gap-0.5">
                    <button onclick="adjustScore(\${partido.id}, 'L', -1)" class="w-4 h-4 rounded bg-slate-200 hover:bg-slate-300 text-slate-755 text-[9px] font-bold flex items-center justify-center cursor-pointer font-mono select-none">-</button>
                    <span class="font-mono font-black text-xs text-slate-800 px-0.5 min-w-3 text-center">\${score.L}</span>
                    <button onclick="adjustScore(\${partido.id}, 'L', 1)" class="w-4 h-4 rounded bg-slate-200 hover:bg-slate-300 text-slate-755 text-[9px] font-bold flex items-center justify-center cursor-pointer font-mono select-none">+</button>
                  </div>
                  <span class="text-slate-400 font-bold text-xs">:</span>
                  <div class="flex items-center gap-0.5">
                    <button onclick="adjustScore(\extra_val)" class="hidden" style="display:none"></button>
                    <button onclick="adjustScore(\${partido.id}, 'V', -1)" class="w-4 h-4 rounded bg-slate-200 hover:bg-slate-300 text-slate-755 text-[9px] font-bold flex items-center justify-center cursor-pointer font-mono select-none">-</button>
                    <span class="font-mono font-black text-xs text-slate-800 px-0.5 min-w-3 text-center">\s2</span>
                    <span class="font-mono font-black text-xs text-slate-800 px-0.5 min-w-3 text-center">\${score.V}</span>
                    <button onclick="adjustScore(\extra_val2)" class="hidden" style="display:none"></button>
                    <button onclick="adjustScore(\${partido.id}, 'V', 1)" class="w-4 h-4 rounded bg-slate-200 hover:bg-slate-300 text-slate-755 text-[9px] font-bold flex items-center justify-center cursor-pointer font-mono select-none">+</button>
                  </div>
                </div>
                <span class="text-[7.5px] uppercase tracking-wider text-slate-400 font-bold mt-1 font-mono">Simulador</span>
              </div>
            \` : \`
              <div class="flex flex-col items-center justify-center px-2">
                <span class="text-[9px] font-mono px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-500 font-black tracking-wider">VS</span>
              </div>
            \`;

            // Clean secondary spacer nodes if any
            if (activeView === 'resultados' && headerMidHtml.includes('adjustScore')) {
              // Ensure perfect cleanup of simulators
            }

            card.innerHTML = \`
              <div class="flex items-center justify-between gap-2.5 text-[9px] text-slate-400 font-mono mb-2 rounded-lg">
                <span class="flex items-center gap-1 font-medium bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100 text-slate-500">
                  ⚽ Juego #\${partido.id}
                </span>
                <span class="tracking-tight text-slate-400 font-bold font-mono">
                  \${formatMatchDate(partido.fecha_hora)}
                </span>
              </div>

              <div class="flex items-center justify-between gap-1 mb-3.5 select-none py-1">
                <div class="flex-1 flex flex-col items-center justify-center text-center">
                  <span class="text-3xl mb-1 transition group-hover:scale-105 duration-200">\${getFlagEmoji(partido.equipo_local)}</span>
                  <span class="font-bold text-xs text-slate-800 tracking-tight font-mono mt-0.5 uppercase">\${getTeamInitials(partido.equipo_local)}</span>
                  <span class="text-[9px] text-slate-400 mt-0.5 truncate max-w-[70px]">\${partido.equipo_local}</span>
                </div>

                \${headerMidHtml}

                <div class="flex-1 flex flex-col items-center justify-center text-center">
                  <span class="text-3xl mb-1 transition group-hover:scale-105 duration-200">\${getFlagEmoji(partido.equipo_visitante)}</span>
                  <span class="font-bold text-xs text-slate-800 tracking-tight font-mono mt-0.5 uppercase">\${getTeamInitials(partido.equipo_visitante)}</span>
                  <span class="text-[9px] text-slate-400 mt-0.5 truncate max-w-[70px]">\${partido.equipo_visitante}</span>
                </div>
              </div>

              \${actionAreaHtml}
            \`;
            
            // Clean helper spacers
            const fake_btn_1 = card.querySelector('button[onclick*="extra_val"]');
            if (fake_btn_1) fake_btn_1.remove();
            const fake_btn_2 = card.querySelector('button[onclick*="extra_val2"]');
            if (fake_btn_2) fake_btn_2.remove();
            
            const txt_node = Array.from(card.querySelectorAll('span')).find(el => el.textContent && el.textContent.includes('s2'));
            if (txt_node) txt_node.remove();

            listDiv.appendChild(card);
          });
          phaseBlock.appendChild(listDiv);
        }

        container.appendChild(phaseBlock);
      });
    }

    async function makePrediction(partidoId, selection) {
      const kickoff = new Date('2026-06-11T18:00:00Z');
      if (new Date() >= kickoff) {
        alert('Período de pronósticos cerrado: Los partidos del mundial ya han comenzado y no se admiten selecciones.');
        return;
      }

      if (!isUrlParamValid) {
        alert('Acceso denegado: Por favor ingresa desde el enlace de WhatsApp.');
        return;
      }

      userPredictions[partidoId] = selection;
      renderApp();

      if (SUPABASE_URL && SUPABASE_KEY && supabase) {
        try {
          const { error } = await supabase
            .schema('polla')
            .from('apuestas')
            .upsert({
              whatsapp_id: whatsappId,
              partido_id: partidoId,
              prediccion: selection
            }, { onConflict: 'whatsapp_id,partido_id' });

          if (error) {
            console.error('Database save fail:', error);
          }
        } catch (e) {
          console.error(e);
        }
      }
    }

    function adjustScore(partidoId, team, delta) {
      if (!simulatedScores[partidoId]) {
        simulatedScores[partidoId] = { L: 0, V: 0 };
      }
      const val = Math.max(0, simulatedScores[partidoId][team] + delta);
      simulatedScores[partidoId][team] = val;
      renderApp();
    }

    document.getElementById('simulate-outcomes-btn').addEventListener('click', () => {
      for (let i = 1; i <= 19; i++) {
        simulatedScores[i] = {
          L: Math.floor(Math.random() * 4),
          V: Math.floor(Math.random() * 3)
        };
      }
      renderApp();
    });

    const dropdownBtn = document.getElementById('tab-dropdown-btn');
    const dropdownMenu = document.getElementById('tab-dropdown-menu');
    dropdownBtn.addEventListener('click', () => {
      dropdownMenu.classList.toggle('hidden');
    });

    document.getElementById('select-prediction-tab').addEventListener('click', () => {
      activeView = 'predicciones';
      document.getElementById('active-tab-icon').innerText = '🔮';
      document.getElementById('active-tab-text').innerText = 'SECCIÓN: MIS PRONÓSTICOS';
      dropdownMenu.classList.add('hidden');
      renderApp();
    });

    document.getElementById('select-results-tab').addEventListener('click', () => {
      activeView = 'resultados';
      document.getElementById('active-tab-icon').innerText = '📊';
      document.getElementById('active-tab-text').innerText = 'SECCIÓN: RESULTADOS Y PUNTOS';
      dropdownMenu.classList.add('hidden');
      renderApp();
    });

    // Dropdown toggle for WhatsApp badge
    const whatsappBtn = document.getElementById('whatsapp-indicator');
    const userMenu = document.getElementById('user-dropdown-menu');
    if (whatsappBtn && userMenu) {
      whatsappBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        userMenu.classList.toggle('hidden');
      });
      document.addEventListener('click', () => {
        userMenu.classList.add('hidden');
      });
      userMenu.addEventListener('click', (e) => {
        e.stopPropagation();
      });
    }

    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        // Clear param from URL
        const url = new URL(window.location.href);
        url.searchParams.delete('user');
        window.history.pushState({}, '', url.toString());
        
        // Hide elements
        whatsappId = null;
        isUrlParamValid = false;
        if (userMenu) userMenu.classList.add('hidden');
        document.getElementById('whatsapp-indicator').classList.add('hidden');
        document.getElementById('app-body').classList.add('hidden');
        document.getElementById('blocked-gate').classList.remove('hidden');
        renderApp();
      });
    }

    // Quick back to betting CTA button click event
    const quickBackBtn = document.getElementById('quick-back-to-betting-btn');
    if (quickBackBtn) {
      quickBackBtn.addEventListener('click', () => {
        activeView = 'predicciones';
        document.getElementById('active-tab-icon').innerText = '🔮';
        document.getElementById('active-tab-text').innerText = 'SECCIÓN: MIS PRONÓSTICOS';
        renderApp();
      });
    }

    async function initPlayground() {
      const urlParams = new URLSearchParams(window.location.search);
      const userParam = urlParams.get('user');

      // Init bypass/simulate listeners for testing of blocked gate
      const simBtn = document.getElementById('simulate-mobile-btn');
      const simInput = document.getElementById('simulate-mobile-input');
      if (simBtn && simInput) {
        simInput.addEventListener('input', (e) => {
          e.target.value = e.target.value.replace(/\D/g, '');
        });
        simBtn.addEventListener('click', () => {
          const val = simInput.value.trim();
          if (!val) return;
          const url = new URL(window.location.href);
          url.searchParams.set('user', val);
          window.location.href = url.toString();
        });
        // Also allow triggering with Enter key
        simInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            simBtn.click();
          }
        });
      }

      if (userParam && userParam.trim() !== '') {
        whatsappId = userParam.trim();
        isUrlParamValid = true;
        
        document.getElementById('whatsapp-indicator').classList.remove('hidden');
        document.getElementById('whatsapp-indicator').classList.add('flex');
        document.getElementById('whatsapp-badge-text').innerText = '+' + whatsappId;
        document.getElementById('user-dropdown-phone').innerText = '+' + whatsappId;
        document.getElementById('app-body').classList.remove('hidden');
        document.getElementById('blocked-gate').classList.add('hidden');
      } else {
        isUrlParamValid = false;
        document.getElementById('whatsapp-indicator').classList.add('hidden');
        document.getElementById('app-body').classList.add('hidden');
        document.getElementById('blocked-gate').classList.remove('hidden');
      }

      if (SUPABASE_URL && SUPABASE_KEY) {
        try {
          supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
          
          if (isUrlParamValid) {
            const { data, error } = await supabase
              .schema('polla')
              .from('apuestas')
              .select('partido_id, prediccion')
              .eq('whatsapp_id', whatsappId);

            if (data && !error) {
              data.forEach(item => {
                userPredictions[item.partido_id] = item.prediccion;
              });
            }
          }
        } catch(e) {
          console.error("Supabase failed initializing:", e);
        }
      }

      renderApp();
    }

    window.addEventListener('DOMContentLoaded', initPlayground);
  </script>
</body>
</html>`;
}
