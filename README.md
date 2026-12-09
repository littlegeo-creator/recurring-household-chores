# Recurring Household Chores (RHC)

RHC sends you one email every morning (except Sunday) telling you which household chores to do today, which are coming in the next two chore days, and which are due before Saturday at 9:00 p.m.

You fill in a Google Sheet once a month: each chore, how many times a month it recurs, how many minutes it takes, how complex it is (1 to 5), and how it feels (Delight, Contentment, Restlessness, Disheartenment or Misery). A small script inside the sheet spreads the chores across the month so no normal day goes past 60 minutes, then emails the day's list at about 5:15 a.m. It runs in your own Google account, so your computer can be off.

There are no points, games or rewards. The emotion you attach to each chore is shown in the email next to a short line for that feeling, so the work stays personal rather than being just a checklist.

An example of the top of an email:

```
Complete today
- Wipe kitchen countertops and backsplash (Contentment: “The nervous system sends its regards.”)
- Scrub toilets, bathtubs, showers, and bathroom sinks (Disheartenment: “One of the less publicized aspects of self-sufficiency.”)
```

## Quick start for reviewers (about 5 minutes)

You need a Google account. A personal Gmail account is safest, because some school or work accounts block scripts like this one. The template already holds the author's 30 example chores, so you do not need to fill in any.

1. Open the [RHC template Sheet](https://docs.google.com/spreadsheets/d/1-uL3RkvoSknAoAjrs71BIUER28_1TsO0353Lc1VXDzg/copy) and choose **Make a copy**.
2. On the **Chores** tab, type your own email address in cell **B2**. Leave everything else as it is.
3. Reload the Sheet. After a few seconds a menu named **RHC** appears to the right of Help.
4. Choose **RHC > Check my sheet**. Google asks you to approve the script and may say "Google hasn't verified this app", because this is a personal script, not a published app. Click **Advanced**, then **Go to … (unsafe)**, then **Allow**. The script asks for access to this one Sheet, to send email as you, and to run on a schedule. It does not ask to read your mail.
5. Choose **RHC > Send test email**. A message with "[TEST]" in the subject should arrive within a minute or two. If it is not in your Inbox, search Gmail for `rhc chores in:anywhere` (the message can bypass the Inbox, and it will also show in Sent), or check Spam and All Mail.

Nothing runs daily unless you also choose **RHC > Turn on daily email**. The example chores can be replaced with your own later (see below).

## Who it is for

Anyone who wants a gentle, regular rhythm for household upkeep. You do not need to write code. You do need a Google account, a few minutes to approve the script, and about two hours to fill in your own chores the first time.

## Full setup with your own chores (about 2 hours)

1. **Copy the template Sheet:** [RHC template Sheet](https://docs.google.com/spreadsheets/d/1-uL3RkvoSknAoAjrs71BIUER28_1TsO0353Lc1VXDzg/copy). Click it, then choose **Make a copy**. You'll get your own file called "Copy of RHC Template", and the script comes with it.
2. **Fill in the Chores tab.** Put your email address in cell **B2** (only there). The template comes with the author's 30 example chores; replace them with your own in rows 5 to 34, filling all five columns in every row:
   - **A, Chore:** name the action and the item, for example "Wipe kitchen countertops and backsplash".
   - **B, Recurrence:** times per month. 24 or more means every Monday to Saturday. 3 means once in each of three different weeks.
   - **C, Maximum time:** minutes.
   - **D, Complexity:** 1 to 5.
   - **E, Emotion:** pick one from the drop-down list.
   The tool expects all 30 rows to be filled. If you have fewer chores, add real ones (a seasonal or once-a-month chore works) until the rows are full. Empty rows are left out of your chore email, which still arrives, but a short notice naming the empty rows is also sent each morning.
   A filled-in example from one household is in this repository: `template/RHC-chores-example.xlsx`. Use it as a guide only.
3. **Check it.** Reload the Sheet and use the **RHC** menu, then **Check my sheet**. The first time, Google asks you to approve the script for your own account. It may warn that the app is unverified, because this is a personal script rather than a published app. Read what it asks for and continue only if you are comfortable. It asks for access to this one Sheet (Google's wording covers editing as well as reading, although the script only reads the Sheet), to send email as you, and to run on a schedule. It does not ask to read your mail.
4. **Send yourself a test:** **RHC**, then **Send test email**. It arrives with "[TEST]" in the subject. If it is not in your Inbox, search Gmail for `rhc chores in:anywhere`, or look in All Mail and Spam. (In the author's own Gmail the emails are sent and appear in Sent but skip the Inbox; the cause was not determined.)
5. **Turn it on:** **RHC**, then **Turn on daily email**. The first email arrives the next chore day, between 5:00 and 5:30 a.m. in the Sheet's time zone (File, Settings, to change it).

To stop, choose **RHC**, then **Turn off daily email**.

### If you cannot use the template link

Make a new Google Sheet. Create two tabs, `Chores` and `Emotion List`, laid out like `template/RHC-chore-template.xlsx`. Choose **Extensions**, then **Apps Script**. Paste `app/Code.js` into the file named Code.gs, add a second file named Scheduler.gs (the **+** beside Files, then Script), and paste `app/Scheduler.js` into it. Save and reload the Sheet, then continue from step 3.

## What it does and does not do

- The script reads the one Sheet and keeps its own send log (the month's plan and what was sent) in the script's private properties. It never writes to your Sheet or any file, and it never stores your email address; the address stays in B2.
- If a day's email fails, those chores carry over to the next email, up to 120 minutes.
- If the Sheet has a problem (a bad address, a blank cell, daily chores adding up to more than 60 minutes), it emails a short notice to the account that runs the script. A row with a blank or invalid cell is left out and named in the notice.
- Saturday's email adds an "Assigned this week" list with dates. It never says whether anything was done.
- Not included: changing the Sheet mid-month, games or points, tracking after a chore is assigned, shared sheets or splitting chores, checking how clear your chore names are, a phone app or web page.

## Files

| Path | What it is |
|---|---|
| `SPEC.md` | The specification the tool was built from: requirements, acceptance criteria, edge cases, tests |
| `app/Code.js` | Connects to Google Sheets and Gmail: menu, reading the sheet, sending, the daily trigger |
| `app/Scheduler.js` | The scheduling rules, with no Google services so it can be tested anywhere |
| `tests/tests.html`, `tests/tests.js` | 28 automatic checks (open `tests.html` in a browser from a local web server) |
| `template/` | A blank template and an example filled in with one household's chores |

## Testing

Open `tests/tests.html` through a local web server (for example, run `python -m http.server` in this folder and visit `/tests/tests.html`). It shows each check as PASS or FAIL. The checks use made-up data and stand-ins for Google services, so no real email is sent. The setup instructions above have been followed by the author only; they have not yet been tested by a second person (acceptance criterion AC24).

## How it was built

Specification-driven: the author wrote the requirements and acceptance criteria first (HW 2 and `SPEC.md`), and Claude Code (Anthropic) wrote the code from them. The author reviewed and decided each rule, chose the funny lines shown for each emotion (with input from ChatGPT), and ran the live Google tests. The specification (`SPEC.md`) records which parts Claude drafted and which the author decided.

## Maintenance

The author maintains it. To add or change the lines shown for an emotion, edit the `LINES` list near the top of `app/Scheduler.js`, then paste the file into Scheduler.gs and save. Changing code in a copied Sheet never changes anyone else's copy.
