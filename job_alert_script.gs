/**
 * JOB EMAIL ALERT SYSTEM
 * Scans Gmail every few minutes for job-related emails and sends
 * an instant Telegram alert so you never miss a reply buried in spam/promos.
 *
 * SETUP:
 * 1. Fill in TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID below.
 * 2. Run setup() once manually (Apps Script will ask for Gmail permission).
 * 3. Run createTrigger() once to schedule it every 5 minutes.
 * That's it — no server, no hosting, completely free.
 */

// ==== CONFIG ====
const TELEGRAM_BOT_TOKEN = 'PASTE_YOUR_BOT_TOKEN_HERE';
const TELEGRAM_CHAT_ID   = 'PASTE_YOUR_CHAT_ID_HERE';

// Keywords that suggest an email IS job-related
const JOB_KEYWORDS = [
  'interview', 'application', 'applied', 'shortlisted', 'shortlist',
  'job offer', 'offer letter', 'position', 'recruiter', 'recruitment',
  'hiring', 'hr team', 'candidate', 'resume', 'cv review',
  'next steps', 'schedule a call', 'onboarding', 'we would like to',
  'congratulations', 'unfortunately, we', 'thank you for applying',
  'assessment', 'coding test', 'technical round', 'hr round'
];

// Keywords/domains that suggest it's noise even if it matches above
// (e.g. job-alert newsletters, not actual replies from a company)
const NOISE_KEYWORDS = [
  'unsubscribe', 'jobs for you', 'recommended jobs', 'newsletter',
  'linkedin job alert', 'indeed job alert', 'naukri job alert',
  'daily digest', 'weekly digest'
];

// How far back to look each run (in minutes) — should be >= trigger interval
const LOOKBACK_MINUTES = 30;

// ==== MAIN FUNCTION (runs on trigger) ====
function checkForJobEmails() {
  const cutoff = new Date(Date.now() - LOOKBACK_MINUTES * 60 * 1000);
  // Search inbox + promotions/social categories too, since real replies
  // sometimes get misfiled by Gmail's own classifier
  const query = `newer_than:1d`;
  const threads = GmailApp.search(query, 0, 50);

  const processed = getProcessedIds_();

  threads.forEach(thread => {
    const messages = thread.getMessages();
    messages.forEach(msg => {
      const id = msg.getId();
      if (processed.has(id)) return;
      if (msg.getDate() < cutoff) return;

      const subject = msg.getSubject() || '';
      const body = msg.getPlainBody() || '';
      const from = msg.getFrom() || '';
      const text = (subject + ' ' + body).toLowerCase();

      const isNoise = NOISE_KEYWORDS.some(k => text.includes(k));
      const isJobRelated = !isNoise && JOB_KEYWORDS.some(k => text.includes(k));

      if (isJobRelated) {
        const sent = sendTelegramAlert_(subject, from, body);
        if (sent) {
          markLabel_(thread);
          processed.add(id);
        }
        // if sending failed, don't mark as processed — it will retry next run
      } else {
        processed.add(id);
      }
    });
  });

  saveProcessedIds_(processed);
}

// ==== TELEGRAM ALERT ====
function sendTelegramAlert_(subject, from, body) {
  const snippet = body.substring(0, 200).replace(/\s+/g, ' ');
  const text =
    `🔔 Job-related email detected!\n\n` +
    `From: ${from}\n` +
    `Subject: ${subject}\n\n` +
    `${snippet}...`;

  const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
  const response = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text: text
    }),
    muteHttpExceptions: true
  });
  Logger.log('Telegram response: ' + response.getContentText());
  const result = JSON.parse(response.getContentText());
  return result.ok === true;
}

// ==== STANDALONE TEST — run this directly to isolate Telegram issues ====
// This skips Gmail entirely and just tries to send one message.
// Run it, then check the Execution log for the response.
function testTelegramOnly() {
  const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
  const response = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text: 'Test message from Apps Script ✅'
    }),
    muteHttpExceptions: true
  });
  Logger.log('Status code: ' + response.getResponseCode());
  Logger.log('Response body: ' + response.getContentText());
}

// ==== LABEL SO YOU CAN FIND THEM LATER IN GMAIL TOO ====
function markLabel_(thread) {
  let label = GmailApp.getUserLabelByName('Job Alerts');
  if (!label) label = GmailApp.createLabel('Job Alerts');
  thread.addLabel(label);
}

// ==== DEDUPE TRACKING (so you don't get repeat alerts) ====
function getProcessedIds_() {
  const stored = PropertiesService.getScriptProperties().getProperty('PROCESSED_IDS');
  return new Set(stored ? JSON.parse(stored) : []);
}

function saveProcessedIds_(idSet) {
  // Keep only the most recent 500 IDs to avoid hitting storage limits
  const arr = Array.from(idSet).slice(-500);
  PropertiesService.getScriptProperties().setProperty('PROCESSED_IDS', JSON.stringify(arr));
}

// ==== ONE-TIME SETUP ====
function setup() {
  // Just forces the Gmail + UrlFetch permission prompts
  GmailApp.search('newer_than:1d', 0, 1);
  Logger.log('Setup complete. Now run createTrigger().');
}

function createTrigger() {
  // Remove old triggers first to avoid duplicates
  ScriptTriggers_clear_();
  ScriptApp.newTrigger('checkForJobEmails')
    .timeBased()
    .everyMinutes(5)
    .create();
  Logger.log('Trigger created: checkForJobEmails will run every 5 minutes.');
}

function ScriptTriggers_clear_() {
  ScriptApp.getProjectTriggers().forEach(t => {
    if (t.getHandlerFunction() === 'checkForJobEmails') {
      ScriptApp.deleteTrigger(t);
    }
  });
}

// ==== RESET — run this once now to clear the "already processed" memory ====
// so your earlier test email gets a fresh chance to be picked up.
function resetProcessed() {
  PropertiesService.getScriptProperties().deleteProperty('PROCESSED_IDS');
  Logger.log('Processed IDs cleared.');
}
