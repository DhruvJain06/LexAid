
-- Create voice-tmp storage bucket for Whisper fallback audio uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'voice-tmp',
  'voice-tmp',
  true,
  10485760,  -- 10 MB
  ARRAY['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/flac']
);

-- Allow anyone to upload (the client uploads the audio blob)
CREATE POLICY "Allow public uploads to voice-tmp"
ON storage.objects FOR INSERT
TO public
WITH CHECK (bucket_id = 'voice-tmp');

-- Allow anyone to read (the edge function reads the public URL)
CREATE POLICY "Allow public reads from voice-tmp"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'voice-tmp');

-- Allow anyone to delete (cleanup after transcription)
CREATE POLICY "Allow public deletes from voice-tmp"
ON storage.objects FOR DELETE
TO public
USING (bucket_id = 'voice-tmp');
