CREATE TABLE IF NOT EXISTS page_draft (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    page_id UUID NOT NULL REFERENCES wiki_page(id) ON DELETE CASCADE,
    label VARCHAR(120) NOT NULL,
    title_snapshot VARCHAR(255) NOT NULL,
    content_json TEXT NOT NULL,
    created_by VARCHAR(64),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_page_draft_page ON page_draft(page_id);
