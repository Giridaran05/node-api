import jwtDecode from "jwt-decode";

const TOKEN_KEY = "token";

export function setToken(token) {
  if (!token) return;
  localStorage.setItem(TOKEN_KEY, token);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function getUserFromToken() {
  const token = getToken();
  if (!token) return null;
  try {
    const payload = jwtDecode(token);
  
    return {
      id: payload.id || payload._id || payload.userId,
      role: payload.role || "user",
      email: payload.email || "",
      exp: payload.exp || 0,
    };
  } catch (e) {
    console.warn("Invalid token", e);
    return null;
  }
}

export function isTokenExpired() {
  const u = getUserFromToken();
  if (!u) return true;
  const now = Date.now() / 1000;
  return u.exp && u.exp < now;
}
