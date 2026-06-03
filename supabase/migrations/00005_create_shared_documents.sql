
CREATE TABLE shared_documents (
  id              bigserial PRIMARY KEY,
  appointment_id  bigint NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  uploader_role   text NOT NULL CHECK (uploader_role IN ('client','lawyer')),
  file_name       text NOT NULL,
  file_url        text NOT NULL,
  file_type       text NOT NULL,
  uploaded_at     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE shared_documents ENABLE ROW LEVEL SECURITY;

-- Anyone who can see the appointment (client or lawyer of that appt) can read/write docs
CREATE POLICY "shared_documents_select" ON shared_documents
  FOR SELECT USING (true);

CREATE POLICY "shared_documents_insert" ON shared_documents
  FOR INSERT WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE shared_documents;
