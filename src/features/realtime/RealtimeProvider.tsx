"use client";

import { RealtimeEvent } from "@/src/lib/realtime-events";
import { subscribe } from "diagnostics_channel";
import { refresh } from "next/cache";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type Status = "connecting" | "open" | "closed";
type Handler = (event: RealtimeEvent) => void;

type RealtimeContextValue = {
  status: Status;
  subscribe: (handler: Handler) => () => void;
};

const RealtimeContext = createContext<RealtimeContextValue>({
  status: "closed",
  subscribe: () => () => {},
});

export function useRealTime() {
  return useContext(RealtimeContext);
}

const MAX_BACKOFF_MS = 30_000;
const STALE_AFFTER_MS = 70_000;

export function RealtimeProvider({
  userId,
  children,
}: {
  userId: string | null;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("closed");
  const handlers = useRef(new Set<Handler>());
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const subscribe = useCallback((handler: Handler) => {
    handlers.current.add(handler);
    return () => {
      handlers.current.delete(handler);
    };
  }, []);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimer.current) {
      return;
    }
    refreshTimer.current = setTimeout(() => {
      refreshTimer.current = null;
      router.refresh();
    }, 800);
  }, [router]);

  useEffect(() => {
    if (!userId) {
      return;
    }

    let ws: WebSocket | null = null;
    let attempt = 0;
    let stopped = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let lastSeen = Date.now();

    const scheduleReconnect = () => {
      if (stopped) {
        return;
      }

      const delay =
        Math.min(MAX_BACKOFF_MS, 1000 * 2 ** attempt) *
        (0.5 + Math.random() / 2);

      attempt += 1;
      retryTimer = setTimeout(() => void connect(), delay);
    };

    const connect = async () => {
      if (stopped) {
        return;
      }

      try {
        const response = await fetch("/api/realtime/token", {
          method: "POST",
        });

        if (response.status === 401) {
          stopped = true;
          setStatus("closed");
          return;
        }

        if (response.status === 503) {
          stopped = true;
          setStatus("closed");
          return;
        }
        if (!response.ok) throw new Error(`token ${response.status}`);

        const { token, url } = (await response.json()) as {
          token: string;
          url: string;
        };
        ws = new WebSocket(`${url}?token=${encodeURIComponent(token)}`);
      } catch {
        setStatus("closed");
        scheduleReconnect();
        return;
      }

      ws.onopen = () => {
        attempt = 0;
        lastSeen = Date.now();
        setStatus("open");
      };

      ws.onmessage = (message) => {
        lastSeen = Date.now();
        let event: RealtimeEvent | { type: "ping" } | { type: "ready" };

        try {
          event = JSON.parse(message.data as string);
        } catch {
          return;
        }

        if (event.type === "ping" || event.type === "ready") return;

        if (event.type === "disconnect") {
          stopped = true;
          ws?.close();
          return;
        }

        for (const handler of handlers.current) {
          handler(event);
        }

        if (event.type === "message.created") {
          scheduleRefresh();
        }
      };
      ws.onclose = () => {
        setStatus("closed");
        scheduleReconnect();
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    const staleCheck = setInterval(() => {
      if (
        ws &&
        ws.readyState === WebSocket.OPEN &&
        Date.now() - lastSeen > STALE_AFFTER_MS
      ) {
        ws.close();
      }
    }, 10_000);

    void connect();

    return () => {
      stopped = true;
      if (retryTimer) clearTimeout(retryTimer);
      clearInterval(staleCheck);
      ws?.close();
      setStatus("closed");
    };
  }, [userId, scheduleRefresh]);

  const value = useMemo(()=>({status,subscribe}),[status,subscribe])

    return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}
