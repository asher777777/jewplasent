export interface ContactSettings {
  contactName: string;
  phone: string;
  whatsapp: string;
  displayEmail: string;
  leadsEmail: string;
}

export const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
  contactName: 'בצלאל',
  phone: '058-4327701',
  whatsapp: '058-4327701',
  displayEmail: 'office@sadnaot.com',
  leadsEmail: 'office@sadnaot.com',
};

export function getEffectiveContactSettings(settings?: Record<string, any>): ContactSettings {
  const saved = settings?.contactInfo || {};
  return {
    contactName: (saved.contactName ?? '').trim() || DEFAULT_CONTACT_SETTINGS.contactName,
    phone: (saved.phone ?? '').trim() || DEFAULT_CONTACT_SETTINGS.phone,
    whatsapp: (saved.whatsapp ?? '').trim() || (saved.phone ?? '').trim() || DEFAULT_CONTACT_SETTINGS.whatsapp,
    displayEmail: (saved.displayEmail ?? '').trim() || DEFAULT_CONTACT_SETTINGS.displayEmail,
    leadsEmail: (saved.leadsEmail ?? '').trim() || (saved.displayEmail ?? '').trim() || DEFAULT_CONTACT_SETTINGS.leadsEmail,
  };
}

/**
 * Converts a display phone number (e.g. "058-4327701") to a tel: link ("tel:0584327701").
 */
export function formatTelHref(phone: string): string {
  const cleaned = (phone || '').replace(/[^\d+]/g, '');
  return `tel:${cleaned || '0584327701'}`;
}

/**
 * Converts an Israeli/international phone number to a wa.me link.
 */
export function formatWhatsAppUrl(phone: string, text?: string): string {
  let digits = (phone || '').replace(/\D/g, '');
  if (!digits) digits = '972584327701';
  if (digits.startsWith('0')) {
    digits = '972' + digits.slice(1);
  }
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export interface LeadEmailPayload {
  name: string;
  phone: string;
  email?: string;
  institution?: string;
  message?: string;
  source?: string;
}

/**
 * Builds a dignified, formal Hebrew auto-response message signed by
 * Bezalel Krinberg (Manager) for the person who submitted the inquiry.
 */
function buildDignifiedAutoResponse(lead: LeadEmailPayload, contact: ContactSettings): string {
  const senderName = (lead.name || 'מכובדי/תי').trim();
  const institutionLine = lead.institution ? `\n• מוסד / ארגון: ${lead.institution}` : '';
  const sourceLine = lead.source ? `\n• נושא הפנייה: ${lead.source}` : '';

  return [
    `שלום וברכה ${senderName},`,
    ``,
    `תודה רבה שפניתם אלינו – "חוויה של סדנה | ניידות חב"ד ישראל" (תכנית מאושרת במערכת גפ"ן מס' 19053).`,
    ``,
    `פנייתכם התקבלה אצלנו בהצלחה ונמצאת כעת בטיפול אישי. אנו שמחים על ההזדמנות להביא אליכם פעילות חינוכית, חווייתית וערכית ברמה הגבוהה ביותר, המותאמת במיוחד לקהל היעד שלכם.`,
    ``,
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `פרטי הפנייה שנקלטו במערכת:`,
    `• שם הפונה: ${senderName}`,
    `• טלפון לחזרה: ${lead.phone || '-'}${institutionLine}${sourceLine}`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ``,
    `אנו נחזור אליכם בהקדם האפשרי עם מענה מפורט והצעה מותאמת.`,
    `לכל שאלה או תיאום דחוף, ניתן ליצור עמנו קשר ישירות:`,
    `• טלפון ישיר: ${contact.phone}`,
    `• דוא"ל: ${contact.displayEmail}`,
    `• אתר הבית: https://sadna-jew.com`,
    ``,
    `בברכת הצלחה רבה וכל טוב,`,
    `בצלאל קרינברג`,
    `מנהל | חוויה של סדנה – ניידות חב"ד ישראל`,
  ].join('\n');
}

/**
 * Sends a lead submission via FormSubmit AJAX directly to the configured email(s),
 * plus a formal auto-response email to the sender when an email address is provided.
 */
export async function sendLeadEmail(
  recipientEmails: string,
  lead: LeadEmailPayload,
  contactSettings?: ContactSettings
): Promise<{ ok: boolean; message?: string }> {
  const emails = (recipientEmails || '')
    .split(/[,;\s]+/)
    .map(e => e.trim())
    .filter(e => e.includes('@'));

  if (emails.length === 0) {
    return { ok: false, message: 'לא הוגדרה כתובת מייל תקינה לקבלת פניות.' };
  }

  const primaryEmail = emails[0];
  const ccEmails = emails.slice(1).join(',');
  const effectiveContact = contactSettings || DEFAULT_CONTACT_SETTINGS;
  const senderEmail = (lead.email || '').trim();

  const body: Record<string, string> = {
    _subject: `פנייה חדשה מהאתר חוויה של סדנה - ${lead.name || 'לקוח חדש'}`,
    _template: 'table',
    _captcha: 'false',
    'שם מלא': lead.name || '-',
    'טלפון': lead.phone || '-',
    'אימייל הפונה': senderEmail || '-',
    'מוסד / יישוב': lead.institution || '-',
    'הודעה': lead.message || '-',
    'מקור הפנייה': lead.source || 'טופס יצירת קשר באתר',
    'תאריך ושעה': new Date().toLocaleString('he-IL'),
  };

  if (senderEmail && senderEmail.includes('@')) {
    body.email = senderEmail;
    body._replyto = senderEmail;
    body._autoresponse = buildDignifiedAutoResponse(lead, effectiveContact);
  }

  if (ccEmails) {
    body._cc = ccEmails;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(primaryEmail)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok && (data.success === 'true' || data.success === true || res.status === 200)) {
      return { ok: true, message: data.message };
    }
    return {
      ok: false,
      message: data.message || `שגיאת שרת (${res.status})`,
    };
  } catch (err: any) {
    console.error('Error sending lead email:', err);
    const isTimeout = err?.name === 'AbortError';
    return { ok: false, message: isTimeout ? 'פג זמן ההמתנה לשרת המייל' : (err?.message || 'שגיאת רשת בשליחת המייל') };
  } finally {
    clearTimeout(timeoutId);
  }
}
