// Tiny user-id helper. Persists a generated id in localStorage so the
// demo works without a real auth flow. Replace with real auth later.
const KEY = "skin_user_id";

export function getUserId(): string {
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = "user_" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem(KEY, id);
  }
  return id;
}

export function setUserId(id: string) {
  localStorage.setItem(KEY, id);
}
