"use client";

export default function CookiePreferencesButton({ className }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event("rpg-cookie-settings-open"))}>
      Manage cookie preferences
    </button>
  );
}
