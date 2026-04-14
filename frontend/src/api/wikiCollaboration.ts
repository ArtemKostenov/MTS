import type { Collaborator } from "@/types/wiki";

export type CollaborationSocketStatus = "idle" | "connecting" | "connected" | "error";

export interface CollaborationInitMessage {
  type: "init";
  content: string;
}

export interface CollaborationUpdateMessage {
  type: "update";
  update: string;
  userId?: string;
  userName?: string;
  initials?: string;
  color?: string;
}

export interface CollaborationCursorMessage {
  type: "cursor";
  userId: string;
  userName: string;
  initials: string;
  color: string;
  cursor?: number;
}

export type CollaborationMessage = CollaborationInitMessage | CollaborationUpdateMessage | CollaborationCursorMessage;

const collaborationBaseUrl = (import.meta.env.VITE_WS_BASE_URL as string | undefined)?.trim();
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || "http://localhost:8080/api";
const currentUserId = (import.meta.env.VITE_WIKI_USER_ID as string | undefined)?.trim() || "demo-user";
const currentUserName = (import.meta.env.VITE_WIKI_USER_NAME as string | undefined)?.trim() || "Demo User";

const collaboratorPalette = ["#7C5CFF", "#14B8A6", "#F97316", "#EC4899", "#0EA5E9", "#22C55E"];

const COLLAB_TAB_SESSION_KEY = "wikilive:collabTabId";

/** Уникален для каждой вкладки (sessionStorage), чтобы несколько вкладок с одним VITE_WIKI_USER_ID не отбрасывали чужие правки как «свои». */
function getOrCreateTabSessionId(): string {
  if (typeof window === "undefined") {
    return "server";
  }
  let id = sessionStorage.getItem(COLLAB_TAB_SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(COLLAB_TAB_SESSION_KEY, id);
  }
  return id;
}

function toWsBaseUrl() {
  const source = collaborationBaseUrl || apiBaseUrl;

  if (source.startsWith("https://")) {
    return source.replace("https://", "wss://").replace(/\/api\/?$/, "");
  }

  if (source.startsWith("http://")) {
    return source.replace("http://", "ws://").replace(/\/api\/?$/, "");
  }

  return source.replace(/\/api\/?$/, "");
}

export function buildCollaborationUrl(pageId: string) {
  return `${toWsBaseUrl()}/api/wiki/collab/${pageId}`;
}

function createInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function pickColor(seed: string) {
  const index = Array.from(seed).reduce((acc, char) => acc + char.charCodeAt(0), 0) % collaboratorPalette.length;
  return collaboratorPalette[index];
}

export function createCollaborator(userId: string, userName: string, color?: string): Collaborator {
  return {
    id: userId,
    name: userName,
    initials: createInitials(userName) || "WL",
    color: color || pickColor(userId),
  };
}

export function getCurrentCollaborator() {
  const tabId = getOrCreateTabSessionId();
  return createCollaborator(`${currentUserId}:${tabId}`, currentUserName);
}
