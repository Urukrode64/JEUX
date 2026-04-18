function rectsOverlap(x1, y1, w1, h1, x2, y2, w2, h2) {
    if ((x1 > (x2 + w2)) || ((x1 + w1) < x2)) return false;
    if ((y1 > (y2 + h2)) || ((y1 + h1) < y2)) return false;
    return true;
}

function circRectsOverlap(x0, y0, w0, h0, cx, cy, r) {
    let testX = cx, testY = cy;
    if (testX < x0) testX = x0;
    if (testX > (x0 + w0)) testX = (x0 + w0);
    if (testY < y0) testY = y0;
    if (testY > (y0 + h0)) testY = (y0 + h0);
    return (((cx - testX) * (cx - testX) + (cy - testY) * (cy - testY)) < r * r);
}

function traiteCollisionsJoueurAvecBords() {
    if (zelda.x > canvas.width - zelda.width) {
        zelda.x = canvas.width - zelda.width;
    } else if (zelda.x < 0) {
        zelda.x = 0;
    }
}

function traiteCollisionsPillardAvecBords(p) {
    if (p.x > canvas.width - p.width) {
        p.x = canvas.width - p.width;
        p.vx = -p.vx;
    } else if (p.x < 0) {
        p.x = 0;
        p.vx = -p.vx;
    }
}

function traiteCollisionBalleAvecMonstre(b) {
    if (rectsOverlap(
        zelda.x + 10, zelda.y + 10, zelda.width - 20, zelda.height - 20,
        b.x + 15, b.y + 15, b.width - 30, b.height - 30
    )) {
        onCoinCollected(b);
        return true;
    }
    return false;
}

function traiteCollisionJoueurAvecPillard(p) {
    // L'épée tue le pillard
    const atk = zelda.getAttackBox();
    if (atk && rectsOverlap(atk.x, atk.y, atk.w, atk.h, p.x + 5, p.y + 5, p.width - 10, p.height - 10)) {
        onPillardKilled(p);
        return true;
    }
    // Sinon le pillard touche Zelda
    if (rectsOverlap(
        zelda.x + 8, zelda.y + 8, zelda.width - 16, zelda.height - 16,
        p.x + 5, p.y + 5, p.width - 10, p.height - 10
    )) {
        onPillardHit(p);
        return true;
    }
    return false;
}
