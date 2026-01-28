/**
 * 2D Visualization Module
 * Handles drawing vectors on HTML5 Canvas
 */

class Viz2D {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.isAvailable = !!this.canvas;
        if (!this.isAvailable) return;
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.parentElement.clientWidth;
        this.height = this.canvas.parentElement.clientHeight;

        // Configuration
        this.scaleX = 40; // Pixels per unit X
        this.scaleY = 40; // Pixels per unit Y
        this.origin = { x: this.width / 2, y: this.height / 2 };

        // Resize observer
        if (typeof ResizeObserver !== 'undefined') {
            this.resizeObserver = new ResizeObserver(() => this.resize());
            this.resizeObserver.observe(this.canvas.parentElement);
        } else {
            window.addEventListener('resize', () => this.resize());
        }

        this.showAxes = true; // Default state
        this.resize();
    }

    resize() {
        if (!this.isAvailable) return;
        this.width = this.canvas.parentElement.clientWidth;
        this.height = this.canvas.parentElement.clientHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.origin = { x: this.width / 2, y: this.height / 2 };
        this.drawGrid(this.showAxes);
    }

    clear() {
        if (!this.isAvailable) return;
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.drawGrid(this.showAxes);
    }

    drawGrid(showAxes = this.showAxes) {
        if (!this.isAvailable) return;
        const ctx = this.ctx;
        ctx.strokeStyle = '#1e1e2e';
        ctx.lineWidth = 1;

        // Vertical lines
        for (let x = this.origin.x % this.scaleX; x < this.width; x += this.scaleX) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.height);
            ctx.stroke();
        }

        // Horizontal lines
        for (let y = this.origin.y % this.scaleY; y < this.height; y += this.scaleY) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.width, y);
            ctx.stroke();
        }

        // Axes
        if (showAxes) {
            ctx.strokeStyle = '#a0a0b0';
            ctx.lineWidth = 2;

            // X Axis
            ctx.beginPath();
            ctx.moveTo(0, this.origin.y);
            ctx.lineTo(this.width, this.origin.y);
            ctx.stroke();

            // Y Axis
            ctx.beginPath();
            ctx.moveTo(this.origin.x, 0);
            ctx.lineTo(this.origin.x, this.height);
            ctx.stroke();

            // Labels
            ctx.fillStyle = '#a0a0b0';
            ctx.font = '10px JetBrains Mono';
            ctx.fillText('X', this.width - 20, this.origin.y - 10);
            ctx.fillText('Y', this.origin.x + 10, 20);
        }
    }

    setAxesVisible(visible) {
        if (!this.isAvailable) return;
        this.showAxes = visible;
        this.clear();
    }

    toCanvasCoords(x, y) {
        if (!this.isAvailable) return { x: 0, y: 0 };
        return {
            x: this.origin.x + x * this.scaleX,
            y: this.origin.y - y * this.scaleY
        };
    }

    /**
     * Draw a vector from (x0, y0) to (x1, y1)
     * Coordinates are Cartesians (0,0 at center)
     * Options: { dashed: boolean, width: number }
     */
    drawVector(v, color = '#00f2ff', label = '', options = {}) {
        if (!this.isAvailable) return;
        const ctx = this.ctx;

        // Convert Cartesian to Canvas coords
        const startCX = this.origin.x + (v.startX || 0) * this.scaleX;
        const startCY = this.origin.y - (v.startY || 0) * this.scaleY;

        // v.x and v.y are components, so we add them to start coordinate
        const endCX = this.origin.x + ((v.startX || 0) + v.x) * this.scaleX;
        const endCY = this.origin.y - ((v.startY || 0) + v.y) * this.scaleY;

        const startX = startCX;
        const startY = startCY;
        const endX = endCX;
        const endY = endCY;

        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = options.width || 3;

        ctx.save();
        if (options.dashed) {
            ctx.setLineDash([5, 5]);
        } else {
            ctx.setLineDash([]);
        }

        // Line
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        // Arrowhead
        const angle = Math.atan2(endY - startY, endX - startX);
        const headLen = 10;

        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(endX - headLen * Math.cos(angle - Math.PI / 6), endY - headLen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(endX - headLen * Math.cos(angle + Math.PI / 6), endY - headLen * Math.sin(angle + Math.PI / 6));
        ctx.fill();

        // Label
        if (label) {
            ctx.font = 'bold 14px Outfit';
            ctx.fillStyle = color;

            const offX = options.labelOffset?.x ?? 10;
            const offY = options.labelOffset?.y ?? -10;
            ctx.fillText(label, endX + offX, endY + offY);
        }
        ctx.restore();
    }

    drawCircle(radius, color = '#444455') {
        if (!this.isAvailable) return;
        const ctx = this.ctx;
        const rx = radius * this.scaleX;
        const ry = radius * this.scaleY;

        ctx.save();
        ctx.beginPath();
        // Use ellipse for general case
        ctx.ellipse(this.origin.x, this.origin.y, rx, ry, 0, 0, 2 * Math.PI);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]); // Dashed line for reference circle
        ctx.stroke();
        ctx.restore();
    }

    drawLineThrough(p1, p2, color = '#555', dashed = false) {
        if (!this.isAvailable) return;
        // Draw a line passing through p1 and p2 that extends to canvas bounds
        // Slope method
        const ctx = this.ctx;
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;

        if (dx === 0 && dy === 0) return; // Same point

        // Calculate "infinite" points by extending large distance
        const dist = 500; // Sufficient for this scale
        // Not truly infinite but enough for canvas

        // Actually, let's use a large multiplier
        const m = 100;
        const end1 = { x: p1.x - dx * m, y: p1.y - dy * m };
        const end2 = { x: p1.x + dx * m, y: p1.y + dy * m };

        // Convert to canvas coords
        const c1 = this.toCanvasCoords(end1.x, end1.y);
        const c2 = this.toCanvasCoords(end2.x, end2.y);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(c1.x, c1.y);
        ctx.lineTo(c2.x, c2.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        if (dashed) {
            ctx.setLineDash([5, 5]);
        }
        ctx.stroke();
        ctx.restore();
    }

    drawPoint(p, color = '#fff', label = '') {
        if (!this.isAvailable) return;
        const c = this.toCanvasCoords(p.x, p.y);
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
        this.ctx.fill();

        if (label) {
            this.ctx.font = 'bold 12px Outfit';
            this.ctx.fillText(label, c.x + 8, c.y - 8);
        }
    }

    drawCanonicalBasis() {
        if (!this.isAvailable) return;
        // Draw i (1,0) and j (0,1)
        // i: Yellow/Orange
        // j: Cyan/Blue
        this.drawVector({ x: 1, y: 0 }, '#ffaa00', 'i');
        this.drawVector({ x: 0, y: 1 }, '#00aaff', 'j');
    }

    setScale(newScaleX, newScaleY = newScaleX) {
        if (!this.isAvailable) return;
        this.scaleX = newScaleX;
        this.scaleY = newScaleY;
        this.resize(); // Redraw grid with new scale
    }

    drawAngle(v, color = '#ffa500') {
        if (!this.isAvailable) return;
        const ctx = this.ctx;
        const angleRad = Math.atan2(v.y, v.x);
        const radius = 30; // Fixed pixel radius for angle arc regardless of scale (or maybe relative?)
        // Let's use a fixed pixel radius for legibility

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(this.origin.x, this.origin.y);
        ctx.arc(this.origin.x, this.origin.y, radius, 0, -angleRad, true); // Canvas Y is inverted
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        ctx.stroke();

        // Draw label
        const labelAngle = -angleRad / 2;
        const labelDist = radius + 20;
        const lx = this.origin.x + labelDist * Math.cos(labelAngle);
        const ly = this.origin.y + labelDist * Math.sin(labelAngle); // + sin because labelAngle includes inversion logic implicitly? 
        // Wait, standard math:
        // Angle in canvas: 0 is right. Negative is up (screen coords).
        // v.y is Cartesian. startCY - v.y * scale.
        // Math.atan2(v.y, v.x) gives Cartesian angle (positive is up).
        // Arc: startAngle 0. endAngle: -angleRad (to flip for canvas).
        // Counterclockwise=true implies drawing from 0 to -angleRad in CCW screen direction (which is CW cartesian? No).
        // Simpler: Just convert everything to canvas coords.
        // Start angle: 0. End angle: -angleRad.
        // Screen coords: Positive angle is Clockwise. Negative is Counter-Clockwise (Up).
        // So -angleRad is correct for screen coords.

        // Label position
        const deg = (angleRad * 180 / Math.PI).toFixed(1);
        ctx.fillStyle = color;
        ctx.font = '12px JetBrains Mono';
        ctx.fillText(`${deg}°`, lx, ly);

        ctx.restore();
    }

    drawAngleBetween(v1, v2, color = '#ffa500') {
        const ctx = this.ctx;
        // Cartesian angles
        const a1 = Math.atan2(v1.y, v1.x);
        const a2 = Math.atan2(v2.y, v2.x);

        // Canvas angles (inverted Y)
        const c1 = -a1;
        const c2 = -a2;

        // Calculate difference to find shortest path
        let diff = c2 - c1;
        // Normalize to (-PI, PI]
        while (diff <= -Math.PI) diff += 2 * Math.PI;
        while (diff > Math.PI) diff -= 2 * Math.PI;

        const radius = 40;
        const anticlockwise = diff < 0;

        ctx.save();
        ctx.beginPath();
        // Move to origin not needed for stroking arc only, but good if we wanted a wedge
        // ctx.moveTo(this.origin.x, this.origin.y); 
        ctx.arc(this.origin.x, this.origin.y, radius, c1, c1 + diff, anticlockwise);

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        ctx.stroke();

        // Label placement (midpoint of arc)
        const midAngle = c1 + diff / 2;
        const labelDist = radius + 20;
        const lx = this.origin.x + labelDist * Math.cos(midAngle);
        const ly = this.origin.y + labelDist * Math.sin(midAngle);

        // Calculate degrees for label (absolute difference)
        const deg = (Math.abs(diff) * 180 / Math.PI).toFixed(1);

        ctx.fillStyle = color;
        ctx.font = 'bold 14px Outfit';
        ctx.textAlign = 'center';
        ctx.fillText(`${deg}°`, lx, ly);

        ctx.restore();
    }

    drawCurve(func, color = '#ffffff', width = 1) {
        const ctx = this.ctx;
        ctx.save();
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;

        // Iterate pixel by pixel across the canvas width
        // Convert pixel X to Unit X, then evaluate func, then convert output Unit Y to Pixel Y
        let first = true;
        for (let px = 0; px < this.width; px += 2) {
            // Pixel X -> Unit X
            const unitX = (px - this.origin.x) / this.scaleX;

            // Evaluate Y
            let unitY;
            try {
                unitY = func(unitX);
            } catch (e) {
                continue;
            }

            if (isNaN(unitY) || !isFinite(unitY)) {
                first = true;
                continue;
            }

            // Unit Y -> Pixel Y
            const py = this.origin.y - unitY * this.scaleY;

            // Don't draw if WAY out of bounds to avoid rendering glitches
            if (py < -this.height || py > this.height * 2) {
                first = true;
                continue;
            }

            if (first) {
                ctx.moveTo(px, py);
                first = false;
            } else {
                ctx.lineTo(px, py);
            }
        }
        ctx.stroke();
        ctx.restore();
    }
}
window.Viz2D = Viz2D;
