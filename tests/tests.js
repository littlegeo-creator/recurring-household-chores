/* Tests for RHC, run in a browser by tests.html. All data here is made up. */
var results = [];
function test(name, fn) {
  try { fn(); results.push('PASS ' + name); }
  catch (e) { results.push('FAIL ' + name + ' :: ' + e.message); }
}
function ok(cond, msg) { if (!cond) throw new Error(msg || 'condition false'); }
function eq(a, b, msg) { ok(a === b, (msg || '') + ' expected ' + b + ', got ' + a); }

var E = RHC.EMOTIONS;
var MAIL = 'tester@example.test';
function row(name, rec, min, cx, emo) { return [name, rec, min, cx, E[emo - 1]]; }
/* 30 chores: 4 daily (12 min), 1 weekly, several hard and complex ones. */
function sheet() {
  var rows = [
    row('Daily A', 24, 2, 1, 1), row('Daily B', 24, 2, 3, 2), row('Daily C', 31, 2, 2, 2), row('Daily D', 24, 6, 2, 1),
    row('Weekly mow', 3, 40, 5, 3), row('Hard windows', 1, 30, 4, 4), row('Hard oven', 1, 30, 4, 4),
    row('Hard scrub', 4, 10, 3, 4), row('Misery crawl', 1, 20, 3, 5), row('Complex papers', 1, 10, 4, 3),
    row('Dishes', 16, 12, 3, 3), row('Laundry', 11, 15, 2, 2), row('Filter', 10, 2, 1, 1)
  ];
  for (var i = rows.length; i < 30; i++) rows.push(row('Small ' + i, 1 + (i % 3 === 0 ? 3 : 0), 5, 2, i % 2 ? 2 : 3));
  return rows;
}
function input(rows, email) { return { rows: rows || sheet(), email: email === undefined ? MAIL : email }; }
function chores(rows) { return RHC.parseRows(rows || sheet()).chores; }
function byId(list) { var m = {}; list.forEach(function (c) { m[c.id] = c; }); return m; }
function minutes(list) { return list.reduce(function (t, c) { return t + (c.minutes > 60 ? 0 : c.minutes); }, 0); }

/* Runs every day from `from` to `to`; days listed in `fail` are not sent. */
function simulate(from, to, opts) {
  opts = opts || {};
  var state = null, out = {};
  for (var d = from; d <= to; d = RHC.addDays(d, 1)) {
    var r = RHC.prepare(state, input(opts.rows, opts.email), d);
    state = r.state;
    var sent = !!r.email && (opts.fail || []).indexOf(d) < 0;
    if (sent) state = RHC.recordSent(state, d, r.entry);
    out[d] = { sent: sent, result: r, entry: r.entry };
  }
  return { days: out, state: state };
}
function sentChores(sim, d) {
  var m = byId(chores());
  return sim.days[d].entry.map(function (e) { return m[Number(e[0].split('|')[1])]; });
}

var base = chores();
var m = byId(base);
var dec = RHC.buildPlan(base, '2026-12-01');
function planDays(p) { return Object.keys(p.days); }
function listOn(p, d) { return p.days[d].map(function (id) { return m[id]; }); }
function daysWith(p, name) {
  return planDays(p).filter(function (d) { return listOn(p, d).some(function (c) { return c.name === name; }); });
}

test('AC4 normal plan days total 60 minutes or less', function () {
  planDays(dec).forEach(function (d) { ok(12 + minutes(listOn(dec, d)) <= 60, d); });
});
test('AC11 weekly chore: 3 times in 3 different full weeks', function () {
  var at = daysWith(dec, 'Weekly mow');
  eq(at.length, 3);
  eq(Object.keys(at.reduce(function (s, d) { s[RHC.mondayOf(d)] = 1; return s; }, {})).length, 3);
  at.forEach(function (d) { ok(RHC.mondayOf(d) >= '2026-12-07' && RHC.mondayOf(d) <= '2026-12-21', d + ' not a full week'); });
});
test('AC12 and AC23 at most one hard and one complex non-daily per day', function () {
  planDays(dec).forEach(function (d) {
    ok(listOn(dec, d).filter(function (c) { return c.emotion >= 4; }).length <= 1, 'emotion ' + d);
    ok(listOn(dec, d).filter(function (c) { return c.complexity >= 4; }).length <= 1, 'complexity ' + d);
  });
});
test('AC15 other counts are scheduled exactly column-B times on different days', function () {
  eq(dec.unplaced.length, 0, 'unplaced');
  base.forEach(function (c) { if (c.rec < 24 && c.rec !== 3) eq(daysWith(dec, c.name).length, c.rec, c.name); });
});
test('AC16 24 or more appears every Monday to Saturday', function () {
  var sim = simulate('2026-12-01', '2026-12-31');
  Object.keys(sim.days).filter(RHC.isChoreDay).forEach(function (d) {
    ['Daily A', 'Daily B', 'Daily C', 'Daily D'].forEach(function (n) { ok(sim.days[d].result.email.body.split('\n\n')[0].indexOf(n) >= 0, d + ' ' + n); });
  });
});
test('AC21 hard days also hold a non-daily pleasant chore', function () {
  planDays(dec).forEach(function (d) {
    var l = listOn(dec, d);
    if (l.some(function (c) { return c.emotion >= 4; })) ok(l.some(function (c) { return c.emotion <= 2; }), d);
  });
});
test('AC19 a chore that does not fit beside daily chores lands on another day', function () {
  var rows = sheet();
  for (var i = 0; i < 30; i++) rows[i] = row('Tiny ' + i, 1, 1, 1, 2);
  rows[0] = row('Big daily', 24, 45, 1, 2);
  rows[1] = row('Thirty', 1, 15, 1, 2);
  rows[2] = row('Fifteen', 1, 15, 1, 2);
  var p = RHC.buildPlan(chores(rows), '2026-12-01');
  eq(p.unplaced.length, 0);
  Object.keys(p.days).forEach(function (d) { ok(!(p.days[d].indexOf(6) >= 0 && p.days[d].indexOf(7) >= 0), d); });
});
test('AC22 mid-month start scales counts and carries nothing', function () {
  var p = RHC.buildPlan(base, '2026-12-07');
  ok(planDays(p)[0] === '2026-12-07');
  eq(daysWith(p, 'Dishes').length, Math.ceil(16 * 22 / 27));
  eq(daysWith(p, 'Weekly mow').length, 3);
  var r = RHC.prepare(null, input(), '2026-12-07');
  eq(RHC.pending(r.state, '2026-12-07').length, 0);
  ok(minutes(r.entry.map(function (e) { return m[Number(e[0].split('|')[1])]; })) <= 60);
});
test('Sunday: nothing at all', function () {
  var r = RHC.prepare(null, input(sheet(), ''), '2026-12-06');
  ok(!r.email && !r.problems.length);
});
test('Email check: B2 accepted only in a valid form', function () {
  ['', 'abc', 'a@b', 'a@b.c', 'a.com', 'a@b.com, c@d.com'].forEach(function (s) { ok(!RHC.validEmail(s), s); });
  ['a@b.com', 'first.last@school.edu'].forEach(function (s) { ok(RHC.validEmail(s), s); });
  var r = RHC.prepare(null, input(sheet(), 'a@b'), '2026-12-07');
  ok(!r.email && /B2/.test(r.problems[0]));
});
test('AC3, AC5, AC13, AC14 one failed day carries over', function () {
  var sim = simulate('2026-12-07', '2026-12-09', { fail: ['2026-12-07'] });
  var missed = sim.days['2026-12-07'].entry, next = sim.days['2026-12-08'].entry;
  var keys = next.map(function (e) { return e[0]; }).concat(sim.days['2026-12-09'].entry.map(function (e) { return e[0]; }));
  missed.forEach(function (e) { if (e.length > 1) ok(keys.indexOf(e[0]) >= 0, 'lost ' + e[1]); });
  var list = sentChores(sim, '2026-12-08');
  ok(minutes(list) <= 120, 'over 120');
  eq(list.filter(function (c) { return c.name === 'Daily A'; }).length, 1);
  eq(list.filter(function (c) { return c.rec >= 24; }).length, 4);
});
test('Two or more failed days: caps and limits hold and nothing is lost', function () {
  var fail = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'];
  var sim = simulate('2026-12-07', '2026-12-31', { fail: fail });
  var got = {};
  Object.keys(sim.days).filter(function (d) { return sim.days[d].sent; }).forEach(function (d) {
    var list = sentChores(sim, d), extra = list.filter(function (c) { return c.rec < 24; });
    ok(minutes(list) <= 120, d + ' minutes');
    ok(extra.filter(function (c) { return c.emotion >= 4; }).length <= 2, d + ' hard');
    ok(extra.filter(function (c) { return c.complexity >= 4; }).length <= 2, d + ' complex');
    eq(list.filter(function (c) { return c.rec >= 24; }).length, 4, d + ' daily');
    sim.days[d].entry.forEach(function (e) { got[e[0]] = (got[e[0]] || 0) + 1; });
  });
  Object.keys(got).forEach(function (k) { eq(got[k], 1, k + ' sent twice'); });
  eq(RHC.pending(sim.state, '2027-01-01').length, 0, 'left over');
});
test('A failed last day of the month carries into the next month', function () {
  var sim = simulate('2026-12-28', '2027-01-02', { fail: ['2026-12-31'] });
  var missed = sim.days['2026-12-31'].entry.filter(function (e) { return e.length > 1; });
  var later = [];
  ['2027-01-01', '2027-01-02'].forEach(function (d) { later = later.concat(sim.days[d].entry.map(function (e) { return e[0]; })); });
  missed.forEach(function (e) { ok(later.indexOf(e[0]) >= 0, 'lost ' + e[1]); });
});
test('AC6 chores over 60 minutes are flagged and not counted', function () {
  var rows = sheet(); rows[5] = row('Huge job', 1, 61, 2, 2);
  var sim = simulate('2026-12-01', '2026-12-31', { rows: rows });
  ok(Object.keys(sim.days).some(function (d) {
    var e = sim.days[d].result.email; return e && /Huge job \(Contentment: “[^”]+”; flagged: over 60 minutes\)/.test(e.body);
  }));
});
test('AC17 and AC18 bad row is skipped, named, and the rest still sends', function () {
  var rows = sheet(); rows[0][2] = ''; rows[12][4] = 'bored';
  var r = RHC.prepare(null, input(rows), '2026-12-07');
  ok(r.email && r.email.body.indexOf('Daily A') < 0 && r.email.body.indexOf('Daily B') >= 0);
  ok(r.problems.some(function (p) { return /Row 5 .*C \(minutes\)/.test(p); }));
  ok(r.problems.some(function (p) { return /Row 17 .*E \(emotion\)/.test(p); }));
});
test('A fixed row rejoins the plan', function () {
  var rows = sheet(); rows[11][2] = '';
  var first = RHC.prepare(null, input(rows), '2026-12-07');
  var state = RHC.recordSent(first.state, '2026-12-07', first.entry);
  var next = RHC.prepare(state, input(), '2026-12-08');
  ok(Object.keys(next.state.plan.days).some(function (d) { return next.state.plan.days[d].indexOf(16) >= 0; }));
});
test('AC4 exception and AC17: daily chores over 60 list daily only, with notice', function () {
  var rows = sheet(); rows[3] = row('Daily D', 24, 55, 2, 1);
  var r = RHC.prepare(null, input(rows), '2026-12-07');
  eq(r.entry.length, 4);
  ok(r.problems.some(function (p) { return /more than 60/.test(p) && /Dishes/.test(p); }));
});
test('AC17 a chore that never finds room is named', function () {
  var rows = sheet(); rows[5] = row('Too long beside daily', 1, 55, 2, 2);
  var r = RHC.prepare(null, input(rows), '2026-12-07');
  ok(r.problems.some(function (p) { return /No room.*Too long beside daily/.test(p); }));
});
test('AC20 every chore under Complete today has its emotion name and a line; nothing else shows emotions', function () {
  var parts = RHC.prepare(null, input(), '2026-12-07').email.body.split('\n\n');
  var today = parts[0].split('\n').slice(1);
  ok(today.length > 4, 'no chore lines');
  today.forEach(function (s) {
    ok(/^- .+ \((Delight|Contentment|Restlessness|Disheartenment|Misery): “[^”]+”\)$/.test(s), s);
  });
  [1, 2].forEach(function (i) { ok(!/“|Delight|Contentment|Restlessness|Disheartenment|Misery/.test(parts[i]), 'emotion repeated'); });
});
test('Emotion lines rotate by day and by position, and never leave the author\'s lists', function () {
  var seen = {};
  for (var d = '2026-12-07'; d <= '2026-12-20'; d = RHC.addDays(d, 1)) {
    var r = RHC.prepare(null, input(), d);
    if (r.email) r.email.body.split('\n\n')[0].split('\n').slice(1).forEach(function (s) { seen[s.replace(/^.*?: /, '')] = 1; });
  }
  ok(Object.keys(seen).length >= 8, 'too little variety: ' + Object.keys(seen).length);
  var texts = RHC.prepare(null, input(), '2026-12-07').email.body.split('\n\n')[0];
  ok(texts.split('“').length > 3, 'lines missing');
});
test('Output: three parts, one chore per line, daily chores named only under today', function () {
  var parts = RHC.prepare(null, input(), '2026-12-07').email.body.split('\n\n');
  eq(parts.length, 3);
  ok(parts[0].indexOf('Complete today\n- Daily A (Delight: “') === 0, parts[0]);
  [1, 2].forEach(function (i) {
    ok(parts[i].indexOf('Daily ') < 0, 'daily repeated');
    ok(/\nPlus your daily chores\.$/.test(parts[i]), parts[i]);
  });
});
test('AC25 Saturday record lists sent non-daily chores only', function () {
  var sim = simulate('2026-12-07', '2026-12-12', { fail: ['2026-12-09'] });
  var body = sim.days['2026-12-12'].result.email.body;
  var rec = body.split('Assigned this week\n')[1];
  ok(rec, 'no record');
  ok(rec.indexOf('Daily ') < 0 && rec.indexOf('Wed, Dec 9') < 0 && rec.indexOf('Mon, Dec 7') >= 0);
});
test('AC25 failed Saturday record moves to the next sent email, once', function () {
  var sim = simulate('2026-12-07', '2026-12-16', { fail: ['2026-12-12', '2026-12-14'] });
  ok(/Assigned last week\nMon, Dec 7/.test(sim.days['2026-12-15'].result.email.body));
  ok(sim.days['2026-12-16'].result.email.body.indexOf('Assigned last week') < 0);
});

/* ---------- the Google connection, with stand-ins for Google's services ---------- */
var fake = { props: {}, mail: [], triggers: [], now: '2026-12-07', failTo: null, rows: sheet(), email: MAIL };
var PropertiesService = { getScriptProperties: function () { return {
  getProperty: function (k) { return k in fake.props ? fake.props[k] : null; },
  setProperties: function (o) { for (var k in o) { ok(o[k].length < 9000, 'property too large'); fake.props[k] = o[k]; } }
}; } };
var SpreadsheetApp = { // read-only on purpose: any write would throw (AC9)
  getActiveSpreadsheet: function () { return {
    getSpreadsheetTimeZone: function () { return 'America/Chicago'; },
    getSheetByName: function () { return { getRange: function (a) { return {
      getValue: function () { return fake.email; },
      getValues: function () { return fake.rows; } }; } }; } }; },
  getUi: function () { return { alert: function (t) { fake.alert = t; } }; }
};
var Utilities = { formatDate: function (d, z, f) { return f === 'H' ? '5' : fake.now; } };
var MailApp = { sendEmail: function (to, s, b) { if (to === fake.failTo) throw new Error('down'); fake.mail.push({ to: to, subject: s, body: b }); } };
var Session = { getEffectiveUser: function () { return { getEmail: function () { return 'owner@example.test'; } }; } };
var LockService = { getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } };
var ScriptApp = {
  getProjectTriggers: function () { return fake.triggers; },
  deleteTrigger: function (t) { fake.triggers.splice(fake.triggers.indexOf(t), 1); },
  newTrigger: function (name) {
    var t = { getHandlerFunction: function () { return name; } };
    var b = { timeBased: function () { return b; }, atHour: function (h) { t.hour = h; return b; },
      nearMinute: function (n) { t.minute = n; return b; }, everyDays: function () { return b; },
      inTimezone: function () { return b; }, create: function () { fake.triggers.push(t); } };
    return b;
  }
};

function glueTests() {
  test('Glue: morning run sends once and logs it', function () {
    morningRun(); morningRun();
    eq(fake.mail.length, 1); eq(fake.mail[0].to, MAIL);
  });
  test('AC10 the address is never stored', function () {
    ok(JSON.stringify(fake.props).indexOf('example.test') < 0);
  });
  test('Glue: a failed send is not logged and carries over', function () {
    fake.now = '2026-12-08'; fake.failTo = MAIL; fake.mail = [];
    morningRun();
    ok(!loadState_().log['2026-12-08']);
    eq(fake.mail.length, 1); eq(fake.mail[0].to, 'owner@example.test');
    fake.now = '2026-12-09'; fake.failTo = null;
    var missed = RHC.pending(loadState_(), '2026-12-09').map(function (o) { return o.key; });
    ok(missed.length > 0, 'nothing was waiting');
    morningRun();
    var sent = loadState_().log['2026-12-09'].map(function (e) { return e[0]; });
    ok(sent.indexOf(missed[0]) >= 0, 'oldest missed chore not sent');
  });
  test('Glue: test email and check change no log', function () {
    var before = JSON.stringify(fake.props);
    sendTest(); checkSheet();
    eq(JSON.stringify(fake.props), before);
  });
  test('Glue: turning on twice leaves one trigger near 5:15; off removes it', function () {
    turnOn(); turnOn(); eq(fake.triggers.length, 1); eq(fake.triggers[0].hour, 5); eq(fake.triggers[0].minute, 15);
    turnOff(); eq(fake.triggers.length, 0);
  });
}
