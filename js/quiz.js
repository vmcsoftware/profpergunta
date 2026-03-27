// ============================================================
// QUIZ DO ALUNO — LÓGICA PRINCIPAL
// ============================================================

let quizData = null;
let perguntas = [];
let currentPergunta = 0;
let pontuacao = 0;
let acertos = 0;
let erros = 0;
let respostasDetalhadas = [];
let timerInterval = null;
let timerEnemInterval = null;
let tempoInicioQuestao = null;
let tempoInicioQuiz = null;
let sessaoId = null;
let alunoId = null;
let rankingRef = null;

// ── LIMPEZA E PROTEÇÃO ──
function limparRecursos() {
  if (rankingRef) {
    rankingRef.off('value');
  }
  clearInterval(timerInterval);
  clearInterval(timerEnemInterval);
  desabilitarProtetorSaida();
}

// ── INICIALIZAÇÃO ──
async function inicializar() {
  const alunoNome = storage.get('alunoNome');
  quizData = storage.get('quizData');

  if (!alunoNome || !quizData) {
    showToast('Sessão expirada. Retornando...', 'error');
    setTimeout(() => window.location.href = 'index.html', 2000);
    return;
  }

  alunoId = `aluno_${Date.now()}_${Math.random().toString(36).substr(2,6)}`;

  // Atualizar UI
  document.getElementById('alunoNomeNav').textContent = `👤 ${alunoNome}`;
  document.getElementById('lobbyNome').textContent = alunoNome;

  // Carregar perguntas do Firestore
  try {
    const snap = await db.collection('quizzes').doc(quizData.id)
      .collection('perguntas')
      .orderBy('ordem')
      .get();

    perguntas = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    if (!perguntas.length) {
      showToast('Este quiz não tem perguntas.', 'error');
      return;
    }

    // Preencher lobby
    document.getElementById('lobbyTitulo').textContent = quizData.titulo;
    document.getElementById('lobbyEmoji').textContent = getDisciplinaEmoji(quizData.disciplina);

    const badges = document.getElementById('lobbyBadges');
    badges.innerHTML = `
      <span class="quiz-info-badge badge-${quizData.nivel}">${getNivelLabel(quizData.nivel)}</span>
      ${quizData.modo === 'enem' ? '<span class="quiz-info-badge badge-enem">🎯 ENEM</span>' : ''}
      <span class="quiz-info-badge">❓ ${perguntas.length} questões</span>
      <span class="quiz-info-badge">⏱ ${quizData.modo === 'enem' ? quizData.tempoTotal + 'min total' : quizData.tempoPorQuestao + 's/questão'}</span>
    `;

    document.getElementById('lobbyInfo').innerHTML = `
      📚 <strong>Disciplina:</strong> ${quizData.disciplina}<br>
      🏫 <strong>Professor:</strong> ${quizData.professorNome}<br>
      🎯 <strong>Total de pontos possíveis:</strong> ${quizData.modo === 'enem' ? '1200' : '1100'}<br>
      🏆 <strong>Medalhas:</strong> 🥇 Ouro (≥85%) · 🥈 Prata (≥60%) · 🥉 Bronze (≥40%)
    `;

    // Buscar ou criar sessão compartilhada
    const sessaoAtivaRef = rtdb.ref(`sessoes_ativas/${quizData.id}`);
    const sessaoSnap = await sessaoAtivaRef.once('value');

    if (sessaoSnap.exists() && sessaoSnap.val().ativa && sessaoSnap.val().sessaoId) {
      sessaoId = sessaoSnap.val().sessaoId;
    } else {
      const sessRef = await db.collection('quizzes').doc(quizData.id)
        .collection('sessoes').add({
          iniciadoEm: firebase.firestore.FieldValue.serverTimestamp(),
          ativa: true
        });
      sessaoId = sessRef.id;
      await sessaoAtivaRef.set({
        ativa: true,
        sessaoId: sessaoId,
        iniciadoEm: Date.now()
      });
    }

    // Setup ranking em tempo real
    rankingRef = rtdb.ref(`rankings/${quizData.id}/${sessaoId}`);

    // Escutar ranking ao vivo
    rankingRef.orderByChild('pontuacao').limitToLast(10).on('value', snap => {
      const ranking = [];
      snap.forEach(child => ranking.push({ id: child.key, ...child.val() }));
      ranking.sort((a, b) => b.pontuacao - a.pontuacao);
      renderRankingLive(ranking);
    });

    hideLoading();

  } catch (err) {
    hideLoading();
    console.error('Erro ao carregar quiz:', err);
    showToast('Erro ao carregar quiz.', 'error');
  }
}

// ── INICIAR QUIZ ──
function iniciarQuiz() {
  document.getElementById('lobbyScreen').style.display = 'none';
  document.getElementById('quizScreen').style.display = 'block';

  // Ativar protetor de saída
  habilitarProtetorSaida();

  // Configurar timer (normal vs ENEM)
  if (quizData.modo === 'enem') {
    document.getElementById('timerNormal').style.display = 'none';
    document.getElementById('timerEnem').style.display = 'block';
    document.getElementById('rankingPanel').style.display = 'block';
    iniciarTimerEnem();
  } else {
    document.getElementById('timerNormal').style.display = 'block';
    document.getElementById('timerEnem').style.display = 'none';
    document.getElementById('rankingPanel').style.display = 'block';
  }

  tempoInicioQuiz = Date.now();
  mostrarPergunta(0);
}

// ── MOSTRAR PERGUNTA ──
function mostrarPergunta(idx) {
  currentPergunta = idx;
  const p = perguntas[idx];
  const total = perguntas.length;

  // Atualizar header
  document.getElementById('questionNum').textContent = `Questão ${idx + 1} de ${total}`;
  document.getElementById('questionProgress').style.width = `${((idx + 1) / total) * 100}%`;
  document.getElementById('questionText').textContent = p.texto;

  // Limpar estado
  document.getElementById('explainBox').style.display = 'none';
  document.getElementById('btnProxima').style.display = 'none';
  document.getElementById('btnFinalizar').style.display = 'none';

  // Renderizar opções (com proteção XSS)
  const grid = document.getElementById('optionsGrid');
  grid.innerHTML = p.opcoes.map(op => `
    <button class="option-btn" data-letra="${escapeHTML(op.letra)}" data-correta="${escapeHTML(p.correta)}">
      <span class="option-letter">${escapeHTML(op.letra)}</span>
      <span>${escapeHTML(op.texto)}</span>
    </button>
  `).join('');
  grid.querySelectorAll('.option-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      responder(this.dataset.letra, this.dataset.correta, this);
    });
  });

  // Iniciar timer por questão (modo normal)
  if (quizData.modo !== 'enem') {
    iniciarTimer(quizData.tempoPorQuestao || 30);
  }

  tempoInicioQuestao = Date.now();

  // Scroll ao topo
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── TIMER POR QUESTÃO ──
function iniciarTimer(segundos) {
  clearInterval(timerInterval);
  const circumference = 213.6;
  let restante = segundos;

  atualizarTimer(restante, segundos, circumference);

  timerInterval = setInterval(() => {
    restante--;
    atualizarTimer(restante, segundos, circumference);

    if (restante <= 0) {
      clearInterval(timerInterval);
      tempoEsgotado();
    }
  }, 1000);
}

function atualizarTimer(restante, total, circumference) {
  const circle = document.getElementById('timerCircle');
  const numEl = document.getElementById('timerNum');
  const offset = circumference * (1 - restante / total);

  circle.style.strokeDashoffset = offset;
  numEl.textContent = restante;

  const pct = restante / total;
  circle.classList.remove('warning', 'danger');
  if (pct <= 0.2) circle.classList.add('danger');
  else if (pct <= 0.4) circle.classList.add('warning');
}

function tempoEsgotado() {
  // Desabilitar opções
  document.querySelectorAll('.option-btn').forEach(btn => {
    btn.disabled = true;
    if (btn.dataset.letra === perguntas[currentPergunta].correta) {
      btn.classList.add('correct');
    }
  });

  erros++;
  const tempoUsado = Math.round((Date.now() - tempoInicioQuestao) / 1000);
  respostasDetalhadas.push({
    perguntaId: perguntas[currentPergunta].id,
    resposta: null, correta: false, tempo: tempoUsado
  });
  atualizarLivePlacar();
  mostrarExplicacao('⏰ Tempo esgotado!');
  mostrarBotaoProximo();
}

// ── TIMER ENEM (TOTAL) ──
function iniciarTimerEnem() {
  const totalSegundos = (quizData.tempoTotal || 60) * 60;
  let restante = totalSegundos;

  function tick() {
    const fill = document.getElementById('enemTimerFill');
    const text = document.getElementById('enemTimerText');
    const pct = (restante / totalSegundos) * 100;

    fill.style.width = `${pct}%`;
    if (pct <= 20) fill.style.background = 'var(--accent-red)';
    else if (pct <= 40) fill.style.background = 'var(--accent-yellow)';

    const m = Math.floor(restante / 60);
    const s = restante % 60;
    text.textContent = `${m}:${s.toString().padStart(2,'0')}`;

    restante--;
    if (restante < 0) {
      clearInterval(timerEnemInterval);
      finalizarQuiz();
    }
  }

  tick();
  timerEnemInterval = setInterval(tick, 1000);
}

// ── RESPONDER ──
function responder(letra, correta, btn) {
  // Evitar dupla resposta
  if (btn.disabled) return;
  clearInterval(timerInterval);

  const tempoUsado = Math.round((Date.now() - tempoInicioQuestao) / 1000);
  const eCorreta = letra === correta;

  // Desabilitar todas as opções
  document.querySelectorAll('.option-btn').forEach(b => {
    b.disabled = true;
    if (b.dataset.letra === correta) b.classList.add('correct');
  });

  if (eCorreta) {
    btn.classList.add('correct');
    acertos++;

    // Calcular pontos: base + bônus de tempo
    const tempoPorQuestao = quizData.tempoPorQuestao || 30;
    const maxTempo = quizData.modo === 'enem' ? 120 : tempoPorQuestao;
    const bonusTempo = Math.round(Math.max(0, (maxTempo - tempoUsado) / maxTempo) * 100);
    const pontoQuestao = 100 + bonusTempo;
    pontuacao += pontoQuestao;
    showToast(`+${pontoQuestao} pontos! ⭐`, 'success', 1500);
  } else {
    btn.classList.add('wrong');
    erros++;
  }

  respostasDetalhadas.push({
    perguntaId: perguntas[currentPergunta].id,
    resposta: letra, correta: eCorreta, tempo: tempoUsado
  });

  // Atualizar placar
  atualizarLivePlacar();

  // Mostrar explicação
  const p = perguntas[currentPergunta];
  mostrarExplicacao(
    `${eCorreta ? '✅ Correto!' : `❌ Errado! A resposta é ${escapeHTML(correta)}.`}${p.explicacao ? '<br><small>' + escapeHTML(p.explicacao) + '</small>' : ''}`
  );

  // Atualizar ranking em tempo real
  atualizarRankingRTDB();

  mostrarBotaoProximo();
}

function atualizarLivePlacar() {
  document.getElementById('livePontos').textContent = pontuacao;
  document.getElementById('liveAcertos').textContent = acertos;
  document.getElementById('liveErros').textContent = erros;
}

function mostrarExplicacao(html) {
  const box = document.getElementById('explainBox');
  box.innerHTML = html;
  box.style.display = 'block';
}

function mostrarBotaoProximo() {
  const isUltima = currentPergunta >= perguntas.length - 1;
  document.getElementById('btnProxima').style.display = isUltima ? 'none' : 'inline-block';
  document.getElementById('btnFinalizar').style.display = isUltima ? 'inline-block' : 'none';
}

function proximaPergunta() {
  if (currentPergunta < perguntas.length - 1) {
    mostrarPergunta(currentPergunta + 1);
  }
}

// ── FINALIZAR QUIZ ──
async function finalizarQuiz() {
  limparRecursos();

  const tempoTotal = Math.round((Date.now() - tempoInicioQuiz) / 1000);
  const alunoNome = storage.get('alunoNome');

  // Usar pontuação acumulada durante o quiz (consistente com o que o aluno viu)
  const pontuacaoFinal = pontuacao;

  showLoading('Salvando resultado...');

  try {
    // Salvar resultado no Firestore
    await db.collection('quizzes').doc(quizData.id)
      .collection('sessoes').doc(sessaoId)
      .collection('respostas').doc(alunoId).set({
        nomeAluno: alunoNome,
        pontuacao: pontuacaoFinal,
        acertos,
        totalPerguntas: perguntas.length,
        tempoTotal,
        respondidoEm: firebase.firestore.FieldValue.serverTimestamp(),
        respostasDetalhadas
      });

    // Atualizar ranking RTDB final
    await rankingRef.child(alunoId).set({
      nome: alunoNome,
      pontuacao: pontuacaoFinal,
      acertos,
      timestamp: Date.now()
    });

    // Salvar resultado para tela de resultado
    storage.set('resultado', {
      alunoNome,
      pontuacao: pontuacaoFinal,
      acertos,
      erros,
      totalPerguntas: perguntas.length,
      tempoTotal,
      quizTitulo: quizData.titulo,
      quizDisciplina: quizData.disciplina,
      quizNivel: quizData.nivel,
      quizId: quizData.id,
      sessaoId,
      respostasDetalhadas
    });

    hideLoading();
    limparRecursos();
    window.location.href = 'resultado.html';

  } catch (err) {
    hideLoading();
    console.error('Erro ao salvar resultado:', err);
    // Ir para resultado mesmo com erro
    storage.set('resultado', {
      alunoNome, pontuacao: pontuacaoFinal, acertos, erros,
      totalPerguntas: perguntas.length, tempoTotal,
      quizTitulo: quizData.titulo, quizDisciplina: quizData.disciplina,
      quizNivel: quizData.nivel
    });
    limparRecursos();
    window.location.href = 'resultado.html';
  }
}

// ── RANKING EM TEMPO REAL ──
async function atualizarRankingRTDB() {
  if (!rankingRef) return;
  const alunoNome = storage.get('alunoNome');
  try {
    await rankingRef.child(alunoId).set({
      nome: alunoNome,
      pontuacao,
      acertos,
      timestamp: Date.now()
    });
  } catch (err) { console.log('Erro RTDB:', err); }
}

function renderRankingLive(ranking) {
  const el = document.getElementById('rankingLiveList');
  if (!el) return;
  el.innerHTML = ranking.slice(0, 10).map((r, i) => `
    <div class="rank-live-item ${r.id === alunoId ? 'text-brand' : ''}">
      <span style="font-weight:700;min-width:18px">${getMedalha(i + 1)}</span>
      <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(r.nome)}</span>
      <span style="font-weight:700;color:var(--accent-green)">${r.pontuacao}</span>
    </div>
  `).join('') || '<div style="color:var(--text-muted);font-size:0.75rem">Aguardando...</div>';
}

// ── INICIAR ──
inicializar();
