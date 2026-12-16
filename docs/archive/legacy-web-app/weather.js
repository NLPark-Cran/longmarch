// 天气层。
//
// 加雨天和雾天效果，让地图更真实。
// 四渡赤水是 1935 年 1 月至 4 月，主要是冬天和春天，可能有雨和雾。
//
// 用 Canvas 粒子系统，不需要外部资源。

let particles = [];
let weatherType = 'clear';  // clear, rain, fog

export function setWeather(type) {
  weatherType = type;
  particles = [];

  if (type === 'rain') {
    // 雨天：100 个雨滴
    for (let i = 0; i < 100; i++) {
      particles.push({
        x: Math.random() * 2000,
        y: Math.random() * 2000,
        speed: 5 + Math.random() * 5,
        length: 10 + Math.random() * 10,
      });
    }
  } else if (type === 'fog') {
    // 雾天：50 个雾点
    for (let i = 0; i < 50; i++) {
      particles.push({
        x: Math.random() * 2000,
        y: Math.random() * 2000,
        size: 50 + Math.random() * 100,
        opacity: 0.05 + Math.random() * 0.1,
      });
    }
  }
}

export function drawWeather(ctx, width, height, dt) {
  if (weatherType === 'clear') return;

  if (weatherType === 'rain') {
    ctx.strokeStyle = 'rgba(150,180,200,0.3)';
    ctx.lineWidth = 1;

    for (const p of particles) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x, p.y + p.length);
      ctx.stroke();

      // 更新位置
      p.y += p.speed;
      if (p.y > height) {
        p.y = -p.length;
        p.x = Math.random() * width;
      }
    }
  } else if (weatherType === 'fog') {
    for (const p of particles) {
      const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
      gradient.addColorStop(0, `rgba(200,200,200,${p.opacity})`);
      gradient.addColorStop(1, 'rgba(200,200,200,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
    }
  }
}
