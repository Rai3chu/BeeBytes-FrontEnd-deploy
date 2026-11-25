import { getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup } from "firebase/auth";

function getFirebaseAuth() {
    const config = {
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
        storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim(),
        messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim(),
        appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
    };
    const missingConfig = Object.entries(config)
        .filter(([, value]) => !value)
        .map(([key]) => key);

    if (missingConfig.length) {
        throw new Error(
            `A configuração do Firebase está incompleta. Variáveis ausentes: ${missingConfig.join(", ")}.`
        );
    }

    const app = getApps().find((existingApp) => existingApp.name === "[DEFAULT]")
        || initializeApp(config);
    return getAuth(app);
}

export async function signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const result = await signInWithPopup(getFirebaseAuth(), provider);
    return result.user.getIdToken();
}
