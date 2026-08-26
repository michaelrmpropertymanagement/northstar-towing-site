# NorthStar Towing — Website

A static site (plain HTML/CSS/JS, no build step, no dependencies) for NorthStar Towing
of Pelham, NH. Built from the Website Description doc, then expanded with research into
what the strongest towing sites do (and what the local competitors are missing).

## What makes this build stand out

Competitor research (Woburn/Murray's, All Tow NH, Toupin, MG Towing) showed none of the
local reference sites have: an online request form, an FAQ, a how-it-works section,
safety guidance, or a service-area map. This site has all five, plus:

- **Animated brand illustration** — a custom NorthStar flatbed truck (SVG, in brand
  colors) that drives into the hero on load, cruises across road-divider bands, and
  idles in the services page scene. Wheels spin, the beacon pulses. Zero external assets.
- **A full motion system** — staggered scroll reveals, animated stat counters, a
  self-drawing "how it works" connector line, twinkling star fields, rotating star
  watermarks, a service marquee, review autoplay with a progress bar, button sheen
  sweeps, a ringing-phone wiggle on call buttons, and a shrinking sticky header.
- **Motion done responsibly** — everything is transform/opacity-only, fires once via
  IntersectionObserver, respects `prefers-reduced-motion`, stays visible if JS never
  loads, and a floating pause button (bottom-left) stops all looping animation
  (WCAG 2.2.2).
- **"Use my current location"** on the tow form — grabs a GPS pin and a Google Maps
  link into the pickup field, for people who don't know where they broke down.
- **FAQ with schema markup** — seven honest answers to the questions stranded people
  actually ask, marked up as FAQPage JSON-LD for Google.
- **"While You Wait" safety section** — genuinely useful, differentiating, and good SEO.

---

## Run it locally

There's no Node or Python on this machine, so a small PowerShell static server is included:

```bash
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Then open <http://localhost:8080>. Ctrl+C to stop. Change the port with `-Port 3000`.

You can also just double-click `index.html` — everything works from `file://` except the
embedded maps.

---

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Homepage — animated hero, marquee, stats, services, how-it-works, reviews, service area, about teaser, safety tips, FAQ, contact |
| `request-tow.html` | The full tow request form, with GPS location helper |
| `services.html` | Each service with its own section + animated truck scene |
| `service-area.html` | Regional coverage + map + highways, no giant town list |
| `about.html` | Luke & Gianni, the story, values |
| `reviews.html` | Review cards + "leave a review" |
| `contact.html` | Phone, email, hours, socials, map |
| `assets/css/styles.css` | All styling, including the motion layer (documented inline) |
| `assets/js/main.js` | Nav, reveals, counters, FAQ, rotator, form logic, geolocation, motion pause |
| `assets/img/logo.png` | Logo, cropped, transparent background |
| `assets/img/logo-white.png` | White knockout version, for navy backgrounds |
| `assets/img/tow-truck.svg` | Standalone copy of the truck illustration (pages use inline copies so the pause control can reach the wheels) |

---

## ⚠️ Placeholders that MUST be replaced before launch

These are fake. The site will look finished but be wrong if these ship as-is.

### 1. ~~Phone number~~ — DONE

The real number, **(603) 508-2500**, is now live on every page: display text, `tel:` links,
and the JSON-LD `telephone` field. (The tow form's phone field shows `(603) 555-0123` as its
example placeholder on purpose — that's the customer's own number field, not ours.)

### 2. Email — `dispatch@northstartowingnh.com`

Not a real mailbox yet. Once the domain is purchased on Porkbun, set up their **free email
forwarding** (Domain → Email Forwarding) so this address forwards to Luke's real inbox —
then the address on the site becomes real without changing anything.

### 3. Facebook & Instagram links

Currently point at `facebook.com` / `instagram.com` homepages. Search for
`https://www.facebook.com/` and `https://www.instagram.com/` and swap in the real profile URLs.

### 4. Reviews — **do not ship the placeholders**

The review text on `index.html` and `reviews.html` says "Placeholder" on purpose. I did not
invent customer quotes, because publishing made-up testimonials for a real business is both
misleading to customers and against Google's review policies.

Replace them with genuine reviews as they come in. The homepage rotator cycles through however
many `<blockquote class="review">` blocks you add; the reviews page is a normal card grid.

### 5. The tow request form is not connected yet

`request-tow.html` has `action="REPLACE_WITH_FORM_ENDPOINT"`. Until that's a real URL, submitting
shows an honest error telling the customer to call instead — it does **not** show a fake
"we got it" message.

To connect it, pick a form service and paste its endpoint into the `action` attribute:

- **Formspree** (formspree.io) — free tier ~50 submissions/mo. File uploads need a paid plan.
- **Web3Forms** (web3forms.com) — free, supports file uploads. Good fit here.
- **Netlify Forms** — free if hosted on Netlify. Add `netlify` + `data-netlify="true"` to the
  `<form>` tag instead of an action URL.

The form already sends readable field names ("Pickup Location", "Vehicle Make"), so the email
Luke receives will be legible without any extra config. A honeypot field blocks basic spam bots.

### 6. ~~Service list~~ — CONFIRMED

Luke confirmed: roadside assistance, **light and medium duty towing**, lockout service,
jump starts, 24/7 towing. The site also keeps flat tire changes, fuel delivery,
winch-outs/recovery, and accident/junk removal (standard roadside services, kept per
Luke's "whatever makes sense"). A dedicated **Light & Medium Duty Towing** section is now
on the services page — few local competitors advertise medium duty, so it's a
differentiator. Still worth asking Luke someday: flatbed vs. wheel-lift specifics,
motorcycle transport, and any motor-club contracts.

### 6a. Claims for Luke to confirm before launch

A few phrases on the site are standard positioning that Luke needs to be able to stand behind:

- "**Licensed & insured**" (hero, trust points) — confirm licensing/insurance status. If he
  carries on-hook/garagekeepers coverage, saying so explicitly is a strong trust signal.
- "**A real person answers, day or night**" (hero) — only keep if the phone really is
  answered 24/7 by a person.
- "**The price we quote is the price you pay**" (FAQ) — confirm this is how he quotes.
- The **FAQ answers** are honest industry-generic answers. Have Luke read all seven and
  adjust anything that doesn't match how NorthStar actually operates.
- **Payment methods** aren't listed anywhere yet because we don't know what he accepts —
  once known, add them to the contact page and footer (customers ask constantly).

### 7. Truck photos

**Update:** the services page now has photos in every section (badge + 7 photos, added from
the "Photos to use for the website Service page in order" folder). Several look like generic
stock imagery — confirm Luke has the rights/licenses to use them commercially before treating
them as permanent, and swap in real NorthStar shots as they're taken. The spots still waiting
on REAL NorthStar truck photos: the homepage hero background, the homepage about teaser, and
the About page scene.

Every dark diagonal-striped box is a photo slot waiting for a real image. The Website Description
was emphatic about using real photos of the trucks, Luke and Gianni rather than stock — that's
the single biggest visual upgrade left.

**To add the hero photo:** drop the image at `assets/img/hero-truck.jpg`, then in
`assets/css/styles.css` find the `.hero` rule and set:

```css
--hero-photo: url("../img/hero-truck.jpg");
```

The navy gradient overlay is already layered on top so white text stays readable over any photo.

**For the other slots:** replace `<div class="svc__media photo-slot">…</div>` with
`<div class="svc__media"><img src="assets/img/your-photo.jpg" alt="Description"></div>`.

Shoot landscape/horizontal where possible, and resize to ~1600px wide before uploading so the
site stays fast on a phone with bad signal.

---

## What's already handled

- **Mobile first** — sticky Call Now / Request a Tow bar fixed to the bottom of every page,
  collapsing nav, full-width tap targets, no horizontal scroll at any width.
- **Phone number everywhere** — header, hero, contact cards, footer, mobile bar, every CTA band.
- **SEO** — unique title + meta description per page, canonical URLs, Open Graph tags,
  `LocalBusiness` + `FAQPage` structured data, `robots.txt`, `sitemap.xml`, semantic headings,
  highway-corridor keywords (I-93, I-495, Route 3) on the service-area page.
- **Accessibility** — skip link, visible focus rings, ARIA labels on the nav and form groups,
  `prefers-reduced-motion` fully respected, a pause button for looping animation, content
  visible even if JavaScript fails to load.
- **Form UX** — conditional follow-up questions, drag-and-drop photo previews with per-file
  removal, GPS location helper, client-side validation, honest confirmation wording that
  doesn't promise a dispatch.
- **Performance** — no frameworks, no external JS, transform/opacity-only animation, one
  observer per concern, fonts preconnected. The whole site is a few hundred KB.

## Motion inventory (for tuning later)

| Where | What moves |
| --- | --- |
| Hero | Content rises in sequence; truck drives in, wheels spinning, road dashes scrolling, then parks; star field twinkles; big star rotates slowly |
| Marquee | Service names scroll continuously (pauses on hover + via pause button) |
| Stats band | Numbers count up when scrolled into view |
| Section reveals | Fade + small rise, staggered across card grids, directional on 2-column splits (desktop only) |
| Road dividers | Truck drives across on loop (homepage + services) |
| How it works | Red connector line draws itself; numbered circles pop in sequence |
| Reviews | Rotator autoplays with a progress bar; pauses on hover/focus |
| FAQ | Smooth accordion with rotating chevron |
| Buttons | Sheen sweep on hover; phone icons do a ring wiggle every ~5s |
| Header | Shrinks and gains shadow after scrolling |

All of it stops under `prefers-reduced-motion`, and the floating ⏸ button (bottom-left on
pages with looping motion) lets anyone pause the ambient animation.

---

## Going live (when you're ready)

1. **Buy the domain** — **northstartowingnh.com** on Porkbun (checked available 2026-08-18;
   northstartowing.com and .net are taken by other companies). Turn on auto-renew and the free
   WHOIS privacy. Every canonical URL, the sitemap, and the email address on the site already
   assume this domain; if a different name ends up being purchased, find and replace
   `northstartowingnh.com` across the `.html` files, `sitemap.xml`, and `robots.txt`.
2. **Host it** — Cloudflare Pages or Netlify, both free for a site this size. Drag the folder in,
   or connect a GitHub repo for automatic deploys on every change.
3. **Google Business Profile** — for a local towing company this matters more than the website
   for showing up in "towing near me". Free, and it's what feeds the map results.
4. **Google Search Console** — submit the sitemap so pages get indexed.
