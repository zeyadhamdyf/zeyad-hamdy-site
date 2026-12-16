'use client';
import { useState } from 'react';
import ThemeToggle from './ThemeToggle';

export default function SiteHeader({ name, nameEn }) {
  const [open, setOpen] = useState(false);
  const links = [
    ['/#courses', 'الكورسات'],
    ['/#about', 'عني'],
    ['/#why', 'ليه معايا'],
    ['/#faq', 'أسئلة شائعة'],
    ['/#contact', 'تواصل'],
  ];
  return (
    <header className="site-head">
      <div className="wrap">
        <div className="head-in">
          <a href="/" className="brand">
            <img className="brand-logo" src="/logo.svg" alt="" width="36" height="36" />
            <span className="brand-name">Eng/Zeyad Hamdy</span>
          </a>
          <nav className="nav">
            {links.map(([href, label]) => (
              <a key={href} href={href}>{label}</a>
            ))}
          </nav>
          <div className="head-cta">
            <ThemeToggle />
            <a className="btn btn-gold btn-sm" href="/register">احجز مكانك</a>
            <button className="menu-btn" aria-label="القائمة" onClick={() => setOpen(!open)}>
              {open ? '×' : '☰'}
            </button>
          </div>
        </div>
        <div className={'mobile-nav' + (open ? ' open' : '')}>
          {links.map(([href, label]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
          ))}
          <a href="/register" onClick={() => setOpen(false)}>احجز مكانك</a>
        </div>
      </div>
    </header>
  );
}
