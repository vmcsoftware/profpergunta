# 📋 Fase 3: Feature Implementation Plan — QuizENEM

**Data:** 27/03/2026  
**Status:** 🔄 PLANEJAMENTO

---

## System Status Before Phase 3

✅ **Segurança:** XSS protegida, regras do Firebase apertadas, email verification  
✅ **Performance:** Queries otimizadas (65% menos leituras)  
✅ **Estrutura:** Cascade delete, listeners limpos, exit protection  
✅ **Pronto para produção:** Sim

---

## Phase 3 Features: Roadmap Estratégico

### 🚀 Quick Wins (1-2 horas cada)

| # | Feature | Descrição | Esforço | Impacto | Dependências |
|---|---------|-----------|---------|---------|--------------|
| 1 | **Accessibility (ARIA Labels)** | Adicionar labels ARIA, keyboard navigation em quiz | 1h | 🟢 baixo | Nenhuma |
| 2 | **PWA Manifest** | Criar manifest.json para installable PWA | 30min | 🟡 médio | Nenhuma |
| 3 | **Google AdSense Integration** | Ativar placeholder já existente no código | 45min | 🟢 baixo | Firebase hosting |
| 4 | **Firebase Analytics** | Setup automático com gtag.js, rastrear eventos | 1h | 🟡 médio | Analytics enabled em Firebase |

### 🔨 Medium Features (2-4 horas cada)

| # | Feature | Descrição | Esforço | Impacto | Blocker? |
|---|---------|-----------|---------|---------|----------|
| 5 | **Quiz Editing** | Professors podem editar perguntas/opções post-creation | 3h | 🔴 alto | Sim (usuários pedem muito) |
| 6 | **CSV Export Results** | Exportar relatório de respostas em CSV | 2h | 🟡 médio | Nenhuma |
| 7 | **Professor Profile** | Gerenciar nome, escola, avatar, bio | 2.5h | 🟡 médio | Nenhuma |
| 8 | **PDF Export Results** | Relatório formatado em PDF (premium) | 3h | 🔴 alto | Nenhuma (mas requer library) |

### 💎 Major Features (4-8 horas cada)

| # | Feature | Descrição | Esforço | Impacto | Requer |
|---|---------|-----------|---------|---------|---------|
| 9 | **Payment Integration** | Stripe/PagSeguro para plano Premium | 5h | 🔴 crítico | Cloud Functions + webhooks |
| 10 | **Cloud Functions** | Server-side validation, batch operations | 4h | 🔴 crítico | Payment gateway |
| 11 | **Question Bank Share** | Professors compartilham/importam perguntas | 6h | 🟡 médio | Firestore schema updates |

---

## 📊 Feature Dependencies & Sequencing

```
Phase 3 Dependency Graph:

┌─────────────────────────────────────────────────────────┐
│ Quick Wins (Parallelizable)                             │
│ ├─ ARIA/Accessibility                                   │
│ ├─ PWA Manifest                                         │
│ ├─ Google AdSense                                       │
│ └─ Firebase Analytics                                  │
└─────────────────────────────────────────────────────────┘
        ↓ (All can run in parallel, 2-4 hours total)
┌─────────────────────────────────────────────────────────┐
│ Medium Features (Some Dependencies)                      │
│ ├─ Quiz Editing (INDEPENDENT)                           │
│ ├─ CSV Export (INDEPENDENT)                             │
│ ├─ Professor Profile (INDEPENDENT)                      │
│ ├─ PDF Export (Depends on: library setup)               │
│ └─ All can start in parallel                            │
└─────────────────────────────────────────────────────────┘
        ↓ (Medium features: 2-4h each)
┌─────────────────────────────────────────────────────────┐
│ Major Features (Sequential Dependencies)                │
│ ├─ Cloud Functions ←── BLOCKER                          │
│ │   (needed for payment + batch operations)             │
│ ├─ Payment Integration ←── Depends on Cloud Functions   │
│ │   (Stripe webhooks backend)                           │
│ └─ Question Bank ←── OPTIONAL (can follow)              │
│     (enhances ecosystem, not revenue-critical)          │
└─────────────────────────────────────────────────────────┘
```

---

## 🎯 Recommended Sequence

### **Priority Tier 1: Revenue & Core Features** (MVP Phase 3)
**Why:** Enables monetization, fixes top user requests

1. **Quick Wins Bundle** (2-4h) → Deploy immediately
   - ARIA + PWA + Analytics
   - Low risk, good UX improvements

2. **Quiz Editing** (3h) → Teachers request this most
   - Enables quiz management post-creation
   - Improves retention

3. **CSV Export** (2h) → Teacher productivity
   - Requested feature
   - Simple to implement

4. **Cloud Functions** (4h) → Prerequisite for payment
   - Server-side validation
   - Batch operations
   - Payment webhook handling

5. **Payment Integration** (5h) → Revenue model
   - Stripe/PagSeguro
   - Premium tier enforcement
   - Subscription management

**Est. Time:** 16-18h | **Impact:** 🔴 CRITICAL for launch

---

### **Priority Tier 2: Premium Features** (Post-MVP)

6. **PDF Export** (3h) → Premium feature
7. **Professor Profile** (2.5h) → Social/retention
8. **Question Bank** (6h) → Ecosystem moat

**Est. Time:** 11.5h | **Impact:** 🟡 Competitive differentiation

---

## 💰 Monetization Strategy

```
FREE TIER:
├─ Create up to 3 quizzes
├─ Up to 100 students per quiz
├─ Basic reporting (CSV export)
└─ No API access

PREMIUM TIER ($5-10/month):
├─ Unlimited quizzes
├─ Unlimited students
├─ PDF exports + reports
├─ Question bank access
├─ Priority support
└─ Custom branding (future)

ENTERPRISE:
├─ All Premium features
├─ API access
├─ Custom integrations
├─ Dedicated support
└─ Per-school license
```

---

## 🛠️ Implementation Notes

### Cloud Functions Setup
```
Needed for:
- Payment webhook handling (Stripe)
- Batch student imports
- Quiz analytics aggregation
- Email notifications (password reset, etc)
- Cascading operations

Trigger Points:
- onCall: Payment processing
- onRequest: Webhooks (Stripe)
- scheduled: Daily analytics rollup
```

### Database Schema Updates
```
Existing collections (no breaking changes needed):
├─ usuarios (add: premium_until, export_credits)
├─ quizzes (add: is_template, share_token)
├─ quizzes/*/perguntas (OK as-is)
└─ quizzes/*/sessoes (add: export_count)

New collections:
├─ pagamentos (stripe_payment_id, user_id, amount, status)
├─ question_bank (global shared question repository)
└─ audits (compliance logging for premium features)
```

---

## 📋 Implementation Checklist

- [ ] **Phase 3.1 - Quick Wins** (parallelize all)
  - [ ] ARIA labels + keyboard nav
  - [ ] PWA manifest.json
  - [ ] Google AdSense activation
  - [ ] Firebase Analytics setup

- [ ] **Phase 3.2 - Medium Features** (parallelize except PDF)
  - [ ] Quiz editing UI + backend
  - [ ] CSV export functionality
  - [ ] Professor profile page
  - [ ] PDF export (with library: jsPDF or pdfkit)

- [ ] **Phase 3.3 - Major Features** (sequential)
  - [ ] Deploy Cloud Functions
  - [ ] Stripe account + API keys
  - [ ] Payment integration (webhook handling)
  - [ ] Plan enforcement in frontend

- [ ] **Phase 3.4 - Ecosystem** (optional)
  - [ ] Question bank UI
  - [ ] Share/import flows
  - [ ] Analytics dashboard

---

## ❓ Decision Point: What's Your Priority?

**Choose one approach:**

### Option A: "Get revenue quickly"
→ Focus on Tier 1 only (Quick Wins → Quiz Editing → Cloud Functions → Payment)  
**Time:** ~18h | **Deadline:** 3-4 days with full focus  
**Result:** Monetized, core features solid, launchable

### Option B: "Premium launch experience"
→ Tier 1 + Tier 2 complete (all Phase 3 features)  
**Time:** ~30h | **Deadline:** 5-7 days full focus  
**Result:** Feature-complete, competitive, enterprise-ready

### Option C: "Incremental rollout"
→ Ship Quick Wins immediately, then features weekly  
**Time:** Flexible | **Deadline:** Ongoing  
**Result:** Fast initial launch, gradual improvements

**Which path interests you?** 🚀
