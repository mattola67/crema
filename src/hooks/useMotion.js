import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
export const scrollSignal = { current: 0 };

export function useMotion(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.85 });
    const updateScroll = ({ velocity = 0 } = {}) => {
      scrollSignal.current = Math.min(Math.abs(velocity) / 2.8, 1);
      ScrollTrigger.update();
    };
    const tick = (time) => {
      lenis.raf(time * 1000);
      scrollSignal.current *= 0.94;
    };
    lenis.on('scroll', updateScroll);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    const context = gsap.context(() => {
      gsap.fromTo('.reveal', { y: 28, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.9, stagger: 0.1, ease: 'power3.out',
        scrollTrigger: { trigger: '.hero', start: 'top 78%' },
      });
    }, root);
    let sceneObserver;
    let sceneTween;
    const revealScene = () => {
      const scene = root.querySelector('.jungle-canvas');
      if (!scene) return false;
      sceneTween = gsap.to(scene, {
        y: -70, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 },
      });
      return true;
    };
    if (!revealScene()) {
      sceneObserver = new MutationObserver(() => {
        if (revealScene()) sceneObserver.disconnect();
      });
      sceneObserver.observe(root, { childList: true, subtree: true });
    }
    return () => {
      sceneObserver?.disconnect();
      sceneTween?.scrollTrigger?.kill();
      sceneTween?.kill();
      context.revert();
      gsap.ticker.remove(tick);
      lenis.off('scroll', updateScroll);
      lenis.destroy();
    };
  }, [rootRef]);
}
