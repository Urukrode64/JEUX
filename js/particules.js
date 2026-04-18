// Effets visuels légers : particules + textes flottants
class Particule {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 4;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed - 1;
        this.life = 1;
        this.decay = 0.02 + Math.random() * 0.02;
        this.size = 2 + Math.random() * 3;
        this.color = color;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.15;
        this.vx *= 0.98;
        this.life -= this.decay;
    }
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    get dead() { return this.life <= 0; }
}

class FloatingText {
    constructor(x, y, text, color = "#ffd23f") {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.life = 1;
        this.vy = -1.4;
    }
    update() {
        this.y += this.vy;
        this.vy *= 0.96;
        this.life -= 0.018;
    }
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.font = "bold 18px 'Press Start 2P', monospace";
        ctx.fillStyle = this.color;
        ctx.strokeStyle = "rgba(0,0,0,0.6)";
        ctx.lineWidth = 4;
        ctx.textAlign = "center";
        ctx.strokeText(this.text, this.x, this.y);
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
    get dead() { return this.life <= 0; }
}

class ScreenShake {
    constructor() { this.intensity = 0; }
    trigger(i = 6) { this.intensity = Math.max(this.intensity, i); }
    apply(ctx) {
        if (this.intensity > 0.1) {
            const dx = (Math.random() - 0.5) * this.intensity;
            const dy = (Math.random() - 0.5) * this.intensity;
            ctx.translate(dx, dy);
            this.intensity *= 0.85;
        } else {
            this.intensity = 0;
        }
    }
}
