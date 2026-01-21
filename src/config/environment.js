/**
 * Environment Configuration for QuMail
 * Handles both local development and Vercel deployment
 */

const isDevelopment = import.meta.env.MODE === "development";
const isVercel =
  typeof window !== "undefined" &&
  window.location.hostname.includes("vercel.app");

// Server URL for API calls
const SERVER_URL = import.meta.env.VITE_API_URL || 
  (isDevelopment ? "http://localhost:3001" : window.location.origin);

export const config = {
  // Server API URL
  API_URL: SERVER_URL,
  
  // API Endpoints (now unified through server)
  KM_ENDPOINT: `${SERVER_URL}/api/km`,
  EMAIL_ENDPOINT: `${SERVER_URL}/api/email`,
  AUTH_ENDPOINT: `${SERVER_URL}/api/auth`,

  // API Paths (relative)
  KM_API_PATH: "/api/km",
  EMAIL_API_PATH: "/api/email",
  AUTH_API_PATH: "/api/auth",

  // Default Settings
  DEFAULT_SAE_ID: "qumail-client-001",
  DEFAULT_TARGET_SAE_ID: "qumail-server-001",

  // Environment flags
  IS_DEVELOPMENT: isDevelopment,
  IS_VERCEL: isVercel,
  IS_PRODUCTION: !isDevelopment,
  
  // Feature flags
  USE_MOCK_MODE: import.meta.env.VITE_USE_MOCK === 'true',
  ENABLE_DEBUG: isDevelopment,
};

export default config;
