// charts.js
// Função para desenhar sparkline (Canvas API)

export function renderSparkline(canvas, points) {
  if (!canvas || !points || points.length < 2) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const min = Math.min(...points);
  const max = Math.max(...points);
  const scaleY = max - min === 0 ? 1 : (h - 4) / (max - min);
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = (i / (points.length - 1)) * (w - 4) + 2;
    const y = h - 2 - ((p - min) * scaleY);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = '#00c896';
  ctx.lineWidth = 2;
  ctx.stroke();
}
