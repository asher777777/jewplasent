import React, { useState, useEffect } from 'react';
import { useAdmin } from '../contexts/AdminContext.tsx';
import {
  ContactSettings,
  getEffectiveContactSettings,
  sendLeadEmail,
  formatTelHref,
  formatWhatsAppUrl
} from '../services/ContactService.ts';
import { db } from '../firebase.ts';
import { collection, getDocs, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

interface ContactSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface LeadRecord {
  id: string;
  name?: string;
  phone?: string;
  institution?: string;
  message?: string;
  source?: string;
  createdAt?: any;
}

const ContactSettingsModal: React.FC<ContactSettingsModalProps> = ({ isOpen, onClose }) => {
  const { isAdmin, settings, updateSettings } = useAdmin();
  const [activeTab, setActiveTab] = useState<'settings' | 'leads'>('settings');
  const [form, setForm] = useState<ContactSettings>(() => getEffectiveContactSettings(settings));
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Recent leads list
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(getEffectiveContactSettings(settings));
      setStatusMsg('');
    }
  }, [isOpen, settings]);

  useEffect(() => {
    if (isOpen && activeTab === 'leads') {
      fetchRecentLeads();
    }
  }, [isOpen, activeTab]);

  const fetchRecentLeads = async () => {
    setLoadingLeads(true);
    try {
      const q = query(collection(db, 'leads'), orderBy('createdAt', 'desc'), limit(30));
      const snap = await getDocs(q);
      setLeads(snap.docs.map(d => ({ id: d.id, ...d.data() } as LeadRecord)));
    } catch (err) {
      // Fallback without orderBy in case some docs have mixed createdAt formats
      try {
        const snap = await getDocs(collection(db, 'leads'));
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as LeadRecord));
        setLeads(list.reverse().slice(0, 30));
      } catch (e) {
        console.error('Failed to load leads:', e);
      }
    } finally {
      setLoadingLeads(false);
    }
  };

  if (!isOpen || !isAdmin) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.phone.trim()) {
      setStatusMsg('❌ נא להזין מספר טלפון תקין.');
      return;
    }
    if (!form.leadsEmail.trim() || !form.leadsEmail.includes('@')) {
      setStatusMsg('❌ נא להזין כתובת מייל תקינה לקבלת פניות.');
      return;
    }

    setIsSaving(true);
    setStatusMsg('');
    try {
      const cleaned: ContactSettings = {
        contactName: form.contactName.trim(),
        phone: form.phone.trim(),
        whatsapp: (form.whatsapp || form.phone).trim(),
        displayEmail: (form.displayEmail || form.leadsEmail).trim(),
        leadsEmail: form.leadsEmail.trim(),
        emailWebhookUrl: (form.emailWebhookUrl || '').trim(),
      };
      await updateSettings('contactInfo', cleaned);
      setStatusMsg('✅ הגדרות יצירת הקשר והמייל נשמרו בענן והתעדכנו בכל האתר!');
    } catch (err: any) {
      console.error(err);
      setStatusMsg('❌ שגיאה בשמירה: ' + (err?.message || err));
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestEmail = async () => {
    if (!form.leadsEmail.trim() || !form.leadsEmail.includes('@')) {
      setStatusMsg('❌ נא להזין קודם כתובת מייל תקינה בשדה "מייל לקבלת פניות".');
      return;
    }
    setIsTesting(true);
    setStatusMsg('');
    const result = await sendLeadEmail(form.leadsEmail.trim(), {
      name: 'בדיקת מערכת - חוויה של סדנה',
      phone: form.phone || '058-4327701',
      email: form.leadsEmail.trim(),
      institution: 'הודעת בדיקה אוטומטית',
      message: 'אם הודעה זו הגיעה לתיבת המייל שלך — החיבור פעיל וכל פנייה חדשה מהאתר תגיע לכאן אוטומטית!',
      source: 'כפתור בדיקת מייל בהגדרות יצירת קשר',
    }, form);

    if (result.ok) {
      setStatusMsg('✅ הודעת הבדיקה נשלחה בהצלחה! בדוק את תיבת המייל (כולל תיקיית ספאם/קידומי מכירות).');
    } else {
      setStatusMsg('❌ שליחת מייל הבדיקה נכשלה: ' + (result.message || 'שגיאה לא ידועה'));
    }
    setIsTesting(false);
  };

  const formatLeadDate = (val: any) => {
    if (!val) return '';
    try {
      if (val?.seconds) return new Date(val.seconds * 1000).toLocaleString('he-IL');
      return new Date(val).toLocaleString('he-IL');
    } catch {
      return '';
    }
  };

  return (
    <div className="fixed inset-0 z-[230] flex items-center justify-center p-4 bg-blue-950/80 backdrop-blur-sm" dir="rtl">
      <div className="bg-white rounded-[2.5rem] max-w-2xl w-full shadow-2xl border-4 border-emerald-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-l from-blue-950 via-blue-900 to-emerald-800 text-white px-7 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center text-2xl shadow-inner">
              📞
            </span>
            <div>
              <h3 className="text-2xl font-black font-creative tracking-wide">הגדרות יצירת קשר ולידים</h3>
              <p className="text-xs text-blue-100 font-medium">
                שינוי מספרי טלפון, וואטסאפ וכתובת המייל לקבלת פניות מהטפסים
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center font-black transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 bg-gray-50 px-6 pt-3 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`px-5 py-2.5 rounded-t-2xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-white text-blue-950 border-t-2 border-x-2 border-gray-200 -mb-px'
                : 'text-gray-500 hover:text-blue-900'
            }`}
          >
            ⚙️ פרטי טלפון ומייל
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('leads')}
            className={`px-5 py-2.5 rounded-t-2xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'leads'
                ? 'bg-white text-blue-950 border-t-2 border-x-2 border-gray-200 -mb-px'
                : 'text-gray-500 hover:text-blue-900'
            }`}
          >
            <span>📬</span>
            <span>פניות שהתקבלו</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-7 overflow-y-auto flex-1 text-right">
          {activeTab === 'settings' ? (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-gray-700 mb-1">שם איש קשר (מוצג בעמוד צור קשר ובפוטר):</label>
                  <input
                    type="text"
                    value={form.contactName}
                    onChange={e => setForm({ ...form, contactName: e.target.value })}
                    placeholder="לדוגמה: בצלאל"
                    className="w-full bg-blue-50/70 px-4 py-3 rounded-xl border-2 border-transparent focus:border-blue-500 focus:bg-white outline-none font-bold text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-gray-700 mb-1">טלפון ראשי להצגה וחיוג *:</label>
                  <input
                    required
                    type="tel"
                    dir="ltr"
                    value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                    placeholder="058-4327701"
                    className="w-full bg-blue-50/70 px-4 py-3 rounded-xl border-2 border-transparent focus:border-blue-500 focus:bg-white outline-none font-bold text-sm text-left font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-gray-700 mb-1">מספר וואטסאפ (לכפתור הוואטסאפ הצף):</label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={form.whatsapp}
                    onChange={e => setForm({ ...form, whatsapp: e.target.value })}
                    placeholder="058-4327701"
                    className="w-full bg-emerald-50/70 px-4 py-3 rounded-xl border-2 border-transparent focus:border-emerald-500 focus:bg-white outline-none font-bold text-sm text-left font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-gray-700 mb-1">כתובת מייל להצגה באתר (בעמוד צור קשר):</label>
                  <input
                    type="email"
                    dir="ltr"
                    value={form.displayEmail}
                    onChange={e => setForm({ ...form, displayEmail: e.target.value })}
                    placeholder="office@sadnaot.com"
                    className="w-full bg-blue-50/70 px-4 py-3 rounded-xl border-2 border-transparent focus:border-blue-500 focus:bg-white outline-none font-bold text-sm text-left font-mono"
                  />
                </div>
              </div>

              <div className="bg-emerald-50/80 p-4 rounded-2xl border-2 border-emerald-200 space-y-2">
                <label className="block text-xs font-black text-emerald-950">
                  📧 כתובת מייל לקבלת פניות מהטפסים באתר (לידים) *:
                </label>
                <input
                  required
                  type="text"
                  dir="ltr"
                  value={form.leadsEmail}
                  onChange={e => setForm({ ...form, leadsEmail: e.target.value })}
                  placeholder="sadna.jew@gmail.com (ניתן להפריד כמה מיילים בפסיק)"
                  className="w-full bg-white px-4 py-3 rounded-xl border-2 border-emerald-300 focus:border-emerald-600 outline-none font-bold text-sm text-left font-mono"
                />
              </div>

              <div className="bg-blue-50/80 p-4 rounded-2xl border-2 border-blue-200 space-y-2">
                <label className="block text-xs font-black text-blue-950">
                  🔗 כתובת שרת המייל (Google Apps Script Web App URL) לשליחה ישירה מה-Gmail שלך:
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={form.emailWebhookUrl || ''}
                  onChange={e => setForm({ ...form, emailWebhookUrl: e.target.value })}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full bg-white px-4 py-3 rounded-xl border-2 border-blue-300 focus:border-blue-600 outline-none font-bold text-xs text-left font-mono"
                />
                <p className="text-[11px] text-blue-900 font-medium leading-relaxed">
                  מומלץ! חיבור חד-פעמי של 60 שניות לחשבון ה-Gmail שלך — מבטיח הגעה של 100% לתיבת הדואר ושליחת מייל אישור מעוצב ומכובד ישירות ללקוח מאת בצלאל קרינברג.
                </p>
              </div>

              {statusMsg && (
                <div className={`p-3.5 rounded-xl text-xs font-bold leading-relaxed ${
                  statusMsg.startsWith('✅')
                    ? 'bg-green-50 text-green-900 border border-green-200'
                    : 'bg-red-50 text-red-900 border border-red-200'
                }`}>
                  {statusMsg}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleTestEmail}
                  disabled={isTesting || isSaving}
                  className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-black transition-all disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  {isTesting ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-gray-600 border-t-transparent rounded-full animate-spin"></span>
                      <span>שולח מייל בדיקה...</span>
                    </>
                  ) : (
                    <>
                      <span>📨</span>
                      <span>שלח מייל בדיקה</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 text-gray-500 hover:text-gray-800 text-xs font-bold cursor-pointer"
                  >
                    סגור
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-md transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isSaving ? 'שומר בענן...' : 'שמור הגדרות בענן'}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-gray-600">
                  30 הפניות האחרונות שנשמרו באתר:
                </span>
                <button
                  type="button"
                  onClick={fetchRecentLeads}
                  disabled={loadingLeads}
                  className="text-xs font-black text-blue-600 hover:underline cursor-pointer"
                >
                  🔄 רענן רשימה
                </button>
              </div>

              {loadingLeads ? (
                <div className="py-12 text-center text-gray-400 font-bold text-sm">טוען פניות...</div>
              ) : leads.length === 0 ? (
                <div className="py-12 text-center text-gray-400 font-bold text-sm bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                  עדיין לא התקבלו פניות באתר.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[45vh] overflow-y-auto pl-1">
                  {leads.map(lead => (
                    <div key={lead.id} className="p-4 rounded-2xl bg-blue-50/40 border border-blue-100 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-black text-sm text-blue-950">{lead.name || 'ללא שם'}</span>
                        <span className="text-[11px] text-gray-400 font-mono">{formatLeadDate(lead.createdAt)}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                        {lead.phone && (
                          <a href={formatTelHref(lead.phone)} className="text-blue-700 hover:underline" dir="ltr">
                            📞 {lead.phone}
                          </a>
                        )}
                        {lead.phone && (
                          <a
                            href={formatWhatsAppUrl(lead.phone, `שלום ${lead.name || ''}, קיבלנו את פנייתך מאתר חוויה של סדנה`)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 hover:underline"
                          >
                            💬 וואטסאפ
                          </a>
                        )}
                        {lead.institution && <span className="text-gray-600">🏫 {lead.institution}</span>}
                      </div>
                      {lead.message && (
                        <p className="text-xs text-gray-700 bg-white p-2.5 rounded-xl border border-gray-100 leading-relaxed">
                          {lead.message}
                        </p>
                      )}
                      {lead.source && (
                        <span className="inline-block text-[10px] font-bold text-gray-400">מקור: {lead.source}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContactSettingsModal;
