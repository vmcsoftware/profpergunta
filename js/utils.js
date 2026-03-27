// ============================================================
// QUIZ ENEM — UTILITÁRIOS GLOBAIS
// ============================================================

// ── ESCAPE HTML (proteção contra XSS) ──
function escapeHTML(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ── PROTETOR DE SAÍDA (impede fechar tab durante quiz) ──
let quizEmAndamento = false;

function habilitarProtetorSaida() {
  quizEmAndamento = true;
}

function desabilitarProtetorSaida() {
  quizEmAndamento = false;
}

window.addEventListener('beforeunload', (e) => {
  if (quizEmAndamento) {
    e.preventDefault();
    e.returnValue = 'Tem certeza? Você perderá seu progresso no quiz.';
    return 'Tem certeza? Você perderá seu progresso no quiz.';
  }
});

// ── NOTIFICAÇÕES ──
function showToast(msg, type = 'info', duration = 3500) {
  const colors = {
    success: 'var(--accent-green)',
    error: 'var(--accent-red)',
    warning: 'var(--accent-yellow)',
    info: 'var(--accent-blue)'
  };
  const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };

  const toast = document.createElement('div');
  toast.style.cssText = `
    position:fixed;bottom:24px;right:24px;z-index:9999;
    background:var(--brand-mid);border:1px solid ${colors[type]}33;
    border-left:4px solid ${colors[type]};
    border-radius:10px;padding:1rem 1.3rem;
    display:flex;align-items:center;gap:0.7rem;
    max-width:340px;font-family:'DM Sans',sans-serif;font-size:0.9rem;
    color:var(--text-light);box-shadow:0 8px 30px rgba(0,0,0,0.4);
    transform:translateX(120%);transition:transform 0.3s cubic-bezier(0.4,0,0.2,1);
    backdrop-filter:blur(10px);
  `;
  toast.innerHTML = `
    <span style="color:${colors[type]};font-size:1.1rem;flex-shrink:0">${icons[type]}</span>
    <span>${msg}</span>
  `;
  document.body.appendChild(toast);
  setTimeout(() => (toast.style.transform = 'translateX(0)'), 10);
  setTimeout(() => {
    toast.style.transform = 'translateX(120%)';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── LOADING SCREEN ──
function showLoading(text = 'Carregando...') {
  let el = document.getElementById('globalLoading');
  if (!el) {
    el = document.createElement('div');
    el.id = 'globalLoading';
    el.className = 'loading-screen';
    el.innerHTML = `
      <div class="loading-logo">🎓 QuizENEM</div>
      <div class="spinner-custom"></div>
      <div id="loadingText" style="color:var(--text-muted);font-size:0.9rem">${text}</div>
    `;
    document.body.appendChild(el);
  } else {
    el.classList.remove('hidden');
    document.getElementById('loadingText').textContent = text;
  }
}
function hideLoading() {
  const el = document.getElementById('globalLoading');
  if (el) el.classList.add('hidden');
}

// ── MODAL UTILITÁRIO ──
function showModal(title, content, actions = '') {
  let modal = document.getElementById('utilModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'utilModal';
    modal.className = 'modal-custom';
    modal.innerHTML = `
      <div class="modal-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem">
          <h5 id="utilModalTitle" style="font-family:'Syne',sans-serif;font-weight:700;margin:0"></h5>
          <button onclick="closeModal()" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:1.2rem">✕</button>
        </div>
        <div id="utilModalContent"></div>
        <div id="utilModalActions" style="margin-top:1.5rem;display:flex;gap:0.75rem;justify-content:flex-end"></div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  }
  document.getElementById('utilModalTitle').textContent = title;
  document.getElementById('utilModalContent').innerHTML = content;
  document.getElementById('utilModalActions').innerHTML = actions;
  modal.classList.add('show');
}
function closeModal() {
  const modal = document.getElementById('utilModal');
  if (modal) modal.classList.remove('show');
}

// ── CONFETTI ──
function launchConfetti(count = 60) {
  const colors = ['#FF6B35','#4CC9F0','#06D6A0','#FFD166','#EF233C','#7B2FBE'];
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.style.cssText = `
      left:${Math.random()*100}vw;
      background:${colors[Math.floor(Math.random()*colors.length)]};
      width:${6+Math.random()*8}px;height:${6+Math.random()*8}px;
      animation-duration:${2+Math.random()*3}s;
      animation-delay:${Math.random()*1.5}s;
      border-radius:${Math.random()>0.5?'50%':'2px'};
    `;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 5000);
  }
}

// ── ESTRELAS DECORATIVAS ──
function createStars(n = 40) {
  const container = document.querySelector('.stars');
  if (!container) return;
  for (let i = 0; i < n; i++) {
    const star = document.createElement('div');
    const size = 1 + Math.random() * 2.5;
    star.className = 'star';
    star.style.cssText = `
      width:${size}px;height:${size}px;
      left:${Math.random()*100}%;top:${Math.random()*100}%;
      --dur:${2+Math.random()*4}s;
      --op:${0.3+Math.random()*0.5};
      animation-delay:${Math.random()*4}s;
    `;
    container.appendChild(star);
  }
}

// ── FORMATAÇÃO ──
function formatTempo(segundos) {
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  return m > 0 ? `${m}m ${s.toString().padStart(2,'0')}s` : `${s}s`;
}

function getMedalha(posicao) {
  const medalhas = { 1: '🥇', 2: '🥈', 3: '🥉' };
  return medalhas[posicao] || `#${posicao}`;
}

function getNivelLabel(nivel) {
  const labels = { iniciante: 'Iniciante', intermediario: 'Intermediário', avancado: 'Avançado' };
  return labels[nivel] || nivel;
}

function getDisciplinaEmoji(disciplina) {
  const emojis = {
    matematica: '📐', portugues: '📚', ciencias: '🔬', historia: '🏛️',
    geografia: '🌍', biologia: '🧬', fisica: '⚡', quimica: '⚗️',
    ingles: '🇬🇧', artes: '🎨', filosofia: '🤔', sociologia: '👥',
    literatura: '📖', redacao: '✍️'
  };
  return emojis[disciplina] || '📝';
}

function calcularPontuacao(acertos, total, tempoUsado, tempoTotal, modo = 'normal') {
  if (total === 0) return 0;
  const baseScore = Math.round((acertos / total) * 1000);
  const timeBonus = modo === 'enem'
    ? Math.round((1 - tempoUsado / tempoTotal) * 200)
    : Math.round((1 - tempoUsado / tempoTotal) * 100);
  return Math.max(0, baseScore + Math.max(0, timeBonus));
}

// ── CLIPBOARD ──
function copiarTexto(texto) {
  navigator.clipboard.writeText(texto).then(() => {
    showToast('Copiado para a área de transferência!', 'success', 2000);
  }).catch(() => {
    const el = document.createElement('textarea');
    el.value = texto;
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    el.remove();
    showToast('Código copiado!', 'success', 2000);
  });
}

// ── LOCAL STORAGE HELPERS ──
const storage = {
  set: (key, val) => localStorage.setItem(`quizenem_${key}`, JSON.stringify(val)),
  get: (key) => { try { return JSON.parse(localStorage.getItem(`quizenem_${key}`)); } catch { return null; } },
  remove: (key) => localStorage.removeItem(`quizenem_${key}`)
};

// ── VALIDAÇÕES ──
function validarEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
function validarSenha(senha) {
  return senha.length >= 6;
}

// ── INICIALIZAR STARS ──
document.addEventListener('DOMContentLoaded', () => createStars());
