/* Configuration du projet Firebase du gîte, téléphone et capacité.
   Ces valeurs sont publiques : la protection vient de firebase/firestore.rules. */
const firebaseConfig = {
  apiKey: "AIzaSyAu-Obh7Bx_Gx8SE-oJ_zQw8cU3csdZFPU",
  authDomain: "taniere-du-bois-du-loup.firebaseapp.com",
  projectId: "taniere-du-bois-du-loup",
  storageBucket: "taniere-du-bois-du-loup.firebasestorage.app",
  messagingSenderId: "1061510115121",
  appId: "1:1061510115121:web:007d66e8171e3e64fb8a10"
};

const TELEPHONE = "+32497362765";
const MAX_VOYAGEURS = 10; // à changer aussi dans firebase/firestore.rules
