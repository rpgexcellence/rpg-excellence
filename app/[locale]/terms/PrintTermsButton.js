"use client";

import styles from "../../../components/LegalPolicy.module.css";

export default function PrintTermsButton() {
  return (
    <button type="button" className={styles.secondary} onClick={() => window.print()}>
      Print or save as PDF
    </button>
  );
}
