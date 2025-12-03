import { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
const API_ORIGIN = process.env.REACT_APP_API_ORIGIN || 'http://localhost:4000';

export default function usePickupLive(pickupId) {
  const [pickup, setPickup] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!pickupId) return;

    fetch(`${API_ORIGIN}/api/pickup/${pickupId}`)
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(setPickup)
      .catch(err => console.warn('fetch pickup failed', err));

    socketRef.current = io(API_ORIGIN, { transports: ['websocket', 'polling'] });

    socketRef.current.on('connect', () => {
      socketRef.current.emit('join', `pickup:${pickupId}`);
    });

    socketRef.current.on('pickup:assigned', (payload) => setPickup(payload.pickup));
    socketRef.current.on('pickup:status', (payload) => setPickup(payload.pickup));
    socketRef.current.on('pickup:verified', (payload) => setPickup(payload.pickup));

    socketRef.current.on('connect_error', (err) => console.error('socket connect error', err));

    return () => {
      if (socketRef.current) {
        socketRef.current.emit('leave', `pickup:${pickupId}`);
        socketRef.current.disconnect();
      }
    };
  }, [pickupId]);

  return { pickup, setPickup };
}
