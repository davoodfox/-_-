
let segments = [
    [-75, -18, -40, -18],
    [-30, 25, 30, 25],
    [40, -18, 75, -18]
];

let doodlePixels = [];
let rings = [];

let isPlaying = false;

// Timing
let visualElapsed = 0;
const appearanceDelay = 3000;
const doodleFadeDuration = 5000;
const ringDelay = 2000;

function setup() {
    createCanvas(windowWidth, windowHeight);
    pixelDensity(1);
    frameRate(20);
    noSmooth();

    background(0);

    // Generate persistent doodle pixels
    for (let s of segments) {
        let segmentLength = dist(s[0], s[1], s[2], s[3]);
        let steps = segmentLength * 2;

        for (let i = 0; i < steps; i++) {
            let t = i / steps;

            doodlePixels.push({
                x: lerp(s[0], s[2], t) + random(-1, 1),
                y: lerp(s[1], s[3], t) + random(-1, 1),
                size: random(2, 4),
                alpha: random(180, 255),
                targetAlpha: random(180, 255)
            });
        }
    }

    // Keep the artwork frozen until playback
    noLoop();

    const playButton = document.getElementById("play-button");
    const soundtrack = document.getElementById("soundtrack");

    playButton.addEventListener("click", async () => {

        if (isPlaying) {
            soundtrack.pause();
            isPlaying = false;
            noLoop();

            playButton.textContent = "PLAY";

        } else {
            playButton.disabled = true;

            try {
                if (soundtrack.ended) {
                    soundtrack.currentTime = 0;
                    visualElapsed = 0;
                }

                await soundtrack.play();

                isPlaying = true;
                loop();

                playButton.textContent = "PAUSE";

            } catch (error) {
                console.error("Audio playback failed:", error);
                playButton.textContent = "PLAY";

            } finally {
                playButton.disabled = false;
            }
        }
    });

    // Stop everything when the music ends
    soundtrack.addEventListener("ended", () => {
        isPlaying = false;
        noLoop();

        visualElapsed = 0;
        background(0);

        playButton.textContent = "PLAY";
    });
}

function draw() {

    // Advance visual time only while animation is running
    visualElapsed += min(deltaTime, 100);

    background(0);

    // Background pixels appear immediately.
    // Doodle and rings wait for their own timing.
    let showDoodle = visualElapsed >= appearanceDelay;

    let appearanceTime = visualElapsed - appearanceDelay;

    // Doodle gradually fades in
    let doodleFade = constrain(
        appearanceTime / doodleFadeDuration,
        0,
        1
    );

    let cx = width / 2;
    let cy = height / 2;

    function distanceToSegment(px, py, x1, y1, x2, y2) {
        let dx = x2 - x1;
        let dy = y2 - y1;

        let t = constrain(
            ((px - x1) * dx + (py - y1) * dy) /
            (dx * dx + dy * dy),
            0,
            1
        );

        let closestX = x1 + t * dx;
        let closestY = y1 + t * dy;

        return dist(px, py, closestX, closestY);
    }

    // Background pixels
    for (let i = 0; i < 2200; i++) {
        let x = random(width);
        let y = random(height);

        let localX = x - cx;
        let localY = y - cy;

        let d = Infinity;

        for (let s of segments) {
            d = min(
                d,
                distanceToSegment(
                    localX, localY,
                    s[0], s[1],
                    s[2], s[3]
                )
            );
        }

        let probability = 0.003 + 0.45 * exp(-d / 22);

        if (random() < probability) {
            noStroke();
            fill(255, random(100, 255));
            rect(x, y, random(1, 3), random(1, 3));
        }
    }

    if (visualElapsed < appearanceDelay) {
        return;
    }

    // Doodle pixels: individual flickering + fade in
    noStroke();

    for (let p of doodlePixels) {
        if (p.timer === undefined) {
            p.timer = floor(random(1, 10));
            p.targetAlpha = random(100, 255);
        }

        p.timer--;

        if (p.timer <= 0) {
            p.timer = floor(random(1, 8));

            let choice = random();

            if (choice < 0.25) {
                p.targetAlpha = 0;
            } else if (choice < 0.55) {
                p.targetAlpha = random(20, 100);
            } else {
                p.targetAlpha = random(180, 255);
            }
        }

        p.alpha = lerp(p.alpha, p.targetAlpha, 0.18);

        if (p.alpha > 1) {
            fill(255, p.alpha * doodleFade);
            rect(cx + p.x, cy + p.y, p.size, p.size);
        }
    }

    // Occasionally create a new ring
    if (
        appearanceTime >= doodleFadeDuration + ringDelay &&
        random() < 0.022 &&
        rings.length < 12
    ) {
        let minRadius = 140;
        let maxRadius = min(width, height) * 0.48;

        if (maxRadius > minRadius) {
            let radius = random(minRadius, maxRadius);
            let particleCount = floor(radius * random(1.2, 3.5));

            let particles = [];

            for (let i = 0; i < particleCount; i++) {
                if (random() < 0.35) continue;

                let angle = (i / particleCount) * TWO_PI;
                let thickness = random(1, 7);

                particles.push({
                    angle,
                    radius: radius + random(-2, 2),
                    offset: random(-thickness, thickness),

                    size: random(1.5, 3),
                    alpha: random(100, 255),
                    brightness: random(0.5, 1),

                    speed: random(0.0005, 0.003),
                    direction: random() < 0.5 ? -1 : 1,

                    radialSpeed: random(0.08, 0.85),
                    radialDirection: random() < 0.5 ? -1 : 1
                });
            }

            rings.push({
                particles,
                life: 0,
                maxLife: floor(random(100, 180)),
                fadeIn: random(0.008, 0.025)
            });
        }
    }

    // Draw and animate rings
    for (let i = rings.length - 1; i >= 0; i--) {
        let ring = rings[i];

        ring.life++;

        let fadeIn = constrain(
            ring.life * ring.fadeIn,
            0,
            1
        );

        let fadeOut = constrain(
            (ring.maxLife - ring.life) / 20,
            0,
            1
        );

        for (let p of ring.particles) {

            if (random() < 0.12) {
                p.alpha = random() < 0.2
                    ? 0
                    : random(100, 255);
            }

            p.angle += p.speed * p.direction;
            p.radius += p.radialSpeed * p.radialDirection;

            let localFade = constrain(
                fadeIn * p.brightness + random(-0.12, 0.12),
                0,
                1
            );

            let x = cx + cos(p.angle) * (p.radius + p.offset);
            let y = cy + sin(p.angle) * (p.radius + p.offset);

            if (p.alpha > 0 && localFade > 0) {
                fill(255, p.alpha * localFade * fadeOut);
                rect(x, y, p.size, p.size);
            }
        }

        if (ring.life >= ring.maxLife) {
            rings.splice(i, 1);
        }
    }
}

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);

    if (!isPlaying) {
        background(0);
    }
}
