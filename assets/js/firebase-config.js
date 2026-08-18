import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';
import { getStorage } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-storage.js';

const firebaseConfig = {
    apiKey: 'AIzaSyDFsjCcjHTaSlqry-KYPs29Cbm8ZkEOVWw',
    authDomain: 'maison-23aca.firebaseapp.com',
    projectId: 'maison-23aca',
    storageBucket: 'maison-23aca.firebasestorage.app',
    messagingSenderId: '309359623768',
    appId: '1:309359623768:web:ee8c6ca9d06389c53c542d',
    measurementId: 'G-LN30WCNMFZ'
};

export const firebaseReady = Boolean(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId);

let app = null;
let auth = null;
let db = null;
let storage = null;

if (firebaseReady) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
}

export { app as firebaseApp, auth as firebaseAuth, db as firebaseDb, storage as firebaseStorage };
