/**
 * Recurring Household Chores (RHC): the connection to Google Sheets and mail.
 * It reads the Chores tab, never writes to the sheet, and keeps its send log
 * in script properties. The email address is read from B2 and never stored.
 *
 * @OnlyCurrentDoc
 */
var SHEET = 'Chores';
var STORE = 'rhc';
var CHUNK = 2500; // characters per script property

function onOpen() {
  SpreadsheetApp.getUi().createMenu('RHC')
    .addItem('Check my sheet', 'checkSheet')
    .addItem('Send test email', 'sendTest')
    .addSeparator()
    .addItem('Turn on daily email', 'turnOn')
    .addItem('Turn off daily email', 'turnOff')
    .addToUi();
}

function zone_() { return SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(); }
function today_() { return Utilities.formatDate(new Date(), zone_(), 'yyyy-MM-dd'); }
function hour_() { return Number(Utilities.formatDate(new Date(), zone_(), 'H')); }

function read_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
  if (!sheet) throw new Error('The tab named "' + SHEET + '" is missing.');
  return { email: sheet.getRange('B2').getValue(), rows: sheet.getRange('A5:E34').getValues() };
}

function loadState_() {
  var props = PropertiesService.getScriptProperties();
  var parts = Number(props.getProperty(STORE + '.parts') || 0);
  if (!parts) return null;
  var text = '';
  for (var i = 0; i < parts; i++) text += props.getProperty(STORE + '.' + i);
  return JSON.parse(text);
}

function saveState_(state) {
  var props = PropertiesService.getScriptProperties();
  var text = JSON.stringify(state);
  var values = {};
  var parts = Math.ceil(text.length / CHUNK);
  for (var i = 0; i < parts; i++) values[STORE + '.' + i] = text.substr(i * CHUNK, CHUNK);
  values[STORE + '.parts'] = String(parts);
  props.setProperties(values);
}

function notify_(problems) {
  if (!problems.length) return;
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'RHC: please fix your sheet',
    'Recurring Household Chores found these problems:\n\n- ' + problems.join('\n- '));
}

/** Runs from the daily trigger. */
function morningRun() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var date = today_();
    if (!RHC.isChoreDay(date)) return;
    var previous = loadState_();
    if (previous && previous.log[date]) return; // already sent today
    var result = RHC.prepare(previous, read_(), date);
    saveState_(result.state); // keep the month's plan even if sending fails
    if (result.email) {
      try {
        MailApp.sendEmail(result.email.to, result.email.subject, result.email.body);
        saveState_(RHC.recordSent(result.state, date, result.entry));
      } catch (e) {
        result.problems.push('The chore email could not be sent. Its chores will carry over.');
      }
    }
    notify_(result.problems);
  } finally {
    lock.releaseLock();
  }
}

/** The date of the next scheduled email. */
function nextRunDate_() {
  var date = today_();
  if (hour_() >= 5) date = RHC.addDays(date, 1);
  return RHC.nextChoreDay(date);
}

function alert_(text) { SpreadsheetApp.getUi().alert(text); }

function checkSheet() {
  var date = nextRunDate_();
  var result = RHC.prepare(loadState_(), read_(), date); // nothing is saved
  alert_(result.problems.length
    ? 'Please fix:\n\n- ' + result.problems.join('\n- ')
    : 'Your sheet is ready. Next email: ' + RHC.label(date) + '.');
}

function sendTest() {
  var result = RHC.prepare(loadState_(), read_(), nextRunDate_()); // nothing is saved
  if (result.email) {
    MailApp.sendEmail(result.email.to, '[TEST] ' + result.email.subject, result.email.body);
  }
  notify_(result.problems);
  alert_(result.email ? 'Test email sent to the address in B2.' : 'No chore email: check B2.');
}

function removeTriggers_() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'morningRun') ScriptApp.deleteTrigger(t);
  });
}

function turnOn() {
  read_();
  removeTriggers_();
  ScriptApp.newTrigger('morningRun').timeBased()
    .atHour(5).nearMinute(15).everyDays(1).inTimezone(zone_()).create();
  alert_('Daily email is on. First email: ' + RHC.label(nextRunDate_()) +
    ', between 5:00 and 5:30 a.m. (' + zone_() + ').');
}

function turnOff() {
  removeTriggers_();
  alert_('Daily email is off.');
}
