// WhatsApp reminder helpers.
//
// The prototype uses WhatsApp deep links (wa.me). This needs no API key, no
// business verification and no server, so it works on the free Vercel
// deployment and on every phone that has WhatsApp installed. The shopkeeper
// taps once and WhatsApp opens with the message already typed.
//
// The production path (sending automatically from a company number) needs the
// WhatsApp Cloud API — see buildCloudApiPayload() and README for the
// environment variables that path would require.

import { money, shortDate, waPhone } from './format.js';

/** Message sent to a vendor we still owe money to. */
export function vendorReminderText({ shopName, vendorName, due, dueDate, ownerName }) {
  const lines = [
    `Namaste ${vendorName || ''}`.trim() + ',',
    '',
    `This is ${ownerName ? `${ownerName} from ` : ''}${shopName}.`,
    `Pending amount on our account: ${money(due)}.`,
  ];
  if (dueDate) lines.push(`Due date: ${shortDate(new Date(`${dueDate}T00:00:00`))}.`);
  lines.push('', 'We will clear it shortly. Please share the updated bill if anything differs.', 'Thank you.');
  return lines.join('\n');
}

/** Message sent to a customer who bought on khata (credit). */
export function customerReminderText({ shopName, customerName, amount, sinceDays }) {
  const lines = [
    `Namaste ${customerName || ''}`.trim() + ',',
    '',
    `Reminder from ${shopName}.`,
    `Pending khata amount: ${money(amount)}.`,
  ];
  if (sinceDays) lines.push(`Outstanding since ${sinceDays} day${sinceDays === 1 ? '' : 's'}.`);
  lines.push('', 'Kindly pay at your convenience. Thank you!');
  return lines.join('\n');
}

/**
 * Build a wa.me link. Returns '' when the phone number is unusable so the UI
 * can disable the button instead of opening a broken chat.
 */
export function waLink(phone, message) {
  const number = waPhone(phone);
  if (!number) return '';
  return `https://wa.me/${number}?text=${encodeURIComponent(message || '')}`;
}

/** tel: link for the call button. */
export function telLink(phone) {
  const number = waPhone(phone);
  return number ? `tel:+${number}` : '';
}

/**
 * Shape of the request the WhatsApp Cloud API expects. Not called by the
 * prototype — kept here so the server integration has a single source of
 * truth when WHATSAPP_TOKEN / WHATSAPP_PHONE_NUMBER_ID are configured.
 */
export function buildCloudApiPayload({ phone, message }) {
  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: waPhone(phone),
    type: 'text',
    text: { preview_url: false, body: message },
  };
}
