// SkyLift Home Based Tuition Centre — Landing Page Script v3.0

document.addEventListener('DOMContentLoaded', function () {

  /* ── Hero Slider ────────────────────────────────────────── */
  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('.slider-dot');
  let currentSlide = 0;
  const slideInterval = 5000; // 5 seconds

  function showSlide(n) {
    slides.forEach(slide => slide.classList.remove('active'));
    dots.forEach(dot => dot.classList.remove('active'));
    
    currentSlide = (n + slides.length) % slides.length;
    slides[currentSlide].classList.add('active');
    dots[currentSlide].classList.add('active');
  }

  function nextSlide() {
    showSlide(currentSlide + 1);
  }

  // Auto advance slides
  let slideTimer = setInterval(nextSlide, slideInterval);

  // Dot click handlers
  dots.forEach((dot, index) => {
    dot.addEventListener('click', () => {
      showSlide(index);
      clearInterval(slideTimer);
      slideTimer = setInterval(nextSlide, slideInterval);
    });
  });

  /* ── Counter Animation ───────────────────────────────────  */
  const counters = document.querySelectorAll('.counter-number');
  const speed = 200; // Animation speed

  const animateCounter = (counter) => {
    const target = +counter.getAttribute('data-target');
    const count = +counter.innerText;
    const increment = target / speed;

    if (count < target) {
      counter.innerText = Math.ceil(count + increment);
      setTimeout(() => animateCounter(counter), 1);
    } else {
      counter.innerText = target >= 1000 ? (target / 1000).toFixed(1) + 'k+' : target + (counter.parentElement.querySelector('p').textContent.includes('%') ? '%' : '+');
    }
  };

  // Trigger counter animation when section is visible
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        counters.forEach(counter => {
          counter.innerText = '0';
          animateCounter(counter);
        });
        counterObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  const counterSection = document.querySelector('.counter-section');
  if (counterSection) {
    counterObserver.observe(counterSection);
  }

  /* ── Toast helper ──────────────────────────────────────── */
  function showToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = (type === 'success' ? '✅ ' : '❌ ') + msg;
    t.className = 'toast toast-' + type + ' show';
    setTimeout(() => t.classList.remove('show'), 4000);
  }

  /* ── Mobile nav toggle ─────────────────────────────────── */
  const navToggle = document.getElementById('navToggle');
  const navLinks  = document.getElementById('navLinks');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      const open = navLinks.classList.toggle('open');
      navToggle.classList.toggle('open', open);
      navToggle.setAttribute('aria-expanded', open);
    });

    // Close on link click
    navLinks.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggle.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ── Navbar scroll effect ──────────────────────────────── */
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    navbar?.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });

  /* ── Smooth scroll for anchor links ───────────────────── */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  /* ── Subject Selection ─────────────────────────────────── */
  let selectedSubjects = [];

  const selectButtons   = document.querySelectorAll('.btn-select-subject');
  const selectedArea    = document.getElementById('selectedSubjectsArea');
  const selectedList    = document.getElementById('selectedSubjectsList');
  const selectedDisplay = document.getElementById('selectedSubjectsDisplay');
  const selectedInput   = document.getElementById('selectedSubjectsInput');
  const proceedBtn      = document.getElementById('proceedToContact');

  selectButtons.forEach(btn => {
    btn.addEventListener('click', function () {
      const subject = this.dataset.subject;

      if (selectedSubjects.includes(subject)) {
        selectedSubjects = selectedSubjects.filter(s => s !== subject);
        this.classList.remove('selected');
        this.textContent = 'Select Subject';
      } else {
        selectedSubjects.push(subject);
        this.classList.add('selected');
        this.textContent = '✓ Selected';
      }

      updateSelectedDisplay();
    });
  });

  function updateSelectedDisplay() {
    if (selectedSubjects.length > 0) {
      if (selectedArea) selectedArea.style.display = 'block';

      if (selectedList) {
        selectedList.innerHTML = selectedSubjects.map(s =>
          `<span class="selected-badge">${s}
            <button type="button" onclick="removeSubject('${s}')" title="Remove ${s}">×</button>
          </span>`
        ).join('');
      }

      if (selectedDisplay) {
        selectedDisplay.innerHTML = selectedSubjects.map(s =>
          `<span class="selected-badge">${s}</span>`
        ).join('');
      }

      if (selectedInput) selectedInput.value = selectedSubjects.join(', ');
    } else {
      if (selectedArea) selectedArea.style.display = 'none';
      if (selectedDisplay) selectedDisplay.innerHTML = '<span class="text-muted">Please select subjects above first</span>';
      if (selectedInput) selectedInput.value = '';
    }
  }

  window.removeSubject = function (subject) {
    selectedSubjects = selectedSubjects.filter(s => s !== subject);
    selectButtons.forEach(btn => {
      if (btn.dataset.subject === subject) {
        btn.classList.remove('selected');
        btn.textContent = 'Select Subject';
      }
    });
    updateSelectedDisplay();
  };

  if (proceedBtn) {
    proceedBtn.addEventListener('click', () => {
      document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
    });
  }

  /* ── Inquiry Form Submission ───────────────────────────── */
  const inquiryForm = document.getElementById('inquiryForm');

  if (inquiryForm) {
    inquiryForm.addEventListener('submit', function (e) {
      e.preventDefault();

      const name  = document.getElementById('studentName').value.trim();
      const email = document.getElementById('studentEmail').value.trim();
      const phone = document.getElementById('studentPhone').value.trim();

      if (!name || !email || !phone) {
        showToast('Please fill in all required fields.', 'error');
        return;
      }

      const formData = {
        id: '',
        studentName:     name,
        studentEmail:    email,
        studentPhone:    phone,
        message:         (document.getElementById('message') ? document.getElementById('message').value.trim() : ''),
        timestamp:       new Date().toISOString(),
        status:          'pending'
      };

      // Save to localStorage
      const inquiries = JSON.parse(localStorage.getItem('skylift_inquiries') || '[]');
      formData.id = 'INQ' + String(inquiries.length + 1).padStart(4, '0');
      inquiries.push(formData);
      localStorage.setItem('skylift_inquiries', JSON.stringify(inquiries));

      // Show success UI
      showSubmitSuccess(formData.id);

      // Reset form
      inquiryForm.reset();
    });
  }

  function showSubmitSuccess(refId) {
    const form = document.getElementById('inquiryForm');
    form.style.display = 'none';

    const successDiv = document.createElement('div');
    successDiv.style.cssText = 'text-align:center;padding:2.5rem 1rem;';
    successDiv.innerHTML = `
      <div style="font-size:4rem;margin-bottom:1rem;">🎉</div>
      <h3 style="font-size:1.5rem;color:var(--dark);margin-bottom:.5rem;">Inquiry Submitted!</h3>
      <p style="color:var(--gray-500);margin-bottom:1rem;">Your reference number: <strong style="color:var(--primary)">${refId}</strong></p>
      <p style="color:var(--gray-500);font-size:.9rem;margin-bottom:2rem;">Our admin will review your application and create your student account within <strong>24 hours</strong>. You'll receive your login credentials via SMS/Email.</p>
      <button class="btn-green" onclick="location.reload()">Submit Another Inquiry</button>
    `;
    form.parentNode.appendChild(successDiv);
  }

  /* ── Scroll-reveal animation ───────────────────────────── */
  // Only animate elements that are NOT already in the viewport on load
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.feature-card, .testimonial-card, .stat-box').forEach(el => {
    el.classList.add('reveal-on-scroll');
    revealObserver.observe(el);
  });

  // Subject cards get a simpler staggered fade-in on page load (no IntersectionObserver)
  document.querySelectorAll('.subject-card').forEach((el, i) => {
    el.style.animation = `pageIn .4s ease ${i * 0.06}s both`;
  });

});
