/* Les réglages (Firebase, téléphone, capacité) sont dans js/config.js */
const $ = s => document.querySelector(s);
const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Forêt de l'accueil ---------- */
(() => {
  let graine = 7;
  const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
  const sapin = (x, y, h) => {
    const l = h * .2;
    let g = `M${x} ${y - h}`, d = "";
    for (let i = 1; i <= 5; i++) {
      const w = l * i / 5, py = y - h + h * i / 5;
      g += `L${x + w} ${py}L${x + w * .5} ${py - h * .025}`;
      d = `L${x - w * .5} ${py - h * .025}L${x - w} ${py}` + d;
    }
    return g + d + "Z";
  };
  const plans = [
    { c: "#86a8a5", y: 300, h: 90, pas: 26, v: .02 },
    { c: "#4d7776", y: 385, h: 145, pas: 38, v: .05 },
    { c: "#25504f", y: 470, h: 215, pas: 58, v: .09 },
    { c: "#10292b", y: 575, h: 300, pas: 92, v: 0 }
  ];
  $(".foret").innerHTML = plans.map((p, n) => {
    const sol = x => p.y + Math.sin(x / 210 + n * 1.9) * 24;
    let d = "M-60 760L-60 " + sol(-60);
    for (let x = -60; x <= 1660; x += 40) d += `L${x} ${sol(x)}`;
    d += "L1660 760Z";
    for (let x = -40; x < 1660; x += p.pas * (.6 + hasard() * .8)) {
      d += sapin(x, sol(x) + 14, p.h * (.55 + hasard() * .6));
    }
    const yeux = n === 3
      ? '<g class="yeux" fill="#f2c14e"><ellipse cx="1010" cy="566" rx="5" ry="3.6"/><ellipse cx="1030" cy="566" rx="5" ry="3.6"/></g>' : "";
    return `<g data-v="${p.v}"><path fill="${p.c}" d="${d}"/>${yeux}</g>`;
  }).join("");

  const nav = $(".nav"), couches = document.querySelectorAll(".foret > g");
  const defile = () => {
    nav.classList.toggle("pleine", scrollY > 60);
    if (!reduit && scrollY < innerHeight) couches.forEach(g => g.style.transform = `translateY(${scrollY * g.dataset.v}px)`);
  };
  addEventListener("scroll", defile, { passive: true });
  defile();
})();

/* ---------- Menu mobile ---------- */
const ouvrirMenu = etat => {
  $(".nav").classList.toggle("ouverte", etat);
  $(".menu").setAttribute("aria-expanded", etat);
};
$(".menu").onclick = () => ouvrirMenu(!$(".nav").classList.contains("ouverte"));
$("#liens").onclick = e => e.target.closest("a") && ouvrirMenu(false);
addEventListener("keydown", e => e.key === "Escape" && ouvrirMenu(false));

/* ---------- Photos ---------- */
const boite = $("dialog");
document.querySelectorAll(".photo").forEach(b => {
  const img = b.querySelector("img");
  const vide = () => { b.classList.add("vide"); b.disabled = true; };
  img.addEventListener("error", vide);
  if (img.complete && !img.naturalWidth) vide();
  b.onclick = () => {
    const grande = boite.querySelector("img");
    grande.src = img.src; grande.alt = img.alt;
    boite.showModal();
  };
});
boite.onclick = e => { if (e.target.tagName !== "IMG") boite.close(); };

/* ---------- Calendrier ---------- */
const cle = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const jour = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const enLettres = d => d.toLocaleDateString("fr-BE", { day: "numeric", month: "long", year: "numeric" });
let prises = new Set();
const auj = jour(new Date(), 0);
let vue = new Date(auj.getFullYear(), auj.getMonth(), 1), arrivee = null, depart = null, nb = 2;

const nuits = () => Math.round((depart - arrivee) / 864e5);
const libre = (a, b) => { for (let d = a; d < b; d = jour(d, 1)) if (prises.has(cle(d))) return false; return true; };
const enAttenteDepart = () => arrivee && !depart;
const possible = d => d >= auj && (!prises.has(cle(d)) || (enAttenteDepart() && d > arrivee && libre(arrivee, d)));

function dessiner() {
  $("#mois").textContent = vue.toLocaleDateString("fr-BE", { month: "long", year: "numeric" });
  $("#avant").disabled = vue <= auj;
  const zone = $("#jours");
  zone.innerHTML = [["lu", "lundi"], ["ma", "mardi"], ["me", "mercredi"], ["je", "jeudi"], ["ve", "vendredi"], ["sa", "samedi"], ["di", "dimanche"]]
    .map(([c, l]) => `<abbr title="${l}">${c}</abbr>`).join("");
  const total = new Date(vue.getFullYear(), vue.getMonth() + 1, 0).getDate();
  for (let n = 1; n <= total; n++) {
    const d = new Date(vue.getFullYear(), vue.getMonth(), n), b = document.createElement("button");
    b.type = "button"; b.textContent = n; b.dataset.date = cle(d);
    b.setAttribute("aria-label", enLettres(d));
    if (n === 1) b.style.gridColumnStart = (d.getDay() + 6) % 7 + 1;
    b.disabled = !possible(d);
    const borne = [arrivee, depart].some(x => x && +x === +d);
    b.classList.toggle("borne", borne);
    b.classList.toggle("entre", Boolean(depart && d > arrivee && d < depart));
    b.setAttribute("aria-pressed", borne);
    b.onclick = () => choisir(d);
    zone.append(b);
  }
  $("#sejour").textContent = !arrivee ? "Choisissez une arrivée"
    : !depart ? `Arrivée le ${enLettres(arrivee)}. Choisissez le départ`
    : `Du ${enLettres(arrivee)} au ${enLettres(depart)}, ${nuits()} nuit${nuits() > 1 ? "s" : ""}`;
}
function modifie() { $("#resultat").hidden = true; $("#alerte").textContent = ""; }
function choisir(d) {
  modifie();
  if (enAttenteDepart() && d > arrivee) {
    if (libre(arrivee, d)) depart = d;
    else $("#alerte").textContent = "Une nuit de cette période est déjà prise. Choisissez un départ plus proche.";
  } else { arrivee = d; depart = null; }
  dessiner();
  $(`[data-date="${cle(d)}"]`)?.focus();
}
const changerMois = n => { vue = new Date(vue.getFullYear(), vue.getMonth() + n, 1); dessiner(); };
$("#avant").onclick = () => changerMois(-1);
$("#apres").onclick = () => changerMois(1);

/* ---------- Voyageurs et message ---------- */
function compter(n) {
  nb = Math.min(MAX_VOYAGEURS, Math.max(1, nb + n));
  $("#voyageurs").textContent = nb;
  $("#moins").disabled = nb === 1;
  $("#plus").disabled = nb === MAX_VOYAGEURS;
  modifie();
}
$("#moins").onclick = () => compter(-1);
$("#plus").onclick = () => compter(1);
["#nom", "#telephone", "#message"].forEach(c => $(c).oninput = modifie);

/* ---------- Firebase ---------- */
const relie = !firebaseConfig.apiKey.startsWith("COLLER");
const VERSION = "https://www.gstatic.com/firebasejs/10.12.2/";
let base = null;
async function firebase() {
  if (!base) {
    const [{ initializeApp }, f] = await Promise.all([import(VERSION + "firebase-app.js"), import(VERSION + "firebase-firestore.js")]);
    base = { f, db: f.getFirestore(initializeApp(firebaseConfig)) };
  }
  return base;
}
async function chargerNuits() {
  const { f, db } = await firebase();
  const fiche = await f.getDoc(f.doc(db, "public", "calendrier"));
  prises = new Set(fiche.exists() ? fiche.data().nuits : []);
  dessiner();
}
if (relie) chargerNuits().catch(e => console.warn("Calendrier non chargé", e));
else $("#envoyer").textContent = "Préparer mon message";

function resultat(titre, texte, avecSms) {
  $("#titre-resultat").textContent = titre;
  $("#texte").textContent = texte;
  $("#sms").hidden = $("#copier").hidden = !avecSms;
  $("#sms").href = `sms:${TELEPHONE}?&body=${encodeURIComponent(texte)}`;
  $("#resultat").hidden = false;
  $("#resultat").focus();
}

$("form").onsubmit = async e => {
  e.preventDefault();
  const nom = $("#nom").value.trim(), telephone = $("#telephone").value.trim(), mot = $("#message").value.trim();
  const erreur = !depart ? "Choisissez une date d'arrivée et une date de départ."
    : nom.length < 2 ? "Indiquez votre nom."
    : telephone.replace(/\D/g, "").length < 8 ? "Indiquez un numéro de téléphone complet." : "";
  $("#alerte").textContent = erreur;
  if (erreur) return;

  const sejour = `du ${enLettres(arrivee)} au ${enLettres(depart)} (${nuits()} nuit${nuits() > 1 ? "s" : ""}), pour ${nb} voyageur${nb > 1 ? "s" : ""}`;
  const sms = `Bonjour, je souhaite séjourner à La tanière du bois du loup ${sejour}.${mot ? "\n\n" + mot : ""}\n\nEst-ce disponible, et à quel tarif ? Merci !\n${nom}, ${telephone}`;
  if (!relie) return resultat("Votre message est prêt", sms, true);

  const bouton = $("#envoyer");
  bouton.disabled = true; bouton.textContent = "Envoi en cours…";
  try {
    await chargerNuits();
    if (!libre(arrivee, depart)) {
      arrivee = depart = null; dessiner();
      $("#alerte").textContent = "Ces dates viennent d'être prises. Choisissez-en d'autres.";
      return;
    }
    const { f, db } = await firebase();
    await f.addDoc(f.collection(db, "demandes"), {
      arrivee: cle(arrivee), depart: cle(depart), voyageurs: nb, nom, telephone, message: mot,
      statut: "nouvelle", creeLe: f.serverTimestamp()
    });
    resultat("Demande envoyée", `L'hôte vous recontactera au ${telephone} pour votre séjour ${sejour}.`, false);
    arrivee = depart = null; $("#message").value = ""; dessiner();
  } catch (err) {
    console.error(err);
    resultat("L'envoi n'a pas fonctionné. Envoyez plutôt ce message par SMS :", sms, true);
  } finally {
    bouton.disabled = false; bouton.textContent = "Envoyer ma demande";
  }
};
$("#copier").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("#texte").textContent);
    $("#alerte").textContent = "Message copié.";
  } catch {
    getSelection().selectAllChildren($("#texte"));
    $("#alerte").textContent = "Le texte est sélectionné, copiez-le avec Ctrl+C.";
  }
};

$("#annee").textContent = auj.getFullYear();
compter(0);
dessiner();
