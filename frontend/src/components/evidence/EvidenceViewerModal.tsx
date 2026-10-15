import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  X,
  Play,
  Pause,
  Clock,
  ShieldAlert,
  Crosshair,
  Download,
  Video as VideoIcon,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';

export const EvidenceViewerModal: React.FC = () => {
  const {
    evidenceModalOpen,
    evidenceData,
    closeEvidenceModal,
    openTimelineWithEvents,
    footageList,
    activeFootage,
    jumpToTimestamp,
  } = useApp();

  const [isPlaying, setIsPlaying] = useState(true);
  const [clipTimeSec, setClipTimeSec] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const targetFootage =
    footageList.find((f) => f.id === evidenceData?.footageId) || activeFootage;

  const videoSrc = targetFootage?.videoUrl
    ? `http://localhost:8000${targetFootage.videoUrl}`
    : targetFootage?.filename
    ? `http://localhost:8000/api/videos/${encodeURIComponent(targetFootage.filename)}`
    : 'http://localhost:8000/api/videos/marked_video.mp4';

  useEffect(() => {
    if (evidenceData) {
      setClipTimeSec(evidenceData.startSec);
      setVideoError(false);
      setIsPlaying(true);
      if (videoRef.current) {
        videoRef.current.currentTime = evidenceData.startSec;
        videoRef.current.play().catch(() => {});
      }
    }
  }, [evidenceData]);

  if (!evidenceModalOpen || !evidenceData) return null;

  const handleVideoLoadedMetadata = () => {
    if (videoRef.current && evidenceData) {
      videoRef.current.currentTime = evidenceData.startSec;
      if (isPlaying) {
        videoRef.current.play().catch(() => {});
      }
    }
  };

  const handleVideoTimeUpdate = () => {
    if (!videoRef.current || !evidenceData) return;
    const current = videoRef.current.currentTime;
    setClipTimeSec(current);

    // Loop continuously within evidence window
    if (current >= evidenceData.endSec || current < evidenceData.startSec - 0.2) {
      videoRef.current.currentTime = evidenceData.startSec;
    }
  };

  const handleTogglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      if (
        videoRef.current.currentTime >= evidenceData.endSec ||
        videoRef.current.currentTime < evidenceData.startSec
      ) {
        videoRef.current.currentTime = evidenceData.startSec;
      }
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleSeek = (sec: number) => {
    setClipTimeSec(sec);
    if (videoRef.current) {
      videoRef.current.currentTime = sec;
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleScrubberClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const newSec =
      evidenceData.startSec + clickRatio * (evidenceData.endSec - evidenceData.startSec);
    handleSeek(newSec);
  };

  const handleOpenTimeline = () => {
    closeEvidenceModal();
    openTimelineWithEvents(
      evidenceData.primaryEventId ? [evidenceData.primaryEventId] : ['evt-2', 'evt-4'],
      clipTimeSec
    );
  };

  const handleOpenInVideoPlayer = () => {
    closeEvidenceModal();
    jumpToTimestamp(clipTimeSec, evidenceData.primaryEventId, 'video');
  };

  const formatSec = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 10);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms}`;
  };

  const clipDuration = Math.max(0.1, evidenceData.endSec - evidenceData.startSec);
  const progressPct = Math.max(
    0,
    Math.min(100, ((clipTimeSec - evidenceData.startSec) / clipDuration) * 100)
  );

  return (
    <div style={styles.backdrop} onClick={closeEvidenceModal}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Modal Top Header */}
        <div style={styles.modalHeader}>
          <div style={styles.modalTitleRow}>
            <div style={styles.evidenceIconBox}>
              <ShieldAlert size={16} color="#F59E0B" />
            </div>
            <div>
              <div style={styles.modalTitle}>EVIDENCE VIEWER</div>
              <div style={styles.modalSubtitle}>
                Targeted Segment: {evidenceData.startFormatted} — {evidenceData.endFormatted} (
                {evidenceData.footageTitle})
              </div>
            </div>
          </div>

          <div style={styles.headerActions}>
            <span style={styles.confidencePill}>
              Confidence: <strong style={{ color: '#10B981' }}>{evidenceData.confidence}%</strong>
            </span>
            <button onClick={closeEvidenceModal} style={styles.closeBtn}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Video Clip Screen Area */}
        <div style={styles.videoClipArea}>
          <div style={styles.clipScene} onClick={handleTogglePlay}>
            {/* Real HTML5 Video element */}
            <video
              ref={videoRef}
              key={videoSrc}
              src={videoSrc}
              style={styles.clipVideo}
              playsInline
              muted={isMuted}
              autoPlay
              preload="auto"
              onLoadedMetadata={handleVideoLoadedMetadata}
              onTimeUpdate={handleVideoTimeUpdate}
              onError={() => setVideoError(true)}
            />

            {/* Scanline and Grid */}
            <div style={styles.scanline} />
            <div style={styles.gridOverlay} />

            {/* Target Bounding Box on Evidence Frame */}
            <div style={styles.targetBoundingBox}>
              <div style={styles.boundingHeader}>
                <Crosshair size={10} />
                <span>{evidenceData.targetName || 'TARGET #07'} [EVIDENCE TRACK]</span>
              </div>
            </div>

            {/* Top Info HUD */}
            <div style={styles.clipHud}>
              <span style={styles.clipHudBadge}>EVIDENCE_PLAYBACK_LOOP</span>
              <span style={styles.clipHudTime}>{formatSec(clipTimeSec)}</span>
            </div>

            {/* Overlay Play Indicator if paused */}
            {!isPlaying && (
              <div style={styles.playPauseOverlay}>
                <div style={styles.playOverlayCircle}>
                  <Play size={24} fill="#FFF" color="#FFF" style={{ marginLeft: '3px' }} />
                </div>
              </div>
            )}

            {videoError && (
              <div style={styles.errorOverlay}>
                <ShieldAlert size={24} color="#EF4444" />
                <span style={{ fontSize: '12px', color: '#EF4444', marginTop: '6px' }}>
                  Unable to load stream. Please ensure backend is running at http://localhost:8000
                </span>
              </div>
            )}
          </div>

          {/* Clip Scrubber Bar */}
          <div style={styles.scrubberBar}>
            <div
              style={styles.scrubberTrack}
              onClick={handleScrubberClick}
              role="slider"
              tabIndex={0}
              aria-label="Seek evidence clip"
            >
              <div style={{ ...styles.scrubberFill, width: `${progressPct}%` }} />
            </div>
            <div style={styles.scrubberMetaRow}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleTogglePlay();
                  }}
                  style={styles.playBtnSmall}
                  title={isPlaying ? 'Pause Loop' : 'Play Loop'}
                >
                  {isPlaying ? <Pause size={13} /> : <Play size={13} fill="#FFF" />}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSeek(evidenceData.startSec);
                  }}
                  style={styles.playBtnSmall}
                  title="Restart Clip Window"
                >
                  <RotateCcw size={12} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMuted(!isMuted);
                  }}
                  style={styles.playBtnSmall}
                  title={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
                </button>
              </div>

              <span style={styles.scrubberRange}>
                {evidenceData.startFormatted} — {evidenceData.endFormatted} (Window:{' '}
                {clipDuration.toFixed(1)}s)
              </span>
            </div>
          </div>
        </div>

        {/* Micro-steps Breakdown */}
        <div style={styles.microStepsSection}>
          <div style={styles.microStepsTitle}>RELEVANT EVIDENCE MOMENTS</div>
          <div style={styles.stepsList}>
            {evidenceData.microSteps.map((step, idx) => (
              <div
                key={idx}
                onClick={() => handleSeek(step.timestampSec)}
                style={{
                  ...styles.stepCard,
                  ...(step.highlight ? styles.stepCardHighlight : {}),
                }}
              >
                <span style={styles.stepTimestamp}>{step.timestamp}</span>
                <span style={styles.stepDesc}>{step.description}</span>
                {step.highlight && <span style={styles.keyMomentBadge}>KEY MOMENT</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div style={styles.modalFooter}>
          <button
            onClick={() => alert(`Forensic clip exported to /exports/evidence_${Date.now()}.mp4`)}
            className="btn btn-sm"
          >
            <Download size={13} />
            <span>Export Evidence Clip</span>
          </button>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={closeEvidenceModal} className="btn btn-sm">
              Close
            </button>
            <button
              onClick={handleOpenInVideoPlayer}
              className="btn btn-sm"
              style={{
                gap: '6px',
                backgroundColor: '#1E293B',
                color: '#F1F5F9',
                border: '1px solid #334155',
              }}
              title="Jump to main Video Analysis Workspace"
            >
              <VideoIcon size={13} />
              <span>Open in Video Player</span>
            </button>
            <button
              onClick={handleOpenTimeline}
              className="btn btn-primary btn-sm"
              style={{ gap: '6px' }}
            >
              <Clock size={13} />
              <span>Open Full Timeline</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    backdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    width: '92%',
    maxWidth: '720px',
    backgroundColor: '#0E1116',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.75)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    maxHeight: '92vh',
  },
  modalHeader: {
    padding: '14px 18px',
    borderBottom: '1px solid var(--border-subtle)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0A0C0F',
  },
  modalTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  evidenceIconBox: {
    width: '32px',
    height: '32px',
    borderRadius: '6px',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    border: '1px solid rgba(245, 158, 11, 0.35)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: '14px',
    fontWeight: 700,
    color: '#F5F7FA',
    letterSpacing: '0.04em',
  },
  modalSubtitle: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  confidencePill: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
    backgroundColor: 'var(--bg-card)',
    padding: '2px 8px',
    borderRadius: '10px',
    border: '1px solid var(--border-subtle)',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
  },
  videoClipArea: {
    backgroundColor: '#000',
    display: 'flex',
    flexDirection: 'column',
  },
  clipScene: {
    height: '280px',
    backgroundColor: '#000',
    position: 'relative',
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  clipVideo: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    backgroundColor: '#000',
    zIndex: 1,
  },
  scanline: {
    position: 'absolute',
    inset: 0,
    backgroundImage: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%)',
    backgroundSize: '100% 4px',
    pointerEvents: 'none',
    zIndex: 2,
  },
  gridOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundImage:
      'linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)',
    backgroundSize: '24px 24px',
    pointerEvents: 'none',
    zIndex: 2,
  },
  targetBoundingBox: {
    position: 'relative',
    width: '130px',
    height: '160px',
    border: '2px solid #F59E0B',
    borderRadius: '2px',
    boxShadow: '0 0 16px rgba(245, 158, 11, 0.45)',
    zIndex: 4,
    pointerEvents: 'none',
  },
  boundingHeader: {
    position: 'absolute',
    top: '-20px',
    left: '-2px',
    backgroundColor: '#F59E0B',
    color: '#000',
    fontFamily: 'var(--font-mono)',
    fontSize: '9.5px',
    fontWeight: 700,
    padding: '1px 6px',
    borderRadius: '2px 2px 0 0',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    whiteSpace: 'nowrap',
  },
  clipHud: {
    position: 'absolute',
    top: '10px',
    left: '12px',
    right: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 5,
    pointerEvents: 'none',
  },
  clipHudBadge: {
    fontFamily: 'var(--font-mono)',
    fontSize: '9px',
    color: '#F59E0B',
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    padding: '2px 7px',
    borderRadius: '3px',
    border: '1px solid #252A31',
    fontWeight: 600,
  },
  clipHudTime: {
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    fontWeight: 700,
    color: '#F5F7FA',
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    padding: '2px 8px',
    borderRadius: '3px',
    border: '1px solid #252A31',
  },
  playPauseOverlay: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    zIndex: 6,
    pointerEvents: 'none',
  },
  playOverlayCircle: {
    width: '52px',
    height: '52px',
    borderRadius: '50%',
    backgroundColor: 'rgba(245, 158, 11, 0.9)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 20px rgba(245, 158, 11, 0.6)',
  },
  errorOverlay: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 12, 15, 0.9)',
    zIndex: 7,
    padding: '20px',
    textAlign: 'center',
  },
  scrubberBar: {
    padding: '10px 14px',
    backgroundColor: '#0A0C0F',
    borderTop: '1px solid var(--border-subtle)',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  scrubberTrack: {
    width: '100%',
    height: '6px',
    backgroundColor: '#1C222D',
    borderRadius: '3px',
    overflow: 'hidden',
    cursor: 'pointer',
  },
  scrubberFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: '3px',
    transition: 'width 0.1s linear',
  },
  scrubberMetaRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playBtnSmall: {
    background: '#181E28',
    border: '1px solid #28303F',
    borderRadius: '4px',
    color: '#F5F7FA',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '26px',
    height: '26px',
    padding: 0,
  },
  scrubberRange: {
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  microStepsSection: {
    padding: '14px 18px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    overflowY: 'auto',
    maxHeight: '180px',
  },
  microStepsTitle: {
    fontSize: '10px',
    fontWeight: 700,
    letterSpacing: '0.08em',
    color: 'var(--text-muted)',
  },
  stepsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  stepCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '8px 12px',
    borderRadius: 'var(--radius-xs)',
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-subtle)',
    cursor: 'pointer',
    transition: 'border-color 0.15s, background-color 0.15s',
  },
  stepCardHighlight: {
    backgroundColor: '#181E28',
    borderColor: 'var(--border-accent)',
    boxShadow: '0 0 10px rgba(245, 158, 11, 0.15)',
  },
  stepTimestamp: {
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    fontWeight: 700,
    color: '#F59E0B',
  },
  stepDesc: {
    fontSize: '12px',
    color: '#F5F7FA',
    flex: 1,
  },
  keyMomentBadge: {
    fontSize: '9px',
    fontWeight: 700,
    color: '#EF4444',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    padding: '1px 5px',
    borderRadius: '2px',
  },
  modalFooter: {
    padding: '12px 18px',
    borderTop: '1px solid var(--border-subtle)',
    backgroundColor: '#0A0C0F',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    flexWrap: 'wrap',
  },
};
