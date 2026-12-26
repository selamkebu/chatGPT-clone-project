import axios from "axios";

const KEY = "token";

export const getToken = () => localStorage.getItem(KEY);
export const saveToken = (token) => localStorage.setItem(KEY, token);

// forgets the token and tells AuthGate to show the login form
export const logout = () => {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("logout"));
};

// adds the token to every axios request
axios.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// an expired or invalid token sends the user back to the login form
axios.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && getToken()) logout();
  return Promise.reject(error);
});
