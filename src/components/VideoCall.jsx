import React, { useEffect, useRef, useState } from 'react';

// ─── ZEGOCLOUD Credentials ────────────────────────────────────────────────────
const ZEGO_APP_ID = 881810048;
// Get your SERVER SECRET (32 chars) from console.zegocloud.com → your project
// It is listed SEPARATELY from the AppSign (64 chars) — look for "Server Secret"
const ZEGO_SERVER_SECRET = "efc3ed8af0f9ac1f07cb18ac94c47e41";
// ─────────────────────────────────────────────────────────────────────────────

const VideoCall = ({ roomId, userId, userName, onLeave }) => {
  const containerRef = useRef(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const initMeeting = async () => {
      if (!window.ZegoUIKitPrebuilt) return;

      try {
        const ZegoSDK = window.ZegoUIKitPrebuilt;

        // Sanitize — ZEGOCLOUD only allows [a-zA-Z0-9_]
        const sRoomId = String(roomId || 'room1').replace(/[^a-zA-Z0-9_]/g, '_');
        const sUserId = String(userId || 'user1').replace(/[^a-zA-Z0-9_]/g, '_');
        const sUserName = String(userName || 'User');

        console.log("[Zego] Joining room:", sRoomId, "as", sUserId);

        const generateToken =
          ZegoSDK.generateKitTokenForTest ||
          (ZegoSDK.default && ZegoSDK.default.generateKitTokenForTest);

        if (!generateToken) throw new Error("generateKitTokenForTest not found in SDK");

        if (!ZEGO_SERVER_SECRET || ZEGO_SERVER_SECRET.includes('PASTE_YOUR')) {
          throw new Error("Server Secret not configured. Please add your ZEGOCLOUD Server Secret to VideoCall.jsx");
        }

        const kitToken = generateToken(ZEGO_APP_ID, ZEGO_SERVER_SECRET, sRoomId, sUserId, sUserName);
        const zp = ZegoSDK.create(kitToken);

        zp.joinRoom({
          container: containerRef.current,
          scenario: { mode: window.ZegoUIKitPrebuilt.OneONoneCall },
          showScreenSharingButton: true,
          onLeaveRoom: () => { if (onLeave) onLeave(); },
        });
      } catch (err) {
        console.error("[Zego] Error:", err);
        setError(err.message || 'Failed to join video call.');
      }
    };

    const checkInterval = setInterval(() => {
      if (window.ZegoUIKitPrebuilt && containerRef.current) {
        clearInterval(checkInterval);
        setTimeout(initMeeting, 500);
      }
    }, 500);

    return () => clearInterval(checkInterval);
  }, [roomId, userId, userName, onLeave]);

  if (error) {
    return (
      <div className="fixed inset-0 z-[200] bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-5 max-w-md mx-auto px-6">
          <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mx-auto">
            <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-white">Video Call Failed</h3>
          <p className="text-slate-400 text-sm leading-relaxed">{error}</p>
          <button onClick={onLeave}
            className="w-full py-3 rounded-2xl bg-primary-500 hover:bg-primary-600 text-white font-bold transition-all">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[200] bg-slate-950 flex flex-col items-center justify-center">
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-4 pointer-events-none">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 font-bold animate-pulse">Initializing Secure Video Room...</p>
      </div>
      <div ref={containerRef} className="w-full h-full relative z-10" style={{ minHeight: '100vh' }}></div>
      <button onClick={onLeave}
        className="absolute top-6 right-6 z-[201] bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-2xl font-black shadow-2xl transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-white animate-pulse"></div>
        End Consultation
      </button>
    </div>
  );
};

export default VideoCall;
