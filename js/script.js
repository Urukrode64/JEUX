// ============================================================
//  Zelda's Quest — boucle principale & gestion des états du jeu
// ============================================================

window.onload = init;

let canvas, ctx, canvasLargeur, canvasHauteur;
let assets;
let zelda;

let niveauCourant = 1;
let score = 0;
let scoreDebutNiveau = 0; // score au début du niveau en cours (pour progression isolée)
let vies = 3;
let combo = 1;
let lastCoinTime = 0;
let comboTimeout = 1800;

let etatJeu = "MenuPrincipal"; // MenuPrincipal | JeuEnCours | EcranChangementNiveau | GameOver | Pause | Victoire
let tableauDesBalles = [];
let tableauDesPillards = [];
let particules = [];
let floatingTexts = [];
let shake;
let soundOn = true;

let lastTs = 0;
let menuTick = 0;
let currentMusic = null;
let musicStarted = false;

const inputKeys = new Map();
const pressedOnce = new Set(); // touches à usage unique (tant que pas relâchées)

function init() {
    shake = new ScreenShake();
    window.addEventListener('keydown', (e) => {
        inputKeys.set(e.key, true);
        if (["ArrowLeft", "ArrowRight", " ", "Space"].includes(e.key)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
        inputKeys.set(e.key, false);
        pressedOnce.delete(e.key);
    });

    loadAssets(startGame);
}

function startGame(assetsLoaded) {
    canvas = document.querySelector("#myCanvas");
    ctx = canvas.getContext("2d");
    canvasLargeur = canvas.width;
    canvasHauteur = canvas.height;
    assets = assetsLoaded;

    // Musique de fond chargée en arrière-plan (ne bloque pas le démarrage)
    if (typeof loadMusicAsync === "function") loadMusicAsync(assets);

    canvas.addEventListener("mousedown", handleCanvasClick);

    const soundBtn = document.getElementById("soundToggle");
    if (soundBtn) {
        soundBtn.addEventListener("click", () => {
            soundOn = !soundOn;
            soundBtn.textContent = soundOn ? "🔊" : "🔇";
            if (!soundOn && currentMusic && currentMusic.stop) {
                try { currentMusic.stop(); } catch (e) {}
            } else if (soundOn && currentMusic && currentMusic.play) {
                try { currentMusic.play(); } catch (e) {}
            }
        });
    }

    // La musique doit être déclenchée après une interaction utilisateur (autoplay policy)
    const startMusicOnce = () => {
        if (musicStarted) return;
        musicStarted = true;
        playMusic("concertino");
    };
    canvas.addEventListener("mousedown", startMusicOnce, { once: true });
    window.addEventListener("keydown", startMusicOnce, { once: true });

    resetPartie();
    updateHUD();
    requestAnimationFrame(animationLoop);
}

function resetPartie() {
    niveauCourant = 1;
    score = 0;
    scoreDebutNiveau = 0;
    vies = 3;
    combo = 1;
    tableauDesBalles = [];
    tableauDesPillards = [];
    particules = [];
    floatingTexts = [];
    zelda = new Personnage(canvas.width / 2 - 32, canvas.height - 80, 0, 0, 1);
}

// ---- Entrée souris -----------------------------------------
function handleCanvasClick() {
    switch (etatJeu) {
        case "MenuPrincipal":
            etatJeu = "JeuEnCours";
            creerDesBalles(niveauCourant + 1);
            break;
        case "EcranChangementNiveau":
            niveauSuivant();
            break;
        case "GameOver":
        case "Victoire":
            resetPartie();
            etatJeu = "MenuPrincipal";
            updateHUD();
            break;
    }
}

// ---- Boucle principale -------------------------------------
function handleGlobalKey() {
    // Permet d'avancer depuis les écrans de transition avec la touche d'attaque
    if ((inputKeys.get("a") || inputKeys.get("A")) && !pressedOnce.has("a-global")) {
        pressedOnce.add("a-global");
        switch (etatJeu) {
            case "MenuPrincipal":
                etatJeu = "JeuEnCours";
                creerDesBalles(niveauCourant + 1);
                break;
            case "EcranChangementNiveau":
                niveauSuivant();
                break;
            case "GameOver":
            case "Victoire":
                resetPartie();
                etatJeu = "MenuPrincipal";
                updateHUD();
                break;
        }
    }
    if (!inputKeys.get("a") && !inputKeys.get("A")) {
        pressedOnce.delete("a-global");
    }
}

function animationLoop(ts) {
    const dt = Math.min(40, ts - lastTs || 16);
    lastTs = ts;

    handleGlobalKey();
    manageMusic();

    ctx.save();
    shake.apply(ctx);
    ctx.clearRect(-20, -20, canvasLargeur + 40, canvasHauteur + 40);

    drawBackground(ts);

    switch (etatJeu) {
        case "MenuPrincipal":          afficheMenuPrincipal(ts); break;
        case "JeuEnCours":             updateJeu(dt, ts); break;
        case "Pause":                  drawPauseOverlay(); break;
        case "EcranChangementNiveau":  afficheEcranChangementNiveau(ts); break;
        case "GameOver":               afficheEcranGameOver(ts); break;
        case "Victoire":               afficheVictoire(ts); break;
    }

    // Particules & textes flottants (toujours au-dessus)
    particules.forEach(p => { p.update(); p.draw(ctx); });
    particules = particules.filter(p => !p.dead);
    floatingTexts.forEach(t => { t.update(); t.draw(ctx); });
    floatingTexts = floatingTexts.filter(t => !t.dead);

    ctx.restore();
    requestAnimationFrame(animationLoop);
}

// ---- Décor parallaxe ---------------------------------------
function drawBackground(ts) {
    // Lune
    const t = ts * 0.0002;
    ctx.save();
    ctx.globalAlpha = 0.85;
    const moonX = 500, moonY = 80;
    const grad = ctx.createRadialGradient(moonX, moonY, 5, moonX, moonY, 50);
    grad.addColorStop(0, "rgba(255, 255, 230, 0.95)");
    grad.addColorStop(0.4, "rgba(255, 210, 63, 0.4)");
    grad.addColorStop(1, "rgba(255, 210, 63, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(moonX - 60, moonY - 60, 120, 120);
    ctx.fillStyle = "#fff6d4";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Collines lointaines
    ctx.save();
    ctx.fillStyle = "rgba(70, 32, 110, 0.6)";
    ctx.beginPath();
    ctx.moveTo(0, 380);
    for (let x = 0; x <= canvasLargeur; x += 40) {
        ctx.lineTo(x, 380 - Math.sin(x * 0.02 + t) * 18 - 30);
    }
    ctx.lineTo(canvasLargeur, canvasHauteur);
    ctx.lineTo(0, canvasHauteur);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(40, 16, 80, 0.75)";
    ctx.beginPath();
    ctx.moveTo(0, 420);
    for (let x = 0; x <= canvasLargeur; x += 30) {
        ctx.lineTo(x, 420 - Math.sin(x * 0.03 + t * 2) * 14 - 10);
    }
    ctx.lineTo(canvasLargeur, canvasHauteur);
    ctx.lineTo(0, canvasHauteur);
    ctx.closePath();
    ctx.fill();

    // Sol
    const floorGrad = ctx.createLinearGradient(0, 460, 0, canvasHauteur);
    floorGrad.addColorStop(0, "rgba(255, 43, 214, 0.2)");
    floorGrad.addColorStop(1, "rgba(10, 3, 51, 0.95)");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 460, canvasLargeur, canvasHauteur - 460);

    // Ligne de néon au sol
    ctx.strokeStyle = "rgba(56, 231, 255, 0.8)";
    ctx.lineWidth = 2;
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#38e7ff";
    ctx.beginPath();
    ctx.moveTo(0, 460);
    ctx.lineTo(canvasLargeur, 460);
    ctx.stroke();
    ctx.restore();
}

// ---- JEU EN COURS ------------------------------------------
function updateJeu(dt, ts) {
    // Pause
    if (inputKeys.get("p") && !pressedOnce.has("p")) {
        pressedOnce.add("p");
        etatJeu = "Pause";
        return;
    }

    // Contrôles
    let moving = false;
    if (inputKeys.get("ArrowRight")) { zelda.moveRight(); moving = true; }
    if (inputKeys.get("ArrowLeft"))  { zelda.moveLeft();  moving = true; }
    if (!moving) zelda.idle();

    if (inputKeys.get(" ") && !pressedOnce.has(" ")) {
        pressedOnce.add(" ");
        zelda.jump();
    }
    if ((inputKeys.get("a") || inputKeys.get("A")) && !pressedOnce.has("a")) {
        pressedOnce.add("a");
        if (zelda.attack()) {
            spawnSlashParticles();
        }
    }

    zelda.update(dt);
    traiteCollisionsJoueurAvecBords();

    // Pièces
    tableauDesBalles.forEach(b => {
        b.move();
        traiteCollisionBalleAvecMonstre(b);
    });
    tableauDesBalles = tableauDesBalles.filter(b => b.y <= canvasHauteur && !b._pickedUp);

    // Pillards
    tableauDesPillards.forEach(p => {
        p.move();
        traiteCollisionsPillardAvecBords(p);
        traiteCollisionJoueurAvecPillard(p);
    });
    tableauDesPillards = tableauDesPillards.filter(p => !p._dead);

    // Expiration du combo
    if (ts - lastCoinTime > comboTimeout && combo > 1) {
        combo = 1;
        toggleComboCard(false);
        updateHUD();
    }

    // Dessin : pillards, pièces, héros
    tableauDesPillards.forEach(p => p.draw(ctx));
    tableauDesBalles.forEach(b => b.draw(ctx));
    zelda.draw(ctx);

    drawHUDCanvas();

    // Conditions de transition
    if (niveauFini()) {
        etatJeu = "EcranChangementNiveau";
        return;
    }
    if (tableauDesBalles.length === 0) creerDesBalles(niveauCourant + 2);
    if (tableauDesPillards.length === 0 && niveauCourant >= 3) {
        creerDesPillards(Math.min(3, Math.ceil(niveauCourant / 3)));
    }

    if (score <= -200 || vies <= 0) {
        etatJeu = "GameOver";
    }
    if (niveauCourant > 10) {
        etatJeu = "Victoire";
    }
}

// ---- HUD in-canvas (barre de progression) ------------------
function drawHUDCanvas() {
    const target = deltaCibleNiveau();
    const pct = Math.max(0, Math.min(1, progressionNiveau() / target));
    ctx.save();
    ctx.fillStyle = "rgba(10,3,40,0.7)";
    ctx.fillRect(20, 20, 200, 12);
    const barGrad = ctx.createLinearGradient(20, 20, 220, 32);
    barGrad.addColorStop(0, "#38e7ff");
    barGrad.addColorStop(1, "#ff2bd6");
    ctx.fillStyle = barGrad;
    ctx.fillRect(20, 20, 200 * pct, 12);
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.strokeRect(20, 20, 200, 12);
    ctx.font = "10px 'Press Start 2P', monospace";
    ctx.fillStyle = "#ecf0ff";
    ctx.fillText("PROGRESSION", 20, 50);
    ctx.restore();
}

// ---- MENU PRINCIPAL ----------------------------------------
function afficheMenuPrincipal(ts) {
    menuTick++;
    ctx.save();
    // Titre
    const pulse = Math.sin(ts * 0.003) * 0.1 + 1;
    ctx.translate(canvasLargeur / 2, 160);
    ctx.scale(pulse, pulse);
    ctx.font = "bold 42px 'Press Start 2P', monospace";
    ctx.textAlign = "center";
    ctx.shadowBlur = 25;
    ctx.shadowColor = "#ff2bd6";
    ctx.fillStyle = "#ff2bd6";
    ctx.fillText("ZELDA'S", 0, 0);
    ctx.shadowColor = "#38e7ff";
    ctx.fillStyle = "#38e7ff";
    ctx.fillText("QUEST", 0, 55);
    ctx.restore();

    // Bouton jouer
    const blink = Math.floor(ts / 500) % 2;
    ctx.save();
    ctx.font = "20px 'Press Start 2P', monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = blink ? "#ffd23f" : "#ecf0ff";
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ffd23f";
    ctx.fillText("► CLIQUE POUR JOUER ◄", canvasLargeur / 2, 340);
    ctx.restore();

    // Petits conseils
    ctx.save();
    ctx.font = "11px 'Press Start 2P', monospace";
    ctx.fillStyle = "rgba(236, 240, 255, 0.7)";
    ctx.textAlign = "center";
    ctx.fillText("← → pour te déplacer   A pour attaquer   ESPACE pour sauter", canvasLargeur / 2, 400);
    ctx.restore();
}

function drawPauseOverlay() {
    // Continue à dessiner le monde en fond gelé
    tableauDesPillards.forEach(p => p.draw(ctx));
    tableauDesBalles.forEach(b => b.draw(ctx));
    zelda.draw(ctx);

    ctx.save();
    ctx.fillStyle = "rgba(11, 2, 33, 0.75)";
    ctx.fillRect(0, 0, canvasLargeur, canvasHauteur);
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 36px 'Press Start 2P', monospace";
    ctx.textAlign = "center";
    ctx.shadowBlur = 20;
    ctx.shadowColor = "#ffd23f";
    ctx.fillText("PAUSE", canvasLargeur / 2, 230);
    ctx.font = "14px 'Press Start 2P', monospace";
    ctx.fillStyle = "#ecf0ff";
    ctx.fillText("Appuie sur P pour reprendre", canvasLargeur / 2, 280);
    ctx.restore();

    if (inputKeys.get("p") && !pressedOnce.has("p")) {
        pressedOnce.add("p");
        etatJeu = "JeuEnCours";
    }
}

function afficheEcranChangementNiveau(ts) {
    const blink = Math.floor(ts / 500) % 2;
    ctx.save();
    ctx.fillStyle = "rgba(11, 2, 33, 0.65)";
    ctx.fillRect(0, 0, canvasLargeur, canvasHauteur);
    ctx.textAlign = "center";
    ctx.font = "bold 26px 'Press Start 2P', monospace";
    ctx.shadowBlur = 18;
    ctx.shadowColor = "#5bff98";
    ctx.fillStyle = "#5bff98";
    ctx.fillText("NIVEAU " + niveauCourant + " TERMINÉ !", canvasLargeur / 2, 200);
    ctx.font = "16px 'Press Start 2P', monospace";
    ctx.fillStyle = blink ? "#ffd23f" : "#ecf0ff";
    ctx.fillText("Clique pour continuer", canvasLargeur / 2, 270);
    ctx.restore();
}

function afficheEcranGameOver(ts) {
    const blink = Math.floor(ts / 500) % 2;
    ctx.save();
    ctx.fillStyle = "rgba(40, 0, 0, 0.8)";
    ctx.fillRect(0, 0, canvasLargeur, canvasHauteur);
    ctx.textAlign = "center";
    ctx.font = "bold 36px 'Press Start 2P', monospace";
    ctx.shadowBlur = 25;
    ctx.shadowColor = "#ff5470";
    ctx.fillStyle = "#ff5470";
    ctx.fillText("GAME OVER", canvasLargeur / 2, 190);
    ctx.font = "14px 'Press Start 2P', monospace";
    ctx.fillStyle = "#ecf0ff";
    ctx.fillText("Niveau atteint : " + niveauCourant, canvasLargeur / 2, 250);
    ctx.fillText("Score final : " + score, canvasLargeur / 2, 280);
    ctx.fillStyle = blink ? "#ffd23f" : "#9aa3c7";
    ctx.fillText("Clique pour recommencer", canvasLargeur / 2, 340);
    ctx.restore();
}

function afficheVictoire(ts) {
    const blink = Math.floor(ts / 500) % 2;
    ctx.save();
    ctx.fillStyle = "rgba(10, 40, 10, 0.75)";
    ctx.fillRect(0, 0, canvasLargeur, canvasHauteur);
    ctx.textAlign = "center";
    ctx.font = "bold 34px 'Press Start 2P', monospace";
    ctx.shadowBlur = 25;
    ctx.shadowColor = "#5bff98";
    ctx.fillStyle = "#5bff98";
    ctx.fillText("VICTOIRE !", canvasLargeur / 2, 180);
    ctx.font = "14px 'Press Start 2P', monospace";
    ctx.fillStyle = "#ecf0ff";
    ctx.fillText("Score final : " + score, canvasLargeur / 2, 250);
    ctx.fillStyle = blink ? "#ffd23f" : "#9aa3c7";
    ctx.fillText("Clique pour rejouer", canvasLargeur / 2, 310);
    ctx.restore();
}

// ---- Spawn -------------------------------------------------
function creerDesBalles(nb) {
    for (let i = 0; i < nb; i++) {
        const x = 30 + Math.random() * (canvas.width - 120);
        const y = -Math.random() * 300;
        const vy = 0.6 + Math.random() * (0.6 + niveauCourant * 0.08);
        tableauDesBalles.push(new Monnet(x, y, 0, 0, 0.3, vy));
    }
}

function creerDesPillards(nb) {
    for (let i = 0; i < nb; i++) {
        const x = Math.random() * (canvas.width - 80);
        const y = canvas.height - 90;
        let vx = 0.8 + Math.random() * 1.2 + niveauCourant * 0.08;
        if (Math.random() < 0.5) vx = -vx;
        tableauDesPillards.push(new Pillard(x, y, 0, 0, 0.7, vx));
    }
}

// Points à gagner DANS le niveau courant pour le terminer.
function deltaCibleNiveau() {
    return 20 + (niveauCourant - 1) * 15;
}

function progressionNiveau() {
    return Math.max(0, score - scoreDebutNiveau);
}

function niveauFini() {
    return progressionNiveau() >= deltaCibleNiveau();
}

function niveauSuivant() {
    // Mémorise le score atteint pour isoler la progression du prochain niveau :
    // spammer la touche après la fin d'un niveau ne peut plus en enchaîner un second.
    scoreDebutNiveau = score;
    niveauCourant++;
    tableauDesBalles = [];
    tableauDesPillards = [];
    combo = 1;
    toggleComboCard(false);
    creerDesBalles(niveauCourant + 2);
    // Les pillards apparaissent à partir du niveau 3
    if (niveauCourant >= 3) creerDesPillards(Math.min(3, Math.ceil(niveauCourant / 3)));
    etatJeu = "JeuEnCours";
    updateHUD();
}

// ---- Callbacks collisions (appelés depuis collisions.js) ---
function onCoinCollected(b) {
    if (b._pickedUp) return;
    b._pickedUp = true;
    playSafe("gain");

    const now = performance.now();
    if (now - lastCoinTime < comboTimeout) {
        combo = Math.min(10, combo + 1);
    } else {
        combo = 1;
    }
    lastCoinTime = now;

    const gain = 10 * combo;
    score += gain;

    spawnCoinParticles(b.cx, b.cy);
    floatingTexts.push(new FloatingText(b.cx, b.cy, "+" + gain, combo > 1 ? "#5bff98" : "#ffd23f"));
    if (combo >= 2) {
        floatingTexts.push(new FloatingText(b.cx, b.cy - 22, "x" + combo + " COMBO", "#38e7ff"));
    }
    toggleComboCard(combo > 1);
    updateHUD();
}

function onPillardKilled(p) {
    p._dead = true;
    score += 25;
    spawnExplosion(p.cx, p.cy, "#ff5470");
    floatingTexts.push(new FloatingText(p.cx, p.cy, "+25", "#5bff98"));
    shake.trigger(5);
    updateHUD();
}

function onPillardHit(p) {
    if (zelda.hit()) {
        vies--;
        score -= 20;
        shake.trigger(10);
        spawnExplosion(zelda.cx, zelda.cy, "#ff5470");
        floatingTexts.push(new FloatingText(zelda.cx, zelda.cy, "-20", "#ff5470"));
        // Repousse le pillard pour éviter collisions répétées
        p.vx = -p.vx;
        p.x += p.vx * 8;
        updateHUD();
    }
}

function spawnCoinParticles(x, y) {
    for (let i = 0; i < 14; i++) {
        particules.push(new Particule(x, y, i % 2 ? "#ffd23f" : "#fff6d4"));
    }
}
function spawnExplosion(x, y, color) {
    for (let i = 0; i < 20; i++) {
        particules.push(new Particule(x, y, color));
    }
}
function spawnSlashParticles() {
    const box = zelda.getAttackBox();
    if (!box) return;
    for (let i = 0; i < 6; i++) {
        particules.push(new Particule(box.x + box.w / 2, box.y + box.h / 2, "#38e7ff"));
    }
}

// ---- DOM HUD -----------------------------------------------
function updateHUD() {
    const s = document.querySelector("#score");
    const n = document.querySelector("#niveau");
    const v = document.querySelector("#vies");
    const c = document.querySelector("#combo");
    if (s) s.textContent = score;
    if (n) n.textContent = niveauCourant;
    if (c) c.textContent = "x" + combo;
    if (v) {
        const hearts = v.querySelectorAll(".heart");
        hearts.forEach((h, i) => {
            h.classList.toggle("lost", i >= vies);
        });
    }
}
function toggleComboCard(active) {
    const el = document.getElementById("comboCard");
    if (el) el.classList.toggle("active", active);
}

function playSafe(name) {
    if (!soundOn) return;
    try { assets[name] && assets[name].play && assets[name].play(); } catch (e) { /* ignore */ }
}

function playMusic(name) {
    if (!soundOn) return;
    const track = assets[name];
    if (!track || !track.play) return;
    if (currentMusic && currentMusic !== track) {
        try { currentMusic.stop(); } catch (e) {}
    }
    currentMusic = track;
    try { track.play(); } catch (e) {}
}

function manageMusic() {
    if (!musicStarted) return;
    // Changement d'ambiance selon l'état
    const desired =
        etatJeu === "GameOver" || etatJeu === "Victoire" ? "xmas" :
        "concertino";
    if (currentMusic !== assets[desired]) {
        playMusic(desired);
    }
}
