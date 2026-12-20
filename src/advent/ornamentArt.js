import { launch, step } from "./baubles.js";

const colors = {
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
  return (s, aim) => {
    c.drawImage(bg, 0, 0, 360, 540);
    for (let i = 0; i < 46; i++)
      dot(
        (i * 133) % 360,
        (i * i * 23 + s.time * (11 + (i % 17))) % 540,
        1 + (i % 3) * 0.35,
        "#ffffff80",
      );
    for (const { x, y, type, hit } of s.pegs) {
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
    }
    if (aim) {
      const b = launch(s.angle);
      for (let j = 0; j < 155; j++) {
        const p = step(b, s.pegs);
        if (j % 3 === 0) dot(b.x, b.y, 1.9, "#f1ffffc9");
        if (p) {
          c.beginPath();
          c.arc(p.x, p.y, 14, 0, Math.PI * 2);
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
      dot(s.ball.x, s.ball.y, 12, "#aeffff59");
      dot(s.ball.x, s.ball.y, 7, "#fff");
    }
    for (const v of s.fx) {
      c.globalAlpha = Math.min(1, v.life * 3);
      if (v.label) text(v.label, v.x, v.y, 16, "#fff5b0");
      else star(v.x, v.y, v.size, v.color);
    }
    c.globalAlpha = 1;
    rect(0, 501, 360, 39, "#081430ec");
    text(s.caption, 180, 526, 14, "#fff2bb");
  };
}
