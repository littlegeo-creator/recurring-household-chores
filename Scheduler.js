/**
 * Recurring Household Chores (RHC): scheduling rules.
 * Pure logic with no Google services, so it can be tested anywhere.
 * Requirement and criterion numbers refer to SPEC.md.
 */
var RHC = (function () {
  'use strict';

  var EMOTIONS = [
    '1. Delight (appealing, playful, charming)',
    '2. Contentment (calming, grounding, satisfying)',
    '3. Restlessness (uncomfortable, worthwhile, ultimately rewarding)',
    '4. Disheartenment (unpleasant, burdensome, discouraging)',
    '5. Misery (awful, repulsive, potentially toxic)'
  ];
  var FIRST_ROW = 5;
  var NORMAL_CAP = 60;
  var CARRY_CAP = 120;
  var DAILY_AT = 24;
  var ATTEMPTS = 1500;

  // ---------- dates, as 'YYYY-MM-DD' strings ----------
  function toDate(s) { return new Date(s + 'T00:00:00Z'); }
  function addDays(s, n) {
    var d = toDate(s);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function weekday(s) { return toDate(s).getUTCDay(); } // 0 is Sunday
  function isChoreDay(s) { return weekday(s) !== 0; }
  function mondayOf(s) { return addDays(s, -((weekday(s) + 6) % 7)); }
  function nextChoreDay(s) { while (!isChoreDay(s)) s = addDays(s, 1); return s; }
  function monthChoreDays(month) {
    var out = [];
    for (var s = month + '-01'; s.slice(0, 7) === month; s = addDays(s, 1)) {
      if (isChoreDay(s)) out.push(s);
    }
    return out;
  }
  function fullWeeks(days) {
    var count = {};
    days.forEach(function (d) { count[mondayOf(d)] = (count[mondayOf(d)] || 0) + 1; });
    return Object.keys(count).filter(function (w) { return count[w] === 6; }).sort();
  }
  function label(s) {
    var d = toDate(s);
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()] + ', ' +
      ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()] +
      ' ' + d.getUTCDate();
  }

  // ---------- input ----------
  function validEmail(s) {
    return /^[^@\s,;<>]+@[^@\s,;<>]+\.[A-Za-z0-9]{2,}$/.test(String(s || '').trim());
  }
  function wholeNumber(v) {
    if (typeof v === 'string' && v.trim() === '') return null;
    var n = Number(v);
    return typeof v !== 'boolean' && isFinite(n) && n === Math.floor(n) && n >= 1 ? n : null;
  }
  /** rows: the values of A5:E34. Everything is treated as data. */
  function parseRows(rows) {
    var chores = [], problems = [];
    rows.forEach(function (r, i) {
      var row = FIRST_ROW + i;
      var name = String(r[0] === null || r[0] === undefined ? '' : r[0]).replace(/\s+/g, ' ').trim();
      var rec = wholeNumber(r[1]), minutes = wholeNumber(r[2]), complexity = wholeNumber(r[3]);
      var emotion = EMOTIONS.indexOf(String(r[4] || '').trim()) + 1;
      var bad = [];
      if (!name) bad.push('A (chore)');
      if (rec === null) bad.push('B (recurrence)');
      if (minutes === null) bad.push('C (minutes)');
      if (complexity === null || complexity > 5) bad.push('D (complexity)');
      if (!emotion) bad.push('E (emotion)');
      if (bad.length) {
        problems.push('Row ' + row + ' was skipped: blank or invalid column ' + bad.join(', ') + '.');
      } else {
        chores.push({ id: row, name: name, rec: rec, minutes: minutes, complexity: complexity, emotion: emotion });
      }
    });
    return { chores: chores, problems: problems };
  }

  // ---------- chore facts ----------
  function isDaily(c) { return c.rec >= DAILY_AT; }
  function counted(c) { return c.minutes > NORMAL_CAP ? 0 : c.minutes; } // R3: long chores are flagged, not counted
  function isHard(c) { return c.emotion >= 4; }
  function isComplex(c) { return c.complexity >= 4; }
  function isPleasant(c) { return c.emotion <= 2; }
  function emotionName(c) { return EMOTIONS[c.emotion - 1].replace(/^\d\. /, '').replace(/ \(.*$/, ''); }
  // Lines for each emotion, chosen by the author with input from ChatGPT; shown only under "Complete today".
  var LINES = [
    ["Oh, this is almost indecently pleasant.", "Is it even a chore if I'm this happy?", "A little treat masquerading as a responsibility.",
     "Well, aren't I having a lovely little time?", "I'd do this recreationally, but that seems excessive.", "Practically a hobby with moral benefits.",
     "How fortunate that this needs doing. Basically pinching myself."],
    ["Mmmmm. Self-care in sensible shoes.", "Monks do this all day long. Praise be.", "Mmmm... All is well in my little corner of the universe.",
     "A little housekeeping? Or is this soul-craft?", "Inner peace, with measurable results.", "The nervous system sends its regards.",
     "No glamour detected, By Design."],
    ["Not exactly a thrill, but there's virtue in it.", "The pleasure is largely in having done it.", "Character-building, apparently.",
     "The anticipation of being finished is my North Star.", "Can't AI do this?", "Apparently, this is what responsible people do.",
     "The benefits are clear. The enthusiasm is theoretical."],
    ["Too proud to hire this out. My little secret, managed expertly.", "An indignity, yes, but I perform it with competence.", "Nobody knows the sacrifices I make.",
     "I perform this with considerably more grace than it deserves.", "One of the less publicized aspects of self-sufficiency.",
     "My dignity remains intact, though under review.", "I have made peace with neither the process nor its necessity."],
    ["At least the authorities aren't involved—yet.", "There must be a better way to inhabit a human body.", "A compelling argument against adulthood.",
     "I question the series of life choices that brought me here.", "Another quiet chapter in history's longest martyrdom.",
     "Somewhere, someone is being paid handsomely to do this.", "I shall emerge from this a different, less trusting person.",
     "There are things about my life I prefer not to document.", "Whatever spiritual growth this affords me, I'd gladly return it."]
  ];
  function dayNumber(date) { return Math.floor(toDate(date).getTime() / 86400000); }
  /** Name, emotion and one line. The line rotates by date, and by position when an emotion repeats in one email. */
  function shownToday(c, date, seen) {
    var k = seen[c.emotion] || 0;
    seen[c.emotion] = k + 1;
    var set = LINES[c.emotion - 1];
    return c.name + ' (' + emotionName(c) + ': “' + set[(dayNumber(date) + k) % set.length] + '”' +
      (c.minutes > NORMAL_CAP ? '; flagged: over 60 minutes' : '') + ')';
  }
  function sum(list) { return list.reduce(function (t, c) { return t + counted(c); }, 0); }

  function random(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- month plan ----------
  function timesFor(c, all, days) {
    if (c.rec === 3) return Math.min(3, fullWeeks(days).length);
    if (days.length === all.length) return c.rec;
    return Math.ceil(c.rec * days.length / all.length); // mid-month start (AC22)
  }

  function buildPlan(chores, start) {
    var month = start.slice(0, 7);
    var all = monthChoreDays(month);
    var days = all.filter(function (d) { return d >= start; });
    var daily = chores.filter(isDaily);
    var others = chores.filter(function (c) { return !isDaily(c); });
    var plan = { month: month, start: start, days: {}, unplaced: [], held: [] };
    days.forEach(function (d) { plan.days[d] = []; });
    if (sum(daily) > NORMAL_CAP) {
      plan.held = others.map(function (c) { return c.id; });
      return plan;
    }
    var room = NORMAL_CAP - sum(daily);
    var weeks = fullWeeks(days);
    var dailyHard = daily.some(isHard);
    var byId = {};
    others.forEach(function (c) { byId[c.id] = c; });

    function canAdd(list, c, d) {
      if (list.indexOf(c) >= 0) return false;
      if (sum(list) + counted(c) > room) return false;
      if (isHard(c) && list.some(isHard)) return false;
      if (isComplex(c) && list.some(isComplex)) return false;
      if (c.rec === 3) {
        var week = mondayOf(d);
        if (weeks.indexOf(week) < 0) return false;
        for (var other in slots) {
          if (other !== d && mondayOf(other) === week && slots[other].indexOf(c) >= 0) return false;
        }
      }
      return true;
    }
    function needsPartner(list) {
      return (dailyHard || list.some(isHard)) && !list.some(isPleasant);
    }
    var slots;

    // AC21: move a pleasant chore onto a hard day when every other rule still holds.
    function pair() {
      days.forEach(function (d) {
        if (!needsPartner(slots[d])) return;
        for (var i = 0; i < days.length; i++) {
          var from = days[i];
          if (from === d) continue;
          for (var j = 0; j < slots[from].length; j++) {
            var c = slots[from][j];
            if (!isPleasant(c)) continue;
            var rest = slots[from].filter(function (x) { return x !== c; });
            if (needsPartner(rest)) continue;
            slots[from] = rest;
            if (canAdd(slots[d], c, d)) { slots[d].push(c); return; }
            slots[from] = rest.concat([c]);
          }
        }
      });
    }

    // How far occurrence k of n sits from its ideal spot, in ideal gaps, squared so big misses cost most.
    function miss(p, k, n) {
      var e = (p - (k + 0.5) * days.length / n) * n / days.length;
      return e * e * 10;
    }
    var best = null, complete = 0;
    for (var attempt = 0; attempt < ATTEMPTS && complete < 25; attempt++) {
      var rnd = random(attempt + 1);
      slots = {};
      days.forEach(function (d) { slots[d] = []; });
      var unplaced = {}, spread = 0;
      var order = others.map(function (c) {
        var weight = (c.rec === 3 ? 1000 : 0) + (isHard(c) || isComplex(c) ? 200 : 0) +
          counted(c) * (attempt ? 0.4 + 1.2 * rnd() : 1);
        return { c: c, weight: weight };
      }).sort(function (a, b) { return b.weight - a.weight || a.c.id - b.c.id; });
      order.forEach(function (item) {
        var c = item.c, n = timesFor(c, all, days);
        for (var k = 0; k < n; k++) {
          var target = (k + 0.5) * days.length / n;
          var pick = null, pickCost = Infinity;
          days.forEach(function (d, i) {
            if (!canAdd(slots[d], c, d)) return;
            var cost = sum(slots[d]) / 10 + Math.abs(i + 0.5 - target) * 2 + (attempt ? rnd() * 8 : 0);
            if (cost < pickCost) { pick = d; pickCost = cost; }
          });
          if (pick) slots[pick].push(c);
          else unplaced[c.id] = (unplaced[c.id] || 0) + 1;
        }
      });
      pair();
      others.forEach(function (c) {
        if (c.rec === 3) return;
        var at = [];
        days.forEach(function (d, i) { if (slots[d].indexOf(c) >= 0) at.push(i + 0.5); });
        at.forEach(function (p, k) { // rare chores matter more: error counted against the ideal gap
          spread += miss(p, k, at.length);
        });
      });
      var missing = Object.keys(unplaced).reduce(function (t, id) { return t + unplaced[id]; }, 0);
      var lonely = days.filter(function (d) { return needsPartner(slots[d]); }).length;
      var score = missing * 1e7 + lonely * 1e4 + spread;
      if (!missing && !lonely) complete++;
      if (!best || score < best.score) {
        best = { score: score, slots: slots, unplaced: Object.keys(unplaced).map(Number) };
      }
    }
    // Spacing pass: move single occurrences to days that sit closer to an even spread,
    // only when every other rule still holds and no day loses its pleasant partner.
    function spreadOf(c) {
      var at = [], t = 0;
      days.forEach(function (d, i) { if (slots[d].indexOf(c) >= 0) at.push(i + 0.5); });
      at.forEach(function (p, k) { t += miss(p, k, at.length); });
      return t;
    }
    function lonely2(a, b) { return [a, b].filter(function (d) { return needsPartner(slots[d]); }).length; }
    if (best) {
      slots = best.slots;
      for (var round = 0, moved = true; moved && round < 30; round++) {
        moved = false;
        others.forEach(function (c) {
          if (c.rec === 3) return;
          days.forEach(function (from) {
            days.forEach(function (to) {
              if (to === from || slots[from].indexOf(c) < 0) return;
              var before = spreadOf(c), lonelyBefore = lonely2(from, to), at = slots[from].indexOf(c);
              slots[from].splice(at, 1);
              if (canAdd(slots[to], c, to)) {
                slots[to].push(c);
                if (spreadOf(c) < before - 1e-9 && lonely2(from, to) <= lonelyBefore) { moved = true; return; }
                slots[to].pop();
              }
              slots[from].splice(at, 0, c);
              if (slots[from].indexOf(c) < 0) return;
              // Swap: c goes to `to`, one chore from `to` comes back to `from`.
              slots[to].slice().forEach(function (e) {
                if (e.rec === 3 || slots[from].indexOf(c) < 0 || slots[from].indexOf(e) >= 0 ||
                    slots[to].indexOf(e) < 0 || slots[to].indexOf(c) >= 0) return;
                var was = spreadOf(c) + spreadOf(e), lonelyWas = lonely2(from, to);
                var ci = slots[from].indexOf(c), ei = slots[to].indexOf(e);
                slots[from].splice(ci, 1);
                slots[to].splice(ei, 1);
                if (canAdd(slots[to], c, to) && canAdd(slots[from], e, from)) {
                  slots[to].push(c);
                  slots[from].push(e);
                  if (spreadOf(c) + spreadOf(e) < was - 1e-9 && lonely2(from, to) <= lonelyWas) {
                    moved = true;
                    return;
                  }
                  slots[to].pop();
                  slots[from].pop();
                }
                slots[from].splice(ci, 0, c);
                slots[to].splice(ei, 0, e);
              });
            });
          });
        });
      }
    }
    days.forEach(function (d) {
      plan.days[d] = best ? best.slots[d].map(function (c) { return c.id; }) : [];
    });
    plan.unplaced = best ? best.unplaced : [];
    return plan;
  }

  // ---------- log and carry-over ----------
  function deliveredKeys(state) {
    var set = {};
    Object.keys(state.log).forEach(function (d) {
      state.log[d].forEach(function (e) { set[e[0]] = true; });
    });
    return set;
  }
  /** Non-daily occurrences due before `date` that no sent email has carried, oldest first. */
  function pending(state, date) {
    var done = deliveredKeys(state);
    var list = state.extra.slice();
    var byId = {};
    state.chores.forEach(function (c) { byId[c.id] = c; });
    Object.keys(state.plan.days).sort().forEach(function (d) {
      if (d >= date) return;
      state.plan.days[d].forEach(function (id) { list.push({ key: d + '|' + id, due: d, chore: byId[id] }); });
    });
    return list.filter(function (o) { return !done[o.key]; })
      .sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : a.chore.id - b.chore.id; });
  }
  function missedSend(state, date) {
    for (var d = state.plan.start; d < date; d = addDays(d, 1)) {
      if (isChoreDay(d) && !state.log[d]) return true;
    }
    return false;
  }

  function ensurePlan(state, parsed, date) {
    var fingerprint = JSON.stringify(parsed.chores);
    var same = state && state.plan.month === date.slice(0, 7);
    // A plan made from a sheet with problems is remade once the sheet changes, so fixes take effect.
    if (same && !(state.flawed && state.fingerprint !== fingerprint)) return state;
    var plan = buildPlan(parsed.chores, date);
    var log = {};
    if (state) {
      var oldest = addDays(date.slice(0, 7) + '-01', -14);
      Object.keys(state.log).forEach(function (d) { if (d >= oldest) log[d] = state.log[d]; });
    }
    return {
      since: state ? state.since : date,
      chores: parsed.chores,
      plan: plan,
      extra: state ? pending(state, date) : [],
      log: log,
      fingerprint: fingerprint,
      flawed: parsed.problems.length > 0 || plan.held.length > 0 || plan.unplaced.length > 0
    };
  }

  // ---------- today's email ----------
  function unique(list) {
    return list.filter(function (x, i) { return list.indexOf(x) === i; });
  }
  function recordLines(state, monday, today, todays) {
    var lines = [];
    for (var i = 0; i < 6; i++) {
      var d = addDays(monday, i);
      var entries = d === today ? todays : state.log[d] || [];
      entries.forEach(function (e) {
        if (e.length > 1) lines.push(label(d) + ': ' + e[1]);
      });
    }
    return lines.length ? lines : ['No non-daily chores.'];
  }

  /**
   * Works out one morning. input: { email: B2, rows: A5:E34 }.
   * Returns the new state, the chore email (or null), the log entry to save
   * if that email is sent, and the notice problems.
   */
  function prepare(previous, input, date) {
    var nothing = { state: previous, email: null, entry: null, problems: [] };
    if (!isChoreDay(date)) return nothing; // Sunday: nothing at all
    var parsed = parseRows(input.rows);
    var state = ensurePlan(previous, parsed, date);
    var current = {};
    parsed.chores.forEach(function (c) { current[c.id] = true; });
    var daily = state.chores.filter(function (c) { return isDaily(c) && current[c.id]; });
    var overDaily = sum(daily) > NORMAL_CAP;
    var byId = {};
    state.chores.forEach(function (c) { byId[c.id] = c; });

    var problems = [];
    var to = String(input.email || '').trim();
    if (!validEmail(to)) problems.push('Cell B2 is empty or is not a valid email address, so no chore email was sent.');
    problems = problems.concat(parsed.problems);
    if (overDaily) {
      var held = state.chores.filter(function (c) { return !isDaily(c); }).map(function (c) { return c.name; });
      problems.push('Daily chores total more than 60 minutes. Held back until fixed: ' + held.join('; ') + '.');
    }
    state.plan.unplaced.forEach(function (id) {
      problems.push('No room was found this month for every occurrence of: ' + byId[id].name + '.');
    });

    var waiting = pending(state, date).filter(function (o) { return current[o.chore.id]; });
    var planned = (state.plan.days[date] || []).filter(function (id) { return current[id]; })
      .map(function (id) { return { key: date + '|' + id, due: date, chore: byId[id] }; });
    var carry = waiting.length > 0 || missedSend(state, date);
    var chosen = [], later = [];
    if (!overDaily) {
      var cap = carry ? CARRY_CAP : NORMAL_CAP;
      var limit = carry ? 2 : 1;
      var used = sum(daily), hard = 0, complex = 0;
      waiting.concat(planned).forEach(function (o) {
        var c = o.chore;
        if (chosen.some(function (x) { return x.chore.id === c.id; }) || used + counted(c) > cap ||
            (isHard(c) && hard >= limit) || (isComplex(c) && complex >= limit)) {
          later.push(o);
          return;
        }
        chosen.push(o);
        used += counted(c);
        if (isHard(c)) hard++;
        if (isComplex(c)) complex++;
      });
    }
    if (!validEmail(to)) return { state: state, email: null, entry: null, problems: problems };

    var todays = daily.concat(chosen.map(function (o) { return o.chore; }));
    var entry = daily.map(function (c) { return [date + '|' + c.id]; })
      .concat(chosen.map(function (o) { return [o.key, o.chore.name, emotionName(o.chore)]; }));

    var upcoming = [], d = date;
    for (var n = 0; n < 2; n++) {
      d = nextChoreDay(addDays(d, 1));
      if (state.plan.days[d]) {
        upcoming = upcoming.concat(daily, overDaily ? [] : state.plan.days[d].filter(function (id) {
          return current[id];
        }).map(function (id) { return byId[id]; }));
      }
    }
    var week = todays.concat(later.map(function (o) { return o.chore; }));
    for (var w = addDays(date, 1); !overDaily && weekday(w) !== 0; w = addDays(w, 1)) {
      (state.plan.days[w] || []).forEach(function (id) { if (current[id]) week.push(byId[id]); });
    }
    // Three parts, one chore per line. Daily chores and emotions appear only under today.
    function part(heading, texts, dailyToo) {
      var lines = unique(texts).map(function (s) { return '- ' + s; });
      if (!lines.length) lines = [dailyToo ? 'No other chores.' : 'No chores.'];
      if (dailyToo) lines.push('Plus your daily chores.');
      return [heading].concat(lines).join('\n');
    }
    function others(list) { return list.filter(function (c) { return !isDaily(c); }); }
    function names(list) { return others(list).map(function (c) { return c.name; }); }
    var seen = {};
    var body = [
      part('Complete today', todays.map(function (c) { return shownToday(c, date, seen); }), false),
      part('Coming in the next two chore days', names(upcoming), daily.length > 0),
      part('Due before Saturday at 9:00 p.m.', names(week), daily.length > 0)
    ];

    var saturday = addDays(mondayOf(date), -2);
    var sentSince = Object.keys(state.log).some(function (k) { return k >= saturday && k < date; });
    if (saturday >= state.since && !sentSince) { // AC25: Saturday's record was never sent
      body.push(['Assigned last week'].concat(recordLines(state, addDays(saturday, -5), null, [])).join('\n'));
    }
    if (weekday(date) === 6) {
      body.push(['Assigned this week'].concat(recordLines(state, mondayOf(date), date, entry)).join('\n'));
    }

    return {
      state: state,
      email: { to: to, subject: 'RHC chores for ' + label(date), body: body.join('\n\n') },
      entry: entry,
      problems: problems
    };
  }

  /** Call only after the email was handed to Google successfully. */
  function recordSent(state, date, entry) {
    state.log[date] = entry;
    var done = deliveredKeys(state);
    state.extra = state.extra.filter(function (o) { return !done[o.key]; });
    return state;
  }

  return {
    EMOTIONS: EMOTIONS, validEmail: validEmail, parseRows: parseRows, buildPlan: buildPlan,
    prepare: prepare, recordSent: recordSent, pending: pending, addDays: addDays,
    nextChoreDay: nextChoreDay, monthChoreDays: monthChoreDays, mondayOf: mondayOf,
    isChoreDay: isChoreDay, label: label
  };
})();
