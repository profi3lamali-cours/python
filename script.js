/**
 * =========================================================
 *  script.js — المنطق البرمجي الرئيسي للموقع
 * =========================================================
 *  هذا الملف مقسّم إلى دوال واضحة، كل دالة مسؤولة عن مهمة واحدة:
 *   - إدارة الوضع الليلي/النهاري
 *   - إدارة التقدم المحفوظ (Local Storage)
 *   - بناء بطاقات الدروس وتفعيل القفل/الفتح حسب config.js
 *   - عرض تفاصيل كل درس ديناميكياً من lessons.js
 *   - البحث الفوري داخل الدروس
 *   - شريط التقدم العام
 * =========================================================
 */

/* ---------- مفاتيح التخزين المحلي (Local Storage Keys) ---------- */
const STORAGE_KEYS = {
  theme: "python-course-theme",
  completedLessons: "python-course-completed-lessons",
};

/* =========================================================
   1) إدارة الوضع الليلي / النهاري
   ========================================================= */

/** تطبيق وضع الألوان (فاتح/داكن) على الصفحة بالكامل */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const icon = theme === "dark" ? "☀️" : "🌙";
  document.querySelectorAll("#themeToggle, #themeToggleInner").forEach((btn) => {
    if (btn) btn.textContent = icon;
  });
  localStorage.setItem(STORAGE_KEYS.theme, theme);
}

/** تبديل الوضع الحالي عند الضغط على الزر */
function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  applyTheme(current === "dark" ? "light" : "dark");
}

/** استرجاع الوضع المحفوظ مسبقاً عند تحميل الصفحة، أو استخدام تفضيل النظام */
function loadSavedTheme() {
  const saved = localStorage.getItem(STORAGE_KEYS.theme);
  if (saved) {
    applyTheme(saved);
    return;
  }
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(prefersDark ? "dark" : "light");
}

/* =========================================================
   2) إدارة التقدم المحفوظ محلياً
   ========================================================= */

/** إرجاع مصفوفة أرقام الدروس المكتملة من التخزين المحلي */
function getCompletedLessons() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.completedLessons);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.error("تعذر قراءة التقدم المحفوظ:", error);
    return [];
  }
}

/** تحديد درس كمكتمل وحفظه، أو إزالته إن كان مكتملاً مسبقاً */
function toggleLessonCompletion(lessonId) {
  const completed = getCompletedLessons();
  const index = completed.indexOf(lessonId);

  if (index === -1) {
    completed.push(lessonId);
  } else {
    completed.splice(index, 1);
  }

  localStorage.setItem(STORAGE_KEYS.completedLessons, JSON.stringify(completed));
  updateGlobalProgress();
  return completed.includes(lessonId);
}

/** تحديث شريط التقدم العام أعلى الصفحة بناءً على عدد الدروس المكتملة */
function updateGlobalProgress() {
  const completed = getCompletedLessons();
  const fill = document.getElementById("globalProgressFill");
  if (!fill) return;
  const percentage = Math.round((completed.length / lessons.length) * 100);
  fill.style.width = `${percentage}%`;
}

/* =========================================================
   3) منطق القفل والفتح حسب config.js
   ========================================================= */

/** التحقق هل الدرس مفتوح للزوار حسب متغير currentLesson في config.js */
function isLessonUnlocked(lessonId) {
  return lessonId <= currentLesson;
}

/* =========================================================
   4) بناء بطاقات الدروس في الصفحة الرئيسية
   ========================================================= */

/** بناء عنصر HTML لبطاقة درس واحدة */
function createLessonCardElement(lesson) {
  const unlocked = isLessonUnlocked(lesson.id);
  const completed = getCompletedLessons().includes(lesson.id);

  const card = document.createElement(unlocked ? "button" : "div");
  card.className = `lesson-card${unlocked ? "" : " locked"}`;
  card.setAttribute("data-lesson-id", lesson.id);

  if (unlocked) {
    card.addEventListener("click", () => openLesson(lesson.id));
  }

  card.innerHTML = `
    ${completed ? '<span class="done-check" aria-label="درس مكتمل">✔</span>' : ""}
    <span class="lesson-number">${unlocked ? lesson.id : "🔒"}</span>
    <span class="lesson-title">${lesson.title}</span>
    <div class="lesson-meta">
      <span>⏱ ${lesson.duration}</span>
      <span>📊 ${lesson.difficulty}</span>
    </div>
    ${
      unlocked
        ? '<span class="lesson-enter">ابدأ الدرس ⟵</span>'
        : '<span class="lock-msg">🔒 سيتم فتح هذا الدرس قريباً</span>'
    }
  `;

  return card;
}

/** بناء كل بطاقات الدروس داخل الشبكة، مع دعم فلترة البحث */
function renderLessonsGrid(filterText = "") {
  const grid = document.getElementById("lessonsGrid");
  if (!grid) return;

  grid.innerHTML = "";
  const normalizedFilter = filterText.trim().toLowerCase();

  const filteredLessons = normalizedFilter
    ? lessons.filter((lesson) => lesson.title.toLowerCase().includes(normalizedFilter))
    : lessons;

  if (filteredLessons.length === 0) {
    grid.innerHTML = `<p class="no-results">لا توجد نتائج مطابقة لبحثك، جرّب كلمة أخرى.</p>`;
    return;
  }

  filteredLessons.forEach((lesson) => {
    grid.appendChild(createLessonCardElement(lesson));
  });
}

/* =========================================================
   5) خاصية البحث الفوري
   ========================================================= */

function setupSearch() {
  const input = document.getElementById("lessonSearch");
  if (!input) return;
  input.addEventListener("input", (event) => {
    renderLessonsGrid(event.target.value);
  });
}

/* =========================================================
   6) الرسومات التوضيحية (Diagrams) لكل نوع درس
   ========================================================= */

/** إرجاع HTML لرسم توضيحي بسيط حسب نوع الدرس */
function renderDiagram(type) {
  const diagrams = {
    intro: `
      <div class="diagram">
        <div class="diagram-box">أنت</div>
        <span class="diagram-arrow">⟶</span>
        <div class="diagram-box yellow">كود Python</div>
        <span class="diagram-arrow">⟶</span>
        <div class="diagram-box">الحاسوب</div>
      </div>`,
    variables: `
      <div class="diagram">
        <div class="diagram-box">name<br>"سارة"</div>
        <div class="diagram-box yellow">age<br>20</div>
        <div class="diagram-box">height<br>1.65</div>
      </div>`,
    datatypes: `
      <div class="diagram">
        <div class="diagram-box">int<br>25</div>
        <div class="diagram-box yellow">float<br>19.99</div>
        <div class="diagram-box">str<br>"مرحباً"</div>
        <div class="diagram-box yellow">bool<br>True</div>
      </div>`,
    operators: `
      <div class="diagram">
        <div class="diagram-box">10</div>
        <span class="diagram-arrow">+</span>
        <div class="diagram-box yellow">3</div>
        <span class="diagram-arrow">=</span>
        <div class="diagram-box">13</div>
      </div>`,
    logic: `
      <div class="diagram">
        <div class="diagram-pill">شرط 1: True</div>
        <span class="diagram-arrow">and</span>
        <div class="diagram-pill">شرط 2: True</div>
        <span class="diagram-arrow">⟶</span>
        <div class="diagram-box yellow">True</div>
      </div>`,
    if: `
      <div class="diagram">
        <div class="diagram-flow">
          <div class="diagram-pill">هل الشرط صحيح؟</div>
          <span class="diagram-arrow">↓</span>
          <div class="branch">
            <div class="diagram-box">نعم ⟶ نفّذ الكود</div>
            <div class="diagram-box yellow">لا ⟶ تجاوز</div>
          </div>
        </div>
      </div>`,
    ifelse: `
      <div class="diagram">
        <div class="diagram-flow">
          <div class="diagram-pill">if شرط 1</div>
          <span class="diagram-arrow">↓ لا</span>
          <div class="diagram-pill">elif شرط 2</div>
          <span class="diagram-arrow">↓ لا</span>
          <div class="diagram-box yellow">else (تنفيذ افتراضي)</div>
        </div>
      </div>`,
    loop: `
      <div class="diagram">
        <div class="diagram-cycle">
          <div class="circle">تكرار</div>
          <span class="diagram-arrow">↻</span>
          <div class="circle">شرط؟</div>
        </div>
      </div>`,
    function: `
      <div class="diagram">
        <div class="diagram-box">مدخل (Parameter)</div>
        <span class="diagram-arrow">⟶</span>
        <div class="diagram-box yellow">الدالة function()</div>
        <span class="diagram-arrow">⟶</span>
        <div class="diagram-box">مخرج (Return)</div>
      </div>`,
    list: `
      <div class="diagram">
        <div class="diagram-box">[0]<br>تفاح</div>
        <div class="diagram-box yellow">[1]<br>موز</div>
        <div class="diagram-box">[2]<br>عنب</div>
      </div>`,
    dict: `
      <div class="diagram">
        <div class="diagram-box">"name"<br>⇩<br>"عمر"</div>
        <div class="diagram-box yellow">"age"<br>⇩<br>21</div>
      </div>`,
    class: `
      <div class="diagram">
        <div class="diagram-flow">
          <div class="diagram-pill">Class Student (القالب)</div>
          <span class="diagram-arrow">↓ إنشاء كائنات</span>
          <div class="branch">
            <div class="diagram-box">student1</div>
            <div class="diagram-box yellow">student2</div>
          </div>
        </div>
      </div>`,
  };

  return diagrams[type] || "";
}

/* =========================================================
   7) عرض تفاصيل الدرس (Lesson View)
   ========================================================= */

let activeLessonId = null;

/** بناء وعرض محتوى درس كامل داخل النافذة التفصيلية */
function openLesson(lessonId) {
  const lesson = lessons.find((item) => item.id === lessonId);
  if (!lesson || !isLessonUnlocked(lessonId)) return;

  activeLessonId = lessonId;
  const body = document.getElementById("lessonViewBody");
  const completed = getCompletedLessons().includes(lessonId);

  const examplesHtml = lesson.examples
    .map(
      (example) => `
        <div class="example-item">
          <pre class="code-block"><code>${escapeHtml(example.code)}</code></pre>
          <p class="example-explain">${example.explain}</p>
        </div>`
    )
    .join("");

  const theoryHtml = lesson.theory.map((paragraph) => `<p>${paragraph}</p>`).join("");
  const mistakesHtml = lesson.mistakes.map((mistake) => `<li>${mistake}</li>`).join("");
  const diagramHtml = lesson.diagram ? renderDiagram(lesson.diagram) : "";

  body.innerHTML = `
    <span class="lesson-tag">📘 الدرس ${lesson.id} من ${lessons.length} · ${lesson.difficulty} · ⏱ ${lesson.duration}</span>
    <h1>${lesson.title}</h1>

    <div class="simple-box">💡 ${lesson.simple}</div>

    <div class="lesson-block">
      <h3>📖 الشرح النظري</h3>
      ${theoryHtml}
    </div>

    ${diagramHtml ? `<div class="lesson-block"><h3>🖼 رسم توضيحي</h3>${diagramHtml}</div>` : ""}

    <div class="lesson-block">
      <h3>💻 أمثلة عملية</h3>
      ${examplesHtml}
    </div>

    <div class="info-box note">
      <span class="icon">📝</span>
      <div><strong>ملاحظة:</strong> ${lesson.notes}</div>
    </div>

    <div class="info-box tip">
      <span class="icon">💡</span>
      <div><strong>نصيحة:</strong> ${lesson.tips}</div>
    </div>

    <div class="info-box mistakes">
      <span class="icon">⚠️</span>
      <div>
        <strong>أخطاء شائعة يجب تجنبها:</strong>
        <ul>${mistakesHtml}</ul>
      </div>
    </div>

    <div class="lesson-block">
      <h3>✏️ تمرين الدرس</h3>
      <div class="exercise-box">
        <p>${lesson.exercise}</p>
        <button class="solution-toggle" id="solutionToggleBtn">إظهار الحل ⌄</button>
        <div class="solution-content" id="solutionContent">
          <pre class="code-block"><code>${escapeHtml(lesson.solution)}</code></pre>
        </div>
      </div>
    </div>

    <div class="lesson-block">
      <div class="challenge-box">
        <h3>🏆 تحدي اليوم</h3>
        <p>${lesson.challenge}</p>
      </div>
    </div>

    <div class="lesson-block">
      <h3>📌 ملخص الدرس</h3>
      <div class="summary-box">${lesson.summary}</div>
    </div>

    <button class="mark-done-btn ${completed ? "completed" : ""}" id="markDoneBtn">
      ${completed ? "✔ تم إكمال هذا الدرس" : "وضع علامة كإتمام هذا الدرس"}
    </button>

    <div class="lesson-nav">
      <button id="prevLessonBtn" ${lesson.id <= 1 ? "disabled" : ""}>⟶ الدرس السابق</button>
      <button id="nextLessonBtn" ${lesson.id >= lessons.length || !isLessonUnlocked(lesson.id + 1) ? "disabled" : ""}>الدرس التالي ⟵</button>
    </div>
  `;

  // ربط أزرار الحل والتنقل والإتمام بعد بناء الـ HTML
  document.getElementById("solutionToggleBtn").addEventListener("click", (event) => {
    const content = document.getElementById("solutionContent");
    content.classList.toggle("show");
    event.target.textContent = content.classList.contains("show") ? "إخفاء الحل ⌃" : "إظهار الحل ⌄";
  });

  document.getElementById("markDoneBtn").addEventListener("click", () => {
    const isNowCompleted = toggleLessonCompletion(lesson.id);
    const btn = document.getElementById("markDoneBtn");
    btn.textContent = isNowCompleted ? "✔ تم إكمال هذا الدرس" : "وضع علامة كإتمام هذا الدرس";
    btn.classList.toggle("completed", isNowCompleted);
  });

  const prevBtn = document.getElementById("prevLessonBtn");
  if (prevBtn && !prevBtn.disabled) {
    prevBtn.addEventListener("click", () => openLesson(lesson.id - 1));
  }

  const nextBtn = document.getElementById("nextLessonBtn");
  if (nextBtn && !nextBtn.disabled) {
    nextBtn.addEventListener("click", () => openLesson(lesson.id + 1));
  }

  document.getElementById("lessonView").classList.add("open");
  document.getElementById("lessonView").scrollTop = 0;
  document.body.style.overflow = "hidden";
  window.location.hash = `lesson-${lesson.id}`;
}

/** إغلاق نافذة عرض الدرس والعودة للصفحة الرئيسية */
function closeLesson() {
  document.getElementById("lessonView").classList.remove("open");
  document.body.style.overflow = "";
  activeLessonId = null;
  history.replaceState(null, "", window.location.pathname);
  renderLessonsGrid(document.getElementById("lessonSearch")?.value || "");
}

/** تحويل الرموز الخاصة داخل الكود لمنع كسر الـ HTML عند العرض */
function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

/* =========================================================
   8) روابط التواصل الاجتماعي في التذييل (من config.js)
   ========================================================= */

function renderFooterSocial() {
  const container = document.getElementById("footerSocial");
  if (!container) return;

  container.innerHTML = `
    <a href="${socialConfig.facebookUrl}" target="_blank" rel="noopener noreferrer">
      <span>📘</span> ${socialConfig.facebookLabel}
    </a>
    <a href="${socialConfig.instagramUrl}" target="_blank" rel="noopener noreferrer">
      <span>📸</span> ${socialConfig.instagramHandle}
    </a>
  `;
}

/* =========================================================
   9) دعم فتح درس مباشرة عبر رابط يحتوي على #lesson-N
   ========================================================= */

function handleInitialHash() {
  const match = window.location.hash.match(/^#lesson-(\d+)$/);
  if (match) {
    const lessonId = parseInt(match[1], 10);
    if (isLessonUnlocked(lessonId)) {
      openLesson(lessonId);
    }
  }
}

/* =========================================================
   10) دعم PWA — تسجيل Service Worker وزر "تثبيت التطبيق"
   ========================================================= */

// نحتفظ بحدث beforeinstallprompt هنا لاستخدامه لاحقاً عند ضغط المستخدم على الزر
let deferredInstallPrompt = null;

/** تسجيل الـ Service Worker المسؤول عن التخزين المؤقت والعمل دون اتصال */
function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then((registration) => {
        console.log("تم تسجيل Service Worker بنجاح:", registration.scope);
      })
      .catch((error) => {
        console.error("فشل تسجيل Service Worker:", error);
      });
  });
}

/**
 * متصفحات Chrome/Edge/Samsung Internet (على أندرويد وسطح المكتب) تُطلق حدث
 * beforeinstallprompt عندما يكون الموقع قابلاً للتثبيت. نلتقط هذا الحدث،
 * نمنع ظهوره التلقائي، ونعرض بدلاً منه زرنا المخصص "تثبيت التطبيق".
 */
function setupInstallPrompt() {
  const installBtn = document.getElementById("installBtn");
  if (!installBtn) return;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // منع النافذة التلقائية الافتراضية للمتصفح
    deferredInstallPrompt = event; // حفظ الحدث لاستخدامه عند ضغط المستخدم
    installBtn.hidden = false; // إظهار زرنا المخصص الآن فقط
  });

  installBtn.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt(); // عرض نافذة التثبيت الحقيقية من المتصفح
    const { outcome } = await deferredInstallPrompt.userChoice;
    console.log(`قرار المستخدم بخصوص التثبيت: ${outcome}`);
    deferredInstallPrompt = null;
    installBtn.hidden = true;
  });

  // إخفاء الزر فور نجاح التثبيت فعلياً
  window.addEventListener("appinstalled", () => {
    installBtn.hidden = true;
    deferredInstallPrompt = null;
    console.log("تم تثبيت التطبيق بنجاح على جهاز المستخدم");
  });
}

/**
 * متصفح Safari على iOS/iPadOS لا يدعم beforeinstallprompt إطلاقاً، لذلك
 * نعرض له شريطاً إرشادياً يدوياً يشرح خطوات "إضافة إلى الشاشة الرئيسية".
 */
function setupIosInstallBanner() {
  const banner = document.getElementById("iosInstallBanner");
  const closeBtn = document.getElementById("closeIosBanner");
  if (!banner || !closeBtn) return;

  const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  // فحص هل التطبيق مثبت ومُشغّل بالفعل في وضع standalone (بدون واجهة المتصفح)
  const isInStandaloneMode =
    "standalone" in window.navigator && window.navigator.standalone;
  const dismissed = localStorage.getItem("ios-install-banner-dismissed");

  if (isIos && !isInStandaloneMode && !dismissed) {
    banner.hidden = false;
  }

  closeBtn.addEventListener("click", () => {
    banner.hidden = true;
    localStorage.setItem("ios-install-banner-dismissed", "true");
  });
}

/* =========================================================
   11) التهيئة العامة عند تحميل الصفحة
   ========================================================= */

function initApp() {
  loadSavedTheme();
  renderLessonsGrid();
  renderFooterSocial();
  setupSearch();
  updateGlobalProgress();
  handleInitialHash();
  registerServiceWorker();
  setupInstallPrompt();
  setupIosInstallBanner();

  document.getElementById("themeToggle").addEventListener("click", toggleTheme);
  document.getElementById("themeToggleInner").addEventListener("click", toggleTheme);
  document.getElementById("closeLessonBtn").addEventListener("click", closeLesson);

  // إغلاق نافذة الدرس عند الضغط على مفتاح Escape
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && activeLessonId !== null) {
      closeLesson();
    }
  });
}

document.addEventListener("DOMContentLoaded", initApp);
