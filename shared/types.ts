export interface User {
  id: string;
  email: string;
  full_name: string | null;
  company_name: string | null;
  role: string;
  plan_id: string | null;
  created_at: string;
}

export interface Plan {
  id: string;
  name: string;
  max_meetings_per_month: number | null;
  max_hours_per_month: number | null;
  price_monthly: number;
}

export interface Computer {
  id: string;
  user_id: string;
  name: string | null;
  machine_id: string | null;
  last_seen: string | null;
  created_at: string;
}

export interface Meeting {
  id: string;
  user_id: string;
  computer_id: string | null;
  title: string | null;
  recorded_at: string;
  duration_seconds: number | null;
  status: MeetingStatus;
  created_at: string;
}

export type MeetingStatus =
  | "uploaded"
  | "transcribing"
  | "transcribed"
  | "analyzing"
  | "ready"
  | "error";

export interface Transcript {
  id: string;
  full_text: string | null;
  language: string;
  segments: TranscriptSegment[] | null;
  created_at: string;
}

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
  speaker_label: string | null;
}

export type MeetingType =
  | "standup"
  | "brainstorm"
  | "one_on_one"
  | "client_call"
  | "team_sync"
  | "interview"
  | "presentation"
  | "training"
  | "retrospective"
  | "planning"
  | "general";

export interface ActionItem {
  text: string;
  assignee: string | null;
  deadline: string | null;
}

export interface Decision {
  text: string;
  context: string | null;
  participants: string[];
}

export interface FollowUp {
  text: string;
  owner: string | null;
  priority: "high" | "medium" | "low";
}

export interface MeetingAnalysis {
  id: string;
  summary: string | null;
  meeting_type: MeetingType | null;
  key_topics: string[] | null;
  action_items: ActionItem[] | null;
  decisions: Decision[] | null;
  follow_ups: FollowUp[] | null;
  questions: QuestionItem[] | null;
  keywords: KeywordItem[] | null;
  sentiment_timeline: SentimentPoint[] | null;
  speaker_stats: Record<string, SpeakerStat> | null;
  created_at: string;
}

export interface MeetingDetail extends Meeting {
  transcript: Transcript | null;
  analysis: MeetingAnalysis | null;
}

export interface QuestionItem {
  text: string;
  speaker: string;
  time: number;
}

export interface KeywordItem {
  word: string;
  weight: number;
  speaker: string;
}

export interface SentimentPoint {
  time: number;
  speaker: string;
  score: number;
  emotion: string;
}

export interface SpeakerStat {
  talk_time_seconds: number;
  talk_time_percent: number;
  traits: string[];
  dominant_emotion: string;
  emotions: Record<string, number>;
}

export interface PeriodReport {
  period: string;
  start_date: string;
  end_date: string;
  total_meetings: number;
  total_duration_seconds: number;
  total_hours: number;
  avg_duration_seconds: number;
  meetings_by_status: Record<string, number>;
  top_topics: string[];
  sentiment_avg: number | null;
}

export interface CurrentPlan {
  plan: Plan | null;
  meetings_used: number;
  hours_used: number;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}
