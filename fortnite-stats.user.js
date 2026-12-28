// ==UserScript==
// @name         Fortnite.GG • Statistics
// @name:ar      Fortnite.GG • الإحصائيات
// @name:de      Fortnite.GG • Statistiken
// @name:es      Fortnite.GG • Estadísticas
// @name:es-419  Fortnite.GG • Estadísticas
// @name:fr      Fortnite.GG • Statistiques
// @name:it      Fortnite.GG • Statistiche
// @name:ja      Fortnite.GG • 戦績
// @name:ko      Fortnite.GG • 통계
// @name:pl      Fortnite.GG • Statystyki
// @name:pt-BR   Fortnite.GG • Estatísticas
// @name:ru      Fortnite.GG • Статистика
// @name:tr      Fortnite.GG • İstatistikler
// @namespace    local.fortnite.sync
// @version      0.9.1
// @description  See your own Fortnite statistics on Fortnite.GG, season by season, even when they are private.
// @description:ar شاهد إحصائياتك في Fortnite على Fortnite.GG موسمًا بموسم، حتى لو كانت خاصة.
// @description:de Sieh dir deine Fortnite-Statistiken auf Fortnite.GG an – Saison für Saison, auch wenn sie privat sind.
// @description:es Consulta tus estadísticas de Fortnite en Fortnite.GG, temporada a temporada, aunque sean privadas.
// @description:es-419 Consulta tus estadísticas de Fortnite en Fortnite.GG, temporada por temporada, aunque sean privadas.
// @description:fr Consultez vos statistiques Fortnite sur Fortnite.GG, saison par saison, même si elles sont privées.
// @description:it Guarda le tue statistiche di Fortnite su Fortnite.GG, stagione per stagione, anche se sono private.
// @description:ja 非公開に設定していても、自分のフォートナイトの戦績をシーズンごとにFortnite.GGで確認できます。
// @description:ko 비공개 상태여도 내 포트나이트 통계를 Fortnite.GG에서 시즌별로 확인할 수 있습니다.
// @description:pl Zobacz swoje statystyki Fortnite na Fortnite.GG, sezon po sezonie, nawet jeśli są prywatne.
// @description:pt-BR Veja suas estatísticas do Fortnite no Fortnite.GG, temporada por temporada, mesmo que sejam privadas.
// @description:ru Ваша статистика Fortnite на Fortnite.GG по сезонам, даже если она скрыта.
// @description:tr Fortnite istatistiklerini, gizli olsalar bile, sezon sezon Fortnite.GG’de gör.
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
// @connect      fngw-svc-gc-livefn.ol.epicgames.com
// @connect      interactions-service-prod.ol.epicgames.com
// @updateURL    https://raw.githubusercontent.com/cezzre/fortnite-gg-locker-sync/beta/fortnite-stats.meta.js
// @downloadURL  https://raw.githubusercontent.com/cezzre/fortnite-gg-locker-sync/beta/fortnite-stats.user.js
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
    requestTimeoutMs: 60000,
    permissionWaitMs: 120000,
    optionalWaitMs: 30000,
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
      'Canceled': 'تم الإلغاء',
      'Could not connect to ': 'تعذر الاتصال بـ ',
      'Request timed out: ': 'انتهت مهلة الطلب إلى ',
      'Invalid Epic Games link': 'رابط Epic Games غير صالح',
      'Waiting for Epic Games to confirm sign-in…': 'في انتظار تأكيد تسجيل الدخول من Epic Games…',
      'Checking Epic Games sign-in…': 'جارٍ التحقق من تسجيل الدخول إلى Epic Games…',
      'Invalid session': 'الجلسة غير صالحة',
      'Sign-in expired. Try again.': 'انتهت صلاحية تسجيل الدخول. حاول مجددًا.',
      'Incomplete profile.': 'الملف غير مكتمل.',
      'Epic profile does not match the signed-in account.': 'ملف Epic لا يطابق الحساب الذي سجلت الدخول إليه.',
      'Cancel': 'إلغاء',
      'Connecting to Epic Games…': 'جارٍ الاتصال بـ Epic Games…',
      'Close': 'إغلاق',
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
      'Canceled': 'Abgebrochen',
      'Could not connect to ': 'Verbindung nicht möglich zu ',
      'Request timed out: ': 'Zeitüberschreitung bei der Anfrage an ',
      'Invalid Epic Games link': 'Ungültiger Epic-Games-Link',
      'Waiting for Epic Games to confirm sign-in…': 'Warte auf die Anmeldebestätigung von Epic Games…',
      'Checking Epic Games sign-in…': 'Epic-Games-Anmeldung wird überprüft…',
      'Invalid session': 'Ungültige Sitzung',
      'Sign-in expired. Try again.': 'Anmeldung abgelaufen. Versuche es erneut.',
      'Incomplete profile.': 'Unvollständiges Profil.',
      'Epic profile does not match the signed-in account.':
        'Das Epic-Profil gehört nicht zum angemeldeten Konto.',
      'Cancel': 'Abbrechen',
      'Connecting to Epic Games…': 'Verbindung zu Epic Games wird hergestellt…',
      'Close': 'Schließen',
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
      'Canceled': 'Cancelado',
      'Could not connect to ': 'No se pudo conectar con ',
      'Request timed out: ': 'Se agotó el tiempo de la solicitud a ',
      'Invalid Epic Games link': 'Enlace de Epic Games no válido',
      'Waiting for Epic Games to confirm sign-in…':
        'Esperando a que Epic Games confirme el inicio de sesión…',
      'Checking Epic Games sign-in…': 'Comprobando el inicio de sesión en Epic Games…',
      'Invalid session': 'Sesión no válida',
      'Sign-in expired. Try again.': 'El inicio de sesión ha caducado. Inténtalo de nuevo.',
      'Incomplete profile.': 'Perfil incompleto.',
      'Epic profile does not match the signed-in account.':
        'El perfil de Epic no corresponde a la cuenta conectada.',
      'Cancel': 'Cancelar',
      'Connecting to Epic Games…': 'Conectando con Epic Games…',
      'Close': 'Cerrar',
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
      'Canceled': 'Cancelado',
      'Could not connect to ': 'No se pudo conectar con ',
      'Request timed out: ': 'Se agotó el tiempo de la solicitud a ',
      'Invalid Epic Games link': 'Enlace de Epic Games no válido',
      'Waiting for Epic Games to confirm sign-in…':
        'Esperando a que Epic Games confirme el inicio de sesión…',
      'Checking Epic Games sign-in…': 'Comprobando el inicio de sesión en Epic Games…',
      'Invalid session': 'Sesión no válida',
      'Sign-in expired. Try again.': 'El inicio de sesión venció. Inténtalo de nuevo.',
      'Incomplete profile.': 'Perfil incompleto.',
      'Epic profile does not match the signed-in account.':
        'El perfil de Epic no corresponde a la cuenta conectada.',
      'Cancel': 'Cancelar',
      'Connecting to Epic Games…': 'Conectando con Epic Games…',
      'Close': 'Cerrar',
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
      'Canceled': 'Annulé',
      'Could not connect to ': 'Connexion impossible à ',
      'Request timed out: ': 'Délai de la requête dépassé pour ',
      'Invalid Epic Games link': 'Lien Epic Games invalide',
      'Waiting for Epic Games to confirm sign-in…':
        'En attente de la confirmation de connexion par Epic Games…',
      'Checking Epic Games sign-in…': 'Vérification de la connexion Epic Games…',
      'Invalid session': 'Session invalide',
      'Sign-in expired. Try again.': 'La connexion a expiré. Réessayez.',
      'Incomplete profile.': 'Profil incomplet.',
      'Epic profile does not match the signed-in account.':
        'Le profil Epic ne correspond pas au compte connecté.',
      'Cancel': 'Annuler',
      'Connecting to Epic Games…': 'Connexion à Epic Games…',
      'Close': 'Fermer',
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
      'Canceled': 'キャンセルしました',
      'Could not connect to ': '接続できませんでした: ',
      'Request timed out: ': 'リクエストがタイムアウトしました: ',
      'Invalid Epic Games link': 'Epic Gamesのリンクが無効です',
      'Waiting for Epic Games to confirm sign-in…': 'Epic Gamesによるサインインの確認を待っています…',
      'Checking Epic Games sign-in…': 'Epic Gamesへのサインインを確認しています…',
      'Invalid session': 'セッションが無効です',
      'Sign-in expired. Try again.': 'サインインの有効期限が切れました。もう一度お試しください。',
      'Incomplete profile.': 'プロフィールが不完全です。',
      'Epic profile does not match the signed-in account.':
        'Epicプロフィールがサインイン中のアカウントと一致しません。',
      'Cancel': 'キャンセル',
      'Connecting to Epic Games…': 'Epic Gamesに接続しています…',
      'Close': '閉じる',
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
      'Canceled': '취소됨',
      'Could not connect to ': '연결할 수 없습니다: ',
      'Request timed out: ': '요청 시간이 초과되었습니다: ',
      'Invalid Epic Games link': 'Epic Games 링크가 올바르지 않습니다',
      'Waiting for Epic Games to confirm sign-in…': 'Epic Games 로그인 확인을 기다리는 중…',
      'Checking Epic Games sign-in…': 'Epic Games 로그인 확인 중…',
      'Invalid session': '세션이 올바르지 않습니다',
      'Sign-in expired. Try again.': '로그인 시간이 만료되었습니다. 다시 시도해 주세요.',
      'Incomplete profile.': '프로필이 불완전합니다.',
      'Epic profile does not match the signed-in account.':
        'Epic 프로필이 로그인한 계정과 일치하지 않습니다.',
      'Cancel': '취소',
      'Connecting to Epic Games…': 'Epic Games에 연결 중…',
      'Close': '닫기',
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
      'Canceled': 'Anulowano',
      'Could not connect to ': 'Nie udało się połączyć z ',
      'Request timed out: ': 'Upłynął limit czasu żądania do ',
      'Invalid Epic Games link': 'Nieprawidłowy link Epic Games',
      'Waiting for Epic Games to confirm sign-in…':
        'Oczekiwanie na potwierdzenie logowania przez Epic Games…',
      'Checking Epic Games sign-in…': 'Sprawdzanie logowania do Epic Games…',
      'Invalid session': 'Nieprawidłowa sesja',
      'Sign-in expired. Try again.': 'Logowanie wygasło. Spróbuj ponownie.',
      'Incomplete profile.': 'Niekompletny profil.',
      'Epic profile does not match the signed-in account.': 'Profil Epic nie należy do zalogowanego konta.',
      'Cancel': 'Anuluj',
      'Connecting to Epic Games…': 'Łączenie z Epic Games…',
      'Close': 'Zamknij',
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
      'Canceled': 'Cancelado',
      'Could not connect to ': 'Não foi possível conectar a ',
      'Request timed out: ': 'Tempo limite da solicitação excedido para ',
      'Invalid Epic Games link': 'Link da Epic Games inválido',
      'Waiting for Epic Games to confirm sign-in…': 'Aguardando a Epic Games confirmar o login…',
      'Checking Epic Games sign-in…': 'Verificando o login na Epic Games…',
      'Invalid session': 'Sessão inválida',
      'Sign-in expired. Try again.': 'O login expirou. Tente novamente.',
      'Incomplete profile.': 'Perfil incompleto.',
      'Epic profile does not match the signed-in account.':
        'O perfil Epic não corresponde à conta conectada.',
      'Cancel': 'Cancelar',
      'Connecting to Epic Games…': 'Conectando à Epic Games…',
      'Close': 'Fechar',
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
      'Canceled': 'Отменено',
      'Could not connect to ': 'Не удалось подключиться к ',
      'Request timed out: ': 'Истекло время ожидания запроса к ',
      'Invalid Epic Games link': 'Неверная ссылка Epic Games',
      'Waiting for Epic Games to confirm sign-in…': 'Ожидание подтверждения входа от Epic Games…',
      'Checking Epic Games sign-in…': 'Проверка входа в Epic Games…',
      'Invalid session': 'Недействительный сеанс',
      'Sign-in expired. Try again.': 'Время входа истекло. Попробуйте ещё раз.',
      'Incomplete profile.': 'Неполный профиль.',
      'Epic profile does not match the signed-in account.':
        'Профиль Epic не соответствует учётной записи, в которую выполнен вход.',
      'Cancel': 'Отмена',
      'Connecting to Epic Games…': 'Подключение к Epic Games…',
      'Close': 'Закрыть',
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
      'Canceled': 'İptal edildi',
      'Could not connect to ': 'Bağlantı kurulamadı: ',
      'Request timed out: ': 'İstek zaman aşımına uğradı: ',
      'Invalid Epic Games link': 'Geçersiz Epic Games bağlantısı',
      'Waiting for Epic Games to confirm sign-in…': 'Epic Games giriş onayı bekleniyor…',
      'Checking Epic Games sign-in…': 'Epic Games girişi kontrol ediliyor…',
      'Invalid session': 'Geçersiz oturum',
      'Sign-in expired. Try again.': 'Girişin süresi doldu. Tekrar dene.',
      'Incomplete profile.': 'Eksik profil.',
      'Epic profile does not match the signed-in account.': 'Epic profili, giriş yapılan hesapla eşleşmiyor.',
      'Cancel': 'İptal',
      'Connecting to Epic Games…': "Epic Games'e bağlanılıyor…",
      'Close': 'Kapat',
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
  const siteBase = 'https://fortnite.gg';
  const page = new URL(location.href);
  if (page.searchParams.has('custom-sort') || page.searchParams.has('import') || window.top !== window.self)
    return;
  let active = false,
    runController = null;

  const switchToken =
    'OThmN2U0MmMyZTNhNGY4NmE3NGViNDNmYmI0MWVkMzk6MGEyNDQ5YTItMDAxYS00NTFlLWFmZWMtM2U4MTI5MDFjNGQ3';
  const epicBase = 'https://account-public-service-prod.ol.epicgames.com';
  const fnBase = 'https://fortnite-public-service-prod11.ol.epicgames.com';

  // Epic's public service identifiers for the locker service, not account data.
  const eosDeployment = '62a9473a2dca46b29ccf17577fcf42d7';
  const eosClient =
    'ZWM2ODRiOGM2ODdmNDc5ZmFkZWEzY2IyYWQ4M2Y1YzY6ZTFmMzFjMjExZjI4NDEzMTg2MjYyZDM3YTEzZmM4NGQ=';
  const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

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

  // Exchanges the Epic token for the one that the Sprite and locker services accept.
  function eosSession(session, signal, waitMs) {
    return reach(
      'https://api.epicgames.dev/auth/v1/oauth/token',
      'Basic ' + eosClient,
      new URLSearchParams({
        grant_type: 'external_auth',
        external_auth_type: 'epicgames_access_token',
        external_auth_token: session.access_token,
        deployment_id: eosDeployment,
        nonce: crypto.randomUUID(),
      }).toString(),
      signal,
      waitMs,
    );
  }

  function cosmeticsURL(path) {
    return 'https://fortnite-api.com/' + path + '?language=' + lang;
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

  const entries = new Map();

  function placeEntry() {
    const items = menuItems();
    for (const [item, entry] of entries)
      if (!entry.isConnected || !items.includes(item)) {
        entry.remove();
        entries.delete(item);
      }
    for (const item of items)
      if (!entries.has(item)) entries.set(item, addMenuEntry(item, tr('Statistics', 'Statistiche'), launch));
    if (entries.size) launcher?.remove();
  }

  // Keeps statistics reachable on the locker page. Removed once a menu is found.
  const launcher = /^\/locker\/?$/.test(page.pathname)
    ? el('button', tr('Statistics', 'Statistiche'), 'button')
    : null;
  if (launcher) {
    launcher.style.cssText = 'margin:5px';
    launcher.onclick = launch;
    const reorder = document.querySelector('a[href*="custom-sort"]');
    if (reorder) reorder.after(launcher);
    else (document.querySelector('.wishlist-card') || document.body).prepend(launcher);
  }
  const host = el('div'),
    root = host.attachShadow({ mode: 'closed' }),
    style = el('style');
  // The dialog reuses Fortnite.GG's own stylesheets and class names, so chips and
  // buttons follow the site. These rules add the layout of the statistics.
  style.textContent = `
dialog{--green:#6ee959;
 width:min(440px,100% - 24px);max-width:none;max-height:min(860px,100dvh - 40px);margin:auto;padding:0;border:0;
 background:#24262b;color:#fff;border-radius:16px;box-shadow:0 0 0 1px rgba(255,255,255,.1),0 40px 100px -20px rgba(0,0,0,.85);
 font:16px/1.4 fn-normal,Helvetica,Arial,sans-serif;color-scheme:dark;overflow:hidden}
dialog[open]{display:flex;flex-direction:column}
dialog::backdrop{background:rgba(0,0,0,.6)}
header{display:flex;align-items:center;gap:12px;padding:20px 20px 0}
h2{flex:1;margin:0;font:22px/1 fn,sans-serif;text-transform:uppercase;text-shadow:none}
p{margin:0;padding:10px 20px 16px;color:#b9bbbe;font-size:14.5px;overflow-wrap:anywhere}
.groups{flex:1;min-height:0;padding:0 20px 20px;overflow:auto;scrollbar-color:#aaa transparent;scrollbar-width:thin}
.group{display:flex;align-items:center;gap:10px;margin:18px 0 10px}
.group:first-child{margin-top:0}
.group h3{flex:1;margin:0;font:18px/1 fn,sans-serif;text-transform:uppercase}
.sprite-chip{flex:none;border:0}
.note{color:#b9bbbe;font-size:13.5px;line-height:1.25;overflow-wrap:anywhere}
footer{display:flex;align-items:center;justify-content:flex-end;gap:12px;padding:14px 20px;background:rgba(0,0,0,.18)}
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
footer .button,footer .button-grey{min-width:110px;font-size:17px;line-height:25px}
footer button:focus-visible{outline:3px solid #fff;outline-offset:2px}
[hidden]{display:none!important}
`;
  const dialog = el('dialog'),
    header = el('header'),
    title = el('h2', tr('Statistics', 'Statistiche')),
    status = el('p'),
    grid = el('div', '', 'groups'),
    footer = el('footer'),
    close = el('button', '', 'button-grey');
  dialog.setAttribute('lang', lang);
  dialog.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  dialog.setAttribute('aria-label', title.textContent);
  status.setAttribute('role', 'status');
  header.append(title);
  footer.append(close);
  // Reuse the page's own link when it has one: that exact version is cached.
  // sprites.css holds the chip style and is not linked on every page.
  const sheets = ['global', 'sprites'].map((name) => {
    const sheet = el('link'),
      used = [...document.querySelectorAll('link[rel="stylesheet"]')]
        .map((link) => new URL(link.href, siteBase))
        .find((url) => url.origin === siteBase && url.pathname === '/css/' + name + '.css');
    sheet.rel = 'stylesheet';
    sheet.href = used ? used.href : siteBase + '/css/' + name + '.css';
    return sheet;
  });
  dialog.append(header, status, grid, footer);
  root.append(...sheets, style, dialog);

  function clearDialog() {
    header.hidden = status.hidden = false;
    grid.hidden = true;
    grid.replaceChildren();
    dialog.classList.remove('stats');
  }

  function dismiss() {
    active = false;
    runController?.abort();
    dialog.close();
  }
  close.onclick = dismiss;
  dialog.oncancel = (e) => {
    e.preventDefault();
    dismiss();
  };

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
    if (!auth.access_token || auth.deployment_id !== eosDeployment)
      throw Error(tr('Invalid session', 'Sessione non valida'));
    const read = (path) =>
      reach(
        'https://fngw-svc-gc-livefn.ol.epicgames.com/api/locker/v4/' +
          eosDeployment +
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
    // The locker service accepts only EG1 tokens.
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

  async function launch(e) {
    if (!e.isTrusted || runController) return;
    const controller = new AbortController();
    runController = controller;
    const { signal } = controller;
    active = true;
    clearDialog();
    close.textContent = tr('Cancel', 'Annulla');
    try {
      // Attaching loads the stylesheets, so pages wait until the dialog is needed.
      if (!host.isConnected) document.body.append(host);
      dialog.showModal();
      await onceStats(signal);
    } catch (err) {
      if (!signal.aborted) status.textContent = err.message;
    } finally {
      controller.abort();
      runController = null;
      active = false;
      clearDialog();
      close.textContent = tr('Close', 'Chiudi');
    }
  }
  placeEntry();
  // The site may build its menu late, or only when it is opened.
  window.addEventListener('load', placeEntry);
  document.addEventListener(
    'click',
    () => {
      for (const delay of [0, 400]) setTimeout(placeEntry, delay);
    },
    true,
  );
})();
