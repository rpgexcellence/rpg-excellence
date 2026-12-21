"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { BASKET_STORAGE_KEY, emptyBasket, restoreBasket, addBasketItem, removeBasketItems, reminderDue } from "../lib/publication-basket-state.mjs";
import styles from "./PublicationBasket.module.css";

const BasketContext = createContext(null);
const money = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
export const usePublicationBasket = () => useContext(BasketContext);

function BasketIcon({ size = 22 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h18l-2 12H5L3 8Z"/><path d="m8 8 4-5 4 5M9 12v4m6-4v4"/></svg>;
}
export function HeaderBasket() {
  const basket = usePublicationBasket();
  if (!basket) return null;
  return <button type="button" className={styles.headerButton} aria-label={`Open publication basket, ${basket.slugs.length} items`} onClick={basket.open} disabled={!basket.ready} aria-haspopup="dialog">
    <BasketIcon/><span className={styles.headerLabel}>Basket</span><span className={styles.count} aria-live="polite">{basket.slugs.length}</span>
  </button>;
}

export function PublicationBasketProvider({ locale, products, children }) {
  const path = usePathname();
  const [state, setState] = useState(emptyBasket);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [addedTitle, setAddedTitle] = useState("");
  const current = useRef(state);
  const busyRef = useRef(false);
  const dialog = useRef(null);
  const validSlugs = products.map(product => product.slug);
  const selected = state.slugs.map(slug => products.find(product => product.slug === slug)).filter(Boolean);
  const subtotal = selected.reduce((sum, product) => sum + product.amount, 0);
  const browsePath = `/${locale}/publications`;
  function commit(next) {
    current.current = next;
    setState(next);
    try { sessionStorage.setItem(BASKET_STORAGE_KEY, JSON.stringify(next)); } catch {}
  }
  useEffect(() => {
    let saved = emptyBasket();
    try { saved = restoreBasket(sessionStorage.getItem(BASKET_STORAGE_KEY), validSlugs); } catch {}
    commit(saved);
    setReady(true);
  }, []); // restore once per public locale layout
  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("basket") === "open") {
      setMode("basket");
      if (url.searchParams.get("checkout") === "cancelled") setNotice("Checkout was cancelled. Your publications are still in your basket.");
      url.searchParams.delete("basket");
      url.searchParams.delete("checkout");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
  }, [ready, path]);
  useEffect(() => {
    if (!ready || !path?.startsWith(browsePath + "/") || path.endsWith("/basket-success")) return;
    const sessionId = new URL(window.location.href).searchParams.get("session_id");
    if (!sessionId || !/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId) || !current.current.slugs.length) return;
    const controller = new AbortController();
    fetch("/api/publications/basket/checkout?session_id=" + encodeURIComponent(sessionId), { cache: "no-store", signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(result => { if (!controller.signal.aborted && Array.isArray(result?.slugs)) commit(removeBasketItems(current.current, result.slugs)); })
      .catch(() => {});
    return () => controller.abort();
  }, [ready, path, browsePath]);
  useEffect(() => {
    if (!mode || !dialog.current || dialog.current.open) return;
    dialog.current.showModal();
  }, [mode]);
  useEffect(() => {
    if (!ready || !state.slugs.length || state.reminded || busy || mode || path?.endsWith("/publications/basket-success")) return;
    const check = () => {
      if (new URL(window.location.href).searchParams.has("session_id")) return;
      if (document.visibilityState !== "visible" || document.querySelector("dialog[open]") || !reminderDue(current.current)) return;
      commit({ ...current.current, reminded: true });
      setNotice("");
      setMode("reminder");
    };
    const interval = window.setInterval(check, 1000);
    check();
    return () => window.clearInterval(interval);
  }, [ready, state, busy, mode, path]);
  useEffect(() => {
    const reset = event => { if (event.persisted) { busyRef.current = false; setBusy(false); } };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  function open() { setNotice(""); setMode("basket"); }
  function add(slug) {
    const product = products.find(item => item.slug === slug);
    if (!product) return;
    if (current.current.slugs.includes(slug)) { open(); return; }
    commit(addBasketItem(current.current, slug));
    setAddedTitle(product.title);
    setNotice("");
    setMode("added");
  }
  function remove(slug) { commit(removeBasketItems(current.current, [slug])); setNotice(""); }
  function clearPurchased(slugs) { commit(removeBasketItems(current.current, slugs)); }
  function close() { dialog.current?.close(); setMode(null); }
  async function checkout() {
    if (busyRef.current || !current.current.slugs.length) return;
    busyRef.current = true;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/publications/basket/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slugs: current.current.slugs, locale }) });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.assign("/portal/login?next=" + encodeURIComponent(browsePath + "?basket=open"));
        return;
      }
      if (!response.ok || !result.url) throw new Error(result.error || "Unable to open checkout. Please try again.");
      window.location.assign(result.url);
    } catch (error) {
      setNotice(error.message || "Unable to open checkout. Please try again.");
      busyRef.current = false;
      setBusy(false);
    }
  }
  return <BasketContext.Provider value={{ slugs: state.slugs, open, add, clearPurchased, ready }}>
    {children}
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="rpg-basket-title" onClose={() => setMode(null)}>
      {mode && <>
        <div className={styles.heading}>
          <div className={styles.symbol}><BasketIcon size={26}/></div>
          <div className={styles.headingCopy}><span className={styles.eyebrow}>RPG Excellence Publications</span><h2 id="rpg-basket-title">{mode === "added" ? "Added to your basket" : mode === "reminder" ? "Still interested?" : "Your basket"}</h2></div>
          <button type="button" className={styles.close} aria-label="Close basket" onClick={close}>×</button>
        </div>
        <div className={styles.body}>
          {mode === "added" && <p className={styles.confirmation} role="status"><span aria-hidden="true">✓</span> {addedTitle} has been added.</p>}
          {mode === "reminder" && <p className={styles.intro}>You have publications waiting in your basket. Complete your purchase when you’re ready, or keep browsing.</p>}
          {selected.length ? <>
            <div className={styles.items} aria-label="Publications in your basket">
              {selected.map(book => <div className={styles.item} key={book.slug}>
                {book.image ? <img src={book.image} alt="" className={styles.cover}/> : <div className={styles.fallback}><BasketIcon size={22}/></div>}
                <div className={styles.itemDetails}><Link href={browsePath + "/" + book.slug} onClick={close}>{book.title}</Link><small>{book.format}</small><button type="button" className={styles.remove} aria-label={"Remove " + book.title} disabled={busy} onClick={() => remove(book.slug)}>Remove</button></div>
                <strong>{money.format(book.amount / 100)}</strong>
              </div>)}
            </div>
            <div className={styles.total}><span>Subtotal <small>· {selected.length} {selected.length === 1 ? "publication" : "publications"}</small></span><strong>{money.format(subtotal / 100)}</strong></div>
            {notice && <p role="alert" className={styles.notice}>{notice}</p>}
            <button type="button" className={styles.checkout} disabled={busy} onClick={checkout}>{busy ? "Opening secure checkout…" : "Proceed to secure checkout"} {!busy && <span aria-hidden="true">→</span>}</button>
            <p className={styles.security}>Sign in or create an account if needed to access your purchased files. Payment securely processed by Stripe.</p>
          </> : <p className={styles.intro}>Your basket is empty. Explore our practical guides and digital publications.</p>}
          {selected.length && path === browsePath ? <button type="button" className={styles.continue} onClick={close}>Continue shopping</button> : <Link href={browsePath + "#catalogue"} className={styles.continue} onClick={close}>{selected.length ? "Continue shopping" : "Browse publications"}</Link>}
        </div>
      </>}
    </dialog>
  </BasketContext.Provider>;
}

export function ClearPurchasedBasketItems({ slugs }) {
  const basket = usePublicationBasket();
  const cleared = useRef(false);
  useEffect(() => {
    if (basket?.ready && !cleared.current) {
      cleared.current = true;
      basket.clearPurchased(slugs);
    }
  }, [basket, slugs]);
  return null;
}
