import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildCollaborationUrl,
  createCollaborator,
  getCurrentCollaborator,
  type CollaborationCursorMessage,
  type CollaborationMessage,
  type CollaborationSocketStatus,
  type CollaborationUpdateMessage,
} from "@/api/wikiCollaboration";
import type { Collaborator } from "@/types/wiki";

interface UseWikiCollaborationOptions {
  pageId?: string;
  contentJson: string;
  enabled: boolean;
  onRemoteContent: (contentJson: string) => void;
}

interface WikiCollaborationResource {
  collaborators: Collaborator[];
  remoteCollaborators: Collaborator[];
  socketStatus: CollaborationSocketStatus;
  publishCursor: (cursor?: number) => void;
}

export function useWikiCollaboration({
  pageId,
  contentJson,
  enabled,
  onRemoteContent,
}: UseWikiCollaborationOptions): WikiCollaborationResource {
  const currentCollaborator = useMemo(() => getCurrentCollaborator(), []);
  const [socketStatus, setSocketStatus] = useState<CollaborationSocketStatus>("idle");
  const [remoteCollaborators, setRemoteCollaborators] = useState<Collaborator[]>([]);
  const socketRef = useRef<WebSocket | null>(null);
  const onRemoteContentRef = useRef(onRemoteContent);
  const contentJsonRef = useRef(contentJson);
  const lastSentContentRef = useRef("");
  const staleCollaboratorTimerRef = useRef<number | null>(null);
  const sendTimerRef = useRef<number | null>(null);
  const collaboratorTouchMapRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    onRemoteContentRef.current = onRemoteContent;
  }, [onRemoteContent]);

  useEffect(() => {
    contentJsonRef.current = contentJson;
  }, [contentJson]);

  useEffect(() => {
    if (!enabled || !pageId || pageId === "draft-page") {
      setSocketStatus("idle");
      setRemoteCollaborators([]);
      return;
    }

    const socket = new WebSocket(buildCollaborationUrl(pageId));
    socketRef.current = socket;
    setSocketStatus("connecting");

    socket.onopen = () => {
      setSocketStatus("connected");
      publishCursorMessage(socket);
    };

    socket.onmessage = (event) => {
      if (socketRef.current !== socket) {
        return;
      }

      try {
        const message = JSON.parse(event.data as string) as CollaborationMessage;

        if (message.type === "init" && typeof message.content === "string") {
          const localContent = contentJsonRef.current;
          if (localContent && localContent !== message.content) {
            // Keep local editor state if server init payload is stale.
            lastSentContentRef.current = localContent;
            return;
          }
          lastSentContentRef.current = message.content;
          onRemoteContentRef.current(message.content);
          return;
        }

        if (message.type === "update" && typeof message.update === "string") {
          const updateMessage = message as CollaborationUpdateMessage;
          if (updateMessage.userId === currentCollaborator.id) {
            // Ignore own echoed updates from websocket to prevent local content ping-pong.
            lastSentContentRef.current = updateMessage.update;
            return;
          }
          if (updateMessage.userId && updateMessage.userName) {
            touchCollaborator(updateMessage.userId, updateMessage.userName, updateMessage.color);
          }
          lastSentContentRef.current = message.update;
          onRemoteContentRef.current(message.update);
          return;
        }

        if (message.type === "cursor") {
          const cursorMessage = message as CollaborationCursorMessage;
          touchCollaborator(cursorMessage.userId, cursorMessage.userName, cursorMessage.color);
        }
      } catch {
        setSocketStatus("error");
      }
    };

    socket.onerror = () => {
      setSocketStatus("error");
    };

    socket.onclose = () => {
      setSocketStatus((current) => (current === "error" ? "error" : "idle"));
      setRemoteCollaborators([]);
    };

    return () => {
      if (staleCollaboratorTimerRef.current) {
        window.clearTimeout(staleCollaboratorTimerRef.current);
      }
      if (sendTimerRef.current) {
        window.clearTimeout(sendTimerRef.current);
      }
      collaboratorTouchMapRef.current.clear();
      socket.close();
      socketRef.current = null;
    };
  }, [currentCollaborator, enabled, pageId]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN || !enabled) {
      return;
    }

    if (contentJson === lastSentContentRef.current) {
      return;
    }

    if (sendTimerRef.current) {
      window.clearTimeout(sendTimerRef.current);
    }

    sendTimerRef.current = window.setTimeout(() => {
      const payload = {
        type: "update",
        update: contentJson,
        userId: currentCollaborator.id,
        userName: currentCollaborator.name,
        initials: currentCollaborator.initials,
        color: currentCollaborator.color,
      } satisfies CollaborationUpdateMessage;

      socket.send(JSON.stringify(payload));
      lastSentContentRef.current = contentJson;
    }, 350);
  }, [contentJson, currentCollaborator, enabled]);

  function publishCursor(cursor?: number) {
    const socket = socketRef.current;
    publishCursorMessage(socket, cursor);
  }

  function publishCursorMessage(socket: WebSocket | null, cursor?: number) {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return;
    }

    const payload: CollaborationCursorMessage = {
      type: "cursor",
      userId: currentCollaborator.id,
      userName: currentCollaborator.name,
      initials: currentCollaborator.initials,
      color: currentCollaborator.color,
      cursor,
    };

    socket.send(JSON.stringify(payload));
  }

  function touchCollaborator(userId: string, userName: string, color?: string) {
    if (!userId || userId === currentCollaborator.id) {
      return;
    }

    collaboratorTouchMapRef.current.set(userId, Date.now());

    setRemoteCollaborators((current) => {
      const next = current.filter((item) => item.id !== userId);
      next.unshift(createCollaborator(userId, userName, color));
      return next.slice(0, 4);
    });

    if (staleCollaboratorTimerRef.current) {
      window.clearTimeout(staleCollaboratorTimerRef.current);
    }

    staleCollaboratorTimerRef.current = window.setTimeout(() => {
      const now = Date.now();
      setRemoteCollaborators((current) =>
        current.filter((item) => {
          const touchedAt = collaboratorTouchMapRef.current.get(item.id) ?? 0;
          return now - touchedAt < 15000;
        }),
      );
    }, 16000);
  }

  return {
    collaborators: useMemo(() => [currentCollaborator, ...remoteCollaborators], [currentCollaborator, remoteCollaborators]),
    remoteCollaborators,
    socketStatus,
    publishCursor,
  };
}
