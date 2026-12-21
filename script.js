const projects = document.querySelectorAll(".project");
const header = document.querySelector(".site-header");

// ==========================================
// CONFIGURAZIONE LINK MAGICO NDA
// ==========================================
const NDA_ACCESS_KEY = "generali"; // Aggiungi ?access=generali all'URL per rimuovere il blur

function checkNdaAccess() {
  try {
    localStorage.removeItem("portfolio-nda-unlocked");
  } catch (_) {}

  const accessParam = new URLSearchParams(window.location.search).get("access");
  return Boolean(
    accessParam && accessParam.toLowerCase() === NDA_ACCESS_KEY.toLowerCase()
  );
}

const isNdaUnlocked = checkNdaAccess();
document.documentElement.classList.toggle("nda-locked", !isNdaUnlocked);

let activeScrollRaf = null;
let pendingOpenProjects = [];

function easeInOutCubic(t) {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function closeProjectsSilently(projectsToClose, currentProject, headerHeight) {
  if (!projectsToClose.length) return;

  projectsToClose.forEach((other) => {
    const otherSummary = other.querySelector("summary");
    if (otherSummary) otherSummary.style.transition = "none";
    other.open = false;
    if (otherSummary) {
      void otherSummary.offsetHeight;
      otherSummary.style.transition = "";
    }
  });

  const lockedTop =
    currentProject.getBoundingClientRect().top + window.scrollY - headerHeight;
  window.scrollTo(0, lockedTop);
}

// Configurazione base dei video automatici (esclude quelli con controlli manuali)
document.querySelectorAll("video:not([controls])").forEach((video) => {
  video.loop = true;
  video.muted = true;
  video.playsInline = true;
  video.preload = "none";
});

// Anteprima al secondo 27 per i video con controlli, con avvio da 0:00 al primo Play
document.querySelectorAll("video[controls]").forEach((video) => {
  let hasPlayedOnce = false;

  const setPreviewFrame = () => {
    if (!hasPlayedOnce) {
      video.currentTime = 27;
    }
  };

  if (video.readyState >= 1) {
    setPreviewFrame();
  } else {
    video.addEventListener("loadedmetadata", setPreviewFrame, { once: true });
  }

  video.addEventListener("play", () => {
    if (!hasPlayedOnce) {
      hasPlayedOnce = true;
      if (Math.abs(video.currentTime - 27) < 1) {
        video.currentTime = 0;
      }
    }
  });
});

projects.forEach((project) => {
  project.addEventListener("toggle", () => {
    const allVideos = project.querySelectorAll("video");
    const autoVideos = project.querySelectorAll("video:not([controls])");
    const isRestrictedProject =
      !isNdaUnlocked &&
      (project.classList.contains("p-1") || project.classList.contains("p-2"));

    // Se il progetto viene CHIUSO o è bloccato da NDA, ferma tutti i video (anche con audio)
    if (!project.open || isRestrictedProject) {
      allVideos.forEach((v) => v.pause());
      if (!project.open) return;
    } else {
      autoVideos.forEach((v) => {
        v.play().catch(() => {});
      });
    }

    // Riavvia l'animazione delle chips
    const chips = project.querySelectorAll(".chip");
    chips.forEach((chip) => {
      chip.style.animation = "none";
      void chip.offsetWidth;
      chip.style.animation = "";
    });

    const headerHeight = header ? header.offsetHeight : 50;

    if (activeScrollRaf) {
      cancelAnimationFrame(activeScrollRaf);
      activeScrollRaf = null;
      closeProjectsSilently(
        pendingOpenProjects.filter((p) => p !== project),
        project,
        headerHeight
      );
      pendingOpenProjects = [];
    }

    const otherOpenProjects = Array.from(projects).filter(
      (other) => other !== project && other.open
    );
    pendingOpenProjects = otherOpenProjects;

    document.documentElement.style.scrollBehavior = "auto";

    const startScrollY = window.scrollY;
    const targetScrollY =
      project.getBoundingClientRect().top + window.scrollY - headerHeight;
    const distance = targetScrollY - startScrollY;
    const duration = 300;
    const startTime = performance.now();

    function animateScroll(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeInOutCubic(progress);

      window.scrollTo(0, startScrollY + distance * eased);

      if (progress < 1) {
        activeScrollRaf = requestAnimationFrame(animateScroll);
      } else {
        activeScrollRaf = null;
        closeProjectsSilently(otherOpenProjects, project, headerHeight);
        pendingOpenProjects = [];
        document.documentElement.style.scrollBehavior = "";
      }
    }

    activeScrollRaf = requestAnimationFrame(animateScroll);
  });
});

// Gestione click su PORTFOLIO e BACK TO TOP
document.querySelectorAll('a[href="#top"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const openProject = document.querySelector(".project[open]");

    if (openProject) {
      const headerHeight = header ? header.offsetHeight : 50;
      const targetTop =
        openProject.getBoundingClientRect().top + window.scrollY - headerHeight;
      window.scrollTo({ top: targetTop, behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });
});

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

window.addEventListener("load", () => {
  window.scrollTo(0, 0);
});

// ==========================================
// INTERAZIONE TAP PER TAROCCHI SU MOBILE / TOUCH
// ==========================================
function setupTarocchiMobileTap() {
  const container = document.querySelector(".tarocchi-interactive-container");
  if (!container) return;

  const baseImg = container.querySelector(".tarocchi-base-img");
  const hotspots = Array.from(container.querySelectorAll(".tarocchi-hotspot"));
  const hoverImgs = Array.from(container.querySelectorAll(".tarocchi-hover-img"));
  const projectP7 = container.closest(".project.p-7");

  const isTouchOrMobile = () =>
    window.innerWidth <= 900 ||
    window.matchMedia("(hover: none), (pointer: coarse)").matches;

  let activeHotspot = null;

  const closeTarocchiOverlay = () => {
    activeHotspot = null;
    hoverImgs.forEach((img) => {
      img.classList.remove("is-active");
      img.style.removeProperty("display");
      img.style.removeProperty("visibility");
      img.style.removeProperty("opacity");
      img.style.removeProperty("pointer-events");
      img.style.removeProperty("z-index");
      img.style.removeProperty("transform");
    });
    hotspots.forEach((spot) => {
      spot.style.opacity = "";
    });
    if (baseImg) {
      baseImg.style.removeProperty("opacity");
    }
  };

  hotspots.forEach((spot, spotIndex) => {
    spot.setAttribute("role", "button");
    spot.setAttribute("tabindex", "0");

    spot.addEventListener("click", (e) => {
      if (!isTouchOrMobile()) return;
      e.preventDefault();
      e.stopPropagation();

      if (activeHotspot === spot) {
        closeTarocchiOverlay();
        return;
      }

      const matchClass = Array.from(spot.classList).find((cls) =>
        /^hotspot-\d+$/.test(cls)
      );
      const idx = matchClass ? matchClass.replace("hotspot-", "") : null;
      const targetImg =
        (idx && container.querySelector(`.hover-${idx}`)) ||
        hoverImgs[spotIndex] ||
        null;

      if (!targetImg) return;

      closeTarocchiOverlay();
      activeHotspot = spot;
      targetImg.classList.add("is-active");
      targetImg.style.setProperty("display", "block", "important");
      targetImg.style.setProperty("visibility", "visible", "important");
      targetImg.style.setProperty("opacity", "1", "important");
      targetImg.style.setProperty("pointer-events", "auto", "important");
      targetImg.style.setProperty("z-index", "30", "important");
      targetImg.style.setProperty("transform", "translate(-50%, -50%)", "important");

      hotspots.forEach((other) => {
        other.style.opacity = other === spot ? "0" : "0.25";
      });
      if (baseImg) {
        baseImg.style.setProperty("opacity", "0.35", "important");
      }
    });
  });

  // Toccando direttamente la GIF aperta la si chiude
  hoverImgs.forEach((img) => {
    img.addEventListener("click", (e) => {
      if (!isTouchOrMobile() || !img.classList.contains("is-active")) return;
      e.preventDefault();
      e.stopPropagation();
      closeTarocchiOverlay();
    });
  });

  // Toccando fuori dai pallini o dalla GIF si chiude l'anteprima attiva
  document.addEventListener("click", (e) => {
    if (!activeHotspot) return;
    if (
      !e.target.closest(".tarocchi-hotspot") &&
      !e.target.closest(".tarocchi-hover-img.is-active")
    ) {
      closeTarocchiOverlay();
    }
  });

    // Precarica e decodifica le GIF appena si apre p-7; chiude l'overlay quando si richiude
  if (projectP7) {
    projectP7.addEventListener("toggle", () => {
      if (projectP7.open) {
        hoverImgs.forEach((img) => {
          img.loading = "eager";
          img.decoding = "sync";
          if (typeof img.decode === "function") {
            img.decode().catch(() => {});
          }
        });
      } else {
        closeTarocchiOverlay();
      }
    });
  }

  // Se si passa da viewport mobile a desktop, ripulisce gli stili inline
  window.addEventListener("resize", () => {
    if (!isTouchOrMobile() && activeHotspot) {
      closeTarocchiOverlay();
    }
  });
}

setupTarocchiMobileTap();


// ==========================================
// CURSORE PERSONALIZZATO (100% GPU ACCELERATED)
// ==========================================
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const cursor = document.createElement("div");
  cursor.classList.add("custom-cursor");
  document.body.appendChild(cursor);

  window.addEventListener(
    "mousemove",
    (e) => {
      cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
    },
    { passive: true }
  );

  const interactiveSelector =
    "a, summary, .tarocchi-hotspot, .theme-toggle, .lang-switch, .nda-link";
  document.addEventListener(
    "mouseover",
    (e) => {
      if (e.target.closest(interactiveSelector)) {
        cursor.classList.add("cursor-hover");
      }
    },
    { passive: true }
  );

  document.addEventListener(
    "mouseout",
    (e) => {
      if (e.target.closest(interactiveSelector)) {
        cursor.classList.remove("cursor-hover");
      }
    },
    { passive: true }
  );
}

// ==========================================
// LINGUA INIZIALE
// ==========================================
function getInitialLanguage() {
  const urlLang = new URLSearchParams(window.location.search).get("lang");
  if (urlLang === "it" || urlLang === "en") {
    return urlLang;
  }
  try {
    return localStorage.getItem("portfolio-lang") || "it";
  } catch (_) {
    return "it";
  }
}

let currentActiveLang = getInitialLanguage();

// ==========================================
// THEME TOGGLE CON PORTALE CIRCOLARE (ZERO FLASH)
// ==========================================
const themeToggle = document.querySelector(".theme-toggle");

function updateThemeToggleLabel(isDark, lang) {
  if (!themeToggle) return;
  if (lang === "it") {
    themeToggle.textContent = isDark ? "TEMA: DARK" : "TEMA: LIGHT";
  } else {
    themeToggle.textContent = isDark ? "THEME: DARK" : "THEME: LIGHT";
  }
}

function applyThemeState(isDark) {
  document.documentElement.classList.toggle("dark-theme", isDark);
  document.body.classList.toggle("dark-theme", isDark);
  updateThemeToggleLabel(isDark, currentActiveLang);
  try {
    localStorage.setItem("portfolio-theme", isDark ? "dark" : "light");
  } catch (_) {}
}

if (themeToggle) {
  const initialIsDark = localStorage.getItem("portfolio-theme") === "dark";
  applyThemeState(initialIsDark);

  themeToggle.addEventListener("click", (e) => {
    const x = e.clientX;
    const y = e.clientY;
    const nextIsDark = !(
      document.body.classList.contains("dark-theme") ||
      document.documentElement.classList.contains("dark-theme")
    );

    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    if (document.startViewTransition) {
      const transition = document.startViewTransition(() => {
        applyThemeState(nextIsDark);
      });

      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`
            ]
          },
          {
            duration: 650,
            easing: "cubic-bezier(0.25, 1, 0.5, 1)",
            pseudoElement: "::view-transition-new(root)"
          }
        );
      });
      return;
    }

    let portal = document.querySelector(".theme-transition-portal");
    if (!portal) {
      portal = document.createElement("div");
      portal.className = "theme-transition-portal";
      document.body.appendChild(portal);
    }

    portal.style.transition = "none";
    portal.style.clipPath = `circle(0px at ${x}px ${y}px)`;
    void portal.offsetWidth;

    portal.style.transition = "clip-path 0.65s cubic-bezier(0.25, 1, 0.5, 1)";
    portal.style.clipPath = `circle(${maxRadius}px at ${x}px ${y}px)`;

    setTimeout(() => {
      portal.style.transition = "none";
      portal.style.clipPath = "circle(0px at 0px 0px)";
      applyThemeState(nextIsDark);
    }, 650);
  });
}

// ==========================================
// CREAZIONE AUTOMATICA OVERLAY NDA SU P1 E P2
// ==========================================
function setupNdaOverlays() {
  if (isNdaUnlocked) return;

  const restrictedConfigs = [
    { selector: ".p-1", projectName: "Generali Red Studio" },
    { selector: ".p-2", projectName: "Generali Conversational" }
  ];

  restrictedConfigs.forEach(({ selector, projectName }) => {
    const projectEl = document.querySelector(selector);
    if (!projectEl) return;

    const gallery = projectEl.querySelector(".project-gallery");
    if (!gallery || gallery.parentElement.classList.contains("nda-lock-zone")) {
      return;
    }

    const wrapper = document.createElement("div");
    wrapper.className = "nda-lock-zone";

    gallery.parentNode.insertBefore(wrapper, gallery);
    wrapper.appendChild(gallery);

    const overlay = document.createElement("div");
    overlay.className = "nda-overlay";
    overlay.innerHTML = `
      <div class="nda-box">
        <span class="nda-tag" data-i18n="nda.tag">PROGETTO RISERVATO / NDA</span>
        <p class="nda-text" data-i18n="nda.desc">Per motivi di riservatezza, i materiali visivi di questo progetto non sono pubblici.</p>
        <a href="mailto:giuseppe.d.000@gmail.com?subject=${encodeURIComponent(
          `Richiesta informazioni: ${projectName}`
        )}" class="text-link nda-link" data-project="${projectName}" data-i18n="nda.cta">↳ Contattami per parlarne</a>
      </div>
    `;
    wrapper.appendChild(overlay);
  });
}

setupNdaOverlays();

// ==========================================
// LANGUAGE TOGGLE (IT / EN) AUTOMATICO E PERSISTENTE
// ==========================================
const translations = {
  it: {
        "nav.contact": "CONTATTI ↗\uFE0E",
    "nav.backHome": "← TORNA ALLA HOME",
    "nav.backTop": "TORNA SU ↑",
    "intro.eyebrow": "PROGETTI SELEZIONATI",
    "intro.bio":
      "I progetti qui raccolti fanno parte della mia esperienza accademica e lavorativa e vogliono<br>rappresentare la mia evoluzione, i miei interessi e la trasversalità progettuale che mi contraddistingue.",
    "index.projects": "Progetti",
    "index.expandHint": "CLICCA SU OGNI SEZIONE PER ESPANDERLA",
    "meta.client": "Cliente",
    "meta.year": "Anno",
    "client.university": "Progetto universitario",
    "client.thesis": "Progetto di Tesi",

    // NDA Overlay
    "nda.tag": "PROGETTO RISERVATO / NDA",
    "nda.desc":
      "Per motivi di riservatezza, i materiali visivi di questo progetto non sono pubblici.",
    "nda.cta": "↳ Contattami per parlarne",

    // Progetto 1: Generali Red Studio
    "p1.desc":
      "Red Studio è più di un semplice design system: è un hub progettato per raccogliere e organizzare tutti gli elementi che definiscono l’identità del brand Generali. Dalle foundations, come loghi, colori e tipografia, ai materiali di comunicazione, alle linee guida di governance e alle risorse per i prodotti digitali e fisici, la piattaforma offre un punto di riferimento condiviso e accessibile. Organizzato in tre aree, Brand Foundations, Communication Assets e Digital Products, il progetto mira a garantire coerenza visiva e uniformità nell’applicazione del brand in tutte le country in cui Generali è presente. Realizzato con zeroheight, il sito riprende il linguaggio visivo di Generali, arricchendolo con un elemento distintivo: una griglia che funge da filo conduttore, creando continuità tra le diverse sezioni e rafforzando la coerenza dell’intera esperienza.",
    "p1.cap1":
      "Hero banner per la homepage Generali, progettato per presentare attraverso una composizione modulare i diversi elementi del brand e introdurre il concetto di Design System.",
    "p1.cap2":
      "Video motion graphic dedicato a Red Studio, pensato per presentarne in modo dinamico identità, struttura e funzionalità. Il racconto accompagna alla scoperta dei suoi elementi, del ruolo dell’intelligenza artificiale e delle persone a cui si rivolge.",
    "p1.cap3":
      "Hero banner progettati per introdurre le sezioni Brand Foundations, Communication Assets e Digital Products. Riprendendo il linguaggio visivo della homepage, ciascuna composizione valorizza gli elementi del brand e anticipa i contenuti della rispettiva sezione.",

    // Progetto 2: Generali conversational
    "p2.desc":
      "Generali Conversational è un progetto di UX/UI design che esplora nuove modalità di interazione con un assistente virtuale attraverso flussi di conversazione simulati, pensati per supportare l’utente in diverse esigenze assicurative. Il design combina un linguaggio visivo contemporaneo, caratterizzato da gradienti e dal trend del liquid glass, con l’identità visiva di Generali. I componenti esistenti della design library sono stati reinterpretati e adattati, mantenendo coerenza con il brand attraverso l’utilizzo della palette cromatica, delle icone e delle illustrazioni ufficiali. Particolare attenzione è stata dedicata all’accessibilità, considerando dimensioni e leggibilità dei testi, contrasto cromatico e chiarezza degli elementi dell’interfaccia, per garantire un’esperienza intuitiva e inclusiva.",
    "p2.cap1":
      "Interfaccia di benvenuto del Generali Assistant, progettata per introdurre l’esperienza conversazionale e facilitare l’accesso alle principali funzionalità del servizio. Lo sfondo animato, caratterizzato da un gradiente nelle tonalità del rosso Generali, richiama l’identità visiva del brand e conferisce dinamicità all’interfaccia.",

    // Progetto 3: Roombird
    "p3.desc":
      "RoomBird è un’app che semplifica la ricerca di stanze in affitto e coinquilini a Milano, trasformandola in un’esperienza ispirata alle dinamiche delle app di dating. Attraverso un sistema di matching basato su intelligenza artificiale, mette in relazione persone con abitudini, preferenze e stili di vita compatibili. La piattaforma integra due modalità di ricerca, dedicate a chi cerca un coinquilino e a chi cerca una stanza, affiancate da strumenti per la gestione degli annunci, dei profili e delle comunicazioni con i proprietari.",
    "p3.cap1":
      "Walkthrough interattivo progettato per introdurre le principali funzionalità dell’app e guidare l’utente nella navigazione. Il percorso anticipa gli strumenti disponibili prima di accedere alla fase successiva di registrazione e personalizzazione del profilo.",
    "p3.cap2":
      "Sistema di matching che combina interazione swipe e criteri di compatibilità per mettere in relazione persone con abitudini e stili di vita affini, facilitando il primo contatto in chat.",
    "p3.cap3":
      "Interfaccia a doppia modalità che permette di alternare la ricerca di coinquilini compatibili all’esplorazione delle stanze disponibili, adattando la navigazione alle diverse esigenze dell’utente.",
    "p3.cap4":
      "Sezione dedicata alla gestione dei profili e degli annunci, con strumenti per salvare le proposte di interesse e comunicare direttamente con i proprietari attraverso chat individuali e di gruppo.",
    "p3.cap5":
      "Identità visiva sviluppata attorno al concept “Find your nest”. Diverse specie di uccelli, ognuna associata a differenti abitudini e personalità, rappresentano gli utenti della community. La metafora trasforma la ricerca di una stanza e di nuovi coinquilini nella ricerca del proprio nido, dando coerenza al linguaggio visivo e al concept del brand.",

    // Progetto 4: Tesi
    "p4.desc":
      "La tesi esplora l’evoluzione degli archivi di moda nel XXI secolo e il loro ruolo nella valorizzazione del patrimonio culturale nell’era digitale. Dopo un’analisi interdisciplinare delle pratiche museali e delle tecnologie partecipative, il lavoro propone lo sviluppo di un servizio digitale per il Centro di Ricerca Gianfranco Ferré, concepito per valorizzare la collezione privata dello stilista. L’app e il sito offrono un’esperienza di consultazione narrativa e personalizzata, capace di generare connessioni inedite tra oggetti, storie e ispirazioni, trasformando l’archivio da spazio statico a piattaforma interattiva e inclusiva.",
    "p4.cap1":
      "Esplorazione dei flussi dell'applicazione mobile: navigazione tra le collezioni, consultazione delle schede e dei dettagli editoriali del Centro di Ricerca.",
    "p4.cap2":
      "Il progetto sviluppato per il Centro di Ricerca Gianfranco Ferré prevede l’introduzione di un sistema di tag RFID applicato agli oggetti della collezione privata dello stilista, con l’obiettivo di rendere il patrimonio archivistico più accessibile e interattivo. Avvicinando un dispositivo ai manufatti, i visitatori possono accedere a contenuti digitali, curiosità e approfondimenti che rivelano le connessioni tra gli oggetti, le ispirazioni estetiche di Ferré e il suo linguaggio progettuale. Il sistema consente di costruire percorsi narrativi personalizzati e di generare connessioni tra arte, viaggio e moda, trasformando la consultazione dell’archivio in un’esperienza coinvolgente e dinamica.",

    // Progetto 5: Case Milanesissime
    "p5.desc":
      "“Disegna la tua Casa Milanesissima” è un’iniziativa ispirata al libro iconico e satirico “Case Milanesissime - Piante dell’abitare del XXI secolo”, un compendio di piante surreali di appartamenti immaginari offerti in affitto o in vendita a Milano, inserito nell’ADI Design Index 2022. Per il Fuorisalone 2023 Alvar Aaltissimo, insieme a Corraini Edizioni e allo studio di prototipazione Miocugino, ha organizzato al BASE Milano un’esposizione di piante architettoniche disegnate dai partecipanti alla Open Call, mettendo in palio premi e menzioni. Il mio progetto, “Casa molto carina”, ispirato alla canzone dello Zecchino d’Oro, ha ricevuto una menzione speciale da Corraini Edizioni.",
    "p5.cap1":
      'A sinistra, l’attestato di vittoria e la menzione speciale conferiti da Corraini Edizioni nell’ambito della call editoriale. In basso, l’installazione presso BASE Milano, dove erano esposti i progetti selezionati e raccolti nel volume "Case Milanesissime - Versione estesa".',

    // Progetto 6: Savoiazen
    "p6.desc":
      "Savoiazen è un co-living incentrato sul benessere psico-fisico attraverso la meditazione e la terapia di gruppo secondo un concetto giapponese di stile di vita. Avere fiducia e rispetto per gli altri, mettersi in gioco come membri attivi della comunità, dare valore alla quotidianità, riprendere il controllo di se stessi sono solo alcuni dei principi alla base della filosofia del nostro co-living. Non è solo un percorso terapeutico: la struttura è aperta a chiunque cerchi un ambiente sereno, rilassante e accogliente dove studiare, lavorare, creare e trovare ispirazione. Situato nel cuore del Trentino-Alto Adige, regione del Nord Italia, il co-living fonde cultura giapponese e tradizione locale nei servizi, nelle attività indoor e outdoor e nel design, creando un ambiente insolito e innovativo per vivere le Alpi in modo unico e originale.",
    "p6.cap1":
      'Progetto finalista nella categoria Academia (students &amp; PhD) ai <a href="https://www.colivingawards.com/finalists/interior-design-savoiazen-2022" target="_blank" rel="noopener noreferrer" class="savoiazen-link">Coliving Award</a> e pubblicato nella rivista “Fostering Innovation within coliving 2022”.',
    "p6.cap2":
      'Progetto esposto alla mostra DesignXDesigners presso il Politecnico di Milano durante il <a href="https://www.fuorisalone.it/it/2022/eventi/2164/Beautiful-sustainable-together-POLIMI-DESIGN-SYSTEM-Design-X-Designers" target="_blank" rel="noopener noreferrer" class="savoiazen-link">Fuorisalone 2022</a>.',

    // Progetto 7: Il giardino dei tarocchi
    "p7.desc":
      "Le leggende sui fantasmi e sui vampiri che popolavano l’Isola del Lazzaretto Nuovo all’epoca dell’epidemia di peste nel XII secolo e le tradizioni magiche ed esoteriche di una Venezia misteriosa che sopravvivono ancora oggi sono le fondamenta de “Il Giardino dei Tarocchi”. Questo è il nome che è stato attribuito al verde racchiuso dentro la cinta muraria del Lazzaretto Nuovo, un luogo fortemente influenzato dal linguaggio metafisico, non solo da un punto di vista formale attraverso le sue geometrie pure e semplici e il contrasto tra pieni e vuoti, ma anche da un punto di vista emozionale. Il risultato è uno spazio che ha mantenuto il genius loci, nonché gli elementi naturali e prodotti dall’uomo nel corso della storia come, per esempio, le statue rinvenute dagli scavi archeologici. Viene riconvertito in luogo di esposizione, di ricerca, di attività creative e sociali e scenografia di performance artistiche, reso fruibile a un pubblico più vasto ed eterogeneo possibile.",

    // Progetto 8: Gli stili del corpo
    "p8.desc":
      '“Gli stili del corpo” è stata una mostra svoltasi nel 1988 alla Rotonda della Besana a Milano, a cura di Gianni Sassi e Studio Azzurro. Durante il workshop interdisciplinare ci è stata data l’opportunità di lavorare a stretto contatto con lo studio. Il gruppo di cui facevo parte si è occupato della realizzazione del modello in scala per la mostra su Gianni Sassi “Gioia e Rivoluzione”, svoltasi nel febbraio 2025 presso l\'ADI Design Museum. In particolare, mi sono concentrato sulla parte digitale, con l’assemblaggio degli schermi LED, la realizzazione dei loro chassis e del giradischi in scala.',
    "p8.cap1":
      'Dettagli del modello in scala realizzato per la mostra su Gianni Sassi “Gioia e Rivoluzione”.',
    "p8.cap2":
      "Allestimento finale presso l'ADI Design Museum di Milano per la mostra dedicata a Gianni Sassi.",

    // Pagina Contact
    "contact.title": 'Lavoriamo insieme<span class="period">.</span>',
    "contact.bio1":
      "Sono Giuseppe D’Assisi, designer con una formazione in Interior Design e Digital and Interaction Design presso il Politecnico di Milano. Attraverso le mie esperienze accademiche e professionali ho esplorato diverse aree della progettazione, dalla grafica e animazione all’exhibition design, fino all’UX/UI design e alla comunicazione visiva.",
    "contact.bio2":
      "Mi definisco un Multidisciplinary Designer, con un approccio trasversale che mi permette di integrare linguaggi e strumenti diversi, seguendo il progetto dalla ricerca iniziale allo sviluppo del concept, fino alla realizzazione di soluzioni visive e prototipi interattivi. Affronto ogni sfida con curiosità, pensiero critico e attenzione al dettaglio, con l’obiettivo di sviluppare progetti efficaci e capaci di comunicare.",
    "contact.cv": "↳ Scarica il curriculum completo",
    "contact.heading": "CONTATTI"
  },

  en: {
        "nav.contact": "CONTACT ↗\uFE0E",
    "nav.backHome": "← BACK TO HOME",
    "nav.backTop": "BACK TO TOP ↑",
    "intro.eyebrow": "SELECTED PROJECTS",
    "intro.bio":
      "The projects collected here are part of my academic and professional experience and aim<br>to represent my evolution, my interests, and the multidisciplinary design approach that defines me.",
    "index.projects": "Projects",
    "index.expandHint": "CLICK EACH SECTION TO EXPAND",
    "meta.client": "Client",
    "meta.year": "Year",
    "client.university": "University project",
    "client.thesis": "Master’s Thesis Project",

    // NDA Overlay
    "nda.tag": "CONFIDENTIAL PROJECT / NDA",
    "nda.desc":
      "Due to confidentiality agreements, the visual assets of this project are not publicly available yet.",
    "nda.cta": "↳ Contact me to discuss it",

    // Project 1: Generali Red Studio
    "p1.desc":
      "Red Studio is more than just a design system; it is a hub designed to gather and organize all the elements that define the Generali brand identity. From foundations, such as logos, colors, and typography, to communication materials, governance guidelines, and resources for digital and physical products, the platform provides a shared and accessible point of reference. Organized into three areas, Brand Foundations, Communication Assets, and Digital Products, the project aims to ensure visual consistency and uniformity in brand application across all countries where Generali operates. Built with zeroheight, the website adopts Generali’s visual language while enriching it with a distinctive element: a grid that acts as a unifying thread, creating continuity across the different sections and reinforcing the coherence of the entire experience.",
    "p1.cap1":
      "Hero banner for the Generali homepage, designed to showcase the various brand elements through a modular composition and introduce the Design System concept.",
    "p1.cap2":
      "Motion graphic video dedicated to Red Studio, designed to dynamically present its identity, structure, and features. The narrative guides viewers through its core elements, the role of artificial intelligence, and the audience it serves.",
    "p1.cap3":
      "Hero banners designed to introduce the Brand Foundations, Communication Assets, and Digital Products sections. Echoing the visual language of the homepage, each composition highlights the brand elements and previews the content of its respective section.",

    // Project 2: Generali conversational
    "p2.desc":
      "Generali Conversational is a UX/UI design project that explores new ways of interacting with a virtual assistant through simulated conversation flows, designed to support users with various insurance needs. The design combines a contemporary visual language, characterized by gradients and the liquid glass trend, with Generali’s brand identity. Existing components from the design library were reinterpreted and adapted, maintaining brand consistency through the use of the official color palette, icons, and illustrations. Particular attention was paid to accessibility, taking into account text size and legibility, color contrast, and interface clarity to ensure an intuitive and inclusive experience.",
    "p2.cap1":
      "Welcome interface of the Generali Assistant, designed to introduce the conversational experience and facilitate access to the service’s main features. The animated background, featuring a gradient in shades of Generali red, echoes the brand’s visual identity and brings dynamism to the interface.",

    // Project 3: Roombird
    "p3.desc":
      "RoomBird is an app that simplifies the search for rooms for rent and roommates in Milan, transforming it into an experience inspired by dating app dynamics. Through an artificial intelligence matching system, it connects people with compatible habits, preferences, and lifestyles. The platform integrates two search modes, dedicated to those looking for a roommate and those looking for a room, alongside tools for managing listings, profiles, and communications with landlords.",
    "p3.cap1":
      "Interactive walkthrough designed to introduce the main features of the app and guide users through navigation. The flow previews the available tools before moving on to profile registration and customization.",
    "p3.cap2":
      "Matching system combining swipe interactions and compatibility criteria to connect people with similar habits and lifestyles, making the first contact in chat effortless.",
    "p3.cap3":
      "Dual mode interface allowing users to switch between searching for compatible roommates and exploring available rooms, adapting navigation to different user needs.",
    "p3.cap4":
      "Section dedicated to managing profiles and listings, featuring tools to save interesting offers and communicate directly with landlords through individual and group chats.",
    "p3.cap5":
      "Visual identity developed around the “Find your nest” concept. Different bird species, each associated with distinct habits and personalities, represent the members of the community. This metaphor turns the search for a room and new roommates into finding your own nest, bringing coherence to the visual language and brand concept.",

    // Project 4: Tesi
    "p4.desc":
      "This thesis explores the evolution of fashion archives in the 21st century and their role in enhancing cultural heritage in the digital age. Following an interdisciplinary analysis of museum practices and participatory technologies, the project proposes the development of a digital service for the Gianfranco Ferré Research Center, conceived to showcase the designer’s private collection. The app and website offer a narrative and personalized browsing experience capable of generating unprecedented connections between objects, stories, and inspirations, transforming the archive from a static space into an interactive and inclusive platform.",
    "p4.cap1":
      "Exploration of the mobile application flows: browsing collections, viewing archival records, and exploring editorial details from the Research Center.",
    "p4.cap2":
      "The project developed for the Gianfranco Ferré Research Center introduces a system of RFID tags applied to objects from the designer’s private collection, aiming to make the archival heritage more accessible and interactive. By bringing a device close to the artifacts, visitors can access digital content, curiosities, and in-depth insights that reveal the connections between the objects, Ferré’s aesthetic inspirations, and his design language. The system makes it possible to build personalized narrative paths and generate connections across art, travel, and fashion, transforming archive browsing into an engaging and dynamic experience.",

    // Project 5: Case Milanesissime
    "p5.desc":
      "“Disegna la tua Casa Milanesissima” is an initiative inspired by the iconic and satirical book “Case Milanesissime, Floor Plans of 21st-Century Living,” a compendium of surreal floor plans of imaginary apartments for rent or sale in Milan, featured in the ADI Design Index 2022. For Fuorisalone 2023, Alvar Aaltissimo, together with Corraini Edizioni and the prototyping studio Miocugino, organized an exhibition at BASE Milano showcasing architectural floor plans drawn by Open Call participants, awarding prizes and special mentions. My project, “Casa molto carina,” inspired by the classic Italian children’s song from Zecchino d’Oro, received a special mention from Corraini Edizioni.",
    "p5.cap1":
      'On the left, the award certificate and special mention granted by Corraini Edizioni as part of the editorial open call. Below, the installation at BASE Milano, where the selected projects were exhibited and collected in the volume "Case Milanesissime - Extended Version".',

    // Project 6: Savoiazen
    "p6.desc":
      "Savoiazen is a co-living space focused on psychophysical well-being through meditation and group therapy, inspired by a Japanese lifestyle philosophy. Trusting and respecting others, engaging as active members of the community, valuing everyday moments, and regaining control of oneself are just some of the core principles behind our co-living philosophy. More than just a therapeutic path, the space is open to anyone seeking a serene, relaxing, and welcoming environment to study, work, create, and find inspiration. Located in the heart of Trentino-Alto Adige in northern Italy, Japanese culture and local tradition blend seamlessly in its services, indoor and outdoor activities, and design, creating an unconventional and innovative way to experience the Alps.",
    "p6.cap1":
      'Finalist project in the Academia (students &amp; PhD) category at the <a href="https://www.colivingawards.com/finalists/interior-design-savoiazen-2022" target="_blank" rel="noopener noreferrer" class="savoiazen-link">Coliving Awards</a> and published in the magazine “Fostering Innovation within Coliving 2022”.',
    "p6.cap2":
      'Project exhibited during the DesignXDesigners exhibition at Politecnico di Milano during <a href="https://www.fuorisalone.it/it/2022/eventi/2164/Beautiful-sustainable-together-POLIMI-DESIGN-SYSTEM-Design-X-Designers" target="_blank" rel="noopener noreferrer" class="savoiazen-link">Fuorisalone 2022</a>.',

    // Project 7: Il giardino dei tarocchi
    "p7.desc":
      "The legends of ghosts and vampires that inhabited the Island of Lazzaretto Nuovo during the 12th-century plague epidemic, along with the magical and esoteric traditions of a mysterious Venice that still survive today, form the foundation of “Il Giardino dei Tarocchi” (The Tarot Garden). This is the name given to the green space enclosed within the walls of Lazzaretto Nuovo, a place strongly influenced by metaphysical language, not only formally through its pure, simple geometries and the contrast between solids and voids, but also emotionally. The result is a space that preserves its genius loci, as well as the natural and man-made elements layered throughout history, such as the statues uncovered during archaeological excavations. It is reconverted into a venue for exhibitions, research, creative and social activities, and a stage for artistic performances, made accessible to as wide and diverse an audience as possible.",

    // Project 8: Gli stili del corpo
    "p8.desc":
      "“Gli stili del corpo” was an exhibition held in 1988 at the Rotonda della Besana in Milan, curated by Gianni Sassi and Studio Azzurro. During the interdisciplinary workshop, we had the opportunity to work closely with the studio. My team was responsible for building the scale model for the Gianni Sassi exhibition “Gioia e Rivoluzione,” held in February 2025 at the ADI Design Museum. Specifically, I focused on the digital components, assembling the LED screens and crafting their custom housings as well as the scale turntable.",
    "p8.cap1":
      "Details of the scale model created for the Gianni Sassi exhibition “Gioia e Rivoluzione”.",
    "p8.cap2":
      "Final exhibition setup at the ADI Design Museum in Milan for the show dedicated to Gianni Sassi.",

    // Contact Page
    "contact.title": 'Let\'s work together<span class="period">.</span>',
    "contact.bio1":
      "I’m Giuseppe D’Assisi, a designer with a background in Interior Design and Digital and Interaction Design from Politecnico di Milano. Through my academic and professional experiences, I have explored different areas of design, ranging from graphic design and animation to exhibition design, UX/UI design, and visual communication.",
    "contact.bio2":
      "I define myself as a Multidisciplinary Designer, with a cross-disciplinary approach that allows me to integrate different languages and tools, following a project from initial research and concept development to the creation of visual solutions and interactive prototypes. I approach every challenge with curiosity, critical thinking, and attention to detail, aiming to create effective and communicative projects.",
    "contact.cv": "↳ Download the full curriculum",
    "contact.heading": "CONTACTS"
  }
};

const htmlKeys = new Set(["intro.bio", "p6.cap1", "p6.cap2", "contact.title"]);
const langSwitch = document.querySelector(".lang-switch");

if (!document.getElementById("i18n-lang-style")) {
  const style = document.createElement("style");
  style.id = "i18n-lang-style";
  style.textContent = `
    .lang-switch { display: inline-flex; align-items: center; gap: 4px; user-select: none; }
    .lang-switch .lang-opt { font-weight: 400; opacity: 0.45; transition: opacity 0.2s ease; }
    .lang-switch .lang-opt.is-active { font-weight: 700; opacity: 1; }
    .lang-switch .lang-opt:hover { opacity: 1; }
  `;
  document.head.appendChild(style);
}

if (langSwitch && !langSwitch.querySelector(".lang-opt")) {
  langSwitch.innerHTML =
    '<span class="lang-opt is-active" data-lang="it">IT</span> / <span class="lang-opt" data-lang="en">EN</span>';
}

function bindTranslationTargets() {
  const bind = (selector, key, index = 0) => {
    const els = document.querySelectorAll(selector);
    if (els[index] && !els[index].hasAttribute("data-i18n")) {
      els[index].setAttribute("data-i18n", key);
    }
  };

  bind('header .header-controls a[href^="contact.html"]', "nav.contact");
  bind('header a.header-contact, header .header-controls a[href^="index.html"]', "nav.backHome");

  bind(".intro .eyebrow", "intro.eyebrow");
  bind(".intro-bottom p", "intro.bio");
  bind(".index-label span", "index.projects", 0);
  bind(".index-label span", "index.expandHint", 1);

  document.querySelectorAll(".info-label").forEach((el) => {
    const txt = el.textContent.trim().toLowerCase();
    if (txt === "client" || txt === "cliente") {
      el.setAttribute("data-i18n", "meta.client");
    } else if (txt === "year" || txt === "anno") {
      el.setAttribute("data-i18n", "meta.year");
    }
  });

  document.querySelectorAll(".info-value").forEach((el) => {
    const txt = el.textContent.trim();
    if (txt === "Progetto universitario" || txt === "University project") {
      el.setAttribute("data-i18n", "client.university");
    } else if (txt === "Progetto di Tesi" || txt === "Master’s Thesis Project") {
      el.setAttribute("data-i18n", "client.thesis");
    }
  });

  bind(".p-1 .project-intro-center .project-big-desc", "p1.desc");
  bind(".p-1 .gallery-generali .side-caption", "p1.cap1", 0);
  bind(".p-1 .gallery-generali .side-caption", "p1.cap2", 1);
  bind(".p-1 .gallery-generali .side-caption", "p1.cap3", 2);

  bind(".p-2 .project-intro-center .project-big-desc", "p2.desc");
  bind(".p-2 .conv-hero-caption", "p2.cap1");

  bind(".p-3 .project-intro-center .project-big-desc", "p3.desc");
  bind(".p-3 .gallery-roombird .side-caption", "p3.cap1", 0);
  bind(".p-3 .gallery-roombird .rb-caption-center", "p3.cap2");
  bind(".p-3 .gallery-roombird .side-caption", "p3.cap3", 1);
  bind(".p-3 .gallery-roombird .side-caption", "p3.cap4", 2);
  bind(".p-3 .gallery-roombird .rb-birds-caption", "p3.cap5");

  bind(".p-4 .project-intro-center .project-big-desc", "p4.desc");
  bind(".p-4 .thesis-cell-desc", "p4.cap1");
  bind(".p-4 .thesis-footer-desc .project-big-desc", "p4.cap2");

  bind(".p-5 .project-intro-center .project-big-desc", "p5.desc");
  bind(".p-5 .case-desc", "p5.cap1");

  bind(".p-savoiazen .project-intro-center .project-big-desc", "p6.desc");
  bind(".p-savoiazen .savoiazen-desc", "p6.cap1", 0);
  bind(".p-savoiazen .savoiazen-desc", "p6.cap2", 1);

  bind(".p-7 .project-intro-center .project-big-desc", "p7.desc");

  bind(".p-8 .project-intro-center .project-big-desc", "p8.desc");
  bind(".p-8 .corpo-desc-1", "p8.cap1");
  bind(".p-8 .corpo-desc-2", "p8.cap2");

  bind('footer .footer-bottom a[href="#top"]', "nav.backTop");

  if (!document.querySelector(".project-index")) {
    bind("main h1", "contact.title");
    document.querySelectorAll("main p").forEach((p) => {
      const txt = p.textContent.trim();
      if (txt.startsWith("Sono Giuseppe D") || txt.startsWith("I’m Giuseppe D") || txt.startsWith("I'm Giuseppe D")) {
        p.setAttribute("data-i18n", "contact.bio1");
      } else if (txt.startsWith("Mi definisco un Multidisciplinary") || txt.startsWith("I define myself as a Multidisciplinary")) {
        p.setAttribute("data-i18n", "contact.bio2");
      }
    });
    bind('main a[href$=".pdf"]', "contact.cv");
    bind("footer p", "contact.heading", 0);
  }
}

function syncNavLinks(activeLang) {
  document.querySelectorAll('a[href^="contact.html"], a[href^="index.html"]').forEach((link) => {
    const rawHref = link.getAttribute("href");
    const [baseWithQuery, hashPart] = rawHref.split("#");
    const basePage = baseWithQuery.split("?")[0];
    const params = new URLSearchParams();
    params.set("lang", activeLang);
    if (isNdaUnlocked) {
      params.set("access", NDA_ACCESS_KEY);
    }
    const updatedHref = `${basePage}?${params.toString()}${hashPart ? `#${hashPart}` : ""}`;
    link.setAttribute("href", updatedHref);
  });
}

function applyLanguage(lang) {
  const activeLang = lang === "en" ? "en" : "it";
  const dict = translations[activeLang];

  bindTranslationTargets();

  document.documentElement.lang = activeLang;
  try {
    localStorage.setItem("portfolio-lang", activeLang);
  } catch (_) {}

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict && Object.prototype.hasOwnProperty.call(dict, key)) {
      if (htmlKeys.has(key)) {
        el.innerHTML = dict[key];
      } else {
        el.textContent = dict[key];
      }
    }
  });

  // Aggiorna l'oggetto della mail nel riquadro NDA in base alla lingua
  document.querySelectorAll(".nda-link").forEach((link) => {
    const projectName = link.dataset.project || "Project";
    const subject =
      activeLang === "it"
        ? `Richiesta informazioni: ${projectName}`
        : `Project inquiry: ${projectName}`;
    link.setAttribute(
      "href",
      `mailto:giuseppe.d.000@gmail.com?subject=${encodeURIComponent(subject)}`
    );
  });

  if (langSwitch) {
    langSwitch.querySelectorAll(".lang-opt").forEach((opt) => {
      opt.classList.toggle("is-active", opt.dataset.lang === activeLang);
    });
  }

  const isDark =
    document.body.classList.contains("dark-theme") ||
    document.documentElement.classList.contains("dark-theme");
  updateThemeToggleLabel(isDark, activeLang);

  syncNavLinks(activeLang);
}

applyLanguage(currentActiveLang);

window.addEventListener("pageshow", () => {
  currentActiveLang = getInitialLanguage();
  applyLanguage(currentActiveLang);
});

if (langSwitch) {
  langSwitch.addEventListener("click", (e) => {
    const clickedOpt = e.target.closest(".lang-opt");
    const nextLang = clickedOpt
      ? clickedOpt.dataset.lang
      : currentActiveLang === "it"
      ? "en"
      : "it";

    if (nextLang !== currentActiveLang) {
      currentActiveLang = nextLang;
      applyLanguage(currentActiveLang);
    }
  });

  langSwitch.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      currentActiveLang = currentActiveLang === "it" ? "en" : "it";
      applyLanguage(currentActiveLang);
    }
  });
}

// ==========================================
// TRACCIAMENTO PROVENIENZA DA CONTACT & INTRO GRID
// ==========================================
if (!document.querySelector(".project-index")) {
  try {
    sessionStorage.setItem("portfolio-from-contact", "1");
  } catch (_) {}
}

function runEditorialGridIntro() {
  const root = document.documentElement;
  if (!root.classList.contains("intro-animating")) return;

  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "intro-grid-overlay");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");

  const eyebrowEl = document.querySelector(".intro .eyebrow");
  const h1El = document.querySelector(".intro h1");
  const indexLabelEl = document.querySelector(".index-label");
  const projectIndexEl = document.querySelector(".project-index");
  const footerEl = document.querySelector("footer");
  const footerBottomEl = document.querySelector(".footer-bottom");

  // Definizione dinamica delle guide (così possono ricalcolarsi al resize / full screen)
  const lineSpecs = [];

  // 1. Guide verticali: margini laterali + colonne interne
  [0, 0.25, 0.5, 0.75, 1].forEach((ratio) => {
    lineSpecs.push({ kind: "vertical", ratio });
  });

  // 2. Guide orizzontali allineate alle righe reali del layout
  lineSpecs.push({ kind: "h-header" });
  if (eyebrowEl) lineSpecs.push({ kind: "h-bottom", el: eyebrowEl });
  if (h1El) lineSpecs.push({ kind: "h-bottom", el: h1El });
  if (indexLabelEl) {
    lineSpecs.push({ kind: "h-top", el: indexLabelEl });
    lineSpecs.push({ kind: "h-bottom", el: indexLabelEl });
  }

  projects.forEach((proj) => {
    if (parseFloat(getComputedStyle(proj).borderBottomWidth) > 0) {
      lineSpecs.push({ kind: "h-bottom", el: proj });
    }
  });

  // Rileva la riga reale sopra il footer (su footer o .footer-bottom)
  let hasFooterTopLine = false;
  [footerEl, footerBottomEl].forEach((el) => {
    if (!el) return;
    if (parseFloat(getComputedStyle(el).borderTopWidth) > 0) {
      lineSpecs.push({ kind: "h-top", el });
      hasFooterTopLine = true;
    }
  });
  if (!hasFooterTopLine && (footerBottomEl || footerEl)) {
    lineSpecs.push({ kind: "h-top", el: footerBottomEl || footerEl });
  }

  // 3. Guide diagonali (solo a tutta pagina)
  lineSpecs.push(
    { kind: "diag-screen-1" },
    { kind: "diag-screen-2" }
  );

  // Mescola casualmente l'ordine di ingresso delle linee (Fisher-Yates)
  for (let i = lineSpecs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lineSpecs[i], lineSpecs[j]] = [lineSpecs[j], lineSpecs[i]];
  }

  // Crea gli elementi SVG con ritardo progressivo e direzione alternata
  const renderedLines = lineSpecs.map((spec, idx) => {
    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("pathLength", "1");
    line.style.transitionDelay = `${idx * 55}ms`;
    svg.appendChild(line);
    return {
      line,
      spec,
      reverse: Math.random() > 0.5
    };
  });

  document.body.appendChild(svg);

  // Ricalcola le coordinate esatte in base alle dimensioni correnti (desktop e mobile)
  const updateGridGeometry = () => {
    const svgRect = svg.getBoundingClientRect();
    const vw = svgRect.width || document.documentElement.clientWidth;
    const vh = svgRect.height || window.innerHeight;
    if (!vw || !vh) return;

    svg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);

    // Ricava i margini orizzontali reali della gabbia (5% desktop, 4% mobile)
    let leftX = vw * (window.innerWidth <= 900 ? 0.04 : 0.05);
    let rightX = vw - leftX;
    if (projectIndexEl) {
      const idxRect = projectIndexEl.getBoundingClientRect();
      const idxStyle = getComputedStyle(projectIndexEl);
      const padL = parseFloat(idxStyle.paddingLeft) || 0;
      const padR = parseFloat(idxStyle.paddingRight) || 0;
      if (idxRect.left > 1) {
        leftX = idxRect.left;
        rightX = idxRect.right;
      } else if (padL > 1) {
        leftX = padL;
        rightX = vw - padR;
      } else if (indexLabelEl) {
        const labelStyle = getComputedStyle(indexLabelEl);
        const labelPadL = parseFloat(labelStyle.paddingLeft) || 0;
        const labelPadR = parseFloat(labelStyle.paddingRight) || 0;
        if (labelPadL > 1) {
          leftX = labelPadL;
          rightX = vw - labelPadR;
        }
      }
    }

    const innerWidth = rightX - leftX;
    const headerBottom = header ? header.getBoundingClientRect().bottom : 50;

    renderedLines.forEach(({ line, spec, reverse }) => {
      let x1 = 0;
      let y1 = 0;
      let x2 = 0;
      let y2 = 0;

      switch (spec.kind) {
        case "vertical": {
          const x = leftX + innerWidth * spec.ratio;
          x1 = x;
          y1 = 0;
          x2 = x;
          y2 = vh;
          break;
        }
        case "h-header": {
          x1 = 0;
          y1 = headerBottom;
          x2 = vw;
          y2 = headerBottom;
          break;
        }
        case "h-top": {
          const y = spec.el.getBoundingClientRect().top;
          x1 = 0;
          y1 = y;
          x2 = vw;
          y2 = y;
          break;
        }
        case "h-bottom": {
          const y = spec.el.getBoundingClientRect().bottom;
          x1 = 0;
          y1 = y;
          x2 = vw;
          y2 = y;
          break;
        }
        case "diag-screen-1":
          x1 = 0;
          y1 = 0;
          x2 = vw;
          y2 = vh;
          break;
        case "diag-screen-2":
          x1 = vw;
          y1 = 0;
          x2 = 0;
          y2 = vh;
          break;
      }

      line.setAttribute("x1", reverse ? x2 : x1);
      line.setAttribute("y1", reverse ? y2 : y1);
      line.setAttribute("x2", reverse ? x1 : x2);
      line.setAttribute("y2", reverse ? y1 : y2);
    });
  };

  updateGridGeometry();

  // Aggiornamento fluido durante transizioni full screen, resize, rotazione e caricamento font
  let resizeRaf = null;
  const scheduleGeometryUpdate = () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      updateGridGeometry();
      resizeRaf = null;
    });
  };

  window.addEventListener("resize", scheduleGeometryUpdate);
  window.addEventListener("orientationchange", scheduleGeometryUpdate);
  document.addEventListener("fullscreenchange", scheduleGeometryUpdate);
  document.addEventListener("webkitfullscreenchange", scheduleGeometryUpdate);

  let resizeObserver = null;
  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(scheduleGeometryUpdate);
    resizeObserver.observe(svg);
    if (projectIndexEl) resizeObserver.observe(projectIndexEl);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleGeometryUpdate);
  }

  // Fase 1: disegna le guide magenta una dopo l'altra in ordine casuale
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      updateGridGeometry();
      svg.classList.add("is-drawing");
    });
  });

  // Helper per far scattare i moduli a ritmo netto
  const revealStep = (elements, delayMs) => {
    setTimeout(() => {
      elements.forEach((el) => {
        if (el) el.classList.add("is-revealed");
      });
    }, delayMs);
  };

  // Fase 2: scatto tipografico modulo dopo modulo
  revealStep(
    [
      header,
      document.querySelector(".site-header .wordmark"),
      document.querySelector(".site-header .header-controls")
    ],
    1250
  );

  revealStep([eyebrowEl], 1360);
  revealStep([h1El], 1470);
  revealStep([document.querySelector(".intro-bottom p")], 1580);

  revealStep(
    [
      projectIndexEl,
      indexLabelEl,
      ...document.querySelectorAll(".index-label span")
    ],
    1690
  );

  projects.forEach((proj, idx) => {
    revealStep([proj, proj.querySelector("summary")], 1780 + idx * 55);
  });

  const lastProjectDelay = 1780 + projects.length * 55;
  revealStep([footerEl, footerBottomEl], lastProjectDelay);

  // Fase 3: le guide magenta dissolvono dolcemente
  const fadeLinesDelay = lastProjectDelay + 120;
  setTimeout(() => {
    svg.classList.add("is-fading");
  }, fadeLinesDelay);

  // Fase 4: pulizia finale e rimozione listener
  setTimeout(() => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    window.removeEventListener("resize", scheduleGeometryUpdate);
    window.removeEventListener("orientationchange", scheduleGeometryUpdate);
    document.removeEventListener("fullscreenchange", scheduleGeometryUpdate);
    document.removeEventListener("webkitfullscreenchange", scheduleGeometryUpdate);
    if (resizeObserver) resizeObserver.disconnect();

    svg.remove();
    root.classList.remove("intro-animating");
    document.querySelectorAll(".is-revealed").forEach((el) => {
      el.classList.remove("is-revealed");
    });
  }, fadeLinesDelay + 800);
}

runEditorialGridIntro();
