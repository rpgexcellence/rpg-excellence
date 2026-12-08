"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import styles from "./storefront.module.css";

const auditSlug = "decoding-iso-19011-2026";
const environmentalSlug = "decoding-iso-14001-2026";
const oldQualityAnchors = ["global-iso-9001-guide", "clause-guides", "quality-improvement"];
const money = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

function Cover({ book, eager = false }) {
  if (book.slug === environmentalSlug) return (
    <div className={`${styles.cover} ${styles["env-cover"]}`} style={{ "--env-photo": `url("${book.image}")` }} aria-hidden="true">
      <div><span className={styles["env-line"]}>Decoding</span><span className={styles["env-line"]}>ISO 14001:2026</span><small>Environmental<br />Management</small></div>
      <b>RPG EXCELLENCE</b>
    </div>
  );
  if (book.image) return <img className={styles.cover} src={book.image} alt="" loading={eager ? "eager" : "lazy"} />;
  return <div className={`${styles.cover} ${styles.coverFallback}`} aria-hidden="true">{book.title}</div>;
}

function PublicationCarousel({ books, productPath }) {
  const stripId = useId();
  const strip = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const element = strip.current;
    const syncEdges = () => {
      const start = element.scrollLeft <= 1;
      const end = element.scrollWidth - element.clientWidth - element.scrollLeft <= 1;
      setEdges(previous => previous.start === start && previous.end === end ? previous : { start, end });
    };

    const observer = new ResizeObserver(syncEdges);
    observer.observe(element);
    element.addEventListener("scroll", syncEdges, { passive: true });
    syncEdges();
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", syncEdges);
    };
  }, [books.length]);

  function move(direction) {
    const element = strip.current;
    const gap = Number.parseFloat(getComputedStyle(element).columnGap);
    element.scrollBy({
      left: direction * (element.firstElementChild.offsetWidth + gap),
      behavior: "auto",
    });
  }

  return <div className={styles["shelf-carousel"]} role="region" aria-roledescription="carousel" aria-label="Publication covers">
    <button className={`${styles["shelf-arrow"]} ${styles["shelf-prev"]}`} type="button" aria-label="Previous publication"
      aria-controls={stripId} disabled={edges.start} onClick={() => move(-1)}>
      <span aria-hidden="true">‹</span>
    </button>
    <div className={styles["book-row"]} id={stripId} ref={strip}>
      {books.map((book, index) => <Link className={`${styles["book-object"]} ${book.landscape ? styles["shelf-landscape"] : ""}`}
        href={productPath(book.slug)} aria-label={book.title} key={book.slug} prefetch={false}>
        <Cover book={book} eager={index < 4} />
      </Link>)}
    </div>
    <button className={`${styles["shelf-arrow"]} ${styles["shelf-next"]}`} type="button" aria-label="Next publication"
      aria-controls={stripId} disabled={edges.end} onClick={() => move(1)}>
      <span aria-hidden="true">›</span>
    </button>
  </div>;
}

export default function Storefront({ locale, products, standards, featured }) {
  const [filter, setFilter] = useState("featured");
  const [basket, setBasket] = useState([]);
  const [modal, setModal] = useState(null);
  const dialog = useRef(null);
  const standard = standards.find(item => item.id === filter);
  const productPath = slug => `/${locale}/publications/${slug}`;
  const browse = (value) => {
    setFilter(value);
    window.history.replaceState(window.history.state, "", value === "all" ? "#catalogue" : `#${value}`);
  };

  useEffect(() => {
    function applyHash() {
      const hash = window.location.hash.slice(1);
      if (!hash) { setFilter("featured"); return; }
      if (hash === "catalogue") { setFilter("all"); return; }
      const match = standards.find(item => item.id === hash || item.previousAnchor === hash);
      if (match) setFilter(match.id);
      else if (oldQualityAnchors.includes(hash)) setFilter("iso-9001");
    }
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [standards]);

  useEffect(() => {
    if (modal && !dialog.current.open) dialog.current.showModal();
  }, [modal]);

  const counts = Object.fromEntries(standards.map(item => [item.id, products.filter(book => book.standard === item.id).length]));
  const displayOrder = [
    ...featured.map(slug => products.find(book => book.slug === slug)),
    ...products.filter(book => !featured.includes(book.slug)),
  ];
  const shelfBooks = [
    ...featured.map(slug => products.find(book => book.slug === slug)),
    products.find(book => book.slug === auditSlug),
    ...products.filter(book => !featured.includes(book.slug) && book.slug !== auditSlug),
  ].filter(Boolean);
  const selectedBooks = basket.map(slug => products.find(book => book.slug === slug));
  const add = slug => {
    if (basket.includes(slug)) setModal("basket");
    else setBasket(current => current.includes(slug) ? current : [...current, slug]);
  };
  const isVisible = book => filter === "all" || (filter === "featured" ? featured.includes(book.slug) : book.standard === filter);
  const toolLinks = standard ? [
    ...(standard.tools ?? []).map(([label, name]) => [label, `/portal?standard=${encodeURIComponent(name)}#new-assessment`]),
    ...(standard.toolLinks ?? []),
  ] : [];

  return <main className={styles.storefront}>
    <section className={styles.hero} aria-labelledby="publications-title">
      <div className={styles.wrap}>
        <div className={styles["hero-copy"]}>
          <p className={styles.kicker}>RPG Excellence Publications</p>
          <h1 id="publications-title">Practical guides for implementation, auditing and business improvement</h1>
          <p>Find practitioner guides, worked examples and tools for managing teams and applying ISO standards in your organisation.</p>
          <div className={styles.actions}>
            <a className={styles.primary} href="#catalogue" onClick={() => setFilter("all")}>Browse all publications</a>
            <a className={styles.outline} href="#iso-9001" onClick={() => setFilter("iso-9001")}>Explore guidance &amp; tools</a>
          </div>
        </div>
        <div className={styles.shelf}>
          <div className={styles["shelf-scene"]} aria-hidden="true" />
          <PublicationCarousel books={shelfBooks} productPath={productPath} />
        </div>
      </div>
    </section>
    <div className={styles.benefits}>
      <div className={styles.wrap}><span>Digital PDF publications</span><span>Editable tools on selected titles</span><span>Printable workshop materials</span></div>
    </div>
    <div className={`${styles.catalogue} ${styles.wrap}`} id="catalogue">
      <aside className={styles.filters}>
        <h2 id="browse-by-standard">Browse by topic</h2>
        <nav className={styles["filter-body"]} aria-labelledby="browse-by-standard">
          <button className={styles.filter} type="button" aria-pressed={filter === "all"} onClick={() => browse("all")}><span>All publications</span><small>{products.length}</small></button>
          {standards.map(item => <button key={item.id} className={styles.filter} type="button" aria-pressed={filter === item.id} onClick={() => browse(item.id)}>
            <span>{item.name}</span>{counts[item.id] > 0 && <small>{counts[item.id]}</small>}
          </button>)}
        </nav>
      </aside>
      <section aria-labelledby="publications-results">
        {standards.flatMap(item => [item.id, item.previousAnchor].filter(Boolean)).concat(oldQualityAnchors).map(id =>
          <span key={id} className={styles.legacy} id={id} aria-hidden="true" />,
        )}
        <div className={styles["content-head"]}>
          <h2 id="publications-results">{standard ? (counts[standard.id] ? standard.name : `${standard.name} resources`) : filter === "all" ? "All publications" : "Featured publications"}</h2>
          <div className={styles.toolbar}>
            {filter !== "all" && <button className={styles["text-button"]} type="button" onClick={() => browse("all")}>View all publications</button>}
            <button className={styles["basket-button"]} type="button" onClick={() => setModal("basket")}>Basket <span aria-live="polite">{basket.length}</span></button>
          </div>
        </div>
        {standard && <div className={styles["resource-box"]}>
          <h3>Guidance and tools</h3>
          {[...standard.guidance, ...toolLinks].map(([label, href]) =>
            <Link key={href} href={href.startsWith("/portal") ? href : `/${locale}${href}`}>{label}</Link>,
          )}
        </div>}
        <div className={styles["product-grid"]}>
          {displayOrder.map(book => <article key={book.slug} className={styles.card} hidden={!isVisible(book)}>
            <div className={`${styles["card-art"]} ${book.landscape ? styles.landscape : ""}`}><Cover book={book} /></div>
            <div className={styles["card-copy"]}>
              <h3>{book.title}</h3>
              <p>{book.desc}</p>
              <div className={styles["card-meta"]}>{book.pages} pages · {book.format}</div>
              <div className={styles["card-price"]}>{book.fromPrice ? "From " : ""}{money.format(book.amount / 100)}</div>
              <div className={styles.actions}>
                {book.fromPrice ? <Link className={styles.primary} href={productPath(book.slug) + "#choose-edition"}>Choose edition</Link> : <button className={styles.primary} type="button" onClick={() => add(book.slug)}>{basket.includes(book.slug) ? "In basket" : "Add to basket"}</button>}
                <button className={styles["soft-button"]} type="button" onClick={() => setModal(book)}>Preview</button>
                <Link className={styles["text-button"]} href={productPath(book.slug)}>View &amp; purchase</Link>
              </div>
            </div>
          </article>)}
        </div>
      </section>
    </div>
    <dialog ref={dialog} className={styles.modal} aria-labelledby="publication-dialog-title" onClose={() => setModal(null)}>
      {modal && <><div className={styles["dialog-head"]}>
        <h2 id="publication-dialog-title">{modal === "basket" ? "Publication basket" : modal.title}</h2>
        <form method="dialog"><button className={styles["soft-button"]}>Close</button></form>
      </div>
      {modal === "basket" ? <>
        <p>Open each publication to complete its purchase.</p>
        {selectedBooks.length ? <>
          {selectedBooks.map(book => <div className={styles["basket-row"]} key={book.slug}>
            <span>{book.title}</span><strong>{money.format(book.amount / 100)}</strong>
            <Link href={productPath(book.slug)}>View &amp; purchase</Link>
            <button type="button" className={styles["soft-button"]} onClick={() => setBasket(current => current.filter(slug => slug !== book.slug))}>Remove<span className={styles["sr-only"]}> {book.title}</span></button>
          </div>)}
          <p className={styles.total}>Total {money.format(selectedBooks.reduce((sum, book) => sum + book.amount, 0) / 100)}</p>
        </> : <p>Your basket is empty.</p>}
      </> : <div className={styles.detail}>
        <Cover book={modal} eager />
        <div><p>{modal.desc}</p><p>{modal.pages} pages · {modal.format}</p><p><strong>{modal.fromPrice ? "From " : ""}{money.format(modal.amount / 100)}</strong></p>
          <Link className={styles.primary} href={productPath(modal.slug)}>View &amp; purchase</Link>
        </div>
      </div>}</>}
    </dialog>
  </main>;
}
