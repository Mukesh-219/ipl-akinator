# IPL AI Akinator — Product Requirements Document (PRD)

## 1. Overview
An LLM-powered interactive deduction game that identifies any IPL cricketer (2008–present) through adaptive, entropy-minimizing questions — with no hardcoded logic.

- **Max Questions:** ≤ 8 per session
- **Guess Threshold:** ≥ 80% confidence
- **Player Pool:** 1000+ IPL cricketers

---

## 2. Goals & OKRs
### Accurate Player Identification
- Correctly identify target player in ≥ 80% of sessions
- Achieve correct guess within 8 questions in ≥ 90% of cases
- Maintain ≥ 80% confidence at point of final guess

### Intelligent Questioning
- Each question must reduce candidate pool by ≥ 40% on average
- Questions rated 'relevant' or 'specific' by ≥ 85% of testers
- No two consecutive sessions produce identical question sequences

### Adaptive Learning
- System incorporates user feedback within same session
- Wrong-guess correction updates model within 1 interaction
- Post-feedback accuracy improves by ≥ 10% in follow-up test

---

## 3. User Personas
| Name | Emoji | Description | Needs |
| :--- | :---: | :--- | :--- |
| **The Cricket Buff** | 🏏 | Deep IPL knowledge, expects the AI to challenge them. | Obscure player knowledge, Ability to stump AI |
| **The Casual Fan** | 📱 | Knows top players, wants a quick fun game. | Fast responses, simple Yes/No interface |
| **The Hackathon Judge**| ⚖️ | Evaluating AI reasoning quality and entropy math. | Visible reasoning transparency, dynamic diversity |
| **The Developer** | 🛠️ | Building on top or extending the system. | Clean APIs, feedback hooks, DB schema |

---

## 4. Feature Specifications
- **F-01: Adaptive Question Engine (P0):** LLM selects each next question dynamically, maximizing entropy reduction on remaining candidate pool.
- **F-02: Probabilistic Candidate Pool (P0):** Maintain live probability scores for all IPL players, updated after every answer.
- **F-03: Confidence-Based Final Guess (P0):** Trigger final guess when top candidate exceeds 80% confidence or 8 questions exhausted.
- **F-04: In-Session Feedback Loop (P1):** After wrong guess, user corrects AI. System re-ranks or reveals the right player.
- **F-05: Player Data Layer (P0):** Structured database of IPL players (2008-2025) with roles, nationality, franchise history, etc.
- **F-06: Session Management (P1):** Game state persists through browser refresh; Q&A history stored.
- **F-07: Response Input UI (P1):** Tap-friendly buttons: Yes / No / Maybe / Don't Know.

---

## 5. System Architecture
### High-Level Architecture
- **Frontend (React/Vite):** Chat-style UI, session rendering.
- **Question Engine (LLM):** Gemini 2.0 Flash / 1.5 Flash (via REST API).
- **Probability Engine:** Local scoring microservice.
- **Player Database:** Structured JSON attributes.

### Engine Loop
1. Fetch current candidate pool.
2. Construct LLM prompt with Q&A history + top-N candidates.
3. LLM returns next question text + reasoning.
4. User selects answer.
5. Probability engine updates scores.
6. If confidence ≥ 0.80 or Q-count = 8, trigger guess.

---

## 6. UX Flow & Screens
- **S0: Start Screen:** Intro, "I'm Ready" CTA.
- **S1: Questioning Screen:** Prominent AI question, 4 answer tiles, progress indicator.
- **S1a: Thinking State:** Animated loader with cricket-themed micro-copy.
- **S2: Guess Screen:** Bold reveal card with player details. Yes/No CTAs.
- **S3: Feedback Screen:** Optional player reveal on wrong guess.
- **S4: Result Summary:** Session performance stats.

---

## 7. Data Model
### Player Entity
```json
{
  "player_id": "string",
  "name": "string",
  "nationality": "Indian | Overseas",
  "role": "Batsman | Bowler | All-rounder | WK",
  "batting_style": "Right-hand | Left-hand",
  "franchises": ["Teams played for"],
  "seasons_active": [2008, 2025],
  "is_active": "boolean",
  "has_captained": "boolean",
  "awards": { "orange_cap": "bool", "purple_cap": "bool", "title_winner": "bool" },
  "batting_position": "Opener | Top-order | Middle | Finisher"
}
```

---

## 8. API Design
- `POST /sessions`: Initialize a new game session.
- `POST /sessions/:id/answer`: Submit answer and get next question.
- `GET /sessions/:id`: Fetch current state and history.
- `POST /sessions/:id/feedback`: Record correctness and actual player.

---

## 9. Non-Functional Requirements
- **Performance:** Question response ≤ 1.5s; Session init ≤ 500ms.
- **Reliability:** 99.5% uptime; Graceful fallback on LLM timeout.
- **Scalability:** Support 100 concurrent sessions.
- **Security:** No PII collected; API rate-limited.

---

## 10. Risks & Mitigations
- **LLM Hallucination:** Mitigated by grounding questions in structured DB attributes.
- **Ambiguous Answers:** Mitigated by 'Maybe' applying soft 0.6x multipliers.
- **Redundant Questions:** Mitigated by injecting full history into every prompt.

---

## 11. Evaluation Scorecard
- **Accuracy of Guess:** ≥ 80% correct identification rate.
- **Question Intelligence:** Avg candidate pool reduction ≥ 40% per question.
- **AI Reasoning Quality:** Zero hardcoded if/else; full LLM + probability engine.
- **User Experience:** ≤ 1.5s latency; mobile-first; intuitive flow.
