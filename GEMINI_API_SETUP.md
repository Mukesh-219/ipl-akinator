# Gemini API Integration Guide

## Current Issue
The application is currently using a **mock question system** as a fallback because the Gemini API models are not available or the API key doesn't have access to them.

## Steps to Get Real Gemini API Working

### 1. Verify Your Gemini API Key
```bash
# Check your current API key
echo %VITE_GEMINI_API_KEY%  # Windows
echo $VITE_GEMINI_API_KEY   # Linux/Mac
```

### 2. Test the API Key
Visit this URL in your browser (replace YOUR_API_KEY):
```
https://generativelanguage.googleapis.com/v1/models?key=YOUR_API_KEY
```

You should see a JSON response listing available models like:
- `models/gemini-1.5-pro`
- `models/gemini-1.5-flash`
- `models/gemini-pro-vision`

### 3. Get a New API Key (if needed)
1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Click "Get API Key" → "Create API key in new project"
3. Copy the generated API key
4. Update `.env` file in your project:
   ```
   VITE_GEMINI_API_KEY=your_new_api_key_here
   ```

### 4. Choose the Right Model
Common options and their capabilities:

| Model | Cost | Speed | Context | Best For |
|-------|------|-------|---------|----------|
| `gemini-1.5-flash` | Low | Very Fast | 1M tokens | Real-time questions |
| `gemini-1.5-pro` | Medium | Fast | 2M tokens | Complex reasoning |
| `gemini-pro` | Low | Medium | 30K tokens | Older, more stable |
| `gemini-pro-vision` | Low | Medium | Images + text | Vision tasks |

**Recommended for this project**: `gemini-1.5-flash`

### 5. Update the gemini.js File
Currently, the code has fallback to mock. Remove the mock fallback once API is working:

**File**: `src/services/gemini.js`

Current (with mock fallback):
```javascript
export async function askGemini(systemPrompt, userPrompt) {
  if (!GEMINI_API_KEY) {
    // Use mock for demo
    return mockQuestion;
  }
  // Try API...
  // Falls back to mock on error
}
```

Change to (strict API):
```javascript
export async function askGemini(systemPrompt, userPrompt) {
  if (!GEMINI_API_KEY) {
    throw new Error('VITE_GEMINI_API_KEY not configured in .env');
  }
  // Strict API call, no mock fallback
  const res = await fetch(...);
  // Handle errors appropriately
}
```

### 6. Model-Specific Configuration

#### For `gemini-1.5-flash` (Recommended)
```javascript
const API_URL = `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

const requestBody = {
  contents: [{
    parts: [{ text: systemPrompt + '\n\n' + userPrompt }]
  }],
  generationConfig: {
    temperature: 0.7,
    maxOutputTokens: 1024,
    topP: 0.95,
  }
};
```

#### For `gemini-pro` (Stable fallback)
```javascript
const API_URL = `https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`;
```

### 7. Test the Integration
1. Update `.env` with your API key
2. Update `src/services/gemini.js` to use the real API
3. Restart the dev server: `npm run dev`
4. Click "I'm Ready!" to test
5. Check browser console for errors

### 8. Troubleshooting Common Errors

#### 404 - Model Not Found
```
Error: "models/gemini-X is not found for API version Y"
```
**Solution**: Model not available. Try:
- Using `gemini-pro` instead
- Using `/v1/` endpoint instead of `/v1beta/`
- Creating new API key

#### 400 - Invalid Request Format
```
Error: "Invalid JSON payload received"
```
**Solution**: Parameter names are wrong:
- Use `contents` not `content`
- Use `generationConfig` not `generation_config`
- Check API version (v1 vs v1beta have different formats)

#### 429 - Rate Limited
```
Error: "Resource has been exhausted"
```
**Solution**:
- Implement exponential backoff
- Reduce temperature for consistency
- Cache responses when possible

#### 401 - Unauthorized
```
Error: "Invalid API key"
```
**Solution**:
- Verify `.env` file has correct key
- Restart dev server after changing `.env`
- Check API key hasn't been revoked

### 9. Optimize Response Parsing
Make sure to handle various response formats:

```javascript
const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

// Try to extract JSON if response contains extra text
let parsedResponse;
try {
  parsedResponse = JSON.parse(text);
} catch {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    parsedResponse = JSON.parse(jsonMatch[0]);
  }
}

// Validate response has required fields
if (!parsedResponse.type || !parsedResponse.text) {
  throw new Error('Invalid response format from Gemini');
}
```

### 10. Cost Optimization
To keep API costs low:
- Use `gemini-1.5-flash` for speed and cost
- Reduce `maxOutputTokens` to what's needed (~200-300 for questions)
- Cache frequently asked questions
- Implement request throttling on frontend

---

## System Prompt Optimization

The current system prompt is good but can be enhanced:

```javascript
const SYSTEM_PROMPT = `You are an IPL cricket Akinator. Your job is to guess which IPL player the user is thinking of by asking smart, entropy-minimizing yes/no questions.

[Database attributes...]

Rules:
1. Ask ONE clear yes/no question at a time
2. Each question should maximally split the remaining candidates
3. NEVER repeat a question already asked
4. Base questions ONLY on the attributes above
5. When confident (few candidates left), guess the player

Respond ONLY in valid JSON format (no markdown, no extra text):
{
  "type": "question" or "guess",
  "text": "your question text here",
  "reasoning": "why this question/guess",
  "attribute_targeted": "attribute_name"
}`;
```

---

## Performance Tips

1. **Batch Questions**: Generate multiple questions at once and cycle through them
2. **Lazy Load Players**: Only load relevant subset during game
3. **Cache Responses**: Save frequently asked questions
4. **Connection Pooling**: Reuse HTTP connections for multiple requests

---

## Alternative APIs (Backup Options)

If Gemini doesn't work, consider:
- **OpenAI GPT-4**: More reliable, better quality
- **Claude (Anthropic)**: Excellent reasoning
- **Mistral API**: Cost-effective
- **Local LLM**: Run Ollama or LLaMA locally

---

**Status**: Ready for production Gemini API integration
**Fallback**: Mock system always available for demo/testing
