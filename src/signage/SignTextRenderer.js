import { label } from "./SignData.js";

const FONT = "Arial, 'Noto Sans Bengali', sans-serif";
function board(createCanvas, w, h, color) {
  const canvas = createCanvas(w, h), g = canvas.getContext("2d");
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#fff";
  g.lineWidth = 8;
  g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = "#fff";
  g.textBaseline = "middle";
  const text = (value, x, y, size, max, align = "left") => {
    g.font = `bold ${size}px ${FONT}`;
    g.textAlign = align;
    g.fillText(value, x, y, max);
  };
  return { canvas, text };
}

export function drawBoards(sign, bengali, createCanvas) {
  if (sign.type === "gantry") { // arrow, Bengali, English, km in two columns
    const { canvas, text } = board(createCanvas, 1600, 300, "#0b8a4b");
    sign.rows.forEach((row, i) => {
      const x = i < 3 ? 40 : 830, y = 70 + (i % 3) * 80;
      text(row.arrow, x, y, 60);
      text(bengali(row.id), x + 80, y, 42, 220);
      text(label(row.id), x + 320, y, 42, 300);
      text(String(row.km), x + 735, y, 46, 100, "right");
    });
    return [canvas];
  }
  if (sign.type === "tourist") {
    const { canvas, text } = board(createCanvas, 800, 400, "#6b3f1d");
    text("TOURIST DESTINATION", 400, 65, 44, 740, "center");
    sign.rows.forEach((row, i) => {
      text(row.name, 40, 170 + i * 120, 46, 620);
      text(`${row.km} km`, 40, 222 + i * 120, 34);
      text(row.arrow, 755, 195 + i * 120, 80, 80, "right");
    });
    return [canvas];
  }
  const name = board(createCanvas, 600, 450, "#0b8a4b");
  name.text(sign.bengali, 300, 150, 76, 540, "center");
  name.text(sign.name, 300, 285, 88, 540, "center");
  const welcome = board(createCanvas, 600, 380, "#0b8a4b");
  ["WELCOME", "TO", sign.name].forEach((line, i) => welcome.text(line, 300, 65 + i * 65, 50, 540, "center"));
  welcome.text("GOVT. OF TRIPURA", 300, 285, 34, 540, "center");
  welcome.text("P.W.D.", 300, 330, 34, 540, "center");
  return [name.canvas, welcome.canvas];
}
