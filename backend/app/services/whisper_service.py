import os

from app.config import settings


async def transcribe_audio(file_path: str, language: str = "he") -> dict:
    """
    Transcribe audio using OpenAI Whisper.
    Returns: { full_text, segments: [{start, end, text, speaker_label}] }
    """
    import whisper

    model = whisper.load_model("base")
    result = model.transcribe(file_path, language=language)

    segments = []
    for seg in result.get("segments", []):
        segments.append({
            "start": seg["start"],
            "end": seg["end"],
            "text": seg["text"].strip(),
            "speaker_label": None,
        })

    full_text = result.get("text", "")

    # Optional speaker diarization with pyannote
    if settings.HF_TOKEN:
        try:
            segments = await _add_speaker_labels(file_path, segments)
        except Exception:
            pass  # Diarization is optional

    return {"full_text": full_text, "segments": segments}


async def _add_speaker_labels(file_path: str, segments: list) -> list:
    """Add speaker labels using pyannote.audio."""
    from pyannote.audio import Pipeline

    pipeline = Pipeline.from_pretrained(
        "pyannote/speaker-diarization-3.1",
        use_auth_token=settings.HF_TOKEN,
    )
    diarization = pipeline(file_path)

    for seg in segments:
        mid_time = (seg["start"] + seg["end"]) / 2
        for turn, _, speaker in diarization.itertracks(yield_label=True):
            if turn.start <= mid_time <= turn.end:
                seg["speaker_label"] = speaker
                break

    return segments
