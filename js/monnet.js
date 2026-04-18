// Pièce qui tombe du haut de l'écran.
class Monnet {
    constructor(x, y, stepX, stepY, s, vy) {
        this.x = x;
        this.y = y;
        this.stepX = stepX;
        this.stepY = stepY;
        this.s = s;
        this.vy = vy;
        this.rot = 0;
        this.tab_stepX = [0, 100, 190, 150, 70, 0];
        this._animCounter = 0;
    }

    get width()  { return 87 * this.s; }
    get height() { return 130 * this.s; }
    get cx()     { return this.x + this.width / 2; }
    get cy()     { return this.y + this.height / 2; }

    draw(ctx) {
        ctx.save();

        // Halo doré
        ctx.shadowBlur = 22;
        ctx.shadowColor = "rgba(255, 210, 63, 0.8)";

        ctx.drawImage(
            assets.monnet,
            this.tab_stepX[this.stepX] || 0,
            Math.floor(this.stepY) * 130,
            100, 120,
            this.x, this.y, this.width, this.height
        );

        ctx.restore();
    }

    move() {
        this._animCounter++;
        if (this._animCounter % 4 === 0) {
            this.stepX++;
            if (this.stepX >= this.tab_stepX.length) {
                this.stepX = 0;
                this.stepY = 0;
            } else if (this.stepX === 3) {
                this.stepY = 1;
            }
        }
        this.y += this.vy;
    }
}
