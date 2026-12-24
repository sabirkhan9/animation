/* Product Hero – GSAP timeline.
   Timings are measured from the reference video.
   Want more reading time? Increase the values in HOLD. */
(function () {
  "use strict";

  var SPEED = 1;                                   // 1 = same as video, 0.8 = slower
  var HOLD = { s1: 0.9, s2: 1.5, s3: 0.9, s4: 1.8 }; // seconds each scene stays still

  var root = document.getElementById("productHero");
  if (!root || !window.gsap) return;
  if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  var $ = function (s) { return root.querySelectorAll(s); };
  var mode = root.dataset.mode || "auto";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Where the jar sits in every scene (offset from its CSS position)
  var LAYOUT = {
    desktop: {
      W: 1440, H: 1024,
      s2: { x: 272, y: -171, scale: 0.528, rotation: -6 },
      s3: { x: 0,   y: -228, scale: 0.816, rotation: 0 },
      s4: { x: 441, y: -47,  scale: 0.66,  rotation: -14 }
    },
    mobile: {
      W: 750, H: 1400,
      s2: { x: -8,  y: 330,  scale: 0.56, rotation: -6 },
      s3: { x: 0,   y: -267, scale: 0.66, rotation: 0 },
      s4: { x: 137, y: 340,  scale: 0.5,  rotation: -14 }
    }
  };

  var tl, trigger, fallbackTimer, current, io, scale = 1, onScreen = true;

  function fit() {
    var w = root.clientWidth, h = root.clientHeight;
    var name = w / h < 0.85 ? "mobile" : "desktop", L = LAYOUT[name];
    scale = Math.min(w / L.W, h / L.H);
    root.classList.toggle("is-mobile", name === "mobile");
    root.style.setProperty("--s", scale);
    if (name !== current) { current = name; build(L); }
  }

  function build(L) {
    if (trigger) { trigger.kill(true); trigger = null; }
    clearInterval(fallbackTimer);
    if (tl) tl.kill();

    var A = ".ph-jar-a ", B = ".ph-jar-b ";
    var all = $(".ph-stage > *:not(.ph-header), .ph-shadow, .ph-jar *, .ph-ing");
    gsap.set(all, { clearProps: "transform,opacity,visibility" });

    // distances big enough to be fully off-screen, also on ultra-wide monitors
    var side = function () { return (root.clientWidth / scale - L.W) / 2; };
    var LEFT = function () { return -(620 + Math.max(0, side())); };
    var RIGHT = function () { return L.W * 0.95 + Math.max(0, side()); };
    var UP = -L.H * 0.85, DOWN = L.H * 0.85;

    tl = gsap.timeline({ paused: true, defaults: { ease: "power2.inOut", duration: 1.45 } });

    /* ---------- INTRO : lid from top, jar from bottom ---------- */
    tl.addLabel("intro", 0)
      .set($(".ph-jar-a, .ph-leaves, .ph-title, .ph-peach-1, .ph-shadow"), { autoAlpha: 1 }, 0)
      .fromTo($(".ph-title"), { opacity: 0 }, { opacity: 1, duration: 1.7, ease: "power1.in" }, 0)
      .fromTo($(A + ".ph-jar-lid"), { y: UP }, { y: 0, duration: 1.85 }, 0)
      .fromTo($(A + ".ph-jar-body"), { y: DOWN * 0.9 }, { y: 0, duration: 1.85 }, 0)
      .fromTo($(A + ".ph-jar-shadow"), { opacity: 0 }, { opacity: 1, duration: 0.6 }, 1.35)
      .fromTo($(".ph-shadow"), { xPercent: -100, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.85 }, 0)
      .fromTo($(".ph-peach-1"), { x: 520 }, { x: 0, duration: 1.85 }, 0)
      .fromTo($(".ph-leaves .ph-leaf-l"), { scale: 0.25, rotation: 35, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1.2 }, 0.75)
      .fromTo($(".ph-leaves .ph-leaf-r"), { scale: 0.25, rotation: -35, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1.2 }, 0.75)
      .addLabel("scene1", 1.95);

    /* ---------- 1 -> 2 : new jar lands on the hand ---------- */
    var t = 1.95 + HOLD.s1;
    tl.to($(".ph-title, .ph-jar-a, .ph-leaves"), { opacity: 0, duration: 1.35 }, t)
      .to($(".ph-peach-1"), { x: 560, y: 60 }, t)
      .set($(".ph-jar-b, .ph-hand, .ph-circle, .ph-feat"), { autoAlpha: 1 }, t)
      .fromTo($(".ph-jar-b"),
        { x: L.s2.x * 0.2, y: UP * 0.98, scale: L.s2.scale, rotation: 0 },
        { x: L.s2.x, y: L.s2.y, scale: L.s2.scale, rotation: L.s2.rotation, immediateRender: false }, t)
      .fromTo($(B + ".ph-leaf"), { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9, immediateRender: false }, t + 0.6)
      .fromTo($(".ph-hand"), { x: RIGHT }, { x: 0, immediateRender: false }, t)
      .fromTo($(".ph-circle"), { x: RIGHT, opacity: 0.3 }, { x: 0, opacity: 1, immediateRender: false }, t)
      .fromTo($(".ph-feat-1, .ph-feat-3"), { x: LEFT }, { x: 0, immediateRender: false }, t)
      .fromTo($(".ph-feat-2, .ph-feat-4"), { x: RIGHT }, { x: 0, immediateRender: false }, t)
      .set($(".ph-jar-a, .ph-leaves, .ph-title, .ph-peach-1"), { autoAlpha: 0 }, t + 1.45)
      .addLabel("scene2", t + 1.45);

    /* ---------- 2 -> 3 : jar grows, ingredients orbit out ---------- */
    t += 1.45 + HOLD.s2;
    tl.to($(".ph-jar-b"), { x: L.s3.x, y: L.s3.y, scale: L.s3.scale, rotation: 0 }, t)
      .fromTo($(B + ".ph-leaf"), { scale: 1 }, { keyframes: [{ scale: 0.55, opacity: 0.25, duration: 0.55 }, { scale: 0.76, opacity: 1, duration: 0.9 }], ease: "none", immediateRender: false }, t)
      .to($(".ph-hand"), { x: function () { return RIGHT() * 0.8; }, y: 420 }, t)
      .to($(".ph-circle"), { x: RIGHT, opacity: 0.3 }, t)
      .to($(".ph-feat-1, .ph-feat-3"), { x: LEFT }, t)
      .to($(".ph-feat-2, .ph-feat-4"), { x: RIGHT }, t)
      .set($(".ph-orbit"), { autoAlpha: 1 }, t)
      .fromTo($(".ph-orbit"), { rotation: -28, scale: 0.35, opacity: 0, x: 0, y: 0 },
        { rotation: 0, scale: 1, opacity: 1, duration: 1.3, ease: "power2.out", immediateRender: false }, t + 0.35)
      .set($(".ph-hand, .ph-circle, .ph-feat"), { autoAlpha: 0 }, t + 1.65)
      .addLabel("scene3", t + 1.65);

    /* ---------- 3 -> 4 : orbit spins away, jar opens ---------- */
    t += 1.65 + HOLD.s3;
    tl.to($(".ph-orbit"), { rotation: 34, scale: 0.28, y: -L.H * 0.62, x: -L.W * 0.13, duration: 1.4 }, t)
      .to($(".ph-jar-b"), { scale: L.s3.scale * 0.6, opacity: 0, duration: 1.25 }, t)
      .set($(".ph-jar-a"), { autoAlpha: 1 }, t)
      .fromTo($(".ph-jar-a"), { x: L.s4.x * 0.7, y: UP * 1.05, scale: L.s4.scale, rotation: -4 },
        { x: L.s4.x, y: L.s4.y, scale: L.s4.scale, rotation: L.s4.rotation, immediateRender: false }, t)
      .fromTo($(A + ".ph-jar-lid"), { x: 0, y: 0 }, { x: -7, y: -214, duration: 0.95, immediateRender: false }, t + 0.5)
      .set($(".ph-model, .ph-panel, .ph-how, .ph-peach-2"), { autoAlpha: 1 }, t)
      .fromTo($(".ph-model"), { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.3, immediateRender: false }, t + 0.2)
      .fromTo($(".ph-panel"), { y: DOWN }, { y: 0, immediateRender: false }, t)
      .fromTo($(".ph-how"), { x: LEFT }, { x: 0, immediateRender: false }, t)
      .fromTo($(".ph-peach-2"), { y: 420, x: -60 }, { y: 0, x: 0, duration: 1.3, immediateRender: false }, t + 0.15)
      .set($(".ph-jar-b, .ph-orbit"), { autoAlpha: 0 }, t + 1.45)
      .addLabel("scene4", t + 1.5);

    /* ---------- OUTRO : lid up, jar down, everything fades ---------- */
    t += 1.5 + HOLD.s4;
    if (mode !== "scroll") {
      tl.to($(A + ".ph-jar-lid"), { y: UP * 1.5, x: 60, rotation: 8, duration: 1.2 }, t)
        .to($(A + ".ph-jar-body"), { y: DOWN * 1.2, rotation: 8, duration: 1.2 }, t)
        .to($(A + ".ph-jar-shadow"), { opacity: 0, duration: 0.4 }, t)
        .to($(".ph-how, .ph-model, .ph-panel, .ph-peach-2, .ph-shadow"), { opacity: 0, duration: 1.1 }, t + 0.1)
        .to({}, { duration: 0.35 }, t + 1.2);
    }

    play();
  }

  function play() {
    var labels = ["scene1", "scene2", "scene3", "scene4"];

    if (reduce) {                       // reduced motion: simple scene change, no movement
      var i = 0;
      tl.pause("scene1");
      fallbackTimer = setInterval(function () { i = (i + 1) % 4; tl.pause(labels[i]); }, 6000);
    } else if (mode === "scroll" && window.ScrollTrigger) {
      // intro plays once by itself, the rest follows the scroll
      tl.tweenFromTo(0, "scene1", {
        onComplete: function () {
          trigger = ScrollTrigger.create({
            trigger: root, start: "top top", end: "+=350%", pin: true, scrub: 0.6,
            animation: tl.tweenFromTo("scene1", "scene4", { paused: true, ease: "none", immediateRender: false })
          });
          ScrollTrigger.refresh();
        }
      });
    } else {
      tl.repeat(-1).timeScale(SPEED);
      if (onScreen) tl.play(0);
    }
  }

  // pause when the section is not visible (saves battery / CPU)
  if (mode !== "scroll" && !reduce && "IntersectionObserver" in window) {
    io = new IntersectionObserver(function (e) {
      onScreen = e[0].isIntersecting;
      if (tl) tl.paused(!onScreen);
    }, { threshold: 0.15 });
    io.observe(root);
  }

  // wait for the photos (max 4s) so the intro starts with everything in place
  (window.phPhotos ? window.phPhotos(root) : Promise.resolve()).then(function () {
    fit();
    window.addEventListener("resize", fit);
  });
  window.productHero = { get timeline() { return tl; } };   // optional: control from your own code
})();
