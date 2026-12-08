import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

// Copia los valores de la aplicación WEB de tu proyecto Firebase en .env.local.
const config = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || "dispensador-inteligente-fcc28.firebaseapp.com",
  projectId: "dispensador-inteligente-fcc28",
  databaseURL: "https://dispensador-inteligente-fcc28-default-rtdb.firebaseio.com",
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
};
export const configured = Boolean(config.apiKey && config.appId && !config.apiKey.startsWith("PEGA_") && !config.appId.startsWith("PEGA_"));
const app = configured ? initializeApp(config) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getDatabase(app) : null;
