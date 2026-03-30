from pydantic import BaseModel


class SentimentPoint(BaseModel):
    time: float
    speaker: str
    score: float
    emotion: str


class QuestionItem(BaseModel):
    text: str
    speaker: str
    time: float


class KeywordItem(BaseModel):
    word: str
    weight: float
    speaker: str


class SpeakerEmotions(BaseModel):
    happy: float = 0.0
    clear: float = 0.0
    uncertain: float = 0.0
    hopeful: float = 0.0
    helpful: float = 0.0
    agreement: float = 0.0
    appreciative: float = 0.0
    satisfied: float = 0.0
    comfort: float = 0.0


class SpeakerStat(BaseModel):
    talk_time_seconds: int = 0
    talk_time_percent: float = 0.0
    traits: list[str] = []
    dominant_emotion: str = ""
    emotions: SpeakerEmotions = SpeakerEmotions()


class ActionItem(BaseModel):
    text: str
    assignee: str | None = None
    deadline: str | None = None


class Decision(BaseModel):
    text: str
    context: str | None = None
    participants: list[str] = []


class FollowUp(BaseModel):
    text: str
    owner: str | None = None
    priority: str = "medium"


class FullAnalysis(BaseModel):
    summary: str
    meeting_type: str = "general"
    key_topics: list[str]
    action_items: list[ActionItem]
    decisions: list[Decision] = []
    follow_ups: list[FollowUp] = []
    questions: list[QuestionItem]
    keywords: list[KeywordItem]
    sentiment_timeline: list[SentimentPoint]
    speaker_stats: dict[str, SpeakerStat]
