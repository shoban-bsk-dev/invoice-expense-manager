const STORAGE_KEY = 'invoice_expense_token';
const USER_KEY = 'invoice_expense_user';

export function getStorage(rememberMe) {
  return rememberMe ? localStorage : sessionStorage;
}

export function getTokenFromStorage(rememberMe = null) {
  if (rememberMe === true) return localStorage.getItem(STORAGE_KEY);
  if (rememberMe === false) return sessionStorage.getItem(STORAGE_KEY);
  return localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
}

export function setTokenInStorage(token, rememberMe) {
  const storage = getStorage(rememberMe);
  if (token) {
    storage.setItem(STORAGE_KEY, token);
  } else {
    storage.removeItem(STORAGE_KEY);
  }
}

export function removeTokenFromStorage() {
  localStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(STORAGE_KEY);
}

export function getUserFromStorage() {
  try {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setUserInStorage(user, rememberMe) {
  const storage = getStorage(rememberMe);
  if (user) {
    storage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    storage.removeItem(USER_KEY);
  }
}

export function removeUserFromStorage() {
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(USER_KEY);
}
