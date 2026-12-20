import { launch, step, bumperX, position } from "./baubles.js";

const colors = {
  key: ["#ffcfff", "#b847ff", "#6505a9"],
  blue: ["#85f6ff", "#1681ed", "#162472"],
  gold: ["#fffca4", "#ffb10c", "#b53a04"],
  pink: ["#ffafb8", "#ff306a", "#831450"],
  mint: ["#a5fff0", "#00c599", "#005653"],
};
export function painter(canvas) {
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  const rect = (x, y, w, h, t, r = 0) => {
    c.fillStyle = t;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  function dot(x, y, r, t) {
    c.fillStyle = t;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function star(x, y, r, t) {
    c.beginPath();
    for (let j = 0; j < 10; j++) {
      const a = (j * Math.PI) / 5,
        d = j % 2 ? r * 0.46 : r;
      c.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d);
    }
    c.fillStyle = t;
    c.fill();
  }
  function text(str, x, y, size, color) {
    c.font = "900 " + size + "px Arial,sans-serif";
    c.textAlign = "center";
    c.fillStyle = color;
    c.fillText(str, x, y);
  }
  function gradient(x, y, r, a, b, d) {
    const g = c.createRadialGradient(x - r * 0.32, y - r * 0.42, 0, x, y, r);
    g.addColorStop(0, a);
    g.addColorStop(0.63, b);
    g.addColorStop(1, d);
    return g;
  }
  // Cache the village, sky and garland at native canvas resolution.
  const sky = c.createLinearGradient(0, 0, 65, 540);
  ["#060b28", "#192660", "#524086", "#ff929b"].forEach((col, i) =>
    sky.addColorStop(i / 3, col),
  );
  rect(0, 0, 360, 540, sky);
  for (let i = 0; i < 80; i++)
    dot((i * 79) % 360, (i * i * 7) % 445, 0.4 + (i % 3) * 0.38, "#ffffff82");
  dot(301, 97, 48, "#ffdf9610");
  dot(301, 97, 34, "#fff8d320");
  dot(301, 97, 24, "#fff3c9");
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 14; i++) {
      const x = i * 31 - j * 15,
        y = 423 + 54 * j + Math.sin(i * 81 + j) * 24;
      const col = j ? "#0e1c44" : "#352e67";
      rect(x, y, 30, 540 - y, col);
      c.beginPath();
      c.moveTo(x - 3, y);
      c.lineTo(x + 14, y - 17);
      c.lineTo(x + 32, y);
      c.fillStyle = col;
      c.fill();
      c.strokeStyle = "#c8dfff";
      c.lineWidth = 3;
      c.stroke();
      for (let k = 0; k < 4; k++)
        rect(
          x + 5 + (k % 2) * 13,
          y + 6 + Math.floor(k / 2) * 15,
          6,
          9,
          (i + k) % 3 ? "#ffcd81" : "#7e7dae",
          1,
        );
    }
  for (let i = 0; i < 360; i += 2) {
    const y = 5 + Math.sin((i * Math.PI) / 180) ** 2 * 19;
    dot(i, y, 2, "#125567");
    if (i % 18 === 0) {
      const color = ["#ffd76d", "#64ffca", "#ff719b"][(i / 18) % 3];
      dot(i, y + 3, 8, color + "24");
      dot(i, y + 3, 3, color);
    }
  }
  const bg = document.createElement("canvas");
  bg.width = 720;
  bg.height = 1080;
  bg.getContext("2d").drawImage(canvas, 0, 0);
  const tinted = document.createElement("canvas");
  tinted.width = 720;
  tinted.height = 1080;
  let previous;
  return (s, aim) => {
    if (previous !== s.i) {
      previous = s.i;
      c.drawImage(bg, 0, 0, 360, 540);
      const hue = [0, 295, 15, 340, 50, 315, 14, 310, 345, 20, 280, 52][s.i];
      if (hue) {
        c.save();
        c.globalCompositeOperation = "hue";
        rect(0, 0, 360, 540, "hsl(" + hue + " 75% 48%)");
        c.restore();
      }
      tinted.getContext("2d").drawImage(canvas, 0, 0);
    } else c.drawImage(tinted, 0, 0, 360, 540);
    function ring(x, y, r, color, w = 2) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke();
    }
    function line(x, y, u, v, col, w = 2) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
    if (s.spin) {
      if (s.ice) {
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6 + s.phase * 0.47,
            r = j % 2 ? 92 : 154;
          line(
            180,
            288,
            180 + r * Math.cos(a),
            288 + r * Math.sin(a),
            "#adffffb5",
            5,
          );
        }
      } else for (const r of [51, 99, 145]) ring(180, 288, r, "#fff8bd60", 3);
      star(180, 288, 29 + 3 * Math.sin(s.time * 4), "#ffda78");
      star(180, 288, 18, "#fffbd9");
    }
    if (s.pairs) {
      for (const id of [1, 2]) {
        const [a, b] = s.pegs.filter((p) => p.pair === id);
        if (!a.hit)
          line(a.x, a.y, b.x, b.y, id === 1 ? "#ff82b4" : "#58fff4", 4);
      }
    }
    if (s.bumper) {
      const x = bumperX(s.phase);
      line(59, 76, 301, 76, "#fff5", 1);
      dot(x, 76, 14, "#fff");
      dot(x, 76, 12, "#d21d46");
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3 + s.time * 3;
        line(x, 76, x + 11 * Math.cos(a), 76 + 11 * Math.sin(a), "white", 3);
      }
    }
    if (s.portal) {
      for (const x of [3, 357]) {
        for (const y of [163, 432]) {
          const col = y === 163 ? "#dd91ff" : "#51ffe7";
          rect(x - 7, y - 45, 14, 90, col + "66", 7);
          rect(x - 3, y - 45, 6, 90, col, 3);
          for (let j = 0; j < 5; j++)
            dot(x, y - 42 + ((s.time * 48 + j * 17) % 85), 2, "white");
        }
      }
    }
    if (s.wind) {
      const sign = s.turn % 2 ? -1 : 1;
      for (let j = 0; j < 13; j++) {
        const x = 180 + sign * (((s.time * 100 + 57 * j) % 420) - 210),
          y = 81 + j * 31;
        line(x, y, x - 26 * sign, y, "#a9fffba3");
        line(x, y, x - 6 * sign, y - 4, "#a9fffba3");
        line(x, y, x - 6 * sign, y + 4, "#a9fffba3");
      }
    }
    if (s.boss) {
      dot(180, 367, 110, "#defaffaa");
      dot(180, 221, 69, "#defaffaa");
      dot(165, 215, 5, "#232447");
      dot(195, 215, 5, "#232447");
      line(180, 233, 200, 239, "#ff7300", 7);
      rect(111, 274, 138, 17, "#d6395e", 7);
    }
    for (let i = 0; i < 46; i++)
      dot(
        (i * 133) % 360,
        (i * i * 23 + s.time * (11 + (i % 17))) % 540,
        1 + (i % 3) * 0.35,
        "#ffffff80",
      );
    for (const peg of s.pegs) {
      const { type, hit, hp, pair } = peg;
      const { x, y } = position(peg, s.phase);
      if (hit) continue;
      const cols = colors[type];
      if (type === "gold")
        dot(x, y, 15 + Math.sin(s.time * 4 + y) * 1.6, "#ffcb432b");
      rect(x - 3, y - 14, 6, 6, "#ffc970", 1);
      dot(x, y, 11.4, cols[0]);
      dot(x, y, 10.6, gradient(x, y, 11, ...cols));
      if (type === "gold") star(x, y, 7, "#984515");
      if (type === "pink") text("+", x, y + 5, 16, "white");
      if (type === "mint") text("✳", x, y + 5, 15, "white");
      dot(x - 4, y - 5, 2, "#ffffffb0");
      if (type === "key") {
        ring(x - 3, y - 3, 4, "white");
        line(x, y, x + 6, y + 6, "white", 3);
        line(x + 4, y + 4, x + 7, y + 1, "white");
      }
      if (pair) {
        dot(x, y, 10, pair === 1 ? "#c42364" : "#006c79");
        text("♥", x, y + 5, 15, "#fff");
      }
      if (type === "gold" && s.boss) {
        dot(x, y, 13, "#af133e");
        ring(x, y, 13, "#ffce87");
        text(hp, x, y + 5, 15, "white");
      } else if (hp > 1) {
        rect(x - 13, y - 13, 26, 26, "#abfaff85", 6);
        ring(x, y, 13, "#85ffff");
        text("2", x, y + 5, 15, "#022b61");
      }
      if (type === "gold" && s.key && !s.unlocked) {
        dot(x, y, 11, "#311854");
        ring(x, y - 2, 4, "white");
        rect(x - 6, y - 2, 12, 8, "#ffcf68", 2);
      }
    }
    if (aim) {
      const b = launch(s.angle, s);
      for (let j = 0; j < 155; j++) {
        const p = step(b, s);
        if (j % 3 === 0) dot(b.x, b.y, 1.9, "#f1ffffc9");
        if (p) {
          c.beginPath();
          const pt = position(p, b.phase + b.age);
          c.arc(pt.x, pt.y, 14, 0, Math.PI * 2);
          c.strokeStyle = "white";
          c.lineWidth = 1.6;
          c.stroke();
          break;
        }
        if (b.y > 540) break;
      }
    }
    c.save();
    c.translate(180, 40);
    c.rotate(-s.angle);
    rect(-11, 0, 22, 32, "#e32c58", 6);
    rect(-12, 23, 24, 7, "#ffdf83", 3);
    dot(0, 0, 19, "#9f2857");
    dot(0, 0, 16, "#ffda79");
    dot(0, 0, 13, "#123461");
    star(0, 0, 10, "#fff1c7");
    c.restore();
    if (s.ball) {
      s.trail.forEach((v, i) => dot(v.x, v.y, 1 + i * 0.36, "#9affff66"));
      dot(s.ball.x, s.ball.y, 13, s.ball.power ? "#ff6800" : "#aeffff59");
      dot(s.ball.x, s.ball.y, 7, "#fff");
    }
    for (const v of s.fx) {
      c.globalAlpha = Math.min(1, v.life * 3);
      if (v.label) text(v.label, v.x, v.y, 16, "#fff5b0");
      else star(v.x, v.y, v.size, v.color);
    }
    c.globalAlpha = 1;
    rect(0, 501, 360, 39, "#081430ec");
    text(s.caption, 180, 526, s.caption.length > 39 ? 12 : 14, "#fff2bb");
  };
}
