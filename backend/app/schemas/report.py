from pydantic import BaseModel


class PeriodReportOut(BaseModel):
    period: str
    start_date: str
    end_date: str
    total_meetings: int = 0
    total_duration_seconds: int = 0
    total_hours: float = 0.0
    avg_duration_seconds: float = 0.0
    meetings_by_status: dict[str, int] = {}
    top_topics: list[str] = []
    sentiment_avg: float | None = None
