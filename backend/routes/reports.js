const express = require('express');
const { body, validationResult } = require('express-validator');
const Report = require('../models/Report');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();
const DETAIL_FIELDS = ['incidentDate', 'incidentTime', 'currency', 'platform', 'contactMethod', 'city', 'state',
  'evidence', 'reporterName', 'phoneNumber', 'email'];
// shortcut: alerts fan out from this process only, use Redis pub/sub if the API runs on several instances
const listeners = new Set();

// Public live feed. Sends only the incident type and time, never the reporter's details.
router.get('/stream', (req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' });
  res.write(': connected\n\n');
  listeners.add(res);
  req.on('close', () => listeners.delete(res));
});

async function sendToTelegram(report) {
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat } = process.env;
  if (!token || !chat) return;
  const text = `New cyber crime report ${report.reportNumber}\nType: ${report.incidentType}\n` +
    `Description: ${report.description}\nLoss: ${report.financialLoss}\n` +
    [...(report.details || [])].map(([field, value]) => `${field}: ${value}`).join('\n');
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text: text.slice(0, 4000) })
  });
  if (!response.ok) console.error('Telegram send failed:', response.status);
}

router.post('/', optionalAuth, [
  body('incidentType').trim().isLength({ min: 1, max: 50 }),
  body('description').trim().isLength({ min: 1, max: 2000 }),
  body('financialLoss').optional({ values: 'falsy' }).isFloat({ min: 0 }),
  body(DETAIL_FIELDS).optional().isString().isLength({ max: 2000 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Please check the report fields', errors: errors.array() });
  }
  try {
    const { incidentType, description, financialLoss } = req.body;
    const details = Object.fromEntries(DETAIL_FIELDS.filter(f => req.body[f]).map(f => [f, req.body[f]]));
    const report = await Report.create({
      reportNumber: 'CS' + Date.now().toString().slice(-8),
      incidentType, description, details,
      financialLoss: financialLoss || 0,
      reportedBy: req.user?._id
    });
    const alert = JSON.stringify({ incidentType: report.incidentType, time: report.createdAt });
    listeners.forEach(client => client.write(`data: ${alert}\n\n`));
    sendToTelegram(report).catch(error => console.error('Telegram send failed:', error.message));
    res.status(201).json({ success: true, reportNumber: report.reportNumber });
  } catch (error) {
    console.error('Report error:', error);
    res.status(500).json({ success: false, message: 'Could not save the report' });
  }
});

module.exports = router;
