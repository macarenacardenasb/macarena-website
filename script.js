/* Builds the page from artworks.js. You shouldn't need to edit this file. */

(function () {
  const $ = (id) => document.getElementById(id);

  // ---------- Fill in site text ----------
  document.title = SITE.artistName;
  $("logo").textContent = SITE.artistName;
  $("intro-name").textContent = SITE.artistName;
  $("intro-tagline").textContent = SITE.tagline;
  $("footer-name").textContent = "© " + SITE.artistName;
  $("year").textContent = new Date().getFullYear();
  $("about-photo").src = SITE.aboutPhoto;
  $("about-text").innerHTML = SITE.about.map((p) => `<p>${escapeHtml(p)}</p>`).join("");

  // ---------- Contact links ----------
  function contactLinks(artwork) {
    const links = [];
    const msg = artwork
      ? `Hi! I'm interested in "${artwork.title}" (${artwork.size}). Is it still available?`
      : `Hi! I'd like to ask about your work.`;

    if (SITE.whatsapp) {
      links.push({ label: "WhatsApp", href: `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(msg)}` });
    }
    if (SITE.email) {
      const subject = artwork ? `Inquiry: ${artwork.title}` : "Inquiry";
      links.push({ label: "Email", href: `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}` });
    }
    if (SITE.instagram) {
      links.push({ label: "Instagram", href: `https://ig.me/m/${SITE.instagram}` });
    }
    return links;
  }

  function renderButtons(container, artwork) {
    container.innerHTML = contactLinks(artwork)
      .map((l, i) => `<a class="btn${i === 0 ? " primary" : ""}" href="${l.href}" target="_blank" rel="noopener">${l.label}</a>`)
      .join("");
  }

  renderButtons($("contact-buttons"), null);

  // ---------- Galleries ----------
  function priceText(a) {
    if (a.status === "sold") return "Sold";
    return SITE.showPrices && a.price ? a.price : "Price on request";
  }

  function renderGallery(container, items) {
    if (!items.length) {
      container.innerHTML = `<p class="empty">Nothing here right now. New work coming soon.</p>`;
      return;
    }
    container.innerHTML = "";
    items.forEach((a) => {
      const card = document.createElement("figure");
      card.className = "card" + (a.status === "sold" ? " sold" : "");
      card.innerHTML = `
        <img src="${a.image}" alt="${escapeHtml(a.title)}" loading="lazy">
        <figcaption class="card-info">
          <div>
            <div class="card-title">${escapeHtml(a.title)}</div>
            <div class="card-meta">${escapeHtml([a.medium, a.size].filter(Boolean).join(" · "))}</div>
          </div>
          <div class="card-price">${escapeHtml(priceText(a))}</div>
        </figcaption>`;
      card.addEventListener("click", () => openLightbox(a));
      container.appendChild(card);
    });
  }

  renderGallery($("gallery-available"), ARTWORKS.filter((a) => a.status !== "sold"));
  renderGallery($("gallery-archive"), ARTWORKS.filter((a) => a.status === "sold"));

  // ---------- Detail view ----------
  const lb = $("lightbox");

  function openLightbox(a) {
    $("lb-image").src = a.image;
    $("lb-image").alt = a.title;
    $("lb-title").textContent = a.title;
    $("lb-details").textContent = [a.medium, a.size, a.year].filter(Boolean).join(" · ");
    $("lb-price").textContent = priceText(a);
    if (a.status === "sold") {
      $("lb-buttons").innerHTML = `<p style="margin:0">This piece has been sold. Ask about similar work or commissions:</p>`;
      const wrap = document.createElement("div");
      wrap.className = "contact-buttons";
      wrap.style.marginTop = "14px";
      renderButtons(wrap, null);
      $("lb-buttons").appendChild(wrap);
    } else {
      renderButtons($("lb-buttons"), a);
    }
    lb.classList.add("open");
    lb.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lb.classList.remove("open");
    lb.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  document.querySelector(".lightbox-close").addEventListener("click", closeLightbox);
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLightbox(); });

  // ---------- Mobile menu ----------
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("open")));

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
})();
