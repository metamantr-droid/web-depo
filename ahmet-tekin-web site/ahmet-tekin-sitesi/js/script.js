"use strict";

/*
 * Formun mesajları gerçekten iletmesi için Formspree gibi bir servisten
 * alınan adresi buraya yazın. Boş kaldığında form yalnızca doğrulama yapar.
 */
const FORM_ENDPOINT = "";

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

/* ---------- Tema: sayfa çizilmeden önce uygulanır ---------- */
function readTheme() {
  try {
    return localStorage.getItem("tema");
  } catch {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem("tema", theme);
  } catch {
    /* Depolama kapalıysa tercih yalnızca bu sayfada geçerli olur. */
  }
}

document.documentElement.dataset.theme =
  readTheme() === "light" ? "light" : "dark";

function initTheme() {
  const button = document.querySelector(".theme-toggle");
  const root = document.documentElement;
  const updateLabel = () => {
    const next = root.dataset.theme === "dark" ? "Açık" : "Koyu";
    button.setAttribute("aria-label", `${next} temaya geç`);
    button.title = `${next} temaya geç`;
  };
  button.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    saveTheme(root.dataset.theme);
    updateLabel();
  });
  updateLabel();
}

/* ---------- Mobil menü ---------- */
function initMenu() {
  const button = document.querySelector(".menu-toggle");
  const menu = document.querySelector(".site-nav");
  const setOpen = (open) => {
    menu.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Menüyü kapat" : "Menüyü aç");
  };
  button.addEventListener("click", () =>
    setOpen(!menu.classList.contains("is-open")),
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("is-open")) {
      setOpen(false);
      button.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".site-header")) setOpen(false);
  });
}

/* ---------- Ana sayfa: uzmanlık-proje panosu ---------- */
function initPanel() {
  const panel = document.querySelector(".panel");
  if (!panel) return;

  const svg = panel.querySelector(".panel-wires");
  const areas = [...panel.querySelectorAll("[data-area]")];
  const projects = [...panel.querySelectorAll("[data-areas]")];
  const typed = panel.querySelector(".js-panel-typed");
  const full = panel.querySelector(".js-panel-full");
  const wires = [];
  let timer;

  areas.forEach((area) => {
    projects.forEach((project) => {
      if (!project.dataset.areas.split(" ").includes(area.dataset.area)) return;
      const path = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path",
      );
      path.setAttribute("pathLength", "1");
      svg.append(path);
      wires.push({ area, project, path });
    });
  });

  const draw = () => {
    const box = svg.getBoundingClientRect();
    wires.forEach(({ area, project, path }) => {
      const a = area.getBoundingClientRect();
      const p = project.getBoundingClientRect();
      const x1 = a.right - box.left;
      const x2 = p.left - box.left;
      const y1 = a.top + a.height / 2 - box.top;
      const y2 = p.top + p.height / 2 - box.top;
      const mid = (x1 + x2) / 2;
      path.setAttribute(
        "d",
        `M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`,
      );
    });
  };

  const type = (text) => {
    clearInterval(timer);
    full.textContent = text;
    if (reducedMotion) {
      typed.textContent = text;
      return;
    }
    let length = 0;
    timer = setInterval(() => {
      length += 1;
      typed.textContent = text.slice(0, length);
      if (length >= text.length) clearInterval(timer);
    }, 14);
  };

  const select = (area) => {
    if (area.getAttribute("aria-pressed") === "true") return;
    areas.forEach((item) =>
      item.setAttribute("aria-pressed", String(item === area)),
    );
    projects.forEach((item) => item.classList.remove("is-linked"));
    wires.forEach((wire) => {
      const on = wire.area === area;
      wire.path.classList.toggle("is-on", on);
      if (on) {
        wire.project.classList.add("is-linked");
        svg.append(wire.path); // Seçili bağlantı en üstte görünsün.
      }
    });
    type(area.dataset.text);
  };

  areas.forEach((area) => {
    area.addEventListener("click", () => select(area));
    area.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") select(area);
    });
  });

  new ResizeObserver(draw).observe(panel);
  draw();
  select(areas[1]);
}

/* ---------- Projelerim: uzmanlığa göre filtre ---------- */
function initFilters() {
  const buttons = [...document.querySelectorAll("[data-filter]")];
  if (!buttons.length) return;

  const cards = [...document.querySelectorAll(".project-card")];
  const count = document.querySelector(".filter-count");

  const apply = (filter) => {
    buttons.forEach((button) =>
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.filter === filter),
      ),
    );
    const visible = cards.filter(
      (card) =>
        filter === "hepsi" || card.dataset.areas.split(" ").includes(filter),
    );
    cards.forEach((card) => {
      card.hidden = !visible.includes(card);
      // Tek sayıda kart kaldığında ilki geniş gösterilir, boşluk oluşmaz.
      card.classList.toggle(
        "is-lead",
        visible.length % 2 === 1 && card === visible[0],
      );
    });
    count.textContent = `${visible.length} proje gösteriliyor`;
  };

  buttons.forEach((button) =>
    button.addEventListener("click", () => apply(button.dataset.filter)),
  );
  apply("hepsi");
}

/* ---------- İletişim formu ---------- */
const EMAIL_PATTERN =
  /^[a-z0-9_%+-]+(\.[a-z0-9_%+-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

const RULES = {
  ad: (value) => (value ? "" : "Adınızı ve soyadınızı yazın."),
  eposta: (value) => {
    if (!value) return "E-posta adresinizi yazın.";
    return EMAIL_PATTERN.test(value)
      ? ""
      : "Geçerli bir e-posta adresi yazın. Örnek: ad@site.com";
  },
  konu: (value) => (value ? "" : "Listeden bir konu seçin."),
  mesaj: (value) => (value ? "" : "Mesajınızı yazın."),
};

function initForm() {
  const form = document.querySelector(".contact-form");
  if (!form) return;

  const status = form.querySelector(".form-status");
  const submit = form.querySelector("[type=submit]");
  const names = Object.keys(RULES);

  // Proje kartından gelen ziyaretçi için konuyu hazır seç.
  const project = new URLSearchParams(location.search).get("proje");
  const subject = form.elements.konu;
  if ([...subject.options].some((option) => option.value === project)) {
    subject.value = project;
  }

  const validate = (name) => {
    const field = form.elements[name];
    const error = document.getElementById(`${name}-hata`);
    const message = RULES[name](field.value.trim());
    error.textContent = message;
    error.hidden = !message;
    field.setAttribute("aria-invalid", String(Boolean(message)));
    return !message;
  };

  const showStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("is-error", isError);
    status.hidden = false;
    status.focus();
  };

  names.forEach((name) => {
    const field = form.elements[name];
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") validate(name);
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.hidden = true;

    const invalid = names.filter((name) => !validate(name));
    if (invalid.length) {
      form.elements[invalid[0]].focus();
      return;
    }

    if (!FORM_ENDPOINT) {
      form.reset();
      showStatus(
        "Form başarıyla doğrulandı ve sıfırlandı. Deneme modu açık olduğu için mesaj henüz bir adrese iletilmedi.",
      );
      return;
    }

    submit.disabled = true;
    try {
      const response = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form),
      });
      if (!response.ok) throw new Error(String(response.status));
      form.reset();
      showStatus("Mesajınız gönderildi. Teşekkürler.");
    } catch {
      showStatus(
        "Mesaj gönderilemedi. Bağlantınızı kontrol edip yeniden deneyin veya e-posta yazın.",
        true,
      );
    } finally {
      submit.disabled = false;
    }
  });
}

/* ---------- Sosyal medya: bağlantı çift tıklamayla açılır ---------- */
const DOUBLE_CLICK_MS = 600;

function initSocial() {
  const hint = document.querySelector(".social-hint");
  let lastLink = null;
  let lastTime = 0;
  let timer;

  document.querySelectorAll(".social-links a").forEach((link) => {
    link.addEventListener("click", (event) => {
      // Klavyede Enter tuşu (detail = 0) bağlantıyı doğrudan açar.
      if (event.detail === 0) return;

      const now = Date.now();
      clearTimeout(timer);
      if (link === lastLink && now - lastTime < DOUBLE_CLICK_MS) {
        lastLink = null;
        hint.textContent = "";
        return;
      }
      event.preventDefault();
      lastLink = link;
      lastTime = now;
      timer = setTimeout(() => {
        hint.textContent = `${link.title} için çift tıklayın`;
        timer = setTimeout(() => {
          hint.textContent = "";
        }, 3000);
      }, DOUBLE_CLICK_MS);
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initMenu();
  initPanel();
  initFilters();
  initForm();
  initSocial();
  document.querySelector(".js-year").textContent = new Date().getFullYear();
});
