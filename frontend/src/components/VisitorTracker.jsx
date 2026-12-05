import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

const createVisitorId = () => {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    const value = character === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
};

export default function VisitorTracker() {
  const { loading, user } = useAuth();
  const { pathname } = useLocation();
  const visitorIdRef = useRef(null);
  const warningLoggedRef = useRef(false);

  useEffect(() => {
    if (loading) return undefined;

    if (!visitorIdRef.current) {
      let storedVisitorId = null;
      try {
        storedVisitorId = localStorage.getItem("csz-visitor-id");
      } catch {
        // Continue with session storage when persistent storage is blocked.
      }
      if (!storedVisitorId) {
        try {
          storedVisitorId = sessionStorage.getItem("csz-visitor-id");
        } catch {
          // Use an in-memory ID if browser storage is unavailable.
        }
      }

      if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(storedVisitorId || "")) {
        storedVisitorId = createVisitorId();
      }
      visitorIdRef.current = storedVisitorId;
      try {
        localStorage.setItem("csz-visitor-id", storedVisitorId);
      } catch {
        // Session storage may still be available.
      }
      try {
        sessionStorage.setItem("csz-visitor-id", storedVisitorId);
      } catch {
        // The in-memory visitor ID still works when browser storage is unavailable.
      }
    }

    const track = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        await api.analytics.trackVisitor(visitorIdRef.current);
        warningLoggedRef.current = false;
      } catch (error) {
        if (!warningLoggedRef.current) {
          console.warn("Visitor analytics tracking failed:", error.message);
          warningLoggedRef.current = true;
        }
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") track();
    };

    track();
    const interval = window.setInterval(track, 30 * 1000);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [loading, pathname, user?._id, user?.role]);

  return null;
}
