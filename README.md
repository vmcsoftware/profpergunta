# 🎓 QuizENEM — Sistema Educacional Gamificado

Sistema web completo para quizzes educacionais gamificados com foco em preparação para o ENEM.

---

## 📁 Estrutura do Projeto

```
quiz-enem/
├── index.html              # Login (professor) + entrada do aluno
├── dashboard.html          # Dashboard do professor
├── quiz.html               # Tela do aluno respondendo
├── resultado.html          # Tela de resultado e ranking
├── firebase-config.js      # Configuração do Firebase (editar!)
├── firebase.json           # Config Firebase Hosting
├── firestore.rules         # Regras de segurança Firestore
├── database.rules.json     # Regras Realtime Database
├── css/
│   └── style.css           # Estilos globais
└── js/
    ├── utils.js            # Utilitários globais
    ├── dashboard.js        # Lógica do dashboard
    └── quiz.js             # Lógica do quiz (aluno)
```

---

## 🔧 PASSO A PASSO: Configurar Firebase

### 1. Criar Projeto Firebase

1. Acesse [Firebase Console](https://console.firebase.google.com)
2. Clique em **"Adicionar projeto"**
3. Digite um nome (ex: `quiz-enem-escola`)
4. Desative o Google Analytics (opcional)
5. Clique em **"Criar projeto"**

### 2. Configurar Authentication

1. No menu lateral: **Authentication → Primeiros passos**
2. Aba **"Sign-in method"** → Habilitar **E-mail/senha**
3. Salvar

### 3. Criar Firestore Database

1. Menu lateral: **Firestore Database → Criar banco de dados**
2. Selecionar **"Iniciar no modo de produção"**
3. Escolher a região (recomendado: `southamerica-east1`)
4. Criar

5. Vá em **"Regras"** e cole o conteúdo do arquivo `firestore.rules`

### 4. Criar Realtime Database

1. Menu lateral: **Realtime Database → Criar banco de dados**
2. Escolher região (us-central1 ou southamerica-east1)
3. Modo de teste por agora
4. Vá em **"Regras"** e cole o conteúdo de `database.rules.json`

### 5. Registrar App Web

1. Página inicial do projeto → clique em **"</>"** (Web)
2. Nome do app: `quiz-enem-web`
3. Marque **"Firebase Hosting"**
4. Clique **"Registrar app"**
5. Copie o objeto `firebaseConfig` mostrado

### 6. Configurar firebase-config.js

Abra `firebase-config.js` e substitua com seus dados:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "meu-projeto.firebaseapp.com",
  projectId: "meu-projeto",
  storageBucket: "meu-projeto.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef",
  databaseURL: "https://meu-projeto-default-rtdb.firebaseio.com"
};
```

---

## 🚀 Como Rodar Localmente

### Opção 1: Extensão Live Server (VS Code) — RECOMENDADO

1. Instale a extensão **"Live Server"** no VS Code
2. Abra a pasta `quiz-enem` no VS Code
3. Clique com botão direito em `index.html`
4. Selecione **"Open with Live Server"**
5. Acesse `http://127.0.0.1:5500`

### Opção 2: Firebase CLI (para deploy)

```bash
# Instalar Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Dentro da pasta quiz-enem:
firebase init

# Responder:
# - Hosting? SIM
# - Usar projeto existente? SIM (selecionar o criado)
# - Public directory? . (ponto)
# - Single page app? NÃO
# - Sobrescrever index.html? NÃO

# Fazer deploy
firebase deploy
```

Após deploy, acesse a URL fornecida pelo Firebase.

---

## 👨‍🏫 Como Usar — Professor

1. Acesse a URL do sistema
2. **Cadastre-se** na aba "Cadastrar"
3. No Dashboard, clique em **"Criar Quiz"**
4. Preencha título, disciplina, nível e perguntas
5. Clique em **"Criar Quiz e Gerar Código"**
6. **Compartilhe o código** de 6 letras com seus alunos (clique para copiar ou use WhatsApp)
7. Acesse **"Resultados"** para ver o ranking e desempenho

---

## 👨‍🎓 Como Usar — Aluno

1. Acesse a URL do sistema
2. Clique na aba **"Sou Aluno"**
3. Digite seu **nome** e o **código do quiz** fornecido pelo professor
4. Clique em **"Entrar no Quiz"**
5. Aguarde na tela de lobby e clique **"Iniciar Quiz"**
6. Responda as perguntas antes do tempo acabar
7. Veja sua pontuação e ranking ao final

---

## 🏆 Sistema de Pontuação

```
Por questão correta: 100 pts base
  + bônus de velocidade: até 100 pts (maior se responder rápido)

Pontuação máxima por questão: 200 pts
Pontuação total possível: 200 × número de questões

Medalhas:
  🥇 Ouro    — ≥ 85% de acertos
  🥈 Prata   — ≥ 60% de acertos
  🥉 Bronze  — ≥ 40% de acertos
  🏅 Sem      — < 40% de acertos
```

---

## 💰 Planos

| Funcionalidade        | Gratuito | Premium |
|-----------------------|----------|---------|
| Quizzes               | 3        | Ilimitado|
| Questões por quiz     | 10       | 100     |
| Ranking básico        | ✅       | ✅      |
| Modo ENEM             | ❌       | ✅      |
| Relatórios completos  | ❌       | ✅      |
| Exportar resultados   | ❌       | ✅      |
| Suporte prioritário   | ❌       | ✅      |

**Para integrar pagamento:** conecte Stripe ou PagSeguro no botão de upgrade do dashboard.

---

## 📊 Modelagem do Banco de Dados

### Firestore
```
/usuarios/{uid}
  - nome, email, escola
  - tipo: "professor"
  - plano: "gratuito" | "premium"
  - quizzesCreados: number
  - criadoEm: timestamp

/quizzes/{quizId}
  - titulo, disciplina, nivel, modo
  - professorId, professorNome
  - codigoAcesso (6 chars, único)
  - tempoPorQuestao | tempoTotal
  - ativo: boolean
  - totalPerguntas: number
  - criadoEm: timestamp

  /perguntas/{perguntaId}
    - texto, opcoes[], correta, explicacao, ordem

  /sessoes/{sessaoId}
    - iniciadoEm, ativa

    /respostas/{alunoId}
      - nomeAluno, pontuacao, acertos
      - tempoTotal, respondidoEm
      - respostasDetalhadas[]
```

### Realtime Database (ranking ao vivo)
```
/rankings/{quizId}/{sessaoId}/{alunoId}
  - nome, pontuacao, acertos, timestamp
```

---

## 🔒 Segurança

- Professores só editam/deletam seus próprios quizzes
- Alunos não podem sobrescrever respostas já enviadas
- Perguntas são lidas publicamente (necessário para o quiz funcionar)
- Autenticação Firebase garante identidade dos professores

---

## 🛠️ Tecnologias

- HTML5 + CSS3 + Bootstrap 5
- JavaScript puro (ES6+)
- Firebase Authentication
- Cloud Firestore
- Realtime Database
- Firebase Hosting

---

## 📱 Recursos Extras

- Design responsivo (mobile-first)
- Compartilhar resultado pelo WhatsApp/dispositivo
- Confetti automático para bons resultados
- Ranking atualizado em tempo real durante o quiz
- Cópia de código com um clique
- Timer visual animado por questão
