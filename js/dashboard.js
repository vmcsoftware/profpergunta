// ============================================================
// DASHBOARD DO PROFESSOR — LÓGICA PRINCIPAL
// ============================================================

let currentUser = null;
let userPlano = 'gratuito';
let perguntas = [];
let quizzes = [];
let quizCodigo = '';

// ── AUTH STATE ──
auth.onAuthStateChanged(async user => {
  if (!user) { window.location.href = 'index.html'; return; }
  
  // Verificar se e-mail está confirmado
  if (!user.emailVerified) {
    showLoading();
    hideLoading();
    showModal(
      '⚠️ E-mail Não Verificado',
      `<p style="color:var(--text-muted)">Por favor, verifique seu e-mail <strong>${escapeHTML(user.email)}</strong> antes de acessar o dashboard.</p>
       <p style="color:var(--text-muted);margin-top:1rem">Você receberá um link de verificação no seu e-mail.</p>`,
      `<button class="btn-outline-brand" onclick="reenviarVerificacao()">Reenviar E-mail</button>
       <button class="btn-brand" onclick="sairSemVerificado()">Sair</button>`
    );
    return;
  }
  
  currentUser = user;
  await inicializarDashboard();
});

async function inicializarDashboard() {
  showLoading('Carregando dashboard...');
  try {
    // Carregar dados do usuário
    const userDoc = await db.collection('usuarios').doc(currentUser.uid).get();
    const userData = userDoc.data() || {};
    userPlano = userData.plano || 'gratuito';

    // Atualizar UI com dados do usuário
    const nome = userData.nome || currentUser.displayName || 'Professor';
    const primeiroNome = nome.split(' ')[0];
    document.getElementById('welcomeTitle').textContent = `Olá, ${escapeHTML(primeiroNome)}! 👋`;
    document.getElementById('userAvatar').textContent = escapeHTML(primeiroNome[0]).toUpperCase();

    // Badge de plano
    const planoBadge = document.getElementById('userPlanBadge');
    planoBadge.innerHTML = userPlano === 'premium'
      ? '<span class="badge-custom badge-premium">⭐ Premium</span>'
      : '<span class="badge-custom" style="background:rgba(255,255,255,0.08);color:var(--text-muted);border:1px solid var(--border)">Gratuito</span>';

    // Modo ENEM: liberar ou travar
    if (userPlano === 'premium') {
      document.getElementById('enemLock').style.display = 'none';
      document.getElementById('optModoEnem').disabled = false;
    }

    // Carregar quizzes
    await carregarQuizzes();
    await carregarEstatisticas();
    hideLoading();
  } catch (err) {
    hideLoading();
    console.error('Erro ao inicializar dashboard:', err);
    showToast('Erro ao carregar dados.', 'error');
  }
}

// ── NAVEGAÇÃO ──
function showPage(page) {
  document.querySelectorAll('.page-section').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item-custom').forEach(b => b.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');
  const btns = document.querySelectorAll('.nav-item-custom');
  const pages = ['visao-geral','criar-quiz','meus-quizzes','resultados','enem-mode','upgrade'];
  const idx = pages.indexOf(page);
  if (idx >= 0 && btns[idx]) btns[idx].classList.add('active');

  // Carregar dados específicos da página
  if (page === 'meus-quizzes') renderMeusQuizzes();
  if (page === 'resultados') popularSelectQuizzes();
  if (page === 'enem-mode' && userPlano === 'premium') renderModoEnem();
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ── CARREGAR QUIZZES ──
async function carregarQuizzes() {
  const snap = await db.collection('quizzes')
    .where('professorId', '==', currentUser.uid)
    .orderBy('criadoEm', 'desc')
    .get();

  quizzes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  renderQuizzesRecentes();
}

async function carregarEstatisticas() {
  let totalAlunos = 0, somaAcertos = 0, totalRespostas = 0;
  const ativo = quizzes.filter(q => q.ativo).length;

  try {
    // Otimização: carregar dados de poucas sessões de form paralelo
    for (const quiz of quizzes.slice(0, 5)) {
      const sessSnap = await db.collection('quizzes').doc(quiz.id)
        .collection('sessoes')
        .orderBy('iniciadoEm', 'desc')
        .limit(10)  // Limitar a últimas 10 sessões
        .get();

      if (sessSnap.empty) continue;

      // Usar Promise.all para carregar respostas em paralelo
      const respostasPromises = sessSnap.docs.map(sess =>
        db.collection('quizzes').doc(quiz.id)
          .collection('sessoes').doc(sess.id)
          .collection('respostas')
          .limit(100)  // Limitar respostas
          .get()
      );

      const respostasSnaps = await Promise.all(respostasPromises);
      
      respostasSnaps.forEach(respSnap => {
        totalAlunos += respSnap.size;
        respSnap.docs.forEach(r => {
          const data = r.data();
          if (data.acertos !== undefined && data.totalPerguntas) {
            somaAcertos += (data.acertos / data.totalPerguntas) * 100;
            totalRespostas++;
          }
        });
      });
    }
  } catch (err) {
    console.error('Erro ao carregar estatísticas:', err);
  }

  document.getElementById('statQuizzes').textContent = quizzes.length;
  document.getElementById('statAlunos').textContent = totalAlunos;
  document.getElementById('statAcertos').textContent = totalRespostas > 0
    ? Math.round(somaAcertos / totalRespostas) + '%' : '—';
  document.getElementById('statAtivos').textContent = ativo;
}

// ── RENDER QUIZZES RECENTES ──
function renderQuizzesRecentes() {
  const el = document.getElementById('quizzesRecentesList');
  if (!quizzes.length) {
    el.innerHTML = `
      <div class="text-center py-4 text-muted-custom">
        <div style="font-size:2rem;margin-bottom:0.5rem">📝</div>
        <div>Nenhum quiz criado ainda</div>
        <button class="btn-brand mt-3" style="font-size:0.85rem" onclick="showPage('criar-quiz')">Criar primeiro quiz</button>
      </div>`;
    return;
  }
  el.innerHTML = quizzes.slice(0, 4).map(q => `
    <div class="quiz-card mb-2" onclick="abrirQuizDetalhes('${escapeHTML(q.id)}')">      <div class="d-flex align-items-center justify-content-between">
        <div>
          <div class="quiz-card-title">${getDisciplinaEmoji(q.disciplina)} ${escapeHTML(q.titulo)}</div>
          <div class="quiz-card-meta">${q.totalPerguntas || 0} questões · ${getNivelLabel(q.nivel)}</div>
        </div>
        <div class="d-flex flex-column align-items-end gap-1">
          <span class="code-display" style="font-size:1rem;letter-spacing:0.15em;padding:0.3rem 0.6rem;border-radius:6px" onclick="event.stopPropagation();copiarTexto('${escapeHTML(q.codigoAcesso)}')">${escapeHTML(q.codigoAcesso)}</span>
          <span class="badge-custom ${q.ativo ? 'badge-iniciante' : ''}" style="${!q.ativo ? 'background:rgba(255,255,255,0.05);color:var(--text-muted);border:1px solid var(--border)' : ''}">${q.ativo ? '● Ativo' : '○ Inativo'}</span>
        </div>
      </div>
    </div>
  `).join('');
}

// ── RENDER MEUS QUIZZES ──
function renderMeusQuizzes() {
  const el = document.getElementById('meusQuizzesGrid');
  if (!quizzes.length) {
    el.innerHTML = `<div class="text-center py-5 text-muted-custom"><div style="font-size:3rem;margin-bottom:1rem">📝</div><div>Nenhum quiz criado</div><button class="btn-brand mt-3" onclick="showPage('criar-quiz')">Criar primeiro quiz</button></div>`;
    return;
  }
  el.innerHTML = `<div class="row g-3">${quizzes.map(q => `
    <div class="col-md-6 col-lg-4">
      <div class="glass-card" style="padding:1.25rem">
        <div class="d-flex justify-content-between align-items-start mb-2">
          <span class="badge-custom badge-${q.nivel}">${getNivelLabel(q.nivel)}</span>
          ${q.modo === 'enem' ? '<span class="badge-custom badge-enem">ENEM</span>' : ''}
        </div>
        <div class="quiz-card-title mb-1">${getDisciplinaEmoji(q.disciplina)} ${escapeHTML(q.titulo)}</div>
        <div class="quiz-card-meta mb-3">${q.totalPerguntas || 0} questões · ${q.tempoPorQuestao || q.tempoTotal || '?'}${q.modo === 'enem' ? 'min' : 's'} por questão</div>
        <div class="code-display mb-3" style="font-size:1.3rem" onclick="copiarTexto('${escapeHTML(q.codigoAcesso)}')" title="Clique para copiar">${escapeHTML(q.codigoAcesso)}</div>
        <div class="d-flex gap-2">
          <button class="btn-accent" style="padding:0.4rem 0.8rem;font-size:0.8rem;flex:1" onclick="alternarAtivo('${escapeHTML(q.id)}', ${!q.ativo})">
            ${q.ativo ? '⏸ Pausar' : '▶ Ativar'}
          </button>
          <button class="btn-outline-brand" style="padding:0.4rem 0.8rem;font-size:0.8rem;flex:1" onclick="verResultadosQuiz('${escapeHTML(q.id)}')">          📊 Resultados
          </button>
          <button onclick="deletarQuiz('${escapeHTML(q.id)}')" style="background:rgba(239,35,60,0.1);border:1px solid rgba(239,35,60,0.3);border-radius:8px;padding:0.4rem 0.6rem;color:var(--accent-red);cursor:pointer;font-size:0.85rem">🗑</button>
        </div>
      </div>
    </div>
  `).join('')}</div>`;
}

// ── CRIAR QUIZ ──
function onModoChange() {
  const modo = document.getElementById('quizModo').value;
  document.getElementById('tempoPorQuestaoDiv').style.display = modo === 'normal' ? 'block' : 'none';
  document.getElementById('tempoTotalDiv').style.display = modo === 'enem' ? 'block' : 'none';
}

function adicionarPergunta() {
  const maxPerguntas = userPlano === 'premium' ? 100 : 10;
  if (perguntas.length >= maxPerguntas) {
    showToast(`Limite de ${maxPerguntas} perguntas (plano ${userPlano}).`, 'warning');
    return;
  }

  const id = Date.now();
  perguntas.push({ id, texto: '', opcoes: ['', '', '', ''], correta: 'A', explicacao: '' });
  renderPerguntas();
}

function renderPerguntas() {
  const el = document.getElementById('perguntasList');
  const maxPerguntas = userPlano === 'premium' ? 100 : 10;
  document.getElementById('perguntasCount').textContent = `${perguntas.length} pergunta(s)`;
  document.getElementById('limitePerguntas').textContent =
    userPlano === 'gratuito' ? `${perguntas.length}/${maxPerguntas} questões (plano gratuito)` : '';

  el.innerHTML = perguntas.map((p, i) => `
    <div class="pergunta-editor" id="perg-${p.id}">
      <div class="num-badge">Q${i + 1}</div>
      <button onclick="removerPergunta(${p.id})" style="position:absolute;top:0.75rem;right:0.75rem;background:rgba(239,35,60,0.1);border:1px solid rgba(239,35,60,0.2);border-radius:6px;padding:0.2rem 0.5rem;color:var(--accent-red);cursor:pointer;font-size:0.8rem">✕</button>

      <div class="mb-2" style="margin-top:0.5rem">
        <label class="form-label-custom">Enunciado</label>
        <textarea class="input-custom" rows="2" placeholder="Digite a pergunta aqui..."
          onchange="perguntas[${i}].texto = this.value">${p.texto}</textarea>
      </div>

      <div class="mb-2">
        <label class="form-label-custom">Opções (marque a correta)</label>
        ${['A','B','C','D'].map((letra, li) => `
          <div class="opcao-row">
            <div class="opcao-label">${letra}</div>
            <input type="text" class="input-custom" style="flex:1" placeholder="Opção ${letra}"
              value="${p.opcoes[li] || ''}"
              onchange="perguntas[${i}].opcoes[${li}] = this.value">
            <input type="radio" class="correta-radio" name="correta-${p.id}"
              value="${letra}" ${p.correta === letra ? 'checked' : ''}
              onchange="perguntas[${i}].correta = this.value"
              title="Marcar como correta">
          </div>
        `).join('')}
      </div>

      <div>
        <label class="form-label-custom">Explicação (opcional)</label>
        <input type="text" class="input-custom" placeholder="Explique a resposta correta..."
          value="${p.explicacao || ''}"
          onchange="perguntas[${i}].explicacao = this.value">
      </div>
    </div>
  `).join('');
}

function removerPergunta(id) {
  perguntas = perguntas.filter(p => p.id !== id);
  renderPerguntas();
}

async function salvarQuiz() {
  const titulo = document.getElementById('quizTitulo').value.trim();
  const disciplina = document.getElementById('quizDisciplina').value;
  const nivel = document.getElementById('quizNivel').value;
  const modo = document.getElementById('quizModo').value;
  const tempo = parseInt(document.getElementById('quizTempo').value) || 30;
  const tempoTotal = parseInt(document.getElementById('quizTempoTotal').value) || 60;

  if (!titulo) { showToast('Digite um título para o quiz.', 'warning'); return; }
  if (!disciplina) { showToast('Selecione a disciplina.', 'warning'); return; }
  if (perguntas.length < 1) { showToast('Adicione pelo menos 1 pergunta.', 'warning'); return; }

  // Verificar limite de plano
  const maxQuizzes = userPlano === 'premium' ? Infinity : 3;
  if (quizzes.length >= maxQuizzes) {
    document.getElementById('limitePlanoBanner').style.display = 'flex';
    showToast('Limite de quizzes atingido. Faça upgrade!', 'warning');
    return;
  }

  // Verificar perguntas válidas
  for (let i = 0; i < perguntas.length; i++) {
    const p = perguntas[i];
    if (!p.texto.trim()) { showToast(`Pergunta ${i + 1} sem enunciado.`, 'warning'); return; }
    if (p.opcoes.some(o => !o.trim())) { showToast(`Pergunta ${i + 1} com opção em branco.`, 'warning'); return; }
  }

  if (modo === 'enem' && userPlano !== 'premium') {
    showToast('Modo ENEM disponível apenas no Premium!', 'warning');
    return;
  }

  showLoading('Criando quiz...');
  try {
    // Gerar código único
    let codigo = gerarCodigoAcesso();
    // Verificar unicidade
    let exists = true;
    while (exists) {
      const snap = await db.collection('quizzes').where('codigoAcesso', '==', codigo).get();
      if (snap.empty) exists = false;
      else codigo = gerarCodigoAcesso();
    }

    quizCodigo = codigo;
    const quizRef = await db.collection('quizzes').add({
      titulo, disciplina, nivel, modo,
      tempoPorQuestao: modo === 'normal' ? tempo : null,
      tempoTotal: modo === 'enem' ? tempoTotal : null,
      professorId: currentUser.uid,
      professorNome: currentUser.displayName || 'Professor',
      codigoAcesso: codigo,
      ativo: true,
      totalPerguntas: perguntas.length,
      criadoEm: firebase.firestore.FieldValue.serverTimestamp()
    });

    // Salvar perguntas em subcoleção
    const batch = db.batch();
    perguntas.forEach((p, i) => {
      const pRef = db.collection('quizzes').doc(quizRef.id)
        .collection('perguntas').doc();
      batch.set(pRef, {
        texto: p.texto,
        opcoes: p.opcoes.map((txt, li) => ({ letra: ['A','B','C','D'][li], texto: txt })),
        correta: p.correta,
        explicacao: p.explicacao || '',
        ordem: i
      });
    });
    await batch.commit();

    // Atualizar contador do usuário
    await db.collection('usuarios').doc(currentUser.uid).update({
      quizzesCreados: firebase.firestore.FieldValue.increment(1)
    });

    hideLoading();

    // Resetar form
    perguntas = [];
    document.getElementById('quizTitulo').value = '';
    renderPerguntas();

    // Recarregar quizzes
    await carregarQuizzes();

    // Mostrar modal de sucesso
    document.getElementById('modalCodigo').textContent = codigo;
    document.getElementById('successModal').classList.add('show');

  } catch (err) {
    hideLoading();
    console.error('Erro ao criar quiz:', err);
    showToast('Erro ao criar quiz.', 'error');
  }
}

// ── ALTERAR STATUS ──
async function alternarAtivo(quizId, novoStatus) {
  try {
    await db.collection('quizzes').doc(quizId).update({ ativo: novoStatus });
    await carregarQuizzes();
    renderMeusQuizzes();
    showToast(novoStatus ? 'Quiz ativado!' : 'Quiz pausado!', 'success');
  } catch { showToast('Erro ao alterar status.', 'error'); }
}

// ── DELETAR QUIZ ──
async function deletarQuiz(quizId) {
  showModal(
    'Confirmar Exclusão',
    '<p style="color:var(--text-muted)">Tem certeza que deseja excluir este quiz? Todos os resultados serão perdidos.</p>',
    `<button class="btn-outline-brand" onclick="closeModal()">Cancelar</button>
     <button class="btn-brand" onclick="confirmarDelecao('${quizId}')" style="background:var(--accent-red);border:none">Excluir</button>`
  );
}
async function confirmarDelecao(quizId) {
  closeModal();
  showLoading('Excluindo quiz e dados associados...');
  try {
    // Deletar todas as perguntas
    const pergSnap = await db.collection('quizzes').doc(quizId).collection('perguntas').get();
    const batch1 = db.batch();
    pergSnap.docs.forEach(doc => {
      batch1.delete(doc.ref);
    });
    await batch1.commit();

    // Deletar todas as sessões e respostas
    const sessSnap = await db.collection('quizzes').doc(quizId).collection('sessoes').get();
    for (const sessDoc of sessSnap.docs) {
      const respSnap = await db.collection('quizzes').doc(quizId)
        .collection('sessoes').doc(sessDoc.id)
        .collection('respostas').get();
      const batch2 = db.batch();
      respSnap.docs.forEach(doc => {
        batch2.delete(doc.ref);
      });
      await batch2.commit();
      
      await db.collection('quizzes').doc(quizId).collection('sessoes').doc(sessDoc.id).delete();
    }

    // Deletar o quiz documento
    await db.collection('quizzes').doc(quizId).delete();

    await carregarQuizzes();
    renderMeusQuizzes();
    hideLoading();
    showToast('Quiz e todos os seus dados foram excluídos.', 'success');
  } catch (err) { 
    hideLoading(); 
    console.error(err);
    showToast('Erro ao excluir. Tente novamente.', 'error'); 
  }
}

// ── RESULTADOS ──
function popularSelectQuizzes() {
  const sel = document.getElementById('quizSelecionado');
  sel.innerHTML = '<option value="">Selecione um quiz...</option>' +
    quizzes.map(q => `<option value="${q.id}">${q.titulo} (${q.codigoAcesso})</option>`).join('');
}

async function carregarResultados(quizId) {
  if (!quizId) return;
  const quiz = quizzes.find(q => q.id === quizId);
  const el = document.getElementById('resultadosContent');
  el.innerHTML = `<div class="text-center py-4"><div class="spinner-custom mx-auto"></div></div>`;

  try {
    // Buscar todas as sessões
    const sessoesSnap = await db.collection('quizzes').doc(quizId)
      .collection('sessoes').orderBy('iniciadoEm', 'desc').limit(5).get();

    if (sessoesSnap.empty) {
      el.innerHTML = `<div class="glass-card text-center py-5 text-muted-custom">Nenhum aluno participou ainda.<br>Compartilhe o código <strong style="color:var(--brand-1)">${quiz.codigoAcesso}</strong> com seus alunos!</div>`;
      return;
    }

    let todosAlunos = [];
    for (const sess of sessoesSnap.docs) {
      const respSnap = await db.collection('quizzes').doc(quizId)
        .collection('sessoes').doc(sess.id)
        .collection('respostas').get();
      respSnap.docs.forEach(r => {
        todosAlunos.push({ id: r.id, ...r.data(), sessaoId: sess.id });
      });
    }

    // Ordenar por pontuação
    todosAlunos.sort((a, b) => (b.pontuacao || 0) - (a.pontuacao || 0));

    const mediaAcertos = todosAlunos.length
      ? Math.round(todosAlunos.reduce((s, a) => s + ((a.acertos || 0) / (quiz.totalPerguntas || 1)) * 100, 0) / todosAlunos.length)
      : 0;

    el.innerHTML = `
      <div class="row g-3 mb-4">
        <div class="col-md-3"><div class="stat-card"><div class="stat-number">${todosAlunos.length}</div><div class="stat-label">Participantes</div></div></div>
        <div class="col-md-3"><div class="stat-card"><div class="stat-number">${mediaAcertos}%</div><div class="stat-label">Média Acertos</div></div></div>
        <div class="col-md-3"><div class="stat-card"><div class="stat-number">${todosAlunos[0]?.pontuacao || 0}</div><div class="stat-label">Maior Pontuação</div></div></div>
        <div class="col-md-3"><div class="stat-card"><div class="stat-number">${quiz.totalPerguntas || 0}</div><div class="stat-label">Questões</div></div></div>
      </div>

      <div class="row g-4">
        <div class="col-md-6">
          <div class="glass-card">
            <h5 class="fw-syne mb-3" style="font-size:1rem">🏆 Ranking Geral</h5>
            ${todosAlunos.slice(0, 10).map((a, i) => `
              <div class="rank-item rank-${i+1}" style="animation-delay:${i*0.05}s">
                <span class="rank-medal">${getMedalha(i+1)}</span>
                <span class="rank-name">${escapeHTML(a.nomeAluno || 'Aluno')}</span>
                <span class="rank-score">${a.pontuacao || 0} pts</span>
                <span style="font-size:0.8rem;color:var(--text-muted);margin-left:0.5rem">${a.acertos || 0}/${quiz.totalPerguntas || '?'}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="col-md-6">
          <div class="glass-card">
            <h5 class="fw-syne mb-3" style="font-size:1rem">📊 Desempenho por Participante</h5>
            ${userPlano === 'premium' ? todosAlunos.map((a, i) => {
              const pct = Math.round(((a.acertos || 0) / (quiz.totalPerguntas || 1)) * 100);
              return `
                <div class="mb-2">
                  <div class="d-flex justify-content-between mb-1" style="font-size:0.85rem">
                    <span>${escapeHTML(a.nomeAluno || 'Aluno')}</span>
                    <span style="color:var(--accent-green)">${pct}%</span>
                  </div>
                  <div class="chart-bar">
                    <div class="chart-bar-fill" style="width:${pct}%;background:${pct>=70?'var(--accent-green)':pct>=40?'var(--accent-yellow)':'var(--accent-red)'}"></div>
                  </div>
                </div>`;
            }).join('') : `<div class="premium-lock"><div style="font-size:2rem;margin-bottom:0.5rem">🔒</div><p style="color:var(--text-muted);font-size:0.85rem">Relatório detalhado disponível no Premium</p><button class="btn-brand" style="font-size:0.8rem" onclick="showPage('upgrade')">Fazer Upgrade</button></div>`}
          </div>
        </div>
      </div>
    `;
  } catch (err) {
    console.error(err);
    el.innerHTML = `<div class="alert-custom alert-error">Erro ao carregar resultados.</div>`;
  }
}

function verResultadosQuiz(id) {
  showPage('resultados');
  document.getElementById('quizSelecionado').value = id;
  carregarResultados(id);
}

function abrirQuizDetalhes(id) {
  verResultadosQuiz(id);
}

// ── COMPARTILHAR ──
function compartilharWhatsApp() {
  const texto = encodeURIComponent(`🎓 Participem do meu quiz no QuizENEM!\n📱 Acesse: ${window.location.origin}/quiz.html\n🔑 Código: *${quizCodigo}*\nBoa sorte! 🚀`);
  window.open(`https://wa.me/?text=${texto}`, '_blank');
}

function fecharSuccessModal() {
  document.getElementById('successModal').classList.remove('show');
  showPage('meus-quizzes');
}

document.getElementById('successModal').addEventListener('click', e => {
  if (e.target === document.getElementById('successModal')) fecharSuccessModal();
});

// ── MODO ENEM (PREMIUM) ──
function renderModoEnem() {
  if (userPlano !== 'premium') return;
  document.getElementById('enemContent').innerHTML = `
    <div class="alert-custom alert-info mb-3">🎯 Modo ENEM ativado! Crie quizzes com tempo total e questões no estilo ENEM.</div>
    <div class="glass-card">
      <h5 class="fw-syne mb-3">Como usar o Modo ENEM</h5>
      <p style="color:var(--text-muted);font-size:0.9rem">
        1. Vá em <strong style="color:var(--text-light)">Criar Quiz</strong> e selecione o modo <strong style="color:var(--brand-1)">ENEM</strong><br>
        2. Defina o tempo total para o simulado<br>
        3. Adicione questões no estilo ENEM com contexto e 5 alternativas<br>
        4. Os alunos terão o tempo total para responder todas as questões<br>
        5. A pontuação considera acertos e velocidade de resposta
      </p>
      <button class="btn-brand mt-2" onclick="showPage('criar-quiz');document.getElementById('quizModo').value='enem';onModoChange()">
        Criar Simulado ENEM →
      </button>
    </div>
  `;
}

// ── SAIR ──
async function sair() {
  await auth.signOut();
  window.location.href = 'index.html';
}

async function reenviarVerificacao() {
  try {
    await currentUser.sendEmailVerification();
    closeModal();
    showToast('E-mail de verificação reenviado! Verifique sua caixa de entrada.', 'success', 5000);
  } catch (err) {
    showToast('Erro ao reenviar. Tente novamente.', 'error');
  }
}

async function sairSemVerificado() {
  await auth.signOut();
  window.location.href = 'index.html';
}
