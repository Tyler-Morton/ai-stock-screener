import type { ScreenResponse, AuthResponse, SavedScreen } from "./types";

const API_BASE = "/api";

function getAuthHeader(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("cs_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

export async function screenStocks(query: string): Promise<ScreenResponse> {
  const res = await fetch(`${API_BASE}/screen`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(),
    },
    body: JSON.stringify({ query }),
  });
  return handleResponse<ScreenResponse>(res);
}

export async function getChartData(
  symbol: string,
  period = "6mo",
  interval = "1d"
): Promise<{ symbol: string; bars: import("./types").ChartBar[] }> {
  const res = await fetch(
    `${API_BASE}/stock/${symbol}/chart?period=${period}&interval=${interval}`,
    { headers: getAuthHeader() }
  );
  return handleResponse(res);
}

export async function signup(
  email: string,
  password: string
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return handleResponse<AuthResponse>(res);
}

export async function login(
  email: string,
  password: string
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return handleResponse<AuthResponse>(res);
}

export async function getSavedScreens(): Promise<SavedScreen[]> {
  const res = await fetch(`${API_BASE}/screens/saved`, {
    headers: getAuthHeader(),
  });
  return handleResponse<SavedScreen[]>(res);
}

export async function saveScreen(
  query: string,
  filters: object,
  result_count: number
): Promise<{ id: number; message: string }> {
  const res = await fetch(`${API_BASE}/screens/save`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(),
    },
    body: JSON.stringify({ query, filters, result_count }),
  });
  return handleResponse(res);
}

export async function deleteScreen(
  id: number
): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE}/screens/saved/${id}`, {
    method: "DELETE",
    headers: getAuthHeader(),
  });
  return handleResponse(res);
}

export function setToken(token: string): void {
  localStorage.setItem("cs_token", token);
}

export function clearToken(): void {
  localStorage.removeItem("cs_token");
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("cs_token");
}
