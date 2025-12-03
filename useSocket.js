import { useEffect, useRef } from "react";
import { io } from "socket.io-client";

export default function useSocket({ url = process.env.REACT_APP_API || "http://localhost:4000", query = {} } = {}) {
  const socketRef = useRef(null);

  useEffect(() => {
    const opts = { transports: ["websocket","polling"], query };
    const socket = io(url, opts);
    socketRef.current = socket;

    socket.on("connect", () => console.debug("socket connected", socket.id));
    socket.on("connect_error", (err) => console.error("socket connect_error", err && err.message));

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
    
  }, [url]);

  return socketRef;
}
