// The page's one scroll system (Lenis, when it is running), so a selected checkpoint can scroll to its place.
export const scroller = {
  lenis: null,
  // Keep a normal link for reduced motion, new tabs and direct URLs.
  followTrack(event) {
    if (!scroller.lenis || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.currentTarget;
    const target = link.ownerDocument.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    scroller.to(target, false, target.id === 'career' ? .72 : 1.15,
      t => .5 - .5 * Math.cos(Math.PI * t));
  },
  to(y, instant, duration = 1.1, easing) {
    if (instant) window.scrollTo({ top: y, behavior: 'auto' });
    else if (this.lenis) {
      this.lenis.resize(); // a panel that has just grown has not been measured yet, and the old limit would clamp the move
      this.lenis.scrollTo(y, { duration, easing });
    }
    else window.scrollTo({ top: y, behavior: 'smooth' });
  },
};
