// Le héros : Zelda. Gère sprite, animation, saut, attaque, invincibilité post-dégât.
class Personnage {
    constructor(x, y, stepX, stepY, s) {
        this.x = x;
        this.y = y;
        this.baseY = y;
        this.stepX = stepX;
        this.stepY = stepY;
        this.s = s;
        this.speed = 4;
        this.vy = 0;
        this.jumping = false;
        this.attacking = false;
        this.attackTimer = 0;
        this.attackDuration = 280;      // ms
        this.attackCooldown = 0;        // ms restants
        this.invincibleUntil = 0;
        this.facing = 1;                // 1 = droite, -1 = gauche
        this.walkFrame = 0;
    }

    get width()  { return 64 * this.s; }
    get height() { return 64 * this.s; }
    get cx()     { return this.x + this.width / 2; }
    get cy()     { return this.y + this.height / 2; }
    get invincible() { return performance.now() < this.invincibleUntil; }

    draw(ctx) {
        ctx.save();

        // Ombre portée
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = "#000";
        ctx.beginPath();
        ctx.ellipse(this.cx, this.baseY + this.height - 4, this.width * 0.35, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Clignotement pendant invincibilité
        if (this.invincible && Math.floor(performance.now() / 80) % 2 === 0) {
            ctx.globalAlpha = 0.35;
        }

        // Flip horizontal si face à gauche
        if (this.facing < 0) {
            ctx.translate(this.x + this.width, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(
                assets.zelda,
                Math.floor(this.stepX) * 64, Math.floor(this.stepY) * 64, 64, 64,
                0, this.y, this.width, this.height
            );
        } else {
            ctx.drawImage(
                assets.zelda,
                Math.floor(this.stepX) * 64, Math.floor(this.stepY) * 64, 64, 64,
                this.x, this.y, this.width, this.height
            );
        }

        ctx.restore();

        // Slash d'attaque
        if (this.attacking) {
            this.drawSlash(ctx);
        }
    }

    drawSlash(ctx) {
        const progress = 1 - this.attackTimer / this.attackDuration;
        const reachX = this.facing > 0 ? this.x + this.width : this.x - 40;
        ctx.save();
        ctx.translate(reachX, this.y + this.height * 0.5);
        ctx.rotate(progress * Math.PI * (this.facing > 0 ? 1 : -1));
        const grad = ctx.createLinearGradient(0, -25, 45, 25);
        grad.addColorStop(0, "rgba(255,255,255,0.95)");
        grad.addColorStop(0.5, "rgba(56,231,255,0.7)");
        grad.addColorStop(1, "rgba(255,43,214,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 50, -0.6, 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    update(dt) {
        // Gravité / saut
        if (this.jumping) {
            this.y += this.vy;
            this.vy += 0.8;
            if (this.y >= this.baseY) {
                this.y = this.baseY;
                this.vy = 0;
                this.jumping = false;
            }
        }

        // Attaque
        if (this.attacking) {
            this.attackTimer -= dt;
            if (this.attackTimer <= 0) {
                this.attacking = false;
                this.attackTimer = 0;
            }
        }
        if (this.attackCooldown > 0) this.attackCooldown -= dt;
    }

    moveLeft() {
        this.x -= this.speed;
        this.facing = -1;
        this.walkFrame += 0.25;
        this.stepX = this.walkFrame % 8;
        this.stepY = 1;
    }
    moveRight() {
        this.x += this.speed;
        this.facing = 1;
        this.walkFrame += 0.25;
        this.stepX = this.walkFrame % 8;
        this.stepY = 1;
    }
    idle() {
        this.stepY = 0;
        this.stepX = 0;
    }

    jump() {
        if (!this.jumping) {
            this.jumping = true;
            this.vy = -13;
        }
    }

    attack() {
        if (this.attackCooldown <= 0 && !this.attacking) {
            this.attacking = true;
            this.attackTimer = this.attackDuration;
            this.attackCooldown = 400;
            return true;
        }
        return false;
    }

    hit(durationMs = 1000) {
        if (this.invincible) return false;
        this.invincibleUntil = performance.now() + durationMs;
        return true;
    }

    /** Boîte de hitbox de l'épée lorsqu'attaque. */
    getAttackBox() {
        if (!this.attacking) return null;
        const w = 55, h = 50;
        return {
            x: this.facing > 0 ? this.x + this.width - 10 : this.x - w + 10,
            y: this.y + this.height * 0.2,
            w, h
        };
    }
}
