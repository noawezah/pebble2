"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function CafeMenuIslands({ className, children }: {
  className: string;
  children: ReactNode;
}) {
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const page = pageRef.current;
    const top = page?.querySelector<HTMLElement>("[data-menu-top]");
    const categories = top?.querySelector<HTMLElement>("[data-menu-categories]");
    if (!page || !top || !categories) return;

    const islands = Array.from(page.querySelectorAll<HTMLElement>("[data-menu-island]")).flatMap((card) => {
      const section = card.parentElement;
      const body = card.querySelector<HTMLElement>("[data-menu-island-body]");
      const content = body?.firstElementChild;
      const header = body?.querySelector<HTMLElement>("[data-menu-island-header]");
      const rail = header?.firstElementChild;
      const title = header?.lastElementChild;
      return section && body && content && rail instanceof HTMLElement && title instanceof HTMLElement
        ? [{ section, card, body, content, rail, title, travel: 0, appliedScroll: 0, railBeforeTitle: 0 }]
        : [];
    });
    const canPin = window.matchMedia("(min-height: 360px)");
    const phoneLayout = window.matchMedia("(max-width: 700px), (pointer: coarse)");
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let pinTop = 0;
    let approachDistance = 1;
    let minimumScale = 0.95;
    let scrollFrame = 0;
    let layoutFrame = 0;
    let alignedSection: HTMLElement | undefined;

    function syncScroll() {
      scrollFrame = 0;
      const positions = islands.map(({ section }) => section.getBoundingClientRect().top);
      alignedSection = islands.find(({ section }, index) => (
        `#${section.id}` === location.hash && Math.abs(positions[index] - pinTop) < 2
      ))?.section;

      islands.forEach((island, index) => {
        const progress = pinTop - positions[index];
        if (canPin.matches && motion.matches) {
          const distance = Math.max(0, -progress, progress - island.travel);
          const t = Math.max(0, 1 - distance / approachDistance);
          const eased = t * t * (3 - 2 * t);
          const scale = (minimumScale + (1 - minimumScale) * eased).toFixed(4);
          if (island.card.style.getPropertyValue("--menu-island-scale") !== scale) {
            island.card.style.setProperty("--menu-island-scale", scale);
          }
        }
        const next = Math.max(0, Math.min(island.travel, progress));
        if (island.travel) {
          if (Math.abs(island.body.scrollTop - next) >= 1) island.body.scrollTop = next;
          island.appliedScroll = island.body.scrollTop;
        }
        const showFades = motion.matches && island.travel > 0;
        island.card.toggleAttribute("data-menu-fade-top", showFades && next > island.railBeforeTitle + 1);
        island.card.toggleAttribute("data-menu-fade-bottom", showFades && next < island.travel - 1);
      });
    }

    function measure() {
      layoutFrame = 0;
      if (!page || !top || !categories || !islands.length) return;

      const jumpTarget = alignedSection;
      const categoryHeight = categories.getBoundingClientRect().height;
      page.style.setProperty("--menu-index-height", `${categoryHeight}px`);
      const inset = parseFloat(getComputedStyle(islands[0].section).scrollMarginBlockStart) - categoryHeight;
      pinTop = top.getBoundingClientRect().height + inset;
      approachDistance = Math.max(1, (window.innerHeight - pinTop) * 0.66);
      minimumScale = 0.95 - 0.035 * Math.min(1, Math.max(0, (window.innerWidth - 400) / 620));

      // Keep the natural section height before shrinking the card to its pinned viewport.
      // The browser can then keep a deep link in place while the menu hydrates.
      const heights = islands.map(({ card, body, content }) => (
        parseFloat(getComputedStyle(content).height) + card.offsetHeight - body.offsetHeight
      ));
      islands.forEach(({ section }, index) => {
        section.style.setProperty("--menu-section-height", `${heights[index]}px`);
        section.toggleAttribute("data-menu-pin", canPin.matches);
      });
      const sizes = islands.map(({ body, title, rail }) => ({
        viewport: body.clientHeight,
        content: body.scrollHeight,
        title: title.offsetHeight,
        rail: rail.offsetHeight,
      }));
      const maximumHeaderShare = phoneLayout.matches ? 0.48 : 0.4;
      const minimumEntrySpace = phoneLayout.matches ? 120 : 220;
      islands.forEach((island, index) => {
        const { viewport, content, title, rail } = sizes[index];
        const heading = title + rail;
        const pinRail = canPin.matches && heading <= viewport * maximumHeaderShare && viewport - heading >= minimumEntrySpace;
        island.section.toggleAttribute("data-menu-pin-rail", pinRail);
        island.body.style.setProperty("--menu-sticky-height", `${pinRail ? heading : title}px`);
        island.railBeforeTitle = pinRail ? 0 : rail;
        island.travel = canPin.matches ? Math.max(0, content - viewport) : 0;
      });

      if (jumpTarget && `#${jumpTarget.id}` === location.hash
        && Math.abs(jumpTarget.getBoundingClientRect().top - pinTop) > 1) {
        jumpTarget.scrollIntoView({ block: "start", behavior: "instant" });
      }
      cancelAnimationFrame(scrollFrame);
      syncScroll();
    }

    function scheduleScroll() {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(syncScroll);
    }

    function scheduleLayout() {
      if (!layoutFrame) layoutFrame = requestAnimationFrame(measure);
    }

    // The browser may reveal a row during Tab navigation or Find in Page.
    // Keep the document's scroll position in sync with that reveal as well.
    const reveals = islands.map((island) => {
      const reveal = () => {
        if (!island.travel || Math.abs(island.body.scrollTop - island.appliedScroll) < 1) return;
        const sectionTop = island.section.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: sectionTop - pinTop + island.body.scrollTop, behavior: "instant" });
        cancelAnimationFrame(scrollFrame);
        syncScroll();
      };
      island.body.addEventListener("scroll", reveal, { passive: true });
      return reveal;
    });

    const observer = new ResizeObserver(scheduleLayout);
    observer.observe(top);
    islands.forEach(({ body, content }) => {
      observer.observe(body);
      observer.observe(content);
    });
    window.addEventListener("scroll", scheduleScroll, { passive: true });
    window.addEventListener("resize", scheduleLayout);
    window.addEventListener("hashchange", scheduleScroll);
    motion.addEventListener("change", scheduleScroll);
    measure();

    return () => {
      cancelAnimationFrame(layoutFrame);
      cancelAnimationFrame(scrollFrame);
      observer.disconnect();
      window.removeEventListener("scroll", scheduleScroll);
      window.removeEventListener("resize", scheduleLayout);
      window.removeEventListener("hashchange", scheduleScroll);
      motion.removeEventListener("change", scheduleScroll);
      page.style.removeProperty("--menu-index-height");
      islands.forEach(({ section, card, body }, index) => {
        body.removeEventListener("scroll", reveals[index]);
        section.removeAttribute("data-menu-pin");
        section.removeAttribute("data-menu-pin-rail");
        section.style.removeProperty("--menu-section-height");
        card.removeAttribute("data-menu-fade-top");
        card.removeAttribute("data-menu-fade-bottom");
        card.style.removeProperty("--menu-island-scale");
        body.style.removeProperty("--menu-sticky-height");
      });
    };
  }, []);

  return <div className={className} ref={pageRef}>{children}</div>;
}
