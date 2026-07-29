/**
 * ESSENT — script.js
 * -----------------------------------------------------------------------
 * 이 파일은 아래 4가지 역할만 담당합니다.
 * 1) 헤더 스크롤 상태 전환 (투명 → 반투명 배경)
 * 2) 모바일 내비게이션 토글
 * 3) 스크롤 리빌(reveal) 애니메이션 — IntersectionObserver 기반
 * 4) 스크롤 진행률에 따른 시그니처 라인(호흡선) 채우기
 *
 * 원칙: 화려한 이펙트 라이브러리 없이, 가볍고 예측 가능한 순수 JS로 구성합니다.
 * prefers-reduced-motion 사용자에게는 모든 스크롤 애니메이션을 즉시 표시합니다.
 * -----------------------------------------------------------------------
 */

(() => {
  'use strict';

  /* 사용자가 모션 최소화를 선호하는지 확인 (접근성) */
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  /* =========================================================
     1) 헤더 스크롤 상태
     스크롤이 일정 지점을 넘으면 header[data-state]를 'scrolled'로 전환하여
     반투명 배경 + 블러 효과가 CSS에서 자동으로 적용되게 한다.
  ========================================================== */
  const header = document.getElementById('siteHeader');
  const SCROLL_THRESHOLD = 24; // px

  function updateHeaderState() {
    if (!header) return;
    const scrolled = window.scrollY > SCROLL_THRESHOLD;
    header.dataset.state = scrolled ? 'scrolled' : 'top';
  }

  /* =========================================================
     2) 모바일 내비게이션 토글
  ========================================================== */
  const menuBtn = document.getElementById('menuBtn');
  const mobileNav = document.getElementById('mobileNav');

  function setMobileNavOpen(isOpen) {
    if (!menuBtn || !mobileNav) return;
    mobileNav.dataset.open = String(isOpen);
    menuBtn.setAttribute('aria-expanded', String(isOpen));
    menuBtn.setAttribute('aria-label', isOpen ? '메뉴 닫기' : '메뉴 열기');
    // 메뉴가 열려있는 동안 배경 스크롤 방지
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', () => {
      const isOpen = mobileNav.dataset.open === 'true';
      setMobileNavOpen(!isOpen);
    });

    // 모바일 메뉴 안의 링크를 클릭하면 자동으로 메뉴를 닫는다
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMobileNavOpen(false));
    });

    // ESC 키로 모바일 메뉴 닫기 (접근성)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileNav.dataset.open === 'true') {
        setMobileNavOpen(false);
        menuBtn.focus();
      }
    });
  }

  /* =========================================================
     3) 스크롤 리빌 애니메이션
     .reveal 클래스를 가진 요소가 뷰포트에 들어오면 .is-visible을 부여.
     같은 섹션(container) 안에서는 순서대로 살짝씩 딜레이를 주어
     "숨을 들이쉬듯" 순차적으로 나타나게 한다.
  ========================================================== */
  function initScrollReveal() {
    const revealEls = document.querySelectorAll('.reveal');

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      // 모션을 원치 않거나 IntersectionObserver 미지원 브라우저는 즉시 노출
      revealEls.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    // 같은 섹션 내 reveal 요소들에 순차 딜레이(stagger) 부여
    const sections = document.querySelectorAll('.section, .hero');
    sections.forEach((section) => {
      const items = section.querySelectorAll('.reveal');
      items.forEach((el, index) => {
        el.style.setProperty('--delay', `${Math.min(index * 0.08, 0.4)}s`);
      });
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target); // 한 번만 실행 — 스크롤을 되돌려도 재실행하지 않음
          }
        });
      },
      {
        threshold: 0.15,
        rootMargin: '0px 0px -8% 0px',
      }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  /* =========================================================
     4) 스크롤 진행률 → 시그니처 호흡선 채우기
     화면 우측에 고정된 얇은 선의 stroke-dashoffset을
     현재 스크롤 위치 비율에 맞춰 실시간으로 갱신한다.
  ========================================================== */
  const scrollFill = document.getElementById('scrollFill');
  const FILL_LENGTH = 400; // style.css의 stroke-dasharray 값과 일치

  function updateScrollSignature() {
    if (!scrollFill) return;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? scrollTop / docHeight : 0;
    const offset = FILL_LENGTH - FILL_LENGTH * Math.min(Math.max(progress, 0), 1);
    scrollFill.style.strokeDashoffset = String(offset);
  }

  /* =========================================================
     스크롤 이벤트 통합 처리 (rAF로 스로틀링하여 성능 확보)
  ========================================================== */
  let ticking = false;
  function onScroll() {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        updateHeaderState();
        updateScrollSignature();
        ticking = false;
      });
      ticking = true;
    }
  }

  /* =========================================================
     푸터 연도 자동 갱신
  ========================================================== */
  function setFooterYear() {
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  /* =========================================================
     초기화
  ========================================================== */
  function init() {
    updateHeaderState();
    updateScrollSignature();
    initScrollReveal();
    setFooterYear();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateScrollSignature);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
