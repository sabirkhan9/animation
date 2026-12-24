/* Loads the free stock photos.
   - <img data-fallback>  : if the photo can't load, the local image is used.
   - <img data-cutout>    : the photo's plain background is removed in the browser,
                            its natural soft shadow is kept.
   Have your own transparent PNG? Put it in src and delete the data-cutout attribute. */
(function () {
  "use strict";

  function load(url) {
    return new Promise(function (ok, fail) {
      var i = new Image();
      i.crossOrigin = "anonymous";
      i.onload = function () { ok(i); };
      i.onerror = fail;
      i.src = url;
    });
  }

  function nums(s) { return s.split(",").map(Number); }

  function cutout(img, o) {
    var iw = img.naturalWidth, ih = img.naturalHeight;
    var W = Math.round(o.crop[2] * iw), H = Math.round(o.crop[3] * ih), N = W * H;
    var c = document.createElement("canvas"); c.width = W; c.height = H;
    var x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(img, -Math.round(o.crop[0] * iw), -Math.round(o.crop[1] * ih));
    var data = x.getImageData(0, 0, W, H), p = data.data, i, j, k, a, b, n, q;

    // 1. model the backdrop as a smooth gradient, fitted to the photo's border
    function basis(i, j) { var u = i / W * 2 - 1, v = j / H * 2 - 1; return [1, u, v, u * v, u * u, v * v]; }
    var pts = [], step = Math.max(4, W / 90 | 0), co = null, limits = [1e9, 60, 35, 22, 22, 22, 22];
    for (j = 2; j < H; j += step) for (i = 2; i < W; i += step)
      if (i < W * .06 || i > W * .94 || j < H * .12 || j > H * .9) pts.push([i, j]);
    limits.forEach(function (lim) {
      var A = [], B = [];
      for (a = 0; a < 6; a++) { A.push([0, 0, 0, 0, 0, 0]); B.push([0, 0, 0]); }
      pts.forEach(function (pt) {
        var f = basis(pt[0], pt[1]), o4 = (pt[1] * W + pt[0]) * 4, e = 0, a, b, k, m;
        if (co) {
          for (k = 0; k < 3; k++) { for (m = 0, a = 0; a < 6; a++) m += f[a] * co[a][k]; e += Math.abs(m - p[o4 + k]); }
          if (e > lim) return;
        }
        for (a = 0; a < 6; a++) {
          for (b = 0; b < 6; b++) A[a][b] += f[a] * f[b];
          for (k = 0; k < 3; k++) B[a][k] += f[a] * p[o4 + k];
        }
      });
      for (a = 0; a < 6; a++) {
        A[a][a] += .01; var pv = A[a][a];
        for (b = 0; b < 6; b++) A[a][b] /= pv;
        for (k = 0; k < 3; k++) B[a][k] /= pv;
        for (var r = 0; r < 6; r++) if (r !== a) {
          var g = A[r][a];
          for (b = 0; b < 6; b++) A[r][b] -= g * A[a][b];
          for (k = 0; k < 3; k++) B[r][k] -= g * B[a][k];
        }
      }
      co = B;
    });

    // 2. per pixel: colour distance from the backdrop + how much darker it is (shadow)
    var res = new Float32Array(N), dark = new Float32Array(N), bg = [0, 0, 0];
    for (j = 0; j < H; j++) for (i = 0; i < W; i++) {
      var f = basis(i, j), o4, dd = 0, dp = 0, e = 0;
      n = j * W + i; o4 = n * 4;
      for (k = 0; k < 3; k++) {
        var m = 0; for (a = 0; a < 6; a++) m += f[a] * co[a][k];
        m = bg[k] = m < 0 ? 0 : m > 255 ? 255 : m; dd += m * m; dp += m * p[o4 + k];
      }
      q = dp / dd;
      for (k = 0; k < 3; k++) { var df = p[o4 + k] - q * bg[k]; e += df * df; }
      res[n] = Math.sqrt(e); dark[n] = q;
    }

    // 3. flood in from the top, bottom and left edges
    var LO = o.edge[0], HI = o.edge[1], seen = new Uint8Array(N), st = [];
    for (i = 0; i < W; i++) st.push(i, (H - 1) * W + i);
    for (j = 0; j < H; j++) st.push(j * W);
    while (st.length) {
      n = st.pop();
      if (seen[n] || res[n] >= HI || dark[n] <= o.shadow) continue;
      seen[n] = 1; i = n % W;
      if (i) st.push(n - 1);
      if (i < W - 1) st.push(n + 1);
      if (n >= W) st.push(n - W);
      if (n < N - W) st.push(n + W);
    }
    for (n = 0; n < N; n++) if (seen[n]) {
      var z = n * 4, t = Math.max(0, (res[n] - LO) / (HI - LO));
      var sh = Math.max(0, Math.min(1, 1 - dark[n] - .03)), al = t + (1 - t) * sh;
      if (al <= 0) { p[z + 3] = 0; continue; }
      for (k = 0; k < 3; k++) p[z + k] = p[z + k] * t / al;
      p[z + 3] = al * 255;
    }
    x.putImageData(data, 0, 0);

    // 4. optional: stretch the right end (longer forearm for wide screens)
    if (o.extend) {
      var part = Math.round(W * o.extend[0]), keep = W - part, c2 = document.createElement("canvas");
      c2.width = keep + part * o.extend[1]; c2.height = H;
      var y = c2.getContext("2d");
      y.drawImage(c, 0, 0, keep, H, 0, 0, keep, H);
      y.drawImage(c, keep, 0, part, H, keep, 0, part * o.extend[1], H);
      c = c2;
    }
    return c;
  }

  window.phPhotos = function (root) {
    root.querySelectorAll("img[data-fallback]").forEach(function (im) {
      function local() {
        if (im.classList.contains("is-fallback")) return;
        im.classList.add("is-fallback"); im.src = im.dataset.fallback;
      }
      im.addEventListener("error", local);
      if (im.complete && !im.naturalWidth) local();
    });

    var groups = {};
    root.querySelectorAll("img[data-cutout]").forEach(function (im) {
      (groups[im.dataset.cutout] = groups[im.dataset.cutout] || []).push(im);
    });
    var jobs = Object.keys(groups).map(function (url) {
      var d = groups[url][0].dataset;
      return load(url).then(function (img) {
        var c = cutout(img, { crop: nums(d.crop), edge: nums(d.edge), shadow: +d.shadow, extend: d.extend && nums(d.extend) });
        return new Promise(function (ok) { c.toBlob(ok, "image/webp", .92); });
      }).then(function (blob) {
        var src = URL.createObjectURL(blob);
        return Promise.all(groups[url].map(function (im) {
          im.src = src; im.parentNode.classList.add("is-photo");
          return im.decode ? im.decode().catch(function () {}) : null;
        }));
      }).catch(function () { /* photo not reachable: local image stays */ });
    });
    return Promise.race([Promise.all(jobs), new Promise(function (ok) { setTimeout(ok, 4000); })]);
  };
})();
