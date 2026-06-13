/* Clinic site interactivity: mobile nav, FAQ accordion, appointment WhatsApp deep link,
 * testimonials (1-5 star reviews saved to localStorage), and AI assistant widget. */

(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));


  const on = (el, event, handler, opts) => {
    if (!el) return;
    el.addEventListener(event, handler, opts);
  };

  const escapeHtml = (str) =>
    String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '<')
      .replaceAll('>', '>')
      .replaceAll('"', '"')
      .replaceAll("'", '&#039;');

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // -----------------------------
  // Mobile navigation
  // -----------------------------
  function initMobileNav() {
    const body = document.body;
    const toggleBtn = $('.nav-toggle');
    const nav = $('#primary-nav');
    if (!toggleBtn || !nav) return;

    const links = $$('a[href^="#"]', nav);

    const setOpen = (open) => {
      body.classList.toggle('nav-open', open);
      toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    on(toggleBtn, 'click', (e) => {
      e.preventDefault();
      const open = !body.classList.contains('nav-open');
      setOpen(open);
    });

    // Close when a nav link is clicked
    links.forEach((a) =>
      on(a, 'click', () => {
        setOpen(false);
      })
    );

    // Close on outside click (only if open)
    on(document, 'click', (e) => {
      if (!body.classList.contains('nav-open')) return;
      const target = e.target;
      if (!(target instanceof Node)) return;

      const clickedInsideNav = nav.contains(target);
      const clickedToggle = toggleBtn.contains(target);
      if (!clickedInsideNav && !clickedToggle) {
        setOpen(false);
      }
    });

    // Close on Escape
    on(document, 'keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!body.classList.contains('nav-open')) return;
      setOpen(false);
    });
  }

  // -----------------------------
  // FAQ accordion
  // -----------------------------
  function initFaq() {
    const items = $$('.faq-item');
    if (!items.length) return;

    const faqs = $$('.faq-q');
    if (!faqs.length) return;

    // Only one open at a time
    const setOpen = (btn, open) => {
      const icon = $('.faq-icon', btn);
      const content = btn.parentElement?.querySelector('.faq-a');
      if (!content) return;

      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      content.hidden = !open;
      if (icon) icon.textContent = open ? '−' : '+';
    };

    faqs.forEach((btn) => {
      // Ensure initial ARIA/state match hidden
      const content = btn.parentElement?.querySelector('.faq-a');
      if (!content) return;
      const icon = $('.faq-icon', btn);
      btn.setAttribute('aria-expanded', content.hidden ? 'false' : 'true');
      if (icon) icon.textContent = content.hidden ? '+' : '−';

      on(btn, 'click', () => {
        const content = btn.parentElement?.querySelector('.faq-a');
        if (!content) return;
        const currentlyOpen = !content.hidden;

        // Close others
        items.forEach((it) => {
          const otherBtn = $('.faq-q', it);
          const otherContent = $('.faq-a', it);
          if (!otherBtn || !otherContent) return;
          if (otherBtn !== btn) {
            setOpen(otherBtn, false);
          }
        });

        // Toggle this one
        setOpen(btn, !currentlyOpen);
      });
    });
  }

  // -----------------------------
  // Appointment form
  // -----------------------------
  function initAppointmentForm() {
    const form = $('#appointment-form');
    if (!form) return;

    const success = $('#form-success');

    // Doctor-wise WhatsApp routing (used for appointment deep links)
    // Note: Keep Ashlesha number as already used across the site.
    const DOCTORS = {
      ashlesha: {
        name: 'Dr. Ashlesha Shimpi-Dighe',
        whatsappNumber: '919850823550', // without +
      },
      mohnish: {
        name: 'Dr. Mohnish Dighe',
        whatsappNumber: '9850823550',
      },
    };

    const WAPP_FALLBACK_NUMBER = DOCTORS.ashlesha.whatsappNumber; // without +

    const getDoctorKeyFromLabel = (label) => {
      if (!label) return 'ashlesha';
      return String(label).toLowerCase().includes('mohnish') ? 'mohnish' : 'ashlesha';
    };


    const fields = [
      'parentName',
      'childName',
      'childAge',
      'doctor',
      'gender',
      'mobile',
      'email',
      'city',
      'preferredDate',
      'preferredTime',
      'reason',
      'problem',
    ];

    const preferredTimeSelect = form.querySelector('#preferredTime');

    // Doctor-wise appointment slot options.
    // Using 30-minute intervals for both doctors.
    const TIME_OPTIONS_BY_DOCTOR = {
      mohnish: [
        '10:00 AM - 10:30 AM',
        '10:30 AM - 11:00 AM',
        '11:00 AM - 11:30 AM',
        '11:30 AM - 12:00 PM',
        '12:00 PM - 12:30 PM',
        '12:30 PM - 1:00 PM',
        '1:00 PM - 1:30 PM',
        '1:30 PM - 2:00 PM',
      ],
      ashlesha: [
        '6:30 PM - 7:00 PM',
        '7:00 PM - 7:30 PM',
        '7:30 PM - 8:00 PM',
        '8:00 PM - 8:30 PM',
      ],
    };

    const renderTimeOptionsForDoctor = (doctorKey) => {
      if (!preferredTimeSelect) return;

      const options = TIME_OPTIONS_BY_DOCTOR[doctorKey] || TIME_OPTIONS_BY_DOCTOR.ashlesha;

      // Build options list
      const optsHtml = [
        `<option value="" selected disabled>Select</option>`,
        ...options.map((t) => `<option>${t}</option>`),
      ].join('');

      preferredTimeSelect.innerHTML = optsHtml;
    };

    const syncPreferredTimesWithDoctor = () => {
      const doctorValue = form.querySelector('#doctor')?.value;
      const doctorKey = getDoctorKeyFromLabel(doctorValue);
      renderTimeOptionsForDoctor(doctorKey);
    };



    const getErrorEl = (id) => form.querySelector(`.error[data-for="${CSS.escape(id)}"]`);

    const validate = () => {
      let ok = true;
      fields.forEach((id) => {
        const el = form.querySelector(`#${CSS.escape(id)}`);
        const err = getErrorEl(id);
        if (!el || !err) return;

        // Clear
        err.textContent = '';
        el.style.borderColor = '';

        // Use built-in validity when present
        if (!el.checkValidity()) {
          ok = false;
          const message = el.validationMessage || 'Please check this field.';
          err.textContent = message;
          el.style.borderColor = 'rgba(180,35,24,.6)';
        }
      });
      return ok;
    };

    // Inline validation on blur/input
    fields.forEach((id) => {
      const el = form.querySelector(`#${CSS.escape(id)}`);
      const err = getErrorEl(id);
      if (!el || !err) return;

      on(el, 'blur', () => {
        err.textContent = '';
        el.style.borderColor = '';
        if (!el.checkValidity()) {
          err.textContent = el.validationMessage || 'Please check this field.';
          el.style.borderColor = 'rgba(180,35,24,.6)';
        }
      });

      on(el, 'input', () => {
        // Clear error while typing
        err.textContent = '';
        el.style.borderColor = '';
      });

      on(el, 'change', () => {
        err.textContent = '';
        el.style.borderColor = '';
      });
    });

    // Sync preferred time options based on selected doctor
    const doctorSelect = form.querySelector('#doctor');
    if (doctorSelect) {
      on(doctorSelect, 'change', () => {
        syncPreferredTimesWithDoctor();
      });
    }

    // Initial sync (handles cases where a doctor is preselected)
    syncPreferredTimesWithDoctor();

    // Preselect doctor + scroll from doctor cards
    const doctorCards = $$('.doctor-appointment');
    doctorCards.forEach((btn) => {
      on(btn, 'click', () => {
        const doctorKey = btn.getAttribute('data-doctor');
        const doctorValue = doctorKey === 'mohnish' ? 'Dr. Mohnish Dighe' : 'Dr. Ashlesha Shimpi-Dighe';
        const doctorSelect = form.querySelector('#doctor');
        if (doctorSelect) doctorSelect.value = doctorValue;

        const el = document.getElementById('appointment');
        el?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      });
    });

    on(form, 'submit', (e) => {
      e.preventDefault();
      if (!validate()) {

        // Scroll to first error field
        const firstErr = form.querySelector('.error[data-for]')?.textContent?.length
          ? form.querySelector('.error[data-for]:not(:empty)')
          : form.querySelector('.error:not(:empty)');
        if (firstErr) {
          const key = firstErr.getAttribute('data-for');
          const input = key ? form.querySelector(`#${CSS.escape(key)}`) : null;
          input?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
          input?.focus?.();
        }
        return;
      }

      if (success) success.textContent = '';

      const values = Object.fromEntries(fields.map((id) => [id, form.querySelector(`#${CSS.escape(id)}`)?.value?.trim() || '']));

      const selectedDoctorKey = getDoctorKeyFromLabel(values.doctor);
      const doctorMeta = DOCTORS[selectedDoctorKey] || DOCTORS.ashlesha;

      const message = [
        'Hello SP Super Speciality Clinic team,',
        '',
        'I would like to book an appointment.',
        `Selected Doctor: ${doctorMeta.name}`,


        `Parent Name: ${values.parentName}`,
        `Child Name: ${values.childName}`,
        `Child Age: ${values.childAge}`,
        `Gender: ${values.gender}`,
        `Mobile: ${values.mobile}`,
        `Email: ${values.email}`,
        `City: ${values.city}`,
        `Preferred Date: ${values.preferredDate}`,
        `Preferred Time: ${values.preferredTime}`,
        '',
        `Reason: ${values.reason}`,
        `Problem Details: ${values.problem}`,
        '',
        'Thank you.',
      ].join('\n');

      const textToSend = encodeURIComponent(message);

      const targetNumber = doctorMeta.whatsappNumber || WAPP_FALLBACK_NUMBER;
      const url = `https://wa.me/${targetNumber}?text=${textToSend}`;

      if (success) {
        success.textContent = 'Request prepared. Opening WhatsApp…';
      }

      window.open(url, '_blank', 'noopener');
    });
  }

  // -----------------------------
  // AI chat widget (canned responses)
  // -----------------------------
  function initAIChat() {
    const windowEl = $('#ai-window');
    const body = document.body;
    const fab = $('#ai-fab');
    const openBtn = $('#open-ai');
    const closeBtn = $('#ai-close');
    const minimizeBtn = $('#ai-minimize');
    const bodyEl = $('#ai-body');
    const form = $('#ai-form');
    const input = $('#ai-text');
    const quickButtons = $$('.ai-quick .qr');

    if (!windowEl) return;

    const typingHtml = () => `
      <div class="msg bot">
        <div class="bubble" aria-label="Assistant is typing">
          <div class="typing-dots" aria-hidden="true">
            <span class="dot"></span>
            <span class="dot"></span>
            <span class="dot"></span>
          </div>
        </div>
      </div>
    `;

    const addMessage = (text, role = 'bot') => {
      if (!bodyEl) return;
      const div = document.createElement('div');
      div.className = `msg ${role === 'user' ? 'user' : 'bot'}`;
      div.innerHTML = `<div class="bubble">${escapeHtml(text)}</div>`;
      bodyEl.appendChild(div);

      // Scroll to bottom
      bodyEl.scrollTop = bodyEl.scrollHeight;
    };

    const canned = (question) => {
      const q = question.toLowerCase();

      const clinicTimings = 'Clinic consultation hours: 6:30 PM – 8:30 PM.';
      const contact = 'Mobile/WhatsApp: +91 9850823550. Phone: 020-42899083. Alternate: +91 9762801248.';
      const location = 'Clinic location: SP Super Speciality Clinic, Khinvasara Trade Centre, 101, 1st Floor, Datta Mandir Road, Near Dange Chowk, Wakad, Pune – 411057.';
      const book = 'To book an appointment, use the Appointment Booking form on this page (select the doctor). After submission, it prepares a WhatsApp request for fast availability review.';

      const ashlesha = [
        'Dr. Ashlesha Shimpi-Dighe — Availability: 6:30 PM – 8:30 PM.',
        'Qualifications: MBBS, DNB (General Surgery), MCh (Pediatric Surgery).',
        'Designation: Consultant Pediatric & Neonatal Surgeon.',
        'About: Pediatric and neonatal surgical care for infants/newborns, children, and adolescents—covering congenital anomalies, neonatal surgical emergencies, pediatric GI and urological conditions, minimally invasive pediatric surgery, and childhood surgical diseases.',
        'Areas of expertise: Pediatric Surgery, Neonatal Surgery, Congenital Anomalies, Pediatric Urology, Minimally Invasive Pediatric Surgery, Newborn Surgical Care, General Pediatric Surgical Disorders.',
        'Book: Use the Appointment Booking form (select Ashlesha) or WhatsApp booking.',
      ].join(' ');

      const mohnish = [
        'Dr. Mohnish Dighe — Availability: 10:00 AM – 2:00 PM.',
        'Qualifications: MBBS, DNB (General Surgery), DNB (Neurosurgery).',
        'Designation: Consultant Neurosurgeon.',
        'About: Evaluation and surgical management of disorders affecting the brain, spine, and nervous system, with experience in neuro-trauma and spinal disorders—focused on evidence-based and patient-first care.',
        'Areas of expertise: Neurosurgery, Spine Surgery, Brain Disorders, Neuro-Trauma Management, Surgical Treatment of Neurological Conditions, General Neurosurgical Consultation.',
        'Book: Use the Appointment Booking form (select Mohnish) or WhatsApp booking.',
      ].join(' ');

      if (q.includes('timing') || q.includes('hour') || q.includes('clinic timings') || q.includes('6:30') || q.includes('8:30')) return clinicTimings;

      if (q.includes('ashlesha') || q.includes('ashlesha shimpi')) return ashlesha;
      if (q.includes('mohnish') || q.includes('mohnish')) return mohnish;

      if (q.includes('book') || q.includes('appointment') || q.includes('whatsapp request') || q.includes('form')) return book;
      if (q.includes('contact') || q.includes('phone') || q.includes('mobile') || q.includes('whatsapp') || q.includes('number')) return contact;
      if (q.includes('location') || q.includes('address') || q.includes('where')) return location;

      // Generic doctor questions
      if (
        q.includes('doctor') ||
        q.includes('special') ||
        q.includes('qualification') ||
        q.includes('degrees') ||
        q.includes('mch') ||
        q.includes('pediatric') ||
        q.includes('neonatal')
      ) {
        return 'We have two doctors. Ask about “Ashlesha” or “Mohnish” for doctor-specific details, or ask about “clinic timings”, “location”, or “book appointment”.';
      }

      return 'I can help with clinic timings, doctor availability (Ashlesha/Mohnish), qualifications (placeholders if not verifiable), location, contact numbers, and how to book an appointment.';
    };

    const setOpen = (open) => {
      if (open) windowEl.classList.add('open');
      else windowEl.classList.remove('open');
      // aria state
      windowEl.setAttribute('aria-hidden', open ? 'false' : 'true');
    };

    // open triggers
    on(fab, 'click', (e) => {
      e.preventDefault();
      setOpen(true);
      input?.focus?.();
    });
    on(openBtn, 'click', (e) => {
      e.preventDefault();
      setOpen(true);
      input?.focus?.();
    });

    on(closeBtn, 'click', (e) => {
      e.preventDefault();
      setOpen(false);
    });

    on(minimizeBtn, 'click', (e) => {
      e.preventDefault();
      setOpen(false);
    });

    // Quick replies
    const sendToAssistant = async (question) => {
      if (!bodyEl) return;
      const q = (question || '').trim();
      if (!q) return;

      addMessage(q, 'user');

      // typing dots
      bodyEl.insertAdjacentHTML('beforeend', typingHtml());
      bodyEl.scrollTop = bodyEl.scrollHeight;

      const typingMs = prefersReducedMotion() ? 0 : 650;
      await new Promise((r) => setTimeout(r, typingMs));

      // remove typing dots message
      const typingMsg = bodyEl.querySelector('.typing-dots')?.closest('.msg');
      typingMsg?.remove();

      addMessage(canned(q), 'bot');
    };

    quickButtons.forEach((b) =>
      on(b, 'click', () => {
        const text = b.textContent.trim();
        sendToAssistant(text);
      })
    );

    // Submit input
    on(form, 'submit', (e) => {
      e.preventDefault();
      const q = input?.value?.trim();
      if (!q) return;
      input.value = '';
      sendToAssistant(q);
    });

    // Clicking outside shouldn't close chat (keeps UX stable); no-op.
    // Ensure open state matches CSS on load
    setOpen(windowEl.classList.contains('open'));
  }

  // -----------------------------
  // Testimonials (ratings 1–5)
  // -----------------------------
  function initTestimonials() {
    const form = $('#review-form');
    const list = $('#review-list');
    if (!form || !list) return;

    const success = $('#review-success');

    const nameEl = $('#reviewName');
    const ratingInputs = $$('input[name="reviewRating"]');
    const textEl = $('#reviewText');

    const STORAGE_KEY = 'sp_clinic_reviews_v1';

    const escapeHtml = (str) =>
      String(str)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '<')
        .replaceAll('>', '>')
        .replaceAll('"', '"')
        .replaceAll("'", '&#039;');

    const getSelectedRating = () => {
      const checked = ratingInputs.find((i) => i.checked);
      return checked ? Number(checked.value) : null;
    };

    const updateRatingUiValue = () => {
      const liveEl = document.getElementById('review-rating-value');
      if (!liveEl) return;
      const rating = getSelectedRating();
      if (!rating) liveEl.textContent = 'Select';
      else liveEl.textContent = `${rating} / 5`;
    };

    const renderStars = (rating) => {
      const r = Math.max(1, Math.min(5, Number(rating) || 0));
      const full = '★'.repeat(r);
      const empty = '★'.repeat(5 - r);
      return `
        <div class="review-stars" aria-label="Rated ${r} out of 5">
          <span class="stars-full" aria-hidden="true">${full}</span>
          <span class="stars-empty" aria-hidden="true">${empty}</span>
        </div>
      `;
    };

    const ratingAccentClass = (rating) => {
      const r = Math.max(1, Math.min(5, Number(rating) || 0));
      if (r >= 5) return 'accent-5';
      if (r === 4) return 'accent-4';
      if (r === 3) return 'accent-3';
      if (r === 2) return 'accent-2';
      return 'accent-1';
    };

    const renderReview = (rev) => {
      const name = escapeHtml(rev.name || 'Anonymous');
      const rating = Number(rev.rating) || 5;
      const text = escapeHtml(rev.text || '');
      const date = rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : '';
      const accentClass = ratingAccentClass(rating);

      return `
        <div class="review-card ${accentClass}" role="article" aria-label="Review">
          <div class="review-top">
            <div class="review-name">${name}</div>
            <div class="review-date muted">${escapeHtml(date)}</div>
          </div>
          ${renderStars(rating)}
          <div class="review-text">“${text}”</div>
        </div>
      `;
    };

    const loadAll = () => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };

    const saveAll = (arr) => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
      } catch {
        // ignore
      }
    };

    const render = () => {
      const reviews = loadAll()
        .slice()
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      if (!reviews.length) {
        list.innerHTML = `
          <div class="muted" style="font-weight:750">No reviews yet. Submit the form to add one.</div>
        `;
        return;
      }

      list.innerHTML = reviews.map(renderReview).join('');
    };

    // Initial render
    render();

    // Validation helpers
    const getErrorEl = (fieldId) => form.querySelector(`.error[data-for="${CSS.escape(fieldId)}"]`);

    // Live rating help text + click UX
    ratingInputs.forEach((input) => {
      on(input, 'change', () => {
        updateRatingUiValue();
      });
    });

    // Initial UI value
    updateRatingUiValue();


    const validate = () => {
      let ok = true;

      const nameErr = getErrorEl('reviewName');
      const ratingErr = getErrorEl('reviewRating');
      const textErr = getErrorEl('reviewText');

      if (nameErr) nameErr.textContent = '';
      if (ratingErr) ratingErr.textContent = '';
      if (textErr) textErr.textContent = '';

      if (nameEl && !nameEl.value.trim()) {
        ok = false;
        if (nameErr) nameErr.textContent = 'Please enter your name.';
      }

      const rating = getSelectedRating();
      if (ratingErr && (rating === null || rating < 1 || rating > 5)) {
        ok = false;
        ratingErr.textContent = 'Please select a rating (1 to 5).';
      }

      if (textEl && !textEl.value.trim()) {
        ok = false;
        if (textErr) textErr.textContent = 'Please write your review.';
      }

      return ok;
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      success.textContent = '';

      if (!validate()) return;

      const rating = getSelectedRating();
      const review = {
        name: nameEl.value.trim(),
        rating,
        text: textEl.value.trim(),
        createdAt: Date.now(),
      };

      const all = loadAll();
      all.push(review);
      saveAll(all);

      // Reset and re-render newest first
      form.reset();
      render();

      success.textContent = 'Review submitted. Thank you!';
    });
  }

  // -----------------------------
  // Init
  // -----------------------------
  const init = () => {
    initMobileNav();
    initFaq();
    initAppointmentForm();
    initTestimonials();
    initAIChat();
  };


  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();

// ===== GALLERY LIGHTBOX =====
(function () {
  const tiles = document.querySelectorAll('.gallery-tile');
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbClose = document.getElementById('lb-close');
  const lbPrev = document.getElementById('lb-prev');
  const lbNext = document.getElementById('lb-next');
  const lbCounter = document.getElementById('lb-counter');

  if (!lightbox || !tiles.length) return;

  const images = Array.from(tiles).map(t => ({
    src: t.querySelector('img').src,
    alt: t.querySelector('img').alt
  }));

  let current = 0;

  function openLightbox(index) {
    current = index;
    lbImg.src = images[current].src;
    lbImg.alt = images[current].alt;
    lbCounter.textContent = (current + 1) + ' / ' + images.length;
    lightbox.setAttribute('aria-hidden', 'false');
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function goTo(index) {
    lbImg.classList.add('fade-out');
    setTimeout(function () {
      current = (index + images.length) % images.length;
      lbImg.src = images[current].src;
      lbImg.alt = images[current].alt;
      lbCounter.textContent = (current + 1) + ' / ' + images.length;
      lbImg.classList.remove('fade-out');
    }, 220);
  }

  tiles.forEach(function (tile, i) {
    tile.addEventListener('click', function () { openLightbox(i); });
    tile.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(i); }
    });
    tile.setAttribute('tabindex', '0');
    tile.setAttribute('role', 'button');
  });

  lbClose.addEventListener('click', closeLightbox);
  lbPrev.addEventListener('click', function () { goTo(current - 1); });
  lbNext.addEventListener('click', function () { goTo(current + 1); });

  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', function (e) {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') goTo(current - 1);
    if (e.key === 'ArrowRight') goTo(current + 1);
  });

  // Touch swipe support
  let touchStartX = 0;
  lightbox.addEventListener('touchstart', function (e) {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });
  lightbox.addEventListener('touchend', function (e) {
    const diff = touchStartX - e.changedTouches[0].screenX;
    if (Math.abs(diff) > 50) diff > 0 ? goTo(current + 1) : goTo(current - 1);
  }, { passive: true });
})();

