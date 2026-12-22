/* Espace hôte : demandes de séjour et calendrier */
const $ = s => document.querySelector(s);
const VERSION = "https://www.gstatic.com/firebasejs/10.12.2/";
const dire = t => $("#alerte").textContent = t;
const lettres = c => new Date(c + "T12:00").toLocaleDateString("fr-BE", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
const cle = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
// Liste des nuits, sans le jour du départ
function nuitsEntre(a, b) {
  const liste = [];
  for (let d = new Date(a + "T12:00"); cle(d) < b; d.setDate(d.getDate() + 1)) liste.push(cle(d));
  return liste;
}

(async () => {
  if (firebaseConfig.apiKey.startsWith("COLLER")) return dire("Remplissez d'abord js/config.js avec la configuration de votre projet Firebase.");
  const [{ initializeApp }, A, F] = await Promise.all(["app", "auth", "firestore"].map(m => import(`${VERSION}firebase-${m}.js`)));
  const app = initializeApp(firebaseConfig), auth = A.getAuth(app), db = F.getFirestore(app);
  const calendrier = F.doc(db, "public", "calendrier");
  let demandes = [], arrets = [];

  A.onAuthStateChanged(auth, u => {
    arrets.forEach(a => a()); arrets = [];
    dire("");
    $("#connexion").hidden = Boolean(u);
    $("#sortir").hidden = !u;
    $("#panneau").hidden = $("#refus").hidden = true;
    if (!u) { demandes = []; $("#demandes").replaceChildren(); return; }
    arrets.push(F.onSnapshot(F.query(F.collection(db, "demandes"), F.orderBy("creeLe", "desc")), s => {
      demandes = s.docs.map(d => ({ id: d.id, ...d.data() }));
      $("#panneau").hidden = false;
      afficher();
    }, e => {
      if (e.code === "permission-denied") { $("#uid").textContent = u.uid; $("#refus").hidden = false; }
      else dire("Impossible de charger les demandes. Vérifiez votre connexion et rechargez la page.");
    }));
    arrets.push(F.onSnapshot(calendrier, s => {
      const futures = (s.exists() ? s.data().nuits : []).filter(n => n >= cle(new Date())).sort();
      $("#fermees").textContent = futures.length ? futures.map(lettres).join(", ") : "Aucune.";
    }, () => {}));
  });

  $("#connexion").onsubmit = async e => {
    e.preventDefault(); dire("Connexion…");
    try { await A.signInWithEmailAndPassword(auth, $("#email").value.trim(), $("#mdp").value); $("#mdp").value = ""; }
    catch { dire("Connexion refusée. Vérifiez l'adresse e-mail et le mot de passe."); }
  };
  $("#sortir").onclick = () => A.signOut(auth);

  // Change le calendrier (et la demande liée) en une seule opération
  const modifier = (calcul, id, changement) => F.runTransaction(db, async t => {
    const s = await t.get(calendrier);
    const nuits = calcul(new Set(s.exists() ? s.data().nuits : []));
    t.set(calendrier, { nuits: [...nuits].sort() });
    if (id) t.update(F.doc(db, "demandes", id), changement);
  });
  const agir = async (action, ok) => {
    try { await action(); dire(ok); }
    catch (e) { console.error(e); dire(e.message === "occupe" ? "Une de ces nuits est déjà fermée. Rouvrez-la d'abord ou refusez la demande." : "L'opération a échoué. Réessayez."); }
  };
  const accepter = d => agir(() => modifier(n => {
    const voulues = nuitsEntre(d.arrivee, d.depart);
    if (voulues.some(x => n.has(x))) throw new Error("occupe");
    voulues.forEach(x => n.add(x)); return n;
  }, d.id, { statut: "acceptée" }), `Séjour de ${d.nom} accepté. Pensez à le prévenir par téléphone.`);
  const annuler = d => agir(() => modifier(n => { nuitsEntre(d.arrivee, d.depart).forEach(x => n.delete(x)); return n; }, d.id, { statut: "annulée" }), "Séjour annulé, les nuits sont de nouveau libres.");
  const refuser = d => agir(() => F.updateDoc(F.doc(db, "demandes", d.id), { statut: "refusée" }), "Demande refusée.");
  const supprimer = d => agir(() => F.deleteDoc(F.doc(db, "demandes", d.id)), "Demande supprimée.");

  function bouton(texte, action, confirmer) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "bouton contour"; b.textContent = texte;
    b.onclick = () => {
      if (confirmer && !b.dataset.sur) { b.dataset.sur = 1; b.textContent = "Cliquez encore pour confirmer"; return; }
      b.disabled = true; action().finally(() => b.disabled = false);
    };
    return b;
  }
  const el = (nom, texte, classe = "") => Object.assign(document.createElement(nom), { textContent: texte, className: classe });

  function afficher() {
    $("#demandes").replaceChildren(...(demandes.length ? demandes.map(d => {
      const bloc = el("article", "", "demande"), actions = el("div", "", "actions");
      const tel = Object.assign(el("a", d.telephone), { href: "tel:" + d.telephone.replace(/[^\d+]/g, "") });
      const ligneTel = el("p", ""); ligneTel.append(tel);
      if (d.statut === "nouvelle") actions.append(bouton("Accepter", () => accepter(d)), bouton("Refuser", () => refuser(d)));
      else if (d.statut === "acceptée") actions.append(bouton("Annuler le séjour", () => annuler(d), true));
      if (d.statut !== "acceptée") actions.append(bouton("Supprimer", () => supprimer(d), true));
      bloc.append(el("h3", `${d.nom}, ${d.voyageurs} voyageur${d.voyageurs > 1 ? "s" : ""}`), el("p", d.statut, "statut"),
        el("p", `Du ${lettres(d.arrivee)} au ${lettres(d.depart)}`), ligneTel);
      if (d.message) bloc.append(el("p", d.message));
      bloc.append(actions);
      return bloc;
    }) : [el("p", "Aucune demande pour le moment.")]));
  }

  $("#blocage").onsubmit = e => {
    e.preventDefault();
    const du = $("#du").value, au = $("#au").value, fermer = e.submitter?.value !== "rouvrir";
    if (au <= du) return dire("Le jour du départ doit venir après la première nuit.");
    const choisies = nuitsEntre(du, au);
    if (choisies.length > 400) return dire("Choisissez une période de 400 nuits maximum.");
    const reservees = new Set(demandes.filter(d => d.statut === "acceptée").flatMap(d => nuitsEntre(d.arrivee, d.depart)));
    if (!fermer && choisies.some(n => reservees.has(n))) return dire("Un séjour accepté occupe ces dates. Annulez-le d'abord.");
    agir(() => modifier(n => { choisies.forEach(x => fermer ? n.add(x) : n.delete(x)); return n; }), fermer ? "Nuits fermées." : "Nuits rouvertes.");
  };
})().catch(e => { console.error(e); dire("Firebase ne démarre pas. Vérifiez js/config.js et votre connexion."); });
