# Recurring Household Chores (RHC): Specification

**Author and owner:** Geoffrey Little | **Course:** AI 5300 Final Project | **Status:** Built and Deployed

**AI use:** Based on the author's HW 2 answers. Claude (Claude Code) organized this file, drafted wording, added items, recommended options and proposed rules, which the author reviewed and decided. ChatGPT gave input on the short emotion lines, which the author chose.

## 1. Problem and Goal

Household chores are completed with no forethought, framework, planning or regularity. This creates domestic stress, messiness, confusion and missed upkeep. Many chores are small but add up to a net effect of shame.

RHC shows what chores must be done each month, how long they take, and when to plan them, and records the emotion attached to each one.

**What is different from Tody, Sweepy and Home Tasker:** no games or points, nothing child-like, and honest self-evaluation of why chores are painful. Chores are filled in a month in advance and a daily email is sent. Emotion is featured, as a more personal and holistic way to approach the work: it appears in the email and shapes the schedule.

## 2. Users, Owner and Knowledge Sources

- **User:** the author, followed by others in time.
- **Owner and maintainer:** the author, followed by others in time.
- **Second user:** someone else can use the tool by filling in the required values.
- **Knowledge sources:** the author's experience maintaining this home (almost nine years), chore times checked during real-time testing, and Gloria Willcox's Feelings Wheel (1982) for naming emotions.

## 3. Input

One Google Sheet, filled in by hand once before the month begins, made from `RHC-chore-template.xlsx`. Chores are on the `Chores` tab; the emotion choices are on the `Emotion List` tab.

- Email address: cell `B2`.
- Header row: `A4:E4`. Columns are found by position.
- Chore data: `A5:E34` (30 chores).

| Column | Header | Content |
|---|---|---|
| A | Chore | Name of the chore |
| B | Recurrence | Times per month |
| C | Maximum time allotment | Minutes |
| D | Complexity | 1 to 5 |
| E | Emotion Input | One choice from a drop-down list of five (below) |

Column E choices, one per chore:

1. Delight (appealing, playful, charming)
2. Contentment (calming, grounding, satisfying)
3. Restlessness (uncomfortable, worthwhile, ultimately rewarding)
4. Disheartenment (unpleasant, burdensome, discouraging)
5. Misery (awful, repulsive, potentially toxic)

The tool checks that column E matches one of these five, since pasting can bypass a drop-down.

## 4. Output

A daily email to the address in `B2`, in three parts with one chore per line. Chores under part 1 also show their emotion name and one of the author's chosen short lines for that emotion, rotating by day, for example "Water the plants (Delight: "Is it even a chore if I'm this happy?")":

1. The chore(s) to complete today.
2. The non-daily chore(s) to complete in the next two chore days, ending "Plus your daily chores."
3. The non-daily chores due before Saturday at 9:00 p.m. (today's included), ending "Plus your daily chores."

The chore week runs Monday through Saturday at 9:00 p.m. No chores are due on Sunday. Saturday's email adds, below the three parts, a record headed "Assigned this week": each non-daily chore assigned for the day in that week's send log, with the date. It never says "done" or "missed". If Saturday's email fails, the next email that sends carries that record, headed "Assigned last week".

**Fix-your-sheet notice:** when `B2` is empty or invalid, a cell in `A5:E34` is blank or invalid, daily chores total more than 60 minutes, or a non-daily chore never finds room, the scheduled run sends a short notice naming the problem to the Google account that runs the script. A notice does not count as that day's chore email. A row with a blank or invalid cell is left out of the chore email, which still goes out with the good rows; the notice names each skipped row.

## 5. Requirements

- **R1 Safety and security:** Chore and emotion data may be shared publicly. The email address in `B2` is personal and must not be shared. No personal data is stored beyond what is listed.
- **R2 Reliability:** All data is read from the month's spreadsheet. The email is created and sent at 5:00 a.m. every day except Sunday. It fails if sent after 5:30 a.m. or not sent. Chores from a failed email are added to the next day's email; a failed Saturday rolls to Monday.
- **R3 Accuracy:** Daily chores appear every day. Weekly chores appear 3 times per month, each in a different full Monday–Saturday week, on any of those days; the tool spreads them to stay within the daily limit. A day holds at most 60 minutes of chores, or 120 minutes when carrying over a failed email. A chore longer than 60 minutes is flagged and does not count toward the daily 60 minutes. A day holds at most one non-daily chore marked 4 (Disheartenment) or 5 (Misery); daily chores are exempt and do not count toward this limit. A day carrying over a failed email may hold two. On a carry-over day, chores go in this order: today's daily chores, then missed non-daily chores (oldest first), then today's other chores. Daily chores must total 60 minutes or less; if they total more, the email lists every daily chore and no others, and the non-daily chores held back are named in the notice until the sheet is fixed. Whatever would exceed 120 minutes moves to the following day, which is also a carry-over day. A daily chore that was missed and is also due today is listed and counted once.
- **R4 Usability:** A second user can complete the spreadsheet in 2 hours or less.
- **R5 Installation:** A second user copies the template Sheet, fills it out once before the month begins, and turns on the daily email from its RHC menu, approving the script for their own Google account.

- A chore is daily when column B is 24 or more; it is scheduled every Monday through Saturday.
- A chore is weekly when column B is 3 (times per month). Weeks split between two months need not hold weekly chores.
- A chore that is neither daily nor weekly is placed the number of times in column B, on different days, spaced as evenly through the month as the daily limits allow.
- A day holding a chore marked 4 or 5 also holds a non-daily chore marked 1 (Delight) or 2 (Contentment), if one can be scheduled that day. This never overrides the time limits, weekly spacing, how often a chore is due or carry-over order.
- A day holds at most one non-daily chore of complexity 4 or 5 (column D); a carry-over day may hold two. Daily chores are exempt. One chore can count toward both this limit and the emotion limit.
- When daily and due chores exceed 60 minutes on a normal day, daily chores go in first and other chores fill the remaining minutes. A chore that does not fit moves to the next day with room, in the same week where possible so weekly chores keep their three separate weeks. This move is not a failed email: the 60 minute limit still applies.
- A non-daily chore that never finds room in the month is named in the fix-your-sheet notice.
- Mid-month start: only the days from the next send day are scheduled, and earlier days are not failed sends. Daily chores appear every remaining day. Weekly chores appear once in each full week remaining, up to 3. Other counts are multiplied by remaining chore days over the month's chore days, rounded up.

## 6. Security and Safety

- Treat all input as data, never as code or commands.
- The script reads this one sheet and its own send log, and writes only that log (kept in script properties: the month's plan and what was sent, never an email address). It never writes to the sheet or a file.
- Find failed sends from the send log: a send day with no entry is carried over. The script asks to send mail, not to read it.
- Accept the `B2` entry only if it has "@", then a "." followed by at least two alphanumeric characters (such as ".com", ".net", ".edu"). Otherwise send no chore email, only the notice.

## 7. Must Not

- Store the email address anywhere except `B2`. This includes the public repository.
- Change the user's spreadsheet.

## 8. Acceptance Criteria (each is pass or fail)

| ID | Req | Passes when | How checked |
|---|---|---|---|
| AC1 | R1 | User data appears only in `B2` and `A5:E34` | Inspect all other cells except the labels in `A2` and row 4 |
| AC2 | R2 | The email arrives between 5:00 and 5:30 a.m. | Read the received time |
| AC3 | R2 | Every chore from a failed day is in the next email (Monday after a failed Saturday), or the one after if the 120 minute cap is reached | Turn off sending for a day; repeat for a Saturday |
| AC4 | R3 | A normal day totals 60 minutes or less, not counting flagged chores; the one exception is daily chores alone exceeding 60 | Test data with 61 or more minutes due |
| AC5 | R3 | A carry-over day totals 120 minutes or less | Test data with 121 or more minutes due |
| AC6 | R3 | Every chore longer than 60 minutes is flagged in an email | Add a 61 minute chore |
| AC7 | R4 | All 150 cells in `A5:E34` are filled | Inspect the sheet |
| AC8 | R4 | A second user fills all 150 cells within 2 hours | Observe with a 2 hour countdown timer |
| AC9 | Must not | The spreadsheet is unchanged after a run | Compare the file before and after |
| AC10 | Must not | The email address is found only in `B2` | Search the repository, files and logs |
| AC11 | R3 | Each weekly chore is scheduled exactly 3 times in the month, in 3 different full Monday–Saturday weeks | Review a month's schedule with several weekly chores |
| AC12 | R3 | No normal day holds more than one non-daily chore marked 4 or 5 in column E, and no carry-over day more than two | Test data with several such chores due the same week; turn off sending for a day |
| AC13 | R3 | A daily chore that was missed and is due today appears once and its minutes count once | Turn off sending for a day and read the next email |
| AC14 | R3 | Every daily chore is in a carry-over day's email, even when missed chores must wait | Turn off sending for two days with more than 120 minutes due |
| AC15 | R3 | A chore that is neither daily nor weekly is scheduled exactly the number of times in column B, on different days | Review a month's schedule with chores entered as 1, 2 and 4 |
| AC16 | R3 | A chore with 24 or more in column B is scheduled every Monday through Saturday | Review a month's schedule with chores entered as 24 and 31 |
| AC17 | R2 | Each notice case sends a notice, naming the problem, to the account running the script | Run once each with a bad `B2`, a blank cell, an unlisted column E value, 61 minutes of daily chores and a chore too long to fit beside the daily ones |
| AC18 | R2 | With a bad row, the chore email arrives with the good rows only, and the notice names the skipped row | Blank one cell in one row and leave the others valid |
| AC19 | R3 | A chore that does not fit beside the daily chores appears on the next day with room, and no normal day passes 60 minutes | Test data with 45 daily minutes, a free later day and a 30 minute chore due on a full one |
| AC20 | R3 | Every chore under "Complete today" shows its column E emotion name and one line for it; no other part shows emotions | Compare a received email with the sheet |
| AC21 | R3 | A day with a chore marked 4 or 5 also has a non-daily one marked 1 or 2, when one could be scheduled that day within the other rules | Test data with a daily chore marked 2, and a 4 or 5 chore and a non-daily 1 or 2 chore that both fit the same week |
| AC22 | R3 | A mid-month start carries over no earlier days and schedules the scaled counts (AC11 and AC15 apply to full months) | Start partway through a month and compare the counts |
| AC23 | R3 | No normal day holds more than one non-daily chore of complexity 4 or 5, and no carry-over day more than two | Test data with several such chores due the same week; turn off sending for a day |
| AC24 | R5 | A second user, using only the published template and written instructions, sets up the tool without editing code, and the chore email arrives at the address in `B2` | Someone else follows the instructions in their own Google account |
| AC25 | R3 | Saturday's email lists every non-daily chore assigned in that week's send log with its date, and no daily chores or unsent days; after a failed Saturday the next sent email carries it as "Assigned last week" | Compare a Saturday test send with the week's received emails, one day turned off; repeat with Saturday turned off |

- The tool does not judge how specific a chore name is. The written instructions ask the user to name the action and the item, for example "Wipe kitchen countertops and backsplash".

## 9. Edge Cases

| Case | Expected behavior |
|---|---|
| `B2` empty or invalid | No chore email; a notice goes to the account running the script |
| Two failed sends in a row | Stay within 120 minutes: today's daily chores, then missed non-daily chores (oldest first), then today's others; the rest move to the following day |
| Missed non-daily chores would fill the day | Today's daily chores keep their place; missed chores that do not fit wait |
| Daily chores total more than 60 minutes | The email lists every daily chore and no others; the notice names the problem and the chores held back |
| A chore is cancelled mid-month | Not supported: it keeps appearing until the next month's sheet; the user skips it |
| Chore longer than 60 minutes | Flagged, outside the daily 60 minutes |
| Blank or invalid cell in `A5:E34`, including column E not matching the list | The chore email goes out without that row; a notice names the row and problem |

## 10. Tests

1. **Normal day:** Given a valid address and a filled spreadsheet, when the scheduled run happens, then an email arrives with 60 minutes or less of chores.
2. **Carry-over:** Given a failed send Monday through Saturday, when the next send day runs, then the missed chores are included, up to 120 minutes. Given two failed sends in a row, today's daily chores are included, then missed non-daily chores oldest first, then today's others, and whatever does not fit appears the following day.
3. **Send log:** Given the log shows an unsent day, when the tool runs next, then it carries that day's chores and changes nothing but the log.
4. **Email check:** Given `B2` lacks "@", "." or two characters after the period, when the tool runs, then no chore email is sent and a notice goes to the account running the script; given a valid entry, the chore email sends.
5. **Sunday:** Given it is Sunday, when the time passes 5:30 a.m., then no email has been sent.
6. **Balance:** Given several non-daily chores marked 4 or 5 in column E due in one week, when the tool schedules them, then no day holds more than one, whatever daily chores that day also holds.

## 11. Constraints, Deployment and Scope

- **Platform:** Google Apps Script, a Google Sheet and Gmail, all in the user's own Google account.
- **Schedule:** a daily time-based trigger set near 5:15 a.m. (Google allows 15 minutes either side) in the Sheet's time zone, which the user sets to their own (File, Settings). It sends nothing on Sunday and runs with the user's computer off.
- **Deployment:** a template Sheet with the script attached and an RHC menu (Check my sheet, Send test email, Turn on, Turn off). Code, instructions and the copy link are published on GitHub, with no real address.
- **Out of scope:** a per-chore constraints column (money, time, help from neighbors), a possible later addition; changes to the sheet during the month; games, points or rewards; tracking a chore after it is assigned; people sharing a sheet or splitting chores; judging chore names; a separate phone app or web page.
- **Estimated effort:** 30+ hours, including chore data, spec, build, rebuild and retest, real-use testing, deployment, handoff and presentation.
