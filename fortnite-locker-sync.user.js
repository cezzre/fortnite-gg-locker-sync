// ==UserScript==
// @name         Fortnite.GG • Locker & Sprites Sync
// @name:ar      Fortnite.GG • مزامنة الخزانة والأرواح
// @name:de      Fortnite.GG • Spind & Geister synchronisieren
// @name:es      Fortnite.GG • Sincronizar taquilla y espíritus
// @name:es-419  Fortnite.GG • Sincronizar casillero y espíritus
// @name:fr      Fortnite.GG • Synchroniser casier et esprits
// @name:it      Fortnite.GG • Sincronizza armadietto e spiritelli
// @name:ja      Fortnite.GG • ロッカーと精霊を同期
// @name:ko      Fortnite.GG • 보관함 및 정령 동기화
// @name:pl      Fortnite.GG • Synchronizuj szafkę i duszki
// @name:pt-BR   Fortnite.GG • Sincronizar vestiário e Elementais
// @name:ru      Fortnite.GG • Синхронизация шкафчика и духов
// @name:tr      Fortnite.GG • Dolabı ve büyücükleri eşitle
// @namespace    local.fortnite.sync
// @version      1.15.0.6
// @description  Preview and selectively sync Epic Games cosmetics and Sprites with your own Fortnite.GG collections.
// @description:ar زامن عناصر التجميل والأرواح من Epic Games مع مجموعاتك على Fortnite.GG، مع معاينة التغييرات واختيارها.
// @description:de Synchronisiere kosmetische Gegenstände und Geister von Epic Games mit deinen Fortnite.GG-Sammlungen – mit Vorschau und Auswahl.
// @description:es Sincroniza tus cosméticos y espíritus de Epic Games con tus colecciones de Fortnite.GG, con vista previa y selección de cambios.
// @description:es-419 Sincroniza tus cosméticos y espíritus de Epic Games con tus colecciones de Fortnite.GG, con vista previa y selección de cambios.
// @description:fr Synchronisez vos cosmétiques et esprits Epic Games avec vos collections Fortnite.GG, avec aperçu et choix des changements.
// @description:it Sincronizza cosmetici e spiritelli di Epic Games con le tue collezioni su Fortnite.GG, con anteprima e scelta delle modifiche.
// @description:ja Epic Gamesのコスメティックと精霊を、変更を確認・選択しながらFortnite.GGのコレクションに同期します。
// @description:ko Epic Games의 꾸미기 아이템과 정령을 미리 보고 선택하여 Fortnite.GG 컬렉션에 동기화합니다.
// @description:pl Synchronizuj przedmioty kosmetyczne i duszki z Epic Games ze swoimi kolekcjami Fortnite.GG – z podglądem i wyborem zmian.
// @description:pt-BR Sincronize seus cosméticos e Elementais da Epic Games com suas coleções do Fortnite.GG, com prévia e escolha das mudanças.
// @description:ru Синхронизация косметических предметов и духов из Epic Games с вашими коллекциями Fortnite.GG с предпросмотром и выбором изменений.
// @description:tr Epic Games kozmetiklerini ve büyücüklerini, değişiklikleri önizleyip seçerek Fortnite.GG koleksiyonlarınla eşitle.
// @match        https://fortnite.gg/*
// @inject-into  content
// @noframes
// @run-at       document-end
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @grant        GM.openInTab
// @connect      fortnite-api.com
// @connect      account-public-service-prod.ol.epicgames.com
// @connect      fortnite-public-service-prod11.ol.epicgames.com
// @connect      statsproxy-public-service-live.ol.epicgames.com
// @connect      fn-service-habanero-live-public.ogs.live.on.epicgames.com
// @connect      api.epicgames.dev
// @connect      gc.svc.live.fngw.ol.epicgames.com
// @connect      prod.fn-api.cc
// @updateURL    https://raw.githubusercontent.com/cezzre/fortnite-gg-locker-sync/main/fortnite-locker-sync.meta.js
// @downloadURL  https://raw.githubusercontent.com/cezzre/fortnite-gg-locker-sync/main/fortnite-locker-sync.user.js
// @license      MIT
// ==/UserScript==
/*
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
  const config = Object.freeze({
    minCatalogEntries: 20000,
    maxEncodedLength: 31000,
    requestTimeoutMs: 60000,
    permissionWaitMs: 120000,
    optionalWaitMs: 30000,
    snapshotTimeoutMs: 9000,
    renderIdleTimeoutMs: 7000,
    sessionFallbackSeconds: 7200,
    sessionSafetyMarginMs: 30000,
  });
  // UI translations are bundled locally; no locale files are downloaded.
  const supportedLanguages = Object.freeze([
    'en',
    'ar',
    'de',
    'es',
    'es-419',
    'fr',
    'it',
    'ja',
    'ko',
    'pl',
    'pt-BR',
    'ru',
    'tr',
  ]);

  function normalizeLanguage(raw) {
    const tag = String(raw || '')
      .trim()
      .replace(/_/g, '-')
      .toLowerCase();
    const exact = supportedLanguages.find((code) => code.toLowerCase() === tag);
    if (exact) return exact;
    if (/^es-(419|la|mx|ar|co|cl|pe|ve)(-|$)/.test(tag)) return 'es-419';
    const base = tag.split('-')[0];
    if (base === 'pt') return 'pt-BR';
    return supportedLanguages.includes(base) ? base : null;
  }
  const lang =
    normalizeLanguage(document.documentElement.lang) || normalizeLanguage(navigator.language) || 'en';
  const translations = {
    'ar': {
      'Bundles you may own': 'حزم قد تكون لديك',
      'Items owned: ': 'العناصر المملوكة: ',
      ' Bundles or built-in emotes could not be checked.': ' تعذر التحقق من الحزم أو الرقصات المدمجة.',
      'Invalid locker link.': 'رابط الخزانة غير صالح.',
      'Open your own locker.': 'افتح خزانتك الخاصة.',
      'Open your own locker using its Fortnite.GG link.': 'افتح خزانتك الخاصة من رابطها على Fortnite.GG.',
      'Canceled': 'تم الإلغاء',
      'Could not connect to ': 'تعذر الاتصال بـ ',
      'Request timed out: ': 'انتهت مهلة الطلب إلى ',
      'Invalid Epic Games link': 'رابط Epic Games غير صالح',
      'Waiting for Epic Games to confirm sign-in…': 'في انتظار تأكيد تسجيل الدخول من Epic Games…',
      'Checking Epic Games sign-in…': 'جارٍ التحقق من تسجيل الدخول إلى Epic Games…',
      'Invalid session': 'الجلسة غير صالحة',
      'Sign-in expired. Try again.': 'انتهت صلاحية تسجيل الدخول. حاول مجددًا.',
      'Locker items unavailable.': 'عناصر الخزانة غير متاحة.',
      'Incomplete locker. Clear filters and reload.':
        'الخزانة غير مكتملة. أزل عوامل التصفية وأعد تحميل الصفحة.',
      'Incomplete catalog.': 'الكتالوج غير مكتمل.',
      'No cosmetics could be mapped. Try again after the catalog updates.':
        'لم يتم التعرف على أي عنصر تجميلي. حاول مجددًا بعد تحديث الكتالوج.',
      'Incomplete locker data.': 'بيانات الخزانة غير مكتملة.',
      'Invalid item list.': 'قائمة العناصر غير صالحة.',
      'Invalid Epic profile creation date.': 'تاريخ إنشاء ملف Epic غير صالح.',
      'Import link too long.': 'رابط الاستيراد طويل جدًا.',
      'Incomplete profile.': 'الملف غير مكتمل.',
      'Epic profile does not match the signed-in account.': 'ملف Epic لا يطابق الحساب الذي سجلت الدخول إليه.',
      'Reading locker… ': 'جارٍ تحميل الخزانة… ',
      'Invalid or duplicate IDs. ': 'معرّفات غير صالحة أو مكررة. ',
      'Incomplete locker. ': 'الخزانة غير مكتملة. ',
      'Items read: ': 'العناصر المحمّلة: ',
      'Jam Track': 'مقطوعة موسيقية',
      'Banner': 'راية',
      'Import not confirmed. Your browser may have blocked it. Reload your locker before retrying.':
        'لم يتم تأكيد الاستيراد. ربما حظره المتصفح. أعد تحميل خزانتك قبل المحاولة مجددًا.',
      ' Last read error: ': ' آخر خطأ: ',
      'Import': 'استيراد',
      'Import from Epic Games': 'الاستيراد من Epic Games',
      'Cancel': 'إلغاء',
      'Import (': 'استيراد (',
      'Deselect all': 'إلغاء تحديد الكل',
      'Select all': 'تحديد الكل',
      'Selected: ': 'العناصر المحددة: ',
      'ID only': 'المعرّف فقط',
      'Checking locker…': 'جارٍ التحقق من الخزانة…',
      'Locker changed. Reload and try again.': 'تغيرت الخزانة. أعد تحميل الصفحة وحاول مجددًا.',
      'Connecting to Epic Games…': 'جارٍ الاتصال بـ Epic Games…',
      'Comparing items with Fortnite.GG…': 'جارٍ مقارنة العناصر مع Fortnite.GG…',
      ' Unmatched IDs skipped: ': ' المعرّفات غير المطابقة التي تم تخطيها: ',
      'No new items found.': 'لم يتم العثور على عناصر جديدة.',
      'Loading item names and types…': 'جارٍ تحميل الأسماء والفئات…',
      'New items: ': 'العناصر الجديدة: ',
      'Epic account: ': 'حساب Epic: ',
      ' · Fortnite.GG locker #': ' · خزانة Fortnite.GG رقم ',
      'Select items to add.': 'حدد العناصر التي تريد إضافتها.',
      'Session expired. Start a new import.': 'انتهت صلاحية الجلسة. ابدأ عملية استيراد جديدة.',
      'Checking the latest locker…': 'جارٍ التحقق من الخزانة مرة أخرى…',
      'Selected items are already in your locker.': 'العناصر المحددة موجودة بالفعل في خزانتك.',
      'Preparing import link…': 'جارٍ تجهيز رابط الاستيراد…',
      'Importing': 'جارٍ الاستيراد',
      'Waiting for Fortnite.GG to confirm…': 'في انتظار التأكيد من Fortnite.GG…',
      'Locker updated': 'تم تحديث الخزانة',
      'Items added: ': 'العناصر المضافة: ',
      '. Total: ': '. الإجمالي: ',
      'Another tab is already checking your locker.': 'تتحقق علامة تبويب أخرى من خزانتك بالفعل.',
      'Check your locker': 'تحقق من خزانتك',
      'Import stopped': 'تم إيقاف الاستيراد',
      'Reload': 'إعادة التحميل',
      'Close': 'إغلاق',
      'Not owned on Epic: ': 'عناصر غير مملوكة على Epic: ',
      'Show': 'عرض',
      'Back': 'رجوع',
      'Remove (': 'إزالة (',
      'Removing': 'جارٍ الإزالة',
      'Items removed: ': 'العناصر المزالة: ',
      'These items are in your Fortnite.GG locker, but not on Epic.':
        'هذه العناصر موجودة في خزانتك على Fortnite.GG، لكنها غير موجودة على Epic.',
      ' Removal is off because some Epic items were not recognized.':
        ' الإزالة متوقفة لأنه لم يتم التعرف على بعض عناصر Epic.',
      'Selected items are no longer in your locker.': 'لم تعد العناصر المحددة موجودة في خزانتك.',
      'Removal not confirmed. Reload your locker before retrying.':
        'لم يتم تأكيد الإزالة. أعد تحميل خزانتك قبل المحاولة مجددًا.',
      '. If your browser asks for permission, allow it: this continues on its own.':
        '. إذا طلب المتصفح إذنًا، فاسمح به: ستستمر العملية تلقائيًا.',
      'Statistics': 'الإحصائيات',
      'Loading statistics…': 'جارٍ تحميل الإحصائيات…',
      'Statistics unavailable.': 'الإحصائيات غير متاحة.',
      'Account created: ': 'تاريخ إنشاء الحساب: ',
      'Wins': 'الانتصارات',
      'Matches': 'المباريات',
      'Win rate': 'نسبة الفوز',
      'Eliminations': 'الإقصاءات',
      'Eliminations per match': 'الإقصاءات لكل مباراة',
      'Time played': 'وقت اللعب',
      'All time': 'كل الأوقات',
      'Recent activity': 'النشاط الأخير',
      'Modes': 'الأوضاع',
      'Show all (': 'عرض الكل (',
      'Team size': 'حجم الفريق',
      'Device': 'الجهاز',
      'Solo': 'فردي',
      'Duos': 'ثنائي',
      'Trios': 'ثلاثي',
      'Squads': 'فرق',
      'Other': 'أخرى',
      'Keyboard and mouse': 'لوحة المفاتيح والفأرة',
      'Controller': 'وحدة التحكم',
      'Touch': 'اللمس',
      'Levels': 'المستويات',
      'Account level': 'مستوى الحساب',
      'Season level': 'مستوى الموسم',
      'Season wins': 'انتصارات الموسم',
      'Past seasons': 'المواسم السابقة',
      'Season': 'الموسم',
      'Level': 'المستوى',
      'Battle Pass': 'باتل باس',
      'No matches in this period.': 'لا توجد مباريات في هذه الفترة.',
      'Details': 'التفاصيل',
      'Score': 'النقاط',
      'Players outlived': 'اللاعبون الذين تفوقت عليهم',
      'Average match': 'متوسط مدة المباراة',
      'Matches per win': 'المباريات لكل فوز',
      'Crowned Victories': 'الانتصارات المتوجة',
      'Last match': 'آخر مباراة',
      'Seasons played': 'المواسم التي لعبتها',
      'Cosmetics owned': 'العناصر التجميلية المملوكة',
      'Outfits': 'الأزياء',
      'Back Blings': 'حقائب الظهر',
      'Pickaxes': 'المعاول',
      'Emotes': 'الرقصات',
      'Gliders': 'الطائرات الشراعية',
      'Wraps': 'الأغلفة',
      'Loading Screens': 'شاشات التحميل',
      'Music': 'الموسيقى',
      'Contrails': 'آثار الهبوط',
      'Ranked': 'التصنيف',
      'Rank': 'الرتبة',
      'Best rank': 'أفضل رتبة',
      'Progress': 'التقدم',
      'Ranked data unavailable.': 'بيانات التصنيف غير متاحة.',
      'Bronze': 'برونزي',
      'Silver': 'فضي',
      'Gold': 'ذهبي',
      'Platinum': 'بلاتيني',
      'Diamond': 'ماسي',
      'Elite': 'نخبة',
      'Champion': 'بطل',
      'Combined': 'مدمج',
      'Season XP': 'نقاط خبرة الموسم',
      'XP in the level': 'XP ضمن المستوى',
      'Rested XP': 'XP الراحة',
      'Creative XP this week': 'XP الإبداعي هذا الأسبوع',
      'Playtime XP this week': 'XP وقت اللعب هذا الأسبوع',
      'Pass level': 'مستوى الباس',
      'Past passes': 'الباسات السابقة',
      'Purchased': 'تم شراؤه',
    },
    'de': {
      'Bundles you may own': 'Pakete, die du vielleicht besitzt',
      'Items owned: ': 'Gegenstände im Besitz: ',
      ' Bundles or built-in emotes could not be checked.':
        ' Pakete oder integrierte Emotes konnten nicht geprüft werden.',
      'Invalid locker link.': 'Ungültiger Spind-Link.',
      'Open your own locker.': 'Öffne deinen eigenen Spind.',
      'Open your own locker using its Fortnite.GG link.':
        'Öffne deinen eigenen Spind über seinen Fortnite.GG-Link.',
      'Canceled': 'Abgebrochen',
      'Could not connect to ': 'Verbindung nicht möglich zu ',
      'Request timed out: ': 'Zeitüberschreitung bei der Anfrage an ',
      'Invalid Epic Games link': 'Ungültiger Epic-Games-Link',
      'Waiting for Epic Games to confirm sign-in…': 'Warte auf die Anmeldebestätigung von Epic Games…',
      'Checking Epic Games sign-in…': 'Epic-Games-Anmeldung wird überprüft…',
      'Invalid session': 'Ungültige Sitzung',
      'Sign-in expired. Try again.': 'Anmeldung abgelaufen. Versuche es erneut.',
      'Locker items unavailable.': 'Spind-Gegenstände nicht verfügbar.',
      'Incomplete locker. Clear filters and reload.':
        'Spind unvollständig. Entferne die Filter und lade die Seite neu.',
      'Incomplete catalog.': 'Unvollständiger Katalog.',
      'No cosmetics could be mapped. Try again after the catalog updates.':
        'Es wurden keine kosmetischen Gegenstände erkannt. Versuche es nach einer Katalogaktualisierung erneut.',
      'Incomplete locker data.': 'Unvollständige Spind-Daten.',
      'Invalid item list.': 'Ungültige Gegenstandsliste.',
      'Invalid Epic profile creation date.': 'Ungültiges Erstellungsdatum des Epic-Profils.',
      'Import link too long.': 'Import-Link zu lang.',
      'Incomplete profile.': 'Unvollständiges Profil.',
      'Epic profile does not match the signed-in account.':
        'Das Epic-Profil gehört nicht zum angemeldeten Konto.',
      'Reading locker… ': 'Spind wird geladen… ',
      'Invalid or duplicate IDs. ': 'Ungültige oder doppelte IDs. ',
      'Incomplete locker. ': 'Unvollständiger Spind. ',
      'Items read: ': 'Geladene Gegenstände: ',
      'Jam Track': 'Jam-Song',
      'Banner': 'Banner',
      'Import not confirmed. Your browser may have blocked it. Reload your locker before retrying.':
        'Import nicht bestätigt. Möglicherweise hat dein Browser ihn blockiert. Lade deinen Spind neu, bevor du es erneut versuchst.',
      ' Last read error: ': ' Letzter Fehler: ',
      'Import': 'Importieren',
      'Import from Epic Games': 'Von Epic Games importieren',
      'Cancel': 'Abbrechen',
      'Import (': 'Importieren (',
      'Deselect all': 'Auswahl aufheben',
      'Select all': 'Alle auswählen',
      'Selected: ': 'Ausgewählt: ',
      'ID only': 'Nur ID',
      'Checking locker…': 'Spind wird überprüft…',
      'Locker changed. Reload and try again.': 'Spind geändert. Lade die Seite neu und versuche es erneut.',
      'Connecting to Epic Games…': 'Verbindung zu Epic Games wird hergestellt…',
      'Comparing items with Fortnite.GG…': 'Gegenstände werden mit Fortnite.GG verglichen…',
      ' Unmatched IDs skipped: ': ' Übersprungene unbekannte IDs: ',
      'No new items found.': 'Keine neuen Gegenstände gefunden.',
      'Loading item names and types…': 'Namen und Kategorien werden geladen…',
      'New items: ': 'Neue Gegenstände: ',
      'Epic account: ': 'Epic-Konto: ',
      ' · Fortnite.GG locker #': ' · Fortnite.GG-Spind #',
      'Select items to add.': 'Wähle die hinzuzufügenden Gegenstände aus.',
      'Session expired. Start a new import.': 'Sitzung abgelaufen. Starte einen neuen Import.',
      'Checking the latest locker…': 'Spind wird erneut überprüft…',
      'Selected items are already in your locker.':
        'Die ausgewählten Gegenstände sind bereits in deinem Spind.',
      'Preparing import link…': 'Import-Link wird vorbereitet…',
      'Importing': 'Import läuft',
      'Waiting for Fortnite.GG to confirm…': 'Warte auf die Bestätigung von Fortnite.GG…',
      'Locker updated': 'Spind aktualisiert',
      'Items added: ': 'Hinzugefügte Gegenstände: ',
      '. Total: ': '. Gesamt: ',
      'Another tab is already checking your locker.': 'Ein anderer Tab überprüft deinen Spind bereits.',
      'Check your locker': 'Überprüfe deinen Spind',
      'Import stopped': 'Import angehalten',
      'Reload': 'Neu laden',
      'Close': 'Schließen',
      'Not owned on Epic: ': 'Nicht auf Epic im Besitz: ',
      'Show': 'Anzeigen',
      'Back': 'Zurück',
      'Remove (': 'Entfernen (',
      'Removing': 'Wird entfernt',
      'Items removed: ': 'Entfernte Gegenstände: ',
      'These items are in your Fortnite.GG locker, but not on Epic.':
        'Diese Gegenstände sind in deinem Fortnite.GG-Spind, aber nicht auf Epic.',
      ' Removal is off because some Epic items were not recognized.':
        ' Entfernen ist deaktiviert, weil einige Epic-Gegenstände nicht erkannt wurden.',
      'Selected items are no longer in your locker.':
        'Die ausgewählten Gegenstände sind nicht mehr in deinem Spind.',
      'Removal not confirmed. Reload your locker before retrying.':
        'Entfernen nicht bestätigt. Lade deinen Spind neu, bevor du es erneut versuchst.',
      '. If your browser asks for permission, allow it: this continues on its own.':
        '. Falls dein Browser um Erlaubnis bittet, stimme zu: Es geht dann von selbst weiter.',
      'Statistics': 'Statistiken',
      'Loading statistics…': 'Statistiken werden geladen…',
      'Statistics unavailable.': 'Statistiken nicht verfügbar.',
      'Account created: ': 'Konto erstellt: ',
      'Wins': 'Siege',
      'Matches': 'Partien',
      'Win rate': 'Siegquote',
      'Eliminations': 'Eliminierungen',
      'Eliminations per match': 'Eliminierungen pro Partie',
      'Time played': 'Spielzeit',
      'All time': 'Gesamt',
      'Recent activity': 'Letzte Aktivität',
      'Modes': 'Modi',
      'Show all (': 'Alle anzeigen (',
      'Team size': 'Teamgröße',
      'Device': 'Gerät',
      'Solo': 'Solo',
      'Duos': 'Duos',
      'Trios': 'Trios',
      'Squads': 'Teams',
      'Other': 'Andere',
      'Keyboard and mouse': 'Tastatur und Maus',
      'Controller': 'Controller',
      'Touch': 'Touch',
      'Levels': 'Level',
      'Account level': 'Konto-Level',
      'Season level': 'Saison-Level',
      'Season wins': 'Saisonsiege',
      'Past seasons': 'Vergangene Saisons',
      'Season': 'Saison',
      'Level': 'Level',
      'Battle Pass': 'Battle Pass',
      'No matches in this period.': 'Keine Partien in diesem Zeitraum.',
      'Details': 'Details',
      'Score': 'Punkte',
      'Players outlived': 'Überlebte Spieler',
      'Average match': 'Durchschnittliche Partie',
      'Matches per win': 'Partien pro Sieg',
      'Crowned Victories': 'Gekrönte Siege',
      'Last match': 'Letzte Partie',
      'Seasons played': 'Gespielte Saisons',
      'Cosmetics owned': 'Kosmetische Gegenstände',
      'Outfits': 'Outfits',
      'Back Blings': 'Rücken-Accessoires',
      'Pickaxes': 'Erntewerkzeuge',
      'Emotes': 'Emotes',
      'Gliders': 'Hängegleiter',
      'Wraps': 'Lackierungen',
      'Loading Screens': 'Ladebildschirme',
      'Music': 'Musik',
      'Contrails': 'Flugspuren',
      'Ranked': 'Rangliste',
      'Rank': 'Rang',
      'Best rank': 'Bester Rang',
      'Progress': 'Fortschritt',
      'Ranked data unavailable.': 'Ranglistendaten nicht verfügbar.',
      'Bronze': 'Bronze',
      'Silver': 'Silber',
      'Gold': 'Gold',
      'Platinum': 'Platin',
      'Diamond': 'Diamant',
      'Elite': 'Elite',
      'Champion': 'Champion',
      'Combined': 'Kombiniert',
      'Season XP': 'Saison-EP',
      'XP in the level': 'EP im Level',
      'Rested XP': 'Erholungs-EP',
      'Creative XP this week': 'Kreativ-EP diese Woche',
      'Playtime XP this week': 'Spielzeit-EP diese Woche',
      'Pass level': 'Pass-Level',
      'Past passes': 'Vergangene Pässe',
      'Purchased': 'Gekauft',
    },
    'es': {
      'Bundles you may own': 'Lotes que quizá tengas',
      'Items owned: ': 'Objetos que tienes: ',
      ' Bundles or built-in emotes could not be checked.':
        ' No se han podido comprobar los lotes o los gestos integrados.',
      'Invalid locker link.': 'Enlace de taquilla no válido.',
      'Open your own locker.': 'Abre tu propia taquilla.',
      'Open your own locker using its Fortnite.GG link.':
        'Abre tu propia taquilla desde su enlace de Fortnite.GG.',
      'Canceled': 'Cancelado',
      'Could not connect to ': 'No se pudo conectar con ',
      'Request timed out: ': 'Se agotó el tiempo de la solicitud a ',
      'Invalid Epic Games link': 'Enlace de Epic Games no válido',
      'Waiting for Epic Games to confirm sign-in…':
        'Esperando a que Epic Games confirme el inicio de sesión…',
      'Checking Epic Games sign-in…': 'Comprobando el inicio de sesión en Epic Games…',
      'Invalid session': 'Sesión no válida',
      'Sign-in expired. Try again.': 'El inicio de sesión ha caducado. Inténtalo de nuevo.',
      'Locker items unavailable.': 'No se pueden obtener los objetos de la taquilla.',
      'Incomplete locker. Clear filters and reload.':
        'Taquilla incompleta. Quita los filtros y recarga la página.',
      'Incomplete catalog.': 'Catálogo incompleto.',
      'No cosmetics could be mapped. Try again after the catalog updates.':
        'No se pudo identificar ningún cosmético. Inténtalo de nuevo cuando se actualice el catálogo.',
      'Incomplete locker data.': 'Datos de la taquilla incompletos.',
      'Invalid item list.': 'Lista de objetos no válida.',
      'Invalid Epic profile creation date.': 'Fecha de creación del perfil de Epic no válida.',
      'Import link too long.': 'El enlace de importación es demasiado largo.',
      'Incomplete profile.': 'Perfil incompleto.',
      'Epic profile does not match the signed-in account.':
        'El perfil de Epic no corresponde a la cuenta conectada.',
      'Reading locker… ': 'Cargando la taquilla… ',
      'Invalid or duplicate IDs. ': 'ID no válidos o duplicados. ',
      'Incomplete locker. ': 'Taquilla incompleta. ',
      'Items read: ': 'Objetos cargados: ',
      'Jam Track': 'Pista de improvisación',
      'Banner': 'Estandarte',
      'Import not confirmed. Your browser may have blocked it. Reload your locker before retrying.':
        'Importación sin confirmar. Es posible que el navegador la haya bloqueado. Recarga la taquilla antes de volver a intentarlo.',
      ' Last read error: ': ' Último error: ',
      'Import': 'Importar',
      'Import from Epic Games': 'Importar desde Epic Games',
      'Cancel': 'Cancelar',
      'Import (': 'Importar (',
      'Deselect all': 'Deseleccionar todo',
      'Select all': 'Seleccionar todo',
      'Selected: ': 'Seleccionados: ',
      'ID only': 'Solo ID',
      'Checking locker…': 'Comprobando la taquilla…',
      'Locker changed. Reload and try again.':
        'La taquilla ha cambiado. Recarga la página e inténtalo de nuevo.',
      'Connecting to Epic Games…': 'Conectando con Epic Games…',
      'Comparing items with Fortnite.GG…': 'Comparando objetos con Fortnite.GG…',
      ' Unmatched IDs skipped: ': ' ID sin identificar omitidos: ',
      'No new items found.': 'No se han encontrado objetos nuevos.',
      'Loading item names and types…': 'Cargando nombres y categorías…',
      'New items: ': 'Objetos nuevos: ',
      'Epic account: ': 'Cuenta de Epic: ',
      ' · Fortnite.GG locker #': ' · Taquilla de Fortnite.GG #',
      'Select items to add.': 'Selecciona los objetos que quieras añadir.',
      'Session expired. Start a new import.': 'La sesión ha caducado. Inicia una nueva importación.',
      'Checking the latest locker…': 'Comprobando la taquilla de nuevo…',
      'Selected items are already in your locker.': 'Los objetos seleccionados ya están en tu taquilla.',
      'Preparing import link…': 'Preparando el enlace de importación…',
      'Importing': 'Importando',
      'Waiting for Fortnite.GG to confirm…': 'Esperando la confirmación de Fortnite.GG…',
      'Locker updated': 'Taquilla actualizada',
      'Items added: ': 'Objetos añadidos: ',
      '. Total: ': '. Total: ',
      'Another tab is already checking your locker.': 'Ya hay otra pestaña comprobando tu taquilla.',
      'Check your locker': 'Comprueba tu taquilla',
      'Import stopped': 'Importación detenida',
      'Reload': 'Recargar',
      'Close': 'Cerrar',
      'Not owned on Epic: ': 'No los tienes en Epic: ',
      'Show': 'Mostrar',
      'Back': 'Atrás',
      'Remove (': 'Quitar (',
      'Removing': 'Quitando objetos',
      'Items removed: ': 'Objetos quitados: ',
      'These items are in your Fortnite.GG locker, but not on Epic.':
        'Estos objetos están en tu taquilla de Fortnite.GG, pero no en Epic.',
      ' Removal is off because some Epic items were not recognized.':
        ' No se puede quitar nada porque algunos objetos de Epic no se han reconocido.',
      'Selected items are no longer in your locker.': 'Los objetos seleccionados ya no están en tu taquilla.',
      'Removal not confirmed. Reload your locker before retrying.':
        'No se ha confirmado el cambio. Recarga tu taquilla antes de volver a intentarlo.',
      '. If your browser asks for permission, allow it: this continues on its own.':
        '. Si el navegador pide permiso, acéptalo: el proceso continuará solo.',
      'Statistics': 'Estadísticas',
      'Loading statistics…': 'Cargando estadísticas…',
      'Statistics unavailable.': 'Estadísticas no disponibles.',
      'Account created: ': 'Cuenta creada: ',
      'Wins': 'Victorias',
      'Matches': 'Partidas',
      'Win rate': 'Porcentaje de victorias',
      'Eliminations': 'Eliminaciones',
      'Eliminations per match': 'Eliminaciones por partida',
      'Time played': 'Tiempo de juego',
      'All time': 'Siempre',
      'Recent activity': 'Actividad reciente',
      'Modes': 'Modos',
      'Show all (': 'Mostrar todo (',
      'Team size': 'Tamaño del equipo',
      'Device': 'Dispositivo',
      'Solo': 'Solitario',
      'Duos': 'Dúos',
      'Trios': 'Tríos',
      'Squads': 'Escuadrones',
      'Other': 'Otros',
      'Keyboard and mouse': 'Teclado y ratón',
      'Controller': 'Mando',
      'Touch': 'Táctil',
      'Levels': 'Niveles',
      'Account level': 'Nivel de cuenta',
      'Season level': 'Nivel de temporada',
      'Season wins': 'Victorias de la temporada',
      'Past seasons': 'Temporadas anteriores',
      'Season': 'Temporada',
      'Level': 'Nivel',
      'Battle Pass': 'Pase de batalla',
      'No matches in this period.': 'No hay partidas en este periodo.',
      'Details': 'Detalles',
      'Score': 'Puntuación',
      'Players outlived': 'Jugadores superados',
      'Average match': 'Partida media',
      'Matches per win': 'Partidas por victoria',
      'Crowned Victories': 'Victorias coronadas',
      'Last match': 'Última partida',
      'Seasons played': 'Temporadas jugadas',
      'Cosmetics owned': 'Cosméticos que tienes',
      'Outfits': 'Trajes',
      'Back Blings': 'Mochilas retro',
      'Pickaxes': 'Picos',
      'Emotes': 'Gestos',
      'Gliders': 'Alas delta',
      'Wraps': 'Envoltorios',
      'Loading Screens': 'Pantallas de carga',
      'Music': 'Música',
      'Contrails': 'Estelas',
      'Ranked': 'Clasificatorias',
      'Rank': 'Rango',
      'Best rank': 'Mejor rango',
      'Progress': 'Progreso',
      'Ranked data unavailable.': 'Datos clasificatorios no disponibles.',
      'Bronze': 'Bronce',
      'Silver': 'Plata',
      'Gold': 'Oro',
      'Platinum': 'Platino',
      'Diamond': 'Diamante',
      'Elite': 'Élite',
      'Champion': 'Campeón',
      'Combined': 'Combinado',
      'Season XP': 'PE de la temporada',
      'XP in the level': 'PE en el nivel',
      'Rested XP': 'PE de descanso',
      'Creative XP this week': 'PE de Creativo esta semana',
      'Playtime XP this week': 'PE por tiempo de juego esta semana',
      'Pass level': 'Nivel del pase',
      'Past passes': 'Pases anteriores',
      'Purchased': 'Comprado',
    },
    'es-419': {
      'Bundles you may own': 'Lotes que quizás tengas',
      'Items owned: ': 'Objetos que tienes: ',
      ' Bundles or built-in emotes could not be checked.':
        ' No se pudieron comprobar los lotes o los gestos integrados.',
      'Invalid locker link.': 'Enlace de casillero no válido.',
      'Open your own locker.': 'Abre tu propio casillero.',
      'Open your own locker using its Fortnite.GG link.':
        'Abre tu propio casillero desde su enlace de Fortnite.GG.',
      'Canceled': 'Cancelado',
      'Could not connect to ': 'No se pudo conectar con ',
      'Request timed out: ': 'Se agotó el tiempo de la solicitud a ',
      'Invalid Epic Games link': 'Enlace de Epic Games no válido',
      'Waiting for Epic Games to confirm sign-in…':
        'Esperando a que Epic Games confirme el inicio de sesión…',
      'Checking Epic Games sign-in…': 'Comprobando el inicio de sesión en Epic Games…',
      'Invalid session': 'Sesión no válida',
      'Sign-in expired. Try again.': 'El inicio de sesión venció. Inténtalo de nuevo.',
      'Locker items unavailable.': 'No se pueden obtener los objetos del casillero.',
      'Incomplete locker. Clear filters and reload.':
        'Casillero incompleto. Borra los filtros y recarga la página.',
      'Incomplete catalog.': 'Catálogo incompleto.',
      'No cosmetics could be mapped. Try again after the catalog updates.':
        'No se pudo identificar ningún cosmético. Inténtalo de nuevo cuando se actualice el catálogo.',
      'Incomplete locker data.': 'Datos del casillero incompletos.',
      'Invalid item list.': 'Lista de objetos no válida.',
      'Invalid Epic profile creation date.': 'Fecha de creación del perfil de Epic no válida.',
      'Import link too long.': 'El enlace de importación es demasiado largo.',
      'Incomplete profile.': 'Perfil incompleto.',
      'Epic profile does not match the signed-in account.':
        'El perfil de Epic no corresponde a la cuenta conectada.',
      'Reading locker… ': 'Cargando el casillero… ',
      'Invalid or duplicate IDs. ': 'ID no válidos o duplicados. ',
      'Incomplete locker. ': 'Casillero incompleto. ',
      'Items read: ': 'Objetos cargados: ',
      'Jam Track': 'Pista de improvisación',
      'Banner': 'Estandarte',
      'Import not confirmed. Your browser may have blocked it. Reload your locker before retrying.':
        'Importación sin confirmar. Es posible que el navegador la haya bloqueado. Recarga el casillero antes de volver a intentarlo.',
      ' Last read error: ': ' Último error: ',
      'Import': 'Importar',
      'Import from Epic Games': 'Importar desde Epic Games',
      'Cancel': 'Cancelar',
      'Import (': 'Importar (',
      'Deselect all': 'Deseleccionar todo',
      'Select all': 'Seleccionar todo',
      'Selected: ': 'Seleccionados: ',
      'ID only': 'Solo ID',
      'Checking locker…': 'Comprobando el casillero…',
      'Locker changed. Reload and try again.': 'El casillero cambió. Recarga la página e inténtalo de nuevo.',
      'Connecting to Epic Games…': 'Conectando con Epic Games…',
      'Comparing items with Fortnite.GG…': 'Comparando objetos con Fortnite.GG…',
      ' Unmatched IDs skipped: ': ' ID sin identificar omitidos: ',
      'No new items found.': 'No se encontraron objetos nuevos.',
      'Loading item names and types…': 'Cargando nombres y categorías…',
      'New items: ': 'Objetos nuevos: ',
      'Epic account: ': 'Cuenta de Epic: ',
      ' · Fortnite.GG locker #': ' · Casillero de Fortnite.GG #',
      'Select items to add.': 'Selecciona los objetos que quieras agregar.',
      'Session expired. Start a new import.': 'La sesión venció. Inicia una nueva importación.',
      'Checking the latest locker…': 'Comprobando el casillero de nuevo…',
      'Selected items are already in your locker.': 'Los objetos seleccionados ya están en tu casillero.',
      'Preparing import link…': 'Preparando el enlace de importación…',
      'Importing': 'Importando',
      'Waiting for Fortnite.GG to confirm…': 'Esperando la confirmación de Fortnite.GG…',
      'Locker updated': 'Casillero actualizado',
      'Items added: ': 'Objetos agregados: ',
      '. Total: ': '. Total: ',
      'Another tab is already checking your locker.': 'Ya hay otra pestaña comprobando tu casillero.',
      'Check your locker': 'Comprueba tu casillero',
      'Import stopped': 'Importación detenida',
      'Reload': 'Recargar',
      'Close': 'Cerrar',
      'Not owned on Epic: ': 'No los tienes en Epic: ',
      'Show': 'Mostrar',
      'Back': 'Atrás',
      'Remove (': 'Quitar (',
      'Removing': 'Quitando objetos',
      'Items removed: ': 'Objetos quitados: ',
      'These items are in your Fortnite.GG locker, but not on Epic.':
        'Estos objetos están en tu casillero de Fortnite.GG, pero no en Epic.',
      ' Removal is off because some Epic items were not recognized.':
        ' No se puede quitar nada porque no se reconocieron algunos objetos de Epic.',
      'Selected items are no longer in your locker.':
        'Los objetos seleccionados ya no están en tu casillero.',
      'Removal not confirmed. Reload your locker before retrying.':
        'No se confirmó el cambio. Recarga tu casillero antes de volver a intentarlo.',
      '. If your browser asks for permission, allow it: this continues on its own.':
        '. Si el navegador pide permiso, acéptalo: el proceso continuará solo.',
      'Statistics': 'Estadísticas',
      'Loading statistics…': 'Cargando estadísticas…',
      'Statistics unavailable.': 'Estadísticas no disponibles.',
      'Account created: ': 'Cuenta creada: ',
      'Wins': 'Victorias',
      'Matches': 'Partidas',
      'Win rate': 'Porcentaje de victorias',
      'Eliminations': 'Eliminaciones',
      'Eliminations per match': 'Eliminaciones por partida',
      'Time played': 'Tiempo de juego',
      'All time': 'Siempre',
      'Recent activity': 'Actividad reciente',
      'Modes': 'Modos',
      'Show all (': 'Mostrar todo (',
      'Team size': 'Tamaño del equipo',
      'Device': 'Dispositivo',
      'Solo': 'Solitario',
      'Duos': 'Dúos',
      'Trios': 'Tríos',
      'Squads': 'Escuadrones',
      'Other': 'Otros',
      'Keyboard and mouse': 'Teclado y mouse',
      'Controller': 'Control',
      'Touch': 'Táctil',
      'Levels': 'Niveles',
      'Account level': 'Nivel de cuenta',
      'Season level': 'Nivel de temporada',
      'Season wins': 'Victorias de la temporada',
      'Past seasons': 'Temporadas anteriores',
      'Season': 'Temporada',
      'Level': 'Nivel',
      'Battle Pass': 'Pase de batalla',
      'No matches in this period.': 'No hay partidas en este período.',
      'Details': 'Detalles',
      'Score': 'Puntuación',
      'Players outlived': 'Jugadores superados',
      'Average match': 'Partida promedio',
      'Matches per win': 'Partidas por victoria',
      'Crowned Victories': 'Victorias coronadas',
      'Last match': 'Última partida',
      'Seasons played': 'Temporadas jugadas',
      'Cosmetics owned': 'Cosméticos que tienes',
      'Outfits': 'Atuendos',
      'Back Blings': 'Mochilas retro',
      'Pickaxes': 'Picos',
      'Emotes': 'Gestos',
      'Gliders': 'Planeadores',
      'Wraps': 'Envoltorios',
      'Loading Screens': 'Pantallas de carga',
      'Music': 'Música',
      'Contrails': 'Estelas',
      'Ranked': 'Clasificatorias',
      'Rank': 'Rango',
      'Best rank': 'Mejor rango',
      'Progress': 'Progreso',
      'Ranked data unavailable.': 'Datos clasificatorios no disponibles.',
      'Bronze': 'Bronce',
      'Silver': 'Plata',
      'Gold': 'Oro',
      'Platinum': 'Platino',
      'Diamond': 'Diamante',
      'Elite': 'Élite',
      'Champion': 'Campeón',
      'Combined': 'Combinado',
      'Season XP': 'EXP de la temporada',
      'XP in the level': 'EXP en el nivel',
      'Rested XP': 'EXP de descanso',
      'Creative XP this week': 'EXP de Creativo esta semana',
      'Playtime XP this week': 'EXP por tiempo de juego esta semana',
      'Pass level': 'Nivel del pase',
      'Past passes': 'Pases anteriores',
      'Purchased': 'Comprado',
    },
    'fr': {
      'Bundles you may own': 'Packs que vous avez peut-être',
      'Items owned: ': 'Objets possédés : ',
      ' Bundles or built-in emotes could not be checked.':
        ' Impossible de vérifier les packs ou les emotes intégrées.',
      'Invalid locker link.': 'Lien de casier invalide.',
      'Open your own locker.': 'Ouvrez votre propre casier.',
      'Open your own locker using its Fortnite.GG link.':
        'Ouvrez votre propre casier depuis son lien Fortnite.GG.',
      'Canceled': 'Annulé',
      'Could not connect to ': 'Connexion impossible à ',
      'Request timed out: ': 'Délai de la requête dépassé pour ',
      'Invalid Epic Games link': 'Lien Epic Games invalide',
      'Waiting for Epic Games to confirm sign-in…':
        'En attente de la confirmation de connexion par Epic Games…',
      'Checking Epic Games sign-in…': 'Vérification de la connexion Epic Games…',
      'Invalid session': 'Session invalide',
      'Sign-in expired. Try again.': 'La connexion a expiré. Réessayez.',
      'Locker items unavailable.': 'Objets du casier indisponibles.',
      'Incomplete locker. Clear filters and reload.':
        'Casier incomplet. Effacez les filtres et rechargez la page.',
      'Incomplete catalog.': 'Catalogue incomplet.',
      'No cosmetics could be mapped. Try again after the catalog updates.':
        'Aucun cosmétique n’a pu être identifié. Réessayez après la mise à jour du catalogue.',
      'Incomplete locker data.': 'Données du casier incomplètes.',
      'Invalid item list.': 'Liste d’objets invalide.',
      'Invalid Epic profile creation date.': 'Date de création du profil Epic invalide.',
      'Import link too long.': 'Lien d’importation trop long.',
      'Incomplete profile.': 'Profil incomplet.',
      'Epic profile does not match the signed-in account.':
        'Le profil Epic ne correspond pas au compte connecté.',
      'Reading locker… ': 'Chargement du casier… ',
      'Invalid or duplicate IDs. ': 'Identifiants invalides ou en double. ',
      'Incomplete locker. ': 'Casier incomplet. ',
      'Items read: ': 'Objets chargés : ',
      'Jam Track': 'Piste musicale',
      'Banner': 'Bannière',
      'Import not confirmed. Your browser may have blocked it. Reload your locker before retrying.':
        'Importation non confirmée. Votre navigateur l’a peut-être bloquée. Rechargez votre casier avant de réessayer.',
      ' Last read error: ': ' Dernière erreur : ',
      'Import': 'Importer',
      'Import from Epic Games': 'Importer depuis Epic Games',
      'Cancel': 'Annuler',
      'Import (': 'Importer (',
      'Deselect all': 'Tout désélectionner',
      'Select all': 'Tout sélectionner',
      'Selected: ': 'Sélectionnés : ',
      'ID only': 'ID uniquement',
      'Checking locker…': 'Vérification du casier…',
      'Locker changed. Reload and try again.': 'Le casier a changé. Rechargez la page et réessayez.',
      'Connecting to Epic Games…': 'Connexion à Epic Games…',
      'Comparing items with Fortnite.GG…': 'Comparaison des objets avec Fortnite.GG…',
      ' Unmatched IDs skipped: ': ' Identifiants non reconnus ignorés : ',
      'No new items found.': 'Aucun nouvel objet trouvé.',
      'Loading item names and types…': 'Chargement des noms et des catégories…',
      'New items: ': 'Nouveaux objets : ',
      'Epic account: ': 'Compte Epic : ',
      ' · Fortnite.GG locker #': ' · Casier Fortnite.GG n°',
      'Select items to add.': 'Sélectionnez les objets à ajouter.',
      'Session expired. Start a new import.': 'La session a expiré. Lancez une nouvelle importation.',
      'Checking the latest locker…': 'Nouvelle vérification du casier…',
      'Selected items are already in your locker.': 'Les objets sélectionnés sont déjà dans votre casier.',
      'Preparing import link…': 'Préparation du lien d’importation…',
      'Importing': 'Importation en cours',
      'Waiting for Fortnite.GG to confirm…': 'En attente de la confirmation de Fortnite.GG…',
      'Locker updated': 'Casier mis à jour',
      'Items added: ': 'Objets ajoutés : ',
      '. Total: ': '. Total : ',
      'Another tab is already checking your locker.': 'Un autre onglet vérifie déjà votre casier.',
      'Check your locker': 'Vérifiez votre casier',
      'Import stopped': 'Importation arrêtée',
      'Reload': 'Recharger',
      'Close': 'Fermer',
      'Not owned on Epic: ': 'Non possédés sur Epic : ',
      'Show': 'Afficher',
      'Back': 'Retour',
      'Remove (': 'Retirer (',
      'Removing': 'Retrait en cours',
      'Items removed: ': 'Objets retirés : ',
      'These items are in your Fortnite.GG locker, but not on Epic.':
        'Ces objets sont dans votre casier Fortnite.GG, mais pas sur Epic.',
      ' Removal is off because some Epic items were not recognized.':
        ' Le retrait est désactivé, car certains objets Epic n’ont pas été reconnus.',
      'Selected items are no longer in your locker.':
        'Les objets sélectionnés ne sont plus dans votre casier.',
      'Removal not confirmed. Reload your locker before retrying.':
        'Retrait non confirmé. Rechargez votre casier avant de réessayer.',
      '. If your browser asks for permission, allow it: this continues on its own.':
        '. Si votre navigateur demande une autorisation, acceptez-la : l’opération continuera toute seule.',
      'Statistics': 'Statistiques',
      'Loading statistics…': 'Chargement des statistiques…',
      'Statistics unavailable.': 'Statistiques indisponibles.',
      'Account created: ': 'Compte créé : ',
      'Wins': 'Victoires',
      'Matches': 'Parties',
      'Win rate': 'Taux de victoire',
      'Eliminations': 'Éliminations',
      'Eliminations per match': 'Éliminations par partie',
      'Time played': 'Temps de jeu',
      'All time': 'Depuis le début',
      'Recent activity': 'Activité récente',
      'Modes': 'Modes',
      'Show all (': 'Tout afficher (',
      'Team size': 'Taille de l’équipe',
      'Device': 'Appareil',
      'Solo': 'Solo',
      'Duos': 'Duos',
      'Trios': 'Trios',
      'Squads': 'Sections',
      'Other': 'Autres',
      'Keyboard and mouse': 'Clavier et souris',
      'Controller': 'Manette',
      'Touch': 'Tactile',
      'Levels': 'Niveaux',
      'Account level': 'Niveau du compte',
      'Season level': 'Niveau de saison',
      'Season wins': 'Victoires de la saison',
      'Past seasons': 'Saisons précédentes',
      'Season': 'Saison',
      'Level': 'Niveau',
      'Battle Pass': 'Passe de combat',
      'No matches in this period.': 'Aucune partie sur cette période.',
      'Details': 'Détails',
      'Score': 'Score',
      'Players outlived': 'Joueurs dépassés',
      'Average match': 'Partie moyenne',
      'Matches per win': 'Parties par victoire',
      'Crowned Victories': 'Victoires couronnées',
      'Last match': 'Dernière partie',
      'Seasons played': 'Saisons jouées',
      'Cosmetics owned': 'Cosmétiques possédés',
      'Outfits': 'Tenues',
      'Back Blings': 'Accessoires de dos',
      'Pickaxes': 'Pioches',
      'Emotes': 'Emotes',
      'Gliders': 'Planeurs',
      'Wraps': 'Revêtements',
      'Loading Screens': 'Écrans de chargement',
      'Music': 'Musique',
      'Contrails': 'Traînées de condensation',
      'Ranked': 'Mode classé',
      'Rank': 'Rang',
      'Best rank': 'Meilleur rang',
      'Progress': 'Progression',
      'Ranked data unavailable.': 'Données classées indisponibles.',
      'Bronze': 'Bronze',
      'Silver': 'Argent',
      'Gold': 'Or',
      'Platinum': 'Platine',
      'Diamond': 'Diamant',
      'Elite': 'Élite',
      'Champion': 'Champion',
      'Combined': 'Combiné',
      'Season XP': 'EXP de la saison',
      'XP in the level': 'EXP dans le niveau',
      'Rested XP': 'EXP de repos',
      'Creative XP this week': 'EXP Créatif cette semaine',
      'Playtime XP this week': 'EXP de temps de jeu cette semaine',
      'Pass level': 'Niveau du passe',
      'Past passes': 'Passes précédents',
      'Purchased': 'Acheté',
    },
    'ja': {
      'Bundles you may own': '所有している可能性のあるバンドル',
      'Items owned: ': '所有アイテム数: ',
      ' Bundles or built-in emotes could not be checked.':
        ' バンドルまたは内蔵エモートを確認できませんでした。',
      'Invalid locker link.': 'ロッカーのリンクが無効です。',
      'Open your own locker.': '自分のロッカーを開いてください。',
      'Open your own locker using its Fortnite.GG link.':
        'Fortnite.GGのロッカーリンクから自分のロッカーを開いてください。',
      'Canceled': 'キャンセルしました',
      'Could not connect to ': '接続できませんでした: ',
      'Request timed out: ': 'リクエストがタイムアウトしました: ',
      'Invalid Epic Games link': 'Epic Gamesのリンクが無効です',
      'Waiting for Epic Games to confirm sign-in…': 'Epic Gamesによるサインインの確認を待っています…',
      'Checking Epic Games sign-in…': 'Epic Gamesへのサインインを確認しています…',
      'Invalid session': 'セッションが無効です',
      'Sign-in expired. Try again.': 'サインインの有効期限が切れました。もう一度お試しください。',
      'Locker items unavailable.': 'ロッカーのアイテムを取得できません。',
      'Incomplete locker. Clear filters and reload.':
        'ロッカーの読み込みが不完全です。フィルターを解除して再読み込みしてください。',
      'Incomplete catalog.': 'カタログが不完全です。',
      'No cosmetics could be mapped. Try again after the catalog updates.':
        'コスメティックを照合できませんでした。カタログの更新後にもう一度お試しください。',
      'Incomplete locker data.': 'ロッカーのデータが不完全です。',
      'Invalid item list.': 'アイテムリストが無効です。',
      'Invalid Epic profile creation date.': 'Epicプロフィールの作成日が無効です。',
      'Import link too long.': 'インポートリンクが長すぎます。',
      'Incomplete profile.': 'プロフィールが不完全です。',
      'Epic profile does not match the signed-in account.':
        'Epicプロフィールがサインイン中のアカウントと一致しません。',
      'Reading locker… ': 'ロッカーを読み込んでいます… ',
      'Invalid or duplicate IDs. ': 'IDが無効または重複しています。 ',
      'Incomplete locker. ': 'ロッカーが不完全です。 ',
      'Items read: ': '読み込んだアイテム数: ',
      'Jam Track': 'ジャムトラック',
      'Banner': 'バナー',
      'Import not confirmed. Your browser may have blocked it. Reload your locker before retrying.':
        'インポートを確認できませんでした。ブラウザにブロックされた可能性があります。再試行する前にロッカーを再読み込みしてください。',
      ' Last read error: ': ' 最後のエラー: ',
      'Import': 'インポート',
      'Import from Epic Games': 'Epic Gamesからインポート',
      'Cancel': 'キャンセル',
      'Import (': 'インポート (',
      'Deselect all': 'すべて選択解除',
      'Select all': 'すべて選択',
      'Selected: ': '選択済み: ',
      'ID only': 'IDのみ',
      'Checking locker…': 'ロッカーを確認しています…',
      'Locker changed. Reload and try again.':
        'ロッカーが変更されました。再読み込みしてもう一度お試しください。',
      'Connecting to Epic Games…': 'Epic Gamesに接続しています…',
      'Comparing items with Fortnite.GG…': 'アイテムをFortnite.GGと比較しています…',
      ' Unmatched IDs skipped: ': ' スキップした未認識のID: ',
      'No new items found.': '新しいアイテムは見つかりませんでした。',
      'Loading item names and types…': '名前とカテゴリーを読み込んでいます…',
      'New items: ': '新しいアイテム: ',
      'Epic account: ': 'Epicアカウント: ',
      ' · Fortnite.GG locker #': ' · Fortnite.GGロッカー #',
      'Select items to add.': '追加するアイテムを選択してください。',
      'Session expired. Start a new import.':
        'セッションの有効期限が切れました。新しくインポートを開始してください。',
      'Checking the latest locker…': 'ロッカーを再確認しています…',
      'Selected items are already in your locker.': '選択したアイテムはすでにロッカーにあります。',
      'Preparing import link…': 'インポートリンクを準備しています…',
      'Importing': 'インポート中',
      'Waiting for Fortnite.GG to confirm…': 'Fortnite.GGの確認を待っています…',
      'Locker updated': 'ロッカーを更新しました',
      'Items added: ': '追加したアイテム数: ',
      '. Total: ': '. 合計: ',
      'Another tab is already checking your locker.': '別のタブですでにロッカーを確認しています。',
      'Check your locker': 'ロッカーを確認してください',
      'Import stopped': 'インポートを停止しました',
      'Reload': '再読み込み',
      'Close': '閉じる',
      'Not owned on Epic: ': 'Epicで未所有: ',
      'Show': '表示',
      'Back': '戻る',
      'Remove (': '削除 (',
      'Removing': '削除中',
      'Items removed: ': '削除したアイテム数: ',
      'These items are in your Fortnite.GG locker, but not on Epic.':
        'これらのアイテムはFortnite.GGのロッカーにありますが、Epicにはありません。',
      ' Removal is off because some Epic items were not recognized.':
        ' 認識できないEpicのアイテムがあるため、削除できません。',
      'Selected items are no longer in your locker.': '選択したアイテムはすでにロッカーにありません。',
      'Removal not confirmed. Reload your locker before retrying.':
        '削除を確認できませんでした。ロッカーを再読み込みしてから、もう一度お試しください。',
      '. If your browser asks for permission, allow it: this continues on its own.':
        '。ブラウザーに許可を求められたら、許可してください。処理は自動的に続行されます。',
      'Statistics': '戦績',
      'Loading statistics…': '戦績を読み込んでいます…',
      'Statistics unavailable.': '戦績を取得できません。',
      'Account created: ': 'アカウント作成日: ',
      'Wins': '勝利数',
      'Matches': 'マッチ数',
      'Win rate': '勝率',
      'Eliminations': '撃破数',
      'Eliminations per match': '1マッチあたりの撃破数',
      'Time played': 'プレイ時間',
      'All time': '全期間',
      'Recent activity': '最近のアクティビティ',
      'Modes': 'モード',
      'Show all (': 'すべて表示 (',
      'Team size': 'チーム人数',
      'Device': 'デバイス',
      'Solo': 'ソロ',
      'Duos': 'デュオ',
      'Trios': 'トリオ',
      'Squads': 'スクワッド',
      'Other': 'その他',
      'Keyboard and mouse': 'キーボードとマウス',
      'Controller': 'コントローラー',
      'Touch': 'タッチ',
      'Levels': 'レベル',
      'Account level': 'アカウントレベル',
      'Season level': 'シーズンレベル',
      'Season wins': 'シーズンの勝利数',
      'Past seasons': '過去のシーズン',
      'Season': 'シーズン',
      'Level': 'レベル',
      'Battle Pass': 'バトルパス',
      'No matches in this period.': 'この期間のマッチはありません。',
      'Details': '詳細',
      'Score': 'スコア',
      'Players outlived': '生き残りで上回った人数',
      'Average match': '平均マッチ時間',
      'Matches per win': '1勝あたりのマッチ数',
      'Crowned Victories': 'クラウン勝利数',
      'Last match': '最後のマッチ',
      'Seasons played': 'プレイしたシーズン数',
      'Cosmetics owned': '所有コスメティック',
      'Outfits': 'コスチューム',
      'Back Blings': 'バックアクセサリー',
      'Pickaxes': 'ツルハシ',
      'Emotes': 'エモート',
      'Gliders': 'グライダー',
      'Wraps': 'ラップ',
      'Loading Screens': 'ロード画面',
      'Music': 'ミュージック',
      'Contrails': 'コントレイル',
      'Ranked': 'ランク',
      'Rank': 'ランク帯',
      'Best rank': '最高ランク',
      'Progress': '進行度',
      'Ranked data unavailable.': 'ランクのデータを取得できません。',
      'Bronze': 'ブロンズ',
      'Silver': 'シルバー',
      'Gold': 'ゴールド',
      'Platinum': 'プラチナ',
      'Diamond': 'ダイヤモンド',
      'Elite': 'エリート',
      'Champion': 'チャンピオン',
      'Combined': '統合',
      'Season XP': 'シーズンXP',
      'XP in the level': 'レベル内のXP',
      'Rested XP': '休憩XP',
      'Creative XP this week': '今週のクリエイティブXP',
      'Playtime XP this week': '今週のプレイ時間XP',
      'Pass level': 'パスレベル',
      'Past passes': '過去のパス',
      'Purchased': '購入済み',
    },
    'ko': {
      'Bundles you may own': '보유 중일 수 있는 번들',
      'Items owned: ': '보유한 아이템: ',
      ' Bundles or built-in emotes could not be checked.': ' 번들 또는 내장 이모트를 확인할 수 없습니다.',
      'Invalid locker link.': '보관함 링크가 올바르지 않습니다.',
      'Open your own locker.': '자신의 보관함을 열어 주세요.',
      'Open your own locker using its Fortnite.GG link.':
        'Fortnite.GG 보관함 링크로 자신의 보관함을 열어 주세요.',
      'Canceled': '취소됨',
      'Could not connect to ': '연결할 수 없습니다: ',
      'Request timed out: ': '요청 시간이 초과되었습니다: ',
      'Invalid Epic Games link': 'Epic Games 링크가 올바르지 않습니다',
      'Waiting for Epic Games to confirm sign-in…': 'Epic Games 로그인 확인을 기다리는 중…',
      'Checking Epic Games sign-in…': 'Epic Games 로그인 확인 중…',
      'Invalid session': '세션이 올바르지 않습니다',
      'Sign-in expired. Try again.': '로그인 시간이 만료되었습니다. 다시 시도해 주세요.',
      'Locker items unavailable.': '보관함 아이템을 가져올 수 없습니다.',
      'Incomplete locker. Clear filters and reload.':
        '보관함을 완전히 불러오지 못했습니다. 필터를 지우고 새로고침해 주세요.',
      'Incomplete catalog.': '카탈로그가 불완전합니다.',
      'No cosmetics could be mapped. Try again after the catalog updates.':
        '일치하는 꾸미기 아이템을 찾지 못했습니다. 카탈로그 업데이트 후 다시 시도해 주세요.',
      'Incomplete locker data.': '보관함 데이터가 불완전합니다.',
      'Invalid item list.': '아이템 목록이 올바르지 않습니다.',
      'Invalid Epic profile creation date.': 'Epic 프로필 생성 날짜가 올바르지 않습니다.',
      'Import link too long.': '가져오기 링크가 너무 깁니다.',
      'Incomplete profile.': '프로필이 불완전합니다.',
      'Epic profile does not match the signed-in account.':
        'Epic 프로필이 로그인한 계정과 일치하지 않습니다.',
      'Reading locker… ': '보관함 불러오는 중… ',
      'Invalid or duplicate IDs. ': '올바르지 않거나 중복된 ID입니다. ',
      'Incomplete locker. ': '보관함이 불완전합니다. ',
      'Items read: ': '불러온 아이템 수: ',
      'Jam Track': '잼 트랙',
      'Banner': '배너',
      'Import not confirmed. Your browser may have blocked it. Reload your locker before retrying.':
        '가져오기를 확인하지 못했습니다. 브라우저에서 차단했을 수 있습니다. 다시 시도하기 전에 보관함을 새로고침해 주세요.',
      ' Last read error: ': ' 마지막 오류: ',
      'Import': '가져오기',
      'Import from Epic Games': 'Epic Games에서 가져오기',
      'Cancel': '취소',
      'Import (': '가져오기 (',
      'Deselect all': '모두 선택 해제',
      'Select all': '모두 선택',
      'Selected: ': '선택됨: ',
      'ID only': 'ID만 있음',
      'Checking locker…': '보관함 확인 중…',
      'Locker changed. Reload and try again.': '보관함이 변경되었습니다. 새로고침한 후 다시 시도해 주세요.',
      'Connecting to Epic Games…': 'Epic Games에 연결 중…',
      'Comparing items with Fortnite.GG…': 'Fortnite.GG와 아이템 비교 중…',
      ' Unmatched IDs skipped: ': ' 건너뛴 알 수 없는 ID 수: ',
      'No new items found.': '새 아이템을 찾지 못했습니다.',
      'Loading item names and types…': '이름과 카테고리를 불러오는 중…',
      'New items: ': '새 아이템: ',
      'Epic account: ': 'Epic 계정: ',
      ' · Fortnite.GG locker #': ' · Fortnite.GG 보관함 #',
      'Select items to add.': '추가할 아이템을 선택해 주세요.',
      'Session expired. Start a new import.': '세션이 만료되었습니다. 새 가져오기를 시작해 주세요.',
      'Checking the latest locker…': '보관함 다시 확인 중…',
      'Selected items are already in your locker.': '선택한 아이템이 이미 보관함에 있습니다.',
      'Preparing import link…': '가져오기 링크 준비 중…',
      'Importing': '가져오는 중',
      'Waiting for Fortnite.GG to confirm…': 'Fortnite.GG 확인을 기다리는 중…',
      'Locker updated': '보관함 업데이트 완료',
      'Items added: ': '추가된 아이템 수: ',
      '. Total: ': '. 총합: ',
      'Another tab is already checking your locker.': '다른 탭에서 이미 보관함을 확인하고 있습니다.',
      'Check your locker': '보관함을 확인해 주세요',
      'Import stopped': '가져오기 중단됨',
      'Reload': '새로고침',
      'Close': '닫기',
      'Not owned on Epic: ': 'Epic에서 보유하지 않은 아이템: ',
      'Show': '보기',
      'Back': '뒤로',
      'Remove (': '제거 (',
      'Removing': '제거 중',
      'Items removed: ': '제거된 아이템 수: ',
      'These items are in your Fortnite.GG locker, but not on Epic.':
        'Fortnite.GG 보관함에는 있지만 Epic에는 없는 아이템입니다.',
      ' Removal is off because some Epic items were not recognized.':
        ' 인식되지 않은 Epic 아이템이 있어 제거할 수 없습니다.',
      'Selected items are no longer in your locker.': '선택한 아이템이 더 이상 보관함에 없습니다.',
      'Removal not confirmed. Reload your locker before retrying.':
        '제거를 확인할 수 없습니다. 보관함을 새로고침한 후 다시 시도해 주세요.',
      '. If your browser asks for permission, allow it: this continues on its own.':
        '. 브라우저에서 권한을 요청하면 허용해 주세요. 작업이 자동으로 계속됩니다.',
      'Statistics': '통계',
      'Loading statistics…': '통계를 불러오는 중…',
      'Statistics unavailable.': '통계를 사용할 수 없습니다.',
      'Account created: ': '계정 생성일: ',
      'Wins': '승리',
      'Matches': '매치',
      'Win rate': '승률',
      'Eliminations': '처치',
      'Eliminations per match': '매치당 처치',
      'Time played': '플레이 시간',
      'All time': '전체',
      'Recent activity': '최근 활동',
      'Modes': '모드',
      'Show all (': '모두 보기 (',
      'Team size': '팀 규모',
      'Device': '기기',
      'Solo': '솔로',
      'Duos': '듀오',
      'Trios': '트리오',
      'Squads': '스쿼드',
      'Other': '기타',
      'Keyboard and mouse': '키보드 및 마우스',
      'Controller': '컨트롤러',
      'Touch': '터치',
      'Levels': '레벨',
      'Account level': '계정 레벨',
      'Season level': '시즌 레벨',
      'Season wins': '시즌 승리',
      'Past seasons': '지난 시즌',
      'Season': '시즌',
      'Level': '레벨',
      'Battle Pass': '배틀패스',
      'No matches in this period.': '이 기간에 플레이한 매치가 없습니다.',
      'Details': '상세 정보',
      'Score': '점수',
      'Players outlived': '앞선 플레이어 수',
      'Average match': '평균 매치 시간',
      'Matches per win': '승리당 매치',
      'Crowned Victories': '왕관 승리',
      'Last match': '마지막 매치',
      'Seasons played': '플레이한 시즌',
      'Cosmetics owned': '보유한 꾸미기 아이템',
      'Outfits': '의상',
      'Back Blings': '등 장신구',
      'Pickaxes': '수확 도구',
      'Emotes': '이모트',
      'Gliders': '글라이더',
      'Wraps': '외관',
      'Loading Screens': '로딩 화면',
      'Music': '음악',
      'Contrails': '스카이다이빙 트레일',
      'Ranked': '랭크',
      'Rank': '등급',
      'Best rank': '최고 등급',
      'Progress': '진행도',
      'Ranked data unavailable.': '랭크 데이터를 사용할 수 없습니다.',
      'Bronze': '브론즈',
      'Silver': '실버',
      'Gold': '골드',
      'Platinum': '플래티넘',
      'Diamond': '다이아몬드',
      'Elite': '엘리트',
      'Champion': '챔피언',
      'Combined': '통합',
      'Season XP': '시즌 XP',
      'XP in the level': '레벨 내 XP',
      'Rested XP': '휴식 XP',
      'Creative XP this week': '이번 주 포크리 XP',
      'Playtime XP this week': '이번 주 플레이 시간 XP',
      'Pass level': '패스 레벨',
      'Past passes': '지난 패스',
      'Purchased': '구매함',
    },
    'pl': {
      'Bundles you may own': 'Pakiety, które możesz mieć',
      'Items owned: ': 'Posiadane przedmioty: ',
      ' Bundles or built-in emotes could not be checked.':
        ' Nie udało się sprawdzić pakietów lub wbudowanych emotek.',
      'Invalid locker link.': 'Nieprawidłowy link do szafki.',
      'Open your own locker.': 'Otwórz własną szafkę.',
      'Open your own locker using its Fortnite.GG link.':
        'Otwórz własną szafkę za pomocą jej linku Fortnite.GG.',
      'Canceled': 'Anulowano',
      'Could not connect to ': 'Nie udało się połączyć z ',
      'Request timed out: ': 'Upłynął limit czasu żądania do ',
      'Invalid Epic Games link': 'Nieprawidłowy link Epic Games',
      'Waiting for Epic Games to confirm sign-in…':
        'Oczekiwanie na potwierdzenie logowania przez Epic Games…',
      'Checking Epic Games sign-in…': 'Sprawdzanie logowania do Epic Games…',
      'Invalid session': 'Nieprawidłowa sesja',
      'Sign-in expired. Try again.': 'Logowanie wygasło. Spróbuj ponownie.',
      'Locker items unavailable.': 'Przedmioty z szafki są niedostępne.',
      'Incomplete locker. Clear filters and reload.': 'Niekompletna szafka. Usuń filtry i odśwież stronę.',
      'Incomplete catalog.': 'Niekompletny katalog.',
      'No cosmetics could be mapped. Try again after the catalog updates.':
        'Nie rozpoznano żadnych przedmiotów kosmetycznych. Spróbuj ponownie po aktualizacji katalogu.',
      'Incomplete locker data.': 'Niekompletne dane szafki.',
      'Invalid item list.': 'Nieprawidłowa lista przedmiotów.',
      'Invalid Epic profile creation date.': 'Nieprawidłowa data utworzenia profilu Epic.',
      'Import link too long.': 'Link importu jest zbyt długi.',
      'Incomplete profile.': 'Niekompletny profil.',
      'Epic profile does not match the signed-in account.': 'Profil Epic nie należy do zalogowanego konta.',
      'Reading locker… ': 'Wczytywanie szafki… ',
      'Invalid or duplicate IDs. ': 'Nieprawidłowe lub powtórzone ID. ',
      'Incomplete locker. ': 'Niekompletna szafka. ',
      'Items read: ': 'Wczytane przedmioty: ',
      'Jam Track': 'Utwór jamowy',
      'Banner': 'Sztandar',
      'Import not confirmed. Your browser may have blocked it. Reload your locker before retrying.':
        'Import nie został potwierdzony. Przeglądarka mogła go zablokować. Odśwież szafkę przed ponowną próbą.',
      ' Last read error: ': ' Ostatni błąd: ',
      'Import': 'Importuj',
      'Import from Epic Games': 'Importuj z Epic Games',
      'Cancel': 'Anuluj',
      'Import (': 'Importuj (',
      'Deselect all': 'Odznacz wszystko',
      'Select all': 'Zaznacz wszystko',
      'Selected: ': 'Wybrano: ',
      'ID only': 'Tylko ID',
      'Checking locker…': 'Sprawdzanie szafki…',
      'Locker changed. Reload and try again.': 'Szafka się zmieniła. Odśwież stronę i spróbuj ponownie.',
      'Connecting to Epic Games…': 'Łączenie z Epic Games…',
      'Comparing items with Fortnite.GG…': 'Porównywanie przedmiotów z Fortnite.GG…',
      ' Unmatched IDs skipped: ': ' Pominięte nierozpoznane ID: ',
      'No new items found.': 'Nie znaleziono nowych przedmiotów.',
      'Loading item names and types…': 'Wczytywanie nazw i kategorii…',
      'New items: ': 'Nowe przedmioty: ',
      'Epic account: ': 'Konto Epic: ',
      ' · Fortnite.GG locker #': ' · Szafka Fortnite.GG nr ',
      'Select items to add.': 'Wybierz przedmioty do dodania.',
      'Session expired. Start a new import.': 'Sesja wygasła. Rozpocznij nowy import.',
      'Checking the latest locker…': 'Ponowne sprawdzanie szafki…',
      'Selected items are already in your locker.': 'Wybrane przedmioty są już w twojej szafce.',
      'Preparing import link…': 'Przygotowywanie linku importu…',
      'Importing': 'Trwa import',
      'Waiting for Fortnite.GG to confirm…': 'Oczekiwanie na potwierdzenie z Fortnite.GG…',
      'Locker updated': 'Szafka zaktualizowana',
      'Items added: ': 'Dodane przedmioty: ',
      '. Total: ': '. Łącznie: ',
      'Another tab is already checking your locker.': 'Inna karta już sprawdza twoją szafkę.',
      'Check your locker': 'Sprawdź szafkę',
      'Import stopped': 'Import zatrzymany',
      'Reload': 'Odśwież',
      'Close': 'Zamknij',
      'Not owned on Epic: ': 'Nieposiadane na Epic: ',
      'Show': 'Pokaż',
      'Back': 'Wstecz',
      'Remove (': 'Usuń (',
      'Removing': 'Usuwanie',
      'Items removed: ': 'Usunięte przedmioty: ',
      'These items are in your Fortnite.GG locker, but not on Epic.':
        'Te przedmioty są w twojej szafce na Fortnite.GG, ale nie na Epic.',
      ' Removal is off because some Epic items were not recognized.':
        ' Usuwanie jest wyłączone, ponieważ nie rozpoznano niektórych przedmiotów z Epic.',
      'Selected items are no longer in your locker.': 'Wybranych przedmiotów nie ma już w twojej szafce.',
      'Removal not confirmed. Reload your locker before retrying.':
        'Nie potwierdzono usunięcia. Odśwież szafkę, zanim spróbujesz ponownie.',
      '. If your browser asks for permission, allow it: this continues on its own.':
        '. Jeśli przeglądarka poprosi o zgodę, zezwól: proces będzie kontynuowany automatycznie.',
      'Statistics': 'Statystyki',
      'Loading statistics…': 'Wczytywanie statystyk…',
      'Statistics unavailable.': 'Statystyki niedostępne.',
      'Account created: ': 'Konto utworzone: ',
      'Wins': 'Zwycięstwa',
      'Matches': 'Mecze',
      'Win rate': 'Procent zwycięstw',
      'Eliminations': 'Eliminacje',
      'Eliminations per match': 'Eliminacje na mecz',
      'Time played': 'Czas gry',
      'All time': 'Cały czas',
      'Recent activity': 'Ostatnia aktywność',
      'Modes': 'Tryby',
      'Show all (': 'Pokaż wszystko (',
      'Team size': 'Wielkość drużyny',
      'Device': 'Urządzenie',
      'Solo': 'Solo',
      'Duos': 'Duety',
      'Trios': 'Trójki',
      'Squads': 'Składy',
      'Other': 'Inne',
      'Keyboard and mouse': 'Klawiatura i mysz',
      'Controller': 'Kontroler',
      'Touch': 'Dotyk',
      'Levels': 'Poziomy',
      'Account level': 'Poziom konta',
      'Season level': 'Poziom sezonu',
      'Season wins': 'Zwycięstwa w sezonie',
      'Past seasons': 'Poprzednie sezony',
      'Season': 'Sezon',
      'Level': 'Poziom',
      'Battle Pass': 'Karnet bojowy',
      'No matches in this period.': 'Brak meczów w tym okresie.',
      'Details': 'Szczegóły',
      'Score': 'Punkty',
      'Players outlived': 'Pokonani przetrwaniem gracze',
      'Average match': 'Średni mecz',
      'Matches per win': 'Mecze na zwycięstwo',
      'Crowned Victories': 'Zwycięstwa w koronie',
      'Last match': 'Ostatni mecz',
      'Seasons played': 'Rozegrane sezony',
      'Cosmetics owned': 'Posiadane przedmioty kosmetyczne',
      'Outfits': 'Stroje',
      'Back Blings': 'Plecaki',
      'Pickaxes': 'Zbieraki',
      'Emotes': 'Emotki',
      'Gliders': 'Lotnie',
      'Wraps': 'Malowania',
      'Loading Screens': 'Ekrany wczytywania',
      'Music': 'Muzyka',
      'Contrails': 'Smugi',
      'Ranked': 'Tryb rankingowy',
      'Rank': 'Ranga',
      'Best rank': 'Najlepsza ranga',
      'Progress': 'Postęp',
      'Ranked data unavailable.': 'Dane rankingowe niedostępne.',
      'Bronze': 'Brąz',
      'Silver': 'Srebro',
      'Gold': 'Złoto',
      'Platinum': 'Platyna',
      'Diamond': 'Diament',
      'Elite': 'Elita',
      'Champion': 'Mistrz',
      'Combined': 'Łączone',
      'Season XP': 'PD sezonu',
      'XP in the level': 'PD na poziomie',
      'Rested XP': 'PD za odpoczynek',
      'Creative XP this week': 'PD z Trybu kreatywnego w tym tygodniu',
      'Playtime XP this week': 'PD za czas gry w tym tygodniu',
      'Pass level': 'Poziom karnetu',
      'Past passes': 'Poprzednie karnety',
      'Purchased': 'Kupiony',
    },
    'pt-BR': {
      'Bundles you may own': 'Pacotões que você talvez tenha',
      'Items owned: ': 'Itens que você tem: ',
      ' Bundles or built-in emotes could not be checked.':
        ' Não foi possível verificar os pacotões ou os gestos integrados.',
      'Invalid locker link.': 'Link do vestiário inválido.',
      'Open your own locker.': 'Abra seu próprio vestiário.',
      'Open your own locker using its Fortnite.GG link.':
        'Abra seu próprio vestiário pelo link dele no Fortnite.GG.',
      'Canceled': 'Cancelado',
      'Could not connect to ': 'Não foi possível conectar a ',
      'Request timed out: ': 'Tempo limite da solicitação excedido para ',
      'Invalid Epic Games link': 'Link da Epic Games inválido',
      'Waiting for Epic Games to confirm sign-in…': 'Aguardando a Epic Games confirmar o login…',
      'Checking Epic Games sign-in…': 'Verificando o login na Epic Games…',
      'Invalid session': 'Sessão inválida',
      'Sign-in expired. Try again.': 'O login expirou. Tente novamente.',
      'Locker items unavailable.': 'Itens do vestiário indisponíveis.',
      'Incomplete locker. Clear filters and reload.':
        'Vestiário incompleto. Remova os filtros e recarregue a página.',
      'Incomplete catalog.': 'Catálogo incompleto.',
      'No cosmetics could be mapped. Try again after the catalog updates.':
        'Não foi possível identificar nenhum cosmético. Tente novamente após a atualização do catálogo.',
      'Incomplete locker data.': 'Dados do vestiário incompletos.',
      'Invalid item list.': 'Lista de itens inválida.',
      'Invalid Epic profile creation date.': 'Data de criação do perfil Epic inválida.',
      'Import link too long.': 'Link de importação muito longo.',
      'Incomplete profile.': 'Perfil incompleto.',
      'Epic profile does not match the signed-in account.':
        'O perfil Epic não corresponde à conta conectada.',
      'Reading locker… ': 'Carregando o vestiário… ',
      'Invalid or duplicate IDs. ': 'IDs inválidos ou duplicados. ',
      'Incomplete locker. ': 'Vestiário incompleto. ',
      'Items read: ': 'Itens carregados: ',
      'Jam Track': 'Música de Jam',
      'Banner': 'Estandarte',
      'Import not confirmed. Your browser may have blocked it. Reload your locker before retrying.':
        'Importação não confirmada. O navegador pode ter bloqueado. Recarregue o vestiário antes de tentar novamente.',
      ' Last read error: ': ' Último erro: ',
      'Import': 'Importar',
      'Import from Epic Games': 'Importar da Epic Games',
      'Cancel': 'Cancelar',
      'Import (': 'Importar (',
      'Deselect all': 'Desmarcar tudo',
      'Select all': 'Selecionar tudo',
      'Selected: ': 'Selecionados: ',
      'ID only': 'Somente ID',
      'Checking locker…': 'Verificando o vestiário…',
      'Locker changed. Reload and try again.': 'O vestiário mudou. Recarregue a página e tente novamente.',
      'Connecting to Epic Games…': 'Conectando à Epic Games…',
      'Comparing items with Fortnite.GG…': 'Comparando itens com o Fortnite.GG…',
      ' Unmatched IDs skipped: ': ' IDs não reconhecidos ignorados: ',
      'No new items found.': 'Nenhum item novo encontrado.',
      'Loading item names and types…': 'Carregando nomes e categorias…',
      'New items: ': 'Novos itens: ',
      'Epic account: ': 'Conta Epic: ',
      ' · Fortnite.GG locker #': ' · Vestiário Fortnite.GG #',
      'Select items to add.': 'Selecione os itens para adicionar.',
      'Session expired. Start a new import.': 'A sessão expirou. Inicie uma nova importação.',
      'Checking the latest locker…': 'Verificando o vestiário novamente…',
      'Selected items are already in your locker.': 'Os itens selecionados já estão no seu vestiário.',
      'Preparing import link…': 'Preparando o link de importação…',
      'Importing': 'Importando',
      'Waiting for Fortnite.GG to confirm…': 'Aguardando a confirmação do Fortnite.GG…',
      'Locker updated': 'Vestiário atualizado',
      'Items added: ': 'Itens adicionados: ',
      '. Total: ': '. Total: ',
      'Another tab is already checking your locker.': 'Outra aba já está verificando seu vestiário.',
      'Check your locker': 'Verifique seu vestiário',
      'Import stopped': 'Importação interrompida',
      'Reload': 'Recarregar',
      'Close': 'Fechar',
      'Not owned on Epic: ': 'Você não tem na Epic: ',
      'Show': 'Mostrar',
      'Back': 'Voltar',
      'Remove (': 'Remover (',
      'Removing': 'Removendo',
      'Items removed: ': 'Itens removidos: ',
      'These items are in your Fortnite.GG locker, but not on Epic.':
        'Estes itens estão no seu vestiário do Fortnite.GG, mas não na Epic.',
      ' Removal is off because some Epic items were not recognized.':
        ' A remoção está desativada porque alguns itens da Epic não foram reconhecidos.',
      'Selected items are no longer in your locker.':
        'Os itens selecionados não estão mais no seu vestiário.',
      'Removal not confirmed. Reload your locker before retrying.':
        'Remoção não confirmada. Recarregue seu vestiário antes de tentar novamente.',
      '. If your browser asks for permission, allow it: this continues on its own.':
        '. Se o navegador pedir permissão, permita: o processo continuará sozinho.',
      'Statistics': 'Estatísticas',
      'Loading statistics…': 'Carregando estatísticas…',
      'Statistics unavailable.': 'Estatísticas indisponíveis.',
      'Account created: ': 'Conta criada: ',
      'Wins': 'Vitórias',
      'Matches': 'Partidas',
      'Win rate': 'Taxa de vitórias',
      'Eliminations': 'Eliminações',
      'Eliminations per match': 'Eliminações por partida',
      'Time played': 'Tempo de jogo',
      'All time': 'Sempre',
      'Recent activity': 'Atividade recente',
      'Modes': 'Modos',
      'Show all (': 'Mostrar tudo (',
      'Team size': 'Tamanho da equipe',
      'Device': 'Dispositivo',
      'Solo': 'Solo',
      'Duos': 'Duplas',
      'Trios': 'Trios',
      'Squads': 'Esquadrões',
      'Other': 'Outros',
      'Keyboard and mouse': 'Teclado e mouse',
      'Controller': 'Controle',
      'Touch': 'Toque',
      'Levels': 'Níveis',
      'Account level': 'Nível da conta',
      'Season level': 'Nível da temporada',
      'Season wins': 'Vitórias na temporada',
      'Past seasons': 'Temporadas anteriores',
      'Season': 'Temporada',
      'Level': 'Nível',
      'Battle Pass': 'Passe de Batalha',
      'No matches in this period.': 'Nenhuma partida neste período.',
      'Details': 'Detalhes',
      'Score': 'Pontuação',
      'Players outlived': 'Jogadores superados',
      'Average match': 'Partida média',
      'Matches per win': 'Partidas por vitória',
      'Crowned Victories': 'Vitórias coroadas',
      'Last match': 'Última partida',
      'Seasons played': 'Temporadas jogadas',
      'Cosmetics owned': 'Cosméticos que você tem',
      'Outfits': 'Trajes',
      'Back Blings': 'Acessórios para as costas',
      'Pickaxes': 'Picaretas',
      'Emotes': 'Gestos',
      'Gliders': 'Asas-deltas',
      'Wraps': 'Envelopamentos',
      'Loading Screens': 'Telas de carregamento',
      'Music': 'Música',
      'Contrails': 'Rastros de fumaça',
      'Ranked': 'Ranqueado',
      'Rank': 'Ranque',
      'Best rank': 'Melhor ranque',
      'Progress': 'Progresso',
      'Ranked data unavailable.': 'Dados ranqueados indisponíveis.',
      'Bronze': 'Bronze',
      'Silver': 'Prata',
      'Gold': 'Ouro',
      'Platinum': 'Platina',
      'Diamond': 'Diamante',
      'Elite': 'Elite',
      'Champion': 'Campeão',
      'Combined': 'Combinado',
      'Season XP': 'EXP da temporada',
      'XP in the level': 'EXP no nível',
      'Rested XP': 'EXP de descanso',
      'Creative XP this week': 'EXP do Criativo nesta semana',
      'Playtime XP this week': 'EXP por tempo de jogo nesta semana',
      'Pass level': 'Nível do passe',
      'Past passes': 'Passes anteriores',
      'Purchased': 'Comprado',
    },
    'ru': {
      'Bundles you may own': 'Наборы, которые могут у вас быть',
      'Items owned: ': 'Предметов в наличии: ',
      ' Bundles or built-in emotes could not be checked.':
        ' Не удалось проверить наборы или встроенные эмоции.',
      'Invalid locker link.': 'Неверная ссылка на шкафчик.',
      'Open your own locker.': 'Откройте свой шкафчик.',
      'Open your own locker using its Fortnite.GG link.':
        'Откройте свой шкафчик по его ссылке на Fortnite.GG.',
      'Canceled': 'Отменено',
      'Could not connect to ': 'Не удалось подключиться к ',
      'Request timed out: ': 'Истекло время ожидания запроса к ',
      'Invalid Epic Games link': 'Неверная ссылка Epic Games',
      'Waiting for Epic Games to confirm sign-in…': 'Ожидание подтверждения входа от Epic Games…',
      'Checking Epic Games sign-in…': 'Проверка входа в Epic Games…',
      'Invalid session': 'Недействительный сеанс',
      'Sign-in expired. Try again.': 'Время входа истекло. Попробуйте ещё раз.',
      'Locker items unavailable.': 'Предметы шкафчика недоступны.',
      'Incomplete locker. Clear filters and reload.':
        'Шкафчик загружен не полностью. Сбросьте фильтры и обновите страницу.',
      'Incomplete catalog.': 'Неполный каталог.',
      'No cosmetics could be mapped. Try again after the catalog updates.':
        'Не удалось распознать косметические предметы. Попробуйте снова после обновления каталога.',
      'Incomplete locker data.': 'Неполные данные шкафчика.',
      'Invalid item list.': 'Неверный список предметов.',
      'Invalid Epic profile creation date.': 'Неверная дата создания профиля Epic.',
      'Import link too long.': 'Ссылка для импорта слишком длинная.',
      'Incomplete profile.': 'Неполный профиль.',
      'Epic profile does not match the signed-in account.':
        'Профиль Epic не соответствует учётной записи, в которую выполнен вход.',
      'Reading locker… ': 'Загрузка шкафчика… ',
      'Invalid or duplicate IDs. ': 'Неверные или повторяющиеся ID. ',
      'Incomplete locker. ': 'Неполный шкафчик. ',
      'Items read: ': 'Загружено предметов: ',
      'Jam Track': 'Джем-композиция',
      'Banner': 'Эмблема',
      'Import not confirmed. Your browser may have blocked it. Reload your locker before retrying.':
        'Импорт не подтверждён. Возможно, его заблокировал браузер. Обновите шкафчик перед повторной попыткой.',
      ' Last read error: ': ' Последняя ошибка: ',
      'Import': 'Импорт',
      'Import from Epic Games': 'Импорт из Epic Games',
      'Cancel': 'Отмена',
      'Import (': 'Импорт (',
      'Deselect all': 'Снять выделение',
      'Select all': 'Выбрать всё',
      'Selected: ': 'Выбрано: ',
      'ID only': 'Только ID',
      'Checking locker…': 'Проверка шкафчика…',
      'Locker changed. Reload and try again.': 'Шкафчик изменился. Обновите страницу и попробуйте снова.',
      'Connecting to Epic Games…': 'Подключение к Epic Games…',
      'Comparing items with Fortnite.GG…': 'Сравнение предметов с Fortnite.GG…',
      ' Unmatched IDs skipped: ': ' Пропущено нераспознанных ID: ',
      'No new items found.': 'Новые предметы не найдены.',
      'Loading item names and types…': 'Загрузка названий и категорий…',
      'New items: ': 'Новые предметы: ',
      'Epic account: ': 'Учётная запись Epic: ',
      ' · Fortnite.GG locker #': ' · Шкафчик Fortnite.GG №',
      'Select items to add.': 'Выберите предметы для добавления.',
      'Session expired. Start a new import.': 'Сеанс истёк. Начните новый импорт.',
      'Checking the latest locker…': 'Повторная проверка шкафчика…',
      'Selected items are already in your locker.': 'Выбранные предметы уже есть в вашем шкафчике.',
      'Preparing import link…': 'Подготовка ссылки для импорта…',
      'Importing': 'Идёт импорт',
      'Waiting for Fortnite.GG to confirm…': 'Ожидание подтверждения от Fortnite.GG…',
      'Locker updated': 'Шкафчик обновлён',
      'Items added: ': 'Добавлено предметов: ',
      '. Total: ': '. Всего: ',
      'Another tab is already checking your locker.': 'Другая вкладка уже проверяет ваш шкафчик.',
      'Check your locker': 'Проверьте шкафчик',
      'Import stopped': 'Импорт остановлен',
      'Reload': 'Обновить',
      'Close': 'Закрыть',
      'Not owned on Epic: ': 'Нет в Epic: ',
      'Show': 'Показать',
      'Back': 'Назад',
      'Remove (': 'Удалить (',
      'Removing': 'Удаление',
      'Items removed: ': 'Удалено предметов: ',
      'These items are in your Fortnite.GG locker, but not on Epic.':
        'Эти предметы есть в вашем шкафчике на Fortnite.GG, но их нет в Epic.',
      ' Removal is off because some Epic items were not recognized.':
        ' Удаление отключено, так как некоторые предметы Epic не распознаны.',
      'Selected items are no longer in your locker.': 'Выбранных предметов больше нет в вашем шкафчике.',
      'Removal not confirmed. Reload your locker before retrying.':
        'Удаление не подтверждено. Обновите страницу шкафчика, прежде чем повторить попытку.',
      '. If your browser asks for permission, allow it: this continues on its own.':
        '. Если браузер запросит разрешение, предоставьте его: процесс продолжится автоматически.',
      'Statistics': 'Статистика',
      'Loading statistics…': 'Загрузка статистики…',
      'Statistics unavailable.': 'Статистика недоступна.',
      'Account created: ': 'Учётная запись создана: ',
      'Wins': 'Победы',
      'Matches': 'Матчи',
      'Win rate': 'Процент побед',
      'Eliminations': 'Устранения',
      'Eliminations per match': 'Устранений за матч',
      'Time played': 'Время в игре',
      'All time': 'За всё время',
      'Recent activity': 'Недавняя активность',
      'Modes': 'Режимы',
      'Show all (': 'Показать все (',
      'Team size': 'Размер команды',
      'Device': 'Устройство',
      'Solo': 'Одиночный',
      'Duos': 'Пары',
      'Trios': 'Трио',
      'Squads': 'Отряды',
      'Other': 'Другое',
      'Keyboard and mouse': 'Клавиатура и мышь',
      'Controller': 'Контроллер',
      'Touch': 'Сенсорный экран',
      'Levels': 'Уровни',
      'Account level': 'Уровень учётной записи',
      'Season level': 'Уровень сезона',
      'Season wins': 'Победы за сезон',
      'Past seasons': 'Прошлые сезоны',
      'Season': 'Сезон',
      'Level': 'Уровень',
      'Battle Pass': 'Боевой пропуск',
      'No matches in this period.': 'За этот период матчей нет.',
      'Details': 'Подробности',
      'Score': 'Очки',
      'Players outlived': 'Игроков пережито',
      'Average match': 'Средний матч',
      'Matches per win': 'Матчей на победу',
      'Crowned Victories': 'Победы с короной',
      'Last match': 'Последний матч',
      'Seasons played': 'Сыграно сезонов',
      'Cosmetics owned': 'Косметические предметы',
      'Outfits': 'Экипировка',
      'Back Blings': 'Украшения на спину',
      'Pickaxes': 'Кирки',
      'Emotes': 'Эмоции',
      'Gliders': 'Дельтапланы',
      'Wraps': 'Обёртки',
      'Loading Screens': 'Экраны загрузки',
      'Music': 'Музыка',
      'Contrails': 'Воздушные следы',
      'Ranked': 'Рейтинг',
      'Rank': 'Ранг',
      'Best rank': 'Лучший ранг',
      'Progress': 'Прогресс',
      'Ranked data unavailable.': 'Данные рейтинга недоступны.',
      'Bronze': 'Бронза',
      'Silver': 'Серебро',
      'Gold': 'Золото',
      'Platinum': 'Платина',
      'Diamond': 'Алмаз',
      'Elite': 'Элита',
      'Champion': 'Чемпион',
      'Combined': 'Общий',
      'Season XP': 'Опыт сезона',
      'XP in the level': 'Опыт на уровне',
      'Rested XP': 'Опыт за отдых',
      'Creative XP this week': 'Опыт из творческого режима за неделю',
      'Playtime XP this week': 'Опыт за время игры за неделю',
      'Pass level': 'Уровень пропуска',
      'Past passes': 'Прошлые пропуска',
      'Purchased': 'Куплен',
    },
    'tr': {
      'Bundles you may own': 'Sahip olabileceğin paketler',
      'Items owned: ': 'Sahip olunan eşyalar: ',
      ' Bundles or built-in emotes could not be checked.':
        ' Paketler veya yerleşik ifadeler kontrol edilemedi.',
      'Invalid locker link.': 'Geçersiz dolap bağlantısı.',
      'Open your own locker.': 'Kendi dolabını aç.',
      'Open your own locker using its Fortnite.GG link.': 'Kendi dolabını Fortnite.GG bağlantısından aç.',
      'Canceled': 'İptal edildi',
      'Could not connect to ': 'Bağlantı kurulamadı: ',
      'Request timed out: ': 'İstek zaman aşımına uğradı: ',
      'Invalid Epic Games link': 'Geçersiz Epic Games bağlantısı',
      'Waiting for Epic Games to confirm sign-in…': 'Epic Games giriş onayı bekleniyor…',
      'Checking Epic Games sign-in…': 'Epic Games girişi kontrol ediliyor…',
      'Invalid session': 'Geçersiz oturum',
      'Sign-in expired. Try again.': 'Girişin süresi doldu. Tekrar dene.',
      'Locker items unavailable.': 'Dolap eşyalarına ulaşılamıyor.',
      'Incomplete locker. Clear filters and reload.':
        'Dolap eksik yüklendi. Filtreleri temizleyip sayfayı yenile.',
      'Incomplete catalog.': 'Eksik katalog.',
      'No cosmetics could be mapped. Try again after the catalog updates.':
        'Kozmetik eşyalar eşleştirilemedi. Katalog güncellendikten sonra tekrar dene.',
      'Incomplete locker data.': 'Eksik dolap verileri.',
      'Invalid item list.': 'Geçersiz eşya listesi.',
      'Invalid Epic profile creation date.': 'Geçersiz Epic profili oluşturma tarihi.',
      'Import link too long.': 'İçe aktarma bağlantısı çok uzun.',
      'Incomplete profile.': 'Eksik profil.',
      'Epic profile does not match the signed-in account.': 'Epic profili, giriş yapılan hesapla eşleşmiyor.',
      'Reading locker… ': 'Dolap yükleniyor… ',
      'Invalid or duplicate IDs. ': 'Geçersiz veya yinelenen ID’ler. ',
      'Incomplete locker. ': 'Eksik dolap. ',
      'Items read: ': 'Yüklenen eşyalar: ',
      'Jam Track': 'Jam Parçası',
      'Banner': 'Sancak',
      'Import not confirmed. Your browser may have blocked it. Reload your locker before retrying.':
        'İçe aktarma doğrulanamadı. Tarayıcın engellemiş olabilir. Tekrar denemeden önce dolabını yenile.',
      ' Last read error: ': ' Son hata: ',
      'Import': 'İçe aktar',
      'Import from Epic Games': "Epic Games'ten içe aktar",
      'Cancel': 'İptal',
      'Import (': 'İçe aktar (',
      'Deselect all': 'Tüm seçimleri kaldır',
      'Select all': 'Tümünü seç',
      'Selected: ': 'Seçilen: ',
      'ID only': 'Yalnızca ID',
      'Checking locker…': 'Dolap kontrol ediliyor…',
      'Locker changed. Reload and try again.': 'Dolap değişti. Sayfayı yenileyip tekrar dene.',
      'Connecting to Epic Games…': "Epic Games'e bağlanılıyor…",
      'Comparing items with Fortnite.GG…': 'Eşyalar Fortnite.GG ile karşılaştırılıyor…',
      ' Unmatched IDs skipped: ': ' Atlanan tanınmayan ID’ler: ',
      'No new items found.': 'Yeni eşya bulunamadı.',
      'Loading item names and types…': 'Adlar ve kategoriler yükleniyor…',
      'New items: ': 'Yeni eşyalar: ',
      'Epic account: ': 'Epic hesabı: ',
      ' · Fortnite.GG locker #': ' · Fortnite.GG dolabı #',
      'Select items to add.': 'Eklenecek eşyaları seç.',
      'Session expired. Start a new import.': 'Oturumun süresi doldu. Yeni bir içe aktarma başlat.',
      'Checking the latest locker…': 'Dolap tekrar kontrol ediliyor…',
      'Selected items are already in your locker.': 'Seçilen eşyalar zaten dolabında.',
      'Preparing import link…': 'İçe aktarma bağlantısı hazırlanıyor…',
      'Importing': 'İçe aktarılıyor',
      'Waiting for Fortnite.GG to confirm…': 'Fortnite.GG onayı bekleniyor…',
      'Locker updated': 'Dolap güncellendi',
      'Items added: ': 'Eklenen eşyalar: ',
      '. Total: ': '. Toplam: ',
      'Another tab is already checking your locker.': 'Başka bir sekme zaten dolabını kontrol ediyor.',
      'Check your locker': 'Dolabını kontrol et',
      'Import stopped': 'İçe aktarma durduruldu',
      'Reload': 'Yenile',
      'Close': 'Kapat',
      'Not owned on Epic: ': 'Epic’te sahip olunmayan: ',
      'Show': 'Göster',
      'Back': 'Geri',
      'Remove (': 'Kaldır (',
      'Removing': 'Kaldırılıyor',
      'Items removed: ': 'Kaldırılan eşyalar: ',
      'These items are in your Fortnite.GG locker, but not on Epic.':
        'Bu eşyalar Fortnite.GG dolabında var ama Epic’te yok.',
      ' Removal is off because some Epic items were not recognized.':
        ' Bazı Epic eşyaları tanınmadığı için kaldırma kapalı.',
      'Selected items are no longer in your locker.': 'Seçilen eşyalar artık dolabında değil.',
      'Removal not confirmed. Reload your locker before retrying.':
        'Kaldırma doğrulanamadı. Tekrar denemeden önce dolabını yenile.',
      '. If your browser asks for permission, allow it: this continues on its own.':
        '. Tarayıcın izin isterse izin ver: işlem kendiliğinden devam eder.',
      'Statistics': 'İstatistikler',
      'Loading statistics…': 'İstatistikler yükleniyor…',
      'Statistics unavailable.': 'İstatistikler kullanılamıyor.',
      'Account created: ': 'Hesap oluşturma tarihi: ',
      'Wins': 'Zaferler',
      'Matches': 'Maçlar',
      'Win rate': 'Kazanma oranı',
      'Eliminations': 'Elemeler',
      'Eliminations per match': 'Maç başına eleme',
      'Time played': 'Oynama süresi',
      'All time': 'Tüm zamanlar',
      'Recent activity': 'Son etkinlik',
      'Modes': 'Modlar',
      'Show all (': 'Tümünü göster (',
      'Team size': 'Takım büyüklüğü',
      'Device': 'Cihaz',
      'Solo': 'Tekli',
      'Duos': 'Çiftli',
      'Trios': 'Üçlü',
      'Squads': 'Ekip',
      'Other': 'Diğer',
      'Keyboard and mouse': 'Klavye ve fare',
      'Controller': 'Oyun kumandası',
      'Touch': 'Dokunmatik',
      'Levels': 'Seviyeler',
      'Account level': 'Hesap seviyesi',
      'Season level': 'Sezon seviyesi',
      'Season wins': 'Sezon zaferleri',
      'Past seasons': 'Geçmiş sezonlar',
      'Season': 'Sezon',
      'Level': 'Seviye',
      'Battle Pass': 'Savaş Bileti',
      'No matches in this period.': 'Bu dönemde maç yok.',
      'Details': 'Ayrıntılar',
      'Score': 'Puan',
      'Players outlived': 'Geride bırakılan oyuncular',
      'Average match': 'Ortalama maç',
      'Matches per win': 'Zafer başına maç',
      'Crowned Victories': 'Taçlı zaferler',
      'Last match': 'Son maç',
      'Seasons played': 'Oynanan sezonlar',
      'Cosmetics owned': 'Sahip olunan kozmetikler',
      'Outfits': 'Kıyafetler',
      'Back Blings': 'Sırt süsleri',
      'Pickaxes': 'Kazmalar',
      'Emotes': 'İfadeler',
      'Gliders': 'Planörler',
      'Wraps': 'Kaplamalar',
      'Loading Screens': 'Yükleme ekranları',
      'Music': 'Müzik',
      'Contrails': 'Dalış izleri',
      'Ranked': 'Dereceli',
      'Rank': 'Derece',
      'Best rank': 'En iyi derece',
      'Progress': 'İlerleme',
      'Ranked data unavailable.': 'Dereceli verileri kullanılamıyor.',
      'Bronze': 'Bronz',
      'Silver': 'Gümüş',
      'Gold': 'Altın',
      'Platinum': 'Platin',
      'Diamond': 'Elmas',
      'Elite': 'Elit',
      'Champion': 'Şampiyon',
      'Combined': 'Birleşik',
      'Season XP': 'Sezon TP',
      'XP in the level': 'Seviyedeki TP',
      'Rested XP': 'Dinlenme TP',
      'Creative XP this week': 'Bu haftaki Kreatif TP',
      'Playtime XP this week': 'Bu haftaki oyun süresi TP',
      'Pass level': 'Bilet seviyesi',
      'Past passes': 'Geçmiş biletler',
      'Purchased': 'Satın alındı',
    },
  };
  const tr = (en, it) => (lang === 'it' ? it : translations[lang]?.[en]) ?? en;
  // Sprite messages use the same bundled languages. No remote locale requests.
  // Terms follow the names Epic uses in game: Sprites are "spiritelli", "Geister"…
  const spriteMessageKeys = [
    'title',
    'own',
    'invalid',
    'policy',
    'conflict',
    'failure',
    'success',
    'level',
    'mastery',
    'stamps',
    'unknown',
    'reading',
    'none',
    'saving',
    'capped',
  ];
  const spriteMessages = {
    en: [
      'Sprite Sync',
      'Open your own Sprite collection.',
      'Incomplete or ambiguous Sprite data.',
      'No Sprites are removed. Values that go down start unselected.',
      'Collection changed. Review a new preview.',
      'Import not confirmed. Check your collection before retrying.',
      'Sprites updated: ',
      'Epic level',
      'Permanent mastery',
      'Stamps',
      'Unknown: preserved',
      'Reading Sprites…',
      'No Sprite changes.',
      'Updating Sprites… ',
      'Level 5 without mastery is represented as level 4 on Fortnite.GG.',
    ],
    it: [
      'Sincronizza spiritelli',
      'Apri la tua collezione di spiritelli.',
      'Dati degli spiritelli incompleti o ambigui.',
      'Nessuno spiritello viene rimosso. Le modifiche che abbassano un valore non sono preselezionate.',
      'La collezione è cambiata. Controlla la nuova anteprima.',
      'Importazione non confermata. Controlla la collezione prima di riprovare.',
      'Spiritelli aggiornati: ',
      'Livello su Epic',
      'Maestria permanente',
      'Timbri',
      'Sconosciuti: lasciati invariati',
      'Caricamento degli spiritelli…',
      'Nessuna modifica agli spiritelli.',
      'Aggiornamento degli spiritelli… ',
      'Uno spiritello di livello 5 senza maestria risulta di livello 4 su Fortnite.GG.',
    ],
    ar: [
      'مزامنة الأرواح',
      'افتح مجموعة الأرواح الخاصة بك.',
      'بيانات الأرواح غير مكتملة أو غير واضحة.',
      'لن تُحذف أي روح. التغييرات التي تخفّض القيم غير محددة مسبقًا.',
      'تغيّرت المجموعة. راجع المعاينة الجديدة.',
      'لم يتم تأكيد الاستيراد. تحقق من مجموعتك قبل المحاولة مجددًا.',
      'الأرواح المحدّثة: ',
      'المستوى على Epic',
      'الإتقان الدائم',
      'الأختام',
      'غير معروفة: بقيت دون تغيير',
      'جارٍ تحميل الأرواح…',
      'لا تغييرات على الأرواح.',
      'جارٍ تحديث الأرواح… ',
      'الروح من المستوى 5 دون إتقان تظهر بالمستوى 4 على Fortnite.GG.',
    ],
    de: [
      'Geister synchronisieren',
      'Öffne deine eigene Geister-Sammlung.',
      'Unvollständige oder uneindeutige Geister-Daten.',
      'Es werden keine Geister entfernt. Änderungen, die Werte senken, sind nicht vorausgewählt.',
      'Sammlung geändert. Prüfe die neue Vorschau.',
      'Import nicht bestätigt. Prüfe deine Sammlung, bevor du es erneut versuchst.',
      'Aktualisierte Geister: ',
      'Level bei Epic',
      'Dauerhafte Beherrschung',
      'Stempel',
      'Unbekannt: unverändert',
      'Geister werden geladen…',
      'Keine Änderungen bei den Geistern.',
      'Geister werden aktualisiert… ',
      'Ein nicht gemeisterter Geist auf Level 5 wird auf Fortnite.GG als Level 4 angezeigt.',
    ],
    es: [
      'Sincronizar espíritus',
      'Abre tu propia colección de espíritus.',
      'Datos de espíritus incompletos o ambiguos.',
      'No se elimina ningún espíritu. Los cambios que bajan un valor no vienen seleccionados.',
      'La colección ha cambiado. Revisa la nueva vista previa.',
      'Importación sin confirmar. Comprueba tu colección antes de volver a intentarlo.',
      'Espíritus actualizados: ',
      'Nivel en Epic',
      'Maestría permanente',
      'Sellos',
      'Desconocidos: sin cambios',
      'Cargando espíritus…',
      'No hay cambios en los espíritus.',
      'Actualizando espíritus… ',
      'Un espíritu de nivel 5 sin maestría aparece como nivel 4 en Fortnite.GG.',
    ],
    'es-419': [
      'Sincronizar espíritus',
      'Abre tu propia colección de espíritus.',
      'Datos de espíritus incompletos o ambiguos.',
      'No se elimina ningún espíritu. Los cambios que bajan un valor no vienen seleccionados.',
      'La colección cambió. Revisa la nueva vista previa.',
      'Importación sin confirmar. Revisa tu colección antes de volver a intentarlo.',
      'Espíritus actualizados: ',
      'Nivel en Epic',
      'Maestría permanente',
      'Sellos',
      'Desconocidos: sin cambios',
      'Cargando espíritus…',
      'No hay cambios en los espíritus.',
      'Actualizando espíritus… ',
      'Un espíritu de nivel 5 sin maestría aparece como nivel 4 en Fortnite.GG.',
    ],
    fr: [
      'Synchroniser les esprits',
      'Ouvrez votre propre collection d’esprits.',
      'Données des esprits incomplètes ou ambiguës.',
      'Aucun esprit ne sera supprimé. Les changements à la baisse ne sont pas présélectionnés.',
      'La collection a changé. Vérifiez le nouvel aperçu.',
      'Importation non confirmée. Vérifiez votre collection avant de réessayer.',
      'Esprits mis à jour : ',
      'Niveau sur Epic',
      'Maîtrise permanente',
      'Tampons',
      'Inconnus : inchangés',
      'Chargement des esprits…',
      'Aucun changement pour les esprits.',
      'Mise à jour des esprits… ',
      'Un esprit de niveau 5 non maîtrisé apparaît au niveau 4 sur Fortnite.GG.',
    ],
    ja: [
      '精霊を同期',
      '自分の精霊コレクションを開いてください。',
      '精霊のデータが不完全、または判別できません。',
      '精霊は削除されません。値が下がる変更は最初は選択されていません。',
      'コレクションが変更されました。新しいプレビューを確認してください。',
      'インポートを確認できませんでした。再試行する前にコレクションを確認してください。',
      '更新した精霊: ',
      'Epicでのレベル',
      'マスタリー（永続）',
      'スタンプ',
      '不明: 変更なし',
      '精霊を読み込んでいます…',
      '精霊の変更はありません。',
      '精霊を更新しています… ',
      'マスターしていないレベル5の精霊は、Fortnite.GGではレベル4と表示されます。',
    ],
    ko: [
      '정령 동기화',
      '자신의 정령 컬렉션을 열어 주세요.',
      '정령 데이터가 불완전하거나 명확하지 않습니다.',
      '정령은 삭제되지 않습니다. 값이 내려가는 변경 사항은 기본으로 선택되지 않습니다.',
      '컬렉션이 변경되었습니다. 새 미리보기를 확인해 주세요.',
      '가져오기를 확인하지 못했습니다. 다시 시도하기 전에 컬렉션을 확인해 주세요.',
      '업데이트한 정령: ',
      'Epic 레벨',
      '영구 마스터',
      '스탬프',
      '알 수 없음: 변경 안 함',
      '정령 불러오는 중…',
      '정령 변경 사항이 없습니다.',
      '정령 업데이트 중… ',
      '마스터하지 않은 레벨 5 정령은 Fortnite.GG에서 레벨 4로 표시됩니다.',
    ],
    pl: [
      'Synchronizuj duszki',
      'Otwórz własną kolekcję duszków.',
      'Niepełne lub niejednoznaczne dane duszków.',
      'Żadne duszki nie zostaną usunięte. Zmiany obniżające wartości nie są domyślnie zaznaczone.',
      'Kolekcja się zmieniła. Sprawdź nowy podgląd.',
      'Import nie został potwierdzony. Sprawdź kolekcję przed ponowną próbą.',
      'Zaktualizowane duszki: ',
      'Poziom w Epic',
      'Trwałe okiełznanie',
      'Pieczątki',
      'Nieznane: bez zmian',
      'Wczytywanie duszków…',
      'Brak zmian w duszkach.',
      'Aktualizowanie duszków… ',
      'Nieokiełznany duszek na poziomie 5 ma na Fortnite.GG poziom 4.',
    ],
    'pt-BR': [
      'Sincronizar Elementais',
      'Abra sua própria coleção de Elementais.',
      'Dados dos Elementais incompletos ou ambíguos.',
      'Nenhum Elemental será removido. Mudanças que reduzem um valor não vêm selecionadas.',
      'A coleção mudou. Confira a nova prévia.',
      'Importação não confirmada. Confira sua coleção antes de tentar novamente.',
      'Elementais atualizados: ',
      'Nível na Epic',
      'Dominação permanente',
      'Selos',
      'Desconhecidos: sem alteração',
      'Carregando Elementais…',
      'Nenhuma mudança nos Elementais.',
      'Atualizando Elementais… ',
      'Um Elemental de nível 5 não dominado aparece como nível 4 no Fortnite.GG.',
    ],
    ru: [
      'Синхронизация духов',
      'Откройте свою коллекцию духов.',
      'Неполные или неоднозначные данные о духах.',
      'Духи не удаляются. Изменения, которые понижают значения, изначально не выбраны.',
      'Коллекция изменилась. Проверьте новый предпросмотр.',
      'Импорт не подтверждён. Проверьте коллекцию перед повторной попыткой.',
      'Обновлено духов: ',
      'Уровень в Epic',
      'Постоянное мастерство',
      'Штампы',
      'Неизвестно: без изменений',
      'Загрузка духов…',
      'Изменений среди духов нет.',
      'Обновление духов… ',
      'Неосвоенный дух 5-го уровня отображается на Fortnite.GG с уровнем 4.',
    ],
    tr: [
      'Büyücükleri eşitle',
      'Kendi büyücük koleksiyonunu aç.',
      'Büyücük verileri eksik veya belirsiz.',
      'Hiçbir büyücük kaldırılmaz. Değer düşüren değişiklikler başlangıçta seçili değildir.',
      'Koleksiyon değişti. Yeni önizlemeyi kontrol et.',
      'İçe aktarma doğrulanamadı. Tekrar denemeden önce koleksiyonunu kontrol et.',
      'Güncellenen büyücükler: ',
      'Epic’teki seviye',
      'Kalıcı ustalık',
      'Damgalar',
      'Bilinmiyor: değiştirilmedi',
      'Büyücükler yükleniyor…',
      'Büyücüklerde değişiklik yok.',
      'Büyücükler güncelleniyor… ',
      'Ustalaşılmamış 5. seviye büyücük, Fortnite.GG’de 4. seviye görünür.',
    ],
  };
  const st = (key) => (spriteMessages[lang] || spriteMessages.en)[spriteMessageKeys.indexOf(key)];
  const siteBase = 'https://fortnite.gg';
  const page = new URL(location.href);
  // Imports exist only on the two collection pages. Everywhere else the script
  // just adds its Statistics entry to the site menu.
  const isSprites = /^\/sprites\/?$/.test(page.pathname);
  const isLocker = /^\/locker\/?$/.test(page.pathname);
  if (page.searchParams.has('custom-sort') || page.searchParams.has('import') || window.top !== window.self)
    return;
  let active = false,
    runController = null;

  const switchToken =
    'OThmN2U0MmMyZTNhNGY4NmE3NGViNDNmYmI0MWVkMzk6MGEyNDQ5YTItMDAxYS00NTFlLWFmZWMtM2U4MTI5MDFjNGQ3';
  const epicBase = 'https://account-public-service-prod.ol.epicgames.com';
  const fnBase = 'https://fortnite-public-service-prod11.ol.epicgames.com';

  function lockerURL(id) {
    if (!/^[1-9]\d*$/.test(String(id)))
      throw Error(tr('Invalid locker link.', 'Link dell’armadietto non valido.'));
    return siteBase + '/locker?id=' + id;
  }

  function readLockerId(doc = document) {
    if (!doc.querySelector('#change-privacy'))
      throw Error(tr('Open your own locker.', 'Apri il tuo armadietto.'));
    const current = new URL(location.href),
      ids = current.searchParams.getAll('id');
    if (ids.length) {
      if (ids.length !== 1) throw Error(tr('Invalid locker link.', 'Link dell’armadietto non valido.'));
      lockerURL(ids[0]);
      return ids[0];
    }
    // The site's own locker link also works when the address has no id parameter.
    const linked = new Set();
    for (const a of doc.querySelectorAll('a[href*="/locker?id="]')) {
      try {
        const url = new URL(a.href, siteBase),
          values = url.searchParams.getAll('id');
        if (url.origin === siteBase && /^\/locker\/?$/.test(url.pathname) && values.length === 1) {
          lockerURL(values[0]);
          linked.add(values[0]);
        }
      } catch {}
    }
    if (linked.size !== 1)
      throw Error(
        tr(
          'Open your own locker using its Fortnite.GG link.',
          'Apri il tuo armadietto dal suo link su Fortnite.GG.',
        ),
      );
    return [...linked][0];
  }

  function validDay(day) {
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
    const date = new Date(day + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
  }

  function canceled() {
    return Object.assign(new Error(tr('Canceled', 'Annullato')), { name: 'AbortError' });
  }

  function assertRunning(signal) {
    if (signal.aborted || !active) throw canceled();
  }

  function pause(ms, signal) {
    return new Promise((resolve, reject) => {
      if (signal.aborted) {
        reject(canceled());
        return;
      }
      const onAbort = () => {
        clearTimeout(timer);
        reject(canceled());
      };
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  // Epic credentials are only passed to Epic. Public catalog requests carry no account data.
  function request(url, authorization, body, signal, method = body ? 'POST' : 'GET') {
    return new Promise((resolve, reject) => {
      if (signal.aborted) {
        reject(canceled());
        return;
      }
      const hostname = new URL(url).hostname;
      const headers = {};
      if (authorization) headers.Authorization = authorization;
      if (body)
        headers['Content-Type'] = body === '{}' ? 'application/json' : 'application/x-www-form-urlencoded';
      let handle,
        settled = false;
      function finish(error, data) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal.removeEventListener('abort', onAbort);
        if (error) reject(error);
        else resolve(data);
      }
      function abort(error) {
        if (settled) return;
        finish(error);
        try {
          handle?.abort();
        } catch {}
      }
      const onAbort = () => abort(canceled());
      const connectionError = () =>
        Object.assign(new Error(tr('Could not connect to ', 'Connessione non riuscita a ') + hostname), {
          transient: true,
          unreachable: true,
        });
      const timeoutError = () =>
        Object.assign(new Error(tr('Request timed out: ', 'Tempo scaduto per la richiesta a ') + hostname), {
          transient: true,
          unreachable: true,
        });
      // Keep an independent deadline: some managers ignore timeout in fetch mode.
      const timer = setTimeout(() => abort(timeoutError()), config.requestTimeoutMs);
      signal.addEventListener('abort', onAbort, { once: true });
      try {
        const start =
          typeof GM !== 'undefined' && typeof GM.xmlHttpRequest === 'function'
            ? (details) => GM.xmlHttpRequest(details)
            : typeof GM_xmlhttpRequest === 'function'
              ? GM_xmlhttpRequest
              : null;
        if (!start) throw new Error('GM.xmlHttpRequest / GM_xmlhttpRequest unavailable');
        const onload = (r) => {
          if (settled) return;
          let data;
          try {
            data = JSON.parse(r.responseText);
          } catch {}
          if ((r.status === 200 && data) || (r.status === 204 && method === 'DELETE')) finish(null, data);
          else
            finish(
              Object.assign(new Error(hostname + ' • HTTP ' + r.status), {
                status: r.status,
                code: String(data?.errorCode || data?.error || ''),
                transient: r.status === 429 || r.status >= 500,
              }),
            );
        };
        handle = start({
          url,
          method,
          headers,
          data: body,
          anonymous: true,
          timeout: config.requestTimeoutMs,
          redirect: 'error',
          onerror: () => finish(connectionError()),
          ontimeout: () => abort(timeoutError()),
          onabort: () => finish(signal.aborted ? canceled() : connectionError()),
          onload,
        });
        // Modern APIs may also settle a Promise. Observe it to avoid unhandled
        // rejections while retaining the transport's original abort handle.
        if (typeof handle?.then === 'function')
          handle.then(onload, () => finish(signal.aborted ? canceled() : connectionError()));
      } catch (error) {
        finish(error);
      }
    });
  }

  // Safari asks for each host the first time it is contacted and fails that request.
  // Repeat it until the user has answered. Only for requests that change nothing.
  async function reach(url, authorization, body, signal, waitMs = config.permissionWaitMs) {
    const end = Date.now() + waitMs,
      before = status.textContent;
    let shown = null;
    try {
      while (true) {
        try {
          return await request(url, authorization, body, signal);
        } catch (error) {
          assertRunning(signal);
          if (!error.unreachable || Date.now() >= end) throw error;
          status.textContent = shown =
            error.message +
            tr(
              '. If your browser asks for permission, allow it: this continues on its own.',
              '. Se il browser chiede un permesso, consentilo: il resto prosegue da solo.',
            );
        }
        await pause(2000, signal);
      }
    } finally {
      if (shown !== null && status.textContent === shown) status.textContent = before;
    }
  }

  // The deadline covers the response body as well as the initial connection.
  async function fetchData(url, options, type, signal, timeoutMs = config.requestTimeoutMs) {
    assertRunning(signal);
    const controller = new AbortController(),
      hostname = new URL(url, siteBase).hostname;
    let timedOut = false;
    const onAbort = () => controller.abort();
    signal.addEventListener('abort', onAbort, { once: true });
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      if (!response.ok)
        throw Object.assign(new Error(hostname + ' • HTTP ' + response.status), { status: response.status });
      const data = await response[type]();
      assertRunning(signal);
      return data;
    } catch (error) {
      if (signal.aborted) throw canceled();
      if (timedOut)
        throw new Error(tr('Request timed out: ', 'Tempo scaduto per la richiesta a ') + hostname);
      throw error;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
    }
  }

  // Sign out on Epic's side as soon as its data has been read. This uses its own
  // signal so canceling an import still ends the session. Nothing waits for it:
  // if it fails, the token is already forgotten here and expires by itself.
  function endSession(token) {
    if (token)
      request(
        epicBase + '/account/api/oauth/sessions/kill/' + encodeURIComponent(token),
        'Bearer ' + token,
        undefined,
        new AbortController().signal,
        'DELETE',
      ).catch(() => {});
  }

  async function login(signal, sprites = false) {
    assertRunning(signal);
    const oauth = epicBase + '/account/api/oauth/';
    const client = await reach(
      oauth + 'token',
      'Basic ' + switchToken,
      'grant_type=client_credentials',
      signal,
    );
    assertRunning(signal);
    const device = await reach(
      oauth + 'deviceAuthorization',
      'Bearer ' + client.access_token,
      'prompt=login',
      signal,
    );
    assertRunning(signal);
    const link = new URL(device.verification_uri_complete);
    if (link.protocol !== 'https:' || !/(^|\.)epicgames\.com$/i.test(link.hostname))
      throw Error(tr('Invalid Epic Games link', 'Link di Epic Games non valido'));
    status.textContent = tr(
      'Waiting for Epic Games to confirm sign-in…',
      'In attesa che Epic Games confermi l’accesso…',
    );
    const onReturn = () => {
      if (active && !document.hidden)
        status.textContent = tr('Checking Epic Games sign-in…', 'Verifica dell’accesso a Epic Games…');
    };
    window.addEventListener('focus', onReturn);
    document.addEventListener('visibilitychange', onReturn);
    try {
      // The boolean form is compatible with managers that do not accept an options object.
      // false means open in the foreground, not in the background.
      await GM.openInTab(link.href, false);
      assertRunning(signal);
      const end = Date.now() + 1000 * (device.expires_in || 600);
      let delay = Math.max(5, Number(device.interval) || 5) * 1000;
      while (active && Date.now() < end) {
        await pause(Math.min(delay, Math.max(0, end - Date.now())), signal);
        assertRunning(signal);
        if (Date.now() >= end) break;
        try {
          const session = await request(
            oauth + 'token',
            'Basic ' + switchToken,
            'grant_type=device_code&device_code=' +
              encodeURIComponent(device.device_code) +
              (sprites ? '&token_type=eg1' : ''),
            signal,
          );
          if (signal.aborted || !active || !session.account_id) endSession(session.access_token);
          assertRunning(signal);
          if (!session.access_token || !session.account_id)
            throw Error(tr('Invalid session', 'Sessione non valida'));
          return {
            account_id: session.account_id,
            access_token: session.access_token,
            expires_in: session.expires_in,
            displayName: session.displayName || '',
          };
        } catch (e) {
          if (/slow_down/.test(e.code)) delay += 5000;
          // Polling is read-only: a network blip must not end a pending sign-in.
          // The device code's own expiry still bounds the loop.
          else if (!/pending/.test(e.code) && !e.transient) throw e;
        }
      }
      throw Error(tr('Sign-in expired. Try again.', 'Accesso scaduto. Riprova.'));
    } finally {
      window.removeEventListener('focus', onReturn);
      document.removeEventListener('visibilitychange', onReturn);
    }
  }

  function valid(ids, allowEmpty = false) {
    return (
      Array.isArray(ids) &&
      (allowEmpty || ids.length > 0) &&
      ids.every((n) => Number.isSafeInteger(n) && n > 0) &&
      new Set(ids).size === ids.length
    );
  }

  function locker(doc = document) {
    const counter = doc.querySelector('#js-locker-count');
    const text = (counter?.textContent || '').trim();
    const count = text ? Number(text.replace(/[.,\s]/g, '')) : NaN;
    const cards = Array.from(doc.querySelectorAll('.locker-items a[href*="cosmetics?id="]'), (a) =>
      Number(new URL(a.href, siteBase).searchParams.get('id')),
    );
    const scripts = Array.from(doc.querySelectorAll('script:not([src])'), (script) => script.textContent);
    // The site may assign the list indirectly: LockerItems=ThisItems.
    const alias = scripts.some((code) => /\bLockerItems\s*=\s*ThisItems\b/.test(code));
    let raw,
      fromScript = false;
    for (const code of scripts) {
      const match = code.match(
        alias ? /\bThisItems\s*[:=]\s*(\[[\s\d,"']*\])/ : /\bLockerItems\s*[:=]\s*(\[[\s\d,"']*\])/,
      );
      if (!match) continue;
      try {
        raw = JSON.parse(match[1].replace(/'/g, '"').replace(/,\s*\]$/, ']'));
      } catch {}
      if (!Array.isArray(raw) || !valid(raw.map(Number), true)) continue;
      if (raw.length === count) {
        fromScript = true;
        break;
      }
      // The counter is filled in by the page, so fetched HTML leaves it blank.
      // Accept the list only if it contains every server-rendered card. A blank
      // counter never proves an empty locker: that needs the rendered copy.
      if (alias && counter && !text && cards.length && doc.querySelector('#change-privacy')) {
        const ids = raw.map(Number),
          listed = new Set(ids);
        if (cards.every((id) => listed.has(id))) return ids;
      }
    }
    if (!fromScript) raw = cards;
    if (!Array.isArray(raw))
      throw Error(tr('Locker items unavailable.', 'Oggetti dell’armadietto non disponibili.'));
    const ids = Array.from(raw, Number);
    // An explicit empty LockerItems array is required to distinguish an empty
    // locker from a page that has not finished rendering its contents.
    if (
      !doc.querySelector('#change-privacy') ||
      !counter ||
      !valid(ids, true) ||
      count !== ids.length ||
      (!count && !fromScript)
    )
      throw Error(
        tr(
          'Incomplete locker. Clear filters and reload.',
          'Armadietto incompleto. Rimuovi i filtri e ricarica la pagina.',
        ),
      );
    return ids;
  }

  function mapped(items, catalog, cosmetics, bundles) {
    const map = new Map(),
      result = new Set(),
      details = new Map(),
      skipped = new Set(),
      owned = new Set();
    for (const [key, val] of Object.entries(catalog)) {
      const k = key.toLowerCase(),
        n = Number(val);
      if (!Number.isSafeInteger(n) || n <= 0) continue;
      map.set(k, map.has(k) && map.get(k) !== n ? null : n);
    }
    if (map.size < config.minCatalogEntries) throw Error(tr('Incomplete catalog.', 'Catalogo incompleto.'));
    for (const item of items) {
      if (item.quantity === 0) continue;
      const [prefix, key] = String(item.templateId || '')
        .toLowerCase()
        .split(':');
      if (!key) continue;
      const id = map.get(key);
      if (id) {
        owned.add(key);
        result.add(id);
        details.set(id, { key, prefix: String(item.templateId).split(':')[0] });
      } else if (
        map.has(key) ||
        /^(athena(character|backpack|pickaxe|dance|glider|itemwrap|skydivecontrail|musicpack|loadingscreen|petcarrier|shoes)|homebasebannericon|sparkssong|vehiclecosmetics_)/.test(
          prefix,
        )
      )
        skipped.add(key);
    }
    if (!result.size && skipped.size)
      throw Error(
        tr(
          'No cosmetics could be mapped. Try again after the catalog updates.',
          'Nessun cosmetico riconosciuto. Riprova dopo l’aggiornamento del catalogo.',
        ),
      );
    // Epic may not list an emote that is built into an owned cosmetic.
    for (const x of cosmetics || []) {
      if (!Array.isArray(x?.builtInEmoteIds) || !owned.has(String(x.id || '').toLowerCase())) continue;
      for (const emote of x.builtInEmoteIds) {
        const key = String(emote).toLowerCase(),
          id = map.get(key);
        if (id && !result.has(id)) {
          result.add(id);
          details.set(id, { key, prefix: 'AthenaDance' });
        }
      }
    }
    // Epic never lists bundles. Owning every part suggests one but does not prove
    // it, so the preview leaves them unselected. An unknown part rules it out.
    const complete = [];
    for (const [key, bundle] of Object.entries(bundles || {})) {
      const id = map.get(key.toLowerCase()),
        parts = bundle?.items;
      if (!id || result.has(id) || !Array.isArray(parts) || !parts.length) continue;
      if (parts.every((part) => typeof part === 'string' && result.has(map.get(part.toLowerCase()))))
        complete.push([id, { key, prefix: 'Bundle', parts: parts.length }]);
    }
    for (const [id, detail] of complete) {
      result.add(id);
      details.set(id, detail);
    }
    return { result, skipped, details, unowned: unownedItems(map, result, cosmetics, bundles) };
  }

  // Cosmetics that Epic would have reported by this exact ID if the account had
  // them. Bundles and kinds outside the main list prove nothing by their absence,
  // and neither does a missing list or an account without any recognized item.
  function unownedItems(map, result, cosmetics, bundles) {
    const unowned = new Map();
    if (!cosmetics || !bundles || !Object.keys(bundles).length || !result.size) return unowned;
    const excluded = new Set(Object.keys(bundles).map((key) => map.get(key.toLowerCase())));
    for (const x of cosmetics) {
      const key = String(x?.id || '').toLowerCase(),
        id = map.get(key);
      if (id && x.name && !result.has(id) && !excluded.has(id))
        unowned.set(id, { key, prefix: String(x.type?.value || '') });
    }
    return unowned;
  }

  // Validate complete item lists for both first imports and existing lockers.
  function compare(existing, incoming) {
    if (!valid(existing, true) || !valid([...incoming], true))
      throw Error(tr('Incomplete locker data.', 'Dati dell’armadietto incompleti.'));
    const before = new Set(existing);
    return [...incoming].filter((id) => !before.has(id)).sort((a, b) => a - b);
  }

  function merge(existing, incoming) {
    return [...new Set([...existing, ...incoming])].sort((a, b) => a - b);
  }

  // Raw DEFLATE, fixed Huffman block. Input is the ASCII date and numeric deltas.
  // Keep compression local and independent of browser stream/ArrayBuffer handling.
  function deflateLocker(raw) {
    const output = [],
      last = new Map();
    let bits = 0,
      used = 0;
    function put(value, width) {
      bits |= value << used;
      used += width;
      while (used >= 8) {
        output.push(bits & 255);
        bits >>>= 8;
        used -= 8;
      }
    }
    function huffman(value, width) {
      for (let b = width - 1; b >= 0; b--) put((value >>> b) & 1, 1);
    }
    function symbol(n) {
      if (n < 144) huffman(48 + n, 8);
      else if (n < 256) huffman(400 + n - 144, 9);
      else if (n < 280) huffman(n - 256, 7);
      else huffman(192 + n - 280, 8);
    }
    const lengths = [
      3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195,
      227, 258,
    ];
    const distances = [
      1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073,
      4097, 6145, 8193, 12289, 16385, 24577,
    ];
    put(3, 3);
    for (let i = 0; i < raw.length;) {
      const j = last.get(raw.slice(i, i + 4));
      let n = 0;
      if (j !== undefined && i - j <= 32768) {
        while (n < 258 && i + n < raw.length && raw[i + n] === raw[j + n]) n++;
      }
      if (n < 4) {
        symbol(raw.charCodeAt(i));
        n = 1;
      } else {
        let l = 0,
          d = 0;
        while (lengths[l + 1] <= n) l++;
        while (distances[d + 1] <= i - j) d++;
        symbol(257 + l);
        put(n - lengths[l], l === 28 ? 0 : Math.max(0, (l >> 2) - 1));
        huffman(d, 5);
        put(i - j - distances[d], Math.max(0, (d >> 1) - 1));
      }
      for (let end = i + n; i < end; i++) last.set(raw.slice(i, i + 4), i);
    }
    symbol(256);
    if (used) output.push(bits & 255);
    return output;
  }

  function importLink(ids, createdDay, lockerId) {
    if (!valid(ids)) throw Error(tr('Invalid item list.', 'Elenco degli oggetti non valido.'));
    if (!validDay(createdDay))
      throw Error(
        tr('Invalid Epic profile creation date.', 'Data di creazione del profilo Epic non valida.'),
      );
    const home = lockerURL(lockerId);
    const raw = createdDay + ',' + ids.map((n, i) => n - (ids[i - 1] || 0)).join(',');
    const bytes = deflateLocker(raw);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 4096) binary += String.fromCharCode(...bytes.slice(i, i + 4096));
    const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    if (encoded.length > config.maxEncodedLength)
      throw Error(tr('Import link too long.', 'Link di importazione troppo lungo.'));
    return home + '&import=' + encoded;
  }

  // The complete profile of the signed-in account, or an error.
  async function epicProfile(session, id, signal) {
    const url =
      fnBase +
      '/fortnite/api/game/v2/profile/' +
      encodeURIComponent(session.account_id) +
      '/client/QueryProfile?profileId=' +
      id +
      '&rvn=-1';
    const response = await reach(url, 'Bearer ' + session.access_token, '{}', signal);
    assertRunning(signal);
    const data = response.profileChanges?.find((x) => x.changeType === 'fullProfileUpdate')?.profile;
    if (!data || !data.items || typeof data.items !== 'object' || Array.isArray(data.items))
      throw Error(tr('Incomplete profile.', 'Profilo incompleto.'));
    if (data.profileId !== id || data.accountId !== session.account_id)
      throw Error(
        tr(
          'Epic profile does not match the signed-in account.',
          'Il profilo Epic non corrisponde all’account connesso.',
        ),
      );
    return data;
  }

  async function collect(session, signal) {
    const items = [];
    let createdDay;
    for (const id of ['athena', 'common_core']) {
      assertRunning(signal);
      const data = await epicProfile(session, id, signal);
      if (id === 'athena') {
        createdDay = String(data.created || '').slice(0, 10);
        if (!validDay(createdDay))
          throw Error(
            tr('Invalid Epic profile creation date.', 'Data di creazione del profilo Epic non valida.'),
          );
      }
      items.push(...Object.values(data.items));
    }
    const catalog = await fetchData(
      '/api/items.json',
      { cache: 'no-store', credentials: 'omit' },
      'json',
      signal,
    );
    assertRunning(signal);
    // Both lists only add suggestions, so the import goes on without them.
    async function optional(load) {
      try {
        return await load();
      } catch (error) {
        if (signal.aborted) throw error;
        return null;
      }
    }
    const [response, bundles] = await Promise.all([
      optional(() =>
        reach(cosmeticsURL('v2/cosmetics/br'), undefined, undefined, signal, config.optionalWaitMs),
      ),
      optional(() =>
        fetchData('/api/bundles.json', { cache: 'no-store', credentials: 'omit' }, 'json', signal),
      ),
    ]);
    assertRunning(signal);
    const cosmetics = Array.isArray(response?.data) ? response.data : null,
      listed = object(bundles) ? bundles : null;
    return {
      ...mapped(items, catalog, cosmetics, listed),
      createdDay,
      cosmetics,
      partial: !cosmetics || !listed,
    };
  }

  // Same-origin HTML snapshot, no background tab or shared GM storage.
  async function fresh(lockerId, signal) {
    assertRunning(signal);
    const home = lockerURL(lockerId);
    try {
      const html = await fetchData(
        home,
        { credentials: 'same-origin', cache: 'no-store' },
        'text',
        signal,
        config.snapshotTimeoutMs,
      );
      const doc = new DOMParser().parseFromString(html, 'text/html');
      if (doc.querySelector('#change-privacy')) {
        try {
          return locker(doc);
        } catch {}
      }
    } catch (e) {
      if (signal.aborted || e.status) throw e;
    }
    assertRunning(signal);
    return renderedLocker(lockerId, signal);
  }

  // When the page builds its list dynamically, read a fresh rendered copy.
  async function renderedLocker(lockerId, signal) {
    assertRunning(signal);
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;z-index:-1';
    frame.src = lockerURL(lockerId);
    document.body.append(frame);
    let progress = 0,
      last = Date.now(),
      expected = 0;
    try {
      while (active && Date.now() - last < config.renderIdleTimeoutMs) {
        await pause(120, signal);
        assertRunning(signal);
        const doc = frame.contentDocument;
        if (!doc?.querySelector('#change-privacy')) continue;
        const nodes = doc.querySelectorAll('.locker-items a[href*="cosmetics?id="]');
        const total = Number((doc.querySelector('#js-locker-count')?.textContent || '').replace(/\D/g, ''));
        expected = total;
        if (!progress || nodes.length === total) {
          try {
            return locker(doc);
          } catch {}
        }
        if (nodes.length > progress) {
          progress = nodes.length;
          last = Date.now();
          status.textContent =
            tr('Reading locker… ', 'Caricamento armadietto… ') + progress + ' / ' + (total || '?');
        }
        frame.contentWindow.scrollTo(0, doc.documentElement.scrollHeight);
      }
      const reason =
        expected && progress === expected
          ? tr('Invalid or duplicate IDs. ', 'ID non validi o duplicati. ')
          : tr('Incomplete locker. ', 'Armadietto incompleto. ');
      throw Error(reason + tr('Items read: ', 'Oggetti caricati: ') + progress + ' / ' + (expected || '?'));
    } finally {
      frame.remove();
    }
  }

  function cosmeticsURL(path) {
    return 'https://fortnite-api.com/' + path + '?language=' + lang;
  }

  // `cosmetics` is the main list when collect already downloaded it.
  async function descriptions(ids, details, signal, cosmetics) {
    // No public list names the bundles; skip them or every list would be fetched.
    const wanted = new Set(
        ids
          .map((id) => details.get(id))
          .filter((x) => !x.parts)
          .map((x) => x.key),
      ),
      metadata = new Map();
    for (const path of [
      'v2/cosmetics/br',
      'v2/cosmetics/cars',
      'v2/cosmetics/tracks',
      'v2/cosmetics/instruments',
      'v2/cosmetics/lego/kits',
      'v1/banners',
    ]) {
      assertRunning(signal);
      if (!wanted.size) break;
      try {
        const response =
          cosmetics && path === 'v2/cosmetics/br'
            ? { data: cosmetics }
            : await request(cosmeticsURL(path), undefined, undefined, signal);
        assertRunning(signal);
        if (!Array.isArray(response.data)) continue;
        for (const x of response.data) {
          const k = String(x?.id || '').toLowerCase();
          if (!wanted.has(k)) continue;
          // Banner names are generic ("Banner Icon"); devName tells them apart.
          const name = (path === 'v1/banners' && x.devName) || x.name || x.title;
          if (name) {
            metadata.set(k, {
              name,
              type:
                x.type?.displayValue ||
                x.type?.value ||
                {
                  'v2/cosmetics/tracks': tr('Jam Track', 'Traccia Jam'),
                  'v1/banners': tr('Banner', 'Stendardo'),
                }[path],
            });
            wanted.delete(k);
          }
        }
      } catch (error) {
        if (signal.aborted) throw error;
      }
    }
    return ids
      .map((id) => {
        const { key, prefix, parts } = details.get(id),
          meta = metadata.get(key);
        if (parts)
          return {
            id,
            name:
              key
                .replace(/_?Bundle$/i, '')
                .replace(/_/g, ' ')
                .replace(/([a-z])([A-Z])/g, '$1 $2') || key,
            type: tr('Bundles you may own', 'Bundle che potresti avere'),
            known: false,
            parts,
          };
        return { id, name: meta?.name || key, type: meta?.type || prefix, known: !!meta };
      })
      .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
  }

  function approved(existing, incoming, selected) {
    compare(existing, incoming);
    return merge(
      existing,
      selected.filter((id) => incoming.has(id)),
    );
  }

  // Drops only selected items that Epic lacks; everything else in the latest locker stays.
  function remaining(existing, unowned, selected) {
    compare(existing, new Set());
    const drop = new Set(selected.filter((id) => unowned.has(id)));
    return existing.filter((id) => !drop.has(id)).sort((a, b) => a - b);
  }

  async function confirmImport(ids, lockerId, signal, removed = []) {
    let lastError;
    for (const ms of [1500, 2500, 4500]) {
      await pause(ms, signal);
      try {
        const actual = await fresh(lockerId, signal);
        assertRunning(signal);
        const seen = new Set(actual);
        if (ids.every((n) => seen.has(n)) && !removed.some((n) => seen.has(n))) return actual;
      } catch (error) {
        if (signal.aborted) throw error;
        lastError = error;
      }
    }
    const message = removed.length
      ? tr(
          'Removal not confirmed. Reload your locker before retrying.',
          'Rimozione non confermata. Ricarica l’armadietto prima di riprovare.',
        )
      : tr(
          'Import not confirmed. Your browser may have blocked it. Reload your locker before retrying.',
          'Importazione non confermata. Il browser potrebbe averla bloccata. Ricarica l’armadietto prima di riprovare.',
        );
    throw new Error(
      message + (lastError ? tr(' Last read error: ', ' Ultimo errore: ') + lastError.message : ''),
    );
  }

  // Epic's module IDs are public service identifiers, not installer account data.
  const spriteDeployment = '62a9473a2dca46b29ccf17577fcf42d7';
  const spriteModules = Object.freeze({
    C7S3: '70329e8f-f377-4a73-90cf-76b7ace87a07',
    C7S4: '828c9446-3eb8-497e-a282-d95b92243c14',
    C7MS: '05b7e211-c684-4622-a9e2-10e6ede94d60',
    C8S1: '9cdd0076-97b9-428c-913a-acb19654245e',
  });
  const eosClient =
    'ZWM2ODRiOGM2ODdmNDc5ZmFkZWEzY2IyYWQ4M2Y1YzY6ZTFmMzFjMjExZjI4NDEzMTg2MjYyZDM3YTEzZmM4NGQ=';
  const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

  function spriteError(code = 'S00') {
    return new Error(st('invalid') + ' [' + code + ']');
  }

  function spriteURL(id) {
    return lockerURL(id).replace('/locker?', '/sprites?');
  }

  function spriteLinkId(value) {
    const url = new URL(value, siteBase),
      ids = url.searchParams.getAll('id');
    if (
      url.origin !== siteBase ||
      !/^\/sprites\/?$/.test(url.pathname) ||
      ids.length !== 1 ||
      !/^[1-9]\d*$/.test(ids[0])
    )
      throw spriteError('S01');
    return ids[0];
  }

  function readSpriteId(doc = document) {
    // The navigation always points to the signed-in user's collection. A viewed
    // collection must match it AND expose the owner's editable controls.
    const copy = doc.querySelector('#sprites-copy'),
      own = new Set();
    if (!copy || !doc.querySelector('#sprites-clear') || !doc.querySelector('.sprites-grid'))
      throw new Error(st('own'));
    const id = spriteLinkId(copy.getAttribute('data-url'));
    for (const a of doc.querySelectorAll('header a[href*="/sprites"], .header a[href*="/sprites"]')) {
      try {
        own.add(spriteLinkId(a.getAttribute('href')));
      } catch {}
    }
    if (own.size !== 1 || !own.has(id)) throw new Error(st('own'));
    const current = new URL(location.href),
      ids = current.searchParams.getAll('id');
    if (
      current.origin !== siteBase ||
      !/^\/sprites\/?$/.test(current.pathname) ||
      current.searchParams.has('compare') ||
      ids.length > 1 ||
      (ids.length && ids[0] !== id)
    )
      throw new Error(st('own'));
    return id;
  }

  function spriteSnapshot(doc = document) {
    const id = readSpriteId(doc),
      items = new Map(),
      keys = new Map();
    for (const card of doc.querySelectorAll('.sprites-grid .sprite-card[data-sprite]')) {
      const data = card.dataset,
        n = Number(data.sprite),
        level = Number(data.level),
        stamps = Number(data.stamps || 0);
      const key = String(data.parent || '').toLowerCase() + ':' + String(data.variant || '').toLowerCase();
      const unreleased = data.unreleased === '1';
      const own = card.querySelector('.sprite-owned-checkbox input'),
        master = card.querySelector('.sprite-mastered-checkbox input');
      if (
        !/^[1-9]\d*$/.test(data.sprite || '') ||
        !Number.isSafeInteger(n) ||
        items.has(n) ||
        keys.has(key) ||
        !/^[a-z0-9]+:[a-z0-9]+$/.test(key) ||
        ![-1, 1, 2, 3, 4, 5].includes(level) ||
        !Number.isInteger(stamps) ||
        stamps < 0 ||
        stamps > 3 ||
        (!unreleased && (!own || !master || own.checked !== level >= 1 || master.checked !== (level === 5)))
      )
        throw spriteError('S02');
      const image = card.querySelector('.sprite-art img'),
        src = image?.getAttribute('src') || image?.getAttribute('data-src');
      let img;
      if (src) {
        const url = new URL(src, siteBase);
        if (url.origin === siteBase && url.pathname.startsWith('/img/x/sprites/')) img = url.href;
      }
      const theme =
        String(card.querySelector('.sprite-art')?.className || '').match(
          /(?:^|\s)(sprite-theme-[a-z0-9]+)(?=\s|$)/,
        )?.[1] || '';
      const item = {
        id: n,
        key,
        level,
        stamps,
        unreleased,
        img,
        theme,
        name: card.querySelector('.sprite-name')?.textContent.trim() || '#' + n,
      };
      items.set(n, item);
      keys.set(key, item);
    }
    if (!items.size) throw spriteError('S03');
    return { id, items, keys };
  }

  function spriteCatalog(data, snapshot) {
    if (
      !object(data) ||
      data.status !== 200 ||
      !Array.isArray(data.data) ||
      data.count !== data.data.length ||
      !data.count
    )
      throw spriteError('S04');
    const byBackend = new Map(),
      seen = new Set();
    for (const family of data.data) {
      if (!object(family) || !Array.isArray(family.variants) || !family.variants.length)
        throw spriteError('S05');
      for (const variant of family.variants) {
        const backend = String(variant.mappingId || '').toLowerCase();
        const match = backend.match(/^([a-z0-9]+)_vari(?:ant|ation)_([a-z0-9]+)$/);
        let style = String(variant.variant || '').toLowerCase();
        // LiquidGold is Gold; Jeweled is Fortune. Never merge these two variants.
        const aliases = {
          a: 'base',
          liquidgold: 'gold',
          galactic: 'galaxy',
          loothacker: 'hacker',
          special: 'specialevent',
        };
        style = aliases[style] || style;
        const suffix = match?.[2],
          backendStyle = aliases[suffix] || suffix;
        const key = match ? match[1].replace(/sprite$/, '') + ':' + style : '';
        const item = snapshot.keys.get(key);
        if (!match || style !== backendStyle || !item || byBackend.has(backend) || seen.has(item.id))
          throw spriteError('S06');
        byBackend.set(backend, item.id);
        seen.add(item.id);
      }
    }
    // A truncated page or a catalog/site disagreement must not produce an import.
    if (seen.size !== snapshot.items.size) throw spriteError('S07');
    return byBackend;
  }

  function spriteLevel(xp) {
    if (!Number.isSafeInteger(xp) || xp < 0) throw spriteError('S08');
    // FortExtractableSpriteLevelUpRates / ExtractableSprite.DefaultRates.
    return xp >= 4000 ? 5 : xp >= 2200 ? 4 : xp >= 1000 ? 3 : xp >= 400 ? 2 : 1;
  }

  function spriteInventory(data, account, catalog) {
    if (
      !object(data) ||
      data.accountId !== account ||
      data.deploymentId !== spriteDeployment ||
      data.domain !== 'FN1' ||
      data.workspace !== 'default' ||
      data.linkMode !== 'live' ||
      !Array.isArray(data.inventory)
    )
      throw spriteError('S09');
    const allowed = new Set(Object.values(spriteModules)),
      modules = new Set(),
      incoming = new Map(),
      skipped = new Set(),
      incomplete = new Set();
    for (const module of data.inventory) {
      if (
        !object(module) ||
        !allowed.has(module.moduleId) ||
        modules.has(module.moduleId) ||
        !object(module.counts) ||
        !object(module.entitlementMetadata)
      )
        throw spriteError('S10');
      modules.add(module.moduleId);
      for (const [backend, quantity] of Object.entries(module.counts)) {
        if (!Number.isSafeInteger(quantity) || quantity < 0) throw spriteError('S11');
        if (!quantity || backend.startsWith('Currency_')) continue;
        const id = catalog.get(backend.toLowerCase());
        if (!id) {
          skipped.add(backend);
          continue;
        }
        const raw = module.entitlementMetadata[backend];
        let meta;
        try {
          meta = typeof raw === 'string' ? JSON.parse(raw) : raw;
        } catch {
          throw spriteError();
        }
        // Missing XP/mastery is not evidence that a known value should be reset.
        if (!object(meta) || typeof meta.ml !== 'boolean' || !Number.isSafeInteger(meta.xp) || meta.xp < 0) {
          incomplete.add(backend);
          continue;
        }
        const currentLevel = spriteLevel(meta.xp);
        const stamps = Number.isInteger(meta.bdg) && meta.bdg >= 0 && meta.bdg <= 3 ? meta.bdg : undefined;
        const entry = {
          id,
          xp: meta.xp,
          mastered: meta.ml,
          currentLevel,
          level: meta.ml ? 5 : Math.min(4, currentLevel),
          stamps,
        };
        const previous = incoming.get(id);
        if (previous && JSON.stringify(previous) !== JSON.stringify(entry)) throw spriteError('S12');
        incoming.set(id, entry);
      }
    }
    // Absent modules/entries never cause removals; only verified entries can change.
    if (!incoming.size && (skipped.size || incomplete.size)) throw spriteError('S13');
    return { incoming, skipped, incomplete };
  }

  async function collectSprites(session, snapshot, signal) {
    if (!/^[a-f0-9]{32}$/i.test(session.account_id) || !session.access_token?.startsWith('eg1~'))
      throw spriteError('S14');
    // Public metadata is anonymous and never receives Epic credentials or IDs.
    const data = await reach('https://prod.fn-api.cc/v1/sprites', undefined, undefined, signal);
    assertRunning(signal);
    const catalog = spriteCatalog(data, snapshot);
    const auth = await reach(
      'https://api.epicgames.dev/auth/v1/oauth/token',
      'Basic ' + eosClient,
      new URLSearchParams({
        grant_type: 'external_auth',
        external_auth_type: 'epicgames_access_token',
        external_auth_token: session.access_token,
        deployment_id: spriteDeployment,
        nonce: crypto.randomUUID(),
      }).toString(),
      signal,
    );
    assertRunning(signal);
    const eosSeconds =
      typeof auth.expires_in === 'number'
        ? auth.expires_in
        : typeof auth.expires_in === 'string' && /^\d+$/.test(auth.expires_in)
          ? Number(auth.expires_in)
          : NaN;
    if (
      !auth.access_token ||
      auth.deployment_id !== spriteDeployment ||
      !Array.isArray(auth.features) ||
      !auth.features.includes('MagpieService') ||
      !Number.isSafeInteger(eosSeconds) ||
      eosSeconds <= 0
    )
      throw spriteError('S15');
    const expires =
      Date.now() +
      1000 * Math.min(Number(session.expires_in) || config.sessionFallbackSeconds, eosSeconds) -
      config.sessionSafetyMarginMs;
    const query = new URLSearchParams({
      moduleFilters: Object.values(spriteModules)
        .map((id) => id + ':*')
        .join(','),
      includeMetadata: 'true',
    });
    const url =
      'https://gc.svc.live.fngw.ol.epicgames.com/api/magpie/v2/deployment/' +
      spriteDeployment +
      '/domain/FN1/account/' +
      encodeURIComponent(session.account_id) +
      '/workspace/default/linkMode/live/inventory?' +
      query;
    const inventory = await reach(url, 'Bearer ' + auth.access_token, undefined, signal);
    assertRunning(signal);
    return { ...spriteInventory(inventory, session.account_id, catalog), expires };
  }

  function stampLabel(value) {
    return value === undefined
      ? st('unknown')
      : value === 0
        ? '—'
        : [value & 1 ? sp(13) : '', value & 2 ? sp(14) : ''].filter(Boolean).join(' + ');
  }
  const spritePreviewLabels = {
    en: [
      'New',
      'Improved',
      'Going down',
      'Level',
      'Mastered',
      'Added to your collection',
      'Level goes up',
      'Becomes mastered',
      'New stamp',
      'Level goes down',
      'Not mastered on Epic',
      'Stamp removed',
      ' Skipped, incomplete Epic data: ',
      'First Edition',
      'Victory Royale',
    ],
    it: [
      'Nuovi',
      'Migliorati',
      'Peggiorati',
      'Livello',
      'Maestria',
      'Si aggiunge alla collezione',
      'Sale di livello',
      'Ottiene la maestria',
      'Nuovo timbro',
      'Scende di livello',
      'Senza maestria su Epic',
      'Timbro rimosso',
      ' Saltati, dati Epic incompleti: ',
      'Prima edizione',
      'Vittoria reale',
    ],
    ar: [
      'جديدة',
      'تحسّنت',
      'تراجعت',
      'المستوى',
      'متقنة',
      'تُضاف إلى مجموعتك',
      'يرتفع المستوى',
      'تصبح متقنة',
      'ختم جديد',
      'ينخفض المستوى',
      'غير متقنة على Epic',
      'يُزال الختم',
      ' تم التخطي لنقص بيانات Epic: ',
      'الإصدار الأول',
      'انتصار ملكي',
    ],
    de: [
      'Neu',
      'Verbessert',
      'Verschlechtert',
      'Level',
      'Gemeistert',
      'Kommt in deine Sammlung',
      'Level steigt',
      'Wird gemeistert',
      'Neuer Stempel',
      'Level sinkt',
      'Bei Epic nicht gemeistert',
      'Stempel entfernt',
      ' Übersprungen, unvollständige Epic-Daten: ',
      'Erstausgabe',
      'Epischer Sieg',
    ],
    es: [
      'Nuevos',
      'Mejorados',
      'Empeorados',
      'Nivel',
      'Dominado',
      'Se añade a tu colección',
      'Sube de nivel',
      'Pasa a estar dominado',
      'Sello nuevo',
      'Baja de nivel',
      'No dominado en Epic',
      'Sello eliminado',
      ' Omitidos, datos de Epic incompletos: ',
      'Primera edición',
      'Victoria magistral',
    ],
    'es-419': [
      'Nuevos',
      'Mejorados',
      'Empeorados',
      'Nivel',
      'Dominado',
      'Se agrega a tu colección',
      'Sube de nivel',
      'Pasa a estar dominado',
      'Sello nuevo',
      'Baja de nivel',
      'No dominado en Epic',
      'Sello eliminado',
      ' Omitidos, datos de Epic incompletos: ',
      'Primera edición',
      'Victoria campal',
    ],
    fr: [
      'Nouveaux',
      'Améliorés',
      'En baisse',
      'Niveau',
      'Maîtrisé',
      'S’ajoute à votre collection',
      'Monte de niveau',
      'Devient maîtrisé',
      'Nouveau tampon',
      'Baisse de niveau',
      'Non maîtrisé sur Epic',
      'Tampon retiré',
      ' Ignorés, données Epic incomplètes : ',
      'Première édition',
      'Victoire royale',
    ],
    ja: [
      '新規',
      'アップ',
      'ダウン',
      'レベル',
      'マスター済み',
      'コレクションに追加',
      'レベルアップ',
      'マスター済みになります',
      '新しいスタンプ',
      'レベルダウン',
      'Epicでは未マスター',
      'スタンプを削除',
      ' Epicのデータ不足でスキップ: ',
      '初版',
      'Victory Royale',
    ],
    ko: [
      '신규',
      '상승',
      '하락',
      '레벨',
      '마스터 완료',
      '컬렉션에 추가',
      '레벨 상승',
      '마스터 완료로 변경',
      '새 스탬프',
      '레벨 하락',
      'Epic에서 마스터하지 않음',
      '스탬프 제거',
      ' Epic 데이터가 불완전하여 건너뜀: ',
      '초판',
      '빅토리 로얄',
    ],
    pl: [
      'Nowe',
      'Ulepszone',
      'Pogorszone',
      'Poziom',
      'Okiełznany',
      'Trafi do kolekcji',
      'Poziom rośnie',
      'Zostanie okiełznany',
      'Nowa pieczątka',
      'Poziom spada',
      'Nieokiełznany w Epic',
      'Pieczątka usunięta',
      ' Pominięto, niepełne dane Epic: ',
      'Pierwsza edycja',
      'Królewskie Zwycięstwo',
    ],
    'pt-BR': [
      'Novos',
      'Melhorados',
      'Piorados',
      'Nível',
      'Dominado',
      'Entra na sua coleção',
      'Sobe de nível',
      'Passa a dominado',
      'Novo selo',
      'Desce de nível',
      'Não dominado na Epic',
      'Selo removido',
      ' Ignorados, dados da Epic incompletos: ',
      'Primeira edição',
      'Vitória Royale',
    ],
    ru: [
      'Новые',
      'Улучшены',
      'Ухудшены',
      'Уровень',
      'Освоен',
      'Добавится в коллекцию',
      'Уровень повысится',
      'Станет освоенным',
      'Новый штамп',
      'Уровень понизится',
      'Не освоен в Epic',
      'Штамп удалён',
      ' Пропущено, неполные данные Epic: ',
      'Первое издание',
      'Королевская победа',
    ],
    tr: [
      'Yeni',
      'Gelişen',
      'Düşen',
      'Seviye',
      'Ustalaşıldı',
      'Koleksiyonuna eklenir',
      'Seviye atlar',
      'Ustalaşılmış olur',
      'Yeni damga',
      'Seviyesi düşer',
      'Epic’te ustalaşılmadı',
      'Damga kaldırıldı',
      ' Atlandı, eksik Epic verileri: ',
      'İlk baskı',
      'Azmin Zaferi',
    ],
  };
  const sp = (index) => (spritePreviewLabels[lang] || spritePreviewLabels.en)[index];

  function spritePlan(snapshot, incoming) {
    const rows = [];
    for (const [id, source] of incoming) {
      const before = snapshot.items.get(id);
      if (!before || before.unreleased) continue;
      const patch = {};
      if (before.level !== source.level) patch.level = source.level;
      if (source.stamps !== undefined && before.stamps !== source.stamps) patch.stamps = source.stamps;
      if (!Object.keys(patch).length) continue;
      // Anything Fortnite.GG would lose is grouped apart and starts unselected.
      const lost = before.stamps & ~(patch.stamps ?? before.stamps),
        gained = (patch.stamps ?? 0) & ~before.stamps;
      const down = lost > 0 || (patch.level !== undefined && patch.level < before.level);
      const group = down ? 2 : before.level < 0 ? 0 : 1,
        notes = [];
      if (patch.level !== undefined)
        notes.push(
          sp(
            before.level < 0
              ? 5
              : source.mastered
                ? 7
                : before.level === 5
                  ? 10
                  : patch.level < before.level
                    ? 9
                    : 6,
          ),
        );
      if (gained) notes.push(sp(8));
      if (lost) notes.push(sp(11));
      if (patch.level !== undefined && !source.mastered && source.currentLevel === 5)
        notes.push(st('capped'));
      const lines = [];
      if (Object.hasOwn(patch, 'level')) {
        lines.push(
          'Fortnite.GG: ' + (before.level < 0 ? '—' : before.level) + ' → ' + source.level,
          st('level') + ': ' + source.currentLevel + ' · XP ' + source.xp,
        );
        if ((before.level === 5) !== source.mastered)
          lines.push(
            st('mastery') + ': ' + (before.level === 5 ? '✓' : '—') + ' → ' + (source.mastered ? '✓' : '—'),
          );
        if (!source.mastered && source.currentLevel === 5) lines.push(st('capped'));
      }
      if (Object.hasOwn(patch, 'stamps'))
        lines.push(st('stamps') + ': ' + stampLabel(before.stamps) + ' → ' + stampLabel(source.stamps));
      else if (source.stamps === undefined) lines.push(st('stamps') + ': ' + st('unknown'));
      rows.push({
        id,
        key: before.key,
        name: before.name,
        type: lines.join('\n'),
        img: before.img,
        href: '/sprites/' + id,
        known: !down,
        isSprite: true,
        group,
        notes,
        gained,
        lost,
        theme: before.theme,
        before: { level: before.level, stamps: before.stamps },
        patch,
        source,
      });
    }
    return rows.sort((a, b) => a.group - b.group || a.id - b.id);
  }

  async function freshSprites(id, signal) {
    const html = await fetchData(
      spriteURL(id),
      { credentials: 'same-origin', cache: 'no-store', redirect: 'error' },
      'text',
      signal,
    );
    const snapshot = spriteSnapshot(new DOMParser().parseFromString(html, 'text/html'));
    if (snapshot.id !== id) throw new Error(st('own'));
    return snapshot;
  }

  function spriteWritePending(row, snapshot) {
    const now = snapshot.items.get(row.id);
    if (!now || now.unreleased || now.key !== row.key) throw spriteError('S16');
    const fields = Object.keys(row.patch);
    if (fields.every((key) => now[key] === row.patch[key])) return false;
    // Check only the fields this row will write. Unknown stamps are never sent.
    if (fields.some((key) => now[key] !== row.before[key])) throw new Error(st('conflict'));
    return true;
  }

  async function confirmSprites(rows, id, signal) {
    for (const ms of [500, 1500, 3000]) {
      await pause(ms, signal);
      try {
        const snapshot = await freshSprites(id, signal);
        if (
          rows.every(
            (row) =>
              snapshot.items.get(row.id)?.key === row.key &&
              Object.entries(row.patch).every(([key, value]) => snapshot.items.get(row.id)?.[key] === value),
          )
        )
          return;
      } catch (error) {
        if (signal.aborted) throw error;
      }
    }
    throw new Error(st('failure'));
  }

  async function onceSprites(id, signal) {
    // Never read the open page: its list view detaches every family outside the
    // active filters, so its cards can be incomplete. Downloaded HTML has them all.
    const initial = await freshSprites(id, signal);
    assertRunning(signal);
    status.textContent = tr('Connecting to Epic Games…', 'Connessione a Epic Games…');
    const session = await login(signal, true);
    status.textContent = st('reading');
    let collected;
    try {
      assertRunning(signal);
      collected = await collectSprites(session, initial, signal);
    } finally {
      endSession(session.access_token);
    }
    const { incoming, skipped, incomplete, expires } = collected;
    const current = await freshSprites(id, signal);
    // Validate catalog structure again before showing a preview.
    if (
      initial.items.size !== current.items.size ||
      [...initial.items].some(([n, v]) => current.items.get(n)?.key !== v.key)
    )
      throw spriteError('S17');
    const rows = spritePlan(current, incoming);
    if (!rows.length) {
      status.textContent = st('none');
      return;
    }
    title.textContent = st('title');
    status.textContent =
      tr('Epic account: ', 'Account Epic: ') +
      (session.displayName || session.account_id) +
      ' · Fortnite.GG Sprites #' +
      id +
      '. ' +
      st('policy') +
      (skipped.size
        ? tr(' Unmatched IDs skipped: ', ' ID non riconosciuti saltati: ') + skipped.size + '.'
        : '') +
      (incomplete.size ? sp(12) + incomplete.size + '.' : '');
    const selected = new Set(await preview(rows, expires, signal));
    assertRunning(signal);
    if (Date.now() >= expires)
      throw new Error(
        tr('Session expired. Start a new import.', 'Sessione scaduta. Avvia una nuova importazione.'),
      );
    const approved = rows.filter((row) => selected.has(row.id));
    if (!approved.length) return;
    // Preflight every selected field before the first write, then reread per row.
    const latest = await freshSprites(id, signal);
    const pending = approved.filter((row) => spriteWritePending(row, latest));
    let written = 0;
    try {
      for (const [index, row] of pending.entries()) {
        let changed = false;
        for (const [field, value] of Object.entries(row.patch)) {
          assertRunning(signal);
          const now = await freshSprites(id, signal);
          const change = { ...row, patch: { [field]: value } };
          if (!spriteWritePending(change, now)) continue;
          // Epic's session is no longer needed here: stopping on its expiry would
          // only leave a partial import.
          if (readSpriteId() !== id) throw new Error(st('own'));
          // Match native requests: one field per POST, never an undocumented bulk
          // payload. No POST retries: a timeout may mean it was already saved.
          committed = true;
          close.disabled = true;
          reloadReady = true;
          status.textContent = st('saving') + (index + 1) + ' / ' + pending.length;
          meter.hidden = false;
          fill.style.cssText = '--p:' + index / pending.length;
          const body = new URLSearchParams({ sprite: String(row.id), [field]: value }).toString();
          await fetchData(
            '/sprites',
            {
              method: 'POST',
              credentials: 'same-origin',
              redirect: 'error',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
              body,
            },
            'text',
            signal,
          );
          // Count the row at its first saved field so a later failure reports it.
          if (!changed) {
            changed = true;
            written++;
          }
        }
      }
      fill.style.cssText = '--p:1';
      await confirmSprites(approved, id, signal);
      title.textContent = st('title');
      status.textContent = st('success') + written + '.';
    } catch (error) {
      if (!committed) throw error;
      throw new Error(st('failure') + ' ' + st('success') + written + '. ' + error.message);
    }
  }

  // Inherit the live Fortnite.GG button, font faces and theme variables.
  // The dialog is isolated so the site's item handlers never toggle the locker.
  function el(tag, text = '', cls = '') {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = text;
    if (tag === 'button') node.type = 'button';
    return node;
  }

  // The entry can be any element, so it is found by its text rather than its markup.
  function notificationItems() {
    const only = (node) => /^[\W\d]*notifications?[\W\d]*$/i.test(node.textContent || ''),
      walker = document.createTreeWalker(document.body, 4),
      items = new Set();
    while (walker.nextNode()) {
      let item = walker.currentNode.parentElement;
      if (!/notification/i.test(walker.currentNode.data) || !only(item)) continue;
      if (item.closest('h1, h2, h3, script, style, option, label')) continue;
      // Take the whole menu row, but never its list or a neighbouring link.
      for (let row = item.parentElement; row && only(row); row = row.parentElement) {
        if (/^(UL|OL|NAV|HEADER|BODY)$/.test(row.tagName)) break;
        if (row.querySelectorAll('a, button').length > 1) break;
        item = row;
      }
      items.add(item);
    }
    return [...items];
  }

  // Used when there is no Notifications entry. A page can have several menus, such
  // as a desktop and a mobile one.
  function menuLinks() {
    const links = [
        ...document.querySelectorAll(
          [
            'nav',
            'header',
            '[role=navigation]',
            '[class*=nav i]',
            '[class*=menu i]',
            '[id*=nav i]',
            '[id*=menu i]',
          ]
            .map((area) => area + ' a[href]')
            .join(),
        ),
      ],
      leadsTo = (path, plain) =>
        links.filter((link) => {
          // "#" links resolve to the current page, which may be the locker itself.
          if (link.getAttribute('href').startsWith('#')) return false;
          try {
            const url = new URL(link.href, siteBase);
            return (
              url.origin === siteBase && url.pathname.replace(/\/$/, '') === path && !(plain && url.search)
            );
          } catch {
            return false;
          }
        });
    // Links with parameters are usually part of the page rather than the menu.
    const found = [leadsTo('/locker', true), leadsTo('/locker'), leadsTo('/shop', true)].find(
      (x) => x.length,
    );
    return (found || []).map((link) => {
      const row = link.closest('li');
      return row && row.querySelectorAll('a, button').length === 1 ? row : link;
    });
  }

  // Copies a menu row, so the new one follows the site's style.
  function addMenuEntry(item, label, open) {
    const copy = item.cloneNode(true),
      entry = copy.querySelector('a, button') || copy;
    for (const node of [copy, ...copy.querySelectorAll('*')]) {
      node.classList.remove('active', 'current', 'selected');
      for (const name of node.getAttributeNames())
        if (/^(id|aria-current|on.*|data-.*)$/.test(name)) node.removeAttribute(name);
    }
    // The copied icon would be the original entry's.
    for (const icon of copy.querySelectorAll('svg, img, picture')) icon.remove();
    const texts = [],
      walk = (node) => {
        for (const child of node.childNodes)
          if (child.nodeType === 3) texts.push(child);
          else walk(child);
      };
    walk(entry);
    const text = texts.find((x) => /\p{L}/u.test(x.data));
    if (text) {
      for (const x of texts) {
        x.data = '';
        // Drop leftovers such as an unread counter.
        const parent = x.parentNode;
        if (x !== text && parent !== entry && !parent.contains(text)) parent.remove();
      }
      text.data = label;
    } else entry.textContent = label;
    if (entry.hasAttribute('href')) entry.setAttribute('href', '#');
    for (const name of ['target', 'title', 'aria-label']) entry.removeAttribute(name);
    copy.addEventListener('click', (e) => {
      e.preventDefault();
      // The site may handle clicks by class name, which the copy shares.
      e.stopPropagation();
      open(e);
    });
    item.after(copy);
    return copy;
  }

  const statsEntries = new Map();
  function placeStatistics() {
    const inbox = notificationItems(),
      connected = [...statsEntries.values()].some((copy) => copy.isConnected),
      items = inbox.length ? inbox : connected ? [] : menuLinks();
    for (const [item, copy] of statsEntries)
      if (!copy.isConnected || (inbox.length && !inbox.includes(item))) {
        copy.remove();
        statsEntries.delete(item);
      }
    for (const item of items)
      if (!statsEntries.has(item))
        statsEntries.set(
          item,
          addMenuEntry(item, tr('Statistics', 'Statistiche'), (e) => launch(e, true)),
        );
    if (statsEntries.size) statsLauncher?.remove();
  }

  const launcher = el('button', tr('Import', 'Importa'), 'button');
  // Removed once a menu is found; otherwise it keeps statistics reachable.
  const statsLauncher = isLocker ? el('button', tr('Statistics', 'Statistiche'), 'button') : null;
  const reorder = document.querySelector(isSprites ? '#sprites-save-image' : 'a[href*="custom-sort"]');
  // Epic Games mark via Simple Icons v14 (https://simpleicons.org/).
  const ns = 'http://www.w3.org/2000/svg';
  const logo = document.createElementNS(ns, 'svg'),
    mark = document.createElementNS(ns, 'path');
  logo.setAttribute('viewBox', '0 0 24 24');
  logo.setAttribute('aria-hidden', 'true');
  logo.setAttribute('width', '19');
  logo.setAttribute('height', '19');
  logo.style.cssText =
    'position:absolute;inset-inline-start:0;top:50%;transform:translateY(-50%);pointer-events:none';
  mark.setAttribute('fill', 'currentColor');
  mark.setAttribute(
    'd',
    'M3.537 0C2.165 0 1.66.506 1.66 1.879V18.44a4.262 4.262 0 00.02.433c.031.3.037.59.316.92.027.033.311.245.311.245.153.075.258.13.43.2l8.335 3.491c.433.199.614.276.928.27h.002c.314.006.495-.071.928-.27l8.335-3.492c.172-.07.277-.124.43-.2 0 0 .284-.211.311-.243.28-.33.285-.621.316-.92a4.261 4.261 0 00.02-.434V1.879c0-1.373-.506-1.88-1.878-1.88zm13.366 3.11h.68c1.138 0 1.688.553 1.688 1.696v1.88h-1.374v-1.8c0-.369-.17-.54-.523-.54h-.235c-.367 0-.537.17-.537.539v5.81c0 .369.17.54.537.54h.262c.353 0 .523-.171.523-.54V8.619h1.373v2.143c0 1.144-.562 1.71-1.7 1.71h-.694c-1.138 0-1.7-.566-1.7-1.71V4.82c0-1.144.562-1.709 1.7-1.709zm-12.186.08h3.114v1.274H6.117v2.603h1.648v1.275H6.117v2.774h1.74v1.275h-3.14zm3.816 0h2.198c1.138 0 1.7.564 1.7 1.708v2.445c0 1.144-.562 1.71-1.7 1.71h-.799v3.338h-1.4zm4.53 0h1.4v9.201h-1.4zm-3.13 1.235v3.392h.575c.354 0 .523-.171.523-.54V4.965c0-.368-.17-.54-.523-.54zm-3.74 10.147a1.708 1.708 0 01.591.108 1.745 1.745 0 01.49.299l-.452.546a1.247 1.247 0 00-.308-.195.91.91 0 00-.363-.068.658.658 0 00-.28.06.703.703 0 00-.224.163.783.783 0 00-.151.243.799.799 0 00-.056.299v.008a.852.852 0 00.056.31.7.7 0 00.157.245.736.736 0 00.238.16.774.774 0 00.303.058.79.79 0 00.445-.116v-.339h-.548v-.565H7.37v1.255a2.019 2.019 0 01-.524.307 1.789 1.789 0 01-.683.123 1.642 1.642 0 01-.602-.107 1.46 1.46 0 01-.478-.3 1.371 1.371 0 01-.318-.455 1.438 1.438 0 01-.115-.58v-.008a1.426 1.426 0 01.113-.57 1.449 1.449 0 01.312-.46 1.418 1.418 0 01.474-.309 1.58 1.58 0 01.598-.111 1.708 1.708 0 01.045 0zm11.963.008a2.006 2.006 0 01.612.094 1.61 1.61 0 01.507.277l-.386.546a1.562 1.562 0 00-.39-.205 1.178 1.178 0 00-.388-.07.347.347 0 00-.208.052.154.154 0 00-.07.127v.008a.158.158 0 00.022.084.198.198 0 00.076.066.831.831 0 00.147.06c.062.02.14.04.236.061a3.389 3.389 0 01.43.122 1.292 1.292 0 01.328.17.678.678 0 01.207.24.739.739 0 01.071.337v.008a.865.865 0 01-.081.382.82.82 0 01-.229.285 1.032 1.032 0 01-.353.18 1.606 1.606 0 01-.46.061 2.16 2.16 0 01-.71-.116 1.718 1.718 0 01-.593-.346l.43-.514c.277.223.578.335.9.335a.457.457 0 00.236-.05.157.157 0 00.082-.142v-.008a.15.15 0 00-.02-.077.204.204 0 00-.073-.066.753.753 0 00-.143-.062 2.45 2.45 0 00-.233-.062 5.036 5.036 0 01-.413-.113 1.26 1.26 0 01-.331-.16.72.72 0 01-.222-.243.73.73 0 01-.082-.36v-.008a.863.863 0 01.074-.359.794.794 0 01.214-.283 1.007 1.007 0 01.34-.185 1.423 1.423 0 01.448-.066 2.006 2.006 0 01.025 0zm-9.358.025h.742l1.183 2.81h-.825l-.203-.499H8.623l-.198.498h-.81zm2.197.02h.814l.663 1.08.663-1.08h.814v2.79h-.766v-1.602l-.711 1.091h-.016l-.707-1.083v1.593h-.754zm3.469 0h2.235v.658h-1.473v.422h1.334v.61h-1.334v.442h1.493v.658h-2.255zm-5.3.897l-.315.793h.624zm-1.145 5.19h8.014l-4.09 1.348z',
  );
  const launcherLabel = el('span', launcher.textContent);
  launcher.textContent = '';
  launcherLabel.style.cssText = 'position:relative;display:inline-block;padding-inline-start:25px';
  logo.append(mark);
  launcherLabel.prepend(logo);
  launcher.append(launcherLabel);
  launcher.style.cssText = 'margin:5px';
  if (statsLauncher) statsLauncher.style.cssText = 'margin:5px';

  function alignLauncher() {
    if (!reorder || typeof getComputedStyle !== 'function') return;
    const native = getComputedStyle(reorder);
    for (const name of [
      'display',
      'box-sizing',
      'height',
      'min-height',
      'line-height',
      'font-family',
      'font-size',
      'font-weight',
      'font-style',
      'letter-spacing',
      'padding-top',
      'padding-right',
      'padding-bottom',
      'padding-left',
      'margin-top',
      'margin-right',
      'margin-bottom',
      'margin-left',
      'vertical-align',
      'align-items',
      'justify-content',
      'border-top-width',
      'border-right-width',
      'border-bottom-width',
      'border-left-width',
      'border-top-style',
      'border-right-style',
      'border-bottom-style',
      'border-left-style',
    ]) {
      launcher.style.setProperty(name, native.getPropertyValue(name));
      statsLauncher?.style.setProperty(name, native.getPropertyValue(name));
    }
  }
  alignLauncher();
  if (reorder) {
    window.addEventListener('resize', alignLauncher);
    if (typeof ResizeObserver === 'function') new ResizeObserver(alignLauncher).observe(reorder);
  }
  launcher.title = isSprites ? st('title') : tr('Import from Epic Games', 'Importa da Epic Games');
  if (!isLocker && !isSprites) launcher.hidden = true;
  else if (reorder) reorder.after(launcher);
  else (document.querySelector('.wishlist-card') || document.body).prepend(launcher);
  if (statsLauncher) launcher.after(statsLauncher);
  const host = el('div'),
    root = host.attachShadow({ mode: 'closed' }),
    style = el('style');
  // Both dialogs share this one style. They reuse Fortnite.GG's own stylesheets
  // and class names, so cards, chips, stamps and buttons follow the site. These
  // rules only lay out the dialog and keep it usable if a stylesheet fails to load.
  style.textContent = `
dialog{--green:#6ee959;--spring:cubic-bezier(.34,1.56,.64,1);--ease:cubic-bezier(.2,.85,.2,1);--sprite-scale:1;
 width:min(440px,100% - 24px);max-width:none;max-height:min(860px,100dvh - 40px);margin:auto;padding:0;border:0;
 background:#24262b;color:#fff;border-radius:16px;box-shadow:0 0 0 1px rgba(255,255,255,.1),0 40px 100px -20px rgba(0,0,0,.85);
 font:16px/1.4 fn-normal,Helvetica,Arial,sans-serif;color-scheme:dark;overflow:hidden}
dialog[open]{display:flex;flex-direction:column}
dialog.wide{width:min(720px,100% - 24px)}
dialog::backdrop{background:rgba(0,0,0,.6)}
header{display:flex;align-items:center;gap:12px;padding:20px 20px 0}
h2{flex:1;margin:0;font:22px/1 fn,sans-serif;text-transform:uppercase;text-shadow:none}
p{margin:0;padding:10px 20px 16px;color:#b9bbbe;font-size:14.5px;overflow-wrap:anywhere}
.sprites-meter-bar{flex:none;margin:0 20px 20px;--c:var(--fngg-yellow)}
.groups{flex:1;min-height:0;padding:0 20px 20px;overflow:auto;scrollbar-color:#aaa transparent;scrollbar-width:thin}
.group{display:flex;align-items:center;gap:10px;margin:18px 0 10px}
.group:first-child{margin-top:0}
.group h3{flex:1;margin:0;font:18px/1 fn,sans-serif;text-transform:uppercase}
.group h3 span{color:#8e9297}
.group.down h3{color:#ffb199}
.sprite-chip{flex:none;border:0}
.sprites-grid{display:grid}
.sprite-card{cursor:pointer}
.sprites-grid.list-view{grid-template-columns:minmax(0,1fr);gap:8px;overflow:visible}
.list-view .sprite-card{align-items:center;padding-inline-end:14px;min-height:72px}
.sprites-grid .sprite-card:has(.pick:checked)::after{display:block;opacity:1;--ring:var(--fngg-yellow)}
.sprites-grid .sprite-card:has(.pick:focus-visible)::after{display:block;opacity:1;--ring:#fff}
.sprites-grid.items{grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px}
.items .sprite-card{contain-intrinsic-size:auto 190px}
.items .sprite-art{width:auto;aspect-ratio:4/5;padding:0;overflow:hidden;background:rgba(255,255,255,.05)}
.items .sprite-art img,.items .sprite-card:hover .sprite-art img{width:100%;height:100%;object-fit:cover;filter:none}
.items .sprite-card:hover .sprite-art img{transform:scale(1.05)}
.items .sprite-body{gap:3px;padding:9px 10px 8px}
.items .sprite-name{font-size:14px;line-height:1.2;white-space:normal;overflow-wrap:anywhere}
.items .pick{position:absolute;top:8px;inset-inline-end:8px;z-index:4}
.items .pick:not(:checked){background:rgba(0,0,0,.55)}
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
.periods{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}
.periods [aria-pressed=true]{background:var(--fngg-yellow);color:#111}
.figures{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.figure{padding:12px 10px;border-radius:12px;background:rgba(0,0,0,.25)}
.figure b{display:block;font-size:clamp(15px,4.6vw,20px);line-height:1.3;overflow-wrap:anywhere}
.figure span{display:block;margin-top:3px;color:#b9bbbe;font-size:13px;line-height:1.2;overflow-wrap:anywhere;hyphens:auto}
.mode{margin-bottom:8px;border-radius:12px;background:rgba(0,0,0,.25);font-size:15px}
.mode .line{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:11px 14px}
.mode summary{cursor:pointer;list-style:none}
.mode summary::-webkit-details-marker{display:none}
.mode .line span{min-width:0;overflow-wrap:anywhere}
.mode .line small{flex:none;max-width:50%;color:#b9bbbe;font-size:13.5px;text-align:end}
.mode .figures{padding:0 8px 8px}
.more{margin-top:8px}
footer .removes{background:#ff6b57;color:#111}
.unowned{display:flex;flex:none;align-items:center;gap:12px;margin:0 20px 16px;padding:10px 10px 10px 16px;border-radius:12px;background:rgba(0,0,0,.25);font-size:14.5px}
.unowned span{flex:1}
footer .button,footer .button-grey{min-width:110px;font-size:17px;line-height:25px}
footer button:disabled{opacity:.45;cursor:default}
footer button:focus-visible{outline:3px solid #fff;outline-offset:2px}
[hidden]{display:none!important}
@media(max-width:520px){
 .result{flex-direction:column;align-items:flex-end;gap:3px;margin-inline-end:10px;padding:8px 0}
 .result .becomes,.result .crown{display:none}
 .sprite-art{width:66px}.list-view .sprite-card{padding-inline-end:10px}
 .sprites-grid.items{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}
 footer span{display:none}
}
`;
  const dialog = el('dialog'),
    header = el('header'),
    title = el('h2', tr('Import from Epic Games', 'Importa da Epic Games')),
    status = el('p'),
    grid = el('div', '', 'groups'),
    footer = el('footer'),
    close = el('button', tr('Cancel', 'Annulla'), 'button-grey'),
    ok = el('button', '', 'button'),
    toggle = el('button', '', 'sprite-chip'),
    count = el('span'),
    meter = el('div', '', 'sprites-meter-bar'),
    fill = el('i'),
    unownedRow = el('div', '', 'unowned');
  dialog.setAttribute('lang', lang);
  dialog.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  status.setAttribute('role', 'status');
  dialog.setAttribute('aria-label', tr('Import from Epic Games', 'Importa da Epic Games'));
  header.append(title, toggle);
  meter.append(fill);
  footer.append(count, close, ok);
  // Reuse the page's own link when it has one: that exact version is cached.
  // sprites.css holds the card style and is not linked on locker pages.
  const sheets = ['global', 'sprites'].map((name) => {
    const sheet = el('link'),
      used = [...document.querySelectorAll('link[rel="stylesheet"]')]
        .map((link) => new URL(link.href, siteBase))
        .find((url) => url.origin === siteBase && url.pathname === '/css/' + name + '.css');
    sheet.rel = 'stylesheet';
    sheet.href = used ? used.href : siteBase + '/css/' + name + '.css';
    return sheet;
  });
  dialog.append(header, status, meter, unownedRow, grid, footer);
  root.append(...sheets, style, dialog);
  let attached = false;
  // Attaching loads the stylesheets, so other pages wait until the dialog is needed.
  function attach() {
    if (!attached) document.body.append(host);
    attached = true;
  }
  if (isLocker || isSprites) attach();
  let committed = false,
    reloadReady = false,
    goBack = null;
  clearList();

  function clearList() {
    toggle.hidden = grid.hidden = ok.hidden = meter.hidden = unownedRow.hidden = true;
    count.textContent = '';
    grid.replaceChildren();
    unownedRow.replaceChildren();
    dialog.classList.remove('wide');
    ok.className = 'button';
    ok.onclick = toggle.onclick = goBack = null;
  }

  function dismiss() {
    if (committed) return;
    active = false;
    runController?.abort();
    dialog.close();
  }
  close.onclick = () => {
    if (reloadReady) location.reload();
    else if (goBack) goBack();
    else dismiss();
  };
  dialog.oncancel = (e) => {
    e.preventDefault();
    dismiss();
  };

  // Resolves to the confirmed IDs, or to null when the user switches between the
  // new items and the unowned ones. `chosen` outlives the switch.
  function preview(rows, expires, signal, options = {}) {
    const { removing = false, locked = false, unowned = 0 } = options;
    return new Promise((resolve) => {
      if (signal.aborted) {
        resolve([]);
        return;
      }
      if (rows.length) dialog.classList.add('wide');
      grid.hidden = ok.hidden = !rows.length;
      // One button for everything would sweep Sprite decreases in.
      toggle.hidden = isSprites || !rows.length;
      const chosen = options.chosen || new Set(rows.filter((r) => r.known).map((r) => r.id)),
        groups = [];
      function update() {
        ok.textContent =
          (removing ? tr('Remove (', 'Rimuovi (') : tr('Import (', 'Importa (')) + chosen.size + ')';
        ok.disabled = locked || !chosen.size;
        toggle.textContent =
          chosen.size === rows.length
            ? tr('Deselect all', 'Deseleziona tutti')
            : tr('Select all', 'Seleziona tutti');
        count.textContent = rows.length
          ? tr('Selected: ', 'Selezionati: ') + chosen.size + ' / ' + rows.length
          : '';
        for (const g of groups)
          g.button.textContent = g.items.every(([, id]) => chosen.has(id))
            ? tr('Deselect all', 'Deseleziona tutti')
            : tr('Select all', 'Seleziona tutti');
      }
      function setAll(items, all) {
        for (const [check, id] of items) {
          check.checked = all;
          if (all) chosen.add(id);
          else chosen.delete(id);
        }
        update();
      }
      function group(key, label, cls, listClass) {
        let g = groups.find((x) => x.key === key);
        if (g) return g;
        const head = el('div', '', cls),
          name = el('h3', label + ' ');
        g = {
          key,
          items: [],
          total: el('span'),
          list: el('div', '', 'sprites-grid ' + listClass),
          button: el('button', '', 'sprite-chip'),
        };
        g.button.onclick = () => setAll(g.items, !g.items.every(([, id]) => chosen.has(id)));
        name.append(g.total);
        head.append(name, g.button);
        grid.append(head, g.list);
        groups.push(g);
        return g;
      }
      // The selectable card shared by cosmetics and Sprites.
      function card(g, r, img, href, note, cls, art, ...extra) {
        const node = el('label', '', 'sprite-card' + cls),
          picture = el('div', '', 'sprite-art ' + art),
          body = el('div', '', 'sprite-body'),
          name = el('a', r.name, 'sprite-name'),
          check = el('input', '', 'checkbox-v2 pick');
        check.type = 'checkbox';
        check.checked = chosen.has(r.id);
        check.setAttribute('aria-label', r.name);
        check.onchange = () => {
          if (check.checked) chosen.add(r.id);
          else chosen.delete(r.id);
          update();
        };
        g.items.push([check, r.id]);
        g.total.textContent = String(g.items.length);
        if (img) {
          const icon = el('img');
          icon.loading = 'lazy';
          icon.alt = '';
          icon.onerror = () => {
            icon.hidden = true;
          };
          icon.src = img;
          picture.append(icon);
        }
        name.href = href;
        name.target = '_blank';
        name.rel = 'noopener noreferrer';
        body.append(name);
        if (note) body.append(el('div', note, 'note'));
        node.append(picture, body, ...extra, check);
        g.list.append(node);
        return node;
      }
      function itemCard(r) {
        const g = r.parts
          ? group('bundle', r.type, 'group', 'items')
          : r.known
            ? group('type:' + r.type, r.type, 'group', 'items')
            : group('unknown', tr('ID only', 'Solo ID'), 'group', 'items');
        card(
          g,
          r,
          '/img/items/' + r.id + '/icon.jpg',
          '/cosmetics?id=' + r.id,
          r.parts
            ? tr('Items owned: ', 'Oggetti posseduti: ') + r.parts
            : r.known
              ? ''
              : r.type + ' · #' + r.id,
          '',
          '',
        ).title = r.name + ' · ' + r.type + ' · #' + r.id;
      }
      function spriteCard(r) {
        const down = r.group === 2,
          g = group(r.group, sp(r.group), down ? 'group down' : 'group', 'list-view'),
          result = el('div', '', 'result');
        if (r.patch.level !== undefined) {
          const text = (level) => (level === 5 ? sp(4) : sp(3) + ' ' + level);
          if (r.before.level > 0)
            result.append(el('span', text(r.before.level), 'old'), el('span', '→', 'becomes'));
          if (r.patch.level === 5) result.append(el('span', '', 'crown'));
          result.append(el('span', text(r.patch.level), r.patch.level === 5 ? 'new mastered' : 'new'));
        }
        for (const bit of [1, 2])
          if ((r.gained | r.lost) & bit) {
            const stamp = el('span', '', 'sprite-stamp sprite-stamp-' + bit + (r.lost & bit ? ' lost' : ''));
            stamp.setAttribute('role', 'img');
            stamp.setAttribute('aria-label', (r.lost & bit ? '− ' : '+ ') + stampLabel(bit));
            stamp.title = stampLabel(bit);
            result.append(stamp);
          }
        // Exact Epic level, XP and before/after values stay one hover away.
        card(g, r, r.img, r.href, r.notes.join(' · '), down ? ' down-row' : '', r.theme || '', result).title =
          r.type;
      }
      // Items without a name, then possible bundles, come last in their own groups.
      if (isSprites) rows.forEach(spriteCard);
      else
        for (const rank of [0, 1, 2])
          rows.filter((r) => (r.parts ? 2 : r.known ? 0 : 1) === rank).forEach(itemCard);
      let settled = false;
      function finish(ids) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal.removeEventListener('abort', onAbort);
        clearList();
        close.textContent = tr('Cancel', 'Annulla');
        resolve(ids);
      }
      if (removing) {
        ok.className = 'button removes';
        close.textContent = tr('Back', 'Indietro');
        goBack = () => finish(null);
      } else if (!rows.length) close.textContent = tr('Close', 'Chiudi');
      if (unowned) {
        const show = el('button', tr('Show', 'Mostra'), 'sprite-chip');
        show.onclick = () => finish(null);
        unownedRow.append(el('span', tr('Not owned on Epic: ', 'Non posseduti su Epic: ') + unowned), show);
        unownedRow.hidden = false;
      }
      const onAbort = () => finish([]);
      const timer = setTimeout(() => finish([]), Math.max(1, expires - Date.now()));
      signal.addEventListener('abort', onAbort, { once: true });
      toggle.onclick = () =>
        setAll(
          groups.flatMap((g) => g.items),
          chosen.size !== rows.length,
        );
      ok.onclick = (e) => {
        if (e.isTrusted && active && !locked && chosen.size) finish(Date.now() < expires ? [...chosen] : []);
      };
      update();
    });
  }

  async function once(lockerId, signal) {
    status.textContent = tr('Checking locker…', 'Controllo l’armadietto…');
    if (readLockerId() !== lockerId)
      throw Error(
        tr('Locker changed. Reload and try again.', 'L’armadietto è cambiato. Ricarica e riprova.'),
      );
    assertRunning(signal);
    status.textContent = tr('Connecting to Epic Games…', 'Connessione a Epic Games…');
    const session = await login(signal);
    const expires =
      Date.now() +
      1000 * (Number(session.expires_in) || config.sessionFallbackSeconds) -
      config.sessionSafetyMarginMs;
    status.textContent = tr('Comparing items with Fortnite.GG…', 'Confronto gli oggetti con Fortnite.GG…');
    let collected;
    try {
      assertRunning(signal);
      collected = await collect(session, signal);
    } finally {
      endSession(session.access_token);
    }
    const { result, skipped, details, createdDay, cosmetics, partial, unowned = new Map() } = collected;
    assertRunning(signal);
    const current = await fresh(lockerId, signal);
    assertRunning(signal);
    const ids = compare(current, result),
      extra = current.filter((id) => unowned.has(id));
    const note =
      (skipped.size
        ? tr(' Unmatched IDs skipped: ', ' ID non riconosciuti saltati: ') + skipped.size + '.'
        : '') +
      (partial
        ? tr(
            ' Bundles or built-in emotes could not be checked.',
            ' Non è stato possibile controllare bundle o emote integrate.',
          )
        : '');
    if (!ids.length && !extra.length) {
      status.textContent = tr('No new items found.', 'Nessun nuovo oggetto trovato.') + note;
      return;
    }
    status.textContent = tr('Loading item names and types…', 'Caricamento di nomi e categorie…');
    const rows = ids.length ? await descriptions(ids, details, signal, cosmetics) : [];
    assertRunning(signal);
    const extraRows = extra.length ? await descriptions(extra, unowned, signal, cosmetics) : [];
    assertRunning(signal);
    const account =
        tr('Epic account: ', 'Account Epic: ') +
        (session.displayName || session.account_id) +
        tr(' · Fortnite.GG locker #', ' · Armadietto Fortnite.GG #') +
        lockerId +
        '. ',
      additions = new Set(rows.filter((r) => r.known).map((r) => r.id)),
      // Removals always start unselected: signing in to the wrong Epic account
      // would otherwise offer to empty the locker.
      removals = new Set(),
      // An unrecognized Epic item could be one of the items that look unowned.
      locked = skipped.size > 0;
    let removing = false,
      selected = null;
    while (!selected) {
      if (removing) {
        title.textContent = tr('Not owned on Epic: ', 'Non posseduti su Epic: ') + extra.length;
        status.textContent =
          account +
          tr(
            'These items are in your Fortnite.GG locker, but not on Epic.',
            'Questi oggetti sono nel tuo armadietto su Fortnite.GG, ma non su Epic.',
          ) +
          (locked
            ? tr(
                ' Removal is off because some Epic items were not recognized.',
                ' La rimozione è disattivata perché alcuni oggetti Epic non sono stati riconosciuti.',
              )
            : '');
        selected = await preview(extraRows, expires, signal, { removing, locked, chosen: removals });
      } else {
        title.textContent = ids.length
          ? tr('New items: ', 'Nuovi oggetti: ') + ids.length
          : tr('Import from Epic Games', 'Importa da Epic Games');
        status.textContent =
          account +
          (ids.length
            ? tr('Select items to add.', 'Scegli gli oggetti da aggiungere.')
            : tr('No new items found.', 'Nessun nuovo oggetto trovato.')) +
          note;
        selected = await preview(rows, expires, signal, { unowned: extra.length, chosen: additions });
      }
      assertRunning(signal);
      if (!selected) removing = !removing;
    }
    if (!selected.length)
      throw Error(
        tr('Session expired. Start a new import.', 'Sessione scaduta. Avvia una nuova importazione.'),
      );
    status.textContent = tr('Checking the latest locker…', 'Ricontrollo l’armadietto…');
    const latest = await fresh(lockerId, signal);
    assertRunning(signal);
    const next = removing ? remaining(latest, unowned, selected) : approved(latest, result, selected);
    if (Date.now() >= expires)
      throw Error(
        tr('Session expired. Start a new import.', 'Sessione scaduta. Avvia una nuova importazione.'),
      );
    if (next.length === latest.length) {
      status.textContent = removing
        ? tr(
            'Selected items are no longer in your locker.',
            'Gli oggetti selezionati non sono più nel tuo armadietto.',
          )
        : tr(
            'Selected items are already in your locker.',
            'Gli oggetti selezionati sono già nel tuo armadietto.',
          );
      return;
    }
    status.textContent = tr('Preparing import link…', 'Preparazione del link di importazione…');
    const url = importLink(next, createdDay, lockerId);
    assertRunning(signal);
    if (Date.now() >= expires)
      throw Error(
        tr('Session expired. Start a new import.', 'Sessione scaduta. Avvia una nuova importazione.'),
      );
    committed = true;
    close.disabled = true;
    title.textContent = removing
      ? tr('Removing', 'Rimozione in corso')
      : tr('Importing', 'Importazione in corso');
    status.textContent = tr('Waiting for Fortnite.GG to confirm…', 'Attendo la conferma da Fortnite.GG…');
    // Submit exactly once. Only the read-only confirmation may be retried.
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText =
      'position:fixed;left:-2000px;top:0;width:1024px;height:720px;opacity:0;pointer-events:none;border:0';
    frame.referrerPolicy = 'no-referrer';
    let actual;
    try {
      frame.src = url;
      document.body.append(frame);
      actual = await confirmImport(next, lockerId, signal, removing ? selected : []);
    } finally {
      frame.remove();
    }

    title.textContent = tr('Locker updated', 'Armadietto aggiornato');
    status.textContent =
      (removing ? tr('Items removed: ', 'Oggetti rimossi: ') : tr('Items added: ', 'Oggetti aggiunti: ')) +
      Math.abs(next.length - latest.length) +
      tr('. Total: ', '. Totale: ') +
      actual.length +
      '.';
    reloadReady = true;
  }
  // Epic keeps one counter per metric, input device and playlist. There is no
  // match history, only totals and the time each counter last changed.
  function statRows(stats) {
    const rows = new Map();
    for (const [key, value] of Object.entries(object(stats) ? stats : {})) {
      const match = key
        .toLowerCase()
        .match(
          /^br_(kills|matchesplayed|minutesplayed|score|playersoutlived|lastmodified|placetop\d+)_(keyboardmouse|gamepad|touch)_m0_playlist_(.+)$/,
        );
      if (!match || !Number.isSafeInteger(value) || value < 0) continue;
      const [, metric, input, playlist] = match,
        id = input + ':' + playlist;
      if (!rows.has(id)) rows.set(id, { input, playlist, counters: {} });
      rows.get(id).counters[metric] = value;
    }
    return [...rows.values()];
  }

  function statTotal(rows) {
    const total = {
      kills: 0,
      matches: 0,
      wins: 0,
      minutes: 0,
      score: 0,
      outlived: 0,
      modified: 0,
      places: new Map(),
    };
    for (const { counters } of rows) {
      total.kills += counters.kills || 0;
      total.matches += counters.matchesplayed || 0;
      total.minutes += counters.minutesplayed || 0;
      total.score += counters.score || 0;
      total.outlived += counters.playersoutlived || 0;
      total.modified = Math.max(total.modified, counters.lastmodified || 0);
      for (const [metric, value] of Object.entries(counters)) {
        if (!metric.startsWith('placetop')) continue;
        const place = Number(metric.slice(8));
        if (place === 1) total.wins += value;
        else if (value) total.places.set(place, (total.places.get(place) || 0) + value);
      }
    }
    return total;
  }

  function statGroups(rows, label) {
    const groups = new Map();
    for (const row of rows) {
      const name = label(row);
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(row);
    }
    return [...groups]
      .map(([name, list]) => ({ name, ...statTotal(list) }))
      .filter((x) => x.matches || x.minutes || x.kills || x.wins)
      .sort((a, b) => b.matches - a.matches || a.name.localeCompare(b.name));
  }

  function teamSize({ playlist }) {
    if (/trio/.test(playlist)) return tr('Trios', 'Terzetti');
    if (/duo/.test(playlist)) return tr('Duos', 'Coppie');
    if (/squad/.test(playlist)) return tr('Squads', 'Squadre');
    if (/solo/.test(playlist)) return tr('Solo', 'Singolo');
    return tr('Other', 'Altro');
  }

  function deviceName({ input }) {
    if (input === 'keyboardmouse') return tr('Keyboard and mouse', 'Tastiera e mouse');
    if (input === 'gamepad') return tr('Controller', 'Controller');
    return tr('Touch', 'Touch');
  }

  // Playlists that share a public name are shown as one mode. Unnamed ones keep Epic's ID.
  function modeNames(playlists) {
    const names = new Map();
    for (const x of Array.isArray(playlists) ? playlists : []) {
      const id = String(x?.id || '')
        .toLowerCase()
        .replace(/^playlist_/, '');
      if (!id || typeof x.name !== 'string' || !x.name.trim()) continue;
      const extra =
        typeof x.subName === 'string' && x.subName.trim() !== x.name.trim() ? x.subName.trim() : '';
      names.set(id, x.name.trim() + (extra ? ' · ' + extra : ''));
    }
    return ({ playlist }) => names.get(playlist) || playlist.replace(/_/g, ' ');
  }

  // Emoticons, sprays and toys share the emote type, so they are left out by ID.
  function cosmeticCounts(items) {
    const kinds = [
        ['athenacharacter', tr('Outfits', 'Costumi')],
        ['athenabackpack', tr('Back Blings', 'Dorsi decorativi')],
        ['athenapickaxe', tr('Pickaxes', 'Picconi')],
        ['athenadance', tr('Emotes', 'Emote')],
        ['athenaglider', tr('Gliders', 'Deltaplani')],
        ['athenaitemwrap', tr('Wraps', 'Coperture')],
        ['athenaloadingscreen', tr('Loading Screens', 'Schermate di caricamento')],
        ['athenamusicpack', tr('Music', 'Musica')],
        ['athenaskydivecontrail', tr('Contrails', 'Scie')],
      ],
      owned = new Map(kinds.map(([kind]) => [kind, new Set()]));
    for (const item of Object.values(items)) {
      const [kind, id] = String(item?.templateId || '')
        .toLowerCase()
        .split(':');
      if (!id || item.quantity === 0 || /^(emoji|emoticon|spid|spray|toy)/.test(id)) continue;
      owned.get(kind)?.add(id);
    }
    return kinds.map(([kind, label]) => [owned.get(kind).size, label]).filter(([value]) => value);
  }

  // Epic keeps one entry per mode and ranked season. The latest one played gives
  // the current rank, and all of them together the best.
  function rankedModes(tracks, account) {
    const combined = ' · ' + tr('Combined', 'Unificata'),
      build = 'Battle Royale',
      zero = ' · Zero Build',
      names = {
        'ranked-br': build,
        'ranked-br-combined': build + combined,
        'ranked-zb': 'Zero Build',
        'delmar-competitive': 'Rocket Racing',
        'ranked-blastberry-build': 'Reload',
        'ranked-blastberry-nobuild': 'Reload' + zero,
        'ranked-blastberry-combined': 'Reload' + combined,
        'ranked-figment-build': 'OG',
        'ranked-figment-nobuild': 'OG' + zero,
        'ranked-bling': 'Getaway',
        'ranked-bling-nobuild': 'Getaway' + zero,
        'ranked-feral': 'Ballistic',
        'ranked-pimlico': 'Crown Jam',
        'ranked-squareclub': 'Arenas',
      },
      modes = new Map(),
      division = (value) => Number.isSafeInteger(value) && value >= 0 && value <= 17;
    for (const x of Array.isArray(tracks) ? tracks : []) {
      const played = Date.parse(x?.lastUpdated);
      // Modes never played are dated 1970.
      if (x?.accountId !== account || !(played > 1.5e12)) continue;
      if (!division(x.currentDivision) || !division(x.highestDivision)) continue;
      const type = String(x.rankingType).toLowerCase().replaceAll('_', '-'),
        old = modes.get(type),
        best = Math.max(x.highestDivision, x.currentDivision, old?.best ?? 0);
      if (old && old.played >= played) old.best = best;
      else
        modes.set(type, {
          name: names[type] || type.replace(/^ranked-/, '').replaceAll('-', ' '),
          played,
          best,
          division: x.currentDivision,
          progress: x.promotionProgress,
          place: x.currentPlayerRanking,
        });
    }
    return [...modes.values()].sort((a, b) => b.played - a.played);
  }

  function rankName(division) {
    const steps = [
      tr('Bronze', 'Bronzo'),
      tr('Silver', 'Argento'),
      tr('Gold', 'Oro'),
      tr('Platinum', 'Platino'),
      tr('Diamond', 'Diamante'),
    ];
    if (division >= 15) return [tr('Elite', 'Elite'), tr('Champion', 'Campione'), 'Unreal'][division - 15];
    return steps[Math.floor(division / 3)] + ' ' + ['I', 'II', 'III'][division % 3];
  }

  const passBought = (x) => x.purchased === true || x.purchasedAtLeastOnce === true;

  // Only Battle Passes carry the season's own number; other passes, such as the
  // music one, count their seasons separately.
  function passSeason(pass) {
    const match = String(pass?.seasonTemplateId).match(/^AthenaSeason:(?:athena)?season_?(\d+)$/i);
    return Number(match?.[1]) || null;
  }

  // Joins the profile's past seasons with their Battle Pass and with the pass level
  // kept in the statistics in hundredths. Each source can cover seasons the others lack.
  function seasonHistory(past, stats, current, passes) {
    const seasons = new Map(),
      entry = (number) => {
        if (!seasons.has(number)) seasons.set(number, { number });
        return seasons.get(number);
      };
    for (const x of Array.isArray(past) ? past : [])
      if (Number.isSafeInteger(x?.seasonNumber) && x.seasonNumber > 0)
        Object.assign(entry(x.seasonNumber), {
          level: x.seasonLevel,
          wins: x.numWins,
          xp: x.seasonXp,
          purchased: x.purchasedVIP === true,
        });
    for (const x of Array.isArray(passes) ? passes : []) {
      const season = passSeason(x);
      if (!season || season === current) continue;
      const target = entry(season);
      target.purchased = target.purchased || passBought(x);
      if (Number.isSafeInteger(x.level) && x.level > 0) target.pass = x.level;
    }
    for (const [key, value] of Object.entries(stats)) {
      const match = key.match(/^s(\d+)_social_bp_level$/i),
        season = Number(match?.[1]);
      if (season && season !== current && Number.isSafeInteger(value) && value > 0)
        entry(season).pass = value / 100;
    }
    return [...seasons.values()].sort((a, b) => b.number - a.number);
  }

  const statPeriods = [0, 30, 7, 1];

  async function collectStats(session, signal) {
    const profile = await epicProfile(session, 'athena', signal);
    status.textContent = tr('Loading statistics…', 'Carico le statistiche…');
    const load = async (days) => {
      const start = days ? Math.floor(Date.now() / 1000) - days * 86400 : 0,
        data = await reach(
          'https://statsproxy-public-service-live.ol.epicgames.com/statsproxy/api/statsv2/account/' +
            encodeURIComponent(session.account_id) +
            '?startTime=' +
            start +
            '&endTime=9223372036854775807',
          'Bearer ' + session.access_token,
          undefined,
          signal,
        );
      assertRunning(signal);
      if (data.accountId !== session.account_id || !object(data.stats))
        throw Error(tr('Statistics unavailable.', 'Statistiche non disponibili.'));
      return { days, rows: statRows(data.stats), stats: data.stats };
    };
    let all;
    try {
      all = await load(0);
    } catch (error) {
      if (signal.aborted) throw error;
      // Epic answers 204 when it does not share the statistics.
      if (error.status === 204) throw Error(tr('Statistics unavailable.', 'Statistiche non disponibili.'));
      throw error;
    }
    const loadRanked = reach(
      'https://fn-service-habanero-live-public.ogs.live.on.epicgames.com/api/v1/games/fortnite/trackprogress/' +
        encodeURIComponent(session.account_id),
      'Bearer ' + session.access_token,
      undefined,
      signal,
      config.optionalWaitMs,
    ).then(
      (tracks) => (Array.isArray(tracks) ? rankedModes(tracks, session.account_id) : null),
      () => null,
    );
    const recent = await Promise.all(
      statPeriods.slice(1).map((days) =>
        load(days).catch((error) => {
          if (signal.aborted) throw error;
          return null;
        }),
      ),
    );
    assertRunning(signal);
    const ranked = await loadRanked;
    assertRunning(signal);
    // Totals equal to the all-time ones mean that Epic ignored the period,
    // unless the account is newer than the period itself.
    const matches = statTotal(all.rows).matches,
      created = Date.parse(profile.created);
    return {
      profile,
      ranked,
      periods: [
        all,
        ...recent.filter(
          (x) =>
            x &&
            (!matches || statTotal(x.rows).matches < matches || created > Date.now() - x.days * 86400 * 1000),
        ),
      ],
    };
  }

  function showStats({ profile, periods, ranked }, playlists) {
    const attributes = object(profile.stats?.attributes) ? profile.stats.attributes : {},
      mode = modeNames(playlists),
      format = (options) => {
        const formatter = new Intl.NumberFormat(lang, options);
        return (value) => formatter.format(value);
      },
      number = format({ maximumFractionDigits: 0 }),
      // Lifetime scores reach millions and would not fit a phone.
      compact = format({ notation: 'compact', maximumFractionDigits: 1 }),
      short = (value) => (value < 1e6 ? number : compact)(value),
      ratio = format({ minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      decimal = format({ maximumFractionDigits: 2 }),
      percent = format({ style: 'percent', maximumFractionDigits: 1 }),
      unit = (value, name, unitDisplay) =>
        format({ style: 'unit', unit: name, unitDisplay, maximumFractionDigits: 0 })(value),
      played = (minutes) =>
        minutes < 60 ? unit(minutes, 'minute', 'short') : unit(minutes / 60, 'hour', 'short');

    function figures(list) {
      const box = el('div', '', 'figures');
      for (const [value, label] of list) {
        const figure = el('div', '', 'figure');
        figure.append(el('b', value), el('span', label));
        box.append(figure);
      }
      return box;
    }
    const summary = (x) => [
      [number(x.wins), tr('Wins', 'Vittorie')],
      [number(x.matches), tr('Matches', 'Partite')],
      [percent(x.matches ? x.wins / x.matches : 0), tr('Win rate', 'Percentuale di vittorie')],
      [ratio(x.kills / Math.max(1, x.matches - x.wins)), 'K/D'],
      [number(x.kills), tr('Eliminations', 'Eliminazioni')],
      [played(x.minutes), tr('Time played', 'Tempo di gioco')],
    ];
    // Epic does not document these profile fields, so each one appears only if usable.
    function details(x, everything) {
      const list = [
        [short(x.score), tr('Score', 'Punteggio')],
        [short(x.outlived), tr('Players outlived', 'Giocatori superati')],
        [ratio(x.matches ? x.kills / x.matches : 0), tr('Eliminations per match', 'Eliminazioni a partita')],
        [played(x.matches ? x.minutes / x.matches : 0), tr('Average match', 'Durata media partita')],
      ];
      if (x.wins) list.push([number(x.matches / x.wins), tr('Matches per win', 'Partite per vittoria')]);
      if (!everything) return list;
      const crowned = Object.values(profile.items).find((item) =>
          /^victorycrown:/i.test(String(item?.templateId)),
        )?.attributes?.victory_crown_account_data?.total_royal_royales_achieved_count,
        last = Date.parse(attributes.last_match_end_datetime),
        seasons = Array.isArray(attributes.past_seasons) ? attributes.past_seasons.length : 0;
      if (Number.isSafeInteger(crowned))
        list.push([number(crowned), tr('Crowned Victories', 'Vittorie coronate')]);
      if (seasons) list.push([number(seasons), tr('Seasons played', 'Stagioni giocate')]);
      if (last > 1.5e12) list.push([shortDate.format(last), tr('Last match', 'Ultima partita')]);
      return list;
    }
    function section(label, nodes, limit = nodes.length) {
      if (!nodes.length) return;
      const head = el('div', '', 'group');
      head.append(el('h3', label));
      grid.append(head, ...nodes);
      if (nodes.length <= limit) return;
      const hidden = nodes.slice(limit),
        more = el('button', tr('Show all (', 'Mostra tutto (') + nodes.length + ')', 'sprite-chip more');
      for (const node of hidden) node.hidden = true;
      more.onclick = () => {
        for (const node of hidden) node.hidden = false;
        more.hidden = true;
      };
      grid.append(more);
    }
    function line(tag, name, note) {
      const node = el(tag, '', 'line');
      node.append(el('span', name), el('small', note));
      return node;
    }
    function modeRow(x) {
      const node = el('details', '', 'mode');
      node.append(
        line('summary', x.name, tr('Matches', 'Partite') + ': ' + number(x.matches)),
        figures([
          ...summary(x),
          ...details(x),
          ...[...x.places]
            .sort((a, b) => a[0] - b[0])
            .map(([place, value]) => [number(value), 'Top ' + place]),
        ]),
      );
      return node;
    }
    function recentRows(rows) {
      const date = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' });
      return (
        statGroups(rows, mode)
          // Seconds since the epoch; ignore anything that cannot be a match date.
          .filter((x) => x.modified > 1.5e9 && x.modified * 1000 < Date.now() + 86400000)
          .sort((a, b) => b.modified - a.modified)
          .slice(0, 5)
          .map((x) => {
            return row(x.name, date.format(x.modified * 1000));
          })
      );
    }
    function row(name, note, list) {
      const node = el(list ? 'details' : 'div', '', 'mode');
      node.append(line(list ? 'summary' : 'div', name, note));
      if (list) node.append(figures(list));
      return node;
    }
    const whole = (value) => Number.isSafeInteger(value) && value >= 0,
      shortDate = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'numeric', year: '2-digit' });
    function rankedRow(x) {
      const list = [
        [rankName(x.division), tr('Rank', 'Grado')],
        [rankName(x.best), tr('Best rank', 'Grado migliore')],
      ];
      // Unreal has a leaderboard place instead of progress.
      if (x.division === 17) {
        if (whole(x.place) && x.place) list[0][0] += ' #' + number(x.place);
      } else if (x.progress >= 0 && x.progress <= 1)
        list.push([percent(x.progress), tr('Progress', 'Avanzamento')]);
      list.push([shortDate.format(x.played), tr('Last match', 'Ultima partita')]);
      return row(x.name, rankName(x.division), list);
    }
    function seasonXp() {
      return [
        [attributes.xp, tr('XP in the level', 'XP nel livello')],
        [attributes.rested_xp ?? attributes.rested_xp_overflow, tr('Rested XP', 'XP riposo')],
        [
          attributes.creative_dynamic_xp?.currentWeekXp,
          tr('Creative XP this week', 'XP creativa della settimana'),
        ],
        [
          attributes.playtime_xp?.currentWeekXp,
          tr('Playtime XP this week', 'XP tempo di gioco della settimana'),
        ],
      ]
        .filter(([value]) => whole(value))
        .map(([value, label]) => [short(value), label]);
    }
    function seasonRow(x) {
      const level = whole(x.level) ? x.level : Math.floor(x.pass || 0),
        list = [];
      if (whole(x.level)) list.push([number(x.level), tr('Level', 'Livello')]);
      if (whole(x.wins)) list.push([number(x.wins), tr('Wins', 'Vittorie')]);
      if (whole(x.xp)) list.push([short(x.xp), tr('XP in the level', 'XP nel livello')]);
      if (x.pass) list.push([decimal(x.pass), tr('Pass level', 'Livello del pass')]);
      if (x.purchased !== undefined)
        list.push([x.purchased ? '✓' : '—', tr('Battle Pass', 'Pass Battaglia')]);
      return row(
        tr('Season', 'Stagione') + ' ' + x.number,
        tr('Level', 'Livello') + ': ' + number(level) + (x.purchased ? ' ✓' : ''),
        list,
      );
    }
    // The passes that belong to no numbered season. Their names come from Epic's
    // template IDs, since there is no public name list.
    function passRows() {
      return (Array.isArray(attributes.past_season_passes) ? attributes.past_season_passes : [])
        .filter((x) => typeof x?.seasonTemplateId === 'string' && whole(x.level) && !passSeason(x))
        .map((x) => {
          const name = x.seasonTemplateId
            .split(':')
            .pop()
            .replace(/^athena(?=.)/i, '')
            .replace(/([a-z])([A-Z])/g, '$1 $2')
            .replace(/([a-z])(\d)/gi, '$1 $2')
            .replace(/[_-]+/g, ' ')
            .trim();
          return { name, level: x.level, bought: passBought(x) };
        })
        .sort((a, b) => b.name.localeCompare(a.name, 'en', { numeric: true }))
        .map((x) =>
          row(
            x.name.charAt(0).toUpperCase() + x.name.slice(1),
            tr('Level', 'Livello') +
              ': ' +
              number(x.level) +
              (x.bought ? ' · ' + tr('Purchased', 'Acquistato') : ''),
          ),
        );
    }
    function render(current) {
      grid.replaceChildren();
      if (periods.length > 1) {
        const bar = el('div', '', 'periods');
        for (const period of periods) {
          const button = el(
            'button',
            period.days
              ? period.days === 1
                ? unit(24, 'hour', 'long')
                : unit(period.days, 'day', 'long')
              : tr('All time', 'Sempre'),
            'sprite-chip',
          );
          button.setAttribute('aria-pressed', String(period === current));
          button.onclick = () => render(period);
          bar.append(button);
        }
        grid.append(bar);
      }
      const { rows } = current,
        total = statTotal(rows);
      if (total.matches) grid.append(figures(summary(total)));
      else
        grid.append(
          el('div', tr('No matches in this period.', 'Nessuna partita in questo periodo.'), 'note'),
        );
      if (total.matches) section(tr('Details', 'Dettagli'), [figures(details(total, !current.days))]);
      if (!current.days) section(tr('Recent activity', 'Attività recente'), recentRows(rows));
      if (!current.days)
        section(
          tr('Ranked', 'Classificate'),
          ranked
            ? ranked.map(rankedRow)
            : [el('div', tr('Ranked data unavailable.', 'Dati delle classificate non disponibili.'), 'note')],
          8,
        );
      section(tr('Modes', 'Modalità'), statGroups(rows, mode).map(modeRow), 8);
      section(tr('Team size', 'Dimensione della squadra'), statGroups(rows, teamSize).map(modeRow));
      section(tr('Device', 'Dispositivo'), statGroups(rows, deviceName).map(modeRow));
      if (current.days) return;
      const levels = [
        [attributes.accountLevel, tr('Account level', 'Livello account')],
        [attributes.level, tr('Season level', 'Livello stagione')],
        [attributes.season?.numWins, tr('Season wins', 'Vittorie stagione')],
      ].filter(([value]) => Number.isSafeInteger(value));
      if (levels.length)
        section(tr('Levels', 'Livelli'), [figures(levels.map(([value, label]) => [number(value), label]))]);
      const xp = seasonXp();
      if (xp.length) section(tr('Season XP', 'XP della stagione'), [figures(xp)]);
      section(
        tr('Past seasons', 'Stagioni passate'),
        seasonHistory(
          attributes.past_seasons,
          current.stats,
          attributes.season_num,
          attributes.past_season_passes,
        ).map(seasonRow),
        8,
      );
      section(tr('Past passes', 'Pass passati'), passRows(), 8);
      const cosmetics = cosmeticCounts(profile.items);
      if (cosmetics.length)
        section(tr('Cosmetics owned', 'Cosmetici posseduti'), [
          figures(cosmetics.map(([value, label]) => [number(value), label])),
        ]);
    }
    dialog.classList.add('wide');
    grid.hidden = false;
    render(periods[0]);
  }

  async function onceStats(signal) {
    status.textContent = tr('Connecting to Epic Games…', 'Connessione a Epic Games…');
    const session = await login(signal);
    let data;
    try {
      assertRunning(signal);
      status.textContent = tr('Loading statistics…', 'Carico le statistiche…');
      data = await collectStats(session, signal);
    } finally {
      endSession(session.access_token);
    }
    assertRunning(signal);
    let playlists;
    try {
      playlists = (
        await reach(cosmeticsURL('v1/playlists'), undefined, undefined, signal, config.optionalWaitMs)
      ).data;
    } catch (error) {
      if (signal.aborted) throw error;
    }
    assertRunning(signal);
    const created = Date.parse(data.profile.created);
    status.textContent =
      tr('Epic account: ', 'Account Epic: ') +
      (session.displayName || session.account_id) +
      (created
        ? ' · ' +
          tr('Account created: ', 'Account creato: ') +
          new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(created)
        : '');
    showStats(data, playlists);
    close.textContent = tr('Close', 'Chiudi');
    // Keep the results on screen: finishing the run would clear the dialog.
    await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }));
  }

  async function launch(e, stats) {
    if (!e.isTrusted || launcher.disabled) return;
    const controller = new AbortController();
    runController = controller;
    const { signal } = controller;
    launcher.disabled = true;
    if (statsLauncher) statsLauncher.disabled = true;
    active = true;
    committed = false;
    reloadReady = false;
    close.className = 'button-grey';
    clearList();
    close.textContent = tr('Cancel', 'Annulla');
    title.textContent = stats
      ? tr('Statistics', 'Statistiche')
      : isSprites
        ? st('title')
        : tr('Import from Epic Games', 'Importa da Epic Games');
    try {
      attach();
      dialog.showModal();
      if (stats) {
        // Reads only Epic and public data, so it needs neither the locker nor its lock.
        await onceStats(signal);
        return;
      }
      const lockerId = isSprites ? readSpriteId() : readLockerId();
      const run = () => (isSprites ? onceSprites(lockerId, signal) : once(lockerId, signal));
      if (navigator.locks)
        await navigator.locks.request(
          (isSprites ? 'sprites-sync-' : 'locker-sync-') + lockerId,
          { ifAvailable: true },
          async (lock) => {
            if (!lock)
              throw Error(
                tr(
                  'Another tab is already checking your locker.',
                  'Un’altra scheda sta già controllando il tuo armadietto.',
                ),
              );
            assertRunning(signal);
            await run();
          },
        );
      else await run();
    } catch (err) {
      if (!signal.aborted) {
        title.textContent = stats
          ? tr('Statistics', 'Statistiche')
          : isSprites
            ? st('title')
            : committed
              ? tr('Check your locker', 'Controlla il tuo armadietto')
              : tr('Import stopped', 'Importazione interrotta');
        status.textContent = err.message;
      }
    } finally {
      controller.abort();
      runController = null;
      active = committed = false;
      clearList();
      close.disabled = launcher.disabled = false;
      if (statsLauncher) statsLauncher.disabled = false;
      close.className = reloadReady ? 'button' : 'button-grey';
      close.textContent = reloadReady ? tr('Reload', 'Ricarica') : tr('Close', 'Chiudi');
    }
  }
  launcher.onclick = (e) => launch(e, false);
  if (statsLauncher) statsLauncher.onclick = (e) => launch(e, true);
  placeStatistics();
  // The site may build its menu late, or only when it is opened.
  window.addEventListener('load', placeStatistics);
  document.addEventListener(
    'click',
    () => {
      for (const delay of [0, 400]) setTimeout(placeStatistics, delay);
    },
    true,
  );
})();
