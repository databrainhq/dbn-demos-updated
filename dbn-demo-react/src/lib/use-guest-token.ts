import { useState, useCallback } from "react";
import { API_BASE_URL } from "./config";

export type TokenState = "idle" | "loading" | "setup" | "ready" | "error";

interface TokenOptions {
  demoUser?: string;
  permissionPreset?: "self-serve";
  filterPreset?: "example";
}

export function useGuestToken() {
  const [state, setState] = useState<TokenState>("idle");
  const [token, setToken] = useState("");
  const [error, setError] = useState("");

  const fetchToken = useCallback(async (opts: TokenOptions = {}) => {
    setState("loading");
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/api/guest-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(opts),
      });
      const data = await res.json();

      if (res.ok && data.configured === false) {
        setState("setup");
        return "";
      }
      if (res.ok && data.guestToken) {
        setToken(data.guestToken);
        setState("ready");
        return data.guestToken as string;
      }
      setState("error");
      setError(data.error || "Failed to get guest token");
      return "";
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "Failed to connect to API");
      return "";
    }
  }, []);

  return { state, token, error, fetchToken };
}
