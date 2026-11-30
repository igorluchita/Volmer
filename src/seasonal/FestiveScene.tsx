"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import styles from "./seasonal.module.css";

const HERO_SELECTOR = [
  ".hp-hero", ".home-hero", ".aids-hero", ".vc-category-hero", ".vc-hero",
  ".vc-product-detail", ".editorial-hero", ".info-hero", ".md-hero",
  ".diaspora-hero", ".ch-hero", ".blog-article-page",
].join(", ");

type Anchor = { top: number; left: number; width: number; height: number; isHp: boolean; isDiaspora: boolean };
type GiftAnchor = { top: number; left: number; size: number; variant: number };
type SnowAnchor = { top: number; left: number; width: number; variant: number };
type Flake = { x: number; y: number; size: number; speed: number; drift: number; phase: number; layer: number; edge: boolean };

function SnowCanvas({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    let raf = 0;
    let frame = 0;
    let visible = !document.hidden;
    let width = 0;
    let height = 0;
    let edgeWidth = 0;
    let flakes: Flake[] = [];
    const reducedData = matchMedia("(prefers-reduced-data: reduce)").matches;
    const lowPower = (navigator.hardwareConcurrency || 4) <= 4 || reducedData;
    const edgeX = () => Math.random() < 0.5 ? Math.random() * edgeWidth : width - Math.random() * edgeWidth;
    const resize = () => {
      width = innerWidth;
      height = innerHeight;
      edgeWidth = width < 700 ? Math.min(58, width * 0.16) : Math.min(180, width * 0.14);
      const ratio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = width < 700 ? (lowPower ? 55 : 90) : lowPower ? 110 : 210;
      flakes = Array.from({ length: count }, (_, i) => {
        const edge = i % 6 !== 0;
        return {
          x: edge ? edgeX() : Math.random() * width,
          y: Math.random() * height,
          size: i % 13 === 0 ? 3.7 + Math.random() * 1.8 : 1 + Math.random() * 2.1,
          speed: 0.45 + Math.random() * 1.25,
          drift: -0.75 + Math.random() * 1.5,
          phase: Math.random() * Math.PI * 2,
          layer: i % 3,
          edge,
        };
      });
    };
    const draw = () => {
      if (!visible) return;
      frame++;
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        flake.y += flake.speed * (0.6 + flake.layer * 0.43);
        flake.x += flake.drift + Math.sin(frame * 0.013 + flake.phase) * 0.32;
        if (flake.y > height + 10 || flake.x < -10 || flake.x > width + 10) {
          flake.y = -8;
          flake.x = flake.edge ? edgeX() : Math.random() * width;
        }
        // Central snow is restrained over headings, prices, and forms.
        const inCenter = flake.x > edgeWidth && flake.x < width - edgeWidth;
        ctx.globalAlpha = inCenter ? 0.14 : flake.layer === 0 ? 0.47 : flake.layer === 1 ? 0.64 : 0.82;
        ctx.fillStyle = flake.layer === 2 ? "#83c4ed" : "#a9cbe5";
        if (flake.size > 3.6) {
          ctx.strokeStyle = "#7db5dc";
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          for (let arm = 0; arm < 3; arm++) {
            const a = arm * Math.PI / 3 + frame * 0.002 + flake.phase;
            ctx.moveTo(flake.x - Math.cos(a) * flake.size, flake.y - Math.sin(a) * flake.size);
            ctx.lineTo(flake.x + Math.cos(a) * flake.size, flake.y + Math.sin(a) * flake.size);
          }
          ctx.stroke();
        } else if (flake.layer === 2 && flake.edge) {
          ctx.beginPath();
          ctx.ellipse(flake.x, flake.y, flake.size * 0.55, flake.size * 1.8, -0.35, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    const onVisibility = () => {
      visible = !document.hidden;
      cancelAnimationFrame(raf);
      if (visible) draw();
    };
    resize();
    draw();
    addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [paused]);

  return <canvas ref={ref} className={styles.snow} aria-hidden="true" />;
}

export default function FestiveScene({ locale }: { locale: "ro" | "ru" }) {
  const path = usePathname();
  const [paused] = useState(() => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const santaRef = useRef<HTMLDivElement>(null);
  const [hero, setHero] = useState<Anchor | null>(null);
  const [gifts, setGifts] = useState<GiftAnchor[]>([]);
  const [snowBanks, setSnowBanks] = useState<SnowAnchor[]>([]);
  const [topLoaded, setTopLoaded] = useState(false);

  useEffect(() => {
    const target = document.querySelector<HTMLElement>(HERO_SELECTOR) || document.querySelector<HTMLElement>("#content");
    if (!target) return;
    const measure = () => {
      const rect = target.getBoundingClientRect();
      setHero({
        top: rect.top + scrollY,
        left: rect.left + scrollX,
        width: rect.width,
        height: Math.min(rect.height, target.id === "content" ? 240 : 760),
        isHp: target.classList.contains("hp-hero"),
        isDiaspora: target.classList.contains("diaspora-hero"),
      });
      const candidates = document.querySelectorAll<HTMLElement>(
        "#comparison, #flex-trial, #de-ce-volmer, #pret, .vc-product-detail, .blog-index-content, .editorial-section-card, .diaspora-process, .diaspora-lancet, .diaspora-team, .diaspora-offer, .diaspora-reviews, .diaspora-faq, .editorial-faq, .about-story, .about-bridge, .about-why, .about-today, .about-process, .about-values, .about-location, .contact-methods, .contact-location, .info-hero + *, .vc-categories, .vc-specs"
      );
      const placed: GiftAnchor[] = [];
      const banks: SnowAnchor[] = [];
      const gap = Math.max(12, Math.min(28, innerWidth * 0.018));
      const sideClearance = innerWidth < 700 ? 26 : 44;
      const occupied: Array<{ top: number; bottom: number }> = [];
      for (const element of candidates) {
        if (placed.length === 9) break;
        const box = element.getBoundingClientRect();
        const rightSpace = innerWidth - box.right;
        const leftSpace = box.left;
        const size = innerWidth < 700 ? 44 : Math.min(88, Math.max(58, innerWidth * 0.055));
        if (box.height > 120 && banks.length < 8) {
          const bankWidth = Math.min(innerWidth < 700 ? 100 : 180, Math.max(82, box.width * 0.16));
          const bankRight = box.right > innerWidth * 0.7;
          const bankTop = box.top + scrollY + Math.min(box.height - 34, Math.max(30, box.height * 0.16));
          const bankLeft = bankRight ? innerWidth - bankWidth - 10 : 10;
          if (!occupied.some((item) => bankTop + 60 > item.top && bankTop - 30 < item.bottom)) {
            banks.push({ top: bankTop, left: bankLeft, width: bankWidth, variant: banks.length % 3 });
          }
        }
        const canRight = rightSpace >= size + gap + sideClearance;
        const canLeft = leftSpace >= size + gap + sideClearance;
        if (innerWidth < 700) {
          const narrowTop = box.top + scrollY + Math.max(12, Math.min(box.height * 0.24, box.height - size - 12));
          if (occupied.some((item) => narrowTop + size + 140 > item.top && narrowTop - 140 < item.bottom)) continue;
          const rightSide = box.right > innerWidth * 0.78 || (box.left < innerWidth * 0.14 && placed.length % 2 === 1);
          const narrowLeft = rightSide ? innerWidth - size - 8 : 8;
          placed.push({ top: narrowTop, left: narrowLeft, size, variant: placed.length % 3 });
          occupied.push({ top: narrowTop - 140, bottom: narrowTop + size + 140 });
          continue;
        }
        if (!canRight && !canLeft) continue;
        const right = canRight && (!canLeft || placed.length % 2 === 0);
        const top = box.top + scrollY + Math.max(14, Math.min(box.height * 0.3, box.height - size - 12));
        if (occupied.some((item) => top + size + gap > item.top && top - gap < item.bottom)) continue;
        occupied.push({ top: top - gap, bottom: top + size + gap });
        placed.push({
          top,
          left: right ? box.right + gap + scrollX : box.left - size - gap + scrollX,
          size,
          variant: placed.length % 3,
        });
      }
      if (innerWidth > 700 && placed.length < 5) {
        const content = document.querySelector<HTMLElement>("#content");
        if (content) {
          const pageHeight = Math.max(content.scrollHeight, document.documentElement.scrollHeight);
          for (let top = 460; top < pageHeight - 180 && placed.length < 7; top += 560) {
            if (occupied.some((item) => top + 90 > item.top && top - 90 < item.bottom)) continue;
            const right = placed.length % 2 === 0;
            const size = Math.min(82, Math.max(60, innerWidth * 0.052));
            placed.push({ top, left: right ? innerWidth - size - 22 : 22, size, variant: placed.length % 3 });
            occupied.push({ top: top - 90, bottom: top + 100 });
          }
        }
      }
      if (innerWidth <= 700 && target.classList.contains("hp-hero")) {
        const nextTop = target.nextElementSibling?.getBoundingClientRect().top;
        if (nextTop !== undefined && nextTop - rect.bottom >= 44) {
          placed.push({ top: rect.bottom + scrollY + 3, left: rect.right + scrollX - 47, size: 38, variant: 2 });
        }
      }
      setGifts(placed);
      setSnowBanks(banks);
    };
    const id = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    addEventListener("resize", measure, { passive: true });
    return () => { cancelAnimationFrame(id); observer.disconnect(); removeEventListener("resize", measure); };
  }, [path]);

  useEffect(() => {
    const santa = santaRef.current;
    if (!santa || paused) return;

    let timer = 0;
    let animation: Animation | null = null;
    let disposed = false;
    const fly = () => {
      if (disposed) return;
      if (document.hidden) {
        timer = window.setTimeout(fly, 1000);
        return;
      }

      const width = window.innerWidth;
      const height = window.innerHeight;
      const direction = Math.random() < 0.5 ? 1 : -1;
      const size = width < 700 ? 84 : 116;
      const startX = direction > 0 ? -size - 28 : width + 28;
      const endX = direction > 0 ? width + 28 : -size - 28;
      const baseY = height * (0.09 + Math.random() * 0.43);
      const yAt = (amount: number) => baseY + (Math.random() - 0.5) * height * amount;
      const points = [
        { x: startX, y: baseY, angle: direction * -4 },
        { x: width * 0.18, y: yAt(0.11), angle: direction * 5 },
        { x: width * 0.39, y: yAt(0.16), angle: direction * -7 },
        { x: width * 0.62, y: yAt(0.12), angle: direction * 6 },
        { x: width * 0.83, y: yAt(0.17), angle: direction * -5 },
        { x: endX, y: yAt(0.1), angle: direction * 3 },
      ];
      const keyframes = points.map((point, index) => ({
        transform: `translate3d(${point.x}px, ${point.y}px, 0) rotate(${point.angle}deg) scaleX(${direction})`,
        opacity: index === 0 || index === points.length - 1 ? 0 : 1,
        offset: index / (points.length - 1),
      }));

      animation?.cancel();
      animation = santa.animate(keyframes, {
        duration: 3900 + Math.random() * 800,
        easing: "linear",
        fill: "forwards",
      });
      animation.onfinish = () => {
        animation?.cancel();
        timer = window.setTimeout(fly, 10000);
      };
    };

    const onVisibility = () => {
      if (document.hidden) {
        window.clearTimeout(timer);
        animation?.pause();
      } else {
        if (animation?.playState === "paused") animation.play();
        else if (!animation || animation.playState === "finished" || animation.playState === "idle") {
          timer = window.setTimeout(fly, 10000);
        }
      }
    };

    timer = window.setTimeout(fly, 10000);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      animation?.cancel();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [paused]);

  return (
    <div className={`${styles.experience} ${paused ? styles.paused : ""}`}>
      <div className={styles.frostLeft} aria-hidden="true" />
      <div className={styles.frostRight} aria-hidden="true" />
      <div className={styles.stormLeft} aria-hidden="true" />
      <div className={styles.stormRight} aria-hidden="true" />
      <SnowCanvas paused={paused} />
      <div ref={santaRef} className={styles.santaFlyby} aria-hidden="true">
        <svg viewBox="0 0 240 128" role="presentation" focusable="false">
          <ellipse cx="126" cy="113" rx="96" ry="7" fill="#102849" opacity=".2"/>
          <path d="M21 78c24 4 43-4 61-14l20 5c18-9 40-10 57-2 13 6 22 15 34 14 8-1 15-7 23-19-1 22-12 38-30 41-21 3-37-13-57-17-18-4-36 1-52 10-20 11-40 13-59 8-9-2-15-8-19-16l22-10Z" fill="#b51e2b" stroke="#edc66e" strokeWidth="3" strokeLinejoin="round"/>
          <path d="M47 89 36 108h17l12-15m29-9-2 18h18l9-18m28-4 3 22h17l5-18" fill="#8f1722" stroke="#edc66e" strokeWidth="2" strokeLinejoin="round"/>
          <path d="M30 104c6 3 13 3 20 0m38 1c6 3 13 3 20 0m41 0c6 3 13 3 20 0" fill="none" stroke="#fff0c9" strokeWidth="4" strokeLinecap="round"/>
          <circle cx="61" cy="96" r="7" fill="#18375e" stroke="#f2d18b" strokeWidth="2"/><circle cx="125" cy="94" r="7" fill="#18375e" stroke="#f2d18b" strokeWidth="2"/><circle cx="178" cy="97" r="7" fill="#18375e" stroke="#f2d18b" strokeWidth="2"/>
          <path d="M94 62c0-18 11-31 29-33 20-2 34 11 35 31l-9 17-42 2-13-17Z" fill="#c92330" stroke="#781722" strokeWidth="2"/>
          <path d="M99 61c-5 9-5 23 1 33l15 14 20-2 14-13c6-12 4-23-2-32l-12-8h-24l-12 8Z" fill="#c51f2c" stroke="#8b1823" strokeWidth="2"/>
          <path d="m113 67 13 4 13-4 7 35h-40l7-35Z" fill="#fff2d8" stroke="#e7d4b2" strokeWidth="2"/>
          <path d="M113 73h27v7h-27z" fill="#d5a83c"/><circle cx="126" cy="83" r="3" fill="#fff1bd"/>
          <path d="M99 50c3-18 17-29 35-27 14 2 23 10 25 23-11-5-21-5-29 3-8 8-18 11-31 7Z" fill="#c51f2c" stroke="#8b1823" strokeWidth="2"/>
          <path d="M97 48c13 4 23-1 31-9 8-8 18-8 29-3l4 9c-10-1-17 2-24 9-12 11-25 13-39 4l-1-10Z" fill="#fff7e8" stroke="#dfcdae" strokeWidth="2"/>
          <circle cx="158" cy="28" r="8" fill="#fff7e8" stroke="#dfcdae" strokeWidth="2"/>
          <ellipse cx="124" cy="59" rx="24" ry="17" fill="#e9b991" stroke="#a56e4e" strokeWidth="2"/>
          <path d="M102 59c1-15 11-23 23-23 14 0 24 9 24 23-5-4-9-5-13-5-4 0-7 3-11 3-5 0-8-3-13-3-4 0-7 2-10 5Z" fill="#fff8eb" stroke="#e5d3b3" strokeWidth="2"/>
          <circle cx="115" cy="57" r="2.6" fill="#33291f"/><circle cx="134" cy="57" r="2.6" fill="#33291f"/>
          <path d="M119 68c4 3 8 3 12 0" fill="none" stroke="#995a43" strokeWidth="2" strokeLinecap="round"/>
          <path d="m195 52 4 9 10 1-8 7 2 10-8-5-8 5 2-10-8-7 10-1 4-9Z" fill="#ffdc79" opacity=".95"/>
        </svg>
      </div>
      {hero && <div key={path} className={`${styles.heroTrim} ${hero.isHp ? styles.heroHp : ""} ${hero.isDiaspora ? styles.heroDiaspora : ""} ${topLoaded ? styles.ready : ""}`}
        style={{ top: hero.top, left: hero.left, width: hero.width, height: hero.height }} aria-hidden="true">
        <div className={styles.trimTop}>
          <Image src="/seasonal/garland-natural-horizontal.png" alt="" width={2172} height={724}
            sizes="(max-width: 700px) 100vw, (max-width: 1440px) 90vw, 1280px" quality={75}
            onLoad={() => setTopLoaded(true)} onError={() => setTopLoaded(true)} />
        </div>
      </div>}
      {gifts.map((gift, index) => (
        <div key={`${gift.top}-${index}`} className={`${styles.gift} ${[styles.giftBlue, styles.giftEmerald, styles.giftRuby][gift.variant]}`}
          style={{ top: gift.top, left: gift.left, width: gift.size, height: gift.size * 1.1, animationDelay: `${index * -1.7}s` }} aria-hidden="true" />
      ))}
      {snowBanks.map((bank, index) => (
        <div key={`snow-bank-${index}`} className={`${styles.snowBank} ${[styles.snowBankWide, styles.snowBankSoft, styles.snowBankCrystals][bank.variant]}`}
          style={{ top: bank.top, left: bank.left, width: bank.width }} aria-hidden="true" />
      ))}
    </div>
  );
}
