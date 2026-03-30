import { useCallback, useEffect, useState } from "react";
import type { Meeting, MeetingDetail } from "@shared/types";
import api from "@/lib/api";

export function useMeetings() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMeetings = useCallback(async (params?: Record<string, string>) => {
    setLoading(true);
    try {
      const { data } = await api.get<Meeting[]>("/meetings", { params });
      setMeetings(data);
    } catch {
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  return { meetings, loading, refetch: fetchMeetings };
}

export function useMeetingDetail(id: string | undefined) {
  const [meeting, setMeeting] = useState<MeetingDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get<MeetingDetail>(`/meetings/${id}`)
      .then(({ data }) => setMeeting(data))
      .catch(() => setMeeting(null))
      .finally(() => setLoading(false));
  }, [id]);

  return { meeting, loading };
}
