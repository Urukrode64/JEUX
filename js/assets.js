// Chargement des assets (images + sons). Les URLs externes sont silencieusement ignorées si injoignables.
const assetsToLoadURLs = {
    zelda:  { url: "assets/images/Zelda.png" },
    monnet: { url: "assets/images/monnet.png" },
    boy:    { url: "assets/images/boy.png" },

    gain: {
        url: "assets/audio/gain.wav",
        buffer: false,
        loop: false,
        volume: 0.8,
    },
};

// Pistes musicales : chargées après le jeu (ne bloquent pas le démarrage)
const musicURLs = {
    concertino: {
        url: "https://mainline.i3s.unice.fr/mooc/SkywardBound/assets/sounds/christmas_concertino.mp3",
        loop: true,
        volume: 0.35,
    },
    xmas: {
        url: "https://mainline.i3s.unice.fr/mooc/SkywardBound/assets/sounds/xmas.mp3",
        loop: true,
        volume: 0.4,
    },
};

function loadMusicAsync(assetsTarget) {
    for (const name in musicURLs) {
        const cfg = musicURLs[name];
        try {
            assetsTarget[name] = new Howl({
                urls: [cfg.url],
                buffer: true,
                loop: cfg.loop,
                autoplay: false,
                volume: cfg.volume,
                onloaderror: () => { /* silencieusement ignoré */ },
            });
        } catch (e) {
            assetsTarget[name] = { play: () => {}, stop: () => {}, volume: () => {} };
        }
    }
}

function loadAssets(callback) {
    loadAssetsUsingHowlerAndNoXhr(assetsToLoadURLs, callback);
}

function isImage(url) {
    return url.match(/\.(jpeg|jpg|gif|png)$/) != null;
}

function loadAssetsUsingHowlerAndNoXhr(assetsToBeLoaded, callback) {
    const assetsLoaded = {};
    let loadedAssets = 0;
    let numberOfAssetsToLoad = 0;

    for (const _ in assetsToBeLoaded) numberOfAssetsToLoad++;

    const ifLoad = () => {
        loadedAssets++;
        if (loadedAssets >= numberOfAssetsToLoad) callback(assetsLoaded);
    };

    for (const name in assetsToBeLoaded) {
        const url = assetsToBeLoaded[name].url;
        if (isImage(url)) {
            assetsLoaded[name] = new Image();
            assetsLoaded[name].onload = ifLoad;
            assetsLoaded[name].onerror = ifLoad;
            assetsLoaded[name].src = url;
        } else {
            try {
                assetsLoaded[name] = new Howl({
                    urls: [url],
                    buffer: assetsToBeLoaded[name].buffer,
                    loop: assetsToBeLoaded[name].loop,
                    autoplay: false,
                    volume: assetsToBeLoaded[name].volume,
                    onload: ifLoad,
                    onloaderror: ifLoad,
                });
            } catch (e) {
                assetsLoaded[name] = { play: () => {}, stop: () => {}, volume: () => {} };
                ifLoad();
            }
        }
    }
}
