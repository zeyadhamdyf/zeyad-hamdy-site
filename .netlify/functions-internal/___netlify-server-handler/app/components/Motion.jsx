'use client';
import { useEffect } from 'react';

export default function Motion() {
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    // never hide cards inside the testimonials carousel: they are clipped and
    // translated, so they would stay invisible until the observer caught up
    const els = Array.from(document.querySelectorAll('section, .card, .kids-card, .hero-card, .stat'))
      .filter((el) => !el.dataset.reveal && !el.closest('.carousel') && !el.classList.contains('tst'));
    els.forEach((el) => {
      el.dataset.reveal = '1';
      el.classList.add('reveal');
    });

    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
    );

    els.forEach((el) => io.observe(el));

    // safety net: anything already on screen must never stay invisible
    const guard = setTimeout(() => {
      els.forEach((el) => {
        if (el.classList.contains('is-visible')) return;
        const r = el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight && r.width > 0) el.classList.add('is-visible');
      });
    }, 2500);

    return () => { clearTimeout(guard); io.disconnect(); };
  }, []);

  return null;
}
