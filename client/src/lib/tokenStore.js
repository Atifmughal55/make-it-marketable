// Filhal memory mein. Capacitor step mein secure storage yahan lagega.
let refreshToken = null;

export const tokenStore = {
  get: async () => refreshToken,
  set: async (token) => {
    refreshToken = token;
  },
  clear: async () => {
    refreshToken = null;
  },
};
