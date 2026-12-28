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
// @updateURL    https://raw.githubusercontent.com/cezzre/fortnite-gg-locker-sync/beta/fortnite-locker-sync.meta.js
// @downloadURL  https://raw.githubusercontent.com/cezzre/fortnite-gg-locker-sync/beta/fortnite-locker-sync.user.js
// @license      MIT
// ==/UserScript==
