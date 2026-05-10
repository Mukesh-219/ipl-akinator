const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

// Mock questions for demo
const mockQuestions = [
  { type: 'question', text: 'Is this player from India?', reasoning: 'To split between Indian and Overseas players', attribute_targeted: 'nationality' },
  { type: 'question', text: 'Is this player a batsman?', reasoning: 'To determine player role', attribute_targeted: 'role' },
  { type: 'question', text: 'Does this player bat left-handed?', reasoning: 'To narrow down by batting style', attribute_targeted: 'batting_style' },
  { type: 'question', text: 'Has this player captained an IPL team?', reasoning: 'To identify captains', attribute_targeted: 'has_captained' },
  { type: 'question', text: 'Is this player currently active in IPL?', reasoning: 'To separate active and retired players', attribute_targeted: 'is_active' },
  { type: 'question', text: 'Has this player won an IPL title?', reasoning: 'To identify title winners', attribute_targeted: 'awards.title_winner' },
  { type: 'question', text: 'Is this player primarily an opener?', reasoning: 'To identify opening batsmen', attribute_targeted: 'batting_position' },
  { type: 'question', text: 'Does this player play for Mumbai Indians?', reasoning: 'To narrow down by franchise', attribute_targeted: 'franchise' },
];

let questionIndex = 0;

export async function askGemini(systemPrompt, userPrompt) {
  if (!GEMINI_API_KEY) {
    // Use mock for demo
    const question = mockQuestions[questionIndex % mockQuestions.length];
    questionIndex++;
    return {
      ...question,
      reasoning: question.reasoning + ` [Mock Demo Question ${questionIndex}]`
    };
  }

  const requestBody = {
    contents: [
      {
        parts: [
          { text: systemPrompt + '\n\n' + userPrompt }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 1024,
    }
  };

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Gemini API error: ${res.status} - ${err}`);
    }

    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty response from Gemini');
    
    try {
      return JSON.parse(text);
    } catch {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) return JSON.parse(jsonMatch[0]);
      throw new Error('Could not parse JSON response from Gemini');
    }
  } catch (error) {
    // Fallback to mock on API error
    console.warn('Gemini API failed, using mock:', error.message);
    const question = mockQuestions[questionIndex % mockQuestions.length];
    questionIndex++;
    return {
      ...question,
      reasoning: question.reasoning + ' [Fallback Mock]'
    };
  }
}
