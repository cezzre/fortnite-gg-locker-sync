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
// @version      1.15.0.10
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
// @connect      fngw-svc-gc-livefn.ol.epicgames.com
// @connect      interactions-service-prod.ol.epicgames.com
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
      'Wins': 'الانتصارات',
      'Matches': 'المباريات',
      'Win rate': 'نسبة الفوز',
      'Eliminations': 'الإقصاءات',
      'Time played': 'وقت اللعب',
      'All time': 'كل الأوقات',
      'Recent activity': 'النشاط الأخير',
      'Modes': 'الأوضاع',
      'Show all (': 'عرض الكل (',
      'Keyboard and mouse': 'لوحة المفاتيح والفأرة',
      'Controller': 'وحدة التحكم',
      'Touch': 'اللمس',
      'Account level': 'مستوى الحساب',
      'Season': 'الموسم',
      'Level': 'المستوى',
      'Battle Pass': 'باتل باس',
      'No matches in this period.': 'لا توجد مباريات في هذه الفترة.',
      'Crowned Victories': 'الانتصارات المتوجة',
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
      'Best rank': 'أفضل رتبة',
      'Ranked data unavailable.': 'بيانات التصنيف غير متاحة.',
      'Bronze': 'برونزي',
      'Silver': 'فضي',
      'Gold': 'ذهبي',
      'Platinum': 'بلاتيني',
      'Diamond': 'ماسي',
      'Elite': 'نخبة',
      'Champion': 'بطل',
      'Combined': 'مدمج',
      'Pass level': 'مستوى الباس',
      'Most used items': 'العناصر الأكثر استخدامًا',
      'Most used items unavailable.': 'العناصر الأكثر استخدامًا غير متاحة.',
      'Playing since: ': 'يلعب منذ: ',
      'today': 'اليوم',
      'Current': 'الحالي',
      'Choose a season. Taller bars mean a higher level.': 'اختر موسمًا. كلما ارتفع العمود زاد المستوى.',
      'Used this season': 'المستخدمة هذا الموسم',
      'New in your locker': 'الجديد في خزانتك',
      'Your best seasons': 'أفضل مواسمك',
      'Most wins': 'أكثر انتصارات',
      'Best K/D': 'أفضل K/D',
      'Most time played': 'أطول وقت لعب',
      'Highest level': 'أعلى مستوى',
      'Best ranks': 'أفضل الرتب',
      'Recent teammates': 'زملاء الفريق مؤخرًا',
      'Most played with': 'أكثر من تلعب معهم',
      'Approximate figures.': 'أرقام تقريبية.',
      'Epic has no reliable statistics for this season beyond level and wins.':
        'لا توجد لدى Epic إحصاءات موثوقة لهذا الموسم باستثناء المستوى والانتصارات.',
      'Quests completed': 'المهام المكتملة',
      'Items obtained': 'العناصر المكتسبة',
      'Characters met': 'الشخصيات التي قابلتها',
      'Crowns received': 'التيجان المستلمة',
      'Save the World': 'أنقذ العالم',
      'Per match': 'لكل مباراة',
      'Your average': 'متوسطك',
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
      'Wins': 'Siege',
      'Matches': 'Partien',
      'Win rate': 'Siegquote',
      'Eliminations': 'Eliminierungen',
      'Time played': 'Spielzeit',
      'All time': 'Gesamt',
      'Recent activity': 'Letzte Aktivität',
      'Modes': 'Modi',
      'Show all (': 'Alle anzeigen (',
      'Keyboard and mouse': 'Tastatur und Maus',
      'Controller': 'Controller',
      'Touch': 'Touch',
      'Account level': 'Konto-Level',
      'Season': 'Saison',
      'Level': 'Level',
      'Battle Pass': 'Battle Pass',
      'No matches in this period.': 'Keine Partien in diesem Zeitraum.',
      'Crowned Victories': 'Gekrönte Siege',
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
      'Best rank': 'Bester Rang',
      'Ranked data unavailable.': 'Ranglistendaten nicht verfügbar.',
      'Bronze': 'Bronze',
      'Silver': 'Silber',
      'Gold': 'Gold',
      'Platinum': 'Platin',
      'Diamond': 'Diamant',
      'Elite': 'Elite',
      'Champion': 'Champion',
      'Combined': 'Kombiniert',
      'Pass level': 'Pass-Level',
      'Most used items': 'Meistgenutzte Gegenstände',
      'Most used items unavailable.': 'Meistgenutzte Gegenstände nicht verfügbar.',
      'Playing since: ': 'Spielt seit: ',
      'today': 'heute',
      'Current': 'Aktuell',
      'Choose a season. Taller bars mean a higher level.':
        'Wähle eine Saison. Je höher der Balken, desto höher das Level.',
      'Used this season': 'In dieser Saison benutzt',
      'New in your locker': 'Neu in deinem Spind',
      'Your best seasons': 'Deine besten Saisons',
      'Most wins': 'Meiste Siege',
      'Best K/D': 'Beste K/D',
      'Most time played': 'Meiste Spielzeit',
      'Highest level': 'Höchstes Level',
      'Best ranks': 'Beste Ränge',
      'Recent teammates': 'Letzte Mitspieler',
      'Most played with': 'Am häufigsten zusammen gespielt',
      'Approximate figures.': 'Ungefähre Werte.',
      'Epic has no reliable statistics for this season beyond level and wins.':
        'Epic hat für diese Saison außer Level und Siegen keine verlässlichen Statistiken.',
      'Quests completed': 'Aufträge abgeschlossen',
      'Items obtained': 'Erhaltene Gegenstände',
      'Characters met': 'Getroffene Charaktere',
      'Crowns received': 'Erhaltene Kronen',
      'Save the World': 'Rette die Welt',
      'Per match': 'Pro Partie',
      'Your average': 'Dein Durchschnitt',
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
      'Wins': 'Victorias',
      'Matches': 'Partidas',
      'Win rate': 'Porcentaje de victorias',
      'Eliminations': 'Eliminaciones',
      'Time played': 'Tiempo de juego',
      'All time': 'Siempre',
      'Recent activity': 'Actividad reciente',
      'Modes': 'Modos',
      'Show all (': 'Mostrar todo (',
      'Keyboard and mouse': 'Teclado y ratón',
      'Controller': 'Mando',
      'Touch': 'Táctil',
      'Account level': 'Nivel de cuenta',
      'Season': 'Temporada',
      'Level': 'Nivel',
      'Battle Pass': 'Pase de batalla',
      'No matches in this period.': 'No hay partidas en este periodo.',
      'Crowned Victories': 'Victorias coronadas',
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
      'Best rank': 'Mejor rango',
      'Ranked data unavailable.': 'Datos clasificatorios no disponibles.',
      'Bronze': 'Bronce',
      'Silver': 'Plata',
      'Gold': 'Oro',
      'Platinum': 'Platino',
      'Diamond': 'Diamante',
      'Elite': 'Élite',
      'Champion': 'Campeón',
      'Combined': 'Combinado',
      'Pass level': 'Nivel del pase',
      'Most used items': 'Objetos más usados',
      'Most used items unavailable.': 'Los objetos más usados no están disponibles.',
      'Playing since: ': 'Juega desde: ',
      'today': 'hoy',
      'Current': 'En curso',
      'Choose a season. Taller bars mean a higher level.':
        'Elige una temporada. Cuanto más alta la barra, mayor el nivel.',
      'Used this season': 'Usados esta temporada',
      'New in your locker': 'Nuevos en tu taquilla',
      'Your best seasons': 'Tus mejores temporadas',
      'Most wins': 'Más victorias',
      'Best K/D': 'Mejor K/D',
      'Most time played': 'Más tiempo de juego',
      'Highest level': 'Nivel más alto',
      'Best ranks': 'Mejores rangos',
      'Recent teammates': 'Compañeros recientes',
      'Most played with': 'Con quién juegas más',
      'Approximate figures.': 'Valores aproximados.',
      'Epic has no reliable statistics for this season beyond level and wins.':
        'Epic no tiene estadísticas fiables de esta temporada, aparte del nivel y las victorias.',
      'Quests completed': 'Misiones completadas',
      'Items obtained': 'Objetos obtenidos',
      'Characters met': 'Personajes encontrados',
      'Crowns received': 'Coronas recibidas',
      'Save the World': 'Salvar el mundo',
      'Per match': 'Por partida',
      'Your average': 'Tu media',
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
      'Wins': 'Victorias',
      'Matches': 'Partidas',
      'Win rate': 'Porcentaje de victorias',
      'Eliminations': 'Eliminaciones',
      'Time played': 'Tiempo de juego',
      'All time': 'Siempre',
      'Recent activity': 'Actividad reciente',
      'Modes': 'Modos',
      'Show all (': 'Mostrar todo (',
      'Keyboard and mouse': 'Teclado y mouse',
      'Controller': 'Control',
      'Touch': 'Táctil',
      'Account level': 'Nivel de cuenta',
      'Season': 'Temporada',
      'Level': 'Nivel',
      'Battle Pass': 'Pase de batalla',
      'No matches in this period.': 'No hay partidas en este período.',
      'Crowned Victories': 'Victorias coronadas',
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
      'Best rank': 'Mejor rango',
      'Ranked data unavailable.': 'Datos clasificatorios no disponibles.',
      'Bronze': 'Bronce',
      'Silver': 'Plata',
      'Gold': 'Oro',
      'Platinum': 'Platino',
      'Diamond': 'Diamante',
      'Elite': 'Élite',
      'Champion': 'Campeón',
      'Combined': 'Combinado',
      'Pass level': 'Nivel del pase',
      'Most used items': 'Objetos más usados',
      'Most used items unavailable.': 'Los objetos más usados no están disponibles.',
      'Playing since: ': 'Juega desde: ',
      'today': 'hoy',
      'Current': 'En curso',
      'Choose a season. Taller bars mean a higher level.':
        'Elige una temporada. Cuanto más alta la barra, mayor el nivel.',
      'Used this season': 'Usados esta temporada',
      'New in your locker': 'Nuevos en tu casillero',
      'Your best seasons': 'Tus mejores temporadas',
      'Most wins': 'Más victorias',
      'Best K/D': 'Mejor K/D',
      'Most time played': 'Más tiempo de juego',
      'Highest level': 'Nivel más alto',
      'Best ranks': 'Mejores rangos',
      'Recent teammates': 'Compañeros recientes',
      'Most played with': 'Con quién juegas más',
      'Approximate figures.': 'Valores aproximados.',
      'Epic has no reliable statistics for this season beyond level and wins.':
        'Epic no tiene estadísticas confiables de esta temporada, aparte del nivel y las victorias.',
      'Quests completed': 'Misiones completadas',
      'Items obtained': 'Objetos obtenidos',
      'Characters met': 'Personajes encontrados',
      'Crowns received': 'Coronas recibidas',
      'Save the World': 'Salva el mundo',
      'Per match': 'Por partida',
      'Your average': 'Tu promedio',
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
      'Wins': 'Victoires',
      'Matches': 'Parties',
      'Win rate': 'Taux de victoire',
      'Eliminations': 'Éliminations',
      'Time played': 'Temps de jeu',
      'All time': 'Depuis le début',
      'Recent activity': 'Activité récente',
      'Modes': 'Modes',
      'Show all (': 'Tout afficher (',
      'Keyboard and mouse': 'Clavier et souris',
      'Controller': 'Manette',
      'Touch': 'Tactile',
      'Account level': 'Niveau du compte',
      'Season': 'Saison',
      'Level': 'Niveau',
      'Battle Pass': 'Passe de combat',
      'No matches in this period.': 'Aucune partie sur cette période.',
      'Crowned Victories': 'Victoires couronnées',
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
      'Best rank': 'Meilleur rang',
      'Ranked data unavailable.': 'Données classées indisponibles.',
      'Bronze': 'Bronze',
      'Silver': 'Argent',
      'Gold': 'Or',
      'Platinum': 'Platine',
      'Diamond': 'Diamant',
      'Elite': 'Élite',
      'Champion': 'Champion',
      'Combined': 'Combiné',
      'Pass level': 'Niveau du passe',
      'Most used items': 'Objets les plus utilisés',
      'Most used items unavailable.': 'Objets les plus utilisés indisponibles.',
      'Playing since: ': 'Joue depuis : ',
      'today': 'aujourd’hui',
      'Current': 'En cours',
      'Choose a season. Taller bars mean a higher level.':
        'Choisissez une saison. Plus la barre est haute, plus le niveau est élevé.',
      'Used this season': 'Utilisés cette saison',
      'New in your locker': 'Nouveautés de votre casier',
      'Your best seasons': 'Vos meilleures saisons',
      'Most wins': 'Le plus de victoires',
      'Best K/D': 'Meilleur K/D',
      'Most time played': 'Le plus de temps de jeu',
      'Highest level': 'Niveau le plus élevé',
      'Best ranks': 'Meilleurs rangs',
      'Recent teammates': 'Coéquipiers récents',
      'Most played with': 'Avec qui vous jouez le plus',
      'Approximate figures.': 'Valeurs approximatives.',
      'Epic has no reliable statistics for this season beyond level and wins.':
        'Epic n’a pas de statistiques fiables pour cette saison, hormis le niveau et les victoires.',
      'Quests completed': 'Quêtes terminées',
      'Items obtained': 'Objets obtenus',
      'Characters met': 'Personnages rencontrés',
      'Crowns received': 'Couronnes reçues',
      'Save the World': 'Sauver le monde',
      'Per match': 'Par partie',
      'Your average': 'Votre moyenne',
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
      'Wins': '勝利数',
      'Matches': 'マッチ数',
      'Win rate': '勝率',
      'Eliminations': '撃破数',
      'Time played': 'プレイ時間',
      'All time': '全期間',
      'Recent activity': '最近のアクティビティ',
      'Modes': 'モード',
      'Show all (': 'すべて表示 (',
      'Keyboard and mouse': 'キーボードとマウス',
      'Controller': 'コントローラー',
      'Touch': 'タッチ',
      'Account level': 'アカウントレベル',
      'Season': 'シーズン',
      'Level': 'レベル',
      'Battle Pass': 'バトルパス',
      'No matches in this period.': 'この期間のマッチはありません。',
      'Crowned Victories': 'クラウン勝利数',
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
      'Best rank': '最高ランク',
      'Ranked data unavailable.': 'ランクのデータを取得できません。',
      'Bronze': 'ブロンズ',
      'Silver': 'シルバー',
      'Gold': 'ゴールド',
      'Platinum': 'プラチナ',
      'Diamond': 'ダイヤモンド',
      'Elite': 'エリート',
      'Champion': 'チャンピオン',
      'Combined': '統合',
      'Pass level': 'パスレベル',
      'Most used items': 'よく使うアイテム',
      'Most used items unavailable.': 'よく使うアイテムを取得できません。',
      'Playing since: ': 'プレイ開始: ',
      'today': '今日',
      'Current': '進行中',
      'Choose a season. Taller bars mean a higher level.':
        'シーズンを選択してください。バーが高いほどレベルも高くなります。',
      'Used this season': '今シーズン使用',
      'New in your locker': 'ロッカーに追加',
      'Your best seasons': 'ベストシーズン',
      'Most wins': '最多勝利',
      'Best K/D': '最高K/D',
      'Most time played': '最長プレイ時間',
      'Highest level': '最高レベル',
      'Best ranks': '最高ランク',
      'Recent teammates': '最近のチームメイト',
      'Most played with': 'よく一緒にプレイする人',
      'Approximate figures.': 'おおよその値です。',
      'Epic has no reliable statistics for this season beyond level and wins.':
        'このシーズンについて、Epicにはレベルと勝利数以外の信頼できる統計がありません。',
      'Quests completed': '完了したクエスト',
      'Items obtained': '入手したアイテム',
      'Characters met': '出会ったキャラクター',
      'Crowns received': '獲得したクラウン',
      'Save the World': '世界を救え',
      'Per match': '1マッチあたり',
      'Your average': 'あなたの平均',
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
      'Wins': '승리',
      'Matches': '매치',
      'Win rate': '승률',
      'Eliminations': '처치',
      'Time played': '플레이 시간',
      'All time': '전체',
      'Recent activity': '최근 활동',
      'Modes': '모드',
      'Show all (': '모두 보기 (',
      'Keyboard and mouse': '키보드 및 마우스',
      'Controller': '컨트롤러',
      'Touch': '터치',
      'Account level': '계정 레벨',
      'Season': '시즌',
      'Level': '레벨',
      'Battle Pass': '배틀패스',
      'No matches in this period.': '이 기간에 플레이한 매치가 없습니다.',
      'Crowned Victories': '왕관 승리',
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
      'Best rank': '최고 등급',
      'Ranked data unavailable.': '랭크 데이터를 사용할 수 없습니다.',
      'Bronze': '브론즈',
      'Silver': '실버',
      'Gold': '골드',
      'Platinum': '플래티넘',
      'Diamond': '다이아몬드',
      'Elite': '엘리트',
      'Champion': '챔피언',
      'Combined': '통합',
      'Pass level': '패스 레벨',
      'Most used items': '가장 많이 사용한 아이템',
      'Most used items unavailable.': '가장 많이 사용한 아이템을 불러올 수 없습니다.',
      'Playing since: ': '플레이 시작: ',
      'today': '오늘',
      'Current': '진행 중',
      'Choose a season. Taller bars mean a higher level.':
        '시즌을 선택하세요. 막대가 높을수록 레벨이 높습니다.',
      'Used this season': '이번 시즌에 사용',
      'New in your locker': '보관함에 추가됨',
      'Your best seasons': '최고의 시즌',
      'Most wins': '최다 승리',
      'Best K/D': '최고 K/D',
      'Most time played': '최장 플레이 시간',
      'Highest level': '최고 레벨',
      'Best ranks': '최고 랭크',
      'Recent teammates': '최근 팀원',
      'Most played with': '가장 많이 함께한 플레이어',
      'Approximate figures.': '대략적인 수치입니다.',
      'Epic has no reliable statistics for this season beyond level and wins.':
        '이 시즌은 레벨과 승리 외에 Epic의 신뢰할 수 있는 통계가 없습니다.',
      'Quests completed': '완료한 퀘스트',
      'Items obtained': '획득한 아이템',
      'Characters met': '만난 캐릭터',
      'Crowns received': '받은 왕관',
      'Save the World': '세이브 더 월드',
      'Per match': '경기당',
      'Your average': '내 평균',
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
      'Wins': 'Zwycięstwa',
      'Matches': 'Mecze',
      'Win rate': 'Procent zwycięstw',
      'Eliminations': 'Eliminacje',
      'Time played': 'Czas gry',
      'All time': 'Cały czas',
      'Recent activity': 'Ostatnia aktywność',
      'Modes': 'Tryby',
      'Show all (': 'Pokaż wszystko (',
      'Keyboard and mouse': 'Klawiatura i mysz',
      'Controller': 'Kontroler',
      'Touch': 'Dotyk',
      'Account level': 'Poziom konta',
      'Season': 'Sezon',
      'Level': 'Poziom',
      'Battle Pass': 'Karnet bojowy',
      'No matches in this period.': 'Brak meczów w tym okresie.',
      'Crowned Victories': 'Zwycięstwa w koronie',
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
      'Best rank': 'Najlepsza ranga',
      'Ranked data unavailable.': 'Dane rankingowe niedostępne.',
      'Bronze': 'Brąz',
      'Silver': 'Srebro',
      'Gold': 'Złoto',
      'Platinum': 'Platyna',
      'Diamond': 'Diament',
      'Elite': 'Elita',
      'Champion': 'Mistrz',
      'Combined': 'Łączone',
      'Pass level': 'Poziom karnetu',
      'Most used items': 'Najczęściej używane przedmioty',
      'Most used items unavailable.': 'Najczęściej używane przedmioty są niedostępne.',
      'Playing since: ': 'Gra od: ',
      'today': 'dziś',
      'Current': 'Trwa',
      'Choose a season. Taller bars mean a higher level.':
        'Wybierz sezon. Im wyższy słupek, tym wyższy poziom.',
      'Used this season': 'Używane w tym sezonie',
      'New in your locker': 'Nowe w twojej szafce',
      'Your best seasons': 'Twoje najlepsze sezony',
      'Most wins': 'Najwięcej zwycięstw',
      'Best K/D': 'Najlepsze K/D',
      'Most time played': 'Najdłuższy czas gry',
      'Highest level': 'Najwyższy poziom',
      'Best ranks': 'Najlepsze rangi',
      'Recent teammates': 'Ostatni towarzysze',
      'Most played with': 'Najczęściej grasz z',
      'Approximate figures.': 'Wartości przybliżone.',
      'Epic has no reliable statistics for this season beyond level and wins.':
        'Epic nie ma wiarygodnych statystyk tego sezonu poza poziomem i zwycięstwami.',
      'Quests completed': 'Ukończone zadania',
      'Items obtained': 'Zdobyte przedmioty',
      'Characters met': 'Spotkane postacie',
      'Crowns received': 'Otrzymane korony',
      'Save the World': 'Ratowanie Świata',
      'Per match': 'Na mecz',
      'Your average': 'Twoja średnia',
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
      'Wins': 'Vitórias',
      'Matches': 'Partidas',
      'Win rate': 'Taxa de vitórias',
      'Eliminations': 'Eliminações',
      'Time played': 'Tempo de jogo',
      'All time': 'Sempre',
      'Recent activity': 'Atividade recente',
      'Modes': 'Modos',
      'Show all (': 'Mostrar tudo (',
      'Keyboard and mouse': 'Teclado e mouse',
      'Controller': 'Controle',
      'Touch': 'Toque',
      'Account level': 'Nível da conta',
      'Season': 'Temporada',
      'Level': 'Nível',
      'Battle Pass': 'Passe de Batalha',
      'No matches in this period.': 'Nenhuma partida neste período.',
      'Crowned Victories': 'Vitórias coroadas',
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
      'Best rank': 'Melhor ranque',
      'Ranked data unavailable.': 'Dados ranqueados indisponíveis.',
      'Bronze': 'Bronze',
      'Silver': 'Prata',
      'Gold': 'Ouro',
      'Platinum': 'Platina',
      'Diamond': 'Diamante',
      'Elite': 'Elite',
      'Champion': 'Campeão',
      'Combined': 'Combinado',
      'Pass level': 'Nível do passe',
      'Most used items': 'Itens mais usados',
      'Most used items unavailable.': 'Itens mais usados indisponíveis.',
      'Playing since: ': 'Joga desde: ',
      'today': 'hoje',
      'Current': 'Atual',
      'Choose a season. Taller bars mean a higher level.':
        'Escolha uma temporada. Quanto mais alta a barra, maior o nível.',
      'Used this season': 'Usados nesta temporada',
      'New in your locker': 'Novidades no seu vestiário',
      'Your best seasons': 'Suas melhores temporadas',
      'Most wins': 'Mais vitórias',
      'Best K/D': 'Melhor K/D',
      'Most time played': 'Mais tempo de jogo',
      'Highest level': 'Nível mais alto',
      'Best ranks': 'Melhores ranques',
      'Recent teammates': 'Parceiros recentes',
      'Most played with': 'Com quem você mais joga',
      'Approximate figures.': 'Valores aproximados.',
      'Epic has no reliable statistics for this season beyond level and wins.':
        'A Epic não tem estatísticas confiáveis desta temporada além do nível e das vitórias.',
      'Quests completed': 'Missões concluídas',
      'Items obtained': 'Itens obtidos',
      'Characters met': 'Personagens encontrados',
      'Crowns received': 'Coroas recebidas',
      'Save the World': 'Salve o Mundo',
      'Per match': 'Por partida',
      'Your average': 'Sua média',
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
      'Wins': 'Победы',
      'Matches': 'Матчи',
      'Win rate': 'Процент побед',
      'Eliminations': 'Устранения',
      'Time played': 'Время в игре',
      'All time': 'За всё время',
      'Recent activity': 'Недавняя активность',
      'Modes': 'Режимы',
      'Show all (': 'Показать все (',
      'Keyboard and mouse': 'Клавиатура и мышь',
      'Controller': 'Контроллер',
      'Touch': 'Сенсорный экран',
      'Account level': 'Уровень учётной записи',
      'Season': 'Сезон',
      'Level': 'Уровень',
      'Battle Pass': 'Боевой пропуск',
      'No matches in this period.': 'За этот период матчей нет.',
      'Crowned Victories': 'Победы с короной',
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
      'Best rank': 'Лучший ранг',
      'Ranked data unavailable.': 'Данные рейтинга недоступны.',
      'Bronze': 'Бронза',
      'Silver': 'Серебро',
      'Gold': 'Золото',
      'Platinum': 'Платина',
      'Diamond': 'Алмаз',
      'Elite': 'Элита',
      'Champion': 'Чемпион',
      'Combined': 'Общий',
      'Pass level': 'Уровень пропуска',
      'Most used items': 'Самые используемые предметы',
      'Most used items unavailable.': 'Самые используемые предметы недоступны.',
      'Playing since: ': 'Играет с: ',
      'today': 'сегодня',
      'Current': 'Текущий',
      'Choose a season. Taller bars mean a higher level.':
        'Выберите сезон. Чем выше столбец, тем выше уровень.',
      'Used this season': 'Использовано в этом сезоне',
      'New in your locker': 'Новое в вашем шкафчике',
      'Your best seasons': 'Ваши лучшие сезоны',
      'Most wins': 'Больше всего побед',
      'Best K/D': 'Лучший K/D',
      'Most time played': 'Больше всего времени в игре',
      'Highest level': 'Самый высокий уровень',
      'Best ranks': 'Лучшие ранги',
      'Recent teammates': 'Недавние напарники',
      'Most played with': 'С кем вы чаще играете',
      'Approximate figures.': 'Приблизительные значения.',
      'Epic has no reliable statistics for this season beyond level and wins.':
        'У Epic нет надёжной статистики за этот сезон, кроме уровня и побед.',
      'Quests completed': 'Выполнено заданий',
      'Items obtained': 'Получено предметов',
      'Characters met': 'Встречено персонажей',
      'Crowns received': 'Получено корон',
      'Save the World': 'Сражение с Бурей',
      'Per match': 'За матч',
      'Your average': 'Ваше среднее',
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
      'Wins': 'Zaferler',
      'Matches': 'Maçlar',
      'Win rate': 'Kazanma oranı',
      'Eliminations': 'Elemeler',
      'Time played': 'Oynama süresi',
      'All time': 'Tüm zamanlar',
      'Recent activity': 'Son etkinlik',
      'Modes': 'Modlar',
      'Show all (': 'Tümünü göster (',
      'Keyboard and mouse': 'Klavye ve fare',
      'Controller': 'Oyun kumandası',
      'Touch': 'Dokunmatik',
      'Account level': 'Hesap seviyesi',
      'Season': 'Sezon',
      'Level': 'Seviye',
      'Battle Pass': 'Savaş Bileti',
      'No matches in this period.': 'Bu dönemde maç yok.',
      'Crowned Victories': 'Taçlı zaferler',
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
      'Best rank': 'En iyi derece',
      'Ranked data unavailable.': 'Dereceli verileri kullanılamıyor.',
      'Bronze': 'Bronz',
      'Silver': 'Gümüş',
      'Gold': 'Altın',
      'Platinum': 'Platin',
      'Diamond': 'Elmas',
      'Elite': 'Elit',
      'Champion': 'Şampiyon',
      'Combined': 'Birleşik',
      'Pass level': 'Bilet seviyesi',
      'Most used items': 'En çok kullanılan eşyalar',
      'Most used items unavailable.': 'En çok kullanılan eşyalar kullanılamıyor.',
      'Playing since: ': 'Oyuna başlama: ',
      'today': 'bugün',
      'Current': 'Güncel',
      'Choose a season. Taller bars mean a higher level.':
        'Bir sezon seç. Çubuk ne kadar yüksekse seviye o kadar yüksektir.',
      'Used this season': 'Bu sezon kullanılanlar',
      'New in your locker': 'Dolabına yeni eklenenler',
      'Your best seasons': 'En iyi sezonların',
      'Most wins': 'En çok zafer',
      'Best K/D': 'En iyi K/D',
      'Most time played': 'En uzun oyun süresi',
      'Highest level': 'En yüksek seviye',
      'Best ranks': 'En iyi dereceler',
      'Recent teammates': 'Son takım arkadaşları',
      'Most played with': 'En çok birlikte oynadıkların',
      'Approximate figures.': 'Yaklaşık değerler.',
      'Epic has no reliable statistics for this season beyond level and wins.':
        'Epic’te bu sezon için seviye ve zaferler dışında güvenilir istatistik yok.',
      'Quests completed': 'Tamamlanan görevler',
      'Items obtained': 'Edinilen eşyalar',
      'Characters met': 'Karşılaşılan karakterler',
      'Crowns received': 'Alınan taçlar',
      'Save the World': 'Dünyayı Kurtar',
      'Per match': 'Maç başına',
      'Your average': 'Ortalaman',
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

  // Epic ID to Fortnite.GG ID; null marks an ambiguous one.
  function siteIds(catalog) {
    const map = new Map();
    for (const [key, val] of Object.entries(catalog)) {
      const k = key.toLowerCase(),
        n = Number(val);
      if (!Number.isSafeInteger(n) || n <= 0) continue;
      map.set(k, map.has(k) && map.get(k) !== n ? null : n);
    }
    return map;
  }

  function mapped(items, catalog, cosmetics, bundles) {
    const map = siteIds(catalog),
      result = new Set(),
      details = new Map(),
      skipped = new Set(),
      owned = new Set();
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

  // Exchanges the Epic token for the one that the Sprite and locker services accept.
  function eosSession(session, signal, waitMs) {
    return reach(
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
      waitMs,
    );
  }

  async function collectSprites(session, snapshot, signal) {
    if (!/^[a-f0-9]{32}$/i.test(session.account_id) || !session.access_token?.startsWith('eg1~'))
      throw spriteError('S14');
    // Public metadata is anonymous and never receives Epic credentials or IDs.
    const data = await reach('https://prod.fn-api.cc/v1/sprites', undefined, undefined, signal);
    assertRunning(signal);
    const catalog = spriteCatalog(data, snapshot);
    const auth = await eosSession(session, signal);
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

  // The site has two menus, .header-menu on wide screens and #menu on phones. Links
  // are matched by address, because the site translates their text. Signed-out
  // visitors have no Notifications entry, so the locker or shop one is used instead.
  function menuItems() {
    const links = [...document.querySelectorAll('nav a[href]')],
      leadsTo = (path) =>
        links.filter((link) => {
          // "#" links, ours included, resolve to the current page.
          if (link.getAttribute('href').startsWith('#')) return false;
          try {
            const url = new URL(link.href, siteBase);
            return url.origin === siteBase && url.pathname.replace(/\/$/, '') === path;
          } catch {
            return false;
          }
        });
    for (const path of ['/notifications', '/locker', '/shop']) {
      const found = leadsTo(path);
      if (found.length) return found;
    }
    return [];
  }

  // Copies a menu link, so the new one follows the site's style.
  function addMenuEntry(item, label, open) {
    const entry = item.cloneNode(false);
    entry.classList.remove('active');
    for (const name of ['id', 'title', 'target']) entry.removeAttribute(name);
    entry.setAttribute('href', '#');
    // The phone menu starts each entry with an emoji.
    entry.textContent = (/\p{Extended_Pictographic}/u.test(item.textContent) ? '🎯\u00a0 ' : '') + label;
    entry.addEventListener('click', (e) => {
      e.preventDefault();
      // The site may handle clicks by class name, which the copy shares.
      e.stopPropagation();
      open(e);
    });
    item.before(entry);
    return entry;
  }

  const statsEntries = new Map();
  function placeStatistics() {
    const items = menuItems();
    for (const [item, entry] of statsEntries)
      if (!entry.isConnected || !items.includes(item)) {
        entry.remove();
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
.more{margin-top:8px}
dialog.stats{width:min(1180px,100% - 24px);max-height:min(1000px,100dvh - 24px)}
.stats .groups{padding:0 0 26px;container-type:inline-size}
.st-hero{display:grid;grid-template-columns:270px minmax(0,1fr);background:radial-gradient(70% 130% at 14% 0,var(--a),transparent 70%),linear-gradient(100deg,var(--b),#24262b 96%)}
.st-hero,.st-record{--a:#7b5bff;--b:#2a2a8c}
.st-hero.st-h1,.st-record.st-h1{--a:#e2a312;--b:#8a3412}
.st-hero.st-h2,.st-record.st-h2{--a:#ff6b1a;--b:#8c1d4f}
.st-hero.st-h3,.st-record.st-h3{--a:#1c9fe0;--b:#143f8f}
.st-hero.st-h4,.st-record.st-h4{--a:#d63a8f;--b:#4b1d8a}
.st-hero.st-h5,.st-record.st-h5{--a:#1fae7a;--b:#0d4f6b}
.st-hero.st-h6,.st-record.st-h6{--a:#e0413a;--b:#5e1740}
.st-hero.st-all{--a:#d9a514;--b:#5a3b12}
.st-skin{position:relative;min-height:300px;overflow:hidden}
.st-skin img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top;mask-image:linear-gradient(#000 45%,transparent)}
.st-who{position:absolute;inset:auto 0 0;padding:0 24px 22px;font-size:14.5px;line-height:1.4;text-shadow:0 1px 8px #000,0 0 2px #000}
.st-who b{display:block;font:26px/1.1 fn,sans-serif;overflow-wrap:anywhere}
.st-who span{display:block}
.st-sum{display:flex;flex-direction:column;gap:18px;min-width:0;padding:24px 28px 22px}
.st-title{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}
.st-title h3{margin:0;font:34px/1.05 fn,sans-serif;text-transform:uppercase}
.st-title span{padding:3px 9px;border-radius:8px;background:var(--fngg-yellow,#ffe74a);color:#111;font-size:13px;font-weight:bold}
.st-when{margin-top:-12px;color:#f0e9ee;font-size:15px}
.st-when:empty{display:none}
.st-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin-top:auto}
.st-tile{padding-inline:18px 8px;border-inline-start:1px solid rgba(255,255,255,.22)}
.st-tile:first-child{padding-inline-start:0;border:0}
.st-tile b{display:block;font:clamp(30px,4.2cqi,48px)/1 fn,sans-serif;overflow-wrap:anywhere}
.st-tile span{display:block;margin-top:7px;font-weight:bold;line-height:1.2;overflow-wrap:anywhere;hyphens:auto}
.st-tile small{display:block;margin-top:3px;color:#ece6ea;font-size:13.5px;line-height:1.3}
.st-hero .note{color:#ffe9a8}
.st-facts{display:flex;flex-wrap:wrap;gap:8px}
.st-facts:empty{display:none}
.st-facts span{padding:7px 12px;border-radius:10px;background:rgba(0,0,0,.32);color:#ece6ea;font-size:15px;line-height:1.25}
.st-facts b{color:#fff}
.st-hint{padding:10px 20px 0 136px;background:#17181c;color:#b9bbbe;font-size:13px;line-height:1.3}
[dir=rtl] .st-hint{padding:10px 136px 0 20px}
.st-strip{position:sticky;top:0;z-index:3;display:flex;gap:14px;padding:10px 20px;background:#17181c}
.st-always{flex:none;width:102px;padding:6px;border:0;border-radius:12px;background:#2b2d34;color:#fff;font:bold 15px/1.2 fn-normal,sans-serif;overflow-wrap:anywhere;cursor:pointer}
.st-always:hover{background:#3a3c44}
.st-always[aria-pressed=true]{background:var(--fngg-yellow,#ffe74a);color:#111}
.st-bars{display:flex;flex:1;gap:3px;min-width:0;overflow-x:auto;scrollbar-width:none}
.st-bar{display:flex;flex:1 0 24px;flex-direction:column;justify-content:flex-end;height:80px;padding:0;border:0;border-radius:6px;background:none;color:#b9bbbe;font:12.5px/1 fn-normal,sans-serif;text-align:center;cursor:pointer}
.st-bar i{display:block;min-height:3px;border-radius:4px 4px 0 0;background:#50535e}
.st-bar span{padding:5px 0}
.st-bar:hover{color:#fff}
.st-bar:hover i{background:#8c909c}
.st-every .st-bar i{background:#c9b83f}
.st-bar[aria-pressed=true]{color:#111;font-weight:bold}
.st-bar[aria-pressed=true] i,.st-bar[aria-pressed=true] span{background:var(--fngg-yellow,#ffe74a)}
.st-bar[aria-pressed=true] span{border-radius:0 0 6px 6px}
.st-bar:focus-visible{outline:3px solid #fff;outline-offset:-3px}
.st-always:focus-visible,.st-item:focus-visible,.st-record:focus-visible,.st-mode:focus-visible{outline:3px solid #fff;outline-offset:2px}
.st-body{display:grid;grid-template-columns:minmax(0,1fr);gap:32px;padding:26px 28px 0}
.st-two{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:32px 38px}
.st-two>*{grid-column:span 6}
.st-two>.st-wide{grid-column:span 7}
.st-two>.st-wide+*{grid-column:span 5}
.st-two>:only-child{grid-column:1/-1}
.st-section{min-width:0}
.st-section>.group{flex-wrap:wrap;margin:0 0 12px}
.st-tabs{display:flex;flex-wrap:wrap;gap:6px}
.st-tabs [aria-pressed=true]{background:var(--fngg-yellow,#ffe74a);color:#111}
.st-items{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}
.st-item{position:relative;overflow:hidden;aspect-ratio:4/5;border-radius:14px;background:linear-gradient(200deg,#4a4e5c,#2b2d35);color:#fff;text-decoration:none}
.st-item img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.st-item:hover img{transform:scale(1.05)}
.st-item span{position:absolute;inset:auto 0 0;padding:30px 11px 9px;background:linear-gradient(transparent,rgba(0,0,0,.88));font-size:14.5px;line-height:1.2;overflow-wrap:anywhere}
.st-item small{display:block;margin-top:2px;color:#dcddde;font-size:13px}
.st-small{grid-template-columns:repeat(8,minmax(0,1fr));gap:10px}
.st-small .st-item{aspect-ratio:1;border-radius:12px}
.st-small .st-item span{padding:22px 8px 7px;font-size:13px}
.st-small .more{grid-column:1/-1;justify-self:start}
.st-row{border-top:1px solid #383a42}
.group+.st-row{border:0}
.st-mode{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr) repeat(3,minmax(0,66px)) 10px;align-items:center;gap:12px;padding:10px 0;font-size:15.5px;line-height:1.25;list-style:none;cursor:pointer}
.st-mode::-webkit-details-marker{display:none}
.st-mode>*{min-width:0;overflow-wrap:anywhere}
.st-mode span:not(.st-meter){text-align:end}
.st-mode small{display:block;color:#b9bbbe;font-size:12px;line-height:1.15;hyphens:auto}
.st-open{width:7px;height:7px;border:solid #b9bbbe;border-width:2px 2px 0 0;transform:rotate(45deg)}
[dir=rtl] .st-open{transform:rotate(-135deg)}
[open] .st-open,[dir=rtl] [open] .st-open{transform:rotate(135deg)}
.st-detail{display:flex;flex-wrap:wrap;gap:6px 22px;padding:0 0 13px;color:#c7c9cd;font-size:14.5px}
.st-detail b{color:#fff}
.st-meter{display:block;height:8px;border-radius:4px;background:#3a3c44;overflow:hidden}
.st-meter i{display:block;height:100%;border-radius:4px;background:var(--fngg-yellow,#ffe74a)}
.st-rank{display:flex;align-items:center;gap:13px;padding:8px 0}
.st-rank>div{flex:1;min-width:0}
.st-line{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.st-line small{text-align:end}
.st-rank small,.st-last small{color:#b9bbbe;font-size:13.5px}
.st-rank .st-meter{height:6px;margin-top:6px}
.st-line~small{display:block;margin-top:5px}
.st-badge{flex:none;display:grid;place-items:center;width:44px;height:49px;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);font:16px/1 fn,sans-serif;text-shadow:0 1px 2px rgba(0,0,0,.6);background:linear-gradient(#d99a63,#8a5230)}
.st-r1{background:linear-gradient(#c5cad1,#7d848e)}
.st-r2{background:linear-gradient(#f2c84b,#a87a13)}
.st-r3{background:linear-gradient(#7fd0dd,#2f8296)}
.st-r4{background:linear-gradient(#6f9bff,#2a4fb8)}
.st-r5{background:linear-gradient(#8b93a1,#3a3f4a)}
.st-r6{background:linear-gradient(#ff8a4a,#b32d1f)}
.st-r7{background:linear-gradient(#c77bff,#5f25a8)}
.st-last{display:flex;align-items:center;gap:13px;padding:10px 0}
.st-last div{flex:1;min-width:0;line-height:1.3;overflow-wrap:anywhere}
.st-last small{display:block}
.st-last>b{flex:none;max-width:50%;text-align:end}
.st-last>i{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:linear-gradient(200deg,#5b606e,#363943);font:17px/1 fn,sans-serif}
.st-pairs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:38px}
.st-pairs>.group{grid-column:1/-1}
.st-pairs>.group+*+*{border:0}
.st-records{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.st-record{padding:15px 17px;border:0;border-radius:14px;background:linear-gradient(130deg,var(--a),var(--b));color:#fff;font:inherit;text-align:start;text-shadow:0 1px 3px rgba(0,0,0,.45);cursor:pointer}
.st-record:hover{filter:brightness(1.12)}
.st-record small{display:block;font-size:14px;line-height:1.25;overflow-wrap:anywhere}
.st-record b{display:block;margin:5px 0 4px;font:32px/1 fn,sans-serif}
@container(max-width:860px){
 .st-hero{grid-template-columns:minmax(0,1fr)}
 .st-skin{min-height:210px}
 .st-skin img{inset:0 0 0 auto;width:62%;mask-image:linear-gradient(#000 45%,transparent),linear-gradient(to left,#000 60%,transparent);mask-composite:intersect}
 [dir=rtl] .st-skin img{inset:0 auto 0 0;mask-image:linear-gradient(#000 45%,transparent),linear-gradient(to right,#000 60%,transparent)}
 .st-who{padding:0 18px 4px}
 .st-sum{padding:14px 18px 18px}
 .st-title h3{font-size:29px}
 .st-tiles{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 0}
 .st-tile:nth-child(odd){padding-inline-start:0;border:0}
 .st-tile b{font-size:40px}
 .st-facts span{font-size:14px}
 .st-hint{padding:10px 14px 0}[dir=rtl] .st-hint{padding:10px 14px 0}
 .st-strip{gap:10px;padding:8px 0 8px 12px}[dir=rtl] .st-strip{padding:8px 12px 8px 0}
 .st-always{width:78px;font-size:14px}
 .st-bars{padding-inline-end:12px}
 .st-bar{flex:0 0 32px;height:66px}
 .st-body{gap:30px;padding:22px 18px 0}
 .st-two{display:block}
 .st-two>*+*{margin-top:30px}
 .st-items:not(.st-small){display:flex;margin:0 -18px;padding:0 18px;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x proximity;scroll-padding:18px}
 .st-items:not(.st-small) .st-item{flex:0 0 138px;scroll-snap-align:start}
 .st-small{grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
 .st-mode{grid-template-columns:minmax(0,1fr) repeat(3,minmax(0,54px)) 10px;gap:6px 8px}
 .st-mode .st-meter{grid-area:2/1/3/5;height:6px}
 .st-open{grid-area:1/5/2/6}
 .st-pairs{display:block}
 .st-pairs>.group+*+*{border-top:1px solid #383a42}
 .st-records{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
}
@media(prefers-reduced-motion:reduce){.st-item:hover img{transform:none}}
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
    header.hidden = status.hidden = false;
    count.textContent = '';
    grid.replaceChildren();
    unownedRow.replaceChildren();
    dialog.classList.remove('wide', 'stats');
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

  function cosmeticKinds() {
    return [
      ['athenacharacter', tr('Outfits', 'Costumi')],
      ['athenabackpack', tr('Back Blings', 'Dorsi decorativi')],
      ['athenapickaxe', tr('Pickaxes', 'Picconi')],
      ['athenadance', tr('Emotes', 'Emote')],
      ['athenaglider', tr('Gliders', 'Deltaplani')],
      ['athenaitemwrap', tr('Wraps', 'Coperture')],
      ['athenaloadingscreen', tr('Loading Screens', 'Schermate di caricamento')],
      ['athenamusicpack', tr('Music', 'Musica')],
      ['athenaskydivecontrail', tr('Contrails', 'Scie')],
    ];
  }

  // Emoticons, sprays and toys share the emote type, so they are left out by ID.
  function cosmeticId(templateId) {
    const [kind, id] = String(templateId || '')
      .toLowerCase()
      .split(':');
    return id && !/^(emoji|emoticon|spid|spray|toy)/.test(id) ? { kind, id } : null;
  }

  function cosmeticCount(items) {
    const kinds = new Set(cosmeticKinds().map(([kind]) => kind)),
      owned = new Set();
    for (const item of Object.values(items)) {
      const cosmetic = cosmeticId(item?.templateId);
      if (cosmetic && item.quantity !== 0 && kinds.has(cosmetic.kind))
        owned.add(cosmetic.kind + ':' + cosmetic.id);
    }
    return owned.size;
  }

  // What the locker service says is equipped now, and how often each cosmetic was used.
  // Epic does not say what one use is or since when it counts.
  function lockerUse(items, usage, account) {
    const group = items?.activeLoadoutGroup,
      slots = group?.accountId === account && group.loadouts?.['CosmeticLoadout:LoadoutSchema_Character'],
      outfit = (Array.isArray(slots?.loadoutSlots) ? slots.loadoutSlots : []).find((x) =>
        /:LoadoutSlot_Character$/i.test(String(x?.slotTemplate)),
      ),
      used = [];
    for (const [key, value] of Object.entries(object(usage?.cosmeticUsage) ? usage.cosmeticUsage : {})) {
      const cosmetic = cosmeticId(key),
        count = value?.usageCounter;
      if (cosmetic && Number.isSafeInteger(count) && count > 0)
        used.push({ ...cosmetic, count, last: Date.parse(value.lastUsedTimestamp) || 0 });
    }
    return {
      outfit: cosmeticId(outfit?.equippedItemId)?.id || null,
      used: used.sort((a, b) => b.count - a.count || a.id.localeCompare(b.id)),
    };
  }

  async function collectLocker(session, signal) {
    const auth = await eosSession(session, signal, config.optionalWaitMs);
    assertRunning(signal);
    if (!auth.access_token || auth.deployment_id !== spriteDeployment)
      throw Error(tr('Invalid session', 'Sessione non valida'));
    const read = (path) =>
      reach(
        'https://fngw-svc-gc-livefn.ol.epicgames.com/api/locker/v4/' +
          spriteDeployment +
          '/account/' +
          encodeURIComponent(session.account_id) +
          path,
        'Bearer ' + auth.access_token,
        undefined,
        signal,
        config.optionalWaitMs,
      );
    // One after the other, so that a browser asking for permission asks once.
    const items = await read('/items');
    assertRunning(signal);
    const usage = await read('/cosmetic-usage');
    assertRunning(signal);
    return lockerUse(items, usage, session.account_id);
  }

  const dayMs = 86400000;

  // Epic moved many items and quests in bulk, which left them all with the same date.
  // A day that holds a large share of everything says nothing about when they were earned.
  function withoutBulkDays(list) {
    const days = new Map(),
      day = ({ time }) => Math.floor(time / dayMs);
    for (const x of list) days.set(day(x), (days.get(day(x)) || 0) + 1);
    return list.filter((x) => days.get(day(x)) <= Math.max(50, list.length * 0.15));
  }

  const seasonAt = (starts, time) =>
    [...starts].sort((a, b) => b[1] - a[1]).find(([, start]) => start <= time)?.[0];

  // Cosmetics by the season in which they reached the locker, newest first.
  function obtainedItems(items, starts) {
    const kinds = cosmeticKinds().map(([kind]) => kind),
      found = new Map(),
      seasons = new Map();
    for (const item of Object.values(items)) {
      const cosmetic = cosmeticId(item?.templateId),
        time = Date.parse(item?.attributes?.creation_time);
      if (cosmetic && kinds.includes(cosmetic.kind) && item.quantity !== 0 && time > 1.5e12)
        found.set(cosmetic.kind + ':' + cosmetic.id, { ...cosmetic, time });
    }
    for (const x of withoutBulkDays([...found.values()])) {
      const season = seasonAt(starts, x.time);
      if (!season) continue;
      if (!seasons.has(season)) seasons.set(season, []);
      seasons.get(season).push(x);
    }
    for (const list of seasons.values())
      list.sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || b.time - a.time);
    return seasons;
  }

  // Quests outside a bundle are mostly internal bookkeeping that the game never shows.
  // Epic deletes older ones, so this only makes sense for the current season.
  function questsDone(items, start) {
    const done = Object.values(items)
      .filter(
        ({ templateId, attributes } = {}) =>
          /^quest:/i.test(String(templateId)) &&
          attributes?.quest_state === 'Claimed' &&
          attributes.challenge_bundle_id,
      )
      .map(({ attributes }) => ({ time: Date.parse(attributes.last_state_change_time) }))
      .filter((x) => x.time > 1.5e12);
    return withoutBulkDays(done).filter((x) => x.time >= start).length;
  }

  // Epic counts what two accounts did together, without saying what one unit is. The
  // time belongs to the latest event of any kind, so only shared play gives a date.
  function teammates(data, account) {
    const people = new Map();
    for (const x of Array.isArray(data?.aggregatedInteractions) ? data.aggregatedInteractions : []) {
      const id = x?.toAccountId,
        count = x?.interactionCount,
        latest = x?.latestInteraction || {};
      if (typeof id !== 'string' || !id || id === account || !Number.isSafeInteger(count) || count <= 0)
        continue;
      // Removed friends stay in Epic's list.
      if (latest.interactionType === 'FriendshipDelete') continue;
      const together = ['GamePlayed', 'PartyJoined'].includes(latest.interactionType);
      people.set(id, { id, count, last: (together && Number(latest.happenedAt)) || 0 });
    }
    return [...people.values()].sort((a, b) => b.count - a.count);
  }

  async function collectTeam(session, signal) {
    const read = (url) =>
      reach(url, 'Bearer ' + session.access_token, undefined, signal, config.optionalWaitMs);
    const people = teammates(
      await read(
        'https://interactions-service-prod.ol.epicgames.com/api/v2/interactions/aggregated/Fortnite/' +
          encodeURIComponent(session.account_id) +
          '?limit=200',
      ),
      session.account_id,
    );
    assertRunning(signal);
    // Names are asked only for the people that can be shown.
    const recent = [...people].sort((a, b) => b.last - a.last).slice(0, 8),
      shown = [...new Set([...people.slice(0, 8), ...recent])];
    if (!shown.length) return [];
    const accounts = await read(
        epicBase +
          '/account/api/public/account?' +
          shown.map(({ id }) => 'accountId=' + encodeURIComponent(id)).join('&'),
      ),
      names = new Map((Array.isArray(accounts) ? accounts : []).map((x) => [x?.id, x?.displayName]));
    assertRunning(signal);
    return shown
      .map(({ id, count, last }) => ({ name: names.get(id), count, last }))
      .filter((x) => typeof x.name === 'string' && x.name.trim())
      .sort((a, b) => b.count - a.count);
  }

  // Save the World progress and the characters met this season, when Epic has them.
  async function collectExtras(session, current, signal) {
    const read = (id) =>
        epicProfile(session, id, signal).catch((error) => {
          if (signal.aborted) throw error;
          return null;
        }),
      [campaign, collections] = await Promise.all([read('campaign'), read('collections')]),
      { level, matches_played: matches } = campaign?.stats?.attributes || {},
      season = Number(String(collections?.stats?.attributes?.current_season).match(/(\d+)$/)?.[1]),
      met = Object.values(collections?.items || {}).filter(
        ({ templateId, attributes } = {}) =>
          /^collectablecharacter:/i.test(String(templateId)) &&
          Array.isArray(attributes?.collected) &&
          attributes.collected.length,
      );
    return {
      world: Number.isSafeInteger(matches) && matches > 0 ? { matches, level } : null,
      met: season === current ? met.length : 0,
    };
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

  // First day of each season, starting from the first one. Epic's list of ranked
  // seasons corrects the hour and adds the seasons that began after the last entry.
  const seasonDays = Object.freeze([
    ...['2017-10-25', '2017-12-14', '2018-02-22', '2018-05-01', '2018-07-12', '2018-09-27', '2018-12-06'],
    ...['2019-02-28', '2019-05-09', '2019-08-01', '2019-10-15', '2020-02-20', '2020-06-17', '2020-08-27'],
    ...['2020-12-02', '2021-03-16', '2021-06-08', '2021-09-13', '2021-12-05', '2022-03-20', '2022-06-05'],
    ...['2022-09-18', '2022-12-04', '2023-03-10', '2023-06-09', '2023-08-25', '2023-11-03', '2023-12-03'],
    ...['2024-03-09', '2024-05-24', '2024-08-16', '2024-11-02', '2024-12-01', '2025-02-21', '2025-05-02'],
    ...['2025-06-07', '2025-08-07', '2025-11-01', '2025-11-30', '2026-03-19', '2026-06-06', '2026-08-20'],
  ]);

  function seasonStarts(tracks) {
    // Seasons begin after a few hours of maintenance.
    const starts = new Map(seasonDays.map((day, index) => [index + 1, Date.parse(day) + 8 * 3600000])),
      begins = new Map();
    for (const x of Array.isArray(tracks) ? tracks : []) {
      // The other ranked modes can begin in the middle of a season.
      if (!/^ranked[-_](br|zb)([-_]combined)?$/i.test(String(x?.rankingType))) continue;
      const number = Number(String(x.leaderboardTrackingEventId).match(/_season(\d+)$/i)?.[1]),
        begin = Date.parse(x.beginTime);
      if (number && begin > 1.5e12 && !(begins.get(number) <= begin)) begins.set(number, begin);
    }
    for (const [number, begin] of begins)
      if (!starts.has(number) || Math.abs(begin - starts.get(number)) <= 3 * dayMs) starts.set(number, begin);
    return starts;
  }

  // Ranks belong to the season in which they were last played.
  function seasonRanks(progress, starts, account) {
    const groups = new Map();
    for (const x of progress) {
      const season = seasonAt(starts, Date.parse(x?.lastUpdated));
      if (!season) continue;
      if (!groups.has(season)) groups.set(season, []);
      groups.get(season).push(x);
    }
    return new Map([...groups].map(([season, list]) => [season, rankedModes(list, account)]));
  }

  // Epic compares snapshots of the totals, so asking for one season directly can give
  // wrong figures. Subtracting two totals that start at the same time does not.
  function windowRows(later, earlier) {
    const before = new Map(earlier.map((x) => [x.input + ':' + x.playlist, x.counters]));
    return later.map(({ input, playlist, counters }) => {
      const old = before.get(input + ':' + playlist) || {},
        left = {};
      for (const [metric, value] of Object.entries(counters))
        if (metric !== 'lastmodified') left[metric] = Math.max(0, value - (old[metric] || 0));
      return { input, playlist, counters: left };
    });
  }

  async function collectStats(session, signal) {
    const profile = await epicProfile(session, 'athena', signal),
      attributes = object(profile.stats?.attributes) ? profile.stats.attributes : {},
      current = attributes.season_num;
    status.textContent = tr('Loading statistics…', 'Carico le statistiche…');
    const load = async (start, end, waitMs) => {
      const data = await reach(
        'https://statsproxy-public-service-live.ol.epicgames.com/statsproxy/api/statsv2/account/' +
          encodeURIComponent(session.account_id) +
          (end
            ? '?startTime=' + Math.floor(start / 1000) + '&endTime=' + Math.floor(end / 1000)
            : '?startTime=0&endTime=9223372036854775807'),
        'Bearer ' + session.access_token,
        undefined,
        signal,
        waitMs,
      );
      assertRunning(signal);
      if (data.accountId !== session.account_id || !object(data.stats))
        throw Error(tr('Statistics unavailable.', 'Statistiche non disponibili.'));
      return data.stats;
    };
    let stats;
    try {
      stats = await load();
    } catch (error) {
      if (signal.aborted) throw error;
      // Epic answers 204 when it does not share the statistics.
      if (error.status === 204) throw Error(tr('Statistics unavailable.', 'Statistiche non disponibili.'));
      throw error;
    }
    const optional = (promise) =>
        promise.catch((error) => {
          if (signal.aborted) throw error;
          return { error: error.message };
        }),
      habanero = async (path) => {
        const list = await optional(
          reach(
            'https://fn-service-habanero-live-public.ogs.live.on.epicgames.com/api/v1/games/fortnite/' + path,
            'Bearer ' + session.access_token,
            undefined,
            signal,
            config.optionalWaitMs,
          ),
        );
        return Array.isArray(list) ? list : null;
      };
    const [progress, tracks, locker, team, extras] = await Promise.all([
      habanero('trackprogress/' + encodeURIComponent(session.account_id)),
      habanero('tracks/query'),
      optional(collectLocker(session, signal)),
      optional(collectTeam(session, signal)),
      collectExtras(session, current, signal),
    ]);
    assertRunning(signal);
    const rows = statRows(stats),
      starts = seasonStarts(tracks),
      seasons = seasonHistory(attributes.past_seasons, stats, current, attributes.past_season_passes);
    if (Number.isSafeInteger(current) && current > 0)
      seasons.unshift({
        number: current,
        level: attributes.level,
        wins: attributes.season?.numWins,
        ...(typeof attributes.book_purchased === 'boolean' && { purchased: attributes.book_purchased }),
      });
    // Runs a few requests at a time, and gives up when Epic keeps refusing them.
    let failures = 0;
    const each = (queue, task) =>
      Promise.all(
        Array.from({ length: 6 }, async () => {
          while (queue.length && failures < 3) {
            const x = queue.shift();
            try {
              await task(x);
            } catch (error) {
              if (signal.aborted) throw error;
              failures++;
            }
          }
        }),
      );
    // The totals at the start of each season and of the next one.
    const totals = new Map(),
      created = Date.parse(profile.created),
      ends = [
        ...new Set(
          seasons.flatMap(({ number }) => [
            starts.get(number),
            number === current ? undefined : starts.get(number + 1),
          ]),
        ),
      ].filter(Boolean),
      asked = ends.filter((end) => !(end <= created));
    for (const end of ends) if (end <= created) totals.set(end, []);
    await each([...asked], async (end) =>
      totals.set(end, statRows(await load(Date.parse(seasonDays[0]), end, config.optionalWaitMs))),
    );
    assertRunning(signal);
    // Past totals that all equal today's mean that Epic ignored the dates.
    const matches = statTotal(rows).matches,
      ignored =
        asked.length > 1 && matches > 0 && [...totals.values()].every((x) => statTotal(x).matches >= matches);
    for (const season of seasons) {
      const later = season.number === current ? rows : totals.get(starts.get(season.number + 1)),
        earlier = totals.get(starts.get(season.number));
      season.rows = later && earlier && !ignored ? windowRows(later, earlier) : null;
    }
    // Epic's snapshots do not always match the change of season. The profile knows the
    // wins of each season, so they tell which figures to trust. Where the subtraction is
    // off, the season asked for directly is sometimes right.
    const off = (season, list = season.rows) =>
      list && Number.isSafeInteger(season.wins) ? Math.abs(statTotal(list).wins - season.wins) : Infinity;
    if (!ignored)
      await each(
        seasons.filter(
          (x) =>
            x.number !== current &&
            Number.isSafeInteger(x.wins) &&
            starts.get(x.number) &&
            starts.get(x.number + 1) &&
            off(x),
        ),
        async (season) => {
          const direct = windowRows(
            statRows(
              await load(starts.get(season.number), starts.get(season.number + 1), config.optionalWaitMs),
            ),
            [],
          );
          if (off(season, direct) < off(season)) season.rows = direct;
        },
      );
    assertRunning(signal);
    for (const season of seasons) {
      const gap = off(season),
        // The statistics of the season in progress lag behind the profile.
        limit = season.number === current ? Math.max(2, season.wins * 0.25) : Math.max(1, season.wins * 0.05);
      if (gap > limit) season.rows = null;
      season.rough = season.number !== current && !!season.rows && gap > 0;
    }
    return {
      profile,
      rows,
      seasons,
      starts,
      current,
      locker,
      team: Array.isArray(team) ? team : [],
      extras,
      ranked: progress && {
        all: rankedModes(progress, session.account_id),
        seasons: seasonRanks(progress, starts, session.account_id),
      },
    };
  }

  // One page per season, plus one for all time. Everything on a page belongs to it, so
  // what Epic only counts in total appears on the all-time page alone. `lists` holds the
  // public data that gives names and links to Epic's IDs.
  function showStats({ profile, rows, seasons, starts, current, ranked, locker, team, extras }, name, lists) {
    const attributes = object(profile.stats?.attributes) ? profile.stats.attributes : {},
      mode = modeNames(lists.playlists),
      sites = siteIds(object(lists.catalog) ? lists.catalog : {}),
      names = new Map(
        (Array.isArray(lists.cosmetics) ? lists.cosmetics : []).map((x) => [
          String(x?.id || '').toLowerCase(),
          x?.name,
        ]),
      ),
      format = (options) => {
        const formatter = new Intl.NumberFormat(lang, options);
        return (value) => formatter.format(value);
      },
      number = format({ maximumFractionDigits: 0 }),
      ratio = format({ minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      decimal = format({ maximumFractionDigits: 1 }),
      percent = format({ style: 'percent', maximumFractionDigits: 1 }),
      unit = (value, name, unitDisplay) =>
        format({ style: 'unit', unit: name, unitDisplay, maximumFractionDigits: 0 })(value),
      // The short form of hours is too long for a phone in some languages.
      played = (minutes) =>
        minutes < 60 ? unit(minutes, 'minute', 'short') : unit(minutes / 60, 'hour', 'narrow'),
      whole = (value) => Number.isSafeInteger(value) && value >= 0,
      fullDate = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', year: 'numeric' }),
      relative = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }),
      midnight = (time) => new Date(time).setHours(0, 0, 0, 0),
      ago = (time) => {
        const days = Math.round((midnight(Date.now()) - midnight(time)) / dayMs);
        if (days < 0 || days > 30) return fullDate.format(time);
        return days < 7 ? relative.format(-days, 'day') : relative.format(-Math.floor(days / 7), 'week');
      },
      deaths = (x) => x.kills / Math.max(1, x.matches - x.wins),
      seasonName = (x) => tr('Season', 'Stagione') + ' ' + x.number,
      levelOf = (x) => (whole(x.level) ? x.level : Math.floor(x.pass || 0)),
      lifetime = statTotal(rows),
      obtained = obtainedItems(profile.items, starts),
      begin = starts.get(current) || Infinity;

    function box(cls, ...nodes) {
      const node = el('div', '', cls);
      node.append(...nodes.filter(Boolean));
      return node;
    }
    function heading(label, ...rest) {
      return box('group', el('h3', label), ...rest);
    }
    function section(cls, head, ...nodes) {
      return box('st-section' + cls, head, ...nodes);
    }
    function fact(label, value) {
      const node = el('span', label + ' ');
      node.append(el('b', value));
      return node;
    }
    function meter(share) {
      const node = el('span', '', 'st-meter'),
        fill = el('i');
      fill.style.width = Math.min(100, Math.max(0, share * 100)) + '%';
      node.append(fill);
      return node;
    }
    // Rows past the limit stay hidden behind a button.
    function limited(nodes, limit) {
      if (nodes.length <= limit) return nodes;
      const hidden = nodes.slice(limit),
        more = el('button', tr('Show all (', 'Mostra tutto (') + nodes.length + ')', 'sprite-chip more');
      for (const node of hidden) node.hidden = true;
      more.onclick = () => {
        for (const node of hidden) node.hidden = false;
        more.hidden = true;
      };
      return [...nodes, more];
    }

    function modeRow(x, list, most) {
      const node = el('details', '', 'st-row'),
        head = el('summary', '', 'st-mode'),
        cell = (value, label) => {
          const span = el('span', value);
          span.append(el('small', label));
          return span;
        };
      head.append(
        el('b', x.name),
        meter(x.matches / Math.max(1, most)),
        cell(number(x.matches), tr('Matches', 'Partite')),
        cell(number(x.wins), tr('Wins', 'Vittorie reali')),
        cell(ratio(deaths(x)), 'K/D'),
        el('i', '', 'st-open'),
      );
      const devices = statGroups(list, deviceName).filter((device) => device.matches);
      node.append(
        head,
        box(
          'st-detail',
          fact(tr('Win rate', 'Percentuale di vittorie'), percent(x.matches ? x.wins / x.matches : 0)),
          fact(tr('Eliminations', 'Eliminazioni'), number(x.kills)),
          fact(tr('Time played', 'Tempo di gioco'), played(x.minutes)),
          ...[...x.places]
            .sort((a, b) => a[0] - b[0])
            .map(([place, value]) => fact('Top ' + place, number(value))),
          ...devices.map((device) => fact(device.name, percent(device.matches / Math.max(1, x.matches)))),
        ),
      );
      return node;
    }
    function modesSection(chosen) {
      const groups = statGroups(chosen, mode);
      if (!groups.length) return null;
      const nodes = groups.map((x) =>
        modeRow(
          x,
          chosen.filter((row) => mode(row) === x.name),
          groups[0].matches,
        ),
      );
      nodes[0].open = true;
      return section(' st-wide', heading(tr('Modes', 'Modalità')), ...limited(nodes, 6));
    }

    // A season shows the rank it ended with; all time shows the best one ever reached.
    function rankRow(x, best) {
      const division = best ? x.best : x.division,
        tier = division < 15 ? Math.floor(division / 3) : division - 10,
        title = el('b', rankName(division)),
        body = box('', box('st-line', title, el('small', x.name)));
      if (!best && division === 17) {
        // Unreal has a leaderboard place instead of progress.
        if (whole(x.place) && x.place) title.textContent += ' #' + number(x.place);
      } else if (!best && x.progress >= 0 && x.progress <= 1) body.append(meter(x.progress));
      if (!best && x.best > division)
        body.append(el('small', tr('Best rank', 'Grado migliore') + ': ' + rankName(x.best)));
      return box(
        'st-rank',
        el(
          'span',
          division < 15 ? ['I', 'II', 'III'][division % 3] : rankName(division)[0],
          'st-badge st-r' + tier,
        ),
        body,
      );
    }
    function ranksSection(season) {
      const head = heading(season ? tr('Ranked', 'Classificate') : tr('Best ranks', 'Gradi migliori'));
      if (!ranked)
        return section(
          '',
          head,
          el('div', tr('Ranked data unavailable.', 'Dati delle classificate non disponibili.'), 'note'),
        );
      const list = [...((season ? ranked.seasons.get(season.number) : ranked.all) || [])].sort((a, b) =>
        season
          ? b.division - a.division || (b.progress || 0) - (a.progress || 0)
          : b.best - a.best || b.played - a.played,
      );
      if (!list.length) return null;
      return section(
        '',
        head,
        ...limited(
          list.map((x) => rankRow(x, !season)),
          6,
        ),
      );
    }

    // Opens the item on Fortnite.GG, leaving the statistics on screen.
    function itemCard(x, note) {
      const link = el('a', '', 'st-item'),
        icon = el('img'),
        label = el('span', names.get(x.id) || x.id);
      link.href = '/cosmetics?id=' + sites.get(x.id);
      link.target = '_blank';
      link.rel = 'noopener';
      icon.src = '/img/items/' + sites.get(x.id) + '/icon.jpg';
      icon.alt = '';
      icon.loading = 'lazy';
      if (note) label.append(el('small', note));
      link.append(icon, label);
      return link;
    }
    // All time counts the uses; the current season can only tell the latest one.
    function usedSection(season) {
      const label = season
        ? tr('Used this season', 'Usati in questa stagione')
        : tr('Most used items', 'Oggetti più usati');
      if (locker.error || !sites.size)
        return section(
          '',
          heading(label),
          el(
            'div',
            tr('Most used items unavailable.', 'Oggetti più usati non disponibili.') +
              (locker.error ? ' (' + locker.error + ')' : ''),
            'note',
          ),
        );
      // Default items have no page on Fortnite.GG.
      const known = locker.used.filter((x) => sites.get(x.id) && (!season || x.last >= begin));
      if (season) known.sort((a, b) => b.last - a.last);
      const kinds = cosmeticKinds()
        .map(([kind, label]) => ({ label, list: known.filter((x) => x.kind === kind).slice(0, 6) }))
        .filter((x) => x.list.length)
        .slice(0, 5);
      if (!kinds.length) return null;
      const tabs = el('div', '', 'st-tabs'),
        list = el('div', '', 'st-items');
      function show(kind) {
        for (const [index, tab] of [...tabs.children].entries())
          tab.setAttribute('aria-pressed', String(kinds[index] === kind));
        list.replaceChildren(
          ...kind.list.map((x) => itemCard(x, season ? ago(x.last) : number(x.count) + '×')),
        );
      }
      for (const kind of kinds) {
        const tab = el('button', kind.label, 'sprite-chip');
        tab.onclick = () => show(kind);
        tabs.append(tab);
      }
      show(kinds[0]);
      return section('', heading(label, tabs), list);
    }
    function newItemsSection(season) {
      const all = obtained.get(season.number) || [],
        list = all.filter((x) => sites.get(x.id));
      if (!list.length) return null;
      return section(
        '',
        heading(tr('New in your locker', 'Arrivati nell’armadietto')),
        box(
          'st-items st-small',
          ...limited(
            list.map((x) => itemCard(x)),
            8,
          ),
        ),
      );
    }

    function listRow(title, note, value, letter) {
      const text = box('', el('b', title));
      if (note) text.append(el('small', note));
      return box('st-row st-last', letter && el('i', letter), text, value && el('b', value));
    }
    function recentSection() {
      const list = statGroups(rows, mode)
        // Seconds since the epoch; ignore anything that cannot be a match date.
        .filter((x) => x.modified * 1000 >= begin && x.modified * 1000 < Date.now() + dayMs)
        .sort((a, b) => b.modified - a.modified)
        .slice(0, 6);
      if (!list.length) return null;
      return section(
        '',
        heading(tr('Recent activity', 'Giocate di recente')),
        ...list.map((x) => listRow(x.name, '', ago(x.modified * 1000))),
      );
    }
    function teamSection(season) {
      const list = season
        ? team.filter((x) => x.last >= begin && x.last < Date.now() + dayMs).sort((a, b) => b.last - a.last)
        : team;
      if (!list.length) return null;
      return section(
        season ? '' : ' st-pairs',
        heading(
          season
            ? tr('Recent teammates', 'In squadra di recente')
            : tr('Most played with', 'Con chi giochi di più'),
        ),
        ...list
          .slice(0, season ? 6 : 8)
          .map((x) =>
            listRow(
              x.name,
              !season && x.last > 1.5e12 ? ago(x.last) : '',
              season ? ago(x.last) : number(x.count) + '×',
              [...x.name.trim()][0].toUpperCase(),
            ),
          ),
      );
    }

    // The records lead to their season.
    function recordsSection() {
      const list = seasons.map((x) => ({ season: x, ...(x.rows ? statTotal(x.rows) : {}) })),
        // A handful of matches would make a meaningless record.
        long = list.filter((x) => x.matches >= 25),
        best = (from, value) => from.reduce((a, b) => (a && value(a) >= value(b) ? a : b), null),
        cards = [];
      const add = (label, from, value, show) => {
        const x = best(from, value);
        if (!x || !(value(x) > 0)) return;
        const card = el('button', '', 'st-record ' + theme(x.season));
        card.append(el('small', label), el('b', show(value(x))), el('small', seasonName(x.season)));
        card.onclick = () => render(x.season);
        cards.push(card);
      };
      add(
        tr('Most wins', 'Più vittorie'),
        list.filter((x) => whole(x.season.wins)),
        (x) => x.season.wins,
        number,
      );
      add(tr('Best K/D', 'K/D più alto'), long, deaths, ratio);
      add(tr('Most time played', 'Più ore di gioco'), long, (x) => x.minutes, played);
      add(tr('Highest level', 'Livello più alto'), list, (x) => levelOf(x.season), number);
      if (seasons.length < 2 || !cards.length) return null;
      return section(
        '',
        heading(tr('Your best seasons', 'Le tue stagioni migliori')),
        box('st-records', ...cards),
      );
    }

    const theme = (season) => (season ? 'st-h' + (season.number % 7) : 'st-all'),
      skin = el('div', '', 'st-skin'),
      who = box('st-who', el('b', name)),
      created = Date.parse(profile.created),
      outfit = sites.get(locker.outfit);
    if (outfit) {
      const icon = el('img');
      icon.src = '/img/items/' + outfit + '/icon.jpg';
      icon.alt = names.get(locker.outfit) || '';
      skin.append(icon);
    }
    if (whole(attributes.accountLevel))
      who.append(el('span', tr('Account level', 'Livello account') + ': ' + number(attributes.accountLevel)));
    if (created)
      who.append(el('span', tr('Playing since: ', 'Gioca dal ') + new Date(created).getUTCFullYear()));
    skin.append(who);

    const hero = el('div'),
      heroTitle = el('div', '', 'st-title'),
      when = el('div', '', 'st-when'),
      tiles = el('div', '', 'st-tiles'),
      warning = el('div', '', 'note'),
      facts = el('div', '', 'st-facts'),
      strip = el('div', '', 'st-strip'),
      always = el('button', tr('All time', 'Sempre'), 'st-always'),
      bars = el('div', '', 'st-bars'),
      body = el('div', '', 'st-body'),
      ordered = [...seasons].reverse(),
      top = Math.max(1, ...seasons.map(levelOf));
    hero.append(skin, box('st-sum', heroTitle, when, tiles, warning, facts));
    bars.setAttribute('role', 'group');
    bars.setAttribute('aria-label', tr('Season', 'Stagione'));
    for (const x of ordered) {
      const bar = el('button', '', 'st-bar'),
        fill = el('i'),
        level = levelOf(x);
      fill.style.height = (level / top) * 60 + '%';
      bar.title = seasonName(x) + (level ? ' · ' + tr('Level', 'Livello') + ' ' + number(level) : '');
      bar.setAttribute('aria-label', bar.title);
      bar.onclick = () => render(x);
      bar.append(fill, el('span', String(x.number)));
      bars.append(bar);
    }
    always.onclick = () => render(null);
    strip.append(always, bars);

    function tile(value, label, ...notes) {
      return box('st-tile', el('b', value), el('span', label), ...notes.map((x) => el('small', x)));
    }
    function allTimeFacts() {
      const crown = Object.values(profile.items).find((item) =>
          /^victorycrown:/i.test(String(item?.templateId)),
        )?.attributes?.victory_crown_account_data,
        passes = seasons.filter((x) => x.purchased).length,
        found = [];
      if (seasons.length) found.push(fact(tr('Seasons played', 'Stagioni giocate'), number(seasons.length)));
      if (passes) found.push(fact(tr('Battle Pass', 'Pass Battaglia'), number(passes)));
      const cosmetics = cosmeticCount(profile.items);
      if (cosmetics) found.push(fact(tr('Cosmetics owned', 'Cosmetici posseduti'), number(cosmetics)));
      if (crown?.total_victory_crowns_bestowed_count > 0)
        found.push(
          fact(tr('Crowns received', 'Corone ricevute'), number(crown.total_victory_crowns_bestowed_count)),
        );
      if (extras.world)
        found.push(
          fact(
            tr('Save the World', 'Salva il Mondo'),
            (whole(extras.world.level)
              ? tr('Level', 'Livello') + ' ' + number(extras.world.level) + ' · '
              : '') +
              tr('Matches', 'Partite') +
              ': ' +
              number(extras.world.matches),
          ),
        );
      return { crowned: crown?.total_royal_royales_achieved_count, found };
    }
    function seasonFacts(season) {
      const found = [];
      if (whole(season.level)) found.push(fact(tr('Level', 'Livello'), number(season.level)));
      else if (season.pass)
        found.push(fact(tr('Pass level', 'Livello del pass'), number(Math.floor(season.pass))));
      if (season.purchased) found.push(fact(tr('Battle Pass', 'Pass Battaglia'), '✓'));
      const items = obtained.get(season.number)?.length;
      if (season.number === current) {
        const quests = questsDone(profile.items, begin);
        if (quests) found.push(fact(tr('Quests completed', 'Sfide completate'), number(quests)));
      }
      if (items) found.push(fact(tr('Items obtained', 'Oggetti ottenuti'), number(items)));
      if (season.number === current && extras.met)
        found.push(fact(tr('Characters met', 'Personaggi incontrati'), number(extras.met)));
      return found;
    }

    // `season` is null for the all-time page.
    function render(season) {
      const now = !!season && season.number === current,
        chosen = season ? season.rows : rows,
        total = season ? statTotal(chosen || []) : lifetime,
        known = !!total.matches,
        // The profile is exact, while the statistics can lag behind it.
        exact = season ? season.wins : attributes.lifetime_wins,
        wins = whole(exact) && (season || exact) ? exact : total.wins,
        more = season ? { found: seasonFacts(season) } : allTimeFacts(),
        notes = [],
        start = season && starts.get(season.number),
        end = season && starts.get(season.number + 1);
      hero.className = 'st-hero ' + theme(season);
      heroTitle.replaceChildren(
        el('h3', season ? seasonName(season) : tr('All time', 'Sempre')),
        ...(now ? [el('span', tr('Current', 'In corso'))] : []),
      );
      when.textContent =
        start && (now || end)
          ? fullDate.format(start) + ' – ' + (now ? tr('today', 'oggi') : fullDate.format(end))
          : '';
      if (known)
        notes.push(
          percent(wins / total.matches) + ' · ' + tr('Matches', 'Partite') + ': ' + number(total.matches),
        );
      // Epic counts crowned wins only in total.
      if (whole(more.crowned))
        notes.push(tr('Crowned Victories', 'Vittorie coronate') + ': ' + number(more.crowned));
      const perMatch = tr('Per match', 'A partita') + ': ';
      tiles.replaceChildren(
        tile(known || whole(exact) ? number(wins) : '—', tr('Wins', 'Vittorie reali'), ...notes),
        tile(
          known ? ratio(deaths(total)) : '—',
          'K/D',
          ...(known && season ? [tr('Your average', 'La tua media') + ': ' + ratio(deaths(lifetime))] : []),
        ),
        tile(
          known ? number(total.kills) : '—',
          tr('Eliminations', 'Eliminazioni'),
          ...(known ? [perMatch + decimal(total.kills / total.matches)] : []),
        ),
        tile(
          known ? played(total.minutes) : '—',
          tr('Time played', 'Tempo di gioco'),
          ...(known ? [perMatch + played(total.minutes / total.matches)] : []),
        ),
      );
      warning.textContent = known
        ? season?.rough
          ? tr('Approximate figures.', 'Valori approssimativi.')
          : ''
        : season && !chosen
          ? tr(
              'Epic has no reliable statistics for this season beyond level and wins.',
              'Per questa stagione Epic non ha statistiche affidabili, oltre a livello e vittorie.',
            )
          : tr('No matches in this period.', 'Nessuna partita in questo periodo.');
      warning.hidden = !warning.textContent;
      facts.replaceChildren(...more.found);

      always.setAttribute('aria-pressed', String(!season));
      strip.className = 'st-strip' + (season ? '' : ' st-every');
      for (const [index, bar] of [...bars.children].entries())
        bar.setAttribute('aria-pressed', String(ordered[index] === season));
      const pair = (...nodes) => {
        const list = nodes.filter(Boolean);
        return list.length ? box('st-two', ...list) : null;
      };
      body.replaceChildren(
        ...(season
          ? [
              now && usedSection(season),
              pair(known && modesSection(chosen), ranksSection(season)),
              newItemsSection(season),
              now && pair(recentSection(), teamSection(season)),
            ]
          : [
              recordsSection(),
              usedSection(null),
              pair(known && modesSection(chosen), ranksSection(null)),
              teamSection(null),
            ]
        ).filter(Boolean),
      );
      grid.scrollTop = 0;
      const bar = season && bars.children[ordered.indexOf(season)];
      if (bar) {
        const place = bar.getBoundingClientRect(),
          view = bars.getBoundingClientRect();
        bars.scrollLeft += place.left + place.width / 2 - view.left - view.width / 2;
      }
    }

    grid.append(hero);
    if (seasons.length)
      grid.append(
        el(
          'div',
          tr(
            'Choose a season. Taller bars mean a higher level.',
            'Scegli una stagione. Più alta la barra, più alto il livello.',
          ),
          'st-hint',
        ),
        strip,
      );
    grid.append(body);
    header.hidden = status.hidden = true;
    dialog.classList.add('stats');
    grid.hidden = false;
    render(seasons[0]?.number === current ? seasons[0] : null);
  }

  async function onceStats(signal) {
    status.textContent = tr('Connecting to Epic Games…', 'Connessione a Epic Games…');
    // The locker service accepts only the token type that the Sprites use.
    const session = await login(signal, true);
    let data;
    try {
      assertRunning(signal);
      status.textContent = tr('Loading statistics…', 'Carico le statistiche…');
      data = await collectStats(session, signal);
    } finally {
      endSession(session.access_token);
    }
    assertRunning(signal);
    // Public lists for names and pictures. They are downloaded whole, so nobody learns
    // which items this account uses.
    const optional = (load) =>
        load.catch((error) => {
          if (signal.aborted) throw error;
          return null;
        }),
      open = (path) =>
        optional(reach(cosmeticsURL(path), undefined, undefined, signal, config.optionalWaitMs)),
      wanted = !data.locker.error;
    const [playlists, cosmetics, catalog] = await Promise.all([
      open('v1/playlists'),
      wanted ? open('v2/cosmetics/br') : null,
      wanted
        ? optional(fetchData('/api/items.json', { cache: 'no-store', credentials: 'omit' }, 'json', signal))
        : null,
    ]);
    assertRunning(signal);
    showStats(data, session.displayName || session.account_id, {
      playlists: playlists?.data,
      cosmetics: cosmetics?.data,
      catalog,
    });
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
    dialog.setAttribute('aria-label', title.textContent);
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
