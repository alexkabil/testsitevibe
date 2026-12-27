'use strict';
/* Porte d'entrée du carnet de voyage.
   Tout le contenu est chiffré (AES-256-GCM). La clé est calculée ici, dans le navigateur, à partir du
   mot de passe (PBKDF2-SHA-512) : rien n'est envoyé au serveur, et le mot de passe n'est écrit nulle part. */
(() => {
const $ = id => document.getElementById(id);
const PAGE = document.currentScript.dataset.page, SESSION = 'carnet-de-voyage', GARDEES = 40;
const lire = async (nom, options) => {
  const r = await fetch(`coffre/${nom}`, options);
  if (!r.ok) throw new Error(`${nom} : ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
};
const texte = o => new TextDecoder().decode(o);
const enBase64 = o => btoa(String.fromCharCode(...o)), deBase64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

let cle, index;
async function dechiffrer(nom, octets) {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: octets.subarray(0, 12), additionalData: new TextEncoder().encode(nom) }, cle, octets.subarray(12)));
}
async function deriver(motDePasse, { sel, tours }) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(motDePasse.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: deBase64(sel), iterations: tours }, base, 256));
}
async function ouvrirIndex(brute) {
  cle = await crypto.subtle.importKey('raw', brute, 'AES-GCM', false, ['decrypt']);
  const octets = await lire('index.bin', { cache: 'no-cache' });
  try { index = JSON.parse(texte(await dechiffrer('index.bin', octets))); return true; } catch { return false; }
}

// Fichiers déchiffrés : les derniers restent en mémoire, l'atlas des vignettes toujours.
const adresses = new Map(), enCours = new Map();
async function contenu(chemin) {
  const f = index[chemin];
  if (!f) throw new Error(`Fichier absent du coffre : ${chemin}`);
  const octets = await dechiffrer(f.nom, await lire(`${f.nom}?v=${f.v}`));
  if (!f.z) return octets;
  return new Uint8Array(await new Response(new Blob([octets]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
/** Adresse utilisable d'un fichier : tout de suite s'il est en mémoire, sinon une promesse. */
function adresse(chemin) {
  const connue = adresses.get(chemin);
  if (connue) { adresses.delete(chemin); adresses.set(chemin, connue); return connue; }
  if (!enCours.has(chemin)) enCours.set(chemin, contenu(chemin).then(o => {
    const u = URL.createObjectURL(new Blob([o], { type: index[chemin].type }));
    adresses.set(chemin, u);
    const images = [...adresses.keys()].filter(c => c.startsWith('images/') && !index[c].garder);
    if (images.length > GARDEES) { URL.revokeObjectURL(adresses.get(images[0])); adresses.delete(images[0]); }
    return u;
  }).finally(() => enCours.delete(chemin)));
  return enCours.get(chemin);
}

const lancer = src => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('script')); document.body.append(s); });
async function entrer() {
  const p = JSON.parse(texte(await contenu(PAGE)));
  const scripts = await Promise.all(p.scripts.map(async c => adresse(c)));
  await Promise.all(Object.keys(index).filter(c => index[c].garder).map(async c => adresse(c)));
  document.title = p.titre;
  $('porte').remove();
  document.body.insertAdjacentHTML('afterbegin', p.corps);
  window.COFFRE = { adresse };
  for (const s of scripts) await lancer(s);
}

const etat = (t, erreur = false) => { $('porte-etat').textContent = t; $('porte-etat').classList.toggle('erreur', erreur); };
const occupe = oui => { $('porte-ouvrir').disabled = oui; $('porte-mdp').readOnly = oui; };
const panne = e => { console.error(e); occupe(false); etat('Le carnet n’a pas pu être chargé. Vérifie ta connexion à Internet, puis réessaie.', true); };

$('porte-formulaire').addEventListener('submit', async ev => {
  ev.preventDefault();
  const champ = $('porte-mdp');
  if (!champ.value) { etat('Saisis le mot de passe.', true); champ.focus(); return; }
  occupe(true); etat('Ouverture…');
  try {
    const brute = await deriver(champ.value, JSON.parse(texte(await lire('cle.json', { cache: 'no-cache' }))));
    if (!await ouvrirIndex(brute)) { occupe(false); etat('Mot de passe incorrect.', true); champ.select(); return; }
    try { sessionStorage.setItem(SESSION, enBase64(brute)); } catch { /* navigation privée stricte : on redemandera */ }
    await entrer();
  } catch (e) { panne(e); }
});

(async () => {
  // Le navigateur ne déchiffre que sur une adresse sécurisée.
  if (!window.isSecureContext && location.protocol === 'http:') { location.replace(location.href.replace(/^http:/, 'https:')); return; }
  if (!window.crypto?.subtle || !window.DecompressionStream) { etat('Ce navigateur ne sait pas ouvrir cette page. Essaie avec une version récente.', true); return; }
  let brute = null;
  try { brute = sessionStorage.getItem(SESSION); } catch { /* idem */ }
  if (brute) {
    // Déjà ouvert dans cet onglet : pas besoin de ressaisir le mot de passe.
    etat('Ouverture…'); occupe(true);
    try { if (await ouvrirIndex(deBase64(brute))) return await entrer(); sessionStorage.removeItem(SESSION); etat(''); }
    catch (e) { return panne(e); }
  }
  occupe(false); $('porte-mdp').focus();
})();
})();
