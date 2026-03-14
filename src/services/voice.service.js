import Peer from 'simple-peer';
import { P2PService } from './p2p.service';

/**
 * Service to handle P2P Voice Calls using WebRTC.
 * Signaling is performed over Gun.js.
 */
export const VoiceService = {
  peer: null,
  stream: null,

  /**
   * Start an outgoing call.
   */
  async startCall(roomId, sender, onStream, onEnd) {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      
      this.peer = new Peer({
        initiator: true,
        trickle: false,
        stream: this.stream,
      });

      this.peer.on('signal', (data) => {
        // Send our signaling offer to the room
        P2PService.sendSignal(roomId, {
          type: 'offer',
          sender,
          signal: data,
          timestamp: Date.now()
        });
      });

      this.peer.on('stream', (remoteStream) => {
        onStream(remoteStream);
      });

      this.peer.on('close', () => {
        this.endCall();
        onEnd();
      });

      // Listen for the answer signal
      P2PService.listenSignals(roomId, (data) => {
        if (data.type === 'answer' && data.target === sender) {
          this.peer.signal(data.signal);
        }
      });

    } catch (err) {
      console.error("Failed to start voice call:", err);
      throw err;
    }
  },

  /**
   * Accept an incoming call.
   */
  async acceptCall(roomId, sender, offerData, onStream, onEnd) {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      
      this.peer = new Peer({
        initiator: false,
        trickle: false,
        stream: this.stream,
      });

      this.peer.on('signal', (data) => {
        // Send our signaling answer back to the offer sender
        P2PService.sendSignal(roomId, {
          type: 'answer',
          sender,
          target: offerData.sender,
          signal: data,
          timestamp: Date.now()
        });
      });

      this.peer.on('stream', (remoteStream) => {
        onStream(remoteStream);
      });

      this.peer.on('close', () => {
        this.endCall();
        onEnd();
      });

      this.peer.signal(offerData.signal);

    } catch (err) {
      console.error("Failed to accept voice call:", err);
      throw err;
    }
  },

  /**
   * End the current call.
   */
  endCall() {
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
  },

  /**
   * Toggle the outbound microphone track.
   */
  setMuted(isMuted) {
    if (!this.stream) {
      return;
    }

    this.stream.getAudioTracks().forEach((track) => {
      track.enabled = !isMuted;
    });
  }
};
