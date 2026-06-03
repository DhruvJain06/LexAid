/**
 * VideoCallPanel
 *
 * Peer-to-peer video/audio call using native WebRTC.
 * Signaling (SDP offer/answer + ICE candidates) is relayed through
 * a Supabase Realtime Broadcast channel — no paid third-party service needed.
 *
 * STUN: stun.l.google.com:19302 (public, free).
 *
 * Flow:
 *   Caller clicks "Start Call" → creates offer → broadcasts via Supabase.
 *   Callee receives offer → creates answer → broadcasts back.
 *   Both exchange ICE candidates as they are discovered.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/lib/lexaid-api';

interface VideoCallPanelProps {
  roomId: string;
  myRole: 'client' | 'lawyer';
  isEnded: boolean;
}

type CallState = 'idle' | 'calling' | 'ringing' | 'connected' | 'ended';

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export default function VideoCallPanel({ roomId, myRole, isEnded }: VideoCallPanelProps) {
  const [callState, setCallState] = useState<CallState>('idle');
  const [camOn, setCamOn]         = useState(true);
  const [micOn, setMicOn]         = useState(true);
  const [error, setError]         = useState('');

  const localVideoRef  = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef          = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  // Channel is long-lived for the session
  const channelRef     = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const offerRef       = useRef<RTCSessionDescriptionInit | null>(null);

  const sigChannel = `video:${roomId}`;

  // ── Helpers ─────────────────────────────────────────────────────
  const broadcast = useCallback((type: string, payload: unknown) => {
    channelRef.current?.send({ type: 'broadcast', event: type, payload });
  }, []);

  const closePeer = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
  }, []);

  const createPC = useCallback((): RTCPeerConnection => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    pc.onicecandidate = (e) => {
      if (e.candidate) broadcast('ice', e.candidate.toJSON());
    };

    pc.ontrack = (e) => {
      if (remoteVideoRef.current && e.streams[0]) {
        remoteVideoRef.current.srcObject = e.streams[0];
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') setCallState('connected');
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        setCallState('ended');
        closePeer();
      }
    };

    pcRef.current = pc;
    return pc;
  }, [broadcast, closePeer]);

  const addLocalStream = useCallback(async (pc: RTCPeerConnection) => {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    localStreamRef.current = stream;
    stream.getTracks().forEach((t) => pc.addTrack(t, stream));
    if (localVideoRef.current) localVideoRef.current.srcObject = stream;
    return stream;
  }, []);

  // ── Supabase signaling channel ───────────────────────────────────
  useEffect(() => {
    const ch = supabase.channel(sigChannel);
    channelRef.current = ch;

    ch.on('broadcast', { event: 'offer' }, async ({ payload }) => {
      // I'm the callee — accept and answer
      if (callState === 'connected' || callState === 'calling') return;
      setCallState('ringing');
      offerRef.current = payload as RTCSessionDescriptionInit;
    });

    ch.on('broadcast', { event: 'answer' }, async ({ payload }) => {
      const pc = pcRef.current;
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(payload as RTCSessionDescriptionInit));
    });

    ch.on('broadcast', { event: 'ice' }, async ({ payload }) => {
      try {
        await pcRef.current?.addIceCandidate(new RTCIceCandidate(payload as RTCIceCandidateInit));
      } catch { /* ignore */ }
    });

    ch.on('broadcast', { event: 'hangup' }, () => {
      setCallState('ended');
      closePeer();
    });

    ch.subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [roomId]);

  // ── Start call (caller side) ─────────────────────────────────────
  const handleStartCall = useCallback(async () => {
    setError('');
    try {
      const pc = createPC();
      await addLocalStream(pc);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      broadcast('offer', offer);
      setCallState('calling');
    } catch (e) {
      setError(`Camera/mic access denied: ${(e as Error).message}`);
    }
  }, [createPC, addLocalStream, broadcast]);

  // ── Accept call (callee side) ────────────────────────────────────
  const handleAcceptCall = useCallback(async () => {
    if (!offerRef.current) return;
    setError('');
    try {
      const pc = createPC();
      await addLocalStream(pc);
      await pc.setRemoteDescription(new RTCSessionDescription(offerRef.current));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      broadcast('answer', answer);
      setCallState('connected');
    } catch (e) {
      setError(`Could not accept call: ${(e as Error).message}`);
    }
  }, [createPC, addLocalStream, broadcast]);

  // ── Hang up ──────────────────────────────────────────────────────
  const handleHangup = useCallback(() => {
    broadcast('hangup', {});
    closePeer();
    setCallState('idle');
  }, [broadcast, closePeer]);

  // ── Toggle camera ────────────────────────────────────────────────
  const toggleCam = () => {
    localStreamRef.current?.getVideoTracks().forEach((t) => { t.enabled = !camOn; });
    setCamOn((v) => !v);
  };

  // ── Toggle mic ───────────────────────────────────────────────────
  const toggleMic = () => {
    localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !micOn; });
    setMicOn((v) => !v);
  };

  const isActive  = callState === 'connected';
  const isCalling = callState === 'calling';
  const isRinging = callState === 'ringing';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 12 }}>
      {/* Remote video — main large tile */}
      <div style={{
        flex: 1, borderRadius: 14, overflow: 'hidden', position: 'relative',
        background: '#0a0a12', border: '1px solid var(--lx-border)',
        minHeight: 180, display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: isActive ? 'block' : 'none' }}
        />
        {!isActive && (
          <div style={{ textAlign: 'center', color: 'var(--lx-text-muted)', padding: 24 }}>
            {isCalling  && <><div style={{ fontSize: 40, marginBottom: 10 }}>📞</div><div style={{ fontWeight: 700 }}>Calling…</div><div style={{ fontSize: 12, marginTop: 6, opacity: 0.6 }}>Waiting for the other party</div></>}
            {isRinging  && <><div style={{ fontSize: 40, marginBottom: 10, animation: 'lx-mic-pulse 1s ease-in-out infinite' }}>📲</div><div style={{ fontWeight: 700, color: '#10b981' }}>Incoming call</div></>}
            {callState === 'idle'  && <><div style={{ fontSize: 40, marginBottom: 10 }}>📹</div><div>Start a video call</div></>}
            {callState === 'ended' && <><div style={{ fontSize: 40, marginBottom: 10 }}>📵</div><div>Call ended</div></>}
          </div>
        )}

        {/* Local video — PiP in corner */}
        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          style={{
            position: 'absolute', bottom: 10, right: 10,
            width: 110, height: 80, objectFit: 'cover',
            borderRadius: 8, border: '2px solid rgba(255,255,255,0.15)',
            background: '#0a0a12',
            display: (isCalling || isActive) ? 'block' : 'none',
          }}
        />
      </div>

      {/* Error */}
      {error && (
        <div style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(239,68,68,0.12)', color: '#f87171', fontSize: 12 }}>
          ⚠️ {error}
        </div>
      )}

      {/* Controls */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {callState === 'idle' && !isEnded && (
          <button className="lx-btn lx-btn-primary" onClick={handleStartCall} style={{ flex: 1 }}>
            📹 Start Video Call
          </button>
        )}
        {isRinging && (
          <>
            <button className="lx-btn lx-btn-primary" onClick={handleAcceptCall} style={{ flex: 1 }}>
              ✅ Accept
            </button>
            <button className="lx-btn lx-btn-danger" onClick={() => { broadcast('hangup', {}); setCallState('idle'); }} style={{ flex: 1 }}>
              ❌ Decline
            </button>
          </>
        )}
        {(isCalling || isActive) && (
          <>
            <button
              onClick={toggleCam}
              style={{
                padding: '8px 14px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                cursor: 'pointer', border: '1px solid var(--lx-border)',
                background: camOn ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                color: camOn ? '#10b981' : '#f87171',
              }}
            >
              {camOn ? '📷 Cam On' : '🚫 Cam Off'}
            </button>
            <button
              onClick={toggleMic}
              style={{
                padding: '8px 14px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                cursor: 'pointer', border: '1px solid var(--lx-border)',
                background: micOn ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                color: micOn ? '#10b981' : '#f87171',
              }}
            >
              {micOn ? '🎙 Mic On' : '🔇 Mic Off'}
            </button>
            <button className="lx-btn lx-btn-danger" onClick={handleHangup} style={{ marginLeft: 'auto' }}>
              📵 End Call
            </button>
          </>
        )}
        {callState === 'ended' && (
          <button className="lx-btn lx-btn-ghost" onClick={() => setCallState('idle')} style={{ flex: 1 }}>
            🔄 New Call
          </button>
        )}
      </div>

      {/* Status chip */}
      <div style={{ fontSize: 11, color: 'var(--lx-text-subtle)', textAlign: 'center' }}>
        {isActive  && <span style={{ color: '#10b981', fontWeight: 700 }}>🟢 Connected — {myRole === 'client' ? 'speaking with your lawyer' : 'speaking with client'}</span>}
        {isCalling && <span>Waiting for the other party to join…</span>}
        {isRinging && <span style={{ color: '#f59e0b', fontWeight: 700 }}>Incoming video call from {myRole === 'client' ? 'Lawyer' : 'Client'}</span>}
      </div>
    </div>
  );
}
