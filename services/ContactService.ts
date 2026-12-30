export interface ContactSettings {
  contactName: string;
  phone: string;
  whatsapp: string;
  displayEmail: string;
  leadsEmail: string;
  emailWebhookUrl?: string;
}

export const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
  contactName: 'בצלאל',
  phone: '058-4327701',
  whatsapp: '058-4327701',
  displayEmail: 'office@sadnaot.com',
  leadsEmail: 'office@sadnaot.com',
  emailWebhookUrl: '',
};

export function getEffectiveContactSettings(settings?: Record<string, any>): ContactSettings {
  const saved = settings?.contactInfo || {};
  return {
    contactName: (saved.contactName ?? '').trim() || DEFAULT_CONTACT_SETTINGS.contactName,
    phone: (saved.phone ?? '').trim() || DEFAULT_CONTACT_SETTINGS.phone,
    whatsapp: (saved.whatsapp ?? '').trim() || (saved.phone ?? '').trim() || DEFAULT_CONTACT_SETTINGS.whatsapp,
    displayEmail: (saved.displayEmail ?? '').trim() || DEFAULT_CONTACT_SETTINGS.displayEmail,
    leadsEmail: (saved.leadsEmail ?? '').trim() || (saved.displayEmail ?? '').trim() || DEFAULT_CONTACT_SETTINGS.leadsEmail,
    emailWebhookUrl: (saved.emailWebhookUrl ?? '').trim() || '',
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

function escapeHtml(s: string): string {
  return (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Rich RTL HTML auto-response email signed by Bezalel Krinberg (Manager)
 */
export function buildDignifiedAutoResponseHtml(lead: LeadEmailPayload, contact: ContactSettings): string {
  const senderName = escapeHtml((lead.name || 'מכובדי/תי').trim());
  const phone = escapeHtml(lead.phone || '-');
  const institution = escapeHtml(lead.institution || '');
  const source = escapeHtml(lead.source || '');
  const sitePhone = escapeHtml(contact.phone);
  const siteEmail = escapeHtml(contact.displayEmail);

  return `
  <div dir="rtl" style="font-family: Arial, Helvetica, sans-serif; background-color: #f4f7fb; padding: 32px 16px; color: #1e293b;">
    <div style="max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 30px rgba(23,37,84,0.08); border: 2px solid #e2e8f0;">
      <div style="background: linear-gradient(135deg, #172554 0%, #1e3a8a 100%); padding: 28px 32px; text-align: center; border-bottom: 5px solid #fcb712;">
        <h1 style="margin: 0; color: #ffffff; font-size: 26px; font-weight: 900;">חוויה של סדנה</h1>
        <p style="margin: 6px 0 0; color: #fde68a; font-size: 13px; font-weight: bold;">ניידות חב"ד ישראל • תכנית מאושרת במערכת גפ"ן מס' 19053</p>
      </div>
      <div style="padding: 32px; text-align: right; line-height: 1.75; font-size: 15px;">
        <p style="margin-top: 0; font-size: 17px; font-weight: bold; color: #172554;">שלום וברכה ${senderName},</p>
        <p>תודה רבה שפניתם אלינו – <strong>"חוויה של סדנה | ניידות חב"ד ישראל"</strong>.</p>
        <p>פנייתכם התקבלה אצלנו בהצלחה ונמצאת כעת בטיפול אישי. אנו שמחים על ההזדמנות להביא אליכם פעילות חינוכית, חווייתית וערכית ברמה הגבוהה ביותר, המותאמת במיוחד לקהל היעד שלכם.</p>
        <div style="background: #f8fbfe; border: 1px solid #dbeafe; border-right: 4px solid #ff1b5a; border-radius: 14px; padding: 18px 20px; margin: 22px 0;">
          <div style="font-weight: bold; color: #172554; margin-bottom: 8px;">פרטי הפנייה שנקלטו במערכת:</div>
          <div>• <strong>שם הפונה:</strong> ${senderName}</div>
          <div>• <strong>טלפון לחזרה:</strong> <span dir="ltr">${phone}</span></div>
          ${institution ? `<div>• <strong>מוסד / ארגון:</strong> ${institution}</div>` : ''}
          ${source ? `<div>• <strong>נושא הפנייה:</strong> ${source}</div>` : ''}
        </div>
        <p>אנו נחזור אליכם בהקדם האפשרי עם מענה מפורט והצעה מותאמת. לכל שאלה או תיאום דחוף, ניתן ליצור עמנו קשר ישירות:</p>
        <p style="margin: 12px 0;">
          📞 <strong>טלפון ישיר:</strong> <a href="tel:${sitePhone.replace(/[^\d+]/g, '')}" style="color: #ff1b5a; font-weight: bold; text-decoration: none;">${sitePhone}</a><br/>
          ✉️ <strong>דוא"ל:</strong> <a href="mailto:${siteEmail}" style="color: #1e3a8a; font-weight: bold; text-decoration: none;">${siteEmail}</a><br/>
          🌐 <strong>אתר הבית:</strong> <a href="https://sadna-jew.com" style="color: #1e3a8a; font-weight: bold; text-decoration: none;">sadna-jew.com</a>
        </p>
        <div style="margin-top: 28px; padding-top: 18px; border-top: 1px solid #e2e8f0;">
          <p style="margin: 0; color: #475569;">בברכת הצלחה רבה וכל טוב,</p>
          <p style="margin: 4px 0 0; font-size: 17px; font-weight: 900; color: #172554;">בצלאל קרינברג</p>
          <p style="margin: 2px 0 0; font-size: 13px; color: #ff1b5a; font-weight: bold;">מנהל | חוויה של סדנה – ניידות חב"ד ישראל</p>
        </div>
      </div>
    </div>
  </div>`;
}

/**
 * Rich RTL HTML notification email for the site owner/team
 */
function buildAdminLeadHtml(lead: LeadEmailPayload): string {
  return `
  <div dir="rtl" style="font-family: Arial, Helvetica, sans-serif; background: #f8fafc; padding: 24px; color: #0f172a;">
    <div style="max-width: 560px; margin: 0 auto; background: #fff; border-radius: 18px; border: 2px solid #cbd5e1; overflow: hidden;">
      <div style="background: #172554; color: #fff; padding: 18px 24px; border-bottom: 4px solid #ff1b5a;">
        <h2 style="margin: 0; font-size: 20px;">📬 פנייה חדשה מאתר חוויה של סדנה</h2>
      </div>
      <div style="padding: 22px 24px; line-height: 1.7; font-size: 15px;">
        <div><strong>שם מלא:</strong> ${escapeHtml(lead.name || '-')}</div>
        <div><strong>טלפון:</strong> <span dir="ltr">${escapeHtml(lead.phone || '-')}</span></div>
        <div><strong>דוא"ל הפונה:</strong> ${escapeHtml(lead.email || '-')}</div>
        <div><strong>מוסד / יישוב:</strong> ${escapeHtml(lead.institution || '-')}</div>
        <div><strong>מקור הפנייה:</strong> ${escapeHtml(lead.source || 'טופס באתר')}</div>
        <div style="margin-top: 12px; padding: 12px; background: #f1f5f9; border-radius: 10px;">
          <strong>הודעה:</strong><br/>${escapeHtml(lead.message || '-')}
        </div>
      </div>
    </div>
  </div>`;
}

/**
 * Sends a lead submission via configured Google Apps Script Webhook (preferred, fast & reliable)
 * or falls back to FormSubmit AJAX.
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

  const effectiveContact = contactSettings || DEFAULT_CONTACT_SETTINGS;
  const senderEmail = (lead.email || '').trim();
  const webhookUrl = (effectiveContact.emailWebhookUrl || '').trim();

  // 1. Preferred path: Google Apps Script Webhook (supports rich HTML & reliable Gmail delivery)
  if (webhookUrl && webhookUrl.startsWith('http')) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
      const payload = {
        to: emails.join(','),
        senderEmail: senderEmail.includes('@') ? senderEmail : '',
        adminSubject: `פנייה חדשה מהאתר חוויה של סדנה - ${lead.name || 'לקוח חדש'}`,
        adminHtml: buildAdminLeadHtml(lead),
        autoReplySubject: 'פנייתך התקבלה בהצלחה | חוויה של סדנה – ניידות חב"ד ישראל',
        autoReplyHtml: buildDignifiedAutoResponseHtml(lead, effectiveContact),
        lead,
      };
      // Use text/plain + no-cors so Google Apps Script accepts it cleanly from any origin without preflight failure
      await fetch(webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      return { ok: true, message: 'נשלח דרך שרת המייל של Google Apps Script' };
    } catch (err: any) {
      const isTimeout = err?.name === 'AbortError';
      return { ok: false, message: isTimeout ? 'פג זמן ההמתנה לשרת המייל' : (err?.message || 'שגיאת רשת') };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // 2. Fallback: FormSubmit AJAX
  const primaryEmail = emails[0];
  const ccEmails = emails.slice(1).join(',');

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
