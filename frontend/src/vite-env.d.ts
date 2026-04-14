/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_WS_BASE_URL?: string;
  readonly VITE_DEFAULT_PAGE_ID?: string;
  readonly VITE_WIKI_USER_ID?: string;
  readonly VITE_WIKI_USER_NAME?: string;
  readonly VITE_TABLES_SPACE_ID?: string;
  readonly VITE_TABLES_AUTH_TOKEN?: string;
  readonly VITE_TABLES_DEFAULT_VIEW_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
