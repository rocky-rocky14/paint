const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const colorInput = document.getElementById("color");
const sizeInput = document.getElementById("size");
const sizeValue = document.getElementById("size-value");
const eraserBtn = document.getElementById("eraser");
const undoBtn = document.getElementById("undo");
const clearBtn = document.getElementById("clear");
const downloadBtn = document.getElementById("download");
const colorPresets = document.querySelectorAll(".color-preset");

let isDrawing = false;
let lastX = 0;
let lastY = 0;
let isEraser = false;
const history = [];
const MAX_HISTORY = 30;

function resizeCanvas() {
  const wrap = canvas.parentElement;
  const rect = wrap.getBoundingClientRect();
  const snapshot = history.length > 0 ? canvas.toDataURL() : null;

  canvas.width = rect.width;
  canvas.height = Math.max(rect.height, 400);

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (snapshot) {
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0);
    img.src = snapshot;
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    saveState();
  }
}

function saveState() {
  history.push(canvas.toDataURL());
  if (history.length > MAX_HISTORY) {
    history.shift();
  }
  undoBtn.disabled = history.length <= 1;
}

function undo() {
  if (history.length <= 1) return;
  history.pop();
  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
  };
  img.src = history[history.length - 1];
  undoBtn.disabled = history.length <= 1;
}

function getPos(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

function startDraw(e) {
  e.preventDefault();
  isDrawing = true;
  const { x, y } = getPos(e);
  lastX = x;
  lastY = y;
}

function draw(e) {
  if (!isDrawing) return;
  e.preventDefault();

  const { x, y } = getPos(e);
  ctx.beginPath();
  ctx.moveTo(lastX, lastY);
  ctx.lineTo(x, y);
  ctx.strokeStyle = isEraser ? "#ffffff" : colorInput.value;
  ctx.lineWidth = sizeInput.value;
  ctx.stroke();
  lastX = x;
  lastY = y;
}

function stopDraw() {
  if (!isDrawing) return;
  isDrawing = false;
  saveState();
}

function setEraser(active) {
  isEraser = active;
  eraserBtn.setAttribute("aria-pressed", String(active));
  canvas.classList.toggle("eraser-mode", active);
}

function setColor(color) {
  colorInput.value = color;
  setEraser(false);
  colorPresets.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.color === color);
  });
}

function clearCanvas() {
  if (!confirm("キャンバスをクリアしますか？")) return;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  saveState();
}

function downloadFilename() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `drawing-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.png`;
}

function downloadImage() {
  canvas.toBlob((blob) => {
    if (!blob) {
      alert("画像の保存に失敗しました。");
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = downloadFilename();
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, "image/png");
}

sizeInput.addEventListener("input", () => {
  sizeValue.textContent = sizeInput.value;
});

colorInput.addEventListener("input", () => {
  setEraser(false);
  colorPresets.forEach((btn) => btn.classList.remove("active"));
});

colorPresets.forEach((btn) => {
  btn.addEventListener("click", () => setColor(btn.dataset.color));
});

eraserBtn.addEventListener("click", () => setEraser(!isEraser));
undoBtn.addEventListener("click", undo);
clearBtn.addEventListener("click", clearCanvas);
downloadBtn.addEventListener("click", downloadImage);

canvas.addEventListener("mousedown", startDraw);
canvas.addEventListener("mousemove", draw);
canvas.addEventListener("mouseup", stopDraw);
canvas.addEventListener("mouseleave", stopDraw);

canvas.addEventListener("touchstart", startDraw, { passive: false });
canvas.addEventListener("touchmove", draw, { passive: false });
canvas.addEventListener("touchend", stopDraw);

window.addEventListener("resize", resizeCanvas);

setColor("#222222");
resizeCanvas();
