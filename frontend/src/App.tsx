import { Navigate, Route, Routes } from "react-router-dom";
import { ScenarioLabView } from "@/views/ScenarioLabView";
import { ScenarioIndexView } from "@/views/ScenarioIndexView";
import { WikiEditorView } from "@/views/WikiEditorView";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<ScenarioIndexView />} />
      <Route path="/scenarios" element={<ScenarioLabView />} />
      <Route path="/editor/:pageId" element={<WikiEditorView mode="comments" />} />
      <Route path="/comments" element={<WikiEditorView mode="comments" />} />
      <Route path="/comments-empty" element={<WikiEditorView mode="comments-empty" />} />
      <Route path="/comments-loading" element={<WikiEditorView mode="comments-loading" />} />
      <Route path="/comments-error" element={<WikiEditorView mode="comments-error" />} />
      <Route path="/backlinks" element={<WikiEditorView mode="backlinks" />} />
      <Route path="/backlinks-empty" element={<WikiEditorView mode="backlinks-empty" />} />
      <Route path="/backlinks-loading" element={<WikiEditorView mode="backlinks-loading" />} />
      <Route path="/history" element={<WikiEditorView mode="history" />} />
      <Route path="/history-modal" element={<WikiEditorView mode="history-modal" />} />
      <Route path="/comment-access" element={<WikiEditorView mode="comment-access" />} />
      <Route path="/offline" element={<WikiEditorView mode="offline" />} />
      <Route path="/draft-recovery" element={<WikiEditorView mode="draft-recovery" />} />
      <Route path="/draft-conflict" element={<WikiEditorView mode="draft-conflict" />} />
      <Route path="/reconnecting" element={<WikiEditorView mode="reconnecting" />} />
      <Route path="/sync-error" element={<WikiEditorView mode="sync-error" />} />
      <Route path="/table-deleted" element={<WikiEditorView mode="table-deleted" />} />
      <Route path="/table-no-access" element={<WikiEditorView mode="table-no-access" />} />
      <Route path="/mention-broken" element={<WikiEditorView mode="mention-broken" />} />
      <Route path="/collaboration" element={<WikiEditorView mode="collaboration" />} />
      <Route path="/image-upload" element={<WikiEditorView mode="image-upload" />} />
      <Route path="/image-uploading" element={<WikiEditorView mode="image-uploading" />} />
      <Route path="/image-upload-error" element={<WikiEditorView mode="image-upload-error" />} />
      <Route path="/image-upload-success" element={<WikiEditorView mode="image-upload-success" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
