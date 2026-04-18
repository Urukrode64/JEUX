// Pillard : ennemi qui patrouille horizontalement.
class Pillard {
    constructor(x, y, stepX, stepY, s, vx) {
        this.x = x;
        this.y = y;
        this.stepX = stepX;
        this.stepY = stepY;
        this.s = s;
        this.vx = vx;
        this.tab_stepX = [25, 80, 128];
        this._animCounter = 0;
        this.hp = 1;
    }

    get width()  { return 65 * this.s; }
    get height() { return 80 * this.s; }
    get cx()     { return this.x + this.width / 2; }
    get cy()     { return this.y + this.height / 2; }

    draw(ctx) {
        ctx.save();

        // Ombre
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = "#000";
        ctx.beginPath();
        ctx.ellipse(this.cx, this.y + this.height - 2, this.width * 0.45, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Flip selon le sens du déplacement
        const flip = this.vx < 0;
        if (flip) {
            ctx.translate(this.x + this.width, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(
                assets.boy,
                this.tab_stepX[this.stepX], Math.floor(this.stepY) * 100, 53, 85,
                0, this.y, this.width, this.height
            );
        } else {
            ctx.drawImage(
                assets.boy,
                this.tab_stepX[this.stepX], Math.floor(this.stepY) * 100, 53, 85,
                this.x, this.y, this.width, this.height
            );
        }

        ctx.restore();
    }

    move() {
        this._animCounter++;
        if (this._animCounter % 8 === 0) {
            this.stepX = (this.stepX + 1) % this.tab_stepX.length;
        }
        this.x += this.vx;
    }
}
