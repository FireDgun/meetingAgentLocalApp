import json

import anthropic

from app.config import settings

SYSTEM_PROMPT = """You are a meeting analysis AI. Analyze the transcript and return ONLY a JSON object, no markdown, no explanation:
{
  "summary": "3-4 paragraph summary in Hebrew",
  "key_topics": ["topic1", "topic2"],
  "action_items": ["item1", "item2"],
  "questions": [{"text": "...", "speaker": "...", "time": 0.0}],
  "keywords": [{"word": "...", "weight": 1.0, "speaker": "..."}],
  "sentiment_timeline": [{"time": 0.0, "speaker": "...", "score": 0.0, "emotion": "happy"}],
  "speaker_stats": {
    "Speaker 1": {
      "talk_time_seconds": 0,
      "talk_time_percent": 0,
      "traits": ["trait1"],
      "dominant_emotion": "happy",
      "emotions": {"happy": 0.0, "clear": 0.0, "uncertain": 0.0, "hopeful": 0.0, "helpful": 0.0, "agreement": 0.0, "appreciative": 0.0, "satisfied": 0.0, "comfort": 0.0}
    }
  },
  "sales_intelligence": {
    "sales_person_control": "...",
    "price_response": "...",
    "sales_techniques": "...",
    "sales_size": "...",
    "sale_product": "...",
    "trust_sentences": "...",
    "key_client_questions": "...",
    "needs": "...",
    "action_items": "...",
    "missed_opportunities": "...",
    "objections": "..."
  }
}"""


async def analyze_transcript(full_text: str) -> dict:
    """Send transcript to Claude for analysis."""
    client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)

    message = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=8192,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": f"Analyze this meeting transcript:\n\n{full_text}"}],
    )

    response_text = message.content[0].text
    # Strip any markdown fencing if present
    if response_text.startswith("```"):
        response_text = response_text.split("\n", 1)[1]
        if response_text.endswith("```"):
            response_text = response_text[:-3]

    return json.loads(response_text)
