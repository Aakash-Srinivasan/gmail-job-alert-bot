# 📬 Gmail → Telegram Job Alert Bot

Never miss a job-related email buried under spam or promotions again. This tool scans your own Gmail inbox every 5 minutes and instantly pings you on Telegram when it spots something job-related — interview invites, offers, recruiter replies, and more.

**It's free, runs entirely on your own Google account, and takes about 10 minutes to set up.** No coding experience needed — just copy, paste, and fill in two values.

> 🔒 **Privacy note:** This runs entirely inside *your own* Google account. It never sends your email data anywhere except your own Telegram chat. Nobody else — including whoever shared this guide with you — can see your inbox.

---

## What you'll need

- A Gmail account
- A Telegram account (free, just needs a phone number to sign up)
- 10 minutes

---

## Step 1: Create your own Telegram bot

1. Open Telegram and search for **@BotFather**
2. Send it `/newbot`
3. Give your bot a display name (anything, e.g. "My Job Alert Bot")
4. Give it a username — must end in `bot` (e.g. `yourname_job_alert_bot`)
5. BotFather will reply with a message containing your **bot token** — looks like `123456789:AAFxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`. Copy it somewhere safe.

## Step 2: Get your Telegram chat ID

1. Search for **@userinfobot** on Telegram and tap Start
2. It replies with your numeric **ID** — copy this number

## Step 3: Say hi to your new bot

Search for the bot you just created (by its username) and send it any message, like "hi". This step is required — Telegram bots aren't allowed to message you until you've messaged them first.

## Step 4: Create the Apps Script project

1. Go to **script.new** (this opens a blank Google Apps Script project)
2. Delete the placeholder code in the editor
3. Paste in the full script from `job_alert_script.gs` (provided alongside this guide)
4. Near the top, replace these two lines with your own values from Steps 1 and 2:

```javascript
const TELEGRAM_BOT_TOKEN = 'PASTE_YOUR_BOT_TOKEN_HERE';
const TELEGRAM_CHAT_ID   = 'PASTE_YOUR_CHAT_ID_HERE';
```

5. Save the project (Ctrl+S / Cmd+S)

## Step 5: Turn it on

1. In the function dropdown at the top, select **`setup`** and click **Run**. Google will ask you to authorize Gmail access — approve it (you may see an "unverified app" warning since this is your personal script; click **Advanced → Go to project (unsafe)** to proceed, this is normal and safe since you wrote/control the code yourself).
2. Switch the dropdown to **`createTrigger`** and click **Run**. This schedules the scanner to run automatically every 5 minutes, forever, for free.

That's it — you're live. No further steps needed.

---

## Test it

Send yourself a test email with a subject like "Interview scheduled" from any other address. Within 5 minutes you should get a Telegram alert.

If nothing arrives, run the **`testTelegramOnly`** function from the dropdown and check the **Execution log** at the bottom of the screen — it'll show you exactly what went wrong (usually a mistyped token or chat ID).

---

## Customizing what counts as "job-related"

Near the top of the script, you'll find two lists you can edit:

```javascript
const JOB_KEYWORDS = [ ... ];   // words that trigger an alert
const NOISE_KEYWORDS = [ ... ]; // words that suppress an alert (newsletters, digests, etc.)
```

Add or remove words based on what you notice slipping through or getting wrongly flagged after a few days of use.

---

## FAQ

**Does this cost anything?**
No. Google Apps Script and Telegram bots are both free, with no usage limits relevant to this use case.

**Can Anthropic, Claude, or whoever shared this see my emails?**
No. The script runs entirely inside your own Google account and only talks to Telegram's API to message your own chat.

**Can I turn it off?**
Yes — in Apps Script, click the clock icon (Triggers) in the left sidebar, and delete the trigger.

**Can I use SMS instead of Telegram?**
Yes, with modification — swap the `sendTelegramAlert_` function for a Twilio API call (paid, ~$0.008/text) or an email-to-SMS gateway (free but less reliable). Ask whoever shared this with you, or an AI assistant, for that version of the script.
