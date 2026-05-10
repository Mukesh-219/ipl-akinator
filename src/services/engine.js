import { players } from '../data/players.js';
import { askGemini } from './gemini.js';

const SYSTEM_PROMPT = `You are an IPL cricket Akinator. Your job is to guess which IPL player the user is thinking of by asking smart, entropy-minimizing yes/no questions.

You have access to a database of IPL players with these attributes:
- nationality (Indian/Overseas)
- role (Batsman/Bowler/All-rounder/WK)
- batting_style (Right-hand/Left-hand)
- bowling_style (various types or null)
- franchises (teams played for: CSK, MI, RCB, KKR, DC, DD, SRH, RR, PBKS, GT, LSG, RPS, KTK)
- is_active (currently playing or retired)
- has_captained (ever captained an IPL team)
- awards: orange_cap, purple_cap, title_winner
- batting_position (Opener/Top-order/Middle-order/Finisher/Lower-order)

Rules:
1. Ask ONE clear yes/no question at a time
2. Each question should maximally split the remaining candidates
3. NEVER repeat a question already asked
4. Base questions ONLY on the attributes above
5. When confident (few candidates left), guess the player

Respond in this exact JSON format:
{
  "type": "question" or "guess",
  "text": "your question text" or "player name if guessing",
  "reasoning": "brief explanation of why this question/guess",
  "attribute_targeted": "which attribute this question targets"
}`;

function buildUserPrompt(qaHistory, candidatePool) {
  const topCandidates = candidatePool
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map(c => `${c.player.name} (${(c.score * 100).toFixed(1)}%)`);

  const historyText = qaHistory.length > 0
    ? qaHistory.map((qa, i) => `Q${i + 1}: "${qa.question}" → ${qa.answer}`).join('\n')
    : 'No questions asked yet.';

  return `GAME STATE:
- Remaining candidates: ${candidatePool.length}
- Questions asked: ${qaHistory.length}/8
- Top candidates: ${topCandidates.join(', ')}

Q&A HISTORY:
${historyText}

${candidatePool.length <= 3 || qaHistory.length >= 7
    ? 'You have very few candidates or questions left. Make your best guess now!'
    : 'Ask the next most informative question to narrow down candidates. Do NOT repeat any previous questions.'}`;
}

export function initPool() {
  return players.map(p => ({ player: p, score: 1.0 / players.length }));
}

export function updateScores(pool, question, answer, attribute) {
  const updated = pool.map(entry => {
    let multiplier = 1.0;
    const p = entry.player;
    const attr = attribute?.toLowerCase() || '';

    // Apply multipliers based on which attribute the question targeted
    if (attr.includes('nation')) {
      const isIndian = p.nationality === 'Indian';
      if (answer === 'yes' && question.toLowerCase().includes('indian')) multiplier = isIndian ? 1.8 : 0.2;
      else if (answer === 'no' && question.toLowerCase().includes('indian')) multiplier = isIndian ? 0.2 : 1.8;
    }
    if (attr.includes('role') || attr.includes('bats') || attr.includes('bowl') || attr.includes('all-rounder') || attr.includes('keeper') || attr.includes('wicket')) {
      const q = question.toLowerCase();
      const roles = { batsman: 'Batsman', bowler: 'Bowler', 'all-rounder': 'All-rounder', 'all rounder': 'All-rounder', 'wicket': 'WK', 'keeper': 'WK', 'wk': 'WK' };
      for (const [key, val] of Object.entries(roles)) {
        if (q.includes(key)) {
          const matches = p.role === val;
          if (answer === 'yes') multiplier = matches ? 1.8 : 0.2;
          else if (answer === 'no') multiplier = matches ? 0.2 : 1.8;
          break;
        }
      }
    }
    if (attr.includes('batting_style') || attr.includes('left') || attr.includes('right')) {
      const isLeftHand = p.batting_style === 'Left-hand';
      const q = question.toLowerCase();
      if (q.includes('left')) {
        if (answer === 'yes') multiplier = isLeftHand ? 1.8 : 0.2;
        else if (answer === 'no') multiplier = isLeftHand ? 0.2 : 1.8;
      } else if (q.includes('right')) {
        if (answer === 'yes') multiplier = isLeftHand ? 0.2 : 1.8;
        else if (answer === 'no') multiplier = isLeftHand ? 1.8 : 0.2;
      }
    }
    if (attr.includes('franchise') || attr.includes('team')) {
      const q = question.toLowerCase();
      const teams = ['csk', 'mi', 'rcb', 'kkr', 'dc', 'dd', 'srh', 'rr', 'pbks', 'gt', 'lsg', 'rps'];
      const fullNames = { 'chennai': 'CSK', 'mumbai': 'MI', 'bangalore': 'RCB', 'bengaluru': 'RCB', 'kolkata': 'KKR', 'delhi': 'DC', 'hyderabad': 'SRH', 'rajasthan': 'RR', 'punjab': 'PBKS', 'gujarat': 'GT', 'lucknow': 'LSG' };
      let teamFound = null;
      for (const t of teams) { if (q.includes(t.toLowerCase())) { teamFound = t.toUpperCase(); break; } }
      if (!teamFound) { for (const [city, abbr] of Object.entries(fullNames)) { if (q.includes(city)) { teamFound = abbr; break; } } }
      if (teamFound) {
        const played = p.franchises.includes(teamFound) || p.franchises.includes(teamFound === 'DC' ? 'DD' : teamFound);
        if (answer === 'yes') multiplier = played ? 1.8 : 0.2;
        else if (answer === 'no') multiplier = played ? 0.2 : 1.8;
      }
    }
    if (attr.includes('active') || attr.includes('retire')) {
      if (answer === 'yes' && question.toLowerCase().includes('active')) multiplier = p.is_active ? 1.8 : 0.2;
      else if (answer === 'no' && question.toLowerCase().includes('active')) multiplier = p.is_active ? 0.2 : 1.8;
      else if (answer === 'yes' && question.toLowerCase().includes('retire')) multiplier = p.is_active ? 0.2 : 1.8;
      else if (answer === 'no' && question.toLowerCase().includes('retire')) multiplier = p.is_active ? 1.8 : 0.2;
    }
    if (attr.includes('captain')) {
      if (answer === 'yes') multiplier = p.has_captained ? 1.8 : 0.2;
      else if (answer === 'no') multiplier = p.has_captained ? 0.2 : 1.8;
    }
    if (attr.includes('award') || attr.includes('orange') || attr.includes('purple') || attr.includes('title') || attr.includes('trophy') || attr.includes('cap') || attr.includes('winner') || attr.includes('won')) {
      const q = question.toLowerCase();
      let awardKey = null;
      if (q.includes('orange cap') || q.includes('orange_cap')) awardKey = 'orange_cap';
      else if (q.includes('purple cap') || q.includes('purple_cap')) awardKey = 'purple_cap';
      else if (q.includes('title') || q.includes('trophy') || q.includes('won the ipl') || q.includes('ipl winner') || q.includes('champion')) awardKey = 'title_winner';
      if (awardKey) {
        const has = p.awards[awardKey];
        if (answer === 'yes') multiplier = has ? 1.8 : 0.2;
        else if (answer === 'no') multiplier = has ? 0.2 : 1.8;
      }
    }
    if (attr.includes('position') || attr.includes('open') || attr.includes('finish') || attr.includes('middle')) {
      const q = question.toLowerCase();
      const positions = ['opener', 'top-order', 'middle-order', 'finisher', 'lower-order'];
      for (const pos of positions) {
        if (q.includes(pos.replace('-', ' ')) || q.includes(pos)) {
          const matches = p.batting_position.toLowerCase() === pos;
          if (answer === 'yes') multiplier = matches ? 1.8 : 0.2;
          else if (answer === 'no') multiplier = matches ? 0.2 : 1.8;
          break;
        }
      }
    }

    // Soften for "maybe" and "dont_know"
    if (answer === 'maybe') multiplier = 1.0 + (multiplier - 1.0) * 0.3;
    if (answer === 'dont_know') multiplier = 1.0;

    return { ...entry, score: entry.score * multiplier };
  });

  // Normalize
  const total = updated.reduce((sum, e) => sum + e.score, 0);
  return updated.map(e => ({ ...e, score: e.score / total }));
}

export async function getNextQuestion(qaHistory, pool) {
  const prompt = buildUserPrompt(qaHistory, pool);
  const response = await askGemini(SYSTEM_PROMPT, prompt);
  return response;
}

export function getTopCandidate(pool) {
  const sorted = [...pool].sort((a, b) => b.score - a.score);
  return sorted[0];
}

export function shouldGuess(pool, questionCount) {
  const top = getTopCandidate(pool);
  return top.score >= 0.8 || questionCount >= 8;
}
