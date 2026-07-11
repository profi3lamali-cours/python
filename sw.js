/**
 * =========================================================
 *  sw.js — Service Worker
 * =========================================================
 *  مسؤول عن:
 *   1) تخزين الملفات الأساسية مؤقتاً (Cache) عند أول زيارة.
 *   2) تقديم الموقع بسرعة من الذاكرة المؤقتة في الزيارات التالية.
 *   3) تحديث الذاكرة المؤقتة تلقائياً عند رفع نسخة جديدة (تغيير CACHE_VERSION).
 *   4) السماح بفتح الموقع حتى بدون اتصال بالإنترنت (Offline Support).
 *
 *  ملاحظة: عند كل تعديل جوهري على الموقع، غيّر رقم CACHE_VERSION
 *  حتى يقوم المتصفح بتحميل الملفات المحدثة بدل النسخة القديمة المخزنة.
 * =========================================================
 */

const CACHE_VERSION = "python-course-v2";

/**
 * الملفات الأساسية التي يجب تخزينها فوراً لتشغيل الموقع بدون اتصال.
 * المسارات نسبية (بدون / في البداية) لتعمل بشكل صحيح سواء نُشر
 * الموقع في جذر الدومين أو داخل مجلد فرعي (كحال GitHub Pages).
 */
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./config.js",
  "./lessons.js",
  "./manifest.json",
  "./assets/icons/favicon.svg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
];

/* ---------- 1) عند تثبيت الـ Service Worker لأول مرة ---------- */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting()) // تفعيل النسخة الجديدة فوراً دون انتظار إغلاق كل التبويبات
  );
});

/* ---------- 2) عند تفعيل النسخة الجديدة: حذف أي ذاكرة مؤقتة قديمة ---------- */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_VERSION)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim()) // السيطرة على كل التبويبات المفتوحة فوراً
  );
});

/* ---------- 3) اعتراض طلبات الشبكة وتقديمها من الذاكرة المؤقتة عند الإمكان ---------- */
self.addEventListener("fetch", (event) => {
  // نتجاهل الطلبات غير GET (لا معنى لتخزينها مؤقتاً)
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // إستراتيجية Cache First: أعطِ النسخة المخزنة فوراً إن وُجدت
      if (cachedResponse) {
        return cachedResponse;
      }

      // وإلا، اطلبها من الشبكة، وخزّنها للمرة القادمة
      return fetch(event.request)
        .then((networkResponse) => {
          // لا نخزّن إلا الاستجابات الناجحة من نفس الأصل (Same-Origin)
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            event.request.url.startsWith(self.location.origin)
          ) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_VERSION).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // في حال انقطاع الاتصال ولم تكن الصفحة مخزنة مسبقاً، نعرض الصفحة الرئيسية كحل بديل
          if (event.request.mode === "navigate") {
            return caches.match("./index.html");
          }
        });
    })
  );
});
