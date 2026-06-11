// Game Variables & State
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const UI = {
    mainMenu: document.getElementById('main-menu'),
    hud: document.getElementById('hud'),
    gameOver: document.getElementById('game-over'),
    score: document.getElementById('score-val'),
    mult: document.getElementById('mult-val'),
    healthBar: document.getElementById('health-bar'),
    finalScore: document.getElementById('final-score'),
    yarnCount: document.getElementById('yarn-count'), 
    startBtn: document.getElementById('start-btn'),
    restartBtn: document.getElementById('restart-btn'),
    container: document.getElementById('game-container')
};

let GAME_WIDTH = canvas.width = canvas.parentElement.clientWidth;
let GAME_HEIGHT = canvas.height = canvas.parentElement.clientHeight;

window.addEventListener('resize', () => {
    GAME_WIDTH = canvas.width = canvas.parentElement.clientWidth;
    GAME_HEIGHT = canvas.height = canvas.parentElement.clientHeight;
    if(game && game.env) game.env.resize();
});

// Input Handling
const keys = {
    w: false, a: false, s: false, d: false,
    ArrowUp: false, ArrowLeft: false, ArrowDown: false, ArrowRight: false
};

window.addEventListener('keydown', (e) => { if (keys.hasOwnProperty(e.key)) keys[e.key] = true; });
window.addEventListener('keyup', (e) => { if (keys.hasOwnProperty(e.key)) keys[e.key] = false; });


let selectedCatType = 'mackerel';
document.querySelectorAll('.cat-card').forEach(card => {
    card.addEventListener('click', () => {
        document.querySelectorAll('.cat-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        selectedCatType = card.dataset.cat;
    });
});

const CAT_PALETTES = {
    mackerel: { base: '#9e9e9e', stripe: '#424242', highlight: '#ffffff' }, // 고등어
    orange: { base: '#ffb74d', stripe: '#e65100', highlight: '#ffffff' },   // 치즈
    calico: { base: '#ffffff', stripe: '#ff9800', patch: '#212121', highlight: '#ffffff' } // 삼색이
};

const COLORS = {
    waterBlue: '#03a9f4',
    waterSplash: '#81d4fa',
    leafGreen: '#4caf50',
    dirtBrown: '#795548',
    bgGrass: '#aed581'
};

const randomRange = (min, max) => Math.random() * (max - min) + min;
const distance = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

class Particle {
    constructor(x, y, color, speed, life, size=4, shape='circle') {
        this.x = x;
        this.y = y;
        this.color = color;
        this.angle = randomRange(0, Math.PI * 2);
        this.speed = randomRange(speed * 0.2, speed);
        this.vx = Math.cos(this.angle) * this.speed;
        this.vy = Math.sin(this.angle) * this.speed;
        this.life = life;
        this.maxLife = life;
        this.size = randomRange(size*0.5, size*1.5);
        this.friction = 0.95;
        this.shape = shape;
    }

    update() {
        this.vx *= this.friction;
        this.vy *= this.friction;
        this.x += this.vx;
        this.y += this.vy;
        if(this.shape === 'heart') {
            this.y -= 1.5; 
            this.size *= 0.98;
        }
        this.life--;
    }

    draw(ctx) {
        ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
        ctx.fillStyle = this.color;
        
        if (this.shape === 'heart') {
            ctx.beginPath();
            let r = this.size;
            ctx.moveTo(this.x, this.y + r);
            ctx.bezierCurveTo(this.x - r*2, this.y - r*0.5, this.x - r, this.y - r*1.5, this.x, this.y - r*0.5);
            ctx.bezierCurveTo(this.x + r, this.y - r*1.5, this.x + r*2, this.y - r*0.5, this.x, this.y + r);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
}

class ParticleSystem {
    constructor() { this.particles = []; }
    
    emit(x, y, color, count, speed = 5, life = 30, size = 4, shape='circle') {
        for(let i=0; i<count; i++) {
            this.particles.push(new Particle(x, y, color, speed, randomRange(life*0.5, life), size, shape));
        }
    }
    
    updateAndDraw(ctx) {
        for(let i = this.particles.length-1; i >= 0; i--) {
            let p = this.particles[i];
            p.update();
            p.draw(ctx);
            if(p.life <= 0) this.particles.splice(i, 1);
        }
    }
}

class MathHelper { static lerp(a, b, t) { return a + (b - a) * t; } }

class Environment {
    constructor() {
        this.resize();
    }
    
    resize() {
        this.elements = [];
        // Place just a few trees strictly around the edges so the center is completely clean
        let count = 12; // Far fewer items
        for(let i=0; i<count; i++) {
            let x, y;
            // Push to edges
            if (Math.random() > 0.5) {
                x = Math.random() > 0.5 ? randomRange(-20, 120) : randomRange(GAME_WIDTH-120, GAME_WIDTH+20);
                y = randomRange(-20, GAME_HEIGHT+20);
            } else {
                x = randomRange(-20, GAME_WIDTH+20);
                y = Math.random() > 0.5 ? randomRange(-20, 120) : randomRange(GAME_HEIGHT-120, GAME_HEIGHT+20);
            }
            this.elements.push({
                x: x, y: y,
                type: Math.random() > 0.4 ? 'tree' : (Math.random() > 0.5 ? 'stump' : 'bush'),
                size: randomRange(20, 50),
                rot: randomRange(0, Math.PI*2)
            });
        }
    }

    draw(ctx) {
        // Organic Lawn/Grass Pattern
        ctx.fillStyle = '#81c784'; // Beautiful lush green base 
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

        ctx.strokeStyle = 'rgba(56, 142, 60, 0.25)'; // Dark green for grass blades
        ctx.lineCap = 'round';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        // Draw static random grass tufts
        let patchSize = 40;
        for(let y=0; y<GAME_HEIGHT; y+=patchSize) {
            for(let x=0; x<GAME_WIDTH; x+=patchSize) {
                // Pseudo-random based on coordinates so the grass is static
                let seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
                let rand = seed - Math.floor(seed);
                
                if (rand > 0.4) {
                    let ox = x + (rand * patchSize);
                    let oy = y + ((1-rand) * patchSize);
                    
                    // Draw a cute 3-blade grass tuft
                    ctx.moveTo(ox, oy); ctx.lineTo(ox - 3, oy - 7);
                    ctx.moveTo(ox + 2, oy + 1); ctx.lineTo(ox + 2, oy - 9);
                    ctx.moveTo(ox + 4, oy + 2); ctx.lineTo(ox + 7, oy - 6);
                }
            }
        }
        ctx.stroke();
        
        // Items
        for(let el of this.elements) {
            ctx.save();
            ctx.translate(el.x, el.y);
            
            // Drop shadow
            ctx.fillStyle = 'rgba(0,0,0,0.1)';
            ctx.beginPath();
            ctx.arc(5, 5, el.size*0.8, 0, Math.PI*2);
            ctx.fill();

            if(el.type === 'tree') {
                ctx.rotate(el.rot * 0.2); 
                // Trunk
                ctx.fillStyle = '#795548';
                ctx.fillRect(-el.size*0.2, -el.size*0.2, el.size*0.4, el.size*0.4);
                // Leaves (softer green)
                ctx.fillStyle = '#81c784';
                ctx.beginPath();
                ctx.arc(0, -el.size*0.3, el.size, 0, Math.PI*2);
                ctx.arc(-el.size*0.6, el.size*0.3, el.size*0.8, 0, Math.PI*2);
                ctx.arc(el.size*0.6, el.size*0.3, el.size*0.8, 0, Math.PI*2);
                ctx.fill();
                ctx.fillStyle = '#66bb6a'; 
                ctx.beginPath();
                ctx.arc(0, el.size*0.1, el.size*0.7, 0, Math.PI*2);
                ctx.fill();

                // Apples
                ctx.fillStyle = '#e53935';
                ctx.beginPath();
                ctx.arc(-el.size*0.4, -el.size*0.2, el.size*0.2, 0, Math.PI*2);
                ctx.fill();
                ctx.beginPath(); ctx.arc(el.size*0.5, 0, el.size*0.2, 0, Math.PI*2); ctx.fill();
                ctx.beginPath(); ctx.arc(-el.size*0.1, el.size*0.4, el.size*0.2, 0, Math.PI*2); ctx.fill();

            } else if(el.type === 'stump') {
                ctx.fillStyle = '#8d6e63';
                ctx.beginPath(); ctx.arc(0, 0, el.size*0.6, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = '#d7ccc8';
                ctx.beginPath(); ctx.arc(0, 0, el.size*0.45, 0, Math.PI*2); ctx.fill();
                ctx.strokeStyle = '#bcaaa4'; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.arc(0, 0, el.size*0.2, 0, Math.PI*2); ctx.stroke();
            } else if(el.type === 'bush') {
                ctx.fillStyle = '#66bb6a';
                ctx.beginPath();
                ctx.arc(0, 0, el.size*0.8, 0, Math.PI*2);
                ctx.arc(-el.size*0.5, el.size*0.4, el.size*0.6, 0, Math.PI*2);
                ctx.arc(el.size*0.5, el.size*0.4, el.size*0.6, 0, Math.PI*2);
                ctx.fill();
            }
            ctx.restore();
        }
    }
}

class Player {
    constructor() {
        this.baseSize = 20; // Default size
        this.size = this.baseSize; // Growth size
        this.x = GAME_WIDTH / 2;
        this.y = GAME_HEIGHT / 2;
        this.vx = 0;
        this.vy = 0;
        this.speed = 0.8;
        this.friction = 0.88;
        this.maxSpeed = 7;
        this.health = 100;
        this.trail = [];
        this.wiggle = 0;
        this.hitTimer = 0; 
    }

    update() {
        if(this.hitTimer > 0) this.hitTimer--;

        let ax = 0, ay = 0;
        if (keys.w || keys.ArrowUp) ay -= this.speed;
        if (keys.s || keys.ArrowDown) ay += this.speed;
        if (keys.a || keys.ArrowLeft) ax -= this.speed;
        if (keys.d || keys.ArrowRight) ax += this.speed;

        this.vx += ax;
        this.vy += ay;
        
        this.vx *= this.friction;
        this.vy *= this.friction;

        // Make slower as cat gets chonkier!
        let currentMaxSpeed = Math.max(3.5, this.maxSpeed - ((this.size - 20) * 0.1));
        
        let velCalc = Math.hypot(this.vx, this.vy);
        if (velCalc > currentMaxSpeed) {
            this.vx = (this.vx / velCalc) * currentMaxSpeed;
            this.vy = (this.vy / velCalc) * currentMaxSpeed;
        }

        this.x += this.vx;
        this.y += this.vy;

        if(velCalc > 0.5) this.wiggle += velCalc * 0.05;

        // Boundary reflection
        if (this.x < this.size) { this.x = this.size; this.vx *= -0.5; }
        if (this.x > GAME_WIDTH - this.size) { this.x = GAME_WIDTH - this.size; this.vx *= -0.5; }
        if (this.y < this.size) { this.y = this.size; this.vy *= -0.5; }
        if (this.y > GAME_HEIGHT - this.size) { this.y = GAME_HEIGHT - this.size; this.vy *= -0.5; }
    }

    draw(ctx) {
        let isHit = this.hitTimer > 0;
        let cPalette = CAT_PALETTES[selectedCatType] || CAT_PALETTES.mackerel;

        if(Math.hypot(this.vx, this.vy) > 2 && Math.random() < 0.3 && !isHit) {
           game.particles.emit(this.x, this.y + this.size, '#e0e0e0', 1, 1, 20, 6);
        }

        ctx.save();
        ctx.translate(this.x, this.y);
        
        let angle = Math.atan2(this.vy, this.vx);
        if(Math.hypot(this.vx, this.vy) > 0.5) {
            ctx.rotate(angle);
        }

        if (isHit) {
            ctx.translate(randomRange(-1.5, 1.5), randomRange(-1.5, 1.5));
        }

        let pawSwing = Math.sin(this.wiggle * 2) * 4;
        let tailSwing = Math.sin(this.wiggle) * 0.5;

        // Paws
        ctx.fillStyle = cPalette.highlight;
        ctx.beginPath();
        ctx.arc(this.size*0.5 + pawSwing, -this.size*0.7, this.size*0.25, 0, Math.PI*2); 
        ctx.arc(this.size*0.5 - pawSwing, this.size*0.7, this.size*0.25, 0, Math.PI*2);  
        ctx.arc(-this.size*0.2 - pawSwing, -this.size*0.6, this.size*0.25, 0, Math.PI*2); 
        ctx.arc(-this.size*0.2 + pawSwing, this.size*0.6, this.size*0.25, 0, Math.PI*2);  
        ctx.fill();
        ctx.strokeStyle = '#cccccc'; 
        ctx.lineWidth = 1;
        ctx.stroke();

        // Tail
        ctx.beginPath();
        let tailX1 = -this.size*0.8;
        let tailY1 = 0;
        let tailCx = -this.size*1.5 + tailSwing*10;
        let tailCy = -this.size*1.2;
        let tailX2 = -this.size*2;
        let tailY2 = -tailSwing*5;
        
        if (isHit) {
            tailCx = -this.size*1.5;
            tailCy = 0;
            tailX2 = -this.size*2.2;
            tailY2 = 0;
        }

        ctx.moveTo(tailX1, tailY1);
        ctx.quadraticCurveTo(tailCx, tailCy, tailX2, tailY2);
        ctx.strokeStyle = cPalette.base;
        ctx.lineWidth = isHit ? this.size*0.8 : this.size*0.35; 
        ctx.lineCap = 'round';
        ctx.stroke();

        if (isHit) {
            ctx.strokeStyle = cPalette.stripe;
            ctx.setLineDash([2, 5]);
            ctx.lineWidth = this.size*0.9;
            ctx.stroke();
            ctx.setLineDash([]);
        } else if (selectedCatType !== 'calico') {
            ctx.beginPath();
            ctx.moveTo(tailX1, tailY1);
            ctx.quadraticCurveTo(tailCx, tailCy, tailX2, tailY2);
            ctx.strokeStyle = cPalette.stripe;
            ctx.lineWidth = this.size*0.35;
            ctx.setLineDash([3, 6]);
            ctx.lineDashOffset = this.wiggle * 2; 
            ctx.stroke();
            ctx.setLineDash([]); 
        }

        // Frightened Spiky Body
        if (isHit) {
            ctx.fillStyle = cPalette.base;
            ctx.beginPath();
            for(let i=0; i<16; i++) {
                let a = (i/16) * Math.PI*2;
                ctx.lineTo(Math.cos(a)*this.size*1.2, Math.sin(a)*this.size*0.95);
                let a2 = ((i+0.5)/16) * Math.PI*2;
                ctx.lineTo(Math.cos(a2)*this.size*0.9, Math.sin(a2)*this.size*0.7);
            }
            ctx.closePath();
            ctx.fill();
        }

        // Body
        ctx.beginPath();
        ctx.ellipse(-this.size*0.1, 0, this.size*0.9, this.size*0.7, 0, 0, Math.PI*2);
        ctx.fillStyle = cPalette.base;
        ctx.fill();

        // Pattern logic
        if (selectedCatType === 'calico') {
            ctx.fillStyle = cPalette.stripe; 
            ctx.beginPath(); ctx.arc(-this.size*0.3, -this.size*0.3, this.size*0.4, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = cPalette.patch; 
            ctx.beginPath(); ctx.arc(this.size*0.1, -this.size*0.2, this.size*0.5, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(-this.size*0.4, this.size*0.3, this.size*0.5, 0, Math.PI*2); ctx.fill();
        } else {
            ctx.strokeStyle = cPalette.stripe;
            ctx.lineWidth = this.size*0.15;
            ctx.beginPath();
            ctx.moveTo(-this.size*0.6, -this.size*0.5); ctx.lineTo(-this.size*0.6, this.size*0.5);
            ctx.moveTo(-this.size*0.3, -this.size*0.6); ctx.lineTo(-this.size*0.3, this.size*0.6);
            ctx.moveTo(0, -this.size*0.5); ctx.lineTo(0, this.size*0.5); 
            ctx.stroke();
        }

        // White Belly
        ctx.beginPath();
        ctx.ellipse(-this.size*0.1, 0, this.size*0.5, this.size*0.25, 0, 0, Math.PI*2);
        ctx.fillStyle = cPalette.highlight;
        ctx.fill();

        // Outline
        ctx.beginPath();
        ctx.ellipse(-this.size*0.1, 0, this.size*0.9, this.size*0.7, 0, 0, Math.PI*2);
        ctx.strokeStyle = '#444';
        ctx.lineWidth = 1.5;
        ctx.stroke();


        // Head
        ctx.beginPath();
        ctx.arc(this.size*0.5, 0, this.size*0.75, 0, Math.PI*2);
        ctx.fillStyle = cPalette.base;
        ctx.fill();
        
        if (selectedCatType === 'calico') {
            ctx.fillStyle = cPalette.stripe; ctx.beginPath(); ctx.arc(this.size*0.2, -this.size*0.4, this.size*0.4, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = cPalette.patch; ctx.beginPath(); ctx.arc(this.size*0.2, this.size*0.4, this.size*0.4, 0, Math.PI*2); ctx.fill();
        } else {
            // "M" Stripes
            ctx.strokeStyle = cPalette.stripe;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(this.size*0.1, 0); ctx.lineTo(this.size*0.4, 0); 
            ctx.moveTo(this.size*0.15, -this.size*0.2); ctx.lineTo(this.size*0.35, -this.size*0.3); 
            ctx.moveTo(this.size*0.15, this.size*0.2); ctx.lineTo(this.size*0.35, this.size*0.3); 
            ctx.stroke();
        }
        
        ctx.beginPath(); ctx.arc(this.size*0.5, 0, this.size*0.75, 0, Math.PI*2);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#444';
        ctx.stroke();

        // Ears
        ctx.beginPath();
        if (isHit) {
            ctx.moveTo(this.size*0.2, -this.size*0.6); ctx.lineTo(0, -this.size*1.3); ctx.lineTo(this.size*0.6, -this.size*0.5);
            ctx.moveTo(this.size*0.2, this.size*0.6); ctx.lineTo(0, this.size*1.3); ctx.lineTo(this.size*0.6, this.size*0.5);
        } else {
            ctx.moveTo(this.size*0.2, -this.size*0.6); ctx.lineTo(this.size*0.5, -this.size*1.3); ctx.lineTo(this.size*0.8, -this.size*0.5);
            ctx.moveTo(this.size*0.2, this.size*0.6); ctx.lineTo(this.size*0.5, this.size*1.3); ctx.lineTo(this.size*0.8, this.size*0.5);
        }
        ctx.fillStyle = cPalette.base;
        ctx.fill();
        ctx.stroke();

        // Inner Ears
        ctx.beginPath();
        if (isHit) {
            ctx.moveTo(this.size*0.35, -this.size*0.6); ctx.lineTo(0.1, -this.size*1.1); ctx.lineTo(this.size*0.5, -this.size*0.55);
            ctx.moveTo(this.size*0.35, this.size*0.6); ctx.lineTo(0.1, this.size*1.1); ctx.lineTo(this.size*0.5, this.size*0.55);
        } else {
            ctx.moveTo(this.size*0.35, -this.size*0.6); ctx.lineTo(this.size*0.5, -this.size*1.1); ctx.lineTo(this.size*0.7, -this.size*0.55);
            ctx.moveTo(this.size*0.35, this.size*0.6); ctx.lineTo(this.size*0.5, this.size*1.1); ctx.lineTo(this.size*0.7, this.size*0.55);
        }
        ctx.fillStyle = '#ffb6c1';
        ctx.fill();

        // White Muzzle / Face
        ctx.beginPath();
        ctx.ellipse(this.size*0.8, 0, this.size*0.3, this.size*0.45, 0, 0, Math.PI*2);
        ctx.fillStyle = cPalette.highlight;
        ctx.fill();

        // Eyes
        if (isHit) {
            ctx.fillStyle = '#ffeb3b'; 
            ctx.beginPath();
            ctx.arc(this.size*0.75, -this.size*0.35, this.size*0.25, 0, Math.PI*2);
            ctx.arc(this.size*0.75, this.size*0.35, this.size*0.25, 0, Math.PI*2);
            ctx.fill();
            
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(this.size*0.75, -this.size*0.35, this.size*0.08, 0, Math.PI*2); 
            ctx.arc(this.size*0.75, this.size*0.35, this.size*0.08, 0, Math.PI*2);
            ctx.fill();
        } else {
            ctx.fillStyle = '#111';
            ctx.beginPath();
            ctx.arc(this.size*0.75, -this.size*0.35, this.size*0.2, 0, Math.PI*2); 
            ctx.arc(this.size*0.75, this.size*0.35, this.size*0.2, 0, Math.PI*2); 
            ctx.fill();

            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(this.size*0.75 + 1.5, -this.size*0.35 - 1.5, this.size*0.08, 0, Math.PI*2);
            ctx.arc(this.size*0.75 + 1.5, this.size*0.35 - 1.5, this.size*0.08, 0, Math.PI*2);
            ctx.fill();
        }

        // Nose
        ctx.fillStyle = '#ff8a80'; 
        ctx.beginPath();
        ctx.arc(this.size*1.05, 0, this.size*0.12, 0, Math.PI*2);
        ctx.fill();

        // Whiskers
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const wl = isHit ? this.size*0.6 : this.size*0.4;
        ctx.moveTo(this.size*0.85, -this.size*0.25); ctx.lineTo(this.size*0.85 + wl, -this.size*0.25 - wl);
        ctx.moveTo(this.size*0.80, -this.size*0.15); ctx.lineTo(this.size*0.80 + wl, -this.size*0.15 - wl*0.5);
        ctx.moveTo(this.size*0.85, this.size*0.25); ctx.lineTo(this.size*0.85 + wl, this.size*0.25 + wl);
        ctx.moveTo(this.size*0.80, this.size*0.15); ctx.lineTo(this.size*0.80 + wl, this.size*0.15 + wl*0.5);
        ctx.stroke();

        ctx.restore();
    }
}

class ObjectEntity {
    constructor(type) {
        this.type = type; 
        this.size = type === 'mouse' ? 12 : 15;
        let p = this.getSpawnPoint();
        this.x = p.x;
        this.y = p.y;
        this.vx = randomRange(-1.5, 1.5);
        this.vy = randomRange(-1.5, 1.5);
        this.rotation = type === 'mouse' ? randomRange(0, Math.PI*2) : 0;
        this.spawnIn = 1.0;
    }

    getSpawnPoint() {
        let edge = Math.floor(randomRange(0, 4));
        let x, y;
        if(edge === 0) { x = randomRange(0, GAME_WIDTH); y = -30; }
        else if(edge === 1) { x = GAME_WIDTH + 30; y = randomRange(0, GAME_HEIGHT); }
        else if(edge === 2) { x = randomRange(0, GAME_WIDTH); y = GAME_HEIGHT + 30; }
        else { x = -30; y = randomRange(0, GAME_HEIGHT); }
        return {x, y};
    }

    update() {
        if(this.spawnIn > 0) this.spawnIn -= 0.05;
        this.x += this.vx;
        this.y += this.vy;
        
        if (this.type === 'mouse') {
            this.rotation += 0.05 * Math.sign(this.vx); 
        }

        let padding = -50;
        if(this.x < padding || this.x > GAME_WIDTH - padding || this.y < padding || this.y > GAME_HEIGHT - padding) {
            let tx = GAME_WIDTH/2 - this.x;
            let ty = GAME_HEIGHT/2 - this.y;
            let angle = Math.atan2(ty, tx);
            this.vx += Math.cos(angle) * 0.05;
            this.vy += Math.sin(angle) * 0.05;
        }

        let spd = Math.hypot(this.vx, this.vy);
        let maxS = this.type === 'water' ? 2.5 + (game.time/1500) : 1.8; 
        if(spd > maxS) {
            this.vx = (this.vx/spd)*maxS;
            this.vy = (this.vy/spd)*maxS;
        }
    }

    draw(ctx) {
        let currentSize = this.size * MathHelper.lerp(1, 0, this.spawnIn);
        ctx.save();
        ctx.translate(this.x, this.y);
        
        if(this.type === 'mouse') {
            ctx.rotate(Math.atan2(this.vy, this.vx));
            
            ctx.strokeStyle = '#ffb6c1';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-currentSize*0.6, 0);
            ctx.quadraticCurveTo(-currentSize*1.5, Math.sin(this.rotation)*6, -currentSize*2.2, 0);
            ctx.stroke();

            ctx.fillStyle = '#9e9e9e'; 
            ctx.beginPath();
            ctx.ellipse(0, 0, currentSize, currentSize*0.6, 0, 0, Math.PI*2);
            ctx.fill();

            ctx.fillStyle = '#ffb6c1'; 
            ctx.strokeStyle = '#9e9e9e';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(currentSize*0.3, -currentSize*0.6, currentSize*0.35, 0, Math.PI*2);
            ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.arc(currentSize*0.3, currentSize*0.6, currentSize*0.35, 0, Math.PI*2);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(currentSize*0.6, -currentSize*0.25, 1.5, 0, Math.PI*2);
            ctx.arc(currentSize*0.6, currentSize*0.25, 1.5, 0, Math.PI*2);
            ctx.fill();
            
            ctx.beginPath();
            ctx.arc(currentSize*0.9, 0, 2, 0, Math.PI*2);
            ctx.fill();
            
        } else if(this.type === 'water') {
            ctx.fillStyle = COLORS.waterBlue;
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1.5;
            
            ctx.beginPath();
            ctx.moveTo(0, -currentSize*1.2);
            ctx.bezierCurveTo(currentSize, -currentSize*0.2, currentSize, currentSize, 0, currentSize);
            ctx.bezierCurveTo(-currentSize, currentSize, -currentSize, -currentSize*0.2, 0, -currentSize*1.2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = 'rgba(255,255,255,0.6)';
            ctx.beginPath();
            ctx.ellipse(currentSize*0.3, currentSize*0.2, currentSize*0.2, currentSize*0.4, -Math.PI/4, 0, Math.PI*2);
            ctx.fill();
        }
        
        ctx.restore();
    }
}

class Game {
    constructor() {
        this.state = 'MENU';
        this.player = null;
        this.entities = [];
        this.particles = new ParticleSystem();
        this.env = new Environment();
        
        this.score = 0;
        this.multiplier = 1;
        this.miceCollected = 0;
        this.time = 0;
        this.lastTime = performance.now();
        
        this.shakeTime = 0;
        this.shakeIntensity = 0;

        this.mouseSpawnTimer = 0;
        this.waterSpawnTimer = 0;

        this.bindEvents();
        this.loop(performance.now());
    }

    bindEvents() {
        UI.startBtn.addEventListener('click', () => this.start());
        UI.restartBtn.addEventListener('click', () => {
            UI.hud.classList.add('hidden');
            UI.gameOver.classList.add('hidden');
            UI.mainMenu.classList.remove('hidden');
            setTimeout(() => {
                UI.mainMenu.classList.add('active');
            }, 50);
            this.state = 'MENU';
        });
    }

    start() {
        this.player = new Player();
        this.entities = [];
        this.particles.particles = [];
        this.score = 0;
        this.multiplier = 1;
        this.miceCollected = 0;
        this.time = 0;
        this.env.resize();
        
        UI.mainMenu.classList.remove('active');
        UI.gameOver.classList.remove('active');
        setTimeout(() => {
            UI.mainMenu.classList.add('hidden');
            UI.gameOver.classList.add('hidden');
            UI.hud.classList.remove('hidden');
            this.state = 'PLAY';
            this.updateHUD();
        }, 400);
    }

    dead() {
        this.state = 'OVER';
        UI.hud.classList.add('hidden');
        UI.gameOver.classList.remove('hidden');
        UI.finalScore.innerText = Math.floor(this.score).toString().padStart(4, '0');
        UI.yarnCount.innerText = this.miceCollected; 
        
        this.particles.emit(this.player.x, this.player.y, COLORS.waterBlue, 150, 18, 50, 6);
        this.particles.emit(this.player.x, this.player.y, '#fff', 50, 15, 40, 4);
        this.shake(30, 20);
        
        setTimeout(() => {
            UI.gameOver.classList.add('active');
        }, 50);
    }

    shake(time, intensity) {
        this.shakeTime = time;
        this.shakeIntensity = intensity;
        UI.container.classList.add('shake');
        setTimeout(() => UI.container.classList.remove('shake'), 400);
    }

    spawnLogic(dt) {
        this.mouseSpawnTimer -= dt;
        this.waterSpawnTimer -= dt;

        let mouseRate = Math.max(0.4, 1.8 - (this.time / 60)); 
        let waterRate = Math.max(0.15, 2.0 - (this.time / 30)); 

        if(this.mouseSpawnTimer <= 0) {
            this.entities.push(new ObjectEntity('mouse'));
            this.mouseSpawnTimer = randomRange(mouseRate * 0.8, mouseRate * 1.2);
        }

        if(this.waterSpawnTimer <= 0) {
            this.entities.push(new ObjectEntity('water'));
            this.waterSpawnTimer = randomRange(waterRate * 0.8, waterRate * 1.2);
        }
        
        if(this.entities.length > 60) this.entities.shift();
    }

    checkCollisions() {
        for(let i=this.entities.length-1; i>=0; i--) {
            let ent = this.entities[i];
            let dist = distance(this.player.x, this.player.y, ent.x, ent.y);
            
            if(dist < this.player.size + ent.size) {
                if(ent.type === 'mouse') {
                    this.score += 100 * this.multiplier;
                    this.multiplier = Math.min(this.multiplier + 0.1, 10);
                    this.miceCollected++;
                    
                    // GROW CHONKY
                    this.player.size = Math.min(this.player.size + 1.2, 50);

                    this.player.health = Math.min(100, this.player.health + 4);
                    
                    this.particles.emit(ent.x, ent.y, '#ff4081', 4, 3, 40, 8, 'heart');
                    this.particles.emit(ent.x, ent.y, '#ffd54f', 10, 6, 30, 4); 
                    this.updateHUD();
                } else if(ent.type === 'water') {
                    this.player.health -= 25; 
                    this.player.hitTimer = 30; 
                    this.multiplier = 1;
                    this.particles.emit(ent.x, ent.y, COLORS.waterBlue, 30, 8, 25, 4);
                    this.particles.emit(ent.x, ent.y, '#fff', 10, 10, 20, 3);
                    this.shake(10, 6);
                    this.updateHUD();
                    
                    if(this.player.health <= 0) {
                        this.dead();
                    }
                }
                this.entities.splice(i, 1);
            }
        }
    }

    updateHUD() {
        UI.score.innerText = Math.floor(this.score).toString().padStart(4, '0');
        UI.mult.innerText = `x${this.multiplier.toFixed(1)}`;
        UI.healthBar.style.width = `${Math.max(0, this.player.health)}%`;
        
        if(this.player.health < 30) {
            UI.healthBar.style.background = '#f44336'; 
            UI.healthBar.style.boxShadow = `inset 0 0 10px rgba(0,0,0,0.2)`;
        } else {
            UI.healthBar.style.background = `linear-gradient(90deg, #ffb74d, #ff9800)`;
        }
    }

    update(dt) {
        if(this.state !== 'PLAY') {
            this.particles.updateAndDraw(ctx);
            return;
        }

        this.time += dt;
        this.score += dt * 0.1 * this.multiplier;
        if(Math.random() < 0.05) this.updateHUD();

        this.player.update();
        this.spawnLogic(dt);
        
        for(let ent of this.entities) {
            ent.update();
        }

        this.checkCollisions();
        this.particles.updateAndDraw(ctx);
    }

    draw() {
        this.env.draw(ctx);

        if(this.state === 'PLAY' || this.state === 'OVER') {
            ctx.save();
            ctx.shadowBlur = 10;
            ctx.shadowColor = 'rgba(0,0,0,0.15)';
            ctx.translate(3, 5); 
            for(let ent of this.entities) {
                ctx.fillStyle = 'rgba(0,0,0,0.15)';
                ctx.beginPath();
                ctx.arc(ent.x, ent.y, ent.size*0.8, 0, Math.PI*2);
                ctx.fill();
            }
            if(this.state === 'PLAY') {
               ctx.beginPath();
               let puffArea = this.player.hitTimer > 0 ? 1.3 : 0.7;
               ctx.ellipse(this.player.x, this.player.y, this.player.size * puffArea, this.player.size*puffArea, 0, 0, Math.PI*2);
               ctx.fill();
            }
            ctx.restore();

            let drawables = [...this.entities];
            if(this.state === 'PLAY') drawables.push(this.player);
            drawables.sort((a,b) => a.y - b.y);

            for(let d of drawables) {
                d.draw(ctx);
            }
        }
    }

    loop(currentTime) {
        let dt = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        ctx.save();
        
        if (this.state === 'PLAY' && this.shakeTime > 0) {
            this.shakeTime--;
            let sx = randomRange(-this.shakeIntensity, this.shakeIntensity);
            let sy = randomRange(-this.shakeIntensity, this.shakeIntensity);
            ctx.translate(sx, sy);
        }

        this.draw();
        this.update(dt);
        
        ctx.restore();
        requestAnimationFrame((t) => this.loop(t));
    }
}

const game = new Game();
