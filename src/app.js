// Japan Population Pyramid - Particle Visualization
// Particles represent people flowing through life (birth → aging → death)

class PopulationPyramid {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');

        this.particles = [];
        this.maxParticles = 8000;

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const aspectRatio = 9 / 16;
        let width = window.innerWidth;
        let height = window.innerHeight;

        if (width / height > aspectRatio) {
            width = height * aspectRatio;
        } else {
            height = width / aspectRatio;
        }

        this.canvas.width = width;
        this.canvas.height = height;
        this.canvas.style.width = width + 'px';
        this.canvas.style.height = height + 'px';
        this.canvas.style.left = (window.innerWidth - width) / 2 + 'px';
        this.canvas.style.top = (window.innerHeight - height) / 2 + 'px';

        this.width = width;
        this.height = height;
        this.centerX = width / 2;

        // Pyramid layout
        this.pyramidTop = height * 0.18;
        this.pyramidBottom = height * 0.83;
        this.pyramidHeight = this.pyramidBottom - this.pyramidTop;
        this.maxBarWidth = width * 0.40;
        this.numAgeGroups = 21;
        this.barHeight = this.pyramidHeight / this.numAgeGroups;
    }

    // Get Y position for a given age
    getYForAge(age) {
        const ageGroup = Math.min(Math.floor(age / 5), 20);
        return this.pyramidBottom - (ageGroup + 0.5) * this.barHeight;
    }

    // Get X position within bar based on population density
    getXForParticle(gender, ageGroup, index, totalInGroup, barWidth) {
        const spacing = barWidth / Math.max(totalInGroup, 1);
        const offset = (index % Math.ceil(totalInGroup / 3)) * spacing + spacing / 2;

        if (gender === 'male') {
            return this.centerX - 8 - offset;
        } else {
            return this.centerX + 8 + offset;
        }
    }

    initParticles(startYear, data) {
        this.particles = [];

        // Create particles based on initial population (1950)
        const initialData = data;
        if (!initialData) return;

        const maxValue = 6000;
        let particleId = 0;

        for (let ageGroup = 0; ageGroup < this.numAgeGroups; ageGroup++) {
            const baseAge = ageGroup * 5 + 2.5; // Center of age group

            // Male particles
            const maleCount = Math.floor(initialData.male[ageGroup] / 30);
            const maleWidth = (initialData.male[ageGroup] / maxValue) * this.maxBarWidth;

            for (let i = 0; i < maleCount && this.particles.length < this.maxParticles; i++) {
                const birthYear = startYear - baseAge - Math.random() * 5;
                const y = this.getYForAge(baseAge);
                const x = this.centerX - 8 - (Math.random() * maleWidth);

                this.particles.push({
                    id: particleId++,
                    x: x,
                    y: y,
                    targetX: x,
                    targetY: y,
                    birthYear: birthYear,
                    gender: 'male',
                    lifespan: 70 + Math.random() * 35, // 70-105 years
                    alpha: 1,
                    size: 2,
                    dying: false,
                    dyingVy: 0,
                    dyingVx: 0
                });
            }

            // Female particles
            const femaleCount = Math.floor(initialData.female[ageGroup] / 30);
            const femaleWidth = (initialData.female[ageGroup] / maxValue) * this.maxBarWidth;

            for (let i = 0; i < femaleCount && this.particles.length < this.maxParticles; i++) {
                const birthYear = startYear - baseAge - Math.random() * 5;
                const y = this.getYForAge(baseAge);
                const x = this.centerX + 8 + (Math.random() * femaleWidth);

                this.particles.push({
                    id: particleId++,
                    x: x,
                    y: y,
                    targetX: x,
                    targetY: y,
                    birthYear: birthYear,
                    gender: 'female',
                    lifespan: 75 + Math.random() * 35, // 75-110 years (women live longer)
                    alpha: 1,
                    size: 2,
                    dying: false,
                    dyingVy: 0,
                    dyingVx: 0
                });
            }
        }

        this.nextParticleId = particleId;
        this.lastBirthYear = startYear;

        // Reset birth tracking
        this.previousBirths = null;
        this.baselineBirthRate = null;
    }

    updateForYear(currentYear, populationData) {
        if (!populationData) return;

        const maxValue = 6000;

        // Calculate bar widths for current year
        this.bars = { male: [], female: [] };

        for (let ageGroup = 0; ageGroup < this.numAgeGroups; ageGroup++) {
            const y = this.pyramidBottom - (ageGroup + 0.5) * this.barHeight;
            const maleWidth = Math.max(3, (populationData.male[ageGroup] / maxValue) * this.maxBarWidth);
            const femaleWidth = Math.max(3, (populationData.female[ageGroup] / maxValue) * this.maxBarWidth);

            this.bars.male.push({
                x: this.centerX - 8 - maleWidth,
                y: y - this.barHeight / 2 + 1,
                width: maleWidth,
                height: this.barHeight - 2
            });

            this.bars.female.push({
                x: this.centerX + 8,
                y: y - this.barHeight / 2 + 1,
                width: femaleWidth,
                height: this.barHeight - 2
            });
        }

        // Update existing particles
        for (const p of this.particles) {
            const age = currentYear - p.birthYear;

            if (age < 0) {
                // Not born yet
                p.alpha = 0;
                continue;
            }

            if (age > p.lifespan && !p.dying) {
                // Start dying - fall down and scatter
                p.dying = true;
                p.dyingVy = 0.5 + Math.random() * 1;
                p.dyingVx = (Math.random() - 0.5) * 2;
            }

            if (p.dying) {
                continue; // Handle in update()
            }

            // Calculate target position based on current age
            const ageGroup = Math.min(Math.floor(age / 5), 20);
            const targetY = this.pyramidBottom - (ageGroup + 0.5) * this.barHeight;

            // Keep X relatively stable, but constrain to bar width
            const bar = p.gender === 'male' ? this.bars.male[ageGroup] : this.bars.female[ageGroup];
            let targetX = p.targetX;

            if (p.gender === 'male') {
                targetX = Math.max(bar.x, Math.min(this.centerX - 8, targetX));
            } else {
                targetX = Math.min(bar.x + bar.width, Math.max(this.centerX + 8, targetX));
            }

            p.targetY = targetY;
            p.targetX = targetX;
            p.alpha = 1;
        }

        // Add new births based on population data for age 0-4
        const birthRateMale = populationData.male[0];
        const birthRateFemale = populationData.female[0];
        const totalBirths = birthRateMale + birthRateFemale;

        // Store birth rate for gauge (compare to 1950 baseline)
        this.currentBirthRate = totalBirths;
        if (!this.baselineBirthRate) {
            this.baselineBirthRate = totalBirths; // Set 1950 as baseline
        }
        this.birthRateRatio = totalBirths / this.baselineBirthRate;

        // Number of new particles to add this year (scaled by birth rate)
        const newMaleCount = Math.floor(birthRateMale / 150);
        const newFemaleCount = Math.floor(birthRateFemale / 150);

        const birthY = this.pyramidBottom - 0.5 * this.barHeight;
        const maleBarWidth = (birthRateMale / maxValue) * this.maxBarWidth;
        const femaleBarWidth = (birthRateFemale / maxValue) * this.maxBarWidth;

        // Eruption strength based on birth rate (higher = stronger burst)
        // Minimum of 2.5 ensures particles always reach visible area
        const eruptionStrength = Math.max(2.5, this.birthRateRatio * 4);

        // Only add births once per year
        if (Math.floor(currentYear) > this.lastBirthYear) {
            this.lastBirthYear = Math.floor(currentYear);

            // Fail rate based on decline from 1950 baseline
            // Cap at 0.7 so at least 30% of particles always survive for the pyramid
            // At 100%: 0% fail, at 70%: 45% fail, at 40%: 70% fail (max)
            const rawFailRate = Math.max(0, (1 - this.birthRateRatio) * 1.5);
            const failRate = Math.min(0.7, rawFailRate);

            // Calculate number of extra scatter particles based on decline severity
            // These are additional visual particles to emphasize birth decline
            const scatterMultiplier = Math.max(0, (1 - this.birthRateRatio) * 3);

            this.previousBirths = totalBirths;

            // Remove dead particles
            this.particles = this.particles.filter(p => !p.dying || p.alpha > 0.01);

            // Add new male births with eruption effect
            for (let i = 0; i < newMaleCount && this.particles.length < this.maxParticles; i++) {
                const x = this.centerX - 8 - Math.random() * maleBarWidth;
                const willFail = Math.random() < failRate;

                if (willFail) {
                    // Failed birth - scatter from birth position (same as death at top)
                    this.particles.push({
                        id: this.nextParticleId++,
                        x: x,
                        y: this.pyramidBottom - 5,
                        targetX: x,
                        targetY: birthY,
                        birthYear: currentYear,
                        gender: 'male',
                        lifespan: 0,
                        alpha: 1.0,
                        size: 2,
                        dying: true,
                        dyingVy: 0.5 + Math.random() * 1,
                        dyingVx: (Math.random() - 0.5) * 2,
                        isErupting: false,
                        willFail: false,
                        failTimer: 0,
                        isScatter: false
                    });
                } else {
                    // Normal birth - start at birth position with upward burst
                    this.particles.push({
                        id: this.nextParticleId++,
                        x: x,
                        y: birthY + 10,
                        targetX: x,
                        targetY: birthY,
                        birthYear: currentYear,
                        gender: 'male',
                        lifespan: 70 + Math.random() * 35,
                        alpha: 0.8,
                        size: 2.5,
                        dying: false,
                        dyingVy: 0,
                        dyingVx: 0,
                        eruptionVy: -eruptionStrength * (0.8 + Math.random() * 0.4),
                        eruptionVx: (Math.random() - 0.5) * eruptionStrength * 0.2,
                        isErupting: true,
                        willFail: false,
                        failTimer: 0
                    });
                }
            }

            // Add extra scatter particles at birth zone to emphasize decline (male)
            const extraMaleScatter = Math.floor(scatterMultiplier * 5);
            for (let i = 0; i < extraMaleScatter && this.particles.length < this.maxParticles; i++) {
                const x = this.centerX - 8 - Math.random() * maleBarWidth * 0.8;
                this.particles.push({
                    id: this.nextParticleId++,
                    x: x,
                    y: this.pyramidBottom - 5 - Math.random() * 10,
                    targetX: x,
                    targetY: birthY,
                    birthYear: currentYear,
                    gender: 'male',
                    lifespan: 0,
                    alpha: 1.0,
                    size: 2,
                    dying: true,
                    dyingVy: 0.5 + Math.random() * 1,
                    dyingVx: (Math.random() - 0.5) * 2,
                    isErupting: false,
                    willFail: false,
                    failTimer: 0,
                    isScatter: false
                });
            }

            // Add new female births with eruption effect
            for (let i = 0; i < newFemaleCount && this.particles.length < this.maxParticles; i++) {
                const x = this.centerX + 8 + Math.random() * femaleBarWidth;
                const willFail = Math.random() < failRate;

                if (willFail) {
                    // Failed birth - scatter from birth position (same as death at top)
                    this.particles.push({
                        id: this.nextParticleId++,
                        x: x,
                        y: this.pyramidBottom - 5,
                        targetX: x,
                        targetY: birthY,
                        birthYear: currentYear,
                        gender: 'female',
                        lifespan: 0,
                        alpha: 1.0,
                        size: 2,
                        dying: true,
                        dyingVy: 0.5 + Math.random() * 1,
                        dyingVx: (Math.random() - 0.5) * 2,
                        isErupting: false,
                        willFail: false,
                        failTimer: 0,
                        isScatter: false
                    });
                } else {
                    // Normal birth - start at birth position with upward burst
                    this.particles.push({
                        id: this.nextParticleId++,
                        x: x,
                        y: birthY + 10,
                        targetX: x,
                        targetY: birthY,
                        birthYear: currentYear,
                        gender: 'female',
                        lifespan: 75 + Math.random() * 35,
                        alpha: 0.8,
                        size: 2.5,
                        dying: false,
                        dyingVy: 0,
                        dyingVx: 0,
                        eruptionVy: -eruptionStrength * (0.8 + Math.random() * 0.4),
                        eruptionVx: (Math.random() - 0.5) * eruptionStrength * 0.2,
                        isErupting: true,
                        willFail: false,
                        failTimer: 0
                    });
                }
            }

            // Add extra scatter particles at birth zone to emphasize decline (female)
            const extraFemaleScatter = Math.floor(scatterMultiplier * 5);
            for (let i = 0; i < extraFemaleScatter && this.particles.length < this.maxParticles; i++) {
                const x = this.centerX + 8 + Math.random() * femaleBarWidth * 0.8;
                this.particles.push({
                    id: this.nextParticleId++,
                    x: x,
                    y: this.pyramidBottom - 5 - Math.random() * 10,
                    targetX: x,
                    targetY: birthY,
                    birthYear: currentYear,
                    gender: 'female',
                    lifespan: 0,
                    alpha: 1.0,
                    size: 2,
                    dying: true,
                    dyingVy: 0.5 + Math.random() * 1,
                    dyingVx: (Math.random() - 0.5) * 2,
                    isErupting: false,
                    willFail: false,
                    failTimer: 0,
                    isScatter: false
                });
            }

            // Update previous births for next year comparison
            this.previousBirths = totalBirths;
        }
    }

    update(dt) {
        for (const p of this.particles) {
            // Check if this particle should fail and scatter (check before other states)
            if (p.willFail && !p.dying) {
                p.failTimer -= dt;
                if (p.failTimer <= 0) {
                    // Start falling - didn't make it
                    p.dying = true;
                    p.dyingVy = 0.5 + Math.random() * 1;
                    p.dyingVx = (Math.random() - 0.5) * 2;
                    p.isErupting = false;
                    p.willFail = false;
                }
            }

            if (p.dying) {
                // Fall down and scatter
                p.y += p.dyingVy * dt;
                p.x += p.dyingVx * dt;
                p.dyingVy += 0.15 * dt; // Gravity
                p.dyingVx *= 0.98; // Friction
                p.alpha *= 0.94;
            } else if (p.isErupting) {
                // Eruption phase - burst upward then settle
                p.y += p.eruptionVy * dt;
                p.x += p.eruptionVx * dt;
                p.eruptionVy += 0.12 * dt; // Gravity slowing the burst
                p.eruptionVx *= 0.98;

                // Fade in during eruption
                p.alpha = Math.min(1, p.alpha + 0.06 * dt);

                // Transition to normal movement when velocity becomes downward or reaches target area
                if (p.eruptionVy > 0 || p.y <= p.targetY + 30) {
                    p.isErupting = false;
                }
            } else {
                // Move toward target (this handles both normal aging movement and post-eruption settling)
                p.x += (p.targetX - p.x) * 0.08 * dt;
                p.y += (p.targetY - p.y) * 0.08 * dt;

                // Fade in for new births
                if (p.alpha < 1) {
                    p.alpha = Math.min(1, p.alpha + 0.03 * dt);
                }
            }
        }
    }

    draw(cameraShake, warningLevel) {
        const ctx = this.ctx;

        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.save();
        ctx.translate(cameraShake.x, cameraShake.y);

        // Draw bar backgrounds
        if (this.bars) {
            for (const bar of this.bars.male) {
                const grad = ctx.createLinearGradient(bar.x + bar.width, 0, bar.x, 0);
                grad.addColorStop(0, 'rgba(20, 50, 120, 0.7)');
                grad.addColorStop(1, 'rgba(30, 70, 150, 0.3)');
                ctx.fillStyle = grad;
                ctx.fillRect(bar.x, bar.y, bar.width, bar.height);
            }

            for (const bar of this.bars.female) {
                const grad = ctx.createLinearGradient(bar.x, 0, bar.x + bar.width, 0);
                grad.addColorStop(0, 'rgba(120, 20, 70, 0.7)');
                grad.addColorStop(1, 'rgba(150, 40, 90, 0.3)');
                ctx.fillStyle = grad;
                ctx.fillRect(bar.x, bar.y, bar.width, bar.height);
            }
        }

        // Draw particles
        for (const p of this.particles) {
            if (p.alpha < 0.02) continue;

            const glowAlpha = p.alpha * (p.dying ? 0.5 : 0.3);
            const coreAlpha = p.alpha;

            if (p.gender === 'male') {
                // Glow
                ctx.fillStyle = `rgba(100, 180, 255, ${glowAlpha})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * 2.5, 0, Math.PI * 2);
                ctx.fill();
                // Core
                ctx.fillStyle = `rgba(180, 230, 255, ${coreAlpha})`;
            } else {
                ctx.fillStyle = `rgba(255, 120, 180, ${glowAlpha})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * 2.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = `rgba(255, 200, 230, ${coreAlpha})`;
            }

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }

        // Center axis
        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 12;
        ctx.strokeStyle = '#00ffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(this.centerX, this.pyramidTop - 15);
        ctx.lineTo(this.centerX, this.pyramidBottom + 15);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Age labels
        ctx.font = 'bold 12px Courier New';
        ctx.fillStyle = 'rgba(0, 255, 255, 0.8)';

        for (let age = 0; age <= 100; age += 20) {
            const y = this.pyramidBottom - (age / 5) * this.barHeight;
            ctx.textAlign = 'right';
            ctx.fillText(age.toString(), this.centerX - this.maxBarWidth - 10, y + 4);
            ctx.textAlign = 'left';
            ctx.fillText(age.toString(), this.centerX + this.maxBarWidth + 10, y + 4);
        }

        // Gender labels
        ctx.font = '14px Courier New';
        ctx.fillStyle = 'rgba(100, 180, 255, 0.8)';
        ctx.textAlign = 'center';
        ctx.fillText('MALE', this.centerX - this.maxBarWidth / 2, this.pyramidBottom + 40);
        ctx.fillStyle = 'rgba(255, 120, 180, 0.8)';
        ctx.fillText('FEMALE', this.centerX + this.maxBarWidth / 2, this.pyramidBottom + 40);

        ctx.restore();

        // Warning grid
        if (warningLevel > 0) {
            const time = Date.now() * 0.002;
            ctx.strokeStyle = `rgba(255, 40, 40, ${warningLevel * 0.15})`;
            ctx.lineWidth = 1;
            const size = 25;
            for (let x = (time * 8) % size; x < this.width; x += size) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, this.height);
                ctx.stroke();
            }
            for (let y = (time * 8) % size; y < this.height; y += size) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(this.width, y);
                ctx.stroke();
            }
        }
    }
}

class App {
    constructor() {
        this.canvas = document.getElementById('canvas');
        this.pyramid = new PopulationPyramid(this.canvas);

        this.currentYear = 1950;
        this.startYear = 1950;
        this.endYear = 2100;
        this.yearDuration = 200;

        this.isPaused = false;
        this.lastTime = 0;
        this.yearAccumulator = 0;

        this.cameraShake = { x: 0, y: 0 };
        this.warningLevel = 0;

        this.yearDisplay = document.getElementById('year-display');
        this.populationValue = document.getElementById('population-value');
        this.agingValue = document.getElementById('aging-value');
        this.medianValue = document.getElementById('median-value');
        this.dependencyValue = document.getElementById('dependency-value');
        this.warningOverlay = document.getElementById('warning-overlay');
        this.pauseIndicator = document.getElementById('pause-indicator');
        this.birthFill = document.getElementById('birth-fill');
        this.birthPercentage = document.getElementById('birth-percentage');

        this.init();
    }

    init() {
        const initialData = POPULATION_DATA.getInterpolatedData(this.startYear);
        this.pyramid.initParticles(this.startYear, initialData);
        this.updateHUD();

        document.addEventListener('click', () => this.togglePause());
        document.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.togglePause();
        });

        requestAnimationFrame((t) => this.loop(t));
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        this.pauseIndicator.classList.toggle('visible', this.isPaused);
    }

    updateHUD() {
        const year = Math.floor(this.currentYear);
        const metrics = POPULATION_DATA.getMetrics(year);

        if (metrics) {
            this.yearDisplay.textContent = year;
            this.populationValue.textContent = (metrics.total / 1000).toFixed(1) + 'M';
            this.agingValue.textContent = metrics.agingRate.toFixed(1) + '%';
            this.medianValue.textContent = metrics.medianAge.toFixed(1);
            this.dependencyValue.textContent = metrics.dependencyRatio.toFixed(1) + '%';

            if (metrics.agingRate > 28) {
                this.warningLevel = Math.min(1, (metrics.agingRate - 28) / 12);
                this.warningOverlay.classList.add('active');
                this.agingValue.style.color = '#ff4444';
                this.agingValue.style.textShadow = '0 0 15px #ff4444';
            } else {
                this.warningLevel = 0;
                this.warningOverlay.classList.remove('active');
                this.agingValue.style.color = '';
                this.agingValue.style.textShadow = '';
            }
        }

        // Update birth rate gauge
        if (this.pyramid.birthRateRatio !== undefined) {
            const ratio = this.pyramid.birthRateRatio;
            const percentage = Math.round(ratio * 100);
            this.birthFill.style.width = Math.min(100, percentage) + '%';
            this.birthPercentage.textContent = percentage + '%';

            // Change color based on ratio
            if (ratio < 0.5) {
                this.birthFill.classList.add('low');
                this.birthPercentage.style.color = '#ff6644';
            } else {
                this.birthFill.classList.remove('low');
                this.birthPercentage.style.color = '#00ffaa';
            }
        }
    }

    updateCamera() {
        const t = Date.now() * 0.001;
        const targetX = Math.sin(t * 0.2) * 1.5;
        const targetY = Math.cos(t * 0.15) * 1;

        this.cameraShake.x += (targetX - this.cameraShake.x) * 0.02;
        this.cameraShake.y += (targetY - this.cameraShake.y) * 0.02;

        if (this.warningLevel > 0) {
            this.cameraShake.x += (Math.random() - 0.5) * this.warningLevel * 0.8;
            this.cameraShake.y += (Math.random() - 0.5) * this.warningLevel * 0.8;
        }
    }

    loop(timestamp) {
        const deltaTime = Math.min(timestamp - this.lastTime, 50);
        this.lastTime = timestamp;
        const dt = deltaTime / 16.67;

        if (!this.isPaused) {
            this.yearAccumulator += deltaTime;

            if (this.yearAccumulator >= this.yearDuration) {
                this.currentYear += 1;
                this.yearAccumulator = 0;

                if (this.currentYear > this.endYear) {
                    // Reset simulation
                    this.currentYear = this.startYear;
                    const initialData = POPULATION_DATA.getInterpolatedData(this.startYear);
                    this.pyramid.initParticles(this.startYear, initialData);
                }

                this.updateHUD();
            }

            const data = POPULATION_DATA.getInterpolatedData(this.currentYear);
            this.pyramid.updateForYear(this.currentYear, data);
        }

        this.pyramid.update(dt);
        this.updateCamera();
        this.pyramid.draw(this.cameraShake, this.warningLevel);

        const pulse = 1 + Math.sin(Date.now() * 0.005) * 0.02;
        this.yearDisplay.style.transform = `translateX(-50%) scale(${pulse})`;

        requestAnimationFrame((t) => this.loop(t));
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new App();
});
