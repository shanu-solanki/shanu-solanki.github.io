/* Vanilla JavaScript. No external dependencies or build step. */
(() => {
    "use strict";
    const root = document.documentElement;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    const storageKey = "ss-portfolio-theme";
    const paletteKey = "ss-portfolio-palette";
    const preferencesEnabled = root.dataset.themeControls !== "off";
    const palettes = {
        emerald: {
            name: "Midnight Emerald",
            light: "#f5fbfa",
            dark: "#0a1d1a",
        },
        sapphire: {
            name: "Corporate Sapphire",
            light: "#f5f8fe",
            dark: "#0f1829",
        },
        copper: {
            name: "Electric Tangerine",
            light: "#f8f9fc",
            dark: "#17191f",
        },
        violet: { name: "Royal Violet", colour: "#7658DF" },
        ocean: { name: "Ocean Blue", colour: "#087DBB" },
        rose: { name: "Crimson Rose", colour: "#C83E69" },
        slate: { name: "Slate & Steel", colour: "#526B89" },
        amber: { name: "Amber Gold", colour: "#C48A15" },
        custom: { name: "Custom Colour" },
    };
    const customKey = "ss-portfolio-custom-colour";
    const generatedProperties = new Set();
    let customColour = "#159A78";
    function normalizeHex(value) {
        const clean = String(value || "")
            .trim()
            .replace(/^#/, "");
        if (/^[0-9a-f]{6}$/i.test(clean)) return "#" + clean.toUpperCase();
        if (/^[0-9a-f]{3}$/i.test(clean))
            return (
                "#" +
                [...clean]
                    .map((c) => c + c)
                    .join("")
                    .toUpperCase()
            );
        return null;
    }
    // If the theme controls are disabled, honour the HTML defaults and ignore
    // all old colour/appearance choices saved by a previous visit.
    if (preferencesEnabled) {
        try {
            const savedPalette = localStorage.getItem(paletteKey);
            if (Object.hasOwn(palettes, savedPalette)) {
                root.dataset.palette = savedPalette;
            }
            const savedTheme = localStorage.getItem(storageKey);
            if (savedTheme === "light" || savedTheme === "dark") {
                root.dataset.theme = savedTheme;
            }
            customColour =
                normalizeHex(localStorage.getItem(customKey)) || customColour;
        } catch (_) {}
    }
    if (!Object.hasOwn(palettes, root.dataset.palette)) {
        root.dataset.palette = "emerald";
    }
    root.dataset.theme = root.dataset.theme === "dark" ? "dark" : "light";
    function channels(hex) {
        return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    }
    function mix(first, second, fraction) {
        const a = channels(first),
            b = channels(second);
        return (
            "#" +
            a
                .map((v, i) =>
                    Math.round(v * (1 - fraction) + b[i] * fraction)
                        .toString(16)
                        .padStart(2, "0"),
                )
                .join("")
        );
    }
    function luminance(hex) {
        return channels(hex)
            .map((v) => v / 255)
            .map((v) =>
                v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
            )
            .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    }
    function contrast(a, b) {
        const l = [luminance(a), luminance(b)].sort((x, y) => x - y);
        return (l[1] + 0.05) / (l[0] + 0.05);
    }
    function readable(seed, surfaces, target, toward) {
        for (let n = 0; n <= 100; n += 2) {
            const next = mix(seed, toward, n / 100);
            if (surfaces.every((surface) => contrast(next, surface) >= target))
                return next;
        }
        return toward;
    }
    function bestInk(colour) {
        return contrast(colour, "#ffffff") >= contrast(colour, "#000000")
            ? "#ffffff"
            : "#000000";
    }
    // Create a full, coherent theme from one colour, not just a button tint.
    // Contrast-adjusted heading and icon colours remain legible in both appearances.
    function buildPalette(seed, dark) {
        const neutral = dark ? "#11151d" : "#fafbfd";
        const bg = mix(neutral, seed, dark ? 0.045 : 0.025);
        const paper = dark ? mix("#20252e", seed, 0.075) : "#ffffff";
        const soft = dark
            ? mix("#191e27", seed, 0.075)
            : mix("#f3f5f9", seed, 0.045);
        const hero = dark
            ? mix("#222831", seed, 0.14)
            : mix("#f5f7fa", seed, 0.065);
        const accentSoft = dark
            ? mix("#20252e", seed, 0.21)
            : mix("#ffffff", seed, 0.12);
        const accent = readable(
            seed,
            [bg, paper, soft, hero, accentSoft],
            4.5,
            dark ? "#ffffff" : "#000000",
        );
        const accentHover = mix(accent, dark ? "#ffffff" : "#000000", 0.1);
        const ink = dark ? "#f2f5fa" : "#17212f";
        const text = dark ? "#d5dce7" : "#344252";
        const muted = dark ? "#bac5d4" : "#536171";
        const subtle = dark ? "#aebaca" : "#5c6979";
        const border = dark
            ? mix("#363f4c", seed, 0.14)
            : mix("#dce2eb", seed, 0.13);
        const actionFill = readable(
            seed,
            [bg, paper, hero],
            3,
            dark ? "#ffffff" : "#000000",
        );
        const actionInk = bestInk(actionFill);
        const actionHover = mix(
            actionFill,
            actionInk === "#ffffff" ? "#000000" : "#ffffff",
            0.12,
        );
        const artStart = mix("#19222c", seed, 0.3),
            artEnd = mix("#0c1018", seed, 0.09);
        const footerStart = mix("#19222c", seed, 0.19),
            footerEnd = mix("#0c1018", seed, 0.06);
        const highlight = readable(
            mix(seed, "#ffffff", 0.38),
            [artStart, artEnd, footerStart, footerEnd],
            4.5,
            "#ffffff",
        );
        return {
            "--bg": bg,
            "--paper": paper,
            "--soft": soft,
            "--hero": hero,
            "--ink": ink,
            "--text": text,
            "--muted": muted,
            "--subtle": subtle,
            "--accent": accent,
            "--accent-hover": accentHover,
            "--accent-soft": accentSoft,
            "--border": border,
            "--header": bg,
            "--focus": accent,
            "--shadow": dark
                ? "0 12px 38px rgba(0,0,0,.16)"
                : "0 12px 38px rgba(22,33,48,.07)",
            "--shadow-hover": dark
                ? "0 18px 52px rgba(0,0,0,.24)"
                : "0 18px 52px rgba(22,33,48,.12)",
            "--brand-start": seed,
            "--brand-end": mix(seed, "#ffffff", 0.3),
            "--brand-accent": highlight,
            "--palette-ring": seed,
            "--art-start": artStart,
            "--art-middle": mix(artStart, artEnd, 0.5),
            "--art-end": artEnd,
            "--art-stroke": mix(artStart, highlight, 0.43),
            "--art-highlight": highlight,
            "--art-muted": "#e4e9f0",
            "--footer-start": footerStart,
            "--footer-end": footerEnd,
            "--footer-rule": mix(footerStart, highlight, 0.26),
            "--footer-text": "#d2dbe7",
            "--footer-highlight": highlight,
            "--button-dark-ink": actionInk,
            "--action-fill": actionFill,
            "--action-hover": actionHover,
            "--action-ink": actionInk,
            "--logo-ink": actionInk,
            "--logo-secondary": highlight,
        };
    }
    function updateThemeMeta() {
        const palette = palettes[root.dataset.palette] || palettes.emerald;
        const colour =
            root.style.getPropertyValue("--bg") ||
            palette[root.dataset.theme] ||
            palette.light;
        themeMeta?.setAttribute("content", colour);
    }
    function renderPalette() {
        generatedProperties.forEach((name) => root.style.removeProperty(name));
        generatedProperties.clear();
        const selected = root.dataset.palette;
        const seed =
            selected === "custom" ? customColour : palettes[selected]?.colour;
        if (seed) {
            const variables = buildPalette(seed, root.dataset.theme === "dark");
            Object.entries(variables).forEach(([name, value]) => {
                root.style.setProperty(name, value);
                generatedProperties.add(name);
            });
        }
        updateThemeMeta();
    }

    // Run immediately when this script is loaded in the head, before the CSS
    // and body content render. The theme no longer depends on the switcher.
    renderPalette();

    function initUI() {
        const themeToggle = document.querySelector(".theme-toggle");
        const menuToggle = document.querySelector(".menu-toggle");
        const navigation = document.getElementById("site-nav");
        const navLinks = [...navigation.querySelectorAll('a[href^="#"]')];
        const navBreakpoint = window.matchMedia("(max-width: 1180px)");
        const palettePicker = document.getElementById("palette-picker");
        const paletteToggle = palettePicker?.querySelector("summary");
        const paletteOptions = [
            ...(palettePicker?.querySelectorAll("[data-palette-option]") || []),
        ];
        const customPicker = document.getElementById("custom-color");
        const customHex = document.getElementById("custom-hex");
        const customApply = document.getElementById("apply-custom");
        const customNote = document.getElementById("custom-theme-note");
        const customActive = document.getElementById("custom-active");
        if (customPicker) customPicker.value = customColour;
        if (customHex) customHex.value = customColour;

        if (!preferencesEnabled) {
            palettePicker?.style.setProperty("display", "none", "important");
            themeToggle?.style.setProperty("display", "none", "important");
        }

        function applyPalette(palette, persist = false) {
            const selected = Object.hasOwn(palettes, palette)
                ? palette
                : "emerald";
            root.dataset.palette = selected;
            paletteOptions.forEach((option) => {
                option.setAttribute(
                    "aria-pressed",
                    String(option.dataset.paletteOption === selected),
                );
            });
            if (customActive) customActive.hidden = selected !== "custom";
            const label = "Colour Theme: " + palettes[selected].name;
            paletteToggle?.setAttribute("aria-label", label);
            paletteToggle?.setAttribute("title", label);
            renderPalette();
            if (persist && preferencesEnabled) {
                try {
                    localStorage.setItem(paletteKey, selected);
                } catch (_) {}
            }
        }
        function applyCustom(value) {
            const hex = normalizeHex(value);
            if (!hex) {
                customHex?.setAttribute("aria-invalid", "true");
                if (customNote)
                    customNote.textContent =
                        "Enter a valid hex colour, e.g. #7658DF.";
                return false;
            }
            customHex?.removeAttribute("aria-invalid");
            customColour = hex;
            if (customPicker) customPicker.value = hex;
            if (customHex) customHex.value = hex;
            if (customNote)
                customNote.textContent = "Custom theme applied: " + hex;
            if (preferencesEnabled) {
                try {
                    localStorage.setItem(customKey, hex);
                } catch (_) {}
            }
            applyPalette("custom", true);
            return true;
        }
        applyPalette(root.dataset.palette);
        paletteOptions.forEach((option) =>
            option.addEventListener("click", () => {
                applyPalette(option.dataset.paletteOption, true);
                if (palettePicker) palettePicker.open = false;
                paletteToggle?.focus();
                if (customNote)
                    customNote.textContent =
                        "Choose any colour or enter its hex code.";
            }),
        );
        customPicker?.addEventListener("input", () =>
            applyCustom(customPicker.value),
        );
        customApply?.addEventListener("click", () =>
            applyCustom(customHex.value),
        );
        customHex?.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                applyCustom(customHex.value);
            }
        });
        customHex?.addEventListener("input", () => {
            customHex?.removeAttribute("aria-invalid");
            if (customNote)
                customNote.textContent =
                    "Choose any colour or enter its hex code.";
        });
        document.addEventListener("pointerdown", (event) => {
            if (palettePicker?.open && !palettePicker.contains(event.target))
                if (palettePicker) palettePicker.open = false;
        });
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && palettePicker?.open) {
                if (palettePicker) palettePicker.open = false;
                paletteToggle?.focus();
            }
        });

        function applyTheme(theme, persist = false) {
            const dark = theme === "dark";
            root.dataset.theme = dark ? "dark" : "light";
            const label = dark ? "Switch to light mode" : "Switch to dark mode";
            themeToggle?.setAttribute("aria-label", label);
            themeToggle?.setAttribute("title", label);
            themeToggle?.setAttribute("aria-pressed", String(dark));
            renderPalette();
            if (persist && preferencesEnabled) {
                try {
                    localStorage.setItem(storageKey, root.dataset.theme);
                } catch (_) {}
            }
        }
        applyTheme(root.dataset.theme);
        themeToggle?.addEventListener("click", () => {
            applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
        });

        function setMenu(open, restoreFocus = false) {
            if (open && palettePicker) palettePicker.open = false;
            navigation.classList.toggle("is-open", open);
            menuToggle.setAttribute("aria-expanded", String(open));
            menuToggle.setAttribute(
                "aria-label",
                open ? "Close navigation" : "Open navigation",
            );
            if (restoreFocus) menuToggle.focus();
        }
        palettePicker?.addEventListener("toggle", () => {
            if (palettePicker?.open) setMenu(false);
        });
        menuToggle.addEventListener("click", () => {
            setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
        });
        navLinks.forEach((link) =>
            link.addEventListener("click", () => setMenu(false)),
        );
        document.addEventListener("keydown", (event) => {
            if (
                event.key === "Escape" &&
                menuToggle.getAttribute("aria-expanded") === "true"
            )
                setMenu(false, true);
        });
        document.addEventListener("pointerdown", (event) => {
            if (
                menuToggle.getAttribute("aria-expanded") === "true" &&
                !navigation.contains(event.target) &&
                !menuToggle.contains(event.target)
            )
                setMenu(false);
        });
        navBreakpoint.addEventListener("change", () => setMenu(false));

        const trackedSections = navLinks
            .map((link) => ({
                link,
                section: document.getElementById(link.hash.slice(1)),
            }))
            .filter((item) => item.section);
        let scheduled = false;
        function updateCurrentSection() {
            let active = null;
            const threshold = Math.max(120, window.innerHeight * 0.23);
            trackedSections.forEach((item) => {
                if (item.section.getBoundingClientRect().top <= threshold)
                    active = item;
            });
            navLinks.forEach((link) => {
                if (active?.link === link)
                    link.setAttribute("aria-current", "location");
                else link.removeAttribute("aria-current");
            });
            scheduled = false;
        }
        function onScroll() {
            if (!scheduled) {
                scheduled = true;
                requestAnimationFrame(updateCurrentSection);
            }
        }
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        updateCurrentSection();

        document.getElementById("year").textContent = new Date().getFullYear();

        const contactForm = document.getElementById("contact-form");
        const status = document.getElementById("form-status");
        contactForm.addEventListener("submit", (event) => {
            event.preventDefault();
            if (!contactForm.reportValidity()) return;
            const data = new FormData(contactForm);
            const name = String(data.get("name")).trim();
            const email = String(data.get("email")).trim();
            const project = String(data.get("project")).trim();
            const message = String(data.get("message")).trim();

            if (!name || !message) {
                const field = contactForm.elements[!name ? "name" : "message"];
                field.setCustomValidity("Please enter more than just spaces.");
                field.reportValidity();
                field.addEventListener(
                    "input",
                    () => field.setCustomValidity(""),
                    {
                        once: true,
                    },
                );
                return;
            }
            const subject = "Portfolio enquiry — " + project;
            const body = [
                "Hi Shanu,",
                "",
                message,
                "",
                "Project type: " + project,
                "Name: " + name,
                "Email: " + email,
            ].join("\n");
            const recipient = "hello.shanusolanki@gmail.com";
            status.hidden = false;
            status.textContent =
                "Your email draft is ready. If your email app does not open, you can contact me directly at " +
                recipient +
                ".";
            window.location.href =
                "mailto:" +
                recipient +
                "?subject=" +
                encodeURIComponent(subject) +
                "&body=" +
                encodeURIComponent(body);
        });
    }

    // The body has not been parsed yet when we initialise the palette.
    // Wait for the document only for UI event handlers.
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initUI, { once: true });
    } else {
        initUI();
    }
})();
