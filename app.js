      ...analysis.missing,
      ...analysis.differential.flatMap(x => x.missing)
    ];

    missing.innerHTML = panRenderList(
      [...new Set(allMissing)],
      lang === "fa" ? "اطلاعات ضروری مفقودی ثبت نشده است." : "No additional missing information identified."
    );
  }

  const next = pan$("nextSteps");
  if (next) {
    const localizedNextSteps = lang === "fa"
      ? analysis.synthesis.nextSteps.map(item => {
          if (item.startsWith("Complete infection evaluation")) return "در صورت اندیکاسیون بالینی، ارزیابی عفونت کامل شود. آزمایش‌های سرمی و مایع مفصلی در چارچوب اختصاصی همان مفصل تفسیر شوند.";
          if (item.startsWith("Review appropriate plain radiographs")) return "رادیوگرافی‌های مناسب بررسی و با تصاویر قبلی مقایسه شوند.";
          if (item.startsWith("Complete a focused joint-specific")) return "معاینه بالینی هدفمند و اختصاصی مفصل تکمیل شود.";
          if (item.startsWith("Compare serial radiographs")) return "رادیوگرافی‌های متوالی از نظر رادیولوسنسی پیشرونده، جابه‌جایی قطعه و استئولیز مقایسه شوند.";
          if (item.startsWith("Consider evaluation of extra-articular")) return "منابع خارج‌مفصلی و درد ارجاعی نیز بررسی شوند.";
          return "یافته‌های ثبت‌شده با تابلوی بالینی بیمار و بررسی‌های موجود تطبیق داده شوند.";
        })
      : analysis.synthesis.nextSteps;
    next.innerHTML = panRenderList(localizedNextSteps, t.noData);
  }

  const treatment = pan$("treatmentResults");
  if (treatment) {
    const localizedTreatment = lang === "fa"
      ? [
          "پیش از بررسی Revision، علت درد باید قابل شناسایی و از نظر بالینی با علائم و یافته‌ها همخوان باشد.",
          "تشخیص عفونت پروتز را از انتخاب راهبرد درمان عفونت جداگانه بررسی کنید.",
          "در صورت انتخاب جراحی، اندیکاسیون، رویکرد جراحی، راهبرد ایمپلنت و عوارض مرتبط مستند شوند.",
          "در موارد مناسب، درمان غیرجراحی نیز بررسی شود.",
          "تصمیم نهایی درمان بر عهده جراح معالج است."
        ]
      : analysis.synthesis.treatment;
    treatment.innerHTML = `
      ${panRenderList(localizedTreatment, t.noData)}
      <p class="pan-evidence-warning">${panEscape(analysis.noRevision || t.noAutoRevision)}</p>
    `;
  }

  const report = pan$("finalReport");
  if (report) {
    report.innerHTML = panBuildReport(lang);
  }

  const panel = pan$("resultsPanel");
  if (panel) {
    panel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }
}

/* =========================
   15. ANALYSIS
========================= */

function panAnalyze() {
  if (!PAN_STATE.joint) {
    alert("Please select an arthroplasty type first.");
    return;
  }

  const data = panCollectData();

  PAN_STATE.selectedDiagnoses = panGetSelectedDiagnosesFromDOM();

  const missing = panMissingData(data);
  const alerts = panRedFlags(data);
  const pji = panPjiAssessment(data);
  const differential = panDifferentialReview(data);

  const synthesis = panClinicalSynthesis(
    data,
    differential,
    pji,
    missing,
    alerts
  );

  const analysis = {
    data,
    missing,
    alerts,
    pji,
    differential,
    synthesis,
    noRevision: PAN_TEXT[PAN_STATE.reportLanguage].noAutoRevision,
    createdAt: new Date().toISOString()
  };

  PAN_STATE.lastAnalysis = analysis;

  panRenderResults(analysis);
}

/* =========================
   16. REPORT GENERATION
========================= */

function panBuildReport(language) {
  const analysis = PAN_STATE.lastAnalysis;
  if (!analysis) return "";

  const lang = language || PAN_STATE.reportLanguage;
  const fa = lang === "fa";
  const data = analysis.data;

  const title = fa
    ? "گزارش تصمیم‌یار آرتروپلاستی دردناک"
    : "Painful Arthroplasty Navigator Report";

  const labels = fa ? {
    joint: "نوع آرتروپلاستی",
    age: "سن",
    sex: "جنس",
    surgery: "تاریخ جراحی",
    revisions: "تعداد Revision قبلی",
    implant: "مدل ایمپلنت",
    pain: "ارزیابی درد",
    onset: "شروع درد",
    duration: "مدت درد",
    score: "شدت درد",
    location: "محل درد",
    pattern: "الگوی درد",
    exam: "معاینه بالینی",
    imaging: "تصویربرداری",
    history: "سوابق پزشکی",
    pji: "غربالگری عفونت",
    differential: "تحلیل تشخیص‌های افتراقی",
    treatment: "ملاحظات برنامه‌ریزی درمان",
    physician: "نظر جراح",
    disclaimer: "این گزارش تصمیم‌یار است و تشخیص قطعی محسوب نمی‌شود."
  } : {
    joint: "Arthroplasty type",
    age: "Age",
    sex: "Sex",
    surgery: "Index surgery date",
    revisions: "Previous revisions",
    implant: "Implant model",
    pain: "Pain assessment",
    onset: "Pain onset",
    duration: "Pain duration",
    score: "Pain score",
    location: "Pain location",
    pattern: "Pain pattern",
    exam: "Clinical examination",
    imaging: "Imaging",
    history: "Medical history",
    pji: "PJI screening",
    differential: "Differential diagnostic analysis",
    treatment: "Treatment planning considerations",
    physician: "Surgeon's assessment",
    disclaimer: "This report is decision support and does not establish a confirmed diagnosis."
  };

  const field = (label, value) => value
    ? `<p><strong>${panEscape(label)}:</strong> ${panEscape(value)}</p>`
    : "";

  const structured = [
    ...data.structured.exam,
    ...data.structured.imaging
  ];

  const statusText = status => {
    if (!fa) return status;
    return ({
      "Normal": "طبیعی",
      "Abnormal": "غیرطبیعی",
      "Not assessed": "ارزیابی نشده"
    })[status] || status;
  };

  const differentialStatusText = status => {
    if (!fa) return status;
    return ({
      "Conflicting findings": "یافته‌های متعارض",
      "Evidence documented, not diagnostic": "شواهد ثبت شده، اما تشخیصی نیست",
      "Some evidence against, not excluded": "برخی شواهد مخالف وجود دارد، اما تشخیص رد نشده است",
      "Insufficient information": "اطلاعات ناکافی",
      "No specific evidence documented": "شواهد اختصاصی ثبت نشده است"
    })[status] || status;
  };

  const structuredHtml = structured
    .filter(x => x.status !== "not_assessed" || x.detail)
    .map(x => `
      <li>
        <strong>${panEscape(x.finding)}</strong>:
        ${panEscape(statusText(x.statusLabel))}
        ${x.detail ? ` | ${panEscape(x.detail)}` : ""}
      </li>
    `).join("");

  const differentialHtml = analysis.differential.map(item => `
    <section class="pan-report-diagnosis">
      <h4>${panEscape(panTranslateDiagnosis(item.diagnosis, lang))}</h4>
      <p><strong>${fa ? "وضعیت" : "Status"}:</strong> ${panEscape(differentialStatusText(item.status))}</p>
      <p><strong>${fa ? "شواهد مؤید" : "Supporting evidence"}:</strong></p>
      ${panRenderList(item.support, fa ? "ثبت نشده" : "None documented")}
      <p><strong>${fa ? "شواهد مخالف" : "Evidence against"}:</strong></p>
      ${panRenderList(item.against, fa ? "ثبت نشده" : "None documented")}
      <p><strong>${fa ? "اطلاعات مفقود" : "Missing information"}:</strong></p>
      ${panRenderList(item.missing, fa ? "ثبت نشده" : "None documented")}
    </section>
  `).join("");

  return `
    <div class="pan-report-document" dir="${fa ? "rtl" : "ltr"}">
      <h2>${panEscape(title)}</h2>
      <p><strong>AI-assisted design by Dr. Soheil Mehdipoor</strong></p>
      <p>${panEscape(analysis.createdAt)}</p>

      <h3>${panEscape(labels.joint)}</h3>
      <p>${panEscape(PAN_JOINT_LABELS[data.joint])}</p>

      <h3>${panEscape(labels.age)} / ${panEscape(labels.sex)}</h3>
      ${field(labels.age, data.patientAge)}
      ${field(labels.sex, data.patientSex)}
      ${field(labels.surgery, data.surgeryDate)}
      ${field(labels.revisions, data.revisionCount)}
      ${field(labels.implant, data.implantModel)}
      ${field(fa ? "نوع فیکساسیون" : "Fixation", data.fixation)}

      <h3>${panEscape(labels.pain)}</h3>
      ${field(labels.onset, data.painOnset)}
      ${field(labels.duration, data.painDuration)}
      ${field(labels.score, data.painScore)}
      ${field(labels.location, data.painLocation)}
      ${field(labels.pattern, data.painPattern)}

      <h3>${panEscape(labels.exam)}</h3>
      ${field(labels.exam, data.physicalExam)}
      <ul>${structuredHtml}</ul>

      <h3>${panEscape(labels.imaging)}</h3>
      ${field(labels.imaging, data.imaging)}
      ${field(fa ? "آزمایش‌ها و بررسی‌های تکمیلی" : "Additional tests", data.additionalTests)}

      <h3>${panEscape(labels.history)}</h3>
      ${field(labels.history, data.medicalHistory)}

      <h3>${panEscape(labels.pji)}</h3>
      <p>${panEscape(fa
        ? (analysis.pji.flags.length
          ? "اطلاعات بالقوه نگران‌کننده ثبت شده است. این بخش صرفاً یادآور غربالگری است و تشخیص محسوب نمی‌شود."
          : "بر اساس علائم و اطلاعات کشت ثبت‌شده، هشدار مثبت مشخصی شناسایی نشد؛ با این حال عفونت پروتز رد نمی‌شود.")
        : analysis.pji.interpretation)}</p>
      ${panRenderList(analysis.pji.flags, fa ? "هشدار اختصاصی ثبت نشده است" : "No specific alert documented")}
      <p><strong>${fa ? "نتایج ثبت‌شده:" : "Recorded results:"}</strong></p>
      ${panRenderList(analysis.pji.recordedResults, fa ? "اطلاعاتی ثبت نشده است" : "No data entered")}
      <p><strong>${fa ? "اطلاعات مفقود:" : "Missing information:"}</strong> ${panEscape(analysis.pji.missing.join(", ") || (fa ? "موردی ثبت نشده است" : "None identified"))}</p>
      <p>${panEscape(fa
        ? (analysis.pji.shoulder
          ? "عفونت شانه نیازمند تفسیر اختصاصی است. Cutibacterium acnes و سایر میکروارگانیسم‌های کم‌حدت ممکن است با علائم خفیف و مارکرهای التهابی طبیعی همراه باشند. محدودیت‌های آسپیراسیون، تعداد نمونه‌ها و نیاز به کشت طولانی‌مدت را در صورت اندیکاسیون بررسی کنید. آستانه‌های هیپ و زانو را برای شانه به‌کار نبرید."
          : "نتایج سرمی و مایع مفصلی باید بر اساس مفصل، حاد یا مزمن بودن و چارچوب تشخیصی معتبر تفسیر شوند. ESR یا CRP طبیعی به‌تنهایی عفونت را رد نمی‌کند. آسپیراسیون خشک، کشت منفی یا نتیجه منفی منفرد نیز به‌تنهایی ردکننده عفونت نیست.")
        : analysis.pji.caveat)}</p>
      <p>${panEscape(fa
        ? "در این غربالگری مقدماتی از آستانه عددی یا امتیاز تشخیصی استفاده نمی‌شود. معیارهای MSIS 2011، ICM 2018 و EBJIS 2021 باید جداگانه ارزیابی شوند؛ در آرتروپلاستی شانه، معیار اختصاصی ICM شانه باید مدنظر باشد."
        : analysis.pji.formalCriteria)}</p>

      <h3>${panEscape(labels.differential)}</h3>
      ${differentialHtml}

      <h3>${fa ? "هشدارهای بالینی" : "Clinical alerts"}</h3>
      ${panRenderList(analysis.alerts, fa ? "موردی ثبت نشده است" : "None documented")}

      <h3>${fa ? "اقدامات بعدی" : "Suggested next steps"}</h3>
      ${panRenderList(analysis.synthesis.nextSteps, "")}

      <h3>${panEscape(labels.treatment)}</h3>
      ${panRenderList(fa
        ? [
            "پیش از بررسی Revision، علت درد باید قابل شناسایی و از نظر بالینی با علائم و یافته‌ها همخوان باشد.",
            "تشخیص عفونت پروتز را از انتخاب راهبرد درمان عفونت جداگانه بررسی کنید.",
            "در صورت انتخاب جراحی، اندیکاسیون، رویکرد جراحی، راهبرد ایمپلنت و عوارض مرتبط مستند شوند.",
            "در موارد مناسب، درمان غیرجراحی نیز بررسی شود.",
            "تصمیم نهایی درمان بر عهده جراح معالج است.",
            "صرف وجود درد، بدون علت قابل شناسایی و تطابق بالینی، مبنای کافی برای توصیه جراحی Revision نیست."
          ]
        : [
            ...analysis.synthesis.treatment,
            analysis.noRevision || PAN_TEXT.en.noAutoRevision
          ], "")}

      <h3>${panEscape(labels.physician)}</h3>
      ${field(labels.physician, data.surgeonAssessment)}
      ${field(fa ? "توضیحات بالینی" : "Clinical comments", data.clinicalComments)}

      <hr>
      <p><strong>${panEscape(labels.disclaimer)}</strong></p>
      <p>${panEscape(fa
        ? "تصمیم نهایی تشخیصی و درمانی بر عهده پزشک معالج است."
        : "Final diagnostic and treatment decisions remain the responsibility of the treating physician.")}</p>
    </div>
  `;
}

/* =========================
   17. REPORT LANGUAGE
========================= */

function panSetReportLanguage(language) {
  if (!["en", "fa"].includes(language)) return;

  PAN_STATE.reportLanguage = language;

  if (PAN_STATE.lastAnalysis) {
    PAN_STATE.lastAnalysis.noRevision = PAN_TEXT[language].noAutoRevision;
    panRenderResults(PAN_STATE.lastAnalysis);
    panShow("finalReport");
    const report = pan$("finalReport");
    if (report) report.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

/* =========================
   18. CLEAR / RESET
========================= */

function panClearForm() {
  const form = pan$("panForm");
  if (form) form.reset();

  document.querySelectorAll(
    '.pan-structured-field input[type="radio"]'
  ).forEach(radio => {
    radio.checked = radio.value === "not_assessed";
  });

  document.querySelectorAll(".pan-field-detail").forEach(input => {
    input.value = "";
  });

  PAN_STATE.selectedDiagnoses = [];
  PAN_STATE.lastAnalysis = null;

  panHide("resultsPanel");
}

function panReset() {
  panClearForm();

  PAN_STATE.joint = null;

  document.querySelectorAll(".joint-card").forEach(card => {
    card.classList.remove("active");
  });

  const container = pan$("jointSpecificFields");
  if (container) container.innerHTML = "";

  const diagnoses = pan$("diagnosisOptions");
  if (diagnoses) diagnoses.innerHTML = "";

  panHide("assessmentPanel");
  panHide("resultsPanel");
}

/* =========================
   19. QUICK OPTIONS
========================= */

function panApplyQuickOption(button) {
  const targetId = button.dataset.target;
  const value = button.dataset.value;

  const target = pan$(targetId);
  if (!target) return;

  target.value = value;
  target.dispatchEvent(new Event("input", { bubbles: true }));
}

function panInitializeQuickOptions() {
  document.querySelectorAll("[data-target][data-value]")
    .forEach(button => {
      button.addEventListener("click", () => {
        panApplyQuickOption(button);
      });
    });
}

/* =========================
   20. SPEECH TO TEXT
========================= */

let PAN_ACTIVE_RECOGNITION = null;

function panStartVoiceInput(button) {
  const targetId = button.dataset.target || button.dataset.voiceTarget;
  const target = pan$(targetId);

  if (!target) return;

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Speech recognition is not supported by this browser.");
    return;
  }

  if (PAN_ACTIVE_RECOGNITION) {
    try { PAN_ACTIVE_RECOGNITION.stop(); } catch (_) {}
  }

  const recognition = new SpeechRecognition();
  PAN_ACTIVE_RECOGNITION = recognition;

  recognition.lang = button.dataset.lang || "fa-IR";
  recognition.interimResults = false;
  recognition.continuous = false;

  button.classList.add("recording");
  button.disabled = true;

  recognition.onresult = event => {
    const transcript = event.results[0][0].transcript;
    target.value = target.value
      ? `${target.value} ${transcript}`
      : transcript;

    target.dispatchEvent(new Event("input", { bubbles: true }));
  };

  recognition.onerror = () => {
    alert("Voice recognition failed. Please enter the text manually.");
  };

  recognition.onend = () => {
    button.classList.remove("recording");
    button.disabled = false;
    if (PAN_ACTIVE_RECOGNITION === recognition) PAN_ACTIVE_RECOGNITION = null;
  };

  try {
    recognition.start();
  } catch (error) {
    button.classList.remove("recording");
    button.disabled = false;
    alert("Voice recognition could not be started. Please enter the text manually.");
  }
}

function panInitializeVoice() {
  document.querySelectorAll(".pan-voice-btn, .voice-btn").forEach(button => {
    button.addEventListener("click", () => {
      panStartVoiceInput(button);
    });
  });
}

/* =========================
   21. BUTTONS AND EVENTS
========================= */

function panInitialize() {
  if (PAN_STATE.initialized) return;
  PAN_STATE.initialized = true;

  document.querySelectorAll(".joint-card").forEach(card => {
    card.addEventListener("click", () => {
      panSelectJoint(card.dataset.joint);
    });
  });

  const analyze = pan$("analyzeBtn");
  if (analyze) {
    analyze.addEventListener("click", panAnalyze);
  }

  const clear = pan$("clearBtn");
  if (clear) {
    clear.addEventListener("click", panClearForm);
  }

  const reset = pan$("resetBtn");
  if (reset) {
    reset.addEventListener("click", panReset);
  }

  const en = pan$("reportEnBtn");
  if (en) {
    en.addEventListener("click", () => {
      panSetReportLanguage("en");
    });
  }

  const fa = pan$("reportFaBtn");
  if (fa) {
    fa.addEventListener("click", () => {
      panSetReportLanguage("fa");
    });
  }

  const print = pan$("printBtn");
  if (print) {
    print.addEventListener("click", () => {
      if (!PAN_STATE.lastAnalysis) {
        alert("Please analyze the case before printing.");
        return;
      }

      const report = pan$("finalReport");
      if (report) {
        report.innerHTML = panBuildReport(PAN_STATE.reportLanguage);
        report.classList.remove("hidden");
      }

      window.print();
    });
  }

  panInitializeQuickOptions();
  panInitializeVoice();
}

/* =========================
   22. GLOBAL FUNCTIONS
   Kept for compatibility with HTML.
========================= */

window.panSelectJoint = panSelectJoint;
window.panAnalyze = panAnalyze;
window.panCollectData = panCollectData;
window.panBuildReport = panBuildReport;
window.panClearForm = panClearForm;
window.panReset = panReset;
window.panSetReportLanguage = panSetReportLanguage;

/* =========================
   23. START
========================= */

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", panInitialize);
} else {
  panInitialize();
}
