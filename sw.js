// يحفظ صفحة التشغيل والأيقونات ليفتح التطبيق فوراً ولو ضعف الاتصال، ويستقبل إشعارات الجوال.
// بيانات المنصة لا تُحفظ هنا، فهي تأتي دائماً من الخادم.
const C = 'athar-shell-v4', SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'logo.png'];
const EXEC = new URL(location.href).searchParams.get('e') || '';
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // طلبات الخادم تمر كما هي
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(C).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('./'))));
});

// ===== إشعارات الجوال: تصل نبضة من الخادم، فنجلب نص الإشعار ثم نعرضه =====
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let msgs = [];
    try { if (e.data) { const j = e.data.json(); if (j && j.title) msgs = [j]; } } catch (x) {}
    if (!msgs.length && EXEC) {
      try {
        const sub = await self.registration.pushManager.getSubscription();
        const r = await fetch(EXEC, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: 'pushInbox', args: [sub ? sub.endpoint : ''] }) });
        const j = await r.json();
        if (j && j.ok && Array.isArray(j.r)) msgs = j.r;
      } catch (x) {}
    }
    if (!msgs.length) msgs = [{ title: 'أثر', body: 'لديك تنبيه جديد، افتح التطبيق للاطلاع.' }];
    await Promise.all(msgs.map((m, i) => self.registration.showNotification(m.title || 'أثر', {
      body: m.body || '', icon: 'icon-192.png', badge: 'icon-192.png', dir: 'rtl', lang: 'ar',
      tag: m.tag || ('athar-' + Date.now() + '-' + i), data: { view: m.view || '' }
    })));
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const w = list.find(x => 'focus' in x);
    return w ? w.focus() : self.clients.openWindow('./');
  }));
});
