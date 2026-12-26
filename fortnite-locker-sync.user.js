// ==UserScript==
// @name         Fortnite.GG • Locker Sync
// @name:it      Fortnite.GG • Sincronizza locker
// @namespace    local.fortnite.sync
// @version      1.11.0
// @description  Preview and selectively sync Epic Games cosmetics and Sprites with your own Fortnite.GG collections.
// @description:it Sincronizza cosmetici e Sprite con anteprima e conferma delle modifiche selezionate.
// @match        https://fortnite.gg/locker*
// @match        https://fortnite.gg/sprites*
// @inject-into  content
// @noframes
// @run-at       document-end
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @grant        GM.openInTab
// @connect      fortnite-api.com
// @connect      account-public-service-prod.ol.epicgames.com
// @connect      fortnite-public-service-prod11.ol.epicgames.com
// @connect      api.epicgames.dev
// @connect      gc.svc.live.fngw.ol.epicgames.com
// @connect      prod.fn-api.cc
// @updateURL    https://raw.githubusercontent.com/cezzre/fortnite-gg-locker-sync/main/fortnite-locker-sync.meta.js
// @downloadURL  https://raw.githubusercontent.com/cezzre/fortnite-gg-locker-sync/main/fortnite-locker-sync.user.js
// @license      MIT
// ==/UserScript==
/* Locker sync adaptation of https://github.com/ItsReepze/fngg-locker-importer v4.1.1
MIT License
Copyright (c) 2026 ItsReepze
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(() => {
'use strict';
const config=Object.freeze({
  minCatalogEntries:20000,
  maxEncodedLength:31000,
  requestTimeoutMs:60000,
  snapshotTimeoutMs:9000,
  renderIdleTimeoutMs:7000,
  sessionFallbackSeconds:7200,
  sessionSafetyMarginMs:30000
});
// UI translations are bundled locally; no locale files are downloaded.
const supportedLanguages=Object.freeze(['en','ar','de','es','es-419','fr','it','ja','ko','pl','pt-BR','ru','tr']);
function normalizeLanguage(raw){
  const tag=String(raw||'').trim().replace(/_/g,'-').toLowerCase();
  const exact=supportedLanguages.find(code=>code.toLowerCase()===tag);
  if(exact)return exact;
  if(/^es-(419|la|mx|ar|co|cl|pe|ve)(-|$)/.test(tag))return 'es-419';
  const base=tag.split('-')[0];
  if(base==='pt')return 'pt-BR';
  return supportedLanguages.includes(base)?base:null;
}
const lang=normalizeLanguage(document.documentElement.lang)||normalizeLanguage(navigator.language)||'en';
const translations={
  "ar": {
    "Invalid locker link.": "رابط الخزانة غير صالح.",
    "Open your own locker.": "افتح خزانتك الخاصة.",
    "Open your own locker using its Fortnite.GG link.": "افتح خزانتك الخاصة من رابطها على Fortnite.GG.",
    "Canceled": "تم الإلغاء",
    "Could not connect to ": "تعذر الاتصال بـ ",
    "Request timed out: ": "انتهت مهلة الطلب إلى ",
    "Invalid Epic Games link": "رابط Epic Games غير صالح",
    "Waiting for Epic Games to confirm sign-in…": "في انتظار تأكيد تسجيل الدخول من Epic Games…",
    "Checking Epic Games sign-in…": "جارٍ التحقق من تسجيل الدخول إلى Epic Games…",
    "Invalid session": "الجلسة غير صالحة",
    "Sign-in expired. Try again.": "انتهت صلاحية تسجيل الدخول. حاول مجددًا.",
    "Locker items unavailable.": "عناصر الخزانة غير متاحة.",
    "Incomplete locker. Clear filters and reload.": "الخزانة غير مكتملة. أزل عوامل التصفية وأعد تحميل الصفحة.",
    "Incomplete catalog.": "الكتالوج غير مكتمل.",
    "No cosmetics could be mapped. Try again after the catalog updates.": "تعذرت مطابقة عناصر الزينة. حاول مجددًا بعد تحديث الكتالوج.",
    "Incomplete locker data.": "بيانات الخزانة غير مكتملة.",
    "Invalid item list.": "قائمة العناصر غير صالحة.",
    "Invalid Epic profile creation date.": "تاريخ إنشاء ملف Epic غير صالح.",
    "Import link too long.": "رابط الاستيراد طويل جدًا.",
    "Incomplete profile.": "الملف غير مكتمل.",
    "Epic profile does not match the signed-in account.": "ملف Epic لا يطابق الحساب الذي سجلت الدخول إليه.",
    "Reading locker… ": "جارٍ قراءة الخزانة… ",
    "Invalid or duplicate IDs. ": "معرّفات غير صالحة أو مكررة. ",
    "Incomplete locker. ": "الخزانة غير مكتملة. ",
    "Items read: ": "العناصر المقروءة: ",
    "Jam Track": "مقطوعة موسيقية",
    "Banner": "راية",
    "Import not confirmed. The iframe may be blocked. Reload your locker before retrying.": "لم يتم تأكيد الاستيراد. قد يكون إطار iframe محظورًا. أعد تحميل خزانتك قبل المحاولة مجددًا.",
    " Last read error: ": " آخر خطأ في القراءة: ",
    "Import": "استيراد",
    "Import from Epic Games": "الاستيراد من Epic Games",
    "Cancel": "إلغاء",
    "Import (": "استيراد (",
    "Deselect all": "إلغاء تحديد الكل",
    "Select all": "تحديد الكل",
    "Selected: ": "العناصر المحددة: ",
    "Details ↗": "التفاصيل ↗",
    " · ID only": " · المعرّف فقط",
    "Checking locker…": "جارٍ التحقق من الخزانة…",
    "Locker changed. Reload and try again.": "تغيرت الخزانة. أعد تحميل الصفحة وحاول مجددًا.",
    "Connecting to Epic Games…": "جارٍ الاتصال بـ Epic Games…",
    "Comparing items with Fortnite.GG…": "جارٍ مقارنة العناصر مع Fortnite.GG…",
    " Unmatched IDs skipped: ": " المعرّفات غير المطابقة التي تم تخطيها: ",
    "No new items found.": "لم يتم العثور على عناصر جديدة.",
    "Loading item names and types…": "جارٍ تحميل الأسماء والفئات…",
    "New items: ": "العناصر الجديدة: ",
    "Epic account: ": "حساب Epic: ",
    " · Fortnite.GG locker #": " · خزانة Fortnite.GG رقم ",
    "Select items to add.": "حدد العناصر التي تريد إضافتها.",
    "Session expired. Start a new import.": "انتهت صلاحية الجلسة. ابدأ عملية استيراد جديدة.",
    "Checking the latest locker…": "جارٍ التحقق من أحدث نسخة للخزانة…",
    "Selected items are already in your locker.": "العناصر المحددة موجودة بالفعل في خزانتك.",
    "Preparing import link…": "جارٍ تجهيز رابط الاستيراد…",
    "Importing": "جارٍ الاستيراد",
    "Waiting for Fortnite.GG to confirm…": "في انتظار التأكيد من Fortnite.GG…",
    "Locker updated": "تم تحديث الخزانة",
    "Items added: ": "العناصر المضافة: ",
    ". Total: ": ". الإجمالي: ",
    "Another tab is already checking your locker.": "تتحقق علامة تبويب أخرى من خزانتك بالفعل.",
    "Check your locker": "تحقق من خزانتك",
    "Import stopped": "تم إيقاف الاستيراد",
    "Reload": "إعادة التحميل",
    "Close": "إغلاق"
  },
  "de": {
    "Invalid locker link.": "Ungültiger Spind-Link.",
    "Open your own locker.": "Öffne deinen eigenen Spind.",
    "Open your own locker using its Fortnite.GG link.": "Öffne deinen eigenen Spind über seinen Fortnite.GG-Link.",
    "Canceled": "Abgebrochen",
    "Could not connect to ": "Verbindung nicht möglich zu ",
    "Request timed out: ": "Zeitüberschreitung bei der Anfrage an ",
    "Invalid Epic Games link": "Ungültiger Epic-Games-Link",
    "Waiting for Epic Games to confirm sign-in…": "Warte auf die Anmeldebestätigung von Epic Games…",
    "Checking Epic Games sign-in…": "Epic-Games-Anmeldung wird überprüft…",
    "Invalid session": "Ungültige Sitzung",
    "Sign-in expired. Try again.": "Anmeldung abgelaufen. Versuche es erneut.",
    "Locker items unavailable.": "Spind-Gegenstände nicht verfügbar.",
    "Incomplete locker. Clear filters and reload.": "Spind unvollständig. Entferne die Filter und lade die Seite neu.",
    "Incomplete catalog.": "Unvollständiger Katalog.",
    "No cosmetics could be mapped. Try again after the catalog updates.": "Keine kosmetischen Gegenstände konnten zugeordnet werden. Versuche es nach einer Katalogaktualisierung erneut.",
    "Incomplete locker data.": "Unvollständige Spind-Daten.",
    "Invalid item list.": "Ungültige Gegenstandsliste.",
    "Invalid Epic profile creation date.": "Ungültiges Erstellungsdatum des Epic-Profils.",
    "Import link too long.": "Import-Link zu lang.",
    "Incomplete profile.": "Unvollständiges Profil.",
    "Epic profile does not match the signed-in account.": "Das Epic-Profil gehört nicht zum angemeldeten Konto.",
    "Reading locker… ": "Spind wird gelesen… ",
    "Invalid or duplicate IDs. ": "Ungültige oder doppelte IDs. ",
    "Incomplete locker. ": "Unvollständiger Spind. ",
    "Items read: ": "Gelesene Gegenstände: ",
    "Jam Track": "Jam-Track",
    "Banner": "Banner",
    "Import not confirmed. The iframe may be blocked. Reload your locker before retrying.": "Import nicht bestätigt. Der iframe ist möglicherweise blockiert. Lade deinen Spind neu, bevor du es erneut versuchst.",
    " Last read error: ": " Letzter Lesefehler: ",
    "Import": "Importieren",
    "Import from Epic Games": "Von Epic Games importieren",
    "Cancel": "Abbrechen",
    "Import (": "Importieren (",
    "Deselect all": "Auswahl aufheben",
    "Select all": "Alle auswählen",
    "Selected: ": "Ausgewählt: ",
    "Details ↗": "Details ↗",
    " · ID only": " · nur ID",
    "Checking locker…": "Spind wird überprüft…",
    "Locker changed. Reload and try again.": "Spind geändert. Lade die Seite neu und versuche es erneut.",
    "Connecting to Epic Games…": "Verbindung zu Epic Games wird hergestellt…",
    "Comparing items with Fortnite.GG…": "Gegenstände werden mit Fortnite.GG verglichen…",
    " Unmatched IDs skipped: ": " Übersprungene, nicht zugeordnete IDs: ",
    "No new items found.": "Keine neuen Gegenstände gefunden.",
    "Loading item names and types…": "Namen und Kategorien werden geladen…",
    "New items: ": "Neue Gegenstände: ",
    "Epic account: ": "Epic-Konto: ",
    " · Fortnite.GG locker #": " · Fortnite.GG-Spind #",
    "Select items to add.": "Wähle die hinzuzufügenden Gegenstände aus.",
    "Session expired. Start a new import.": "Sitzung abgelaufen. Starte einen neuen Import.",
    "Checking the latest locker…": "Aktueller Spind wird überprüft…",
    "Selected items are already in your locker.": "Die ausgewählten Gegenstände sind bereits in deinem Spind.",
    "Preparing import link…": "Import-Link wird vorbereitet…",
    "Importing": "Import läuft",
    "Waiting for Fortnite.GG to confirm…": "Warte auf die Bestätigung von Fortnite.GG…",
    "Locker updated": "Spind aktualisiert",
    "Items added: ": "Hinzugefügte Gegenstände: ",
    ". Total: ": ". Gesamt: ",
    "Another tab is already checking your locker.": "Ein anderer Tab überprüft deinen Spind bereits.",
    "Check your locker": "Überprüfe deinen Spind",
    "Import stopped": "Import angehalten",
    "Reload": "Neu laden",
    "Close": "Schließen"
  },
  "es": {
    "Invalid locker link.": "Enlace de taquilla no válido.",
    "Open your own locker.": "Abre tu propia taquilla.",
    "Open your own locker using its Fortnite.GG link.": "Abre tu propia taquilla desde su enlace de Fortnite.GG.",
    "Canceled": "Cancelado",
    "Could not connect to ": "No se pudo conectar con ",
    "Request timed out: ": "Se agotó el tiempo de la solicitud a ",
    "Invalid Epic Games link": "Enlace de Epic Games no válido",
    "Waiting for Epic Games to confirm sign-in…": "Esperando a que Epic Games confirme el inicio de sesión…",
    "Checking Epic Games sign-in…": "Comprobando el inicio de sesión en Epic Games…",
    "Invalid session": "Sesión no válida",
    "Sign-in expired. Try again.": "El inicio de sesión ha caducado. Inténtalo de nuevo.",
    "Locker items unavailable.": "No se pueden obtener los objetos de la taquilla.",
    "Incomplete locker. Clear filters and reload.": "Taquilla incompleta. Quita los filtros y recarga la página.",
    "Incomplete catalog.": "Catálogo incompleto.",
    "No cosmetics could be mapped. Try again after the catalog updates.": "No se pudo identificar ningún cosmético. Inténtalo de nuevo cuando se actualice el catálogo.",
    "Incomplete locker data.": "Datos de la taquilla incompletos.",
    "Invalid item list.": "Lista de objetos no válida.",
    "Invalid Epic profile creation date.": "Fecha de creación del perfil de Epic no válida.",
    "Import link too long.": "El enlace de importación es demasiado largo.",
    "Incomplete profile.": "Perfil incompleto.",
    "Epic profile does not match the signed-in account.": "El perfil de Epic no corresponde a la cuenta conectada.",
    "Reading locker… ": "Leyendo la taquilla… ",
    "Invalid or duplicate IDs. ": "ID no válidos o duplicados. ",
    "Incomplete locker. ": "Taquilla incompleta. ",
    "Items read: ": "Objetos leídos: ",
    "Jam Track": "Tema de improvisación",
    "Banner": "Estandarte",
    "Import not confirmed. The iframe may be blocked. Reload your locker before retrying.": "Importación sin confirmar. Es posible que el iframe esté bloqueado. Recarga la taquilla antes de volver a intentarlo.",
    " Last read error: ": " Último error de lectura: ",
    "Import": "Importar",
    "Import from Epic Games": "Importar desde Epic Games",
    "Cancel": "Cancelar",
    "Import (": "Importar (",
    "Deselect all": "Deseleccionar todo",
    "Select all": "Seleccionar todo",
    "Selected: ": "Seleccionados: ",
    "Details ↗": "Detalles ↗",
    " · ID only": " · solo ID",
    "Checking locker…": "Comprobando la taquilla…",
    "Locker changed. Reload and try again.": "La taquilla ha cambiado. Recarga la página e inténtalo de nuevo.",
    "Connecting to Epic Games…": "Conectando con Epic Games…",
    "Comparing items with Fortnite.GG…": "Comparando objetos con Fortnite.GG…",
    " Unmatched IDs skipped: ": " ID sin identificar omitidos: ",
    "No new items found.": "No se han encontrado objetos nuevos.",
    "Loading item names and types…": "Cargando nombres y categorías…",
    "New items: ": "Objetos nuevos: ",
    "Epic account: ": "Cuenta de Epic: ",
    " · Fortnite.GG locker #": " · Taquilla de Fortnite.GG #",
    "Select items to add.": "Selecciona los objetos que quieras añadir.",
    "Session expired. Start a new import.": "La sesión ha caducado. Inicia una nueva importación.",
    "Checking the latest locker…": "Comprobando la taquilla actualizada…",
    "Selected items are already in your locker.": "Los objetos seleccionados ya están en tu taquilla.",
    "Preparing import link…": "Preparando el enlace de importación…",
    "Importing": "Importando",
    "Waiting for Fortnite.GG to confirm…": "Esperando la confirmación de Fortnite.GG…",
    "Locker updated": "Taquilla actualizada",
    "Items added: ": "Objetos añadidos: ",
    ". Total: ": ". Total: ",
    "Another tab is already checking your locker.": "Ya hay otra pestaña comprobando tu taquilla.",
    "Check your locker": "Comprueba tu taquilla",
    "Import stopped": "Importación detenida",
    "Reload": "Recargar",
    "Close": "Cerrar"
  },
  "es-419": {
    "Invalid locker link.": "Enlace de casillero no válido.",
    "Open your own locker.": "Abre tu propio casillero.",
    "Open your own locker using its Fortnite.GG link.": "Abre tu propio casillero desde su enlace de Fortnite.GG.",
    "Canceled": "Cancelado",
    "Could not connect to ": "No se pudo conectar con ",
    "Request timed out: ": "Se agotó el tiempo de la solicitud a ",
    "Invalid Epic Games link": "Enlace de Epic Games no válido",
    "Waiting for Epic Games to confirm sign-in…": "Esperando a que Epic Games confirme el inicio de sesión…",
    "Checking Epic Games sign-in…": "Comprobando el inicio de sesión en Epic Games…",
    "Invalid session": "Sesión no válida",
    "Sign-in expired. Try again.": "El inicio de sesión venció. Inténtalo de nuevo.",
    "Locker items unavailable.": "No se pueden obtener los objetos del casillero.",
    "Incomplete locker. Clear filters and reload.": "Casillero incompleto. Borra los filtros y recarga la página.",
    "Incomplete catalog.": "Catálogo incompleto.",
    "No cosmetics could be mapped. Try again after the catalog updates.": "No se pudo identificar ningún cosmético. Inténtalo de nuevo cuando se actualice el catálogo.",
    "Incomplete locker data.": "Datos del casillero incompletos.",
    "Invalid item list.": "Lista de objetos no válida.",
    "Invalid Epic profile creation date.": "Fecha de creación del perfil de Epic no válida.",
    "Import link too long.": "El enlace de importación es demasiado largo.",
    "Incomplete profile.": "Perfil incompleto.",
    "Epic profile does not match the signed-in account.": "El perfil de Epic no corresponde a la cuenta conectada.",
    "Reading locker… ": "Leyendo el casillero… ",
    "Invalid or duplicate IDs. ": "ID no válidos o duplicados. ",
    "Incomplete locker. ": "Casillero incompleto. ",
    "Items read: ": "Objetos leídos: ",
    "Jam Track": "Pista de improvisación",
    "Banner": "Estandarte",
    "Import not confirmed. The iframe may be blocked. Reload your locker before retrying.": "Importación sin confirmar. Es posible que el iframe esté bloqueado. Recarga el casillero antes de volver a intentarlo.",
    " Last read error: ": " Último error de lectura: ",
    "Import": "Importar",
    "Import from Epic Games": "Importar desde Epic Games",
    "Cancel": "Cancelar",
    "Import (": "Importar (",
    "Deselect all": "Deseleccionar todo",
    "Select all": "Seleccionar todo",
    "Selected: ": "Seleccionados: ",
    "Details ↗": "Detalles ↗",
    " · ID only": " · solo ID",
    "Checking locker…": "Comprobando el casillero…",
    "Locker changed. Reload and try again.": "El casillero cambió. Recarga la página e inténtalo de nuevo.",
    "Connecting to Epic Games…": "Conectando con Epic Games…",
    "Comparing items with Fortnite.GG…": "Comparando objetos con Fortnite.GG…",
    " Unmatched IDs skipped: ": " ID sin identificar omitidos: ",
    "No new items found.": "No se encontraron objetos nuevos.",
    "Loading item names and types…": "Cargando nombres y categorías…",
    "New items: ": "Objetos nuevos: ",
    "Epic account: ": "Cuenta de Epic: ",
    " · Fortnite.GG locker #": " · Casillero de Fortnite.GG #",
    "Select items to add.": "Selecciona los objetos que quieras agregar.",
    "Session expired. Start a new import.": "La sesión venció. Inicia una nueva importación.",
    "Checking the latest locker…": "Comprobando el casillero actualizado…",
    "Selected items are already in your locker.": "Los objetos seleccionados ya están en tu casillero.",
    "Preparing import link…": "Preparando el enlace de importación…",
    "Importing": "Importando",
    "Waiting for Fortnite.GG to confirm…": "Esperando la confirmación de Fortnite.GG…",
    "Locker updated": "Casillero actualizado",
    "Items added: ": "Objetos agregados: ",
    ". Total: ": ". Total: ",
    "Another tab is already checking your locker.": "Ya hay otra pestaña comprobando tu casillero.",
    "Check your locker": "Comprueba tu casillero",
    "Import stopped": "Importación detenida",
    "Reload": "Recargar",
    "Close": "Cerrar"
  },
  "fr": {
    "Invalid locker link.": "Lien de casier invalide.",
    "Open your own locker.": "Ouvrez votre propre casier.",
    "Open your own locker using its Fortnite.GG link.": "Ouvrez votre propre casier depuis son lien Fortnite.GG.",
    "Canceled": "Annulé",
    "Could not connect to ": "Connexion impossible à ",
    "Request timed out: ": "Délai de la requête dépassé pour ",
    "Invalid Epic Games link": "Lien Epic Games invalide",
    "Waiting for Epic Games to confirm sign-in…": "En attente de la confirmation de connexion par Epic Games…",
    "Checking Epic Games sign-in…": "Vérification de la connexion Epic Games…",
    "Invalid session": "Session invalide",
    "Sign-in expired. Try again.": "La connexion a expiré. Réessayez.",
    "Locker items unavailable.": "Objets du casier indisponibles.",
    "Incomplete locker. Clear filters and reload.": "Casier incomplet. Effacez les filtres et rechargez la page.",
    "Incomplete catalog.": "Catalogue incomplet.",
    "No cosmetics could be mapped. Try again after the catalog updates.": "Aucun cosmétique n’a pu être identifié. Réessayez après la mise à jour du catalogue.",
    "Incomplete locker data.": "Données du casier incomplètes.",
    "Invalid item list.": "Liste d’objets invalide.",
    "Invalid Epic profile creation date.": "Date de création du profil Epic invalide.",
    "Import link too long.": "Lien d’importation trop long.",
    "Incomplete profile.": "Profil incomplet.",
    "Epic profile does not match the signed-in account.": "Le profil Epic ne correspond pas au compte connecté.",
    "Reading locker… ": "Lecture du casier… ",
    "Invalid or duplicate IDs. ": "Identifiants invalides ou en double. ",
    "Incomplete locker. ": "Casier incomplet. ",
    "Items read: ": "Objets lus : ",
    "Jam Track": "Piste musicale",
    "Banner": "Bannière",
    "Import not confirmed. The iframe may be blocked. Reload your locker before retrying.": "Importation non confirmée. L’iframe est peut-être bloquée. Rechargez votre casier avant de réessayer.",
    " Last read error: ": " Dernière erreur de lecture : ",
    "Import": "Importer",
    "Import from Epic Games": "Importer depuis Epic Games",
    "Cancel": "Annuler",
    "Import (": "Importer (",
    "Deselect all": "Tout désélectionner",
    "Select all": "Tout sélectionner",
    "Selected: ": "Sélectionnés : ",
    "Details ↗": "Détails ↗",
    " · ID only": " · ID uniquement",
    "Checking locker…": "Vérification du casier…",
    "Locker changed. Reload and try again.": "Le casier a changé. Rechargez la page et réessayez.",
    "Connecting to Epic Games…": "Connexion à Epic Games…",
    "Comparing items with Fortnite.GG…": "Comparaison des objets avec Fortnite.GG…",
    " Unmatched IDs skipped: ": " Identifiants non reconnus ignorés : ",
    "No new items found.": "Aucun nouvel objet trouvé.",
    "Loading item names and types…": "Chargement des noms et des catégories…",
    "New items: ": "Nouveaux objets : ",
    "Epic account: ": "Compte Epic : ",
    " · Fortnite.GG locker #": " · Casier Fortnite.GG n°",
    "Select items to add.": "Sélectionnez les objets à ajouter.",
    "Session expired. Start a new import.": "La session a expiré. Lancez une nouvelle importation.",
    "Checking the latest locker…": "Vérification du casier actualisé…",
    "Selected items are already in your locker.": "Les objets sélectionnés sont déjà dans votre casier.",
    "Preparing import link…": "Préparation du lien d’importation…",
    "Importing": "Importation",
    "Waiting for Fortnite.GG to confirm…": "En attente de la confirmation de Fortnite.GG…",
    "Locker updated": "Casier mis à jour",
    "Items added: ": "Objets ajoutés : ",
    ". Total: ": ". Total : ",
    "Another tab is already checking your locker.": "Un autre onglet vérifie déjà votre casier.",
    "Check your locker": "Vérifiez votre casier",
    "Import stopped": "Importation arrêtée",
    "Reload": "Recharger",
    "Close": "Fermer"
  },
  "ja": {
    "Invalid locker link.": "ロッカーのリンクが無効です。",
    "Open your own locker.": "自分のロッカーを開いてください。",
    "Open your own locker using its Fortnite.GG link.": "Fortnite.GGのロッカーリンクから自分のロッカーを開いてください。",
    "Canceled": "キャンセルしました",
    "Could not connect to ": "接続できませんでした: ",
    "Request timed out: ": "リクエストがタイムアウトしました: ",
    "Invalid Epic Games link": "Epic Gamesのリンクが無効です",
    "Waiting for Epic Games to confirm sign-in…": "Epic Gamesによるサインインの確認を待っています…",
    "Checking Epic Games sign-in…": "Epic Gamesへのサインインを確認しています…",
    "Invalid session": "セッションが無効です",
    "Sign-in expired. Try again.": "サインインの有効期限が切れました。もう一度お試しください。",
    "Locker items unavailable.": "ロッカーのアイテムを取得できません。",
    "Incomplete locker. Clear filters and reload.": "ロッカーの読み込みが不完全です。フィルターを解除して再読み込みしてください。",
    "Incomplete catalog.": "カタログが不完全です。",
    "No cosmetics could be mapped. Try again after the catalog updates.": "コスメティックを照合できませんでした。カタログの更新後にもう一度お試しください。",
    "Incomplete locker data.": "ロッカーのデータが不完全です。",
    "Invalid item list.": "アイテムリストが無効です。",
    "Invalid Epic profile creation date.": "Epicプロフィールの作成日が無効です。",
    "Import link too long.": "インポートリンクが長すぎます。",
    "Incomplete profile.": "プロフィールが不完全です。",
    "Epic profile does not match the signed-in account.": "Epicプロフィールがサインイン中のアカウントと一致しません。",
    "Reading locker… ": "ロッカーを読み込んでいます… ",
    "Invalid or duplicate IDs. ": "IDが無効または重複しています。 ",
    "Incomplete locker. ": "ロッカーが不完全です。 ",
    "Items read: ": "読み込んだアイテム数: ",
    "Jam Track": "ジャムトラック",
    "Banner": "バナー",
    "Import not confirmed. The iframe may be blocked. Reload your locker before retrying.": "インポートを確認できませんでした。iframeがブロックされている可能性があります。再試行する前にロッカーを再読み込みしてください。",
    " Last read error: ": " 最後の読み込みエラー: ",
    "Import": "インポート",
    "Import from Epic Games": "Epic Gamesからインポート",
    "Cancel": "キャンセル",
    "Import (": "インポート (",
    "Deselect all": "すべて選択解除",
    "Select all": "すべて選択",
    "Selected: ": "選択済み: ",
    "Details ↗": "詳細 ↗",
    " · ID only": " · IDのみ",
    "Checking locker…": "ロッカーを確認しています…",
    "Locker changed. Reload and try again.": "ロッカーが変更されました。再読み込みしてもう一度お試しください。",
    "Connecting to Epic Games…": "Epic Gamesに接続しています…",
    "Comparing items with Fortnite.GG…": "アイテムをFortnite.GGと比較しています…",
    " Unmatched IDs skipped: ": " スキップした未認識のID: ",
    "No new items found.": "新しいアイテムは見つかりませんでした。",
    "Loading item names and types…": "名前とカテゴリーを読み込んでいます…",
    "New items: ": "新しいアイテム: ",
    "Epic account: ": "Epicアカウント: ",
    " · Fortnite.GG locker #": " · Fortnite.GGロッカー #",
    "Select items to add.": "追加するアイテムを選択してください。",
    "Session expired. Start a new import.": "セッションの有効期限が切れました。新しくインポートを開始してください。",
    "Checking the latest locker…": "最新のロッカーを確認しています…",
    "Selected items are already in your locker.": "選択したアイテムはすでにロッカーにあります。",
    "Preparing import link…": "インポートリンクを準備しています…",
    "Importing": "インポート中",
    "Waiting for Fortnite.GG to confirm…": "Fortnite.GGの確認を待っています…",
    "Locker updated": "ロッカーを更新しました",
    "Items added: ": "追加したアイテム数: ",
    ". Total: ": ". 合計: ",
    "Another tab is already checking your locker.": "別のタブですでにロッカーを確認しています。",
    "Check your locker": "ロッカーを確認してください",
    "Import stopped": "インポートを停止しました",
    "Reload": "再読み込み",
    "Close": "閉じる"
  },
  "ko": {
    "Invalid locker link.": "보관함 링크가 올바르지 않습니다.",
    "Open your own locker.": "자신의 보관함을 열어 주세요.",
    "Open your own locker using its Fortnite.GG link.": "Fortnite.GG 보관함 링크로 자신의 보관함을 열어 주세요.",
    "Canceled": "취소됨",
    "Could not connect to ": "연결할 수 없습니다: ",
    "Request timed out: ": "요청 시간이 초과되었습니다: ",
    "Invalid Epic Games link": "Epic Games 링크가 올바르지 않습니다",
    "Waiting for Epic Games to confirm sign-in…": "Epic Games 로그인 확인을 기다리는 중…",
    "Checking Epic Games sign-in…": "Epic Games 로그인 확인 중…",
    "Invalid session": "세션이 올바르지 않습니다",
    "Sign-in expired. Try again.": "로그인 시간이 만료되었습니다. 다시 시도해 주세요.",
    "Locker items unavailable.": "보관함 아이템을 가져올 수 없습니다.",
    "Incomplete locker. Clear filters and reload.": "보관함을 완전히 불러오지 못했습니다. 필터를 지우고 새로고침해 주세요.",
    "Incomplete catalog.": "카탈로그가 불완전합니다.",
    "No cosmetics could be mapped. Try again after the catalog updates.": "일치하는 꾸미기 아이템을 찾지 못했습니다. 카탈로그 업데이트 후 다시 시도해 주세요.",
    "Incomplete locker data.": "보관함 데이터가 불완전합니다.",
    "Invalid item list.": "아이템 목록이 올바르지 않습니다.",
    "Invalid Epic profile creation date.": "Epic 프로필 생성 날짜가 올바르지 않습니다.",
    "Import link too long.": "가져오기 링크가 너무 깁니다.",
    "Incomplete profile.": "프로필이 불완전합니다.",
    "Epic profile does not match the signed-in account.": "Epic 프로필이 로그인한 계정과 일치하지 않습니다.",
    "Reading locker… ": "보관함 읽는 중… ",
    "Invalid or duplicate IDs. ": "올바르지 않거나 중복된 ID입니다. ",
    "Incomplete locker. ": "보관함이 불완전합니다. ",
    "Items read: ": "읽은 아이템 수: ",
    "Jam Track": "잼 트랙",
    "Banner": "배너",
    "Import not confirmed. The iframe may be blocked. Reload your locker before retrying.": "가져오기를 확인하지 못했습니다. iframe이 차단되었을 수 있습니다. 다시 시도하기 전에 보관함을 새로고침해 주세요.",
    " Last read error: ": " 마지막 읽기 오류: ",
    "Import": "가져오기",
    "Import from Epic Games": "Epic Games에서 가져오기",
    "Cancel": "취소",
    "Import (": "가져오기 (",
    "Deselect all": "모두 선택 해제",
    "Select all": "모두 선택",
    "Selected: ": "선택됨: ",
    "Details ↗": "자세히 ↗",
    " · ID only": " · ID만 표시",
    "Checking locker…": "보관함 확인 중…",
    "Locker changed. Reload and try again.": "보관함이 변경되었습니다. 새로고침한 후 다시 시도해 주세요.",
    "Connecting to Epic Games…": "Epic Games에 연결 중…",
    "Comparing items with Fortnite.GG…": "Fortnite.GG와 아이템 비교 중…",
    " Unmatched IDs skipped: ": " 건너뛴 미인식 ID 수: ",
    "No new items found.": "새 아이템을 찾지 못했습니다.",
    "Loading item names and types…": "이름과 카테고리를 불러오는 중…",
    "New items: ": "새 아이템: ",
    "Epic account: ": "Epic 계정: ",
    " · Fortnite.GG locker #": " · Fortnite.GG 보관함 #",
    "Select items to add.": "추가할 아이템을 선택해 주세요.",
    "Session expired. Start a new import.": "세션이 만료되었습니다. 새 가져오기를 시작해 주세요.",
    "Checking the latest locker…": "최신 보관함 확인 중…",
    "Selected items are already in your locker.": "선택한 아이템이 이미 보관함에 있습니다.",
    "Preparing import link…": "가져오기 링크 준비 중…",
    "Importing": "가져오는 중",
    "Waiting for Fortnite.GG to confirm…": "Fortnite.GG 확인을 기다리는 중…",
    "Locker updated": "보관함 업데이트 완료",
    "Items added: ": "추가된 아이템 수: ",
    ". Total: ": ". 총합: ",
    "Another tab is already checking your locker.": "다른 탭에서 이미 보관함을 확인하고 있습니다.",
    "Check your locker": "보관함을 확인해 주세요",
    "Import stopped": "가져오기 중단됨",
    "Reload": "새로고침",
    "Close": "닫기"
  },
  "pl": {
    "Invalid locker link.": "Nieprawidłowy link do szafki.",
    "Open your own locker.": "Otwórz własną szafkę.",
    "Open your own locker using its Fortnite.GG link.": "Otwórz własną szafkę za pomocą jej linku Fortnite.GG.",
    "Canceled": "Anulowano",
    "Could not connect to ": "Nie udało się połączyć z ",
    "Request timed out: ": "Upłynął limit czasu żądania do ",
    "Invalid Epic Games link": "Nieprawidłowy link Epic Games",
    "Waiting for Epic Games to confirm sign-in…": "Oczekiwanie na potwierdzenie logowania przez Epic Games…",
    "Checking Epic Games sign-in…": "Sprawdzanie logowania do Epic Games…",
    "Invalid session": "Nieprawidłowa sesja",
    "Sign-in expired. Try again.": "Logowanie wygasło. Spróbuj ponownie.",
    "Locker items unavailable.": "Przedmioty z szafki są niedostępne.",
    "Incomplete locker. Clear filters and reload.": "Niekompletna szafka. Usuń filtry i odśwież stronę.",
    "Incomplete catalog.": "Niekompletny katalog.",
    "No cosmetics could be mapped. Try again after the catalog updates.": "Nie udało się dopasować żadnych przedmiotów kosmetycznych. Spróbuj ponownie po aktualizacji katalogu.",
    "Incomplete locker data.": "Niekompletne dane szafki.",
    "Invalid item list.": "Nieprawidłowa lista przedmiotów.",
    "Invalid Epic profile creation date.": "Nieprawidłowa data utworzenia profilu Epic.",
    "Import link too long.": "Link importu jest zbyt długi.",
    "Incomplete profile.": "Niekompletny profil.",
    "Epic profile does not match the signed-in account.": "Profil Epic nie należy do zalogowanego konta.",
    "Reading locker… ": "Odczytywanie szafki… ",
    "Invalid or duplicate IDs. ": "Nieprawidłowe lub powtórzone identyfikatory. ",
    "Incomplete locker. ": "Niekompletna szafka. ",
    "Items read: ": "Odczytane przedmioty: ",
    "Jam Track": "Utwór jamowy",
    "Banner": "Sztandar",
    "Import not confirmed. The iframe may be blocked. Reload your locker before retrying.": "Import nie został potwierdzony. Ramka iframe może być zablokowana. Odśwież szafkę przed ponowną próbą.",
    " Last read error: ": " Ostatni błąd odczytu: ",
    "Import": "Importuj",
    "Import from Epic Games": "Importuj z Epic Games",
    "Cancel": "Anuluj",
    "Import (": "Importuj (",
    "Deselect all": "Odznacz wszystko",
    "Select all": "Zaznacz wszystko",
    "Selected: ": "Wybrano: ",
    "Details ↗": "Szczegóły ↗",
    " · ID only": " · tylko ID",
    "Checking locker…": "Sprawdzanie szafki…",
    "Locker changed. Reload and try again.": "Szafka się zmieniła. Odśwież stronę i spróbuj ponownie.",
    "Connecting to Epic Games…": "Łączenie z Epic Games…",
    "Comparing items with Fortnite.GG…": "Porównywanie przedmiotów z Fortnite.GG…",
    " Unmatched IDs skipped: ": " Pominięte nierozpoznane identyfikatory: ",
    "No new items found.": "Nie znaleziono nowych przedmiotów.",
    "Loading item names and types…": "Wczytywanie nazw i kategorii…",
    "New items: ": "Nowe przedmioty: ",
    "Epic account: ": "Konto Epic: ",
    " · Fortnite.GG locker #": " · Szafka Fortnite.GG nr ",
    "Select items to add.": "Wybierz przedmioty do dodania.",
    "Session expired. Start a new import.": "Sesja wygasła. Rozpocznij nowy import.",
    "Checking the latest locker…": "Sprawdzanie aktualnej szafki…",
    "Selected items are already in your locker.": "Wybrane przedmioty są już w twojej szafce.",
    "Preparing import link…": "Przygotowywanie linku importu…",
    "Importing": "Importowanie",
    "Waiting for Fortnite.GG to confirm…": "Oczekiwanie na potwierdzenie z Fortnite.GG…",
    "Locker updated": "Szafka zaktualizowana",
    "Items added: ": "Dodane przedmioty: ",
    ". Total: ": ". Łącznie: ",
    "Another tab is already checking your locker.": "Inna karta już sprawdza twoją szafkę.",
    "Check your locker": "Sprawdź szafkę",
    "Import stopped": "Import zatrzymany",
    "Reload": "Odśwież",
    "Close": "Zamknij"
  },
  "pt-BR": {
    "Invalid locker link.": "Link do vestiário inválido.",
    "Open your own locker.": "Abra seu próprio vestiário.",
    "Open your own locker using its Fortnite.GG link.": "Abra seu próprio vestiário pelo link dele no Fortnite.GG.",
    "Canceled": "Cancelado",
    "Could not connect to ": "Não foi possível conectar a ",
    "Request timed out: ": "Tempo limite da solicitação excedido para ",
    "Invalid Epic Games link": "Link da Epic Games inválido",
    "Waiting for Epic Games to confirm sign-in…": "Aguardando a Epic Games confirmar o login…",
    "Checking Epic Games sign-in…": "Verificando o login na Epic Games…",
    "Invalid session": "Sessão inválida",
    "Sign-in expired. Try again.": "O login expirou. Tente novamente.",
    "Locker items unavailable.": "Itens do vestiário indisponíveis.",
    "Incomplete locker. Clear filters and reload.": "Vestiário incompleto. Remova os filtros e recarregue a página.",
    "Incomplete catalog.": "Catálogo incompleto.",
    "No cosmetics could be mapped. Try again after the catalog updates.": "Não foi possível identificar nenhum cosmético. Tente novamente após a atualização do catálogo.",
    "Incomplete locker data.": "Dados do vestiário incompletos.",
    "Invalid item list.": "Lista de itens inválida.",
    "Invalid Epic profile creation date.": "Data de criação do perfil Epic inválida.",
    "Import link too long.": "Link de importação muito longo.",
    "Incomplete profile.": "Perfil incompleto.",
    "Epic profile does not match the signed-in account.": "O perfil Epic não corresponde à conta conectada.",
    "Reading locker… ": "Lendo o vestiário… ",
    "Invalid or duplicate IDs. ": "IDs inválidos ou duplicados. ",
    "Incomplete locker. ": "Vestiário incompleto. ",
    "Items read: ": "Itens lidos: ",
    "Jam Track": "Música de Jam",
    "Banner": "Estandarte",
    "Import not confirmed. The iframe may be blocked. Reload your locker before retrying.": "Importação não confirmada. O iframe pode estar bloqueado. Recarregue o vestiário antes de tentar novamente.",
    " Last read error: ": " Último erro de leitura: ",
    "Import": "Importar",
    "Import from Epic Games": "Importar da Epic Games",
    "Cancel": "Cancelar",
    "Import (": "Importar (",
    "Deselect all": "Desmarcar tudo",
    "Select all": "Selecionar tudo",
    "Selected: ": "Selecionados: ",
    "Details ↗": "Detalhes ↗",
    " · ID only": " · somente ID",
    "Checking locker…": "Verificando o vestiário…",
    "Locker changed. Reload and try again.": "O vestiário mudou. Recarregue a página e tente novamente.",
    "Connecting to Epic Games…": "Conectando à Epic Games…",
    "Comparing items with Fortnite.GG…": "Comparando itens com o Fortnite.GG…",
    " Unmatched IDs skipped: ": " IDs não reconhecidos ignorados: ",
    "No new items found.": "Nenhum item novo encontrado.",
    "Loading item names and types…": "Carregando nomes e categorias…",
    "New items: ": "Novos itens: ",
    "Epic account: ": "Conta Epic: ",
    " · Fortnite.GG locker #": " · Vestiário Fortnite.GG #",
    "Select items to add.": "Selecione os itens para adicionar.",
    "Session expired. Start a new import.": "A sessão expirou. Inicie uma nova importação.",
    "Checking the latest locker…": "Verificando o vestiário atualizado…",
    "Selected items are already in your locker.": "Os itens selecionados já estão no seu vestiário.",
    "Preparing import link…": "Preparando o link de importação…",
    "Importing": "Importando",
    "Waiting for Fortnite.GG to confirm…": "Aguardando a confirmação do Fortnite.GG…",
    "Locker updated": "Vestiário atualizado",
    "Items added: ": "Itens adicionados: ",
    ". Total: ": ". Total: ",
    "Another tab is already checking your locker.": "Outra aba já está verificando seu vestiário.",
    "Check your locker": "Verifique seu vestiário",
    "Import stopped": "Importação interrompida",
    "Reload": "Recarregar",
    "Close": "Fechar"
  },
  "ru": {
    "Invalid locker link.": "Недействительная ссылка на шкафчик.",
    "Open your own locker.": "Откройте свой шкафчик.",
    "Open your own locker using its Fortnite.GG link.": "Откройте свой шкафчик по его ссылке на Fortnite.GG.",
    "Canceled": "Отменено",
    "Could not connect to ": "Не удалось подключиться к ",
    "Request timed out: ": "Истекло время ожидания запроса к ",
    "Invalid Epic Games link": "Недействительная ссылка Epic Games",
    "Waiting for Epic Games to confirm sign-in…": "Ожидание подтверждения входа от Epic Games…",
    "Checking Epic Games sign-in…": "Проверка входа в Epic Games…",
    "Invalid session": "Недействительный сеанс",
    "Sign-in expired. Try again.": "Время входа истекло. Попробуйте ещё раз.",
    "Locker items unavailable.": "Предметы шкафчика недоступны.",
    "Incomplete locker. Clear filters and reload.": "Шкафчик загружен не полностью. Сбросьте фильтры и обновите страницу.",
    "Incomplete catalog.": "Неполный каталог.",
    "No cosmetics could be mapped. Try again after the catalog updates.": "Не удалось сопоставить косметические предметы. Попробуйте снова после обновления каталога.",
    "Incomplete locker data.": "Неполные данные шкафчика.",
    "Invalid item list.": "Недействительный список предметов.",
    "Invalid Epic profile creation date.": "Недействительная дата создания профиля Epic.",
    "Import link too long.": "Ссылка для импорта слишком длинная.",
    "Incomplete profile.": "Неполный профиль.",
    "Epic profile does not match the signed-in account.": "Профиль Epic не соответствует учётной записи, в которую выполнен вход.",
    "Reading locker… ": "Чтение шкафчика… ",
    "Invalid or duplicate IDs. ": "Недействительные или повторяющиеся ID. ",
    "Incomplete locker. ": "Неполный шкафчик. ",
    "Items read: ": "Прочитано предметов: ",
    "Jam Track": "Джем-композиция",
    "Banner": "Эмблема",
    "Import not confirmed. The iframe may be blocked. Reload your locker before retrying.": "Импорт не подтверждён. Возможно, iframe заблокирован. Обновите шкафчик перед повторной попыткой.",
    " Last read error: ": " Последняя ошибка чтения: ",
    "Import": "Импорт",
    "Import from Epic Games": "Импорт из Epic Games",
    "Cancel": "Отмена",
    "Import (": "Импорт (",
    "Deselect all": "Снять выделение",
    "Select all": "Выбрать всё",
    "Selected: ": "Выбрано: ",
    "Details ↗": "Подробнее ↗",
    " · ID only": " · только ID",
    "Checking locker…": "Проверка шкафчика…",
    "Locker changed. Reload and try again.": "Шкафчик изменился. Обновите страницу и попробуйте снова.",
    "Connecting to Epic Games…": "Подключение к Epic Games…",
    "Comparing items with Fortnite.GG…": "Сравнение предметов с Fortnite.GG…",
    " Unmatched IDs skipped: ": " Пропущено нераспознанных ID: ",
    "No new items found.": "Новые предметы не найдены.",
    "Loading item names and types…": "Загрузка названий и категорий…",
    "New items: ": "Новые предметы: ",
    "Epic account: ": "Учётная запись Epic: ",
    " · Fortnite.GG locker #": " · Шкафчик Fortnite.GG №",
    "Select items to add.": "Выберите предметы для добавления.",
    "Session expired. Start a new import.": "Сеанс истёк. Начните новый импорт.",
    "Checking the latest locker…": "Проверка актуального шкафчика…",
    "Selected items are already in your locker.": "Выбранные предметы уже есть в вашем шкафчике.",
    "Preparing import link…": "Подготовка ссылки для импорта…",
    "Importing": "Импортирование",
    "Waiting for Fortnite.GG to confirm…": "Ожидание подтверждения от Fortnite.GG…",
    "Locker updated": "Шкафчик обновлён",
    "Items added: ": "Добавлено предметов: ",
    ". Total: ": ". Всего: ",
    "Another tab is already checking your locker.": "Другая вкладка уже проверяет ваш шкафчик.",
    "Check your locker": "Проверьте шкафчик",
    "Import stopped": "Импорт остановлен",
    "Reload": "Обновить",
    "Close": "Закрыть"
  },
  "tr": {
    "Invalid locker link.": "Geçersiz dolap bağlantısı.",
    "Open your own locker.": "Kendi dolabını aç.",
    "Open your own locker using its Fortnite.GG link.": "Kendi dolabını Fortnite.GG bağlantısından aç.",
    "Canceled": "İptal edildi",
    "Could not connect to ": "Bağlantı kurulamadı: ",
    "Request timed out: ": "İstek zaman aşımına uğradı: ",
    "Invalid Epic Games link": "Geçersiz Epic Games bağlantısı",
    "Waiting for Epic Games to confirm sign-in…": "Epic Games giriş onayı bekleniyor…",
    "Checking Epic Games sign-in…": "Epic Games girişi kontrol ediliyor…",
    "Invalid session": "Geçersiz oturum",
    "Sign-in expired. Try again.": "Girişin süresi doldu. Tekrar dene.",
    "Locker items unavailable.": "Dolap eşyalarına ulaşılamıyor.",
    "Incomplete locker. Clear filters and reload.": "Dolap eksik yüklendi. Filtreleri temizleyip sayfayı yenile.",
    "Incomplete catalog.": "Eksik katalog.",
    "No cosmetics could be mapped. Try again after the catalog updates.": "Kozmetik eşyalar eşleştirilemedi. Katalog güncellendikten sonra tekrar dene.",
    "Incomplete locker data.": "Eksik dolap verileri.",
    "Invalid item list.": "Geçersiz eşya listesi.",
    "Invalid Epic profile creation date.": "Geçersiz Epic profili oluşturma tarihi.",
    "Import link too long.": "İçe aktarma bağlantısı çok uzun.",
    "Incomplete profile.": "Eksik profil.",
    "Epic profile does not match the signed-in account.": "Epic profili, giriş yapılan hesapla eşleşmiyor.",
    "Reading locker… ": "Dolap okunuyor… ",
    "Invalid or duplicate IDs. ": "Geçersiz veya yinelenen kimlikler. ",
    "Incomplete locker. ": "Eksik dolap. ",
    "Items read: ": "Okunan eşyalar: ",
    "Jam Track": "Jam Parçası",
    "Banner": "Sancak",
    "Import not confirmed. The iframe may be blocked. Reload your locker before retrying.": "İçe aktarma doğrulanamadı. iframe engellenmiş olabilir. Tekrar denemeden önce dolabını yenile.",
    " Last read error: ": " Son okuma hatası: ",
    "Import": "İçe aktar",
    "Import from Epic Games": "Epic Games'ten içe aktar",
    "Cancel": "İptal",
    "Import (": "İçe aktar (",
    "Deselect all": "Tüm seçimleri kaldır",
    "Select all": "Tümünü seç",
    "Selected: ": "Seçilen: ",
    "Details ↗": "Ayrıntılar ↗",
    " · ID only": " · yalnızca kimlik",
    "Checking locker…": "Dolap kontrol ediliyor…",
    "Locker changed. Reload and try again.": "Dolap değişti. Sayfayı yenileyip tekrar dene.",
    "Connecting to Epic Games…": "Epic Games'e bağlanılıyor…",
    "Comparing items with Fortnite.GG…": "Eşyalar Fortnite.GG ile karşılaştırılıyor…",
    " Unmatched IDs skipped: ": " Atlanan eşleşmeyen kimlikler: ",
    "No new items found.": "Yeni eşya bulunamadı.",
    "Loading item names and types…": "Adlar ve kategoriler yükleniyor…",
    "New items: ": "Yeni eşyalar: ",
    "Epic account: ": "Epic hesabı: ",
    " · Fortnite.GG locker #": " · Fortnite.GG dolabı #",
    "Select items to add.": "Eklenecek eşyaları seç.",
    "Session expired. Start a new import.": "Oturumun süresi doldu. Yeni bir içe aktarma başlat.",
    "Checking the latest locker…": "Güncel dolap kontrol ediliyor…",
    "Selected items are already in your locker.": "Seçilen eşyalar zaten dolabında.",
    "Preparing import link…": "İçe aktarma bağlantısı hazırlanıyor…",
    "Importing": "İçe aktarılıyor",
    "Waiting for Fortnite.GG to confirm…": "Fortnite.GG onayı bekleniyor…",
    "Locker updated": "Dolap güncellendi",
    "Items added: ": "Eklenen eşyalar: ",
    ". Total: ": ". Toplam: ",
    "Another tab is already checking your locker.": "Başka bir sekme zaten dolabını kontrol ediyor.",
    "Check your locker": "Dolabını kontrol et",
    "Import stopped": "İçe aktarma durduruldu",
    "Reload": "Yenile",
    "Close": "Kapat"
  }
};
const tr=(en,it)=>(lang==='it'?it:translations[lang]?.[en])??en;
// Sprite messages use the same bundled languages. No remote locale requests.
const spriteMessageKeys=['title','own','invalid','policy','conflict','failure','success','level','mastery','stamps','unknown','reading','none','saving','capped'];
const spriteMessages={
 en:['Sprite Sync','Open your own Sprite collection.','Incomplete or ambiguous Sprite data.','No Sprites are removed. Values that go down start unselected.','Collection changed. Review a new preview.','Import not confirmed. Check your collection before retrying.','Sprites updated: ','Epic level','Permanent mastery','Stamps','Unknown: preserved','Reading Sprites…','No Sprite changes.','Updating Sprites… ','Level 5 without mastery is represented as level 4 on Fortnite.GG.'],
 it:['Sincronizza Sprite','Apri la tua collezione di Sprite.','Dati Sprite incompleti o ambigui.','Nessuno Sprite viene rimosso. I valori che scendono non sono selezionati.','La collezione è cambiata. Controlla una nuova anteprima.','Importazione non confermata. Controlla la collezione prima di riprovare.','Sprite aggiornati: ','Livello Epic','Maestria permanente','Timbri','Sconosciuti: conservati','Lettura degli Sprite…','Nessuna modifica agli Sprite.','Aggiornamento degli Sprite… ','Il livello 5 senza maestria viene rappresentato come livello 4 su Fortnite.GG.'],
 ar:['مزامنة السبرايت','افتح مجموعة السبرايت الخاصة بك.','بيانات السبرايت غير مكتملة أو ملتبسة.','لا تُحذف أي سبرايت. القيم التي تنخفض غير محددة مسبقًا.','تغيّرت المجموعة. راجع معاينة جديدة.','لم يتم تأكيد الاستيراد. تحقق من مجموعتك قبل المحاولة مجددًا.','السبرايت المحدّثة: ','مستوى Epic','الإتقان الدائم','الأختام','غير معروفة: محفوظة','جارٍ قراءة السبرايت…','لا تغييرات على السبرايت.','جارٍ تحديث السبرايت… ','يُمثّل المستوى 5 دون إتقان بالمستوى 4 على Fortnite.GG.'],
 de:['Sprites synchronisieren','Öffne deine eigene Sprite-Sammlung.','Unvollständige oder mehrdeutige Sprite-Daten.','Keine Sprites werden entfernt. Sinkende Werte sind nicht ausgewählt.','Sammlung geändert. Prüfe eine neue Vorschau.','Import nicht bestätigt. Prüfe deine Sammlung vor einem neuen Versuch.','Aktualisierte Sprites: ','Epic-Level','Dauerhafte Meisterschaft','Stempel','Unbekannt: beibehalten','Sprites werden gelesen…','Keine Sprite-Änderungen.','Sprites werden aktualisiert… ','Level 5 ohne Meisterschaft wird auf Fortnite.GG als Level 4 dargestellt.'],
 es:['Sincronizar sprites','Abre tu propia colección de sprites.','Datos de sprites incompletos o ambiguos.','No se elimina ningún sprite. Los valores que bajan no están seleccionados.','La colección ha cambiado. Revisa una nueva vista previa.','Importación no confirmada. Comprueba tu colección antes de reintentar.','Sprites actualizados: ','Nivel de Epic','Maestría permanente','Sellos','Desconocidos: conservados','Leyendo sprites…','No hay cambios en los sprites.','Actualizando sprites… ','El nivel 5 sin maestría se representa como nivel 4 en Fortnite.GG.'],
 'es-419':['Sincronizar sprites','Abre tu propia colección de sprites.','Datos de sprites incompletos o ambiguos.','No se elimina ningún sprite. Los valores que bajan no están seleccionados.','La colección cambió. Revisa una nueva vista previa.','Importación no confirmada. Revisa tu colección antes de reintentar.','Sprites actualizados: ','Nivel de Epic','Maestría permanente','Sellos','Desconocidos: conservados','Leyendo sprites…','No hay cambios en los sprites.','Actualizando sprites… ','El nivel 5 sin maestría se representa como nivel 4 en Fortnite.GG.'],
 fr:['Synchroniser les sprites','Ouvre ta propre collection de sprites.','Données de sprites incomplètes ou ambiguës.','Aucun sprite ne sera supprimé. Les valeurs en baisse ne sont pas sélectionnées.','La collection a changé. Vérifie un nouvel aperçu.','Importation non confirmée. Vérifie ta collection avant de réessayer.','Sprites mis à jour : ','Niveau Epic','Maîtrise permanente','Tampons','Inconnus : conservés','Lecture des sprites…','Aucune modification des sprites.','Mise à jour des sprites… ','Le niveau 5 sans maîtrise est représenté par le niveau 4 sur Fortnite.GG.'],
 ja:['スプライトを同期','自分のスプライトコレクションを開いてください。','スプライトデータが不完全または不明確です。','スプライトは削除されません。値が下がる変更は選択されていません。','コレクションが変更されました。新しいプレビューを確認してください。','インポートを確認できませんでした。再試行前にコレクションを確認してください。','更新したスプライト: ','Epicのレベル','永続的なマスター状態','スタンプ','不明: 保持','スプライトを読み込み中…','スプライトの変更はありません。','スプライトを更新中… ','マスター未達成のレベル5はFortnite.GGでレベル4として表示します。'],
 ko:['스프라이트 동기화','자신의 스프라이트 컬렉션을 여세요.','스프라이트 데이터가 불완전하거나 모호합니다.','스프라이트를 삭제하지 않습니다. 값이 내려가는 항목은 선택되어 있지 않습니다.','컬렉션이 변경되었습니다. 새 미리보기를 확인하세요.','가져오기를 확인하지 못했습니다. 다시 시도하기 전에 컬렉션을 확인하세요.','업데이트한 스프라이트: ','Epic 레벨','영구 마스터 상태','스탬프','알 수 없음: 유지','스프라이트 읽는 중…','스프라이트 변경 사항이 없습니다.','스프라이트 업데이트 중… ','마스터하지 않은 레벨 5는 Fortnite.GG에서 레벨 4로 표시됩니다.'],
 pl:['Synchronizuj duszki','Otwórz własną kolekcję duszków.','Niepełne lub niejednoznaczne dane duszków.','Żadne duszki nie są usuwane. Malejące wartości nie są zaznaczone.','Kolekcja się zmieniła. Sprawdź nowy podgląd.','Import niepotwierdzony. Sprawdź kolekcję przed ponowną próbą.','Zaktualizowane duszki: ','Poziom Epic','Trwałe mistrzostwo','Pieczątki','Nieznane: zachowane','Odczytywanie duszków…','Brak zmian duszków.','Aktualizowanie duszków… ','Poziom 5 bez mistrzostwa jest przedstawiany jako poziom 4 w Fortnite.GG.'],
 'pt-BR':['Sincronizar Sprites','Abra sua própria coleção de Sprites.','Dados de Sprites incompletos ou ambíguos.','Nenhum Sprite é removido. Valores que diminuem não vêm selecionados.','A coleção mudou. Confira uma nova prévia.','Importação não confirmada. Confira sua coleção antes de tentar novamente.','Sprites atualizados: ','Nível da Epic','Maestria permanente','Selos','Desconhecidos: preservados','Lendo Sprites…','Nenhuma alteração nos Sprites.','Atualizando Sprites… ','O nível 5 sem maestria é representado como nível 4 no Fortnite.GG.'],
 ru:['Синхронизация спрайтов','Откройте свою коллекцию спрайтов.','Неполные или неоднозначные данные спрайтов.','Спрайты не удаляются. Понижающиеся значения не выбраны.','Коллекция изменилась. Проверьте новый предпросмотр.','Импорт не подтверждён. Проверьте коллекцию перед повторной попыткой.','Обновлено спрайтов: ','Уровень Epic','Постоянное мастерство','Штампы','Неизвестны: сохранены','Чтение спрайтов…','Нет изменений спрайтов.','Обновление спрайтов… ','Уровень 5 без мастерства отображается как уровень 4 на Fortnite.GG.'],
 tr:['Sprite eşitle','Kendi Sprite koleksiyonunu aç.','Eksik veya belirsiz Sprite verileri.','Hiçbir Sprite kaldırılmaz. Düşen değerler seçili değildir.','Koleksiyon değişti. Yeni önizlemeyi incele.','İçe aktarma doğrulanamadı. Yeniden denemeden önce koleksiyonunu kontrol et.','Güncellenen Sprite: ','Epic seviyesi','Kalıcı ustalık','Damgalar','Bilinmiyor: korundu','Sprite verileri okunuyor…','Sprite değişikliği yok.','Sprite verileri güncelleniyor… ','Ustalık olmadan 5. seviye Fortnite.GG üzerinde 4. seviye olarak gösterilir.']
};
const st=key=>(spriteMessages[lang]||spriteMessages.en)[spriteMessageKeys.indexOf(key)];
const siteBase='https://fortnite.gg';
const page=new URL(location.href);
const isSprites=/^\/sprites\/?$/.test(page.pathname);
if((!/^\/locker\/?$/.test(page.pathname)&&!isSprites)||page.searchParams.has('custom-sort')||
   page.searchParams.has('import')||window.top!==window.self)return;
let active=false,runController=null;

const switchToken = 'OThmN2U0MmMyZTNhNGY4NmE3NGViNDNmYmI0MWVkMzk6MGEyNDQ5YTItMDAxYS00NTFlLWFmZWMtM2U4MTI5MDFjNGQ3';
const epicBase = 'https://account-public-service-prod.ol.epicgames.com';
const fnBase = 'https://fortnite-public-service-prod11.ol.epicgames.com';

function lockerURL(id){
  if(!/^[1-9]\d*$/.test(String(id)))throw Error(tr('Invalid locker link.','Link del locker non valido.'));
  return siteBase+'/locker?id='+id;
}
function readLockerId(doc=document){
  if(!doc.querySelector('#change-privacy'))throw Error(tr('Open your own locker.','Apri il tuo locker.'));
  const current=new URL(location.href),ids=current.searchParams.getAll('id');
  if(ids.length){
    if(ids.length!==1)throw Error(tr('Invalid locker link.','Link del locker non valido.'));
    lockerURL(ids[0]);
    return ids[0];
  }
  // The site's own locker link also works when the address has no id parameter.
  const linked=new Set();
  for(const a of doc.querySelectorAll('a[href*="/locker?id="]')){
    try{
      const url=new URL(a.href,siteBase),values=url.searchParams.getAll('id');
      if(url.origin===siteBase&&/^\/locker\/?$/.test(url.pathname)&&values.length===1){
        lockerURL(values[0]);linked.add(values[0]);
      }
    }catch{}
  }
  if(linked.size!==1)throw Error(tr('Open your own locker using its Fortnite.GG link.','Apri il tuo locker dal suo link su Fortnite.GG.'));
  return [...linked][0];
}
function validDay(day){
  if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
  const date=new Date(day+'T00:00:00Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===day;
}
function canceled(){
  return Object.assign(new Error(tr('Canceled','Interrotto')),{name:'AbortError'});
}
function assertRunning(signal){
  if(signal.aborted||!active)throw canceled();
}
function pause(ms,signal){
  return new Promise((resolve,reject)=>{
    if(signal.aborted){reject(canceled());return}
    const onAbort=()=>{clearTimeout(timer);reject(canceled())};
    const timer=setTimeout(()=>{
      signal.removeEventListener('abort',onAbort);
      resolve();
    },ms);
    signal.addEventListener('abort',onAbort,{once:true});
  });
}

// Epic credentials are only passed to Epic. Public catalog requests carry no account data.
function request(url, authorization, body, signal) {
  return new Promise((resolve,reject)=>{
    if(signal.aborted){reject(canceled());return}
    const hostname=new URL(url).hostname;
    const headers = {};
    if (authorization) headers.Authorization = authorization;
    if (body) headers['Content-Type'] = body==='{}' ? 'application/json' : 'application/x-www-form-urlencoded';
    let handle,settled=false;
    function finish(error,data){
      if(settled)return;
      settled=true;clearTimeout(timer);
      signal.removeEventListener('abort',onAbort);
      if(error)reject(error);else resolve(data);
    }
    function abort(error){
      if(settled)return;
      finish(error);
      try{handle?.abort()}catch{}
    }
    const onAbort=()=>abort(canceled());
    const connectionError=()=>Object.assign(new Error(tr('Could not connect to ','Connessione non riuscita a ')+hostname),{transient:true});
    const timeoutError=()=>Object.assign(new Error(tr('Request timed out: ','Tempo scaduto per la richiesta a ')+hostname),{transient:true});
    // Keep an independent deadline: some managers ignore timeout in fetch mode.
    const timer=setTimeout(()=>abort(timeoutError()),config.requestTimeoutMs);
    signal.addEventListener('abort',onAbort,{once:true});
    try{
      const start=typeof GM!=='undefined'&&typeof GM.xmlHttpRequest==='function'
        ? details=>GM.xmlHttpRequest(details)
        : typeof GM_xmlhttpRequest==='function'?GM_xmlhttpRequest:null;
      if(!start)throw new Error('GM.xmlHttpRequest / GM_xmlhttpRequest unavailable');
      const onload=r=>{
        if(settled)return;
        let data;
        try{data=JSON.parse(r.responseText)}catch{}
        if(r.status===200&&data)finish(null,data);
        else finish(Object.assign(new Error(hostname+' • HTTP '+r.status),
          {code:String(data?.errorCode||data?.error||''),transient:r.status===429||r.status>=500}));
      };
      handle=start({url,method:body?'POST':'GET',headers,data:body,anonymous:true,
        timeout:config.requestTimeoutMs,redirect:'error',
        onerror:()=>finish(connectionError()),ontimeout:()=>abort(timeoutError()),
        onabort:()=>finish(signal.aborted?canceled():connectionError()),
        onload
      });
      // Modern APIs may also settle a Promise. Observe it to avoid unhandled
      // rejections while retaining the transport's original abort handle.
      if(typeof handle?.then==='function')handle.then(onload,()=>finish(signal.aborted?canceled():connectionError()));
    }catch(error){finish(error)}
  });
}

// The deadline covers the response body as well as the initial connection.
async function fetchData(url,options,type,signal,timeoutMs=config.requestTimeoutMs){
  assertRunning(signal);
  const controller=new AbortController(),hostname=new URL(url,siteBase).hostname;
  let timedOut=false;
  const onAbort=()=>controller.abort();
  signal.addEventListener('abort',onAbort,{once:true});
  const timer=setTimeout(()=>{timedOut=true;controller.abort()},timeoutMs);
  try{
    const response=await fetch(url,{...options,signal:controller.signal});
    if(!response.ok)throw Object.assign(new Error(hostname+' • HTTP '+response.status),{status:response.status});
    const data=await response[type]();
    assertRunning(signal);
    return data;
  }catch(error){
    if(signal.aborted)throw canceled();
    if(timedOut)throw new Error(tr('Request timed out: ','Tempo scaduto per la richiesta a ')+hostname);
    throw error;
  }finally{
    clearTimeout(timer);
    signal.removeEventListener('abort',onAbort);
  }
}

async function login(signal,sprites=false) {
  assertRunning(signal);
  const oauth=epicBase+'/account/api/oauth/';
  const token=body=>request(oauth+'token','Basic '+switchToken,body,signal);
  const client=await token('grant_type=client_credentials');
  assertRunning(signal);
  const device=await request(oauth+'deviceAuthorization','Bearer '+client.access_token,'prompt=login',signal);
  assertRunning(signal);
  const link=new URL(device.verification_uri_complete);
  if(link.protocol!=='https:' || !/(^|\.)epicgames\.com$/i.test(link.hostname)) throw Error(tr('Invalid Epic Games link','Link Epic non valido'));
  status.textContent=tr('Waiting for Epic Games to confirm sign-in…','In attesa della conferma di Epic Games…');
  const onReturn=()=>{
    if(active && !document.hidden)
      status.textContent=tr('Checking Epic Games sign-in…','Verifica dell’accesso a Epic Games…');
  };
  window.addEventListener('focus',onReturn);
  document.addEventListener('visibilitychange',onReturn);
  try {
    // The boolean form is compatible with managers that do not accept an options object.
    // false means open in the foreground, not in the background.
    await GM.openInTab(link.href,false);
    assertRunning(signal);
    const end=Date.now()+1000*(device.expires_in||600);
    let delay=Math.max(5,Number(device.interval)||5)*1000;
    while(active && Date.now()<end){
      await pause(Math.min(delay,Math.max(0,end-Date.now())),signal);
      assertRunning(signal);
      if(Date.now()>=end)break;
      try {
        const session=await token('grant_type=device_code&device_code='+encodeURIComponent(device.device_code)+(sprites?'&token_type=eg1':''));
        assertRunning(signal);
        if(!session.access_token || !session.account_id) throw Error(tr('Invalid session','Sessione non valida'));
        return {account_id:session.account_id,access_token:session.access_token,expires_in:session.expires_in,displayName:session.displayName||''};
      } catch(e) {
        if(/slow_down/.test(e.code)) delay+=5000;
        // Polling is read-only: a network blip must not end a pending sign-in.
        // The device code's own expiry still bounds the loop.
        else if(!/pending/.test(e.code)&&!e.transient) throw e;
      }
    }
    throw Error(tr('Sign-in expired. Try again.','Accesso scaduto. Riprova.'));
  } finally {
    window.removeEventListener('focus',onReturn);
    document.removeEventListener('visibilitychange',onReturn);
  }
}

function valid(ids,allowEmpty=false){
  return Array.isArray(ids)&&(allowEmpty||ids.length>0)&&ids.every(n=>Number.isSafeInteger(n)&&n>0)
    && new Set(ids).size===ids.length;
}
function locker(doc=document){
  const counter=doc.querySelector('#js-locker-count');
  const text=(counter?.textContent||'').trim();
  const count=text?Number(text.replace(/[.,\s]/g,'')):NaN;
  const cards=Array.from(doc.querySelectorAll('.locker-items a[href*="cosmetics?id="]'),
    a=>Number(new URL(a.href,siteBase).searchParams.get('id')));
  const scripts=Array.from(doc.querySelectorAll('script:not([src])'),script=>script.textContent);
  // The site may assign the list indirectly: LockerItems=ThisItems.
  const alias=scripts.some(code=>/\bLockerItems\s*=\s*ThisItems\b/.test(code));
  let raw,fromScript=false;
  for(const code of scripts){
    const match=code.match(alias?/\bThisItems\s*[:=]\s*(\[[\s\d,"']*\])/:/\bLockerItems\s*[:=]\s*(\[[\s\d,"']*\])/);
    if(!match)continue;
    try{raw=JSON.parse(match[1].replace(/'/g,'"').replace(/,\s*\]$/,']'));}catch{}
    if(!Array.isArray(raw)||!valid(raw.map(Number),true))continue;
    if(raw.length===count){fromScript=true;break}
    // The counter is filled in by the page, so fetched HTML leaves it blank.
    // Accept the list only if it contains every server-rendered card. A blank
    // counter never proves an empty locker: that needs the rendered copy.
    if(alias&&counter&&!text&&cards.length&&doc.querySelector('#change-privacy')){
      const ids=raw.map(Number),listed=new Set(ids);
      if(cards.every(id=>listed.has(id)))return ids;
    }
  }
  if(!fromScript)raw=cards;
  if(!Array.isArray(raw)) throw Error(tr('Locker items unavailable.','Elenco LockerItems non disponibile.'));
  const ids=Array.from(raw,Number);
  // An explicit empty LockerItems array is required to distinguish an empty
  // locker from a page that has not finished rendering its contents.
  if(!doc.querySelector('#change-privacy')||!counter||!valid(ids,true)||count!==ids.length||(!count&&!fromScript))
    throw Error(tr('Incomplete locker. Clear filters and reload.','Armadio incompleto. Rimuovi i filtri e ricarica la pagina.'));
  return ids;
}
function mapped(items,catalog){
  const map=new Map(), result=new Set(), details=new Map(), skipped=new Set();
  for(const [key,val] of Object.entries(catalog)){
    const k=key.toLowerCase(), n=Number(val);
    if(!Number.isSafeInteger(n)||n<=0) continue;
    map.set(k,map.has(k)&&map.get(k)!==n ? null : n);
  }
  if(map.size<config.minCatalogEntries) throw Error(tr('Incomplete catalog.','Catalogo incompleto.'));
  for(const item of items){
    if(item.quantity===0)continue;
    const [prefix,key]=String(item.templateId||'').toLowerCase().split(':');
    if(!key) continue;
    const id=map.get(key);
    if(id){result.add(id);details.set(id,{key,prefix:String(item.templateId).split(':')[0]})}
    else if(map.has(key)||/^(athena(character|backpack|pickaxe|dance|glider|itemwrap|skydivecontrail|musicpack|loadingscreen|petcarrier|shoes)|homebasebannericon|sparkssong|vehiclecosmetics_)/.test(prefix)) skipped.add(key);
  }
  if(!result.size&&skipped.size)throw Error(tr('No cosmetics could be mapped. Try again after the catalog updates.','Nessun cosmetico riconosciuto. Riprova dopo l’aggiornamento del catalogo.'));
  return {result,skipped,details};
}
// Validate complete item lists for both first imports and existing lockers.
function compare(existing,incoming){
  if(!valid(existing,true)||!valid([...incoming],true))throw Error(tr('Incomplete locker data.','Lettura parziale.'));
  const before=new Set(existing);
  return [...incoming].filter(id=>!before.has(id)).sort((a,b)=>a-b);
}
function merge(existing,incoming){
  return [...new Set([...existing,...incoming])].sort((a,b)=>a-b);
}
// Raw DEFLATE, fixed Huffman block. Input is the ASCII date and numeric deltas.
// Keep compression local and independent of browser stream/ArrayBuffer handling.
function deflateLocker(raw){
  const output=[], last=new Map();
  let bits=0, used=0;
  function put(value,width){
    bits|=value<<used;used+=width;
    while(used>=8){output.push(bits&255);bits>>>=8;used-=8}
  }
  function huffman(value,width){
    for(let b=width-1;b>=0;b--)put((value>>>b)&1,1);
  }
  function symbol(n){
    if(n<144)huffman(48+n,8);
    else if(n<256)huffman(400+n-144,9);
    else if(n<280)huffman(n-256,7);
    else huffman(192+n-280,8);
  }
  const lengths=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
  const distances=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
  put(3,3);
  for(let i=0;i<raw.length;){
    const j=last.get(raw.slice(i,i+4));
    let n=0;
    if(j!==undefined && i-j<=32768){
      while(n<258 && i+n<raw.length && raw[i+n]===raw[j+n])n++;
    }
    if(n<4){symbol(raw.charCodeAt(i));n=1}
    else{
      let l=0,d=0;
      while(lengths[l+1]<=n)l++;
      while(distances[d+1]<=i-j)d++;
      symbol(257+l);
      put(n-lengths[l],l===28?0:Math.max(0,(l>>2)-1));
      huffman(d,5);
      put(i-j-distances[d],Math.max(0,(d>>1)-1));
    }
    for(let end=i+n;i<end;i++)last.set(raw.slice(i,i+4),i);
  }
  symbol(256);
  if(used)output.push(bits&255);
  return output;
}
function importLink(ids,createdDay,lockerId){
  if(!valid(ids)) throw Error(tr('Invalid item list.','Elenco non valido.'));
  if(!validDay(createdDay))throw Error(tr('Invalid Epic profile creation date.','Data di creazione del profilo Epic non valida.'));
  const home=lockerURL(lockerId);
  const raw=createdDay+','+ids.map((n,i)=>n-(ids[i-1]||0)).join(',');
  const bytes=deflateLocker(raw);
  let binary='';
  for(let i=0;i<bytes.length;i+=4096)binary+=String.fromCharCode(...bytes.slice(i,i+4096));
  const encoded=btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  if(encoded.length>config.maxEncodedLength) throw Error(tr('Import link too long.','Link troppo lungo.'));
  return home+'&import='+encoded;
}
async function collect(session,signal){
  const items=[];
  let createdDay;
  for(const id of ['athena','common_core']){
    assertRunning(signal);
    const url=fnBase+'/fortnite/api/game/v2/profile/'+encodeURIComponent(session.account_id)+'/client/QueryProfile?profileId='+id+'&rvn=-1';
    const response=await request(url,'Bearer '+session.access_token,'{}',signal);
    assertRunning(signal);
    const data=response.profileChanges?.find(x=>x.changeType==='fullProfileUpdate')?.profile;
    if(!data||!data.items||typeof data.items!=='object'||Array.isArray(data.items))throw Error(tr('Incomplete profile.','Profilo incompleto.'));
    if(data.profileId!==id||data.accountId!==session.account_id)throw Error(tr('Epic profile does not match the signed-in account.','Il profilo Epic non corrisponde all’account connesso.'));
    if(id==='athena'){
      createdDay=String(data.created||'').slice(0,10);
      if(!validDay(createdDay))throw Error(tr('Invalid Epic profile creation date.','Data di creazione del profilo Epic non valida.'));
    }
    items.push(...Object.values(data.items));
  }
  const catalog=await fetchData('/api/items.json',{cache:'no-store',credentials:'omit'},'json',signal);
  assertRunning(signal);
  return {...mapped(items,catalog),createdDay};
}

// Same-origin HTML snapshot, no background tab or shared GM storage.
async function fresh(lockerId,signal){
  assertRunning(signal);
  const home=lockerURL(lockerId);
  try{
    const html=await fetchData(home,{credentials:'same-origin',cache:'no-store'},'text',signal,config.snapshotTimeoutMs);
    const doc=new DOMParser().parseFromString(html,'text/html');
    if(doc.querySelector('#change-privacy')){
      try{return locker(doc)}catch{}
    }
  }catch(e){
    if(signal.aborted||e.status)throw e;
  }
  assertRunning(signal);
  return renderedLocker(lockerId,signal);
}
// When the page builds its list dynamically, read a fresh rendered copy.
async function renderedLocker(lockerId,signal){
  assertRunning(signal);
  const frame=document.createElement('iframe');
  frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
  frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;z-index:-1';
  frame.src=lockerURL(lockerId);
  document.body.append(frame);
  let progress=0,last=Date.now(),expected=0;
  try{
    while(active && Date.now()-last<config.renderIdleTimeoutMs){
      await pause(120,signal);
      assertRunning(signal);
      const doc=frame.contentDocument;
      if(!doc?.querySelector('#change-privacy'))continue;
      const nodes=doc.querySelectorAll('.locker-items a[href*="cosmetics?id="]');
      const total=Number((doc.querySelector('#js-locker-count')?.textContent||'').replace(/\D/g,''));
      expected=total;
      if(!progress || nodes.length===total){
        try{return locker(doc)}catch{}
      }
      if(nodes.length>progress){
        progress=nodes.length;last=Date.now();
        status.textContent=tr('Reading locker… ','Lettura locker… ')+progress+' / '+(total||'?');
      }
      frame.contentWindow.scrollTo(0,doc.documentElement.scrollHeight);
    }
    const reason=expected && progress===expected
      ? tr('Invalid or duplicate IDs. ','ID non validi o duplicati. ')
      : tr('Incomplete locker. ','Locker incompleto. ');
    throw Error(reason+tr('Items read: ','Oggetti letti: ')+progress+' / '+(expected||'?'));
  }finally{frame.remove()}
}
async function descriptions(ids,details,signal){
  const wanted=new Set(ids.map(id=>details.get(id).key)),metadata=new Map();
  for(const path of ['v2/cosmetics/br','v2/cosmetics/cars','v2/cosmetics/tracks','v2/cosmetics/instruments','v2/cosmetics/lego/kits','v1/banners']){
    assertRunning(signal);
    if(!wanted.size)break;
    try{
      const response=await request('https://fortnite-api.com/'+path+'?language='+lang,undefined,undefined,signal);
      assertRunning(signal);
      if(!Array.isArray(response.data))continue;
      for(const x of response.data){
        const k=String(x?.id||'').toLowerCase();
        if(!wanted.has(k))continue;
        // Banner names are generic ("Banner Icon"); devName tells them apart.
        const name=(path==='v1/banners'&&x.devName)||x.name||x.title;
        if(name){
          metadata.set(k,{name,type:x.type?.displayValue||x.type?.value||({'v2/cosmetics/tracks':tr('Jam Track','Brano jam'),'v1/banners':tr('Banner','Stendardo')})[path]});
          wanted.delete(k);
        }
      }
    }catch(error){if(signal.aborted)throw error}
  }
  return ids.map(id=>{
    const {key,prefix}=details.get(id),meta=metadata.get(key);
    return {id,name:meta?.name||key,type:meta?.type||prefix,known:!!meta};
  }).sort((a,b)=>a.type.localeCompare(b.type)||a.name.localeCompare(b.name));
}
function approved(existing,incoming,selected){
  compare(existing,incoming);
  return merge(existing,selected.filter(id=>incoming.has(id)));
}

async function confirmImport(ids,lockerId,signal){
  let lastError;
  for(const ms of [1500,2500,4500]){
    await pause(ms,signal);
    try{
      const actual=await fresh(lockerId,signal);
      assertRunning(signal);
      const seen=new Set(actual);
      if(ids.every(n=>seen.has(n)))return actual;
    }catch(error){
      if(signal.aborted)throw error;
      lastError=error;
    }
  }
  const message=tr('Import not confirmed. The iframe may be blocked. Reload your locker before retrying.','Importazione non confermata. L’iframe potrebbe essere bloccato. Ricarica il locker prima di riprovare.');
  throw new Error(message+(lastError?tr(' Last read error: ',' Ultimo errore di lettura: ')+lastError.message:''));
}

// Epic's module IDs are public service identifiers, not installer account data.
const spriteDeployment='62a9473a2dca46b29ccf17577fcf42d7';
const spriteModules=Object.freeze({
  C7S3:'70329e8f-f377-4a73-90cf-76b7ace87a07',
  C7S4:'828c9446-3eb8-497e-a282-d95b92243c14',
  C7MS:'05b7e211-c684-4622-a9e2-10e6ede94d60',
  C8S1:'9cdd0076-97b9-428c-913a-acb19654245e'
});
const eosClient='ZWM2ODRiOGM2ODdmNDc5ZmFkZWEzY2IyYWQ4M2Y1YzY6ZTFmMzFjMjExZjI4NDEzMTg2MjYyZDM3YTEzZmM4NGQ=';
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function spriteError(code='S00'){return new Error(st('invalid')+' ['+code+']')}
function spriteURL(id){return lockerURL(id).replace('/locker?','/sprites?')}
function spriteLinkId(value){
  const url=new URL(value,siteBase),ids=url.searchParams.getAll('id');
  if(url.origin!==siteBase||!/^\/sprites\/?$/.test(url.pathname)||ids.length!==1||!/^[1-9]\d*$/.test(ids[0]))throw spriteError('S01');
  return ids[0];
}
function readSpriteId(doc=document){
  // The navigation always points to the signed-in user's collection. A viewed
  // collection must match it AND expose the owner's editable controls.
  const copy=doc.querySelector('#sprites-copy'),own=new Set();
  if(!copy||!doc.querySelector('#sprites-clear')||!doc.querySelector('.sprites-grid'))throw new Error(st('own'));
  const id=spriteLinkId(copy.getAttribute('data-url'));
  for(const a of doc.querySelectorAll('header a[href*="/sprites"], .header a[href*="/sprites"]')){
    try{own.add(spriteLinkId(a.getAttribute('href')))}catch{}
  }
  if(own.size!==1||!own.has(id))throw new Error(st('own'));
  const current=new URL(location.href),ids=current.searchParams.getAll('id');
  if(current.origin!==siteBase||!/^\/sprites\/?$/.test(current.pathname)||current.searchParams.has('compare')||
     ids.length>1||(ids.length&&ids[0]!==id))throw new Error(st('own'));
  return id;
}
function spriteSnapshot(doc=document){
  const id=readSpriteId(doc),items=new Map(),keys=new Map();
  for(const card of doc.querySelectorAll('.sprites-grid .sprite-card[data-sprite]')){
    const data=card.dataset,n=Number(data.sprite),level=Number(data.level),stamps=Number(data.stamps||0);
    const key=String(data.parent||'').toLowerCase()+':'+String(data.variant||'').toLowerCase();
    const unreleased=data.unreleased==='1';
    const own=card.querySelector('.sprite-owned-checkbox input'),master=card.querySelector('.sprite-mastered-checkbox input');
    if(!/^[1-9]\d*$/.test(data.sprite||'')||!Number.isSafeInteger(n)||items.has(n)||keys.has(key)||
       !/^[a-z0-9]+:[a-z0-9]+$/.test(key)||![-1,1,2,3,4,5].includes(level)||
       !Number.isInteger(stamps)||stamps<0||stamps>3||
       (!unreleased&&(!own||!master||own.checked!==(level>=1)||master.checked!==(level===5))))throw spriteError('S02');
    const image=card.querySelector('.sprite-art img'),src=image?.getAttribute('src')||image?.getAttribute('data-src');
    let img;
    if(src){const url=new URL(src,siteBase);if(url.origin===siteBase&&url.pathname.startsWith('/img/x/sprites/'))img=url.href}
    const theme=String(card.querySelector('.sprite-art')?.className||'').match(/(?:^|\s)(sprite-theme-[a-z0-9]+)(?=\s|$)/)?.[1]||'';
    const item={id:n,key,level,stamps,unreleased,img,theme,name:card.querySelector('.sprite-name')?.textContent.trim()||'#'+n};
    items.set(n,item);keys.set(key,item);
  }
  if(!items.size)throw spriteError('S03');
  return {id,items,keys};
}
function spriteCatalog(data,snapshot){
  if(!object(data)||data.status!==200||!Array.isArray(data.data)||data.count!==data.data.length||!data.count)throw spriteError('S04');
  const byBackend=new Map(),seen=new Set();
  for(const family of data.data){
    if(!object(family)||!Array.isArray(family.variants)||!family.variants.length)throw spriteError('S05');
    for(const variant of family.variants){
      const backend=String(variant.mappingId||'').toLowerCase();
      const match=backend.match(/^([a-z0-9]+)_vari(?:ant|ation)_([a-z0-9]+)$/);
      let style=String(variant.variant||'').toLowerCase();
      // LiquidGold is Gold; Jeweled is Fortune. Never merge these two variants.
      const aliases={a:'base',liquidgold:'gold',galactic:'galaxy',loothacker:'hacker',special:'specialevent'};
      style=aliases[style]||style;
      const suffix=match?.[2],backendStyle=aliases[suffix]||suffix;
      const key=match?match[1].replace(/sprite$/,'')+':'+style:'';
      const item=snapshot.keys.get(key);
      if(!match||style!==backendStyle||!item||byBackend.has(backend)||seen.has(item.id))throw spriteError('S06');
      byBackend.set(backend,item.id);seen.add(item.id);
    }
  }
  // A truncated page or a catalog/site disagreement must not produce an import.
  if(seen.size!==snapshot.items.size)throw spriteError('S07');
  return byBackend;
}
function spriteLevel(xp){
  if(!Number.isSafeInteger(xp)||xp<0)throw spriteError('S08');
  // FortExtractableSpriteLevelUpRates / ExtractableSprite.DefaultRates.
  return xp>=4000?5:xp>=2200?4:xp>=1000?3:xp>=400?2:1;
}
function spriteInventory(data,account,catalog){
  if(!object(data)||data.accountId!==account||data.deploymentId!==spriteDeployment||
     data.domain!=='FN1'||data.workspace!=='default'||data.linkMode!=='live'||!Array.isArray(data.inventory))throw spriteError('S09');
  const allowed=new Set(Object.values(spriteModules)),modules=new Set(),incoming=new Map(),skipped=new Set(),incomplete=new Set();
  for(const module of data.inventory){
    if(!object(module)||!allowed.has(module.moduleId)||modules.has(module.moduleId)||
       !object(module.counts)||!object(module.entitlementMetadata))throw spriteError('S10');
    modules.add(module.moduleId);
    for(const [backend,quantity] of Object.entries(module.counts)){
      if(!Number.isSafeInteger(quantity)||quantity<0)throw spriteError('S11');
      if(!quantity||backend.startsWith('Currency_'))continue;
      const id=catalog.get(backend.toLowerCase());
      if(!id){skipped.add(backend);continue}
      const raw=module.entitlementMetadata[backend];
      let meta;
      try{meta=typeof raw==='string'?JSON.parse(raw):raw}catch{throw spriteError()}
      // Missing XP/mastery is not evidence that a known value should be reset.
      if(!object(meta)||typeof meta.ml!=='boolean'||!Number.isSafeInteger(meta.xp)||meta.xp<0){incomplete.add(backend);continue}
      const currentLevel=spriteLevel(meta.xp);
      const stamps=Number.isInteger(meta.bdg)&&meta.bdg>=0&&meta.bdg<=3?meta.bdg:undefined;
      const entry={id,xp:meta.xp,mastered:meta.ml,currentLevel,level:meta.ml?5:Math.min(4,currentLevel),stamps};
      const previous=incoming.get(id);
      if(previous&&JSON.stringify(previous)!==JSON.stringify(entry))throw spriteError('S12');
      incoming.set(id,entry);
    }
  }
  // Absent modules/entries never cause removals; only verified entries can change.
  if(!incoming.size&&(skipped.size||incomplete.size))throw spriteError('S13');
  return {incoming,skipped,incomplete};
}
async function collectSprites(session,snapshot,signal){
  if(!/^[a-f0-9]{32}$/i.test(session.account_id)||!session.access_token?.startsWith('eg1~'))throw spriteError('S14');
  // Public metadata is anonymous and never receives Epic credentials or IDs.
  const data=await request('https://prod.fn-api.cc/v1/sprites',undefined,undefined,signal);
  assertRunning(signal);
  const catalog=spriteCatalog(data,snapshot);
  const auth=await request('https://api.epicgames.dev/auth/v1/oauth/token','Basic '+eosClient,
    new URLSearchParams({grant_type:'external_auth',external_auth_type:'epicgames_access_token',
      external_auth_token:session.access_token,deployment_id:spriteDeployment,nonce:crypto.randomUUID()}).toString(),signal);
  assertRunning(signal);
  const eosSeconds=typeof auth.expires_in==='number'?auth.expires_in:
    typeof auth.expires_in==='string'&&/^\d+$/.test(auth.expires_in)?Number(auth.expires_in):NaN;
  if(!auth.access_token||auth.deployment_id!==spriteDeployment||!Array.isArray(auth.features)||
     !auth.features.includes('MagpieService')||!Number.isSafeInteger(eosSeconds)||eosSeconds<=0)throw spriteError('S15');
  const expires=Date.now()+1000*Math.min(Number(session.expires_in)||config.sessionFallbackSeconds,eosSeconds)-config.sessionSafetyMarginMs;
  const query=new URLSearchParams({moduleFilters:Object.values(spriteModules).map(id=>id+':*').join(','),includeMetadata:'true'});
  const url='https://gc.svc.live.fngw.ol.epicgames.com/api/magpie/v2/deployment/'+spriteDeployment+
    '/domain/FN1/account/'+encodeURIComponent(session.account_id)+'/workspace/default/linkMode/live/inventory?'+query;
  const inventory=await request(url,'Bearer '+auth.access_token,undefined,signal);
  assertRunning(signal);
  return {...spriteInventory(inventory,session.account_id,catalog),expires};
}
function stampLabel(value){
  return value===undefined?st('unknown'):value===0?'—':[
    value&1?'First Edition':'',value&2?'Victory Royale':''
  ].filter(Boolean).join(' + ');
}
const spritePreviewLabels={
 en:['New','Improved','Going down','Level','Mastered','Added to your collection','Level goes up','Becomes mastered','New stamp','Level goes down','Not mastered on Epic','Stamp removed',' Skipped, incomplete Epic data: '],
 it:['Nuovi','Migliorati','In calo','Livello','Masterizzato','Si aggiunge alla collezione','Il livello sale','Diventa masterizzato','Nuovo timbro','Il livello scende','Non masterizzato su Epic','Timbro rimosso',' Saltati, dati Epic incompleti: '],
 ar:['جديد','تحسّن','انخفاض','المستوى','متقن','يُضاف إلى مجموعتك','يرتفع المستوى','يصبح متقنًا','ختم جديد','ينخفض المستوى','غير متقن على Epic','يُزال الختم',' تم التخطي لنقص بيانات Epic: '],
 de:['Neu','Verbessert','Sinkend','Level','Gemeistert','Wird deiner Sammlung hinzugefügt','Level steigt','Wird gemeistert','Neuer Stempel','Level sinkt','Bei Epic nicht gemeistert','Stempel entfernt',' Übersprungen, unvollständige Epic-Daten: '],
 es:['Nuevos','Mejorados','A la baja','Nivel','Dominado','Se añade a tu colección','Sube de nivel','Pasa a dominado','Sello nuevo','Baja de nivel','No dominado en Epic','Sello eliminado',' Omitidos, datos de Epic incompletos: '],
 'es-419':['Nuevos','Mejorados','A la baja','Nivel','Dominado','Se agrega a tu colección','Sube de nivel','Pasa a dominado','Sello nuevo','Baja de nivel','No dominado en Epic','Sello eliminado',' Omitidos, datos de Epic incompletos: '],
 fr:['Nouveaux','Améliorés','En baisse','Niveau','Maîtrisé','Ajouté à ta collection','Le niveau augmente','Devient maîtrisé','Nouveau tampon','Le niveau baisse','Non maîtrisé sur Epic','Tampon retiré',' Ignorés, données Epic incomplètes : '],
 ja:['新規','アップ','ダウン','レベル','マスター済み','コレクションに追加','レベルが上がります','マスター済みになります','新しいスタンプ','レベルが下がります','Epicでは未マスター','スタンプを削除',' Epicのデータ不足でスキップ: '],
 ko:['신규','향상','하락','레벨','마스터함','컬렉션에 추가','레벨 상승','마스터 상태로 변경','새 스탬프','레벨 하락','Epic에서 마스터하지 않음','스탬프 제거',' Epic 데이터가 불완전하여 건너뜀: '],
 pl:['Nowe','Ulepszone','Spadek','Poziom','Mistrzostwo','Dodanie do kolekcji','Poziom rośnie','Zyskuje mistrzostwo','Nowa pieczątka','Poziom spada','Bez mistrzostwa w Epic','Pieczątka usunięta',' Pominięto, niepełne dane Epic: '],
 'pt-BR':['Novos','Melhorados','Em queda','Nível','Dominado','Adicionado à sua coleção','O nível sobe','Passa a dominado','Novo selo','O nível desce','Não dominado na Epic','Selo removido',' Ignorados, dados da Epic incompletos: '],
 ru:['Новые','Улучшены','Понижение','Уровень','Освоен','Добавляется в коллекцию','Уровень повышается','Становится освоенным','Новый штамп','Уровень понижается','Не освоен в Epic','Штамп удаляется',' Пропущено, неполные данные Epic: '],
 tr:['Yeni','Gelişen','Düşen','Seviye','Ustalaşıldı','Koleksiyonuna eklenir','Seviye yükselir','Ustalaşılmış olur','Yeni damga','Seviye düşer','Epic üzerinde ustalaşılmadı','Damga kaldırılır',' Atlandı, eksik Epic verisi: ']
};
const sp=index=>(spritePreviewLabels[lang]||spritePreviewLabels.en)[index];
function spritePlan(snapshot,incoming){
  const rows=[];
  for(const [id,source] of incoming){
    const before=snapshot.items.get(id);
    if(!before||before.unreleased)continue;
    const patch={};
    if(before.level!==source.level)patch.level=source.level;
    if(source.stamps!==undefined&&before.stamps!==source.stamps)patch.stamps=source.stamps;
    if(!Object.keys(patch).length)continue;
    // Anything Fortnite.GG would lose is grouped apart and starts unselected.
    const lost=before.stamps&~(patch.stamps??before.stamps),gained=(patch.stamps??0)&~before.stamps;
    const down=lost>0||(patch.level!==undefined&&patch.level<before.level);
    const group=down?2:before.level<0?0:1,notes=[];
    if(patch.level!==undefined)notes.push(sp(before.level<0?5:source.mastered?7:before.level===5?10:patch.level<before.level?9:6));
    if(gained)notes.push(sp(8));
    if(lost)notes.push(sp(11));
    if(patch.level!==undefined&&!source.mastered&&source.currentLevel===5)notes.push(st('capped'));
    const lines=[];
    if(Object.hasOwn(patch,'level')){
      lines.push('Fortnite.GG: '+(before.level<0?'—':before.level)+' → '+source.level,
        st('level')+': '+source.currentLevel+' · XP '+source.xp);
      if((before.level===5)!==source.mastered)
        lines.push(st('mastery')+': '+(before.level===5?'✓':'—')+' → '+(source.mastered?'✓':'—'));
      if(!source.mastered&&source.currentLevel===5)lines.push(st('capped'));
    }
    if(Object.hasOwn(patch,'stamps'))
      lines.push(st('stamps')+': '+stampLabel(before.stamps)+' → '+stampLabel(source.stamps));
    else if(source.stamps===undefined)lines.push(st('stamps')+': '+st('unknown'));
    rows.push({id,key:before.key,name:before.name,type:lines.join('\n'),img:before.img,href:'/sprites/'+id,
      known:!down,isSprite:true,group,notes,gained,lost,theme:before.theme,before:{level:before.level,stamps:before.stamps},patch,source});
  }
  return rows.sort((a,b)=>a.group-b.group||a.id-b.id);
}
async function freshSprites(id,signal){
  const html=await fetchData(spriteURL(id),{credentials:'same-origin',cache:'no-store',redirect:'error'},'text',signal);
  const snapshot=spriteSnapshot(new DOMParser().parseFromString(html,'text/html'));
  if(snapshot.id!==id)throw new Error(st('own'));
  return snapshot;
}
function spriteWritePending(row,snapshot){
  const now=snapshot.items.get(row.id);
  if(!now||now.unreleased||now.key!==row.key)throw spriteError('S16');
  const fields=Object.keys(row.patch);
  if(fields.every(key=>now[key]===row.patch[key]))return false;
  // Check only the fields this row will write. Unknown stamps are never sent.
  if(fields.some(key=>now[key]!==row.before[key]))throw new Error(st('conflict'));
  return true;
}
async function confirmSprites(rows,id,signal){
  for(const ms of [500,1500,3000]){
    await pause(ms,signal);
    try{
      const snapshot=await freshSprites(id,signal);
      if(rows.every(row=>snapshot.items.get(row.id)?.key===row.key&&Object.entries(row.patch).every(([key,value])=>snapshot.items.get(row.id)?.[key]===value)))return;
    }catch(error){if(signal.aborted)throw error}
  }
  throw new Error(st('failure'));
}
async function onceSprites(id,signal){
  const initial=spriteSnapshot();
  if(initial.id!==id)throw new Error(st('own'));
  status.textContent=tr('Connecting to Epic Games…','Connessione a Epic…');
  const session=await login(signal,true);
  assertRunning(signal);
  status.textContent=st('reading');
  const {incoming,skipped,incomplete,expires}=await collectSprites(session,initial,signal);
  const current=await freshSprites(id,signal);
  // Validate catalog structure again before showing a preview.
  if(initial.items.size!==current.items.size||[...initial.items].some(([n,v])=>current.items.get(n)?.key!==v.key))throw spriteError('S17');
  const rows=spritePlan(current,incoming);
  if(!rows.length){status.textContent=st('none');return}
  title.textContent=st('title');
  status.textContent=tr('Epic account: ','Account Epic: ')+(session.displayName||session.account_id)+
    ' · Fortnite.GG Sprites #'+id+'. '+st('policy')+
    (skipped.size?tr(' Unmatched IDs skipped: ',' ID non riconosciuti esclusi dal confronto: ')+skipped.size+'.':'')+
    (incomplete.size?sp(12)+incomplete.size+'.':'');
  const selected=new Set(await preview(rows,expires,signal));
  assertRunning(signal);
  if(Date.now()>=expires)throw new Error(tr('Session expired. Start a new import.','Sessione scaduta. Ripeti il controllo.'));
  const approved=rows.filter(row=>selected.has(row.id));
  if(!approved.length)return;
  // Preflight every selected field before the first write, then reread per row.
  const latest=await freshSprites(id,signal);
  const pending=approved.filter(row=>spriteWritePending(row,latest));
  let written=0;
  try{
    for(const [index,row] of pending.entries()){
      let changed=false;
      for(const [field,value] of Object.entries(row.patch)){
        assertRunning(signal);
        const now=await freshSprites(id,signal);
        const change={...row,patch:{[field]:value}};
        if(!spriteWritePending(change,now))continue;
        // Epic's session is no longer needed here: stopping on its expiry would
        // only leave a partial import.
        if(readSpriteId()!==id)throw new Error(st('own'));
        // Match native requests: one field per POST, never an undocumented bulk
        // payload. No POST retries: a timeout may mean it was already saved.
        committed=true;close.disabled=true;reloadReady=true;
        status.textContent=st('saving')+(index+1)+' / '+pending.length;
        meter.hidden=false;fill.style.cssText='--p:'+index/pending.length;
        const body=new URLSearchParams({sprite:String(row.id),[field]:value}).toString();
        await fetchData('/sprites',{method:'POST',credentials:'same-origin',redirect:'error',
          headers:{'Content-Type':'application/x-www-form-urlencoded'},body},'text',signal);
        // Count the row at its first saved field so a later failure reports it.
        if(!changed){changed=true;written++}
      }
    }
    fill.style.cssText='--p:1';
    await confirmSprites(approved,id,signal);
    title.textContent=st('title');status.textContent=st('success')+written+'.';
  }catch(error){
    if(!committed)throw error;
    throw new Error(st('failure')+' '+st('success')+written+'. '+error.message);
  }
}

// Inherit the live Fortnite.GG button, font faces and theme variables.
// The dialog is isolated so the site's item handlers never toggle the locker.
function el(tag,text='',cls=''){
  const node=document.createElement(tag);
  node.className=cls;node.textContent=text;
  if(tag==='button')node.type='button';
  return node;
}
const launcher=el('button',tr('Import','Importa'),'button');
const reorder=document.querySelector(isSprites?'#sprites-save-image':'a[href*="custom-sort"]');
// Epic Games mark via Simple Icons v14 (https://simpleicons.org/).
const ns='http://www.w3.org/2000/svg';
const logo=document.createElementNS(ns,'svg'),mark=document.createElementNS(ns,'path');
logo.setAttribute('viewBox','0 0 24 24');
logo.setAttribute('aria-hidden','true');
logo.setAttribute('width','19');logo.setAttribute('height','19');
logo.style.cssText='position:absolute;inset-inline-start:0;top:50%;transform:translateY(-50%);pointer-events:none';
mark.setAttribute('fill','currentColor');
mark.setAttribute('d','M3.537 0C2.165 0 1.66.506 1.66 1.879V18.44a4.262 4.262 0 00.02.433c.031.3.037.59.316.92.027.033.311.245.311.245.153.075.258.13.43.2l8.335 3.491c.433.199.614.276.928.27h.002c.314.006.495-.071.928-.27l8.335-3.492c.172-.07.277-.124.43-.2 0 0 .284-.211.311-.243.28-.33.285-.621.316-.92a4.261 4.261 0 00.02-.434V1.879c0-1.373-.506-1.88-1.878-1.88zm13.366 3.11h.68c1.138 0 1.688.553 1.688 1.696v1.88h-1.374v-1.8c0-.369-.17-.54-.523-.54h-.235c-.367 0-.537.17-.537.539v5.81c0 .369.17.54.537.54h.262c.353 0 .523-.171.523-.54V8.619h1.373v2.143c0 1.144-.562 1.71-1.7 1.71h-.694c-1.138 0-1.7-.566-1.7-1.71V4.82c0-1.144.562-1.709 1.7-1.709zm-12.186.08h3.114v1.274H6.117v2.603h1.648v1.275H6.117v2.774h1.74v1.275h-3.14zm3.816 0h2.198c1.138 0 1.7.564 1.7 1.708v2.445c0 1.144-.562 1.71-1.7 1.71h-.799v3.338h-1.4zm4.53 0h1.4v9.201h-1.4zm-3.13 1.235v3.392h.575c.354 0 .523-.171.523-.54V4.965c0-.368-.17-.54-.523-.54zm-3.74 10.147a1.708 1.708 0 01.591.108 1.745 1.745 0 01.49.299l-.452.546a1.247 1.247 0 00-.308-.195.91.91 0 00-.363-.068.658.658 0 00-.28.06.703.703 0 00-.224.163.783.783 0 00-.151.243.799.799 0 00-.056.299v.008a.852.852 0 00.056.31.7.7 0 00.157.245.736.736 0 00.238.16.774.774 0 00.303.058.79.79 0 00.445-.116v-.339h-.548v-.565H7.37v1.255a2.019 2.019 0 01-.524.307 1.789 1.789 0 01-.683.123 1.642 1.642 0 01-.602-.107 1.46 1.46 0 01-.478-.3 1.371 1.371 0 01-.318-.455 1.438 1.438 0 01-.115-.58v-.008a1.426 1.426 0 01.113-.57 1.449 1.449 0 01.312-.46 1.418 1.418 0 01.474-.309 1.58 1.58 0 01.598-.111 1.708 1.708 0 01.045 0zm11.963.008a2.006 2.006 0 01.612.094 1.61 1.61 0 01.507.277l-.386.546a1.562 1.562 0 00-.39-.205 1.178 1.178 0 00-.388-.07.347.347 0 00-.208.052.154.154 0 00-.07.127v.008a.158.158 0 00.022.084.198.198 0 00.076.066.831.831 0 00.147.06c.062.02.14.04.236.061a3.389 3.389 0 01.43.122 1.292 1.292 0 01.328.17.678.678 0 01.207.24.739.739 0 01.071.337v.008a.865.865 0 01-.081.382.82.82 0 01-.229.285 1.032 1.032 0 01-.353.18 1.606 1.606 0 01-.46.061 2.16 2.16 0 01-.71-.116 1.718 1.718 0 01-.593-.346l.43-.514c.277.223.578.335.9.335a.457.457 0 00.236-.05.157.157 0 00.082-.142v-.008a.15.15 0 00-.02-.077.204.204 0 00-.073-.066.753.753 0 00-.143-.062 2.45 2.45 0 00-.233-.062 5.036 5.036 0 01-.413-.113 1.26 1.26 0 01-.331-.16.72.72 0 01-.222-.243.73.73 0 01-.082-.36v-.008a.863.863 0 01.074-.359.794.794 0 01.214-.283 1.007 1.007 0 01.34-.185 1.423 1.423 0 01.448-.066 2.006 2.006 0 01.025 0zm-9.358.025h.742l1.183 2.81h-.825l-.203-.499H8.623l-.198.498h-.81zm2.197.02h.814l.663 1.08.663-1.08h.814v2.79h-.766v-1.602l-.711 1.091h-.016l-.707-1.083v1.593h-.754zm3.469 0h2.235v.658h-1.473v.422h1.334v.61h-1.334v.442h1.493v.658h-2.255zm-5.3.897l-.315.793h.624zm-1.145 5.19h8.014l-4.09 1.348z');
const launcherLabel=el('span',launcher.textContent);
launcher.textContent='';
launcherLabel.style.cssText='position:relative;display:inline-block;padding-inline-start:25px';
logo.append(mark);launcherLabel.prepend(logo);launcher.append(launcherLabel);
launcher.style.cssText='margin:5px';
function alignLauncher(){
  if(!reorder||typeof getComputedStyle!=='function')return;
  const native=getComputedStyle(reorder);
  for(const name of ['display','box-sizing','height','min-height','line-height','font-family','font-size','font-weight','font-style','letter-spacing','padding-top','padding-right','padding-bottom','padding-left','margin-top','margin-right','margin-bottom','margin-left','vertical-align','align-items','justify-content','border-top-width','border-right-width','border-bottom-width','border-left-width','border-top-style','border-right-style','border-bottom-style','border-left-style']){
    launcher.style.setProperty(name,native.getPropertyValue(name));
  }
}
alignLauncher();
if(reorder){
  window.addEventListener('resize',alignLauncher);
  if(typeof ResizeObserver==='function')new ResizeObserver(alignLauncher).observe(reorder);
}
launcher.title=isSprites?st('title'):tr('Import from Epic Games','Importa da Epic Games');
if(reorder)reorder.after(launcher);
else (document.querySelector('.wishlist-card')||document.body).prepend(launcher);
const host=el('div'),root=host.attachShadow({mode:'closed'}),style=el('style');
style.textContent=`
*{box-sizing:border-box}
dialog{background:#2f3136;color:white;font:16px/1.35 fn-normal,Helvetica,Arial,sans-serif;
 padding:0;border:1px solid #ffffff20;border-radius:14px;width:min(760px,94vw);max-width:94vw;
 max-height:90dvh;box-shadow:0 12px 64px #0009;color-scheme:dark}
dialog[open]{display:flex;flex-direction:column}
dialog:not(.wide){width:min(440px,94vw)}
dialog::backdrop{background:#090b11bc}
header,footer,.tools{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header{background:#24262b;padding:17px 20px;justify-content:space-between}
h2{font:28px/1 fn,Impact,sans-serif;text-transform:uppercase;margin:4px 0 0}
p{padding:16px 20px;margin:0;color:#e3e5ea;overflow-wrap:anywhere}
button,a{cursor:pointer;color:inherit}
button{border:0;background:#50545e;border-radius:8px;font:18px/25px fn,Impact,sans-serif;
 text-transform:uppercase;padding:7px 14px 3px;box-shadow:inset 0 2px #ffffff38,0 4px 10px #0003}
button:hover:not(:disabled){filter:brightness(1.13)}
button:disabled{opacity:.45;cursor:default}
.primary{background:var(--fngg-yellow,#fce51e);color:#000;box-shadow:inset 0 2px #fff,0 4px 10px #0004}
button:focus-visible,a:focus-visible,label:has(input:focus-visible){outline:3px solid white;outline-offset:2px}
.tools{padding:0 20px 12px;justify-content:space-between}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px;padding:5px 20px 18px;overflow:auto;min-height:0}
article{min-width:0;background:#393c43;border-radius:8px;box-shadow:0 0 10px #0003;position:relative}
label{position:relative;display:block;border-radius:8px;cursor:pointer}
label:has(:checked){box-shadow:0 0 0 3px var(--fngg-yellow,#fce51e)}
input{position:absolute;top:6px;inset-inline-start:6px;width:21px;height:21px;accent-color:var(--fngg-yellow,#fce51e);cursor:pointer}
img{display:block;width:100%;max-width:104px;margin:0 auto;aspect-ratio:1;object-fit:cover;background:#23252a;border-radius:8px}
strong,small{display:block;padding:0 9px;overflow-wrap:anywhere}
strong{font:16px/1.15 fn,Impact,sans-serif;margin:8px 0 4px;text-transform:uppercase}
small{font-size:14px;color:#dcdee5;padding-bottom:9px;white-space:pre-line}
a{display:block;font-size:14px;text-decoration:none;padding:9px;color:#9ad9ff}
a:hover{text-decoration:underline}
footer{padding:14px 20px;background:#24262b;justify-content:flex-end}
[hidden]{display:none!important}
@media(max-width:410px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
// Sprites reuse Fortnite.GG's own stylesheets and class names, so cards, chips,
// stamps and buttons follow the site. These rules only lay out the dialog and
// keep it usable if a stylesheet fails to load.
const spriteStyle=`
dialog{--green:#6ee959;--spring:cubic-bezier(.34,1.56,.64,1);--ease:cubic-bezier(.2,.85,.2,1);--sprite-scale:1;
 width:min(440px,100% - 24px);max-width:none;max-height:min(860px,100dvh - 40px);margin:auto;padding:0;border:0;
 background:#24262b;color:#fff;border-radius:16px;box-shadow:0 0 0 1px rgba(255,255,255,.1),0 40px 100px -20px rgba(0,0,0,.85);
 font:16px/1.4 fn-normal,Helvetica,Arial,sans-serif;color-scheme:dark;overflow:hidden}
dialog[open]{display:flex;flex-direction:column}
dialog.wide{width:min(720px,100% - 24px)}
dialog::backdrop{background:rgba(0,0,0,.6)}
header{padding:20px 20px 0}
h2{margin:0;font:22px/1 fn,sans-serif;text-transform:uppercase;text-shadow:none}
p{margin:0;padding:10px 20px 16px;color:#b9bbbe;font-size:14.5px;overflow-wrap:anywhere}
.sprites-meter-bar{flex:none;margin:0 20px 20px;--c:var(--fngg-yellow)}
.groups{flex:1;min-height:0;padding:0 20px 20px;overflow:auto;scrollbar-color:#aaa transparent;scrollbar-width:thin}
.group{display:flex;align-items:center;gap:10px;margin:18px 0 10px}
.group:first-child{margin-top:0}
.group h3{flex:1;margin:0;font:18px/1 fn,sans-serif;text-transform:uppercase}
.group h3 span{color:#8e9297}
.group.down h3{color:#ffb199}
.group .sprite-chip{flex:none;border:0}
.sprites-grid.list-view{grid-template-columns:minmax(0,1fr);gap:8px;overflow:visible}
.list-view .sprite-card{align-items:center;padding-inline-end:14px;min-height:72px;cursor:pointer}
.list-view .sprite-card:has(.pick:checked)::after{display:block;opacity:1;--ring:var(--fngg-yellow)}
.list-view .sprite-card:has(.pick:focus-visible)::after{display:block;opacity:1;--ring:#fff}
.sprite-art{flex:none;align-self:stretch;width:84px}
.list-view .sprite-body{gap:3px;justify-content:center}
.list-view .sprite-name{align-self:flex-start;max-width:100%;font-size:16px}
.note{color:#b9bbbe;font-size:13.5px;line-height:1.25;overflow-wrap:anywhere}
.result{display:flex;flex:none;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:6px;max-width:45%;margin-inline-end:14px;font:bold 15px/1.2 fn-normal,sans-serif}
.result .old{color:#8e9297}
.result .new{color:#9af589}
.result .mastered{color:var(--fngg-yellow)}
.down-row .result .new{color:#ffb199}
.crown{width:22px;height:15px;background:url(/img/x/sprites/crown.webp) center/contain no-repeat}
.result .sprite-stamp{flex:none}
.result .sprite-stamp.lost{opacity:.45;filter:grayscale(1)}
.becomes{color:#8e9297}
[dir=rtl] .becomes{display:inline-block;transform:scaleX(-1)}
.pick{margin:0}
footer{display:flex;align-items:center;justify-content:flex-end;gap:12px;padding:14px 20px;background:rgba(0,0,0,.18)}
footer span{flex:1;color:#b9bbbe;font-size:14px}
footer .button,footer .button-grey{min-width:110px;font-size:17px;line-height:25px}
footer button:disabled{opacity:.45;cursor:default}
footer button:focus-visible{outline:3px solid #fff;outline-offset:2px}
[hidden]{display:none!important}
@media(max-width:520px){
 .result{flex-direction:column;align-items:flex-end;gap:3px;margin-inline-end:10px;padding:8px 0}
 .result .becomes,.result .crown{display:none}
 .sprite-art{width:66px}.list-view .sprite-card{padding-inline-end:10px}
 footer span{display:none}
}
`;
if(isSprites)style.textContent=spriteStyle;
const buttonClass=primary=>isSprites?(primary?'button':'button-grey'):primary?'primary':'';
const dialog=el('dialog'),header=el('header'),title=el('h2',tr('Import from Epic Games','Importa da Epic Games')),
 status=el('p'),tools=el('div','','tools'),grid=el('div','',isSprites?'groups':'grid'),footer=el('footer'),
 close=el('button',tr('Cancel','Annulla'),buttonClass(false)),ok=el('button','',buttonClass(true)),toggle=el('button'),count=el('span'),
 meter=el('div','','sprites-meter-bar'),fill=el('i');
dialog.setAttribute('lang',lang);
dialog.setAttribute('dir',lang==='ar'?'rtl':'ltr');
status.setAttribute('role','status');
dialog.setAttribute('aria-label',tr('Import from Epic Games','Importa da Epic Games'));
header.append(title);meter.append(fill);meter.hidden=true;
if(isSprites){
  footer.append(count,close,ok);
  // Clone the page's links so the exact versions already in use are reused.
  for(const link of document.querySelectorAll('link[rel="stylesheet"]')){
    const url=new URL(link.href,siteBase);
    if(url.origin!==siteBase||!/^\/css\/(?:global|sprites)\.css$/.test(url.pathname))continue;
    const sheet=el('link');sheet.rel='stylesheet';sheet.href=url.href;root.append(sheet);
  }
}else{tools.append(count,toggle);footer.append(close,ok)}
dialog.append(header,status,meter,tools,grid,footer);root.append(style,dialog);document.body.append(host);
let committed=false,reloadReady=false;
function clearList(){
  tools.hidden=grid.hidden=ok.hidden=meter.hidden=true;count.textContent='';
  grid.replaceChildren();dialog.classList.remove('wide');
  ok.onclick=toggle.onclick=null;
}
function dismiss(){
  if(committed)return;
  active=false;runController?.abort();dialog.close();
}
close.onclick=()=>{if(reloadReady)location.reload();else dismiss()};
dialog.oncancel=e=>{e.preventDefault();dismiss()};
function preview(rows,expires,signal){
  return new Promise(resolve=>{
    if(signal.aborted){resolve([]);return}
    dialog.classList.add('wide');
    grid.hidden=ok.hidden=false;tools.hidden=isSprites;
    const chosen=new Set(rows.filter(r=>r.known).map(r=>r.id)),checks=[],groups=[];
    function update(){
      ok.textContent=tr('Import (','Importa (')+chosen.size+')';ok.disabled=!chosen.size;
      toggle.textContent=chosen.size===rows.length?tr('Deselect all','Deseleziona tutti'):tr('Select all','Seleziona tutti');
      count.textContent=tr('Selected: ','Selezionati: ')+chosen.size+' / '+rows.length;
      // Each group has its own button: one global button would sweep decreases in.
      for(const g of groups)g.button.textContent=g.items.every(([,id])=>chosen.has(id))?tr('Deselect all','Deseleziona tutti'):tr('Select all','Seleziona tutti');
    }
    function setAll(items,all){for(const [check,id] of items){check.checked=all;if(all)chosen.add(id);else chosen.delete(id)}update()}
    for(const r of rows){
      if(r.isSprite){spriteRow(r);continue}
      const tile=el('article'),label=el('label'),check=el('input'),img=el('img'),link=el('a',tr('Details ↗','Dettagli ↗'));
      check.type='checkbox';check.checked=chosen.has(r.id);checks.push([check,r.id]);
      check.onchange=()=>{if(check.checked)chosen.add(r.id);else chosen.delete(r.id);update()};
      img.loading='lazy';img.alt='';img.onerror=()=>{img.hidden=true};
      img.src='/img/items/'+r.id+'/icon.jpg';
      link.href='/cosmetics?id='+r.id;link.target='_blank';link.rel='noopener noreferrer';
      label.append(img,check,el('strong',r.name),
        el('small',r.type+' · #'+r.id+(r.known?'':tr(' · ID only',' · solo ID'))));
      tile.append(label,link);grid.append(tile);
    }
    function spriteGroup(r){
      let g=groups.find(x=>x.group===r.group);
      if(g)return g;
      const head=el('div','',r.group===2?'group down':'group'),name=el('h3',sp(r.group)+' '),list=el('div','','sprites-grid list-view');
      g={group:r.group,items:[],list,button:el('button','','sprite-chip')};
      name.append(el('span',String(rows.filter(x=>x.group===r.group).length)));
      g.button.onclick=()=>setAll(g.items,!g.items.every(([,id])=>chosen.has(id)));
      head.append(name,g.button);grid.append(head,list);groups.push(g);
      return g;
    }
    function spriteRow(r){
      const g=spriteGroup(r),card=el('label','','sprite-card'+(r.group===2?' down-row':'')),art=el('div','','sprite-art '+(r.theme||'')),
        body=el('div','','sprite-body'),name=el('a',r.name,'sprite-name'),result=el('div','','result'),check=el('input','','checkbox-v2 pick');
      check.type='checkbox';check.checked=chosen.has(r.id);check.setAttribute('aria-label',r.name);
      check.onchange=()=>{if(check.checked)chosen.add(r.id);else chosen.delete(r.id);update()};
      g.items.push([check,r.id]);
      if(r.img){const img=el('img');img.loading='lazy';img.alt='';img.onerror=()=>{img.hidden=true};img.src=r.img;art.append(img)}
      name.href=r.href;name.target='_blank';name.rel='noopener noreferrer';
      // Exact Epic level, XP and before/after values stay one hover away.
      card.title=r.type;
      body.append(name,el('div',r.notes.join(' · '),'note'));
      if(r.patch.level!==undefined){
        const text=level=>level===5?sp(4):sp(3)+' '+level;
        if(r.before.level>0)result.append(el('span',text(r.before.level),'old'),el('span','→','becomes'));
        if(r.patch.level===5)result.append(el('span','','crown'));
        result.append(el('span',text(r.patch.level),r.patch.level===5?'new mastered':'new'));
      }
      for(const bit of [1,2])if((r.gained|r.lost)&bit){
        const stamp=el('span','','sprite-stamp sprite-stamp-'+bit+(r.lost&bit?' lost':''));
        stamp.setAttribute('role','img');stamp.setAttribute('aria-label',(r.lost&bit?'− ':'+ ')+stampLabel(bit));
        stamp.title=stampLabel(bit);result.append(stamp);
      }
      card.append(art,body,result,check);g.list.append(card);
    }
    let settled=false;
    function finish(ids){
      if(settled)return;
      settled=true;clearTimeout(timer);
      signal.removeEventListener('abort',onAbort);
      clearList();resolve(ids);
    }
    const onAbort=()=>finish([]);
    const timer=setTimeout(()=>finish([]),Math.max(1,expires-Date.now()));
    signal.addEventListener('abort',onAbort,{once:true});
    toggle.onclick=()=>setAll(checks,chosen.size!==rows.length);
    ok.onclick=e=>{if(e.isTrusted&&active&&chosen.size)finish(Date.now()<expires?[...chosen]:[])};
    update();
  });
}
async function once(lockerId,signal){
  status.textContent=tr('Checking locker…','Verifico il locker…');
  if(readLockerId()!==lockerId)throw Error(tr('Locker changed. Reload and try again.','Locker cambiato. Ricarica e riprova.'));
  assertRunning(signal);
  status.textContent=tr('Connecting to Epic Games…','Connessione a Epic…');
  const session=await login(signal);
  assertRunning(signal);
  const expires=Date.now()+1000*(Number(session.expires_in)||config.sessionFallbackSeconds)-config.sessionSafetyMarginMs;
  status.textContent=tr('Comparing items with Fortnite.GG…','Confronto gli oggetti con Fortnite.GG…');
  const {result,skipped,details,createdDay}=await collect(session,signal);
  assertRunning(signal);
  const current=await fresh(lockerId,signal);
  assertRunning(signal);
  const ids=compare(current,result);
  const note=skipped.size?tr(' Unmatched IDs skipped: ',' ID non riconosciuti esclusi dal confronto: ')+skipped.size+'.':'';
  if(!ids.length){status.textContent=tr('No new items found.','Nessuna novità tra gli oggetti riconosciuti.')+note;return}
  status.textContent=tr('Loading item names and types…','Recupero nomi e categorie…');
  const rows=await descriptions(ids,details,signal);
  assertRunning(signal);
  title.textContent=tr('New items: ','Nuovi oggetti: ')+ids.length;
  const account=session.displayName||session.account_id;
  status.textContent=tr('Epic account: ','Account Epic: ')+account+tr(' · Fortnite.GG locker #',' · Locker Fortnite.GG #')+lockerId+'. '+tr('Select items to add.','Scegli gli oggetti da aggiungere.')+note;
  const selected=await preview(rows,expires,signal);
  assertRunning(signal);
  if(!selected.length)throw Error(tr('Session expired. Start a new import.','Sessione scaduta. Ripeti il controllo.'));
  status.textContent=tr('Checking the latest locker…','Verifico il locker aggiornato…');
  const latest=await fresh(lockerId,signal);
  assertRunning(signal);
  const next=approved(latest,result,selected);
  if(Date.now()>=expires)throw Error(tr('Session expired. Start a new import.','Sessione scaduta. Ripeti il controllo.'));
  if(next.length===latest.length){status.textContent=tr('Selected items are already in your locker.','Gli oggetti scelti sono già presenti.');return}
  status.textContent=tr('Preparing import link…','Preparazione del link di importazione…');
  const url=importLink(next,createdDay,lockerId);
  assertRunning(signal);
  if(Date.now()>=expires)throw Error(tr('Session expired. Start a new import.','Sessione scaduta. Ripeti il controllo.'));
  committed=true;close.disabled=true;
  title.textContent=tr('Importing','Importazione');
  status.textContent=tr('Waiting for Fortnite.GG to confirm…','Attendo la conferma da Fortnite.GG…');
  // Submit exactly once. Only the read-only confirmation may be retried.
  const frame=document.createElement('iframe');
  frame.setAttribute('aria-hidden','true');
  frame.tabIndex=-1;
  frame.style.cssText='position:fixed;left:-2000px;top:0;width:1024px;height:720px;opacity:0;pointer-events:none;border:0';
  frame.referrerPolicy='no-referrer';
  let actual;
  try{
    frame.src=url;
    document.body.append(frame);
    actual=await confirmImport(next,lockerId,signal);
  }finally{frame.remove()}

  title.textContent=tr('Locker updated','Locker aggiornato');
  status.textContent=tr('Items added: ','Oggetti aggiunti: ')+(next.length-latest.length)+tr('. Total: ','. Totale: ')+actual.length+'.';
  reloadReady=true;
}
launcher.onclick=async e=>{
  if(!e.isTrusted||launcher.disabled)return;
  const controller=new AbortController();
  runController=controller;
  const {signal}=controller;
  launcher.disabled=true;active=true;committed=false;reloadReady=false;close.className=buttonClass(false);
  clearList();close.textContent=tr('Cancel','Annulla');title.textContent=isSprites?st('title'):tr('Import from Epic Games','Importa da Epic Games');
  try{
    dialog.showModal();
    const lockerId=isSprites?readSpriteId():readLockerId();
    const run=()=>isSprites?onceSprites(lockerId,signal):once(lockerId,signal);
    if(navigator.locks)await navigator.locks.request((isSprites?'sprites-sync-':'locker-sync-')+lockerId,{ifAvailable:true},async lock=>{
      if(!lock)throw Error(tr('Another tab is already checking your locker.','Controllo già avviato in un’altra scheda.'));
      assertRunning(signal);
      await run();
    });
    else await run();
  }catch(err){
    if(!signal.aborted){
      title.textContent=isSprites?st('title'):committed?tr('Check your locker','Verifica necessaria'):tr('Import stopped','Controllo interrotto');
      status.textContent=err.message;
    }
  }finally{
    controller.abort();runController=null;
    active=committed=false;clearList();
    close.disabled=launcher.disabled=false;
    close.className=buttonClass(reloadReady);
    close.textContent=reloadReady?tr('Reload','Ricarica'):tr('Close','Chiudi');
  }
};
})();
