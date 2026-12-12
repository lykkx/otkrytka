/**
 * Приёмник ответов анкеты «Александр & Карина».
 * Google Apps Script -> Google Таблица. Кладётся НЕ на GitHub Pages,
 * а в Google, поэтому токенов и ключей в открытке нет.
 *
 * Как развернуть — см. README-RSVP.md рядом с этим файлом.
 */

/* ============ НАСТРОЙКИ ============ */

// Имя листа внутри таблицы. Создастся сам при первом ответе.
var SHEET_NAME = 'Ответы';

// Пусто = таблица, к которой привязан скрипт (обычный путь через «Расширения»).
// Если создаёте отдельный скрипт на script.google.com — впишите сюда ID таблицы:
// он в её адресе: docs.google.com/spreadsheets/d/ВОТ_ЭТОТ_ID/edit
var SPREADSHEET_ID = '';

// Ограничения, чтобы через форму не прислали простыню текста.
var MAX_NAME = 120;
var MAX_NOTE = 2000;

// Часовой пояс для колонки «Время». Москва = 3. Минск = 3.
var TZ_OFFSET_HOURS = 3;

/* ============ ПРИЁМ ОТВЕТА ============ */

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json({ ok: false, error: 'empty body' });
    }

    var data = JSON.parse(e.postData.contents);

    var name = trim(data.name).slice(0, MAX_NAME);
    var note = trim(data.note).slice(0, MAX_NOTE);
    var attendance = data.attendance === 'yes' ? 'да' : data.attendance === 'no' ? 'нет' : '';

    // Молча отбраковываем мусор: в таблицу попадают только осмысленные строки.
    if (!name) return json({ ok: false, error: 'no name' });
    if (!attendance) return json({ ok: false, error: 'bad attendance' });

    var header = ['Время', 'Имя', 'Придёт', 'Пожелания', 'Часовой пояс браузера'];

    var sh = getSheet();
    if (sh.getLastRow() === 0) {
      sh.appendRow(header);
      sh.getRange(1, 1, 1, header.length).setFontWeight('bold');
      sh.setFrozenRows(1);
    }

    var when = formatNow();
    // Префикс-апостроф: иначе Sheets может «угадать» тип и испортить текст.
    sh.appendRow([when, "'" + name, attendance, "'" + note, trim(data.tz).slice(0, 60)]);

    return json({ ok: true, n: sh.getLastRow() - 1 });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  }
}

/** Проверка в браузере: откройте URL /exec — должно ответить «ok».
 *  Это заодно исключает GET в браузере на те же данные. */
function doGet() {
  return json({ ok: true, app: 'rsvp', sheet: SHEET_NAME });
}

/* ============ ВСПОМОГАТЕЛЬНОЕ ============ */

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getSheet() {
  var ss = SPREADSHEET_ID
    ? SpreadsheetApp.openById(SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Нет таблицы: задайте SPREADSHEET_ID или привяжите скрипт к таблице');
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

function trim(v) {
  return (v === null || v === undefined ? '' : String(v)).trim();
}

function formatNow() {
  // Время в понятном виде и в нужном поясе, независимо от настроек таблицы.
  var t = new Date(Date.now() + TZ_OFFSET_HOURS * 3600 * 1000);
  var p = function (n) {
    return (n < 10 ? '0' : '') + n;
  };
  return (
    p(t.getUTCDate()) + '.' + p(t.getUTCMonth() + 1) + '.' + t.getUTCFullYear() +
    ' ' + p(t.getUTCHours()) + ':' + p(t.getUTCMinutes())
  );
}

/**
 * Необязательно: автоответ гостю на почту.
 * Работает, только если у гостя в форме есть поле email — сейчас его нет.
 * Оставлено как зацепка, если захотите добавить поле.
 */
function sendThanks(email, name) {
  try {
    MailApp.sendEmail(email, 'Спасибо за ответ!', 'Спасибо, ' + name + '! Мы вас ждём.');
  } catch (e) {
    /* без прав на почту просто пропускаем */
  }
}
