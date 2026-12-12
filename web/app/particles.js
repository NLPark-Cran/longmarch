// 粒子层。
//
// 加粒子效果：行军时尘土飞扬，渡河时水花四溅，战斗时硝烟弥漫。
// 这让地图更真实：行军不只是光点移动，还有环境反馈。
//
// 用 Canvas 粒子系统，不需要外部资源。

let particles = [];

export function emitDust(x, y) {
  // 行军尘土：小棕色粒子
  for (let i = 0; i < 5; i++) {
    particles.push({
      x: x + (Math.random() - 0.5) * 20,
      y: y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2 - 1,
      life: 1.0,
      color: 'rgba(150,130,100,0.6)',
      size: 2 + Math.random() * 3,
    });
  }
}

export function emitSplash(x, y) {
  // 渡河水花：小蓝色粒子
  for (let i = 0; i < 10; i++) {
    particles.push({
      x: x + (Math.random() - 0.5) * 30,
      y: y + (Math.random() - 0.5) * 30,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4 - 2,
      life: 1.0,
      color: 'rgba(120,180,200,0.7)',
      size: 1 + Math.random() * 2,
    });
  }
}

export function emitSmoke(x, y) {
  // 战斗硝烟：大灰色粒子
  for (let i = 0; i < 8; i++) {
    particles.push({
      x: x + (Math.random() - 0.5) * 40,
      y: y + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 1,
      vy: (Math.random() - 0.5) * 1 - 0.5,
      life: 2.0,
      color: 'rgba(100,100,100,0.4)',
      size: 5 + Math.random() * 10,
    });
  }
}

export function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= dt;

    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

export function drawParticles(ctx) {
  for (const p of particles) {
    ctx.fillStyle = p.color.replace(/[\d.]+\)$/, (p.life * 0.6) + ')');
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
}
