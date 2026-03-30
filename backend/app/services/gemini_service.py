import json
import logging
import time

import google.generativeai as genai

from app.config import settings

logger = logging.getLogger(__name__)

# Configure Gemini
genai.configure(api_key=settings.GEMINI_API_KEY)

TRANSCRIPTION_PROMPT = """Transcribe this audio accurately.
The audio may contain Hebrew, English, or a mix.
Return ONLY a JSON object with this exact format, no markdown, no explanation:
{
  "full_text": "the complete transcription text",
  "segments": [
    {"start": 0.0, "end": 5.0, "text": "segment text", "speaker_label": "Speaker 1"}
  ]
}
Important:
- Identify different speakers and label them (Speaker 1, Speaker 2, etc.)
- Provide approximate timestamps for each segment
- Keep the original language (don't translate)"""

ANALYSIS_PROMPT = """You are a meeting analysis AI. Analyze this meeting recording (video + audio).
Pay attention to both what is said AND what is shown on screen (presentations, shared screens, documents, etc.)

Return ONLY a JSON object, no markdown, no explanation:
{
  "meeting_type": "one of: standup, brainstorm, one_on_one, client_call, team_sync, interview, presentation, training, retrospective, planning, general",
  "summary": "3-4 paragraph comprehensive summary. Write in the same language as the meeting (if Hebrew, write in Hebrew; if English, write in English).",
  "key_topics": ["topic1", "topic2"],
  "action_items": [
    {"text": "description of action item", "assignee": "person responsible or null", "deadline": "mentioned deadline or null"}
  ],
  "decisions": [
    {"text": "what was decided", "context": "brief context for why", "participants": ["who was involved"]}
  ],
  "follow_ups": [
    {"text": "what needs to be followed up on", "owner": "who should follow up or null", "priority": "high/medium/low"}
  ],
  "questions": [{"text": "...", "speaker": "...", "time": 0.0, "answered": true}],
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
  }
}

Important guidelines:
- Detect the meeting type automatically based on content and structure
- Write the summary in the SAME language as the meeting
- Action items should include assignees when mentioned
- Decisions should capture what was agreed upon
- Follow-ups are items that need future attention but aren't immediate action items
- Questions should note whether they were answered during the meeting
- Be thorough but concise"""


def _upload_file(file_path: str, mime_type: str) -> genai.types.File:
    """Upload file to Gemini Files API and wait until it's ready."""
    logger.info(f"[Gemini] Uploading file: {file_path} ({mime_type})")
    uploaded = genai.upload_file(file_path, mime_type=mime_type)

    # Wait for file to be processed
    while uploaded.state.name == "PROCESSING":
        logger.debug("[Gemini] File processing... waiting 5s")
        time.sleep(5)
        uploaded = genai.get_file(uploaded.name)

    if uploaded.state.name == "FAILED":
        raise RuntimeError(f"Gemini file processing failed: {uploaded.state}")

    logger.info(f"[Gemini] File ready: {uploaded.name}")
    return uploaded


async def transcribe_audio(file_path: str) -> dict:
    """Transcribe audio/video using Gemini."""
    # Determine mime type
    if file_path.endswith(".mp4"):
        mime_type = "video/mp4"
    elif file_path.endswith(".mp3"):
        mime_type = "audio/mpeg"
    elif file_path.endswith(".wav"):
        mime_type = "audio/wav"
    else:
        mime_type = "audio/mpeg"

    uploaded_file = _upload_file(file_path, mime_type)

    try:
        model = genai.GenerativeModel("gemini-2.0-flash")
        response = model.generate_content(
            [uploaded_file, TRANSCRIPTION_PROMPT],
            generation_config=genai.GenerationConfig(
                temperature=0.1,
                max_output_tokens=8192,
            ),
        )

        response_text = response.text.strip()
        # Strip markdown fencing if present
        if response_text.startswith("```"):
            response_text = response_text.split("\n", 1)[1]
            if response_text.endswith("```"):
                response_text = response_text[:-3].strip()

        result = json.loads(response_text)
        logger.info(f"[Gemini] Transcription done: {len(result.get('full_text', ''))} chars")
        return result

    finally:
        # Clean up uploaded file
        try:
            genai.delete_file(uploaded_file.name)
        except Exception:
            pass


async def analyze_video(file_path: str, transcript_text: str) -> dict:
    """Analyze meeting video (visual + audio) using Gemini."""
    # Determine mime type
    if file_path.endswith(".mp4"):
        mime_type = "video/mp4"
    elif file_path.endswith(".mp3"):
        mime_type = "audio/mpeg"
    else:
        mime_type = "video/mp4"

    uploaded_file = _upload_file(file_path, mime_type)

    try:
        model = genai.GenerativeModel("gemini-2.0-flash")

        prompt = ANALYSIS_PROMPT
        if transcript_text:
            prompt += f"\n\nHere is the transcript for reference:\n{transcript_text}"

        response = model.generate_content(
            [uploaded_file, prompt],
            generation_config=genai.GenerationConfig(
                temperature=0.3,
                max_output_tokens=8192,
            ),
        )

        response_text = response.text.strip()
        # Strip markdown fencing if present
        if response_text.startswith("```"):
            response_text = response_text.split("\n", 1)[1]
            if response_text.endswith("```"):
                response_text = response_text[:-3].strip()

        result = json.loads(response_text)
        logger.info("[Gemini] Video analysis done")
        return result

    finally:
        # Clean up uploaded file
        try:
            genai.delete_file(uploaded_file.name)
        except Exception:
            pass
