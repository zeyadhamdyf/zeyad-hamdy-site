'use client';
import { useState } from 'react';

const ICONS = {
  whatsapp: {
    color: '#25d366',
    path: 'M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.05-.52-.1-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.87 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.34M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.89-9.89 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.89-9.88 9.89m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.49-8.42',
  },
  facebook: {
    color: '#1877f2',
    path: 'M24 12.07C24 5.44 18.63.07 12 .07S0 5.44 0 12.07c0 5.99 4.39 10.95 10.13 11.85v-8.38H7.08v-3.47h3.05V9.43c0-3.01 1.79-4.67 4.53-4.67 1.31 0 2.69.24 2.69.24v2.95h-1.51c-1.49 0-1.96.93-1.96 1.87v2.25h3.33l-.53 3.47h-2.8v8.38C19.61 23.03 24 18.06 24 12.07',
  },
  tiktok: {
    color: '#111418',
    path: 'M12.53.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07',
  },
  link: {
    color: '#2f7fe8',
    path: 'M10.59 13.41a1 1 0 0 1 0-1.41l3-3a1 1 0 1 1 1.41 1.41l-3 3a1 1 0 0 1-1.41 0M7.05 16.95a4 4 0 0 1 0-5.66l2.83-2.83a4 4 0 1 1 5.66 5.66l-1.42 1.41-1.41-1.41 1.41-1.42a2 2 0 1 0-2.83-2.83L8.46 12.7a2 2 0 0 0 0 2.83 1 1 0 1 1-1.41 1.42',
  },
  phone: {
    color: '#c1993f',
    path: 'M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.4 21 3 13.6 3 4.5a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2z',
  },
};

export default function FloatingLinks({ links = [] }) {
  const [open, setOpen] = useState(false);

  if (!links.length) return null;

  return (
    <div className="fab-root">
      {open ? <button className="fab-backdrop" aria-label="إغلاق" onClick={() => setOpen(false)} /> : null}

      <div className={'fab-stack' + (open ? ' open' : '')} role="menu" aria-hidden={!open}>
        {links.map((l) => {
          const icon = ICONS[l.icon] || ICONS.phone;
          const isGroup = l.key === 'grp';
          return (
            <a
              key={l.key}
              className={'fab-item' + (isGroup ? ' fab-item-group' : '')}
              href={l.href}
              target={l.href.indexOf('tel:') === 0 ? undefined : '_blank'}
              rel="noreferrer"
              role="menuitem"
              aria-label={l.label}
              title={l.label}
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
            >
              <span className="fab-circle" style={{ color: icon.color }}>
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <path fill="currentColor" d={icon.path} />
                </svg>
              </span>
              {isGroup ? <span className="fab-cap">جروب</span> : null}
            </a>
          );
        })}
      </div>

      <button
        className={'fab-btn' + (open ? ' open' : '')}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={open ? 'إغلاق الروابط' : 'روابط الأكاديمية'}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            d={open ? 'M6 6l12 12M18 6L6 18' : 'M10.6 13.4a4 4 0 0 0 5.66 0l2.83-2.83a4 4 0 0 0-5.66-5.66l-1.41 1.41M13.4 10.6a4 4 0 0 0-5.66 0l-2.83 2.83a4 4 0 0 0 5.66 5.66l1.41-1.41'}
          />
        </svg>
      </button>

      <style jsx>{`
        .fab-root { position: fixed; inset-inline-start: 16px; bottom: 16px; z-index: 70; display: flex; flex-direction: column; align-items: center; gap: 10px; }
        .fab-backdrop { position: fixed; inset: 0; background: rgba(14, 27, 43, .16); border: 0; padding: 0; cursor: default; z-index: -1; }
        .fab-btn {
          width: 56px; height: 56px; border-radius: 50%; border: 0; cursor: pointer;
          display: grid; place-items: center; color: #241a05;
          background: linear-gradient(145deg, #f2dda8, #c1993f);
          box-shadow: 0 12px 28px rgba(193, 153, 63, .38), 0 3px 10px rgba(14, 27, 43, .16);
          transition: transform .2s ease, box-shadow .2s ease;
        }
        .fab-btn:hover { transform: translateY(-1px); }
        .fab-btn:active { transform: scale(.96); }
        .fab-stack {
          display: none; flex-direction: column; align-items: center; gap: 10px;
        }
        .fab-stack.open { display: flex; }
        .fab-item {
          display: flex; flex-direction: column; align-items: center; gap: 4px;
          text-decoration: none; width: 56px;
        }
        .fab-circle {
          width: 50px; height: 50px; border-radius: 50%; display: grid; place-items: center;
          background: #fff; border: 1px solid rgba(14, 27, 43, .08);
          box-shadow: 0 8px 20px rgba(14, 27, 43, .16);
          transition: transform .18s ease;
        }
        .fab-item:active .fab-circle { transform: scale(.94); }
        .fab-cap {
          font-size: 11px; font-weight: 800; line-height: 1; padding: 3px 8px; border-radius: 999px;
          background: #0f7a45; color: #fff; white-space: nowrap;
        }
        .fab-item-group .fab-circle { border-color: rgba(37, 211, 102, .45); }
        @media (prefers-reduced-motion: reduce) { .fab-btn, .fab-circle { transition: none; } }
      `}</style>
    </div>
  );
}
