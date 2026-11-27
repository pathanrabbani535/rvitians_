import { useEffect } from 'react';
import { computeScrollProgress } from '../utils/rvitiansLogic';

export function smoothScrollToSection(id: string, headerOffset = 92) {
  const target = document.getElementById(id);
  if (!target) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targetTop = Math.max(
    0,
    target.getBoundingClientRect().top + window.scrollY - headerOffset,
  );

  if (reduced) {
    window.scrollTo({ top: targetTop, behavior: 'auto' });
    return;
  }

  const startY = window.scrollY;
  const distance = targetTop - startY;
  if (Math.abs(distance) < 4) return;

  const duration = Math.min(760, Math.max(360, Math.abs(distance) * 0.42));
  const startTime = performance.now();
  let cancelled = false;
  let rafId = 0;

  const cancel = () => {
    cancelled = true;
    window.cancelAnimationFrame(rafId);
    cleanup();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'PageUp' ||
      e.key === 'PageDown' ||
      e.key === 'Home' ||
      e.key === 'End' ||
      e.key === ' '
    ) {
      cancel();
    }
  };

  const cleanup = () => {
    window.removeEventListener('wheel', cancel);
    window.removeEventListener('touchstart', cancel);
    window.removeEventListener('keydown', onKeyDown);
  };

  window.addEventListener('wheel', cancel, { passive: true, once: true });
  window.addEventListener('touchstart', cancel, { passive: true, once: true });
  window.addEventListener('keydown', onKeyDown, { passive: true });

  const step = (now: number) => {
    if (cancelled) return;
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    const eased = 1 - Math.pow(1 - progress, 4);
    window.scrollTo(0, startY + distance * eased);
    if (progress < 1) {
      rafId = window.requestAnimationFrame(step);
    } else {
      cleanup();
    }
  };

  rafId = window.requestAnimationFrame(step);
}

export function CursorFollower() {
  useEffect(() => {
    let scrollRaf = 0;

    const syncScrollBar = () => {
      scrollRaf = 0;
      const ratio = computeScrollProgress(
        window.scrollY,
        document.documentElement.scrollHeight,
        window.innerHeight,
      );
      document.documentElement.style.setProperty('--scroll-progress', ratio.toFixed(4));
      document.documentElement.style.setProperty(
        '--scroll-progress-opacity',
        window.scrollY > 12 ? '1' : '0',
      );
    };

    const onScroll = () => {
      if (!scrollRaf) {
        scrollRaf = window.requestAnimationFrame(syncScrollBar);
      }
    };

    syncScrollBar();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', syncScrollBar, { passive: true });

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!finePointer || reducedMotion) {
      return () => {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', syncScrollBar);
        window.cancelAnimationFrame(scrollRaf);
      };
    }

    let activeCard: HTMLElement | null = null;

    const onMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const card = target?.closest('.spotlight-card') as HTMLElement | null;
      if (card !== activeCard) {
        activeCard = card;
      }

      if (card) {
        const rect = card.getBoundingClientRect();
        const relX = e.clientX - rect.left;
        const relY = e.clientY - rect.top;
        card.style.setProperty('--mouse-x', `${relX.toFixed(1)}px`);
        card.style.setProperty('--mouse-y', `${relY.toFixed(1)}px`);
      }
    };

    const onMouseLeave = () => {
      activeCard = null;
    };

    document.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', syncScrollBar);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.cancelAnimationFrame(scrollRaf);
    };
  }, []);

  return null;
}
