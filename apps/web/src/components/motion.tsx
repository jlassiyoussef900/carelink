"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const motionOk = "(prefers-reduced-motion: no-preference)";

/**
 * Smooth scrolling and the scroll motion of the pages. Nothing here runs
 * when the system asks to reduce motion, and every page is complete without
 * it: the motion only reveals what is already there.
 */
export function Motion() {
  // Lenis: smooth wheel scrolling, driven by GSAP's clock.
  useEffect(() => {
    if (!matchMedia(motionOk).matches) return;
    const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.12 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return null;
}

/**
 * The scroll motion of one page. Rendered inside the page, so it starts only
 * once React has taken over that page's HTML (SplitText changes it).
 */
export function PageMotion() {
  const pathname = usePathname();
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOk, () => {
        // Section titles: words rise out of a mask as they come into view.
        gsap.utils.toArray<HTMLElement>("[data-split]").forEach((heading) => {
          const split = SplitText.create(heading, {
            type: "lines,words",
            mask: "lines",
            aria: "auto",
          });
          gsap.from(split.words, {
            yPercent: 110,
            duration: 0.9,
            ease: "expo.out",
            stagger: 0.05,
            scrollTrigger: { trigger: heading, start: "top 85%", once: true },
          });
        });

        // Drawn pictures beside titles: a slow float, and a little parallax.
        gsap.utils.toArray<HTMLElement>("[data-float]").forEach((art) => {
          gsap.to(art, {
            y: -10,
            duration: 3.2,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          });
          gsap.to(art.firstElementChild, {
            yPercent: 12,
            ease: "none",
            scrollTrigger: { trigger: art, start: "top 30%", scrub: true },
          });
        });

        // Home: the line follows the reader through the three steps.
        const steps = document.querySelector("[data-steps]");
        if (steps) {
          gsap.from("[data-steps-line]", {
            scaleY: 0,
            ease: "none",
            scrollTrigger: {
              trigger: steps,
              start: "top 70%",
              end: "bottom 60%",
              scrub: true,
            },
          });
          gsap.utils
            .toArray<HTMLElement>("[data-step-number]")
            .forEach((number) => {
              gsap.from(number, {
                scale: 0.4,
                rotate: -12,
                opacity: 0,
                duration: 0.8,
                ease: "back.out(2)",
                scrollTrigger: {
                  trigger: number,
                  start: "top 85%",
                  once: true,
                },
              });
            });
        }

        // Home: the medicine specimens drift at different speeds.
        gsap.utils
          .toArray<SVGElement>("[data-specimens] svg")
          .forEach((specimen, index) => {
            gsap.fromTo(
              specimen,
              { y: 40 + index * 25, rotate: index % 2 ? 6 : -6 },
              {
                y: -20 - index * 15,
                rotate: 0,
                ease: "none",
                scrollTrigger: {
                  trigger: specimen,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              },
            );
          });
      });
    },
    { dependencies: [pathname], revertOnUpdate: true },
  );

  return null;
}
