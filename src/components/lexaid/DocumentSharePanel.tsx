/**
 * DocumentSharePanel
 *
 * Allows client & lawyer to upload documents (PDF / images) that are
 * rendered inline in the browser — no download required.
 *
 * PDFs → <iframe> (browser-native rendering)
 * Images → <img>
 *
 * All uploads go to Supabase Storage bucket "consultation-docs" and
 * are shared in real time with the other party via Supabase Realtime.
 */

import { useEffect, useRef, useState } from 'react';
import {
  getSharedDocuments,
  uploadSharedDocument,
  subscribeToDocuments,
} from '@/lib/lexaid-api';
import type { SharedDocument } from '@/lib/lexaid-api';

interface DocumentSharePanelProps {
  appointmentId: number;
  myRole: 'client' | 'lawyer';
  isEnded: boolean;
}

const ACCEPTED = 'application/pdf,image/jpeg,image/png,image/webp,image/gif';
const MAX_MB   = 10;

function isPdf(doc: SharedDocument) { return doc.file_type === 'application/pdf'; }
function isImg(doc: SharedDocument) { return doc.file_type.startsWith('image/'); }

function FileIcon({ type }: { type: string }) {
  if (type === 'application/pdf') return <span>📄</span>;
  if (type.startsWith('image/'))  return <span>🖼️</span>;
  return <span>📎</span>;
}

export default function DocumentSharePanel({ appointmentId, myRole, isEnded }: DocumentSharePanelProps) {
  const [docs, setDocs]           = useState<SharedDocument[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState('');
  const [activeDoc, setActiveDoc] = useState<SharedDocument | null>(null);
  const fileInputRef              = useRef<HTMLInputElement>(null);

  // Load existing docs
  useEffect(() => {
    if (!appointmentId) return;
    getSharedDocuments(appointmentId).then(setDocs);
    const unsub = subscribeToDocuments(appointmentId, (doc) => {
      setDocs((prev) => prev.some((d) => d.id === doc.id) ? prev : [...prev, doc]);
    });
    return unsub;
  }, [appointmentId]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadErr('');

    if (file.size > MAX_MB * 1024 * 1024) {
      setUploadErr(`File too large — max ${MAX_MB} MB.`);
      return;
    }
    if (!ACCEPTED.includes(file.type)) {
      setUploadErr('Only PDF and image files (JPG, PNG, WebP, GIF) are supported.');
      return;
    }

    setUploading(true);
    try {
      const doc = await uploadSharedDocument(appointmentId, myRole, file);
      setDocs((prev) => [...prev, doc]);
      setActiveDoc(doc);
    } catch (err) {
      setUploadErr((err as Error).message);
    } finally {
      setUploading(false);
      // Reset input so the same file can be re-uploaded if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 12 }}>
      {/* Upload button */}
      {!isEnded && (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED}
            style={{ display: 'none' }}
            onChange={handleFileChange}
            disabled={uploading}
          />
          <button
            className="lx-btn lx-btn-primary"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            {uploading ? (
              <>
                <span className="lx-dots" style={{ display: 'inline-flex', gap: 3 }}>
                  <span className="lx-dot" /><span className="lx-dot" /><span className="lx-dot" />
                </span>
                Uploading…
              </>
            ) : '📤 Share a Document'}
          </button>
          <p style={{ fontSize: 11, color: 'var(--lx-text-subtle)', margin: '6px 0 0', textAlign: 'center' }}>
            PDF or image · max {MAX_MB} MB · displayed inline
          </p>
          {uploadErr && (
            <div style={{ marginTop: 8, padding: '8px 12px', borderRadius: 8, background: 'rgba(239,68,68,0.12)', color: '#f87171', fontSize: 12 }}>
              ⚠️ {uploadErr}
            </div>
          )}
        </div>
      )}

      {/* Document list */}
      {docs.length === 0 ? (
        <div className="lx-empty" style={{ flex: 1, minHeight: 120 }}>
          <div style={{ fontSize: 36 }}>📂</div>
          <p style={{ fontSize: 13 }}>No documents shared yet</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--lx-text-subtle)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
            Shared Files ({docs.length})
          </div>
          {docs.map((doc) => (
            <button
              key={doc.id}
              onClick={() => setActiveDoc(activeDoc?.id === doc.id ? null : doc)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 12px', borderRadius: 8, cursor: 'pointer',
                border: `1px solid ${activeDoc?.id === doc.id ? 'var(--lx-primary)' : 'var(--lx-border)'}`,
                background: activeDoc?.id === doc.id ? 'rgba(99,102,241,0.1)' : 'rgba(255,255,255,0.02)',
                textAlign: 'left', width: '100%',
              }}
            >
              <FileIcon type={doc.file_type} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, color: 'var(--lx-text)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {doc.file_name}
                </div>
                <div style={{ fontSize: 11, color: 'var(--lx-text-subtle)' }}>
                  {doc.uploader_role === myRole ? 'You' : doc.uploader_role === 'lawyer' ? 'Lawyer' : 'Client'}
                  {' · '}
                  {new Date(doc.uploaded_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
              <span style={{ fontSize: 11, color: 'var(--lx-text-subtle)', flexShrink: 0 }}>
                {activeDoc?.id === doc.id ? '▲' : '▼'}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Inline viewer */}
      {activeDoc && (
        <div style={{
          flex: 1, borderRadius: 10, overflow: 'hidden',
          border: '1px solid var(--lx-border)', background: '#fff',
          minHeight: 300, position: 'relative',
        }}>
          {/* Viewer header */}
          <div style={{
            padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8,
            background: 'rgba(0,0,0,0.03)', borderBottom: '1px solid #e5e7eb',
          }}>
            <FileIcon type={activeDoc.file_type} />
            <span style={{ flex: 1, fontSize: 12, fontWeight: 600, color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activeDoc.file_name}
            </span>
            <button
              onClick={() => setActiveDoc(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: '#6b7280', padding: '0 4px' }}
              title="Close preview"
            >
              ✕
            </button>
          </div>

          {/* PDF viewer */}
          {isPdf(activeDoc) && (
            <iframe
              src={`${activeDoc.file_url}#toolbar=0&navpanes=0&scrollbar=1`}
              title={activeDoc.file_name}
              style={{ width: '100%', height: '100%', minHeight: 400, border: 'none', display: 'block' }}
            />
          )}

          {/* Image viewer */}
          {isImg(activeDoc) && (
            <div style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f9fafb', minHeight: 300 }}>
              <img
                src={activeDoc.file_url}
                alt={activeDoc.file_name}
                style={{ maxWidth: '100%', maxHeight: 500, objectFit: 'contain', borderRadius: 6, boxShadow: '0 2px 12px rgba(0,0,0,0.1)' }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
