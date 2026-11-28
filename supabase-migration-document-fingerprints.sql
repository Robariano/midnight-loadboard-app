-- My Documents: each saved file's SHA-256 fingerprint, also written on
-- Cardano (label 8420, kind "document") so anyone with the file can prove it
-- existed on that date, unchanged. Run once in the Supabase SQL editor.
alter table driver_documents add column if not exists sha256 text;
create index if not exists driver_documents_sha256_idx on driver_documents (sha256);
