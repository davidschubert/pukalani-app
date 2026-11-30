export default defineAppConfig({
  // App-spezifische Overrides (tiefer Merge, App > Core). Die Marketing-Seite
  // ist öffentlich + datensparsam — Analytics NUR cookielos (Plausible,
  // deshalb auch kein Consent-Banner nötig), kein Auth.
  pukalani: {
    /**
     * SKRIPT-REGEL BLEIBT BEOBACHTEND (SE1 a, 2026-11-30): pukalani.app hat
     * an fast jedem Tag seit dem 2026-11-19 Berichte gezählt (1 bis 9 je Tag,
     * zuletzt 1 am 2026-11-29). Woher sie kommen, steht nur im Fehler-Log der
     * App (`csp.report`) — ungeklärt. Dazu liegt die Site hinter Cloudflare,
     * das eigene Skripte einfügen kann. Scharf erst, wenn die Quelle geklärt
     * ist (`docs/plans/offen/SE1.md`).
     */
    csp: { scripts: 'report-only' },
    /**
     * DIESE APP IST pukalani.app — der Chrome-Layer (packages/marketing) löst
     * seine internen Ziele deshalb INTERN auf, über die Route-Namen dieser App
     * (`faq`, `produkte-slug`, `vs-slug`, …), inklusive der lokalisierten
     * Segmente und Slugs.
     *
     * ÜBERALL SONST (help.pukalani.app) steht der Layer-Default `home: false`,
     * und dieselben Menüpunkte werden zu absoluten URLs auf `siteUrl`. Die
     * Route-Namen gibt es dort nämlich gar nicht — `localePath({ name: 'faq' })`
     * liefert nichts, und vue-router meldet das nur in der Entwicklung.
     *
     * Die übrigen Felder (siteUrl/helpUrl/changelogUrl/statusUrl) stehen im
     * Layer und werden hier bewusst NICHT wiederholt.
     */
    marketing: {
      home: true,
    },
    /**
     * SEITEN 60 s FERTIG HALTEN (Q22, Davids Entscheidung R3 vom 2026-11-21,
     * DECISION-LOG): diese Site hat keine Konten. Regeln und Grenzen: `packages/core/shared/pageCache.ts`.
     */
    pageCache: {
      enabled: true,
    },
    /**
     * Plausible (self-hosted, plausible.hawaii.studio) — cookieloses
     * Tracking, daher bleibt `pukalani.consent` bewusst AUS (kein Banner).
     * v3-Snippet: die Site-Zuordnung zu pukalani.app steckt in der
     * Script-Id (`pa-…`); Outbound-Links/Downloads/Formulare sind
     * serverseitig an dieser Id konfiguriert, nicht im Snippet.
     */
    analytics: {
      enabled: true,
      provider: 'plausible' as const,
      snippet: 'v3' as const,
      src: 'https://plausible.hawaii.studio/js/pa-ZnNaY3DI2-T4g_llEUh5l.js',
    },
    /**
     * KEINE REALTIME (F14, 2026-08-01). Diese Seite ist statisch und kontenlos:
     * sie liest keine Laufzeit-Flags, zeigt keine Anwesenheit und hat keine
     * Session, die widerrufen werden könnte. Über den geerbten core-Layer
     * abonnierte sie trotzdem bei JEDEM Seitenaufruf `app_config` — und zog
     * dafür das 76-kB-Web-SDK nach und öffnete einen Gast-WebSocket zu
     * Appwrite. Die eine Zeile nimmt beides weg (Regel: core/shared/
     * realtimeGate.ts).
     *
     * PREIS, bewusst gezahlt: schaltet jemand die Wartungs-/Registrierungs-
     * Flags um, folgt diese Seite erst beim nächsten Seitenaufbau statt sofort.
     * Sie zeigt keines der beiden an.
     */
    realtime: { enabled: false },
    // STRUKTURIERTE 5xx-ZEILEN (OPS-011, 2026-11-16) — ein täglicher Wächter
    // zählt sie in den pm2-Logs. BEWUSST OHNE Browser-Fehler-Annahme
    // (`clientErrors`): öffentliche Inhaltsseiten ohne Anmeldung, dort käme
    // vor allem Rauschen von Bots und Browser-Erweiterungen.
    observability: { enabled: true },
  },
  ui: {
    // `colors.primary: 'puka'` und `icons.menu` liegen seit der
    // Chrome-Extraktion im LAYER (packages/marketing/app/app.config.ts, dort
    // die Begründung): Palette und Kopfzeile wohnen dort, die Zuordnung folgt
    // ihnen — sonst trüge der Chrome die Marke nur auf dieser einen App.
    button: {
      compoundVariants: [
        {
          // DER GEFÜLLTE CTA — die eine Stelle, an der die Sonne FLÄCHE ist.
          // Nuxt UI setzt dort `text-inverted`, also „das Gegenteil des
          // Modus". Die Fläche ist aber in beiden Modi dieselbe, und auf dem
          // tone-ink-Band meint `inverted` seit B7 etwas anderes als daneben —
          // derselbe Knopf hätte im Dunkelmodus zwei Schriftfarben gehabt.
          // Der Wert steht als --puka-cta-label in puka-theme.css (dort auch
          // die Kontrast-Rechnung). Seit Davids Entscheidung 2026-08-08 ist
          // das in BEIDEN Modi dunkle Tinte — das frühere Weiß im Hellmodus
          // (Bestand der Seite) maß auf der Sonne 1,81:1 und verfehlte AA.
          color: 'primary',
          variant: 'solid',
          class: 'text-(--puka-cta-label)',
        },
        {
          // SEKUNDÄRER CTA auf HELLEM Grund (color="neutral" variant="outline").
          //
          // Kontrast-Zweck (übernommen aus dem alten !important-Block in
          // HeroSection.vue): die Ghost-Variante war dort doppelt schwach —
          // viel zu helle Schrift (unlesbar) UND ohne Kante nicht als Button
          // erkennbar. Deshalb: sichtbare Kante + Ink-Text (hoher Kontrast);
          // beim Hover wechselt NUR die Fläche, nicht die Textfarbe — ein
          // Farbwechsel nach Orange lag mit 2,8:1 unter der Lesbarkeitsschwelle.
          //
          // WARUM `border` UND NICHT nur der Ring: Nuxt UI zeichnet die
          // outline-Variante per Ring (box-shadow, ohne Platzbedarf). Der
          // sekundäre CTA steht neben dem primären — ohne die 1px-Kante ist er
          // 2px kleiner und die beiden Buttons stehen sichtbar ungleich hoch
          // (gemessen: 42px vs. 40px). Der Ring bleibt daneben stehen, genau wie
          // bisher.
          //
          // Die Farbwerte kommen als fertige --puka-cta-*-Tokens aus
          // app/assets/css/puka-theme.css (Tailwind kann für diese App keine
          // eigenen Farb-Utilities bauen — Begründung dort).
          color: 'neutral',
          variant: 'outline',
          class: [
            'font-semibold',
            'text-(--puka-cta-ink)',
            'bg-(--puka-cta-surface)',
            'border border-[color:var(--puka-cta-edge)]',
            'hover:bg-(--puka-cta-surface-hover)',
            'hover:border-[color:var(--puka-cta-edge-hover)]',
            'active:bg-(--puka-cta-surface-hover)',
          ].join(' '),
        },
        // MARKEN-TON AUF HELLEM GRUND = primary-600, NICHT primary-500
        // (Paket 2). `color="primary"` malt --ui-primary = puka-500 (#fbb337,
        // die Sonne) — als FLÄCHE richtig (der CTA), als TEXT auf den hellen
        // tone-*-Flächen unlesbar (Kontrast 1,7:1). Die Alt-Optik benutzte für
        // Text-Akzente konsequent --puka-sun-deep, und das IST puka-600.
        // Deshalb: überall dort, wo Nuxt UI die Primärfarbe als SCHRIFT setzt
        // (link-Buttons, subtle-Badges, subtle-Alerts), eine Stufe tiefer.
        // SEIT 2026-08-08 IST DIE ZAHL DAHINTER STRENGER (Davids Entscheidung,
        // WCAG AA): die REGEL „eine Stufe tiefer als die Fläche" bleibt, aber
        // `primary-600` zeigt im hellen Scope nicht mehr auf puka-600 (#e96c0c,
        // als Schrift nur 2,43–2,83:1 auf den tone-Flächen), sondern auf
        // puka-800 (5,48–6,38:1). Verschoben wird in puka-theme.css, damit
        // diese Klassen unverändert bleiben.
        {
          color: 'primary',
          variant: 'link',
          class: 'text-primary-600 hover:text-primary-700 active:text-primary-700',
        },
        {
          // SEKUNDÄRER CTA auf DUNKLEM Grund (Paket 3). Gegenstück zum
          // outline-Block ganz oben: die Abschluss-CTAs stehen auf `tone-ink`,
          // und dort ist `ghost`+`neutral` in der Voreinstellung `text-muted`
          // (neutral-500) — auf dem dunklen Grund praktisch unlesbar. Der
          // Bestand malte diesen Knopf in --puka-cloud, also nahezu Weiß;
          // `text-inverted` IST im Hellmodus reines Weiß und nimmt einen
          // späteren Palettenwechsel mit.
          // Die Hover-FLÄCHE muss ebenfalls gedreht werden: `hover:bg-elevated`
          // (neutral-100) wäre auf Dunkel ein greller weißer Block.
          color: 'neutral',
          variant: 'ghost',
          class: 'text-inverted hover:bg-inverted/10 hover:text-inverted active:bg-inverted/10',
        },
      ],
    },

    /**
     * BREITE UND RAND DER SEITE (Paket 3) — der eine Container.
     *
     * Jeder Page*-Baustein (PageHero, PageCTA, PageSection) setzt seinen Inhalt
     * in einen `UContainer`. Dessen Voreinstellung (80rem, px-4 sm:px-6 lg:px-8)
     * ist breiter und am Rand unruhiger als der Bestand dieser Seite:
     * `.mkt-inner` = 68rem, Sektionsrand konstant 1,5rem auf allen Breiten.
     * Hier steht der RAND; die BREITE steht als `--ui-container` in
     * puka-theme.css (dort gehört sie hin, weil sie eine Farb-/Maß-Variable des
     * Seiten-Themes ist und nicht eine Klassenkette).
     *
     * WARUM app-weit UND NICHT je Baustein: `UContainer` wird in dieser App
     * ausschließlich von den Marketing-Sektionen benutzt (Kopf, Fuß und
     * CoreErrorPage bauen ihre Breite selbst). Ein `px-6` je Aufrufstelle
     * bekäme das ohnehin nicht sauber hin — `px-6` allein löscht nur `px-4` und
     * ließe `sm:px-6 lg:px-8` stehen (tailwind-merge räumt nur innerhalb
     * derselben Breakpoint-Stufe auf).
     */
    container: {
      // `lg:px-6` muss dabeistehen: die Vorgabe hebt den Rand ab 1024px auf
      // 2rem, und eine unpräfixierte Klasse kommt in Tailwinds Ausgabe VOR den
      // Breakpoint-Klassen — sie könnte `lg:px-8` gar nicht schlagen.
      // (`sm:px-6` der Vorgabe ist zufällig schon der richtige Wert.)
      base: 'w-full max-w-(--ui-container) mx-auto px-6 lg:px-6',
    },

    /**
     * OPTIK-VERTRAG DER HEROS (Paket 3) — EINE Stelle für acht Kopfbereiche.
     *
     * Der Bestand war achtmal derselbe handgeschriebene Kopf: Sektion mit
     * `tone-*`-Grund und `clamp()`-Polsterung, darin ein 46rem-Textblock aus
     * Kicker · H1 · Lead. Ab jetzt ist das `UPageHero`.
     *
     * WARUM DIE MASSE AN JEDEM BREAKPOINT WIEDERHOLT WERDEN (`sm:`, `lg:`):
     * die Vorgaben sind selbst gestuft (`py-24 sm:py-32 lg:py-40`,
     * `text-5xl sm:text-7xl`). tailwind-merge räumt nur INNERHALB einer Stufe
     * auf, und eine unpräfixierte Klasse steht in Tailwinds Ausgabe VOR den
     * Breakpoint-Klassen — sie könnte `sm:text-7xl` also selbst dann nicht
     * schlagen, wenn sie überlebt. Der WERT steht deshalb einmal als
     * `--mkt-*`-Variable in puka-theme.css; hier wiederholt sich nur die Stufe.
     *
     * WARUM `compoundVariants` UND NICHT NUR `slots` (Lehre aus Paket 2):
     * `slots` landen VOR den Varianten in der Klassenkette. Alles, was eine
     * Variante ebenfalls setzt — Ausrichtung (`orientation`), Beschreibungs-
     * Abstand (`title`) — muss deshalb hierher, sonst entscheidet die
     * Reihenfolge und damit der Zufall.
     */
    pageHero: {
      slots: {
        // Die puka-Lichtkreise sind absolut positioniert und dürfen über den
        // Sektionsrand hinaus gerechnet, aber nicht gezeichnet werden
        // (Bestand: `overflow: clip` an jeder Hero-Sektion).
        root: 'overflow-clip',
        // `relative` ist PFLICHT, nicht Kosmetik: der Lichtkreis liegt als
        // absolut positioniertes Geschwister VOR dem Container im DOM.
        // Positionierte Elemente malen über nicht-positionierte Blöcke — ohne
        // `relative` läge der Glow ÜBER der Überschrift.
        container: [
          'relative',
          'pt-(--mkt-hero-pt) sm:pt-(--mkt-hero-pt) lg:pt-(--mkt-hero-pt)',
          'pb-(--mkt-hero-pb) sm:pb-(--mkt-hero-pb) lg:pb-(--mkt-hero-pb)',
          // Bestand `.hero-inner`: 3rem, ab 900px 3,5rem.
          'gap-12 sm:gap-y-12 lg:gap-14',
        ].join(' '),
        // `.mkt-inner.mkt-narrow` = 46rem, mittig — der Textblock der
        // Unterseiten-Heros. Der zweispaltige Startseiten-Hero hebt die
        // Schranke auf (`max-w-none`), weil seine Spalte selbst schon misst.
        //
        // `w-full` ist PFLICHT neben `mx-auto`: der Container ist ab 1024px ein
        // Grid, und ein Grid-Element mit `margin-inline: auto` verliert sein
        // `justify-self: stretch` — es misst sich dann am INHALT. Auf /faq war
        // der Textblock dadurch 656px statt 736px breit und saß 40px zu weit
        // rechts; Seiten mit längerem Text fielen nicht auf, weil sie ohnehin
        // an die Schranke stießen. Mit `w-full` misst er die Spur und wird
        // erst danach von `max-w` beschnitten.
        wrapper: 'mx-auto w-full max-w-[46rem]',
        title: 'text-(length:--mkt-hero-title) sm:text-(length:--mkt-hero-title) font-[850] leading-[1.06] tracking-[-0.02em] text-balance',
        // `.mkt-lead`: 1,05–1,25rem / 1.6 / --puka-ink-soft ≈ `text-toned`
        // (neutral-600, in Paket 2 als Treffer belegt).
        description: 'text-(length:--mkt-lead) sm:text-(length:--mkt-lead) leading-[1.6] text-toned max-w-[42rem]',
        // Der „Augenbrauen"-Bereich über der H1. Er trägt hier NUR den Abstand
        // (Bestand: Kicker, dann H1 mit `margin-top: 0.5rem`) — die Typografie
        // des Kickers steht als `.mkt-kicker` in marketing.css und wird von
        // acht weiteren Sektionen geteilt; eine zweite Definition hier wäre
        // genau die Doppelpflege, die Paket 1/2 abgebaut haben.
        // Jeder Hero füllt den Bereich per `#headline`-SLOT statt per
        // Eigenschaft: die Unterseiten stellen den Zurück-Link über den
        // Kicker, und einen eigenen Slot dafür gibt es nicht (`#top` läge
        // außerhalb des Breiten-Containers).
        headline: 'mb-2',
        // Bestand `.hero-cta`: `margin: 2rem 0 1.75rem`, `gap: 0.85rem`.
        footer: 'mt-8',
        links: 'gap-x-3.5 gap-y-3.5',
      },
      compoundVariants: [
        {
          // Die Heros dieser Seite sind LINKSBÜNDIG. Nuxt UI zentriert die
          // senkrechte Bauform (`wrapper: text-center`, `links: justify-center`,
          // `description: text-balance`) — das ist der Vorgabe-Geschmack für
          // eine Produkt-Landingpage, nicht der dieser Seite: hier steht links
          // der Text und rechts (auf der Startseite) das Produktbild, und die
          // Unterseiten führen mit einem linksbündigen Zurück-Link.
          orientation: 'vertical',
          class: {
            // `lg:grid-cols-1` ist keine Kosmetik: der Container ist ab 1024px
            // ein Grid, und die senkrechte Bauform legt KEINE Spalten fest.
            // Eine implizite Spalte misst sich am Inhalt — der Textblock wurde
            // dadurch so breit wie seine längste Zeile (gemessen: 656px statt
            // 736px) und der Umbruch stand woanders als im Bestand.
            container: 'lg:grid-cols-1',
            wrapper: 'text-left',
            links: 'justify-start',
            description: 'text-pretty',
          },
        },
        {
          // Nuxt UI setzt zwischen Titel und Lead `mt-6` (1,5rem); der Bestand
          // hat dort 1rem (`margin: 0.5rem 0 1rem` an jedem Hero-Titel).
          title: true,
          class: { description: 'mt-4' },
        },
      ],
    },

    /**
     * OPTIK-VERTRAG DER ABSCHLUSS-CTAs (Paket 3) — EINE Stelle für acht Blöcke.
     *
     * Der Bestand war achtmal derselbe dunkle Schlussblock: `tone-ink`,
     * mittig, Zeichen · H2 · Lead · Knopf. Sieben davon teilten sich schon die
     * `.mkt-cta-*`-Klassen in marketing.css, die Startseite hatte ihre eigene
     * Kopie. Ab jetzt ist das `UPageCTA`.
     *
     * `defaultVariants.variant = 'naked'`: die Vorgabe `outline` malt eine
     * eigene Fläche samt Ring — hier malt die `tone-ink`-Klasse (das Bildmotiv
     * der Licht-Dramaturgie, kein UI-Baustein). „naked" heißt auf dieser Seite
     * also: der Grund kommt von der Dramaturgie, die Schrift von hier. Weil
     * ALLE acht Blöcke dunkel sind, sind die hellen Schriftfarben unten an
     * genau diese Variante gebunden und nicht an `slots` — ein späterer heller
     * CTA (`variant="soft"` o. ä.) bekäme dann wieder die Vorgabe-Farben.
     */
    pageCTA: {
      slots: {
        // Der Bestand ist ein randloses Band über die volle Breite; die
        // Vorgabe `rounded-xl` wäre eine schwebende Karte.
        root: 'rounded-none overflow-clip',
        // `relative` aus demselben Grund wie beim Hero (Lichtkreis im
        // `#top`-Slot). Polsterung = `.mkt-cta-block` (senkrecht) bzw. der
        // konstante 1,5rem-Seitenrand der Seite — die Vorgabe zieht ihn ab
        // 640px auf 3rem und ab 1024px auf 4rem hoch.
        container: [
          'relative',
          'py-(--mkt-cta-py) sm:py-(--mkt-cta-py) lg:py-(--mkt-cta-py)',
          'px-6 sm:px-6 lg:px-6',
          'gap-8 sm:gap-8',
        ].join(' '),
        // `.mkt-cta-inner` war `.mkt-inner.mkt-narrow` — 46rem, mittig.
        // `w-full` aus demselben Grund wie beim Hero (siehe dort).
        wrapper: 'mx-auto w-full max-w-[46rem]',
        // `tracking-normal` muss explizit dabeistehen: die Vorgabe zieht die
        // Überschrift mit `tracking-tight` (−0,025em) zusammen, die sieben
        // Unterseiten-CTAs standen im Bestand aber auf normaler Laufweite
        // (gemessen: die Zeile war dadurch 32px schmaler). Der Startseiten-CTA
        // setzt seine eigenen −0,02em wieder darüber.
        title: 'text-(length:--mkt-cta-title) sm:text-(length:--mkt-cta-title) font-[850] tracking-normal text-inverted text-balance',
        // `.mkt-cta-lead` erbt die Grundschriftgröße (1rem); die Vorgabe hebt
        // sie ab 640px auf 1,125rem.
        description: 'text-base sm:text-base',
        // `.mkt-cta-btn { margin-top: 1.75rem }`
        footer: 'mt-7',
        links: 'gap-x-3.5 gap-y-3.5',
      },
      compoundVariants: [
        {
          // Auf dunklem Grund kehren sich die Textfarben um: die Vorgabe
          // `text-muted` (neutral-500) ist dort ein Grau, das kaum vom Grund
          // abhebt. Der Bestand malte den Lead in --puka-mist / 0.85 — reines
          // Weiß bei 80 % trifft denselben Wert und bleibt an der Theme-Achse.
          variant: 'naked',
          class: { description: 'text-inverted/80' },
        },
        {
          // Gleiche Falle wie beim Hero: ohne feste Spaltenzahl misst sich die
          // implizite Grid-Spalte am Inhalt statt an der verfügbaren Breite.
          // `text-pretty` statt `text-balance` am Lead: der Bestand ließ ihn
          // normal umbrechen. `balance` verteilt die Zeilen gleichmäßig und
          // brach den Startseiten-Lead sichtbar früher um („… in 60 Sekunden
          // steht | deine Community" statt „… deine Community. | Kostenlos").
          // Am TITEL bleibt `balance` — dort hatte ihn auch der Bestand.
          orientation: 'vertical',
          class: { container: 'lg:grid-cols-1', description: 'text-pretty' },
        },
        {
          // Bestand: Titel mit `margin-bottom: 0.6rem` zum Lead (Vorgabe: 1,5rem).
          title: true,
          class: { description: 'mt-2.5' },
        },
      ],
      defaultVariants: {
        variant: 'naked',
      },
    },

    /**
     * OPTIK-VERTRAG DER MARKETING-KARTEN (Paket 2) — EINE Stelle für alle.
     *
     * Der Bestand war sechsmal dieselbe handgeschriebene Karte:
     *   background: hsl(0 0% 100% / .55–.65) · border: 1px hsl(ink / .07–.08)
     *   border-radius: 1rem · padding: 1.25–1.5rem
     * Ab jetzt ist das `UPageCard`. WARUM ALS `compoundVariants` UND NICHT ALS
     * `slots`: die gesuchten Eigenschaften (Fläche, Kante) setzt Nuxt UI selbst
     * in der VARIANTE (`outline` = `bg-default ring ring-default`). Ein
     * `slots`-Override landet in der Klassen-Kette VOR den Varianten — welche
     * Farbe gewinnt, entschiede dann tailwind-merge nach Reihenfolge, also
     * Zufall. `compoundVariants` werden hinten angehängt und gewinnen
     * deterministisch. Gleiches Muster wie beim sekundären CTA oben.
     *
     * Gebunden an `variant: 'outline'`, weil das der Default ist: eine Karte
     * ohne `variant`-Prop bekommt die Marketing-Optik automatisch, und wer
     * bewusst `soft`/`solid` wählt, bekommt bewusst etwas anderes.
     *
     * `rounded-lg` (Nuxt-UI-Basis) ist hier bereits 1rem — der Core setzt
     * `--ui-radius: 0.5rem` und Nuxt UI rechnet `lg = ui-radius * 2`. Der
     * Radius braucht deshalb KEINEN Override.
     */
    pageCard: {
      compoundVariants: [
        {
          variant: 'outline',
          class: {
            // Fläche wie im Bestand (hsl(0 0% 100% / .55–.65)) — seit B7 über
            // --puka-card-bg, damit sie im Dunkelmodus nicht weiß bleibt
            // (Begründung an den fünf Flächen in puka-theme.css).
            root: 'bg-(--puka-card-bg)',
            container: 'p-5 sm:p-6',
            // Marketing-Karten tragen kräftigere Titel als Dashboard-Karten
            // (Bestand: 1,1–1,2rem / 700–800). Nuxt-UI-Default wäre 1rem/600.
            title: 'text-lg font-bold',
            // `text-muted` (neutral-500) wäre heller als der Bestand;
            // `text-toned` (neutral-600) trifft --puka-ink-soft praktisch exakt.
            description: 'text-toned',
            leadingIcon: 'size-8 text-primary-600',
          },
        },
        {
          // Die Haarlinie NUR für die gewöhnliche Karte. Der Ring ist bei
          // Nuxt UI auch der Träger der BETONUNG (`highlight` malt
          // `ring-2 ring-primary`) — stünde die Kantenfarbe im Block darüber,
          // überschriebe sie die Betonung und `highlight` wäre wirkungslos
          // (live erwischt auf /de/use-cases/coaches und /de/vs/*).
          // Der Farbwert kommt als fertiges Token aus puka-theme.css (Tailwind
          // kann für diese App keine eigenen Farb-Utilities bauen).
          variant: 'outline',
          highlight: false,
          class: { root: 'ring-[color:var(--puka-card-edge)]' },
        },
      ],
    },

    /**
     * OPTIK-VERTRAG DER PREIS-KARTEN (Paket 4) — EINE Stelle für vier Karten.
     *
     * Der Bestand war `.plan-card`: dieselbe Fläche und Kante wie die
     * `pageCard`-Karten (weiß/0.7 · 1px ink/0.08 · Radius ~1rem), nur mit
     * eigener Polsterung (1,75rem) und eigenem Innenaufbau. Ab jetzt ist das
     * `UPricingPlan` (vier Stück in einem `UPricingPlans`).
     *
     * WARUM ÜBERHAUPT ZENTRAL, wo die Karte nur EINMAL vorkommt: sie kommt
     * viermal vor und sie ist dieselbe Fläche wie `pageCard`. Stünde ihre
     * Fläche im Bauteil, hätte die Seite zwei Orte für dieselbe Aussage
     * „so sieht eine Karte hier aus" — genau die Doppelpflege, die Paket 2
     * abgebaut hat. Die SPALTENZAHL des Rasters bleibt dagegen am Einsatzort
     * (gleiche Trennung wie bei `pageGrid` unten): sie ist Layout dieser einen
     * Sektion, keine Aussage über Karten.
     *
     * WARUM `compoundVariants` UND NICHT `slots` (Lehre aus Paket 2/3):
     * `slots` landen in der Klassenkette VOR den Varianten. Alles, was eine
     * Variante ebenfalls setzt — die Fläche (`variant: outline` = `bg-default
     * ring ring-default`), der Preis-Abstand und die Fußzeile
     * (`orientation: vertical` = `priceWrapper: mt-6`, `footer: justify-end`) —
     * muss deshalb hierher, sonst entscheidet die Reihenfolge und damit der
     * Zufall. Nur was KEINE Variante anfasst (Typografie, Kopfzeile), steht
     * unten als `slots`.
     */
    pricingPlan: {
      slots: {
        // `.plan-tag` — die Ordnungszeile über dem Namen („02 · Beliebt").
        // Sie steht im `#header`-Slot, nicht als `badge`: der Bestand ist eine
        // gesperrte Versalzeile, ein `UBadge` wäre eine gefüllte Pille NEBEN
        // dem Namen. `text-primary-600` ist der Akzent-Ton auf hellem Grund
        // (siehe „Marken-Ton auf hellem Grund" oben — seit 2026-08-08 zeigt
        // die Stufe hell auf puka-800, AA). `min-h-4` hält den Platz frei,
        // damit die Namen auch dann auf einer Höhe stehen, wenn ein Plan
        // später ohne Zeichen auskommt (Bestand: `min-height: 1rem`).
        header: 'min-h-4 text-xs font-bold uppercase tracking-[0.06em] text-primary-600',
        // `.plan-name` 1,3rem/800 (Vorgabe wäre 1,5→1,875rem/600). Die
        // `sm:`-Stufe muss mit — tailwind-merge räumt nur innerhalb einer
        // Stufe auf (gleiche Falle wie bei pageHero/pageCTA oben).
        title: 'text-xl sm:text-xl font-extrabold',
        // `.plan-price` 1,6rem/800 (Vorgabe: 1,875→2,25rem/600).
        price: 'text-2xl sm:text-2xl font-extrabold',
        billing: 'gap-0',
        // DIE ZWEI ZEILEN UNTER DEM PREIS. `billingPeriod` = das Intervall
        // („pro Monat, jährlich abgerechnet"), `billingCycle` = die
        // PAngV-Pflichtangabe. Beide brauchen `whitespace-normal`: die Vorgabe
        // setzt `truncate` und schnitte die lange Intervall-Zeile mit „…" ab.
        // Die Gewichtung ist gegenüber der Vorgabe VERTAUSCHT (dort ist die
        // zweite Zeile die leisere) — der Bestand macht die Pflichtangabe
        // bewusst kräftiger als die Zeile darüber, damit sie nicht als
        // Kleingedrucktes wirkt.
        // /85 STATT /70 (Davids Entscheidung 2026-08-08, WCAG AA): auf der
        // Plan-Karte (weiß/0,7 über tone-dawn-hold, #fefaf5) maß /70 nur
        // 3,47:1, /85 misst 4,90:1. Die Hierarchie bleibt — die PAngV-Zeile
        // darunter steht mit vollem `toned` bei 7,13:1 weiterhin kräftiger.
        billingPeriod: 'whitespace-normal text-xs font-medium text-toned/85',
        billingCycle: 'whitespace-normal text-xs font-semibold text-toned',
        // `.plan-desc` — siehe Begründung am `footer` unten.
        tagline: 'text-base/[1.55] font-normal text-toned',
      },
      compoundVariants: [
        {
          // Fläche + Schnitt der Karte. `p-7` = 1,75rem (Vorgabe: 1,5rem, ab
          // 1024px 2rem, ab 1280px 2,5rem — deshalb auch hier jede Stufe).
          //
          // `grid-rows-[auto_auto_1fr]` ist keine Kosmetik: die Wurzel ist ein
          // Grid aus Kopf (Zeichen), Körper (Name + Preis) und Fuß
          // (Beschreibung + Knopf). Ohne feste Zeilen wären alle drei `auto`,
          // und `align-content: stretch` verteilte den Überschuß GLEICHMÄSSIG
          // auf alle drei — der Preis rutschte je nach Textlänge der Nachbarn
          // auf eine andere Höhe. Mit `1fr` am Fuß nimmt genau er den
          // Überschuß auf: die Preise stehen auf einer Linie, die Knöpfe auch.
          //
          // `gap-1` (0,25rem) ist der Abstand zwischen Preis und Beschreibung
          // (Bestand: `.plan-price { margin-bottom: 0.25rem }`).
          variant: 'outline',
          class: {
            root: 'bg-(--puka-plan-bg) p-7 lg:p-7 xl:p-7 gap-1 grid-rows-[auto_auto_1fr]',
          },
        },
        {
          // Die Haarlinie NUR für die gewöhnliche Karte — gleiche Falle wie
          // bei `pageCard`: der Ring ist auch der Träger der Hervorhebung.
          variant: 'outline',
          highlight: false,
          class: { root: 'ring-[color:var(--puka-card-edge)]' },
        },
        {
          // DIE STUDIO-KARTE (F53, 2026-08-07) — die liegende Zeile unter dem
          // Raster. Sie ist die EINZIGE `subtle`-Karte der Seite, und `subtle`
          // war bis hierher unversorgt: Nuxt UI malt sie als `bg-elevated/50
          // ring ring-default`, also aus der NEUTRAL-Ramp. Beides ist auf
          // dieser Seite die falsche Familie.
          //
          // GEMESSEN auf `tone-dawn-hold`, dem Grund der Preis-Sektion:
          //   hell   Fläche #f7f1e8 gegen die Sektion #fdf0dd = 1,00:1,
          //          Ring #e3e7e8 gegen die Fläche = 1,11:1
          //   dunkel Fläche #2c2926 gegen die Sektion #372a20 = 1,04:1,
          //          Ring gegen die Fläche = 1,03:1
          // Die Karte hatte also in BEIDEN Modi praktisch keinen Rand und kaum
          // eine eigene Fläche — sie stand als Text im Nichts. Im Dunkeln kam
          // dazu, dass eine kühl-graue Fläche auf dem warmen Morgenlicht liegt,
          // während jede andere Karte der Seite aus --puka-paper gemalt ist.
          //
          // Deshalb dieselben zwei Tokens wie überall, nur die LEISESTE der
          // fünf Papier-Flächen: --puka-panel-soft-bg (Deckung 0,5) statt
          // --puka-plan-bg (0,7) der Paket-Karten. Damit bleibt Davids Absicht
          // erhalten — die Studio-Karte setzt sich vom Rasterton ab, sie ist
          // nur nicht länger unsichtbar (danach 1,06:1 hell · 1,16:1 dunkel
          // gegen die Sektion, Kante 1,17:1 · 1,51:1).
          //
          // `divide-*` MUSS mit: die liegende Bauform trennt Körper und Fuß mit
          // einer Linie (`divide-y lg:divide-x`), und die Vorgabe färbt sie in
          // der liegenden Form über einen EIGENEN compoundVariant
          // (`divide-accented`) — eine Kante aus der Neutral-Ramp mitten in der
          // Karte. Unsere Zeile steht dahinter und gewinnt.
          //
          // Kein `highlight: false` daneben (anders als oben): die Studio-Karte
          // reicht die Eigenschaft gar nicht durch, `highlight` ist damit
          // `undefined` — eine Bedingung `highlight: false` träfe NICHT zu und
          // die ganze Regel liefe ins Leere.
          variant: 'subtle',
          class: {
            root: [
              'bg-(--puka-panel-soft-bg)',
              'ring-[color:var(--puka-card-edge)]',
              'divide-[color:var(--puka-card-edge)]',
            ].join(' '),
          },
        },
        {
          // `.plan-featured`: 1px in der Markenfarbe (Vorgabe: `ring-2`) plus
          // der warme Schein darunter. Der Farbwert kommt als fertiges Token
          // aus puka-theme.css (Tailwind kann für diese App keine eigenen
          // Farb-Utilities bauen — Begründung dort).
          highlight: true,
          class: { root: 'ring-1 ring-primary shadow-[0_20px_50px_-24px_var(--puka-plan-glow)]' },
        },
        {
          orientation: 'vertical',
          class: {
            // Der Preis steht im Bestand UNTER dem Namen und die zwei
            // Kleinzeilen unter ihm — die Vorgabe stellt sie NEBEN den Preis
            // (`flex items-center gap-1`) und hält 1,5rem Abstand nach oben
            // (Bestand: 0,5rem).
            priceWrapper: 'mt-2 flex-col items-start gap-0',
            // DIE BESCHREIBUNG STEHT IM FUSS, NICHT ALS `description`.
            // Grund ist die Reihenfolge: `description` rendert VOR dem Preis,
            // der Bestand hat sie DANACH — und das ist kein Geschmack, sondern
            // die Lesbarkeit der Preisspalte (die Preise stehen dann nicht
            // mehr auf einer Höhe, weil die Beschreibungen verschieden lang
            // sind). Der Fuß ist die einzige Stelle nach dem Preis, die freien
            // Text nimmt: `products` wäre eine <ul> und dürfte nur <li>
            // enthalten. `justify-between` setzt die Beschreibung an den
            // Anfang des Fußes und den Knopf ans Ende (Bestand: `.plan-desc
            // { flex: 1 }`); `items-stretch` nimmt die Zentrierung der
            // Vorgabe zurück, `gap-5` ist der Mindestabstand zum Knopf
            // (Bestand: 1,25rem).
            footer: 'justify-between items-stretch gap-5 text-left',
          },
        },
      ],
    },

    /**
     * Raster-Rhythmus der Seite. Nuxt-UI-Default ist `gap-8` (2rem) — die
     * Marketing-Raster standen durchweg auf 1,1rem. Die SPALTENZAHL bleibt
     * bewusst am Einsatzort (die Raster sind 2-, 3- und 4-spaltig), der
     * ABSTAND gehört hierher: er ist der Rhythmus der ganzen Seite.
     */
    pageGrid: {
      base: 'gap-[1.1rem]',
    },

    // Statuspillen: siehe „Marken-Ton auf hellem Grund" oben. `subtle` malt
    // die Schrift in der Basisfarbe — auf Weiß braucht es die 600er/700er
    // Stufe, damit die Pille lesbar bleibt (Bestand: sun-deep bzw. dunkelgrün).
    badge: {
      compoundVariants: [
        { color: 'primary', variant: 'subtle', class: 'bg-primary/20 text-primary-600' },
        { color: 'success', variant: 'subtle', class: 'bg-success/15 text-success-700' },
      ],
    },

    // Hinweis-Callouts: dieselbe Regel. Zusätzlich bleibt der FLIESSTEXT
    // neutral-dunkel (`text-highlighted`) — eine ganze Absatzfläche in der
    // Akzentfarbe wäre lauter als der Bestand, wo nur die Zeile darüber
    // farbig war.
    //
    // NUR `primary`: die Ehrlichkeits-Kästen der Seite (Entwurfs-Hinweis,
    // „Ehrlich zum Import", Early-Access, DSGVO-Disclaimer) sind
    // MARKEN-Hinweise, keine Warnungen — im Bestand allesamt --puka-sun.
    // Ein `warning`-Block stand hier kurz daneben; er ist entfallen, weil
    // kein Alert der Seite ihn benutzt und eine Statusfarbe als Markenton
    // genau die Zweckentfremdung wäre, die die Palette oben abgeschafft hat
    // (auf den kühlen tone-*-Flächen wirkt sie oliv-beige statt warm).
    alert: {
      compoundVariants: [
        {
          color: 'primary',
          variant: 'subtle',
          class: {
            root: 'bg-primary/15 text-highlighted ring-primary/30',
            icon: 'text-primary-600',
            title: 'text-primary-600',
          },
        },
      ],
    },
  },
})
