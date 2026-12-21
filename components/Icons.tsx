export function IconHome() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="ico">
      <path
        d="M4.5 11.2 12 4.5l7.5 6.7V20a.8.8 0 0 1-.8.8h-4.4v-5.6H9.7V20.8H5.3a.8.8 0 0 1-.8-.8v-8.8Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export function IconCoach() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="ico">
      <path
        d="M6 16.5 4.2 20 8 18.2A8 8 0 1 0 6 16.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconPractice() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="ico">
      <path
        d="M7 4.5h7.2L19 9.2V19.5a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M14 4.8V9h4.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function IconLibrary() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="ico">
      <path
        d="M5 18.5V6.2h4.6c1.3 0 2.4 1 2.4 2.3v10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M19 18.5V6.2h-4.6c-1.3 0-2.4 1-2.4 2.3v10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M4 18.5h16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconBookmark({ filled }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-3.4L6 20V5.5a1 1 0 0 1 1-1Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconYou() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="ico">
      <circle cx="12" cy="8.2" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M5.6 19.2c1.2-2.8 3.4-4.2 6.4-4.2s5.2 1.4 6.4 4.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
