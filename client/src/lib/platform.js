// Capacitor app mein ye true hoga
export const isNative = () => window.Capacitor?.isNativePlatform?.() === true;
