/**
 * Main Application Logic
 * Integrates Visualization Modules and handles UI interactions.
 */

import { Viz2D } from './viz2d.js';
import { Viz3D } from './viz3d.js';

class App {
    constructor() {
        this.viz2d = new Viz2D('vizCanvas2d');
        this.viz3d = null;

        this.currentView = 'intro-2d';
        this.currentMode = '2D';

        // State
        this.v1 = { x: 3, y: 2, z: 2 };
        this.v2 = { x: 1, y: -1, z: 3 };
        // Points for Equivalence Demo
        this.p1 = { x: 0, y: 0, z: 0 }; // Point P (Origin 0,0 for standard)
        this.p2 = { x: 3, y: 2, z: 0 }; // Point Q (3,2)
        this.p3 = { x: 1, y: 2, z: 0 }; // Point R (for non-standard)
        this.p4 = { x: 4, y: 4, z: 0 }; // Point S

        this.scalar = 2;
        this.operation = 'add'; // 'add' or 'sub'
        this.showBox = false; // Toggle for 3D box
        this.boxIntensity = 0.8; // Default intensity
        this.showBasis = false; // Toggle for Basis

        // View State for Ranges
        this.viewState = {
            maxX: 10,   // Default X Range +/- 10
            maxY: 10,   // Default Y Range +/- 10
            lockAspect: true // Default locked 1:1
        };

        this.dimension = '3D'; // '2D' or '3D' for Dot Product toggle

        // State for Planes/Points View
        this.planesState = {
            mode: 'planes', // 'planes' or 'point'
            showPlaneX: false, valX: 2,
            showPlaneY: false, valY: 3,
            showPlaneZ: true, valZ: 0,
            points: [{ x: 2, y: 3, z: 4 }],
            numPoints: 1,
            showProjections: true,
            showBox: false,
            showPointsBox: false
        };


        this.init();
    }

    init() {
        this.router('intro-2d');
        document.getElementById('reset-view').addEventListener('click', () => {
            if (this.currentMode === '3D' && this.viz3d) {
                this.viz3d.resetCamera();
            }
        });
    }

    router(viewName) {
        this.currentView = viewName;

        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
        const activeNav = document.querySelector(`[data-view="${viewName}"]`);
        if (activeNav) activeNav.classList.add('active');

        const titleEl = document.getElementById('page-title');
        const controlsEl = document.getElementById('dynamic-controls');
        const canvas2d = document.getElementById('canvas-container-2d');
        const canvas3d = document.getElementById('canvas-container-3d');
        const legend = document.getElementById('legend');

        controlsEl.innerHTML = '';
        legend.innerHTML = '';

        if (viewName.includes('3d') || viewName.includes('cross') || viewName === 'planes-points' || viewName === 'plane-equations') {
            this.currentMode = '3D';
            canvas2d.classList.add('hidden');
            canvas3d.classList.remove('hidden');
            if (!this.viz3d) this.viz3d = new Viz3D('canvas-container-3d');
            this.viz3d.clear();
        } else {
            this.currentMode = '2D';
            canvas3d.classList.add('hidden');
            canvas2d.classList.remove('hidden');
            // Reset to default scale unless overridden
            if (viewName !== 'unit-2d') {
                this.viz2d.setScale(40);
            }
            this.viz2d.clear();
            this.viz2d.resize();
        }

        switch (viewName) {
            case 'intro-2d':
                titleEl.textContent = 'Definición: Vector Libre vs Coordenado';
                this.renderInputs(['v1', 'axes_toggle']);
                this.updateView = () => {
                    this.viz2d.clear();
                    // Draw Standard Position (Coordinate Vector)
                    this.viz2d.drawVector(this.v1, '#00f2ff', 'v');

                    this.renderMath(`
                        <strong>Vector en Posición Canónica (Coordenado):</strong><br>
                        Tiene su punto inicial en el <strong>Origen (0,0)</strong>.<br>
                        Componentes: $\\langle ${this.v1.x}, ${this.v1.y} \\rangle$<br><br>
                        
                        <strong>Nota:</strong> Un vector representa magnitud y dirección, no posición. 
                        Un <em>Vector Libre</em> puede empezar en cualquier punto, pero si empieza en (0,0) es un <em>Vector Coordenado</em>.
                    `);
                }
                break;
            case 'equiv-2d':
                titleEl.textContent = 'Vectores Equivalentes y Pendiente';
                // Show inputs for TWO defined vectors (Start and End points)
                // Let's simpify: Vector 1 defined by P->Q. Vector 2 defined by R->S.
                this.renderInputs(['points_pq', 'points_rs', 'axes_toggle']);

                this.updateView = () => {
                    this.viz2d.clear();

                    // Vector 1 (P->Q)
                    // Calculate components: qx-px, qy-py
                    const v1 = {
                        x: this.p2.x - this.p1.x,
                        y: this.p2.y - this.p1.y,
                        startX: this.p1.x,
                        startY: this.p1.y
                    };
                    this.viz2d.drawVector(v1, '#00f2ff', 'v (PQ)');

                    // Vector 2 (R->S)
                    const v2 = {
                        x: this.p4.x - this.p3.x,
                        y: this.p4.y - this.p3.y,
                        startX: this.p3.x,
                        startY: this.p3.y
                    };
                    this.viz2d.drawVector(v2, '#bd00ff', 'u (RS)');

                    // Slopes
                    const m1 = (v1.x !== 0) ? (v1.y / v1.x) : 'Inf';
                    const m2 = (v2.x !== 0) ? (v2.y / v2.x) : 'Inf';
                    const sameSlope = Math.abs(m1 - m2) < 0.001 || (m1 === 'Inf' && m2 === 'Inf');
                    const sameMag = Math.abs(Math.hypot(v1.x, v1.y) - Math.hypot(v2.x, v2.y)) < 0.001;
                    const equivalent = sameSlope && sameMag && ((v1.x >= 0) === (v2.x >= 0)) && ((v1.y >= 0) === (v2.y >= 0));

                    this.renderMath(`
                        <strong>Cálculo de Pendientes (Dirección):</strong><br>
                        $m_{PQ} = \\frac{y_2 - y_1}{x_2 - x_1} = \\frac{${this.p2.y} - ${this.p1.y}}{${this.p2.x} - ${this.p1.x}} = ${m1 === 'Inf' ? '\\infty' : m1.toFixed(2)}$<br>
                        $m_{RS} = \\frac{y_4 - y_3}{x_4 - x_3} = \\frac{${this.p4.y} - ${this.p3.y}}{${this.p4.x} - ${this.p3.x}} = ${m2 === 'Inf' ? '\\infty' : m2.toFixed(2)}$<br>
                        <br>
                        <strong>Componentes:</strong><br>
                        $\\vec{v} = \\langle ${v1.x}, ${v1.y} \\rangle$, $\\vec{u} = \\langle ${v2.x}, ${v2.y} \\rangle$<br>
                        <br>
                        <strong>Conclusión:</strong><br>
                         ¿Son equivalentes? <strong>${equivalent ? '<span style="color:#00ff9d">SÍ</span>' : '<span style="color:#ff0055">NO</span>'}</strong><br>
                         (Misma magnitud, misma dirección/pendiente)
                    `);

                    legend.innerHTML = `
                        <div class="legend-item"><div class="color-dot" style="background:#00f2ff"></div> Vector PQ</div>
                        <div class="legend-item"><div class="color-dot" style="background:#bd00ff"></div> Vector RS</div>
                    `;
                }
                break;
            case 'ops-2d':
                titleEl.textContent = 'Operaciones Básicas (2D)';
                this.renderInputs(['v1', 'v2', 'scalar', 'op', 'axes_toggle', 'basis_toggle']);
                this.updateView = () => {
                    this.viz2d.clear();

                    let result, opSymbol, resLabel;

                    if (this.operation === 'add') {
                        // Head-to-Tail Method (Triangle Rule)
                        // 1. Draw u from Origin
                        this.viz2d.drawVector(this.v1, '#00f2ff', 'u');

                        // 2. Draw v (Ghost) at Origin to show "Enunciado"
                        this.viz2d.drawVector(this.v2, '#bd00ff', 'v', { dashed: true, width: 2 });

                        // 3. Draw v starting from head of u
                        const v2_shifted = {
                            x: this.v2.x,
                            y: this.v2.y,
                            startX: this.v1.x, // Start at head of u
                            startY: this.v1.y
                        };
                        this.viz2d.drawVector(v2_shifted, '#bd00ff', 'v');

                        // 4. Result from Origin to head of v2_shifted
                        result = { x: this.v1.x + this.v2.x, y: this.v1.y + this.v2.y };
                        opSymbol = '+';
                        resLabel = 'u + v';
                        this.viz2d.drawVector(result, '#00ff9d', resLabel); // Green

                        this.renderMath(`
                            <div style="font-family: 'Times New Roman', serif;">
                            <strong>Enunciado:</strong><br>
                            Dados $u = \\langle ${this.v1.x}, ${this.v1.y} \\rangle$ y $v = \\langle ${this.v2.x}, ${this.v2.y} \\rangle$ (ver traslúcido).<br><br>
                            
                            <strong>Proceso (Regla del Triángulo):</strong><br>
                            1. Trasladar $v$ para que su cola coincida con la cabeza de $u$.<br>
                            2. El vector resultante va del origen a la cabeza de $v$.<br><br>
                            
                            <strong>Solución (Algebraica):</strong><br>
                            $u + v = \\langle ${this.v1.x} + ${this.v2.x}, ${this.v1.y} + (${this.v2.y}) \\rangle$<br>
                            $u + v = \\langle ${result.x}, ${result.y} \\rangle$ <span style="color:#00ff9d">■</span>
                            </div>
                        `);
                    } else if (this.operation === 'sub') {
                        // Subtraction as Addition of Negative: u - v = u + (-v)
                        // 1. Draw u from Origin
                        this.viz2d.drawVector(this.v1, '#00f2ff', 'u');

                        // 2. Draw v (Ghost) at Origin to show "Enunciado"
                        this.viz2d.drawVector(this.v2, '#bd00ff', 'v', { dashed: true, width: 2 });

                        // 3. Draw -v starting from head of u
                        const neg_v = {
                            x: -this.v2.x,
                            y: -this.v2.y,
                            startX: this.v1.x,
                            startY: this.v1.y
                        };
                        this.viz2d.drawVector(neg_v, '#bd00ff', '-v');

                        result = { x: this.v1.x - this.v2.x, y: this.v1.y - this.v2.y };
                        opSymbol = '-';
                        resLabel = 'u - v';
                        this.viz2d.drawVector(result, '#ff0055', resLabel); // Red

                        this.renderMath(`
                            <div style="font-family: 'Times New Roman', serif;">
                            <strong>Enunciado:</strong><br>
                            Dados $u = \\langle ${this.v1.x}, ${this.v1.y} \\rangle$ y $v = \\langle ${this.v2.x}, ${this.v2.y} \\rangle$.<br><br>
                            
                            <strong>Proceso:</strong><br>
                            Restar es sumar el negativo: $u - v = u + (-v)$.<br>
                            1. Invertimos $v$ para obtener $-v = \\langle ${-this.v2.x}, ${-this.v2.y} \\rangle$.<br>
                            2. Sumamos $u + (-v)$ usando la Regla del Triángulo.<br><br>
                            
                            <strong>Solución:</strong><br>
                            $u - v = \\langle ${this.v1.x} - (${this.v2.x}), ${this.v1.y} - (${this.v2.y}) \\rangle$<br>
                            $u - v = \\langle ${result.x}, ${result.y} \\rangle$ <span style="color:#ff0055">■</span>
                            </div>
                        `);
                    } else if (this.operation === 'scale') {
                        this.viz2d.drawVector(this.v1, '#00f2ff', 'u');
                        result = { x: this.v1.x * this.scalar, y: this.v1.y * this.scalar };
                        resLabel = `${this.scalar} · u`;

                        this.viz2d.drawVector(result, '#ffa500', resLabel); // Orange for scalar

                        this.renderMath(`
                            <div style="font-family: 'Times New Roman', serif;">
                            <strong>Enunciado:</strong><br>
                            Dado $u = \\langle ${this.v1.x}, ${this.v1.y} \\rangle$ y el escalar $c = ${this.scalar}$, hallar el múltiplo escalar $c \\cdot u$.<br><br>
                            
                            <strong>Solución:</strong><br>
                            Multiplicar cada componente por $c$:<br>
                            $c \\cdot u = \\langle ${this.scalar}(${this.v1.x}), ${this.scalar}(${this.v1.y}) \\rangle$<br>
                            $c \\cdot u = \\langle ${result.x}, ${result.y} \\rangle$ <span style="color:#ffa500">■</span>
                            </div>
                        `);

                        legend.innerHTML = `
                            <div class="legend-item"><div class="color-dot" style="background:#00f2ff"></div> u</div>
                            <div class="legend-item"><div class="color-dot" style="background:#ffa500"></div> c · u</div>
                        `;
                        return; // Exit early to skip default legend
                    } else if (this.operation === 'dot') {
                        this.viz2d.drawVector(this.v1, '#00f2ff', 'u');
                        this.viz2d.drawVector(this.v2, '#bd00ff', 'v');

                        const dot = (this.v1.x * this.v2.x) + (this.v1.y * this.v2.y);
                        const mag1 = Math.sqrt(this.v1.x ** 2 + this.v1.y ** 2);
                        const mag2 = Math.sqrt(this.v2.x ** 2 + this.v2.y ** 2);
                        const cosAlpha = (mag1 * mag2) === 0 ? 0 : dot / (mag1 * mag2);
                        const angleRad = Math.acos(Math.min(Math.max(cosAlpha, -1), 1));
                        const angleDeg = (angleRad * 180 / Math.PI).toFixed(1);

                        this.renderMath(`
                            <div style="font-family: 'Times New Roman', serif;">
                            <strong>Enunciado:</strong><br>
                            Dados $u = \\langle ${this.v1.x}, ${this.v1.y} \\rangle$ y $v = \\langle ${this.v2.x}, ${this.v2.y} \\rangle$, hallar el producto punto $u \\cdot v$.<br><br>
                            
                            <strong>Solución:</strong><br>
                            Sumar el producto de componentes homólogos:<br>
                            $u \\cdot v = (u_1v_1) + (u_2v_2)$<br>
                            $u \\cdot v = (${this.v1.x})(${this.v2.x}) + (${this.v1.y})(${this.v2.y})$<br>
                            $u \\cdot v = ${this.v1.x * this.v2.x} + ${this.v1.y * this.v2.y}$<br>
                            $u \\cdot v = ${dot}$ <span style="color:#ffffff">■</span><br><br>
                            <em>Ángulo entre vectores:</em> $\\theta \\approx ${angleDeg}^\\circ$
                            </div>
                        `);
                    }

                    if (this.showBasis) {
                        this.viz2d.drawCanonicalBasis();
                        // Add basis to legend if visible
                        // We will append to innerHTML later if needed, but for now basis is self-explanatory
                    }

                    if (this.operation !== 'scale' && this.operation !== 'dot') {
                        legend.innerHTML = `
                            <div class="legend-item"><div class="color-dot" style="background:#00f2ff"></div> u</div>
                            <div class="legend-item"><div class="color-dot" style="background:#bd00ff"></div> ${this.operation === 'sub' ? '-v (en u)' : 'v (en u)'}</div>
                            <div class="legend-item"><div class="color-dot" style="background:${this.operation === 'sub' ? '#ff0055' : '#00ff9d'}"></div> ${resLabel}</div>
                        `;
                    } else if (this.operation === 'dot') {
                        legend.innerHTML = `
                            <div class="legend-item"><div class="color-dot" style="background:#00f2ff"></div> u</div>
                            <div class="legend-item"><div class="color-dot" style="background:#bd00ff"></div> v</div>
                        `;
                    }
                }
                break;
            case 'unit-2d': // Example 5
                titleEl.textContent = 'Hallar un Vector Unitario';
                // Initialize zoom if not set
                if (!this.zoomLevel) this.zoomLevel = 150;
                this.viz2d.setScale(this.zoomLevel); // Apply current zoom

                this.renderInputs(['v1', 'axes_toggle', 'zoom_slider']);
                this.updateView = () => {
                    this.viz2d.clear();
                    this.viz2d.setScale(this.zoomLevel); // Ensure zoom is applied on update

                    // Draw Unit Circle
                    this.viz2d.drawCircle(1, '#ffffff'); // White dashed circle

                    const mag = Math.sqrt(this.v1.x ** 2 + this.v1.y ** 2);
                    // Avoid division by zero
                    const unit = mag === 0 ? { x: 0, y: 0 } : { x: this.v1.x / mag, y: this.v1.y / mag };
                    const angleRad = Math.atan2(this.v1.y, this.v1.x);
                    const angleDeg = (angleRad * 180 / Math.PI).toFixed(1);

                    this.viz2d.drawVector(this.v1, '#00f2ff', 'v');
                    if (mag !== 0) {
                        this.viz2d.drawVector(unit, '#ff0055', 'u'); // Show unit vector
                        this.viz2d.drawAngle(this.v1, '#ffaa00');
                    }

                    this.renderMath(`
                       <div style="font-family: 'Times New Roman', serif;">
                       <strong>Enunciado:</strong><br>
                       Hallar un vector unitario $u$ en la dirección de $v = \\langle ${this.v1.x}, ${this.v1.y} \\rangle$.<br><br>
                       
                       <strong>Visualización (Zoom 150%):</strong><br>
                       El círculo punteado es el <em>Círculo Unitario</em> ($r=1$).<br>
                       El vector rojo $u$ termina en el círculo.<br>
                       <strong>Ángulo $\\theta$:</strong> ${angleDeg}° (Dirección conservada)<br><br>
                       El vector unitario $u$ (rojo) debe terminar exactamente sobre este círculo.<br><br>

                       <strong>Solución:</strong><br>
                       1. Calcular magnitud $\\|v\\|$:<br>
                       $\\|v\\| = \\sqrt{(${this.v1.x})^2 + (${this.v1.y})^2} = ${mag.toFixed(4)}$<br><br>
                       
                       2. Calcular vector unitario $u = \\frac{1}{\\|v\\|} v$:<br>
                       $u = \\langle \\frac{${this.v1.x}}{${mag.toFixed(4)}}, \\frac{${this.v1.y}}{${mag.toFixed(4)}} \\rangle$<br>
                       $u \\approx \\langle ${unit.x.toFixed(4)}, ${unit.y.toFixed(4)} \\rangle$ <span style="color:#ff0055">■</span><br><br>
                       
                       <strong>Verificación:</strong><br>
                       $\\|u\\| = \\sqrt{(${unit.x.toFixed(4)})^2 + (${unit.y.toFixed(4)})^2} \\approx 1$<br>
                       (El vector rojo toca el círculo unitario)
                       </div>
                   `);
                }
                break;
            case 'linear-comb': // Example 6
                titleEl.textContent = 'Combinación Lineal';
                // Given Points P and Q
                this.renderInputs(['points_pq', 'axes_toggle']);

                this.updateView = () => {
                    this.viz2d.clear();
                    // Vector v = PQ = Q - P
                    const v = {
                        x: this.p2.x - this.p1.x,
                        y: this.p2.y - this.p1.y,
                        startX: this.p1.x, // Draw from P
                        startY: this.p1.y
                    };

                    // Draw vector
                    this.viz2d.drawVector(v, '#00f2ff', 'v');

                    // Draw components (optional visual aid)
                    // Draw i component (Horizontal from P)
                    // Label '3i' slightly BELOW horizontal component. Canvas Y increases down, so +25 is below.
                    this.viz2d.drawVector(
                        { x: v.x, y: 0, startX: v.startX, startY: v.startY },
                        '#ffaa00',
                        `${v.x}i`,
                        { labelOffset: { x: -10, y: 25 } } // x:-10 to move back slightly, y:25 to move down
                    );

                    // Draw j component (Vertical from head of i)
                    // Label '2j' slightly RIGHT of vertical component. Canvas X increases right, so +15 is right.
                    this.viz2d.drawVector(
                        { x: 0, y: v.y, startX: v.startX + v.x, startY: v.startY },
                        '#00aaff',
                        `${v.y}j`,
                        { labelOffset: { x: 15, y: 5 } } // x:15 right, y:5 centered vertically?
                    );

                    this.renderMath(`
                        <div style="font-family: 'Times New Roman', serif;">
                        <strong>Enunciado:</strong><br>
                        Sea $v$ el vector con punto inicial $P = (${this.p1.x}, ${this.p1.y})$ y punto final $Q = (${this.p2.x}, ${this.p2.y})$.<br>
                        Escribir $v$ como combinación lineal de los vectores canónicos $\\mathbf{i}$ y $\\mathbf{j}$.<br><br>
                        
                        <strong>Solución:</strong><br>
                        1. Calcular componentes $\\langle v_1, v_2 \\rangle$:<br>
                        $v_1 = x_2 - x_1 = ${this.p2.x} - ${this.p1.x} = ${v.x}$<br>
                        $v_2 = y_2 - y_1 = ${this.p2.y} - ${this.p1.y} = ${v.y}$<br>
                        $v = \\langle ${v.x}, ${v.y} \\rangle$<br><br>
                        
                        2. Escribir como combinación lineal:<br>
                        $v = v_1 \\mathbf{i} + v_2 \\mathbf{j}$<br>
                        $v = ${v.x}\\mathbf{i} ${v.y >= 0 ? '+' : ''} ${v.y}\\mathbf{j}$ <span style="color:#00f2ff">■</span>
                        </div>
                    `);
                }
                break;
            case 'tangent-normal': // Custom Curve View
                titleEl.textContent = 'Vector Unitario Tangente y Normal';

                // State for this view
                if (!this.curveState) {
                    this.curveState = {
                        funcStr: 'Math.pow(x, 2)',
                        x0: 1.0,
                        showCurve: true,
                        showTangent: true,
                        showNormal: true,
                        showVectors: true
                    };
                }

                // Custom Inputs for Function View
                // Match ranges to the curve/slider magnitude
                this.renderInputs(['view_config', 'curve_inputs', 'axes_toggle']);

                this.updateView = () => {
                    this.viz2d.clear();

                    // Parse Function
                    let userFunc;
                    try {
                        // Pre-process string to handle 'x^2' syntax
                        let safeFuncStr = (this.curveState.funcStr || 'Math.pow(x, 2)').replace(/\^/g, '**');

                        // Create function from string. Safe for local app.
                        userFunc = new Function('x', `try { return ${safeFuncStr}; } catch(e) { return NaN; }`);
                    } catch (e) {
                        return; // Invalid syntax
                    }

                    // Numeric Derivative: Central Difference
                    const getDerivative = (f, x) => {
                        const h = 0.0001;
                        return (f(x + h) - f(x - h)) / (2 * h);
                    };

                    const x0 = this.curveState.x0;
                    let y0, m;
                    try {
                        y0 = userFunc(x0);
                        m = getDerivative(userFunc, x0);
                    } catch (e) {
                        y0 = NaN; m = NaN;
                    }

                    if (isNaN(y0) || !isFinite(y0)) return; // Don't draw if invalid

                    const P = { x: x0, y: y0 };

                    // 1. Draw Curve
                    if (this.curveState.showCurve) {
                        this.viz2d.drawCurve(userFunc, '#ffffff', 2);
                    }

                    // 2. Determine Points for Lines & Vectors
                    // We use the state values if set, otherwise default to "Ideal" positions
                    // Ideal Tangent Point Q (at x0 + 1)
                    const idealQ = { x: x0 + 1, y: y0 + m };

                    // Ideal Normal Point R
                    let idealR;
                    if (Math.abs(m) < 0.0001) {
                        idealR = { x: x0, y: y0 + 1 };
                    } else {
                        const mNorm = -1 / m;
                        // Use a smaller step for normal to look good? Say dy=1
                        // slope = dy/dx. if slope large, dx small.
                        // Let's just use delta x = 1 again if slope is reasonable, 
                        // or normalize to length 1.
                        // Ideally R should be P + NormalVector.
                        const normFlip = this.curveState.flipNormal ? -1 : 1;
                        const vNIdeal = { x: -m * normFlip, y: 1 * normFlip };
                        idealR = { x: x0 + vNIdeal.x, y: y0 + vNIdeal.y };
                    }

                    // Update state P automatically. Q and R only if "Auto-track" or if undefined.
                    // Actually, to simulate "user inputs point", we should define them based on inputs.
                    // But if P changes, Q and R *must* move if they are to stay relevant.
                    // Let's adopt this policy:
                    // 1. Calculate P, m.
                    // 2. If user hasn't explicitly edited Q/R *for this P*, we auto-set them.
                    //    BUT tracking "dirty" state is complex.
                    //    Simplification: Just overwrite Q and R inputs with Ideal values WHENEVER x0 changes (detected by diff?).
                    //    Better: Just Calculate Ideal Q/R constantly, BUT allow user to override via inputs inputs?
                    //    Actually, let's read the inputs. If they are NaN or we just loaded, set ideal.

                    // Simple approach: Always use inputs. But provide "Set to Default" button?
                    // Or auto-update inputs when x0 changes? 
                    // No, `renderInput` is static.
                    // Let's update the DOM inputs values inside updateView? 
                    // No, that interferes with typing.

                    // compromise:
                    // We calculate ideal Q and R.
                    // We use them for drawing.
                    // We DISPLAY them in inputs. 
                    // Use Read-Only inputs? "the user can include...". 
                    // It says "el usuario puede incluir".
                    // Let's simply ADD mutable inputs.
                    // And auto-update them when `x0` slider moves.

                    if (!this.curveState.Q) this.curveState.Q = idealQ;
                    if (!this.curveState.R) this.curveState.R = idealR;

                    // If x0 changed since last frame? Store old x0.
                    if (this.curveState.lastX0 !== x0 || this.curveState.lastFunc !== this.curveState.funcStr) {
                        this.curveState.Q = idealQ;
                        this.curveState.R = idealR;
                        this.curveState.lastX0 = x0;
                        this.curveState.lastFunc = this.curveState.funcStr;
                        // Force update DOM if exists
                        const qxEl = document.getElementById('qx');
                        if (qxEl) {
                            document.getElementById('qx').value = idealQ.x.toFixed(2);
                            document.getElementById('qy').value = idealQ.y.toFixed(2);
                            document.getElementById('rx').value = idealR.x.toFixed(2);
                            document.getElementById('ry').value = idealR.y.toFixed(2);
                        }
                    } else {
                        // Read current inputs if they exist, might be edited
                        // Actually reading is done in updateStateFromInputs.
                        // So we rely on curveState.Q being current.
                    }

                    const Q = this.curveState.Q;
                    const R = this.curveState.R;

                    // 3. Draw Lines (Infinite lines through P-Q and P-R)
                    if (this.curveState.showTangent) {
                        this.viz2d.drawLineThrough(P, Q, '#ffaa00', true);
                    }
                    if (this.curveState.showNormal) {
                        this.viz2d.drawLineThrough(P, R, '#00aaff', true);
                    }

                    // 4. Draw Point P
                    this.viz2d.drawPoint(P, '#ffffff', 'P');

                    // 5. Vectors
                    // Tangent Vector vT = Q - P
                    const vT = { x: Q.x - P.x, y: Q.y - P.y };
                    const magT = Math.hypot(vT.x, vT.y);
                    const uT = magT === 0 ? { x: 0, y: 0 } : { x: vT.x / magT, y: vT.y / magT };

                    // Normal Vector vN = R - P
                    const vN = { x: R.x - P.x, y: R.y - P.y };
                    const magN = Math.hypot(vN.x, vN.y);
                    const uN = magN === 0 ? { x: 0, y: 0 } : { x: vN.x / magN, y: vN.y / magN };

                    if (this.curveState.showVectors) {
                        // Draw Defining Vectors (Head-Tail) - The "Director" vectors P->Q
                        this.viz2d.drawVector({ ...vT, startX: P.x, startY: P.y }, '#ffaa00', 'vT', { width: 1, dashed: false });
                        this.viz2d.drawVector({ ...vN, startX: P.x, startY: P.y }, '#00aaff', 'vN', { width: 1, dashed: false });

                        // Draw Unit Vectors (Thicker)
                        this.viz2d.drawVector({ ...uT, startX: P.x, startY: P.y }, '#ffaa00', 'T', { width: 4 });
                        this.viz2d.drawVector({ ...uN, startX: P.x, startY: P.y }, '#00aaff', 'N', { width: 4 });

                        // Draw Points Q and R
                        this.viz2d.drawPoint(Q, '#ffaa00', 'Q');
                        this.viz2d.drawPoint(R, '#00aaff', 'R');
                    }

                    this.renderMath(`
                        <div style="font-family: 'Times New Roman', serif;">
                        <strong>Función y Puntos:</strong><br>
                        $P (x_0) = (${P.x}, ${P.y.toFixed(2)})$<br>
                        $Q$ (en Tangente) $= (${Q.x.toFixed(2)}, ${Q.y.toFixed(2)})$<br>
                        $R$ (en Normal) $= (${R.x.toFixed(2)}, ${R.y.toFixed(2)})$<br><br>
                        
                        <strong>Construcción de Vectores (Cabeza - Cola):</strong><br>
                        1. <strong>Vector Tangente ($v_T$):</strong> de $P$ a $Q$.<br>
                        $v_T = Q - P = \\langle ${(Q.x - P.x).toFixed(2)}, ${(Q.y - P.y).toFixed(2)} \\rangle$<br>
                        Unitario $T = \\frac{v_T}{\\|v_T\\|} = \\langle ${uT.x.toFixed(3)}, ${uT.y.toFixed(3)} \\rangle$<br><br>
                        
                        2. <strong>Vector Normal ($v_N$):</strong> de $P$ a $R$.<br>
                        $v_N = R - P = \\langle ${(R.x - P.x).toFixed(2)}, ${(R.y - P.y).toFixed(2)} \\rangle$<br>
                        Unitario $N = \\frac{v_N}{\\|v_N\\|} = \\langle ${uN.x.toFixed(3)}, ${uN.y.toFixed(3)} \\rangle$
                        </div>
                    `);
                }
                break;
            case 'planes-points':
                titleEl.textContent = 'Planos y Puntos en R3';
                this.renderInputs(['planes_ui', 'axes_toggle']);
                this.updateView = () => {
                    this.viz3d.clear();

                    if (this.planesState.mode === 'planes') {
                        // Draw Planes
                        if (this.planesState.showPlaneX) this.viz3d.drawPlane('x', this.planesState.valX, 0xff0000);
                        if (this.planesState.showPlaneY) this.viz3d.drawPlane('y', this.planesState.valY, 0x00ff00);
                        if (this.planesState.showPlaneZ) this.viz3d.drawPlane('z', this.planesState.valZ, 0x0000ff);

                        // Draw Box defined by the intersection of the 3 planes (or current values)
                        if (this.planesState.showBox) {
                            const intersection = { x: this.planesState.valX, y: this.planesState.valY, z: this.planesState.valZ };
                            this.viz3d.drawBox(intersection, 0xffffff, 0.5);
                        }

                        this.renderMath(`
                            <strong>Planos Paralelos:</strong><br>
                            ${this.planesState.showPlaneX ? `<span style="color:#ff5555">Plano $x = ${this.planesState.valX}$</span> (Paralelo a YZ)<br>` : ''}
                            ${this.planesState.showPlaneY ? `<span style="color:#55ff55">Plano $y = ${this.planesState.valY}$</span> (Paralelo a XZ)<br>` : ''}
                            ${this.planesState.showPlaneZ ? `<span style="color:#5555ff">Plano $z = ${this.planesState.valZ}$</span> (Paralelo a XY)<br>` : ''}
                            <br><em>Activa las casillas para visualizar.</em>
                        `);
                    } else {
                        // Draw Points
                        this.planesState.points.forEach(p => {
                            if (this.planesState.showProjections) this.viz3d.drawPoint(p, 0xffaa00);
                            else this.viz3d.drawVector(p, 0xffaa00);

                            if (this.planesState.showPointsBox) {
                                this.viz3d.drawBox(p, 0xffffff, 0.5);
                            }
                        });

                        const pointsMath = this.planesState.points.map((p, i) =>
                            `$P_${i + 1} = (${p.x}, ${p.y}, ${p.z})$`
                        ).join('<br>');

                        this.renderMath(`
                            <strong>Puntos en el Espacio:</strong><br>
                            ${pointsMath}<br><br>
                            Las líneas punteadas muestran las proyecciones sobre los planos coordenados.
                        `);
                    }
                }
                break;

            case 'distance-points':
                titleEl.textContent = 'Distancia entre dos Puntos';
                // Initialize Dimension for this view if not set, default to 3D as it's in 3D section
                if (!this.dimension) this.dimension = '3D';

                const distInputs = ['dim_toggle', 'points_pq', 'axes_toggle'];

                // Configure Canvas
                if (this.dimension === '3D') {
                    canvas2d.classList.add('hidden');
                    canvas3d.classList.remove('hidden');
                    if (!this.viz3d) this.viz3d = new Viz3D('canvas-container-3d');
                    this.currentMode = '3D';
                } else {
                    canvas3d.classList.add('hidden');
                    canvas2d.classList.remove('hidden');
                    if (this.currentMode !== '2D') {
                        this.viz2d.resize(); // Ensure resize if coming from 3D
                    }
                    this.currentMode = '2D';
                }

                this.renderInputs(distInputs);

                this.updateView = () => {
                    // P1 and P2 are stored in this.p1 and this.p2 (reusing PQ inputs)
                    // In 2D mode, z is ignored or 0. In 3D mode, z is used.

                    const p1 = { ...this.p1, z: this.dimension === '3D' ? (this.p1.z || 0) : 0 };
                    const p2 = { ...this.p2, z: this.dimension === '3D' ? (this.p2.z || 0) : 0 };

                    const dx = p2.x - p1.x;
                    const dy = p2.y - p1.y;
                    const dz = p2.z - p1.z;

                    const distSq = dx * dx + dy * dy + dz * dz;
                    const dist = Math.sqrt(distSq);

                    if (this.dimension === '3D') {
                        this.viz3d.clear();
                        this.viz3d.drawPoint(p1, 0xffaa00, 'P1');
                        this.viz3d.drawPoint(p2, 0x00aaff, 'P2');

                        // Draw Line Segment
                        // We can use drawVector but it draws an arrow. 
                        // Let's use drawLine (we don't have explicit drawLine in Viz3D yet, but we can reuse drawVector with specific styling or add a method)
                        // Viz3D.drawVector draws an arrow. 
                        // Let's us drawVector from P1 to P2 for now, acts as displacement vector.
                        const v = { x: p2.x, y: p2.y, z: p2.z, startX: p1.x, startY: p1.y, startZ: p1.z };
                        this.viz3d.drawVector(v, 0xffffff); // White line

                        // Draw Box to show components?
                        // A box from P1 to P2
                        // We can abuse drawBox: it draws from Origin to V. 
                        // We need from P1 to P2. 
                        // Viz3D.drawBox implementation: starts at 0,0,0.
                        // We might need to modify Viz3D to support start point for box or just implement wireframe here using raw Three.js? 
                        // Or just show projections.
                        // Let's show projections for points.
                        this.viz3d.drawPoint(p1, 0xffaa00);
                        this.viz3d.drawPoint(p2, 0x00aaff);

                        this.renderMath(`
                            <strong>Distancia en 3D:</strong><br>
                            $d(P_1, P_2) = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2 + (z_2 - z_1)^2}$<br>
                            $d = \\sqrt{(${p2.x} - ${p1.x})^2 + (${p2.y} - ${p1.y})^2 + (${p2.z} - ${p1.z})^2}$<br>
                            $d = \\sqrt{(${dx})^2 + (${dy})^2 + (${dz})^2}$<br>
                            $d = \\sqrt{${(dx * dx).toFixed(2)} + ${(dy * dy).toFixed(2)} + ${(dz * dz).toFixed(2)}}$<br>
                            $d = \\sqrt{${distSq.toFixed(2)}} \\approx \\mathbf{${dist.toFixed(4)}}$
                        `);
                    } else {
                        // 2D
                        this.viz2d.clear();
                        this.viz2d.drawPoint(p1, '#ffaa00', 'P1');
                        this.viz2d.drawPoint(p2, '#00aaff', 'P2');

                        // Draw Line
                        this.viz2d.drawVector({ x: dx, y: dy, startX: p1.x, startY: p1.y }, '#ffffff', 'd', { width: 2, dashed: true });

                        // Draw Triangle Legs (Components)
                        // Horizontal leg from P1
                        this.viz2d.drawVector({ x: dx, y: 0, startX: p1.x, startY: p1.y }, '#444', `Δx=${dx.toFixed(2)}`, { width: 1, dashed: true, labelOffset: { x: -10, y: 20 } });
                        // Vertical leg from corner
                        this.viz2d.drawVector({ x: 0, y: dy, startX: p1.x + dx, startY: p1.y }, '#444', `Δy=${dy.toFixed(2)}`, { width: 1, dashed: true, labelOffset: { x: 10, y: 0 } });

                        this.renderMath(`
                            <strong>Distancia en 2D:</strong><br>
                            $d(P_1, P_2) = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$<br>
                            $d = \\sqrt{(${p2.x} - ${p1.x})^2 + (${p2.y} - ${p1.y})^2}$<br>
                            $d = \\sqrt{(${dx})^2 + (${dy})^2}$<br>
                            $d = \\sqrt{${(dx * dx).toFixed(2)} + ${(dy * dy).toFixed(2)}}$<br>
                            $d = \\sqrt{${distSq.toFixed(2)}} \\approx \\mathbf{${dist.toFixed(4)}}$
                        `);
                    }
                }
                break;
            case 'intro-3d':
                titleEl.textContent = 'Coordenadas en el Espacio (3D)';
                this.renderInputs(['v1_3d', 'box_toggle', 'axes_toggle']);
                this.updateView = () => {
                    this.viz3d.clear();
                    this.viz3d.drawVector(this.v1, 0x00f2ff, 'v');
                    if (this.showBox) this.viz3d.drawBox(this.v1, 0xffffff, this.boxIntensity);

                    this.renderMath(`
                        <strong>Vector v:</strong><br>
                        Componentes: $\\langle ${this.v1.x}, ${this.v1.y}, ${this.v1.z} \\rangle$<br>
                        Magnitud: $\\sqrt{(${this.v1.x})^2 + (${this.v1.y})^2 + (${this.v1.z})^2} = ${Math.sqrt(this.v1.x ** 2 + this.v1.y ** 2 + this.v1.z ** 2).toFixed(2)}$
                    `);
                }
                break;
            case 'ops-3d':
                titleEl.textContent = 'Operaciones en 3D';
                this.renderInputs(['v1_3d', 'v2_3d', 'op', 'box_toggle', 'axes_toggle', 'basis_toggle']);
                this.updateView = () => {
                    this.viz3d.clear();
                    this.viz3d.drawVector(this.v1, 0x00f2ff);
                    this.viz3d.drawVector(this.v2, 0xbd00ff);
                    if (this.showBox) {
                        this.viz3d.drawBox(this.v1, 0xffffff, this.boxIntensity);
                        this.viz3d.drawBox(this.v2, 0xffffff, this.boxIntensity);
                    }
                    if (this.showBasis) {
                        this.viz3d.drawCanonicalBasis();
                    }

                    let result, opSymbol;
                    if (this.operation === 'add') {
                        result = { x: this.v1.x + this.v2.x, y: this.v1.y + this.v2.y, z: this.v1.z + this.v2.z };
                        this.viz3d.drawVector(result, 0x00ff9d);
                        if (this.showBox) this.viz3d.drawBox(result, 0xffffff, this.boxIntensity);
                        opSymbol = '+';
                    } else {
                        result = { x: this.v1.x - this.v2.x, y: this.v1.y - this.v2.y, z: this.v1.z - this.v2.z };
                        this.viz3d.drawVector(result, 0xff0055);
                        if (this.showBox) this.viz3d.drawBox(result, 0xffffff, this.boxIntensity);
                        opSymbol = '-';
                    }

                    this.renderMath(`
                        <div style="font-family: 'Times New Roman', serif;">
                        <strong>Enunciado:</strong><br>
                        Dados $u = \\langle ${this.v1.x}, ${this.v1.y}, ${this.v1.z} \\rangle$ y $v = \\langle ${this.v2.x}, ${this.v2.y}, ${this.v2.z} \\rangle$, hallar $u ${opSymbol} v$.<br><br>
                        
                        <strong>Solución:</strong><br>
                        $u ${opSymbol} v = \\langle ${this.v1.x} ${opSymbol} ${this.v2.x}, ${this.v1.y} ${opSymbol} ${this.v2.y}, ${this.v1.z} ${opSymbol} ${this.v2.z} \\rangle$<br>
                        $u ${opSymbol} v = \\langle ${result.x}, ${result.y}, ${result.z} \\rangle$ <span style="color:${this.operation === 'add' ? '#00ff9d' : '#ff0055'}">■</span>
                        </div>
                    `);
                }
                break;

            case 'angle-vectors':
                titleEl.textContent = 'Ángulo entre Vectores';

                // Inputs depend on dimension
                const angleInputs = ['dim_toggle'];
                if (this.dimension === '3D') {
                    angleInputs.push('v1_3d', 'v2_3d', 'box_toggle', 'axes_toggle');
                    canvas2d.classList.add('hidden');
                    canvas3d.classList.remove('hidden');
                    this.currentMode = '3D';
                    if (!this.viz3d) this.viz3d = new Viz3D('canvas-container-3d');
                } else {
                    angleInputs.push('v1', 'v2', 'axes_toggle');
                    canvas3d.classList.add('hidden');
                    canvas2d.classList.remove('hidden');
                    this.currentMode = '2D';
                    if (this.currentMode !== '2D') {
                        this.viz2d.resize();
                    }
                }

                this.renderInputs(angleInputs);

                this.updateView = () => {
                    let dot, mag1, mag2, angleDeg, angleRad;
                    const u = this.dimension === '3D' ? this.v1 : { ...this.v1, z: 0 };
                    const v = this.dimension === '3D' ? this.v2 : { ...this.v2, z: 0 };

                    // Dot Product
                    dot = (u.x * v.x) + (u.y * v.y) + (u.z || 0) * (v.z || 0);

                    // Magnitudes
                    mag1 = Math.sqrt(u.x ** 2 + u.y ** 2 + (u.z || 0) ** 2);
                    mag2 = Math.sqrt(v.x ** 2 + v.y ** 2 + (v.z || 0) ** 2);

                    // Angle
                    const cosAlpha = (mag1 * mag2) === 0 ? 0 : dot / (mag1 * mag2);
                    angleRad = Math.acos(Math.min(Math.max(cosAlpha, -1), 1));
                    angleDeg = (angleRad * 180 / Math.PI).toFixed(2);

                    if (this.dimension === '3D') {
                        this.viz3d.clear();
                        this.viz3d.drawVector(u, 0x00f2ff, 'u');
                        this.viz3d.drawVector(v, 0xbd00ff, 'v');
                        this.viz3d.drawAngle(u, v, 0xffff00, 2);
                        if (this.showBox) {
                            this.viz3d.drawBox(u, 0xffffff, this.boxIntensity);
                            this.viz3d.drawBox(v, 0xffffff, this.boxIntensity);
                        }
                    } else {
                        this.viz2d.clear();
                        this.viz2d.drawVector(u, '#00f2ff', 'u');
                        this.viz2d.drawVector(v, '#bd00ff', 'v');

                        // Use new method to draw angle between vectors
                        if (mag1 > 0 && mag2 > 0) {
                            this.viz2d.drawAngleBetween(u, v, '#ffff00');
                        }
                    }

                    this.renderMath(`
                        <div style="font-family: 'Times New Roman', serif;">
                        <strong>Cálculo del Ángulo $\\theta$:</strong><br>
                         Fórmula: $\\cos \\theta = \\frac{u \\cdot v}{\\|u\\| \\|v\\|}$<br><br>
                         
                         1. <strong>Producto Punto ($u \\cdot v$):</strong><br>
                         $(${u.x})(${v.x}) + (${u.y})(${v.y}) ${this.dimension === '3D' ? `+ (${u.z})(${v.z})` : ''} = ${dot}$<br><br>
                         
                         2. <strong>Magnitudes:</strong><br>
                         $\\|u\\| = \\sqrt{${u.x}^2 + ${u.y}^2 ${this.dimension === '3D' ? `+ ${u.z}^2` : ''}} = ${mag1.toFixed(2)}$<br>
                         $\\|v\\| = \\sqrt{${v.x}^2 + ${v.y}^2 ${this.dimension === '3D' ? `+ ${v.z}^2` : ''}} = ${mag2.toFixed(2)}$<br><br>
                         
                         3. <strong>Despeje:</strong><br>
                         $\\cos \\theta = \\frac{${dot}}{(${mag1.toFixed(2)})(${mag2.toFixed(2)})} = ${(dot / (mag1 * mag2)).toFixed(4)}$<br>
                         $\\theta = \\arccos(${(dot / (mag1 * mag2)).toFixed(4)}) \\approx \\mathbf{${angleDeg}^\\circ}$
                        </div>
                   `);
                }
                break;

            case 'line-equations':
                titleEl.textContent = 'Ecuación de la Recta';

                // Inputs: Dimension, Point P0 (use points_pq but treated as P0), Vector v (use v1)
                // Actually, let's use v1 as v, and use points_pq (P) as P0.

                const lineInputs = ['dim_toggle'];

                if (this.dimension === '3D') {
                    lineInputs.push('points_pq', 'v1_3d', 'box_toggle', 'axes_toggle');
                    canvas2d.classList.add('hidden');
                    canvas3d.classList.remove('hidden');
                    this.currentMode = '3D';
                    if (!this.viz3d) this.viz3d = new Viz3D('canvas-container-3d');
                } else {
                    lineInputs.push('points_pq', 'v1', 'axes_toggle');
                    canvas3d.classList.add('hidden');
                    canvas2d.classList.remove('hidden');
                    this.currentMode = '2D';
                    if (this.currentMode !== '2D') {
                        this.viz2d.resize();
                    }
                }

                this.renderInputs(lineInputs);

                // Custom label update for this view
                setTimeout(() => {
                    const pLabel = document.querySelector('label[for="pt-x-0"]'); // Px
                    if (pLabel) pLabel.parentElement.previousElementSibling.textContent = "Punto P0:";

                    const vLabel = document.querySelector('label[for="vx"]');
                    if (vLabel) vLabel.parentElement.parentElement.previousElementSibling.textContent = "Vector Director v:";
                }, 0);

                this.updateView = () => {
                    // P0
                    const p0 = this.p1 || { x: 0, y: 0, z: 0 };
                    // Vector v
                    const v = this.dimension === '3D' ? this.v1 : { ...this.v1, z: 0 };

                    const pEnd = { x: p0.x + v.x, y: p0.y + v.y, z: p0.z + v.z };

                    // Visualization
                    if (this.dimension === '3D') {
                        this.viz3d.clear();
                        this.viz3d.drawPoint(p0, 0xff00ff, 'P0');
                        this.viz3d.drawVector({ x: v.x, y: v.y, z: v.z, startX: p0.x, startY: p0.y, startZ: p0.z }, 0x00f2ff, 'v');

                        // Position Vectors (Coordinated Vectors)
                        this.viz3d.drawVector({ x: p0.x, y: p0.y, z: p0.z }, 0x55ff55, 'P0 (pos)'); // Green for P0 pos
                        this.viz3d.drawVector({ x: pEnd.x, y: pEnd.y, z: pEnd.z }, 0xffaa00, 'Pend'); // Orange for End pos

                        // Draw Infinite Line
                        this.viz3d.drawLineThrough(p0, pEnd, 0xffffff, 0.5);

                        if (this.showBox) {
                            this.viz3d.drawBox(p0, 0xff00ff, this.boxIntensity);
                            // Also box for pEnd?
                            this.viz3d.drawBox(pEnd, 0xffaa00, this.boxIntensity);
                        }
                    } else {
                        this.viz2d.clear();
                        this.viz2d.drawPoint(p0, '#bd00ff', 'P0');
                        this.viz2d.drawVector({ x: v.x, y: v.y, startX: p0.x, startY: p0.y }, '#00f2ff', 'v');

                        // Position Vectors
                        this.viz2d.drawVector({ x: p0.x, y: p0.y }, '#55ff55', 'P0(pos)', { dashed: true });
                        this.viz2d.drawVector({ x: pEnd.x, y: pEnd.y }, '#ffaa00', 'Pend', { dashed: true });

                        // Infinite line
                        this.viz2d.drawLineThrough(p0, pEnd, '#ffffff', true); // dashed
                    }

                    // Math
                    // Vector Eq: r = P0 + tv
                    const vecEq = `r = \\langle ${p0.x}, ${p0.y}${this.dimension === '3D' ? `, ${p0.z}` : ''} \\rangle + t \\langle ${v.x}, ${v.y}${this.dimension === '3D' ? `, ${v.z}` : ''} \\rangle`;

                    // Parametric:
                    let paramEq = `\\begin{cases} x = ${p0.x} + (${v.x})t \\\\ y = ${p0.y} + (${v.y})t ${this.dimension === '3D' ? `\\\\ z = ${p0.z} + (${v.z})t` : ''} \\end{cases}`;

                    // Symmetric: (x-x0)/a = (y-y0)/b = (z-z0)/c
                    // Handle division by zero
                    let symEqParts = [];
                    // x
                    if (Math.abs(v.x) > 0.001) symEqParts.push(`\\frac{x - ${p0.x}}{${v.x}}`);
                    else symEqParts.push(`x = ${p0.x}`);

                    // y
                    if (Math.abs(v.y) > 0.001) symEqParts.push(`\\frac{y - ${p0.y}}{${v.y}}`);
                    else symEqParts.push(`y = ${p0.y}`);

                    // z (3D only)
                    if (this.dimension === '3D') {
                        if (Math.abs(v.z) > 0.001) symEqParts.push(`\\frac{z - ${p0.z}}{${v.z}}`);
                        else symEqParts.push(`z = ${p0.z}`);
                    }

                    // Group symmetric parts
                    // If components are 0, they are separated.
                    // e.g. x=1, (y-2)/3 = (z-4)/5
                    const fractureParts = symEqParts.filter(p => p.includes('frac'));
                    const constParts = symEqParts.filter(p => !p.includes('frac'));

                    let symEq = "";
                    if (fractureParts.length > 0) symEq += fractureParts.join(' = ');
                    if (constParts.length > 0) {
                        if (symEq.length > 0) symEq += ", \\quad ";
                        symEq += constParts.join(', \\quad ');
                    }

                    this.renderMath(`
                        <div style="font-family: 'Times New Roman', serif;">
                        <strong>Ecuaciones de la Recta:</strong><br>
                        Dado $P_0(${p0.x}, ${p0.y}${this.dimension === '3D' ? `, ${p0.z}` : ''})$ y $v=\\langle ${v.x}, ${v.y}${this.dimension === '3D' ? `, ${v.z}` : ''} \\rangle$<br><br>
                        
                        1. <strong>Ecuación Vectorial:</strong> $r = r_0 + tv$<br>
                        $${vecEq}$<br><br>
                        
                        2. <strong>Ecuaciones Paramétricas:</strong><br>
                        $${paramEq}$<br><br>
                        
                        3. <strong>Ecuaciones Simétricas:</strong><br>
                        $${symEq}$
                        </div>
                    `);
                }
                break;
            case 'plane-equations': {
                titleEl.textContent = 'Ecuación del Plano';

                this.renderInputs(['points_pqr', 'view_config']); // points_pqr has P, Q, R inputs

                // Function to update view
                this.updateView = () => {
                    // Get points
                    const P = this.p1 || { x: 0, y: 0, z: 0 };
                    const Q = this.p2 || { x: 0, y: 0, z: 0 };
                    const R = this.p3 || { x: 0, y: 0, z: 0 };

                    // 1. Calculate Vectors u = PQ, v = PR
                    const u = { x: Q.x - P.x, y: Q.y - P.y, z: Q.z - P.z };
                    const v = { x: R.x - P.x, y: R.y - P.y, z: R.z - P.z };

                    // 2. Calculate Normal n = u x v
                    const n = {
                        x: u.y * v.z - u.z * v.y,
                        y: u.z * v.x - u.x * v.z,
                        z: u.x * v.y - u.y * v.x
                    };

                    // 3. Equation Ax + By + Cz + D = 0
                    const A = n.x;
                    const B = n.y;
                    const C = n.z;
                    // D = -(Ax0 + By0 + Cz0) taking P as reference
                    const D = -(A * P.x + B * P.y + C * P.z);

                    // Visualization
                    this.viz3d.clear();
                    // Points
                    this.viz3d.drawPoint(P, 0xff00ff, 'P');
                    this.viz3d.drawPoint(Q, 0x00aaff, 'Q');
                    this.viz3d.drawPoint(R, 0xffaa00, 'R');

                    // Position Vectors
                    this.viz3d.drawVector({ x: P.x, y: P.y, z: P.z }, 0x550055, '', { opacity: 0.5 });
                    this.viz3d.drawVector({ x: Q.x, y: Q.y, z: Q.z }, 0x005555, '', { opacity: 0.5 });
                    this.viz3d.drawVector({ x: R.x, y: R.y, z: R.z }, 0x555500, '', { opacity: 0.5 });

                    // Vectors on Plane (u, v) starting at P
                    this.viz3d.drawVector({ x: u.x, y: u.y, z: u.z, startX: P.x, startY: P.y, startZ: P.z }, 0x00ffff, 'u=PQ');
                    this.viz3d.drawVector({ x: v.x, y: v.y, z: v.z, startX: P.x, startY: P.y, startZ: P.z }, 0xffff00, 'v=PR');

                    // Normal Vector at P
                    this.viz3d.drawVector({ x: n.x, y: n.y, z: n.z, startX: P.x, startY: P.y, startZ: P.z }, 0xff0000, 'n');

                    // Plane
                    this.viz3d.drawPlaneThroughPoints(P, Q, R, 0x00aaff, 0.2);

                    if (this.showBox) {
                        this.viz3d.drawBox(P, 0xff00ff, this.boxIntensity);
                    }

                    // Formating Equations
                    const fmt = (val) => {
                        return val >= 0 ? `+ ${parseFloat(val.toFixed(2))}` : `- ${Math.abs(parseFloat(val.toFixed(2)))}`;
                    };
                    const fmtFirst = (val) => parseFloat(val.toFixed(2));

                    const cartesianEq = `${fmtFirst(A)}x ${fmt(B)}y ${fmt(C)}z ${fmt(D)} = 0`;

                    // Vector Eq: n . (r - r0) = 0
                    const vecEq = `\\langle ${A.toFixed(2)}, ${B.toFixed(2)}, ${C.toFixed(2)} \\rangle \\cdot (\\langle x,y,z \\rangle - \\langle ${P.x}, ${P.y}, ${P.z} \\rangle) = 0`;

                    const parametricEq = `\\begin{cases} x = ${P.x} + (${u.x})s + (${v.x})t \\\\ y = ${P.y} + (${u.y})s + (${v.y})t \\\\ z = ${P.z} + (${u.z})s + (${v.z})t \\end{cases}`;

                    this.renderMath(`
                         <div style="font-family: 'Times New Roman', serif;">
                            <strong>Ecuación del Plano:</strong><br>
                            Definido por tres puntos $P, Q, R$.<br>
                            $P(${P.x}, ${P.y}, ${P.z}), \\quad Q(${Q.x}, ${Q.y}, ${Q.z}), \\quad R(${R.x}, ${R.y}, ${R.z})$<br><br>
                            
                            <strong>Vectores Directores:</strong><br>
                            $u = \\vec{PQ} = \\langle ${u.x}, ${u.y}, ${u.z} \\rangle$<br>
                            $v = \\vec{PR} = \\langle ${v.x}, ${v.y}, ${v.z} \\rangle$<br><br>

                            <strong>Vector Normal ($n = u \\times v$):</strong><br>
                            $n = \\langle ${n.x}, ${n.y}, ${n.z} \\rangle$<br><br>

                            <strong>1. Ecuación Cartesiana ($Ax + By + Cz + D = 0$):</strong><br>
                            $${cartesianEq}$<br><br>

                             <strong>2. Ecuación Vectorial ($n \\cdot (r - r_0) = 0$):</strong><br>
                             $${vecEq}$<br><br>

                            <strong>3. Ecuaciones Paramétricas:</strong><br>
                            $${parametricEq}$
                        </div>
                    `);
                };
                this.handleCalcUpdate();
                break;
            }
            case 'dot-product':
                titleEl.textContent = 'Producto Escalar (Punto)';

                // Inputs depend on dimension
                const dotInputs = ['dim_toggle'];
                if (this.dimension === '3D') {
                    dotInputs.push('v1_3d', 'v2_3d', 'box_toggle', 'axes_toggle');
                    canvas2d.classList.add('hidden');
                    canvas3d.classList.remove('hidden');
                    this.currentMode = '3D';
                    if (!this.viz3d) this.viz3d = new Viz3D('canvas-container-3d');
                } else {
                    dotInputs.push('v1', 'v2', 'axes_toggle');
                    canvas3d.classList.add('hidden');
                    canvas2d.classList.remove('hidden');
                    this.currentMode = '2D';
                    // Reset scale if needed/safe? 
                    // this.viz2d.setScale(40); // Maybe keep user zoom?
                    this.viz2d.resize();
                }

                this.renderInputs(dotInputs);

                this.updateView = () => {
                    let dot, mag1, mag2, angleDeg;

                    if (this.dimension === '3D') {
                        this.viz3d.clear();
                        this.viz3d.drawVector(this.v1, 0x00f2ff);
                        this.viz3d.drawVector(this.v2, 0xbd00ff);

                        if (this.showBox) {
                            this.viz3d.drawBox(this.v1, 0xffffff, this.boxIntensity);
                            this.viz3d.drawBox(this.v2, 0xffffff, this.boxIntensity);
                        }

                        dot = (this.v1.x * this.v2.x) + (this.v1.y * this.v2.y) + (this.v1.z * this.v2.z);
                        mag1 = Math.sqrt(this.v1.x ** 2 + this.v1.y ** 2 + this.v1.z ** 2);
                        mag2 = Math.sqrt(this.v2.x ** 2 + this.v2.y ** 2 + this.v2.z ** 2);

                        this.renderMath(`
                        < strong > Producto Punto(3D) $u \\cdot v$:</strong > <br>
                            $(${this.v1.x})(${this.v2.x}) + (${this.v1.y})(${this.v2.y}) + (${this.v1.z})(${this.v2.z}) = ${dot}$<br>
                                `);

                    } else {
                        // 2D Logic
                        this.viz2d.clear();
                        this.viz2d.drawVector(this.v1, '#00f2ff', 'u');
                        this.viz2d.drawVector(this.v2, '#bd00ff', 'v');
                        if (this.showAxes) this.viz2d.drawGrid(true); // Ensure grid is drawn if toggled

                        dot = (this.v1.x * this.v2.x) + (this.v1.y * this.v2.y);
                        mag1 = Math.sqrt(this.v1.x ** 2 + this.v1.y ** 2);
                        mag2 = Math.sqrt(this.v2.x ** 2 + this.v2.y ** 2);

                        this.renderMath(`
                                <strong>Producto Punto (2D) $u \\cdot v$:</strong><br>
                                    $(${this.v1.x})(${this.v2.x}) + (${this.v1.y})(${this.v2.y}) = ${dot}$<br>
                                        `);
                    }

                    // Common Angle Calc
                    const cosAlpha = (mag1 * mag2) === 0 ? 0 : dot / (mag1 * mag2);
                    const angleRad = Math.acos(Math.min(Math.max(cosAlpha, -1), 1));
                    angleDeg = (angleRad * 180 / Math.PI).toFixed(1);

                    // Append Angle Info
                    const mathEl = document.getElementById('calc-steps');
                    mathEl.innerHTML += `Ángulo $\\theta \\approx ${angleDeg}^\\circ$`;
                    if (window.MathJax) window.MathJax.typesetPromise();
                }
                break;
            case 'cross-product':
                titleEl.textContent = 'Producto Vectorial (Cruz)';
                this.renderInputs(['v1_3d', 'v2_3d', 'box_toggle', 'axes_toggle', 'basis_toggle']);
                this.updateView = () => {
                    this.viz3d.clear();
                    this.viz3d.drawVector(this.v1, 0x00f2ff);
                    this.viz3d.drawVector(this.v2, 0xbd00ff);

                    if (this.showBox) {
                        this.viz3d.drawBox(this.v1, 0xffffff, this.boxIntensity);
                        this.viz3d.drawBox(this.v2, 0xffffff, this.boxIntensity);
                    }

                    if (this.showBasis) this.viz3d.drawCanonicalBasis();

                    const cx = (this.v1.y * this.v2.z) - (this.v1.z * this.v2.y);
                    const cy = (this.v1.z * this.v2.x) - (this.v1.x * this.v2.z);
                    const cz = (this.v1.x * this.v2.y) - (this.v1.y * this.v2.x);
                    const cross = { x: cx, y: cy, z: cz };
                    const crossColor = 0xff0055;

                    this.viz3d.drawVector(cross, crossColor);
                    if (this.showBox) this.viz3d.drawBox(cross, crossColor, this.boxIntensity);

                    this.renderMath(`
                                        <div style="font-family: 'Times New Roman', serif;">
                                            <strong>Producto Cruz $u \\times v$ (Método del Determinante):</strong><br><br>

                                                $$ u \\times v = \\begin{vmatrix} \\mathbf{i} & \\mathbf{j} & \\mathbf{k} \\\\ ${this.v1.x} & ${this.v1.y} & ${this.v1.z} \\\\ ${this.v2.x} & ${this.v2.y} & ${this.v2.z} \\end{vmatrix} $$
                                                <br>
                                                    <strong>Expansión por cofactores:</strong><br>
                                                        $= \\mathbf{i} \\begin{vmatrix} ${this.v1.y} & ${this.v1.z} \\\\ ${this.v2.y} & ${this.v2.z} \\end{vmatrix} - \\mathbf{j} \\begin{vmatrix} ${this.v1.x} & ${this.v1.z} \\\\ ${this.v2.x} & ${this.v2.z} \\end{vmatrix} + \\mathbf{k} \\begin{vmatrix} ${this.v1.x} & ${this.v1.y} \\\\ ${this.v2.x} & ${this.v2.y} \\end{vmatrix}$<br><br>

                                                            $= \\mathbf{i} [(${this.v1.y})(${this.v2.z}) - (${this.v1.z})(${this.v2.y})] - \\mathbf{j} [(${this.v1.x})(${this.v2.z}) - (${this.v1.z})(${this.v2.x})]<br>
                                                                + \\mathbf{k} [(${this.v1.x})(${this.v2.y}) - (${this.v1.y})(${this.v2.x})]$<br>
                                                                    $= \\mathbf{i} [${cx}] - \\mathbf{j} [${-cy}] + \\mathbf{k} [${cz}]$<br>
                                                                        $= \\langle ${cx}, ${cy}, ${cz} \\rangle$ <span style="color:#ff0055">■</span>
                                                                    </div>
                                                                    `);
                }
                break;
        }

        this.updateView();
        // Use proper TypesetPromise
        if (window.MathJax && window.MathJax.typesetPromise) {
            window.MathJax.typesetPromise();
        }
    }

    renderInputs(types) {
        const container = document.getElementById('dynamic-controls');
        let html = '';

        // Helper specifically for inputs to reduce repetition
        const numInput = (id, val) => `<input type="number" id="${id}" value="${val}">`;

        // NEW: Planes and Points UI
        if (types.includes('planes_ui')) {
            html += `
                <div class="input-group" style="text-align:center; padding:5px; margin-bottom:10px;">
                    <button id="mode-planes" class="btn-toggle ${this.planesState.mode === 'planes' ? 'active' : ''}" style="margin-right:5px; padding:5px 10px; border-radius:15px; border:none; cursor:pointer; background:${this.planesState.mode === 'planes' ? '#00f2ff' : '#444'}; color:${this.planesState.mode === 'planes' ? '#000' : '#fff'};">Planos Paralelos</button>
                    <button id="mode-point" class="btn-toggle ${this.planesState.mode === 'point' ? 'active' : ''}" style="padding:5px 10px; border-radius:15px; border:none; cursor:pointer; background:${this.planesState.mode === 'point' ? '#00f2ff' : '#444'}; color:${this.planesState.mode === 'point' ? '#000' : '#fff'};">Ubicar Punto</button>
                </div>
            `;

            if (this.planesState.mode === 'planes') {
                const stepBtn = (axis, dir, label) => `<button id="btn-${axis}-${dir}" class="btn-step" style="width:25px; height:25px; border-radius:4px; border:none; background:#555; color:white; cursor:pointer; margin:0 2px;">${label}</button>`;

                html += `
                                                                        <div class="input-group">
                                                                            <label>Configurar Planos</label>
                                                                            <div style="margin-bottom:10px;">
                                                                                <input type="checkbox" id="check-box-planes" ${this.planesState.showBox ? 'checked' : ''}>
                                                                                    <label for="check-box-planes">Visualizar Caja 3D</label>
                                                                            </div>
                                                                            <div style="display:flex; align-items:center; margin-bottom:5px;">
                                                                                <input type="checkbox" id="check-plane-x" ${this.planesState.showPlaneX ? 'checked' : ''}>
                                                                                    <label for="check-plane-x" style="width:50px; color:#ff5555;">Plano X</label>
                                                                                    ${stepBtn('x', 'dec', '-')}
                                                                                    <input type="number" id="val-plane-x" value="${this.planesState.valX}" step="1" style="width:50px; text-align:center;">
                                                                                        ${stepBtn('x', 'inc', '+')}
                                                                                    </div>
                                                                                    <div style="display:flex; align-items:center; margin-bottom:5px;">
                                                                                        <input type="checkbox" id="check-plane-y" ${this.planesState.showPlaneY ? 'checked' : ''}>
                                                                                            <label for="check-plane-y" style="width:50px; color:#55ff55;">Plano Y</label>
                                                                                            ${stepBtn('y', 'dec', '-')}
                                                                                            <input type="number" id="val-plane-y" value="${this.planesState.valY}" step="1" style="width:50px; text-align:center;">
                                                                                                ${stepBtn('y', 'inc', '+')}
                                                                                            </div>
                                                                                            <div style="display:flex; align-items:center;">
                                                                                                <input type="checkbox" id="check-plane-z" ${this.planesState.showPlaneZ ? 'checked' : ''}>
                                                                                                    <label for="check-plane-z" style="width:50px; color:#5555ff;">Plano Z</label>
                                                                                                    ${stepBtn('z', 'dec', '-')}
                                                                                                    <input type="number" id="val-plane-z" value="${this.planesState.valZ}" step="1" style="width:50px; text-align:center;">
                                                                                                        ${stepBtn('z', 'inc', '+')}
                                                                                                    </div>
                                                                                            </div>
                                                                                            `;
            } else {
                html += `
                    <div class="input-group">
                        <label>Configuración de Puntos</label>
                        <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                            <label for="num-points" style="width:auto; font-size:0.9em;">Número de Puntos:</label>
                            <input type="number" id="num-points" value="${this.planesState.numPoints}" min="1" max="10" style="width:50px;">
                        </div>
                         <div style="margin-bottom:10px;">
                             <input type="checkbox" id="check-points-box" ${this.planesState.showPointsBox ? 'checked' : ''}>
                             <label for="check-points-box">Visualizar Cajas</label>
                        </div>
                        <div id="points-container">
                `;

                this.planesState.points.forEach((p, i) => {
                    html += `
                        <div class="vector-input" style="margin-bottom:5px; border-bottom:1px solid #444; padding-bottom:5px;">
                            <span style="font-size:0.8em; width:20px;">P${i + 1}</span>
                            <span>x</span> ${numInput(`pt-x-${i}`, p.x)}
                            <span>y</span> ${numInput(`pt-y-${i}`, p.y)}
                            <span>z</span> ${numInput(`pt-z-${i}`, p.z)}
                        </div>
                    `;
                });

                html += `
                                                                                    </div>
                                                                                    <div style="margin-top:5px;">
                                                                                        <input type="checkbox" id="check-proj" ${this.planesState.showProjections ? 'checked' : ''}>
                                                                                            <label for="check-proj">Mostrar Proyecciones</label>
                                                                                    </div>
                                                                            </div>
                                                                            `;
            }
        }

        // NEW: Dimension Toggle
        if (types.includes('dim_toggle')) {
            html += `
                <div class="input-group" style="text-align:center; padding:5px;">
                    <div style="display:inline-flex; background:#333; border-radius:20px; padding:2px;">
                        <button id="btn-2d" class="btn-toggle ${this.dimension === '2D' ? 'active' : ''}" style="border-radius:18px; padding:5px 15px; border:none; background:${this.dimension === '2D' ? '#00f2ff' : 'transparent'}; color:${this.dimension === '2D' ? '#000' : '#fff'}; cursor:pointer;">2D</button>
                        <button id="btn-3d" class="btn-toggle ${this.dimension === '3D' ? 'active' : ''}" style="border-radius:18px; padding:5px 15px; border:none; background:${this.dimension === '3D' ? '#00f2ff' : 'transparent'}; color:${this.dimension === '3D' ? '#000' : '#fff'}; cursor:pointer;">3D</button>
                    </div>
                </div>
            `;
        }

        // NEW: View Configuration (Range)
        if (types.includes('view_config')) {
            html += `
                <div class="input-group" style="padding: 10px; background: rgba(255,255,255,0.05); border-radius: 8px; margin-bottom: 10px;">
                    <label style="color: #00f2ff; font-weight: bold; margin-bottom: 8px;"><i class="fa-solid fa-expand"></i> Rango de Vista</label>
                    <div style="display:flex; justify-content:space-between; gap:10px; margin-bottom:5px;">
                        <div style="flex:1;">
                            <label style="font-size:0.8em;">Max X (±)</label>
                            <input type="number" id="range-x" value="${this.viewState.maxX}" step="1" style="width:100%;">
                        </div>
                         <div style="flex:1;">
                            <label style="font-size:0.8em;">Max Y (±)</label>
                            <input type="number" id="range-y" value="${this.viewState.maxY}" step="1" style="width:100%;" ${this.viewState.lockAspect ? 'disabled' : ''}>
                        </div>
                    </div>
                    <div style="display:flex; align-items:center; gap:5px;">
                         <input type="checkbox" id="lock-aspect" ${this.viewState.lockAspect ? 'checked' : ''}>
                         <label for="lock-aspect" style="font-size:0.8em; margin:0; cursor:pointer;">Mantener Proporción 1:1</label>
                    </div>
                </div>
             `;
        }

        if (types.includes('v1') || types.includes('v1_3d')) {
            const is3d = types.includes('v1_3d');
            html += `
                                                                            <div class="input-group">
                                                                                <label>Vector u (Azul)</label>
                                                                                <div class="vector-input">
                                                                                    <span>x</span> ${numInput('v1-x', this.v1.x)}
                                                                                    <span>y</span> ${numInput('v1-y', this.v1.y)}
                                                                                    ${is3d ? `<span>z</span> ${numInput('v1-z', this.v1.z)}` : ''}
                                                                                </div>
                                                                            </div>
                                                                            `;
        }

        // Setup Inputs for Equivalencia (Point P->Q and R->S)
        if (types.includes('points_pq')) {
            html += `
                <div class="input-group">
                    <label>Vector PQ (Punto Inicial P, Final Q)</label>
                    <div class="vector-input" style="flex-direction:column; align-items:flex-start;">
                        <div style="width:100%; display:flex; justify-content:space-between; margin-bottom:5px;">
                            <span style="width:20px">P</span> x ${numInput('p1-x', this.p1.x)} y ${numInput('p1-y', this.p1.y)} ${this.currentMode === '3D' ? `z ${numInput('p1-z', this.p1.z)}` : ''}
                        </div>
                        <div style="width:100%; display:flex; justify-content:space-between;">
                            <span style="width:20px">Q</span> x ${numInput('p2-x', this.p2.x)} y ${numInput('p2-y', this.p2.y)} ${this.currentMode === '3D' ? `z ${numInput('p2-z', this.p2.z)}` : ''}
                        </div>
                    </div>
                </div>
            `;
        }

        if (types.includes('points_pqr')) {
            html += `
                <div class="input-group">
                    <label>Puntos del Plano (P, Q, R)</label>
                    <div class="vector-input" style="flex-direction:column; align-items:flex-start;">
                        <div style="width:100%; display:flex; justify-content:space-between; margin-bottom:5px;">
                            <span style="width:20px">P</span> x ${numInput('p1-x', this.p1.x)} y ${numInput('p1-y', this.p1.y)} z ${numInput('p1-z', this.p1.z)}
                        </div>
                        <div style="width:100%; display:flex; justify-content:space-between; margin-bottom:5px;">
                            <span style="width:20px">Q</span> x ${numInput('p2-x', this.p2.x)} y ${numInput('p2-y', this.p2.y)} z ${numInput('p2-z', this.p2.z)}
                        </div>
                         <div style="width:100%; display:flex; justify-content:space-between;">
                            <span style="width:20px">R</span> x ${numInput('p3-x', this.p3.x)} y ${numInput('p3-y', this.p3.y)} z ${numInput('p3-z', this.p3.z)}
                        </div>
                    </div>
                </div>
            `;
        }

        if (types.includes('points_rs')) {
            html += `
                <div class="input-group">
                    <label>Vector RS (Punto Inicial R, Final S)</label>
                    <div class="vector-input" style="flex-direction:column; align-items:flex-start;">
                         <div style="width:100%; display:flex; justify-content:space-between; margin-bottom:5px;">
                            <span style="width:20px">R</span> x ${numInput('p3-x', this.p3.x)} y ${numInput('p3-y', this.p3.y)}
                        </div>
                        <div style="width:100%; display:flex; justify-content:space-between;">
                            <span style="width:20px">S</span> x ${numInput('p4-x', this.p4.x)} y ${numInput('p4-y', this.p4.y)}
                        </div>
                    </div>
                </div>
            `;
        }

        if (types.includes('v2') || types.includes('v2_3d')) {
            const is3d = types.includes('v2_3d');
            html += `
                                                                            <div class="input-group">
                                                                                <label>Vector v (Morado)</label>
                                                                                <div class="vector-input">
                                                                                    <span>x</span> ${numInput('v2-x', this.v2.x)}
                                                                                    <span>y</span> ${numInput('v2-y', this.v2.y)}
                                                                                    ${is3d ? `<span>z</span> ${numInput('v2-z', this.v2.z)}` : ''}
                                                                                </div>
                                                                            </div>
                                                                            `;
        }

        if (types.includes('op')) {
            html += `
                <div class="input-group">
                    <label>Operación</label>
                    <select id="op-select" style="background:#0a0b1e; color:white; border:1px solid #333; padding:8px; width:100%; border-radius:8px;">
                        <option value="add" ${this.operation === 'add' ? 'selected' : ''}>Suma (+)</option>
                        <option value="sub" ${this.operation === 'sub' ? 'selected' : ''}>Resta (-)</option>
                        <option value="scale" ${this.operation === 'scale' ? 'selected' : ''}>Escalar (c · u)</option>
                        <option value="dot" ${this.operation === 'dot' ? 'selected' : ''}>Producto Punto (u · v)</option>
                    </select>
                </div>
             `;
        }

        if (types.includes('scalar')) {
            html += `
                <div class="input-group">
                    <label>Escalar c</label>
                    <div class="vector-input">
                        <input type="number" id="scalar" value="${this.scalar}">
                    </div>
                </div>
            `;
        }

        if (types.includes('box_toggle')) {
            html += `
                <div class="input-group" style="display:flex; flex-direction:column; gap:5px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <input type="checkbox" id="box-toggle" ${this.showBox ? 'checked' : ''}>
                        <label for="box-toggle" style="margin:0; cursor:pointer;">Visualizar Caja 3D</label>
                    </div>
                    <div style="display:flex; align-items:center; gap:10px; margin-left: 20px;">
                        <label for="box-intensity" style="font-size:0.9em;">Intensidad:</label>
                        <input type="range" id="box-intensity" min="0.1" max="1.0" step="0.1" value="${this.boxIntensity || 0.8}" style="width:100px;">
                    </div>
                </div>
            `;
        }

        if (types.includes('basis_toggle')) {
            html += `
                <div class="input-group" style="display:flex; align-items:center; gap:10px;">
                    <input type="checkbox" id="basis-toggle" ${this.showBasis ? 'checked' : ''}>
                    <label for="basis-toggle" style="margin:0; cursor:pointer;">Mostrar Base Canónica (i, j, k)</label>
                </div>
            `;
        }

        if (types.includes('axes_toggle')) {
            html += `
                <div class="input-group" style="display:flex; align-items:center; gap:10px;">
                    <input type="checkbox" id="axes-toggle" ${this.showAxes ? 'checked' : ''}>
                    <label for="axes-toggle" style="margin:0; cursor:pointer;">Mostrar Ejes/Cuadrícula</label>
                </div>
            `;
        }

        if (types.includes('curve_inputs')) {
            html += `
                <div class="input-group">
                    <label>Función f(x) (JS Syntax)</label>
                    <input type="text" id="func-input" value="${this.curveState.funcStr || 'Math.pow(x, 2)'}" placeholder="Ej: Math.sin(x)">
                </div>
                <div class="input-group">
                    <label>Punto x₀ (Tangencia)</label>
                    <div style="display:flex; gap:10px; align-items:center;">
                        <input type="range" id="x0-slider" min="-3" max="3" step="0.1" value="${this.curveState.x0}" style="flex:1;">
                        <input type="number" id="x0-number" value="${this.curveState.x0}" step="0.1" style="width:70px;">
                    </div>
                </div>
                <div class="input-group" style="display:flex; justify-content:space-between; gap:5px;">
                     <div style="flex:1;">
                        <label style="font-size:0.8em; color:#ffaa00;">Punto Q (Tangente)</label>
                        <div style="display:flex; gap:5px;">
                            <input type="number" id="qx" placeholder="qx" value="${this.curveState.Q ? this.curveState.Q.x.toFixed(2) : ''}" step="0.1" style="width:50%;">
                            <input type="number" id="qy" placeholder="qy" value="${this.curveState.Q ? this.curveState.Q.y.toFixed(2) : ''}" step="0.1" style="width:50%;">
                        </div>
                     </div>
                     <div style="flex:1;">
                        <label style="font-size:0.8em; color:#00aaff;">Punto R (Normal)</label>
                        <div style="display:flex; gap:5px;">
                            <input type="number" id="rx" placeholder="rx" value="${this.curveState.R ? this.curveState.R.x.toFixed(2) : ''}" step="0.1" style="width:50%;">
                            <input type="number" id="ry" placeholder="ry" value="${this.curveState.R ? this.curveState.R.y.toFixed(2) : ''}" step="0.1" style="width:50%;">
                        </div>
                     </div>
                </div>
                <div style="text-align: right; margin-bottom: 10px;">
                    <button id="btn-reset-points" class="btn-sm" style="font-size: 0.8em; padding: 2px 8px; background: #333;">Restablecer Puntos</button>
                </div>
                <div class="input-group" style="display:flex; flex-wrap:wrap; gap:10px;">
                    <div style="flex: 1 1 45%; display:flex; gap:5px;"><input type="checkbox" id="check-curve" ${this.curveState.showCurve ? 'checked' : ''}><label>Curva</label></div>
                    <div style="flex: 1 1 45%; display:flex; gap:5px;"><input type="checkbox" id="check-tan" ${this.curveState.showTangent ? 'checked' : ''}><label>Tangente</label></div>
                    <div style="flex: 1 1 45%; display:flex; gap:5px;"><input type="checkbox" id="check-norm" ${this.curveState.showNormal ? 'checked' : ''}><label>Normal</label></div>
                    <div style="flex: 1 1 45%; display:flex; gap:5px;"><input type="checkbox" id="check-vecs" ${this.curveState.showVectors ? 'checked' : ''}><label>Vectores</label></div>
                    <div style="flex: 1 1 45%; display:flex; gap:5px;"><input type="checkbox" id="check-norm-flip" ${this.curveState.flipNormal ? 'checked' : ''}><label>Invertir Normal</label></div>
                </div>
            `;
        }

        if (types.includes('zoom_slider')) {
            html += `
                <div class="input-group" style="display:flex; align-items:center; gap:10px;">
                    <label for="zoom-slider" style="margin:0;">Zoom:</label>
                    <input type="range" id="zoom-slider" min="50" max="300" step="10" value="${this.zoomLevel || 150}" style="flex:1;">
                    <span id="zoom-value" style="width:40px; text-align:right;">${this.zoomLevel || 150}</span>
                </div>
            `;
        }

        html += `<button id="btn-calc" class="btn-primary">Calcular / Actualizar</button>`;
        container.innerHTML = html;

        // Listeners
        const zoomSlider = document.getElementById('zoom-slider');
        if (zoomSlider) {
            zoomSlider.addEventListener('input', (e) => {
                document.getElementById('zoom-value').textContent = e.target.value;
            });
        }

        document.getElementById('btn-calc').addEventListener('click', () => {
            this.handleCalcUpdate();
        });

        // Real-time Listeners for Curve View
        if (types.includes('curve_inputs')) {
            const updateEvents = ['input', 'change'];
            const inputs = ['x0-slider', 'x0-number', 'func-input', 'qx', 'qy', 'rx', 'ry', 'check-curve', 'check-tan', 'check-norm', 'check-vecs', 'check-norm-flip'];

            inputs.forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    updateEvents.forEach(evt => {
                        el.addEventListener(evt, (e) => {
                            // Sync logic
                            if (id === 'x0-slider') {
                                const num = document.getElementById('x0-number');
                                if (num) num.value = e.target.value;
                            } else if (id === 'x0-number') {
                                const slider = document.getElementById('x0-slider');
                                if (slider) slider.value = e.target.value;
                            }
                            this.handleCalcUpdate();
                        });
                    });
                }
            });

            // Reset Button
            const resetBtn = document.getElementById('btn-reset-points');
            if (resetBtn) {
                resetBtn.addEventListener('click', () => {
                    // Reset Q and R to null to force recalculation of ideal points in updateView
                    this.curveState.Q = null;
                    this.curveState.R = null;
                    this.curveState.lastX0 = null; // Force re-eval
                    this.handleCalcUpdate();
                });
            }
        }

        // Listen to Range Inputs (View Configuration)
        ['range-x', 'range-y', 'lock-aspect'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('change', () => this.handleCalcUpdate());
                if (id === 'range-x' || id === 'range-y') el.addEventListener('input', () => this.handleCalcUpdate());
            }
        });

        // Listen to Dimension Toggle
        const btn2d = document.getElementById('btn-2d');
        const btn3d = document.getElementById('btn-3d');
        if (btn2d && btn3d) {
            btn2d.addEventListener('click', () => {
                this.dimension = '2D';
                // Trigger full re-render of inputs because 2D needs different inputs than 3D
                // We need to re-call router logic basically, or re-render inputs + updateview
                // Simplest is to reload current route logic or manually re-run setup.
                // But router calls renderInputs.
                // Let's call router with currentView?
                this.router(this.currentView);
            });
            btn3d.addEventListener('click', () => {
                this.dimension = '3D';
                this.router(this.currentView);
            });
        }

        // Listeners for Planes/Points
        const modePlanes = document.getElementById('mode-planes');
        const modePoint = document.getElementById('mode-point');
        if (modePlanes && modePoint) {
            modePlanes.addEventListener('click', () => { this.planesState.mode = 'planes'; this.router(this.currentView); });
            modePoint.addEventListener('click', () => { this.planesState.mode = 'point'; this.router(this.currentView); });
        }

        if (this.currentView === 'planes-points') {
            if (this.planesState.mode === 'planes') {
                ['x', 'y', 'z'].forEach(axis => {
                    const check = document.getElementById(`check-plane-${axis}`);
                    const valInput = document.getElementById(`val-plane-${axis}`);
                    const btnDec = document.getElementById(`btn-${axis}-dec`);
                    const btnInc = document.getElementById(`btn-${axis}-inc`);

                    if (check) check.addEventListener('change', (e) => {
                        this.planesState[`showPlane${axis.toUpperCase()}`] = e.target.checked;
                        this.handleCalcUpdate();
                    });

                    const updateVal = (newVal) => {
                        this.planesState[`val${axis.toUpperCase()}`] = newVal;
                        if (valInput) valInput.value = newVal;
                        this.handleCalcUpdate();
                    };

                    if (valInput) valInput.addEventListener('input', (e) => {
                        updateVal(parseFloat(e.target.value));
                    });

                    if (btnDec) btnDec.addEventListener('click', () => updateVal(this.planesState[`val${axis.toUpperCase()}`] - 1));
                    if (btnInc) btnInc.addEventListener('click', () => updateVal(this.planesState[`val${axis.toUpperCase()}`] + 1));
                });
            } else {
                // Points Mode Listeners
                const numPointsInput = document.getElementById('num-points');
                if (numPointsInput) {
                    numPointsInput.addEventListener('change', (e) => {
                        let count = parseInt(e.target.value);
                        if (count < 1) count = 1;
                        if (count > 10) count = 10;
                        this.planesState.numPoints = count;

                        // Resize points array
                        const currentPoints = this.planesState.points;
                        const newPoints = [];
                        for (let i = 0; i < count; i++) {
                            if (i < currentPoints.length) {
                                newPoints.push(currentPoints[i]);
                            } else {
                                // Default new point
                                newPoints.push({ x: 1, y: 1, z: 1 });
                            }
                        }
                        this.planesState.points = newPoints;

                        // Trigger re-render of inputs to show new fields
                        // Router will call renderInputs and re-attach listeners
                        this.router(this.currentView);
                    });
                }

                const checkPointsBox = document.getElementById('check-points-box');
                if (checkPointsBox) {
                    checkPointsBox.addEventListener('change', (e) => {
                        this.planesState.showPointsBox = e.target.checked;
                        this.handleCalcUpdate();
                    });
                }

                const checkProj = document.getElementById('check-proj');
                if (checkProj) {
                    checkProj.addEventListener('change', (e) => {
                        this.planesState.showProjections = e.target.checked;
                        this.handleCalcUpdate();
                    });
                }

                // Dynamic Point Inputs
                this.planesState.points.forEach((p, i) => {
                    ['x', 'y', 'z'].forEach(axis => {
                        const input = document.getElementById(`pt-${axis}-${i}`);
                        if (input) {
                            input.addEventListener('input', (e) => {
                                this.planesState.points[i][axis] = parseFloat(e.target.value);
                                this.handleCalcUpdate();
                            });
                        }
                    });
                });
            }
        }

        // Generic Listeners for Vector Inputs (v1, v2) and Points (p1..p4)
        ['v1', 'v2', 'p1', 'p2', 'p3', 'p4'].forEach(vName => {
            ['x', 'y', 'z'].forEach(axis => {
                const id = `${vName}-${axis}`;
                const el = document.getElementById(id);
                if (el) {
                    el.addEventListener('input', (e) => this.handleCalcUpdate(e.target.id));
                }
            });
        });
    }


    handleCalcUpdate(sourceId) {
        this.updateStateFromInputs();

        // Sync logic for Line Equations (Bi-directional P, Q, v)
        if (this.currentView === 'line-equations' && sourceId) {
            // P = p1, Q = p2, v = v1
            // If P or v changes -> Update Q = P + v
            if (sourceId.startsWith('p1-') || sourceId.startsWith('v1-')) {
                const p = this.p1;
                const v = this.v1;
                this.p2 = { x: p.x + v.x, y: p.y + v.y, z: (p.z || 0) + (v.z || 0) };
                // Update DOM for p2 (Q)
                ['x', 'y', 'z'].forEach(axis => {
                    const el = document.getElementById(`p2-${axis}`);
                    if (el) el.value = this.p2[axis];
                });
            }
            // If Q changes -> Update v = Q - P
            else if (sourceId.startsWith('p2-')) {
                const p = this.p1;
                const q = this.p2;
                this.v1 = { x: q.x - p.x, y: q.y - p.y, z: (q.z || 0) - (p.z || 0) };
                // Update DOM for v1 (v)
                ['x', 'y', 'z'].forEach(axis => {
                    const el = document.getElementById(`v1-${axis}`);
                    if (el) el.value = this.v1[axis];
                });
            }
        }

        this.applyViewScales(); // Apply scales first based on inputs
        this.applyViewScales(); // Apply scales first based on inputs

        // Update Visualizer Settings
        if (this.currentMode === '2D' && this.viz2d) {
            this.viz2d.setAxesVisible(this.showAxes);
        } else if (this.currentMode === '3D' && this.viz3d) {
            this.viz3d.setAxesVisible(this.showAxes);
        }

        this.updateView();
        if (window.MathJax && window.MathJax.typesetPromise) window.MathJax.typesetPromise();
    }

    updateStateFromInputs() {
        // Read Vectors
        ['v1', 'v2'].forEach(vName => {
            ['x', 'y', 'z'].forEach(axis => {
                const el = document.getElementById(`${vName}-${axis}`);
                if (el) this[vName][axis] = parseFloat(el.value);
            });
        });

        // Read Points
        ['p1', 'p2', 'p3', 'p4'].forEach(pName => {
            ['x', 'y', 'z'].forEach(axis => {
                const el = document.getElementById(`${pName}-${axis}`);
                if (el) this[pName][axis] = parseFloat(el.value);
            })
        });

        // Read Operation
        const opEl = document.getElementById('op-select');
        if (opEl) this.operation = opEl.value;

        // Read Scalar
        const sc = document.getElementById('scalar');
        if (sc) this.scalar = parseFloat(sc.value);

        // Read Toggle
        const boxEl = document.getElementById('box-toggle');
        if (boxEl) this.showBox = boxEl.checked;

        // Read Intensity
        const intensityEl = document.getElementById('box-intensity');
        if (intensityEl) this.boxIntensity = parseFloat(intensityEl.value);

        // Read Basis Toggle
        const basisEl = document.getElementById('basis-toggle');
        if (basisEl) this.showBasis = basisEl.checked;

        // Read Axes Toggle
        const axesEl = document.getElementById('axes-toggle');
        if (axesEl) this.showAxes = axesEl.checked;

        // Read Zoom
        const zoomEl = document.getElementById('zoom-slider');
        if (zoomEl) this.zoomLevel = parseInt(zoomEl.value);

        // Read Curve Controls
        const funcEl = document.getElementById('func-input');
        if (funcEl) {
            this.curveState.funcStr = funcEl.value;
            this.curveState.x0 = parseFloat(document.getElementById('x0-slider').value);
            // Label update handled in HTML gen or view is static, need to force update if used:
            // document.getElementById('x0-val') is gone, replaced by simple label.

            this.curveState.showCurve = document.getElementById('check-curve').checked;
            this.curveState.showTangent = document.getElementById('check-tan').checked;
            this.curveState.showNormal = document.getElementById('check-norm').checked;
            this.curveState.showVectors = document.getElementById('check-vecs').checked;
            this.curveState.flipNormal = document.getElementById('check-norm-flip').checked;

            // Read Q and R manual overrides
            const qx = parseFloat(document.getElementById('qx').value);
            const qy = parseFloat(document.getElementById('qy').value);
            const rx = parseFloat(document.getElementById('rx').value);
            const ry = parseFloat(document.getElementById('ry').value);

            if (!isNaN(qx) && !isNaN(qy)) this.curveState.Q = { x: qx, y: qy };
            if (!isNaN(rx) && !isNaN(ry)) this.curveState.R = { x: rx, y: ry };
        }

        // Read View Configuration
        const rangeX = document.getElementById('range-x');
        if (rangeX) {
            const newMaxX = parseFloat(rangeX.value);
            if (newMaxX > 0) this.viewState.maxX = newMaxX;

            const lockEl = document.getElementById('lock-aspect');
            if (lockEl) this.viewState.lockAspect = lockEl.checked; // Check existence

            const rangeY = document.getElementById('range-y');
            // If locked, Y is derived from X (approximated by aspect ratio of canvas)
            // But 'scale' means pixels per unit. 
            // ScaleX = Width / (2 * MaxX).
            // If Locked: ScaleY = ScaleX. MaxY = Height / (2 * ScaleY).
            if (this.viewState.lockAspect) {
                if (rangeY) rangeY.disabled = true;
                // We don't overwrite viewState.maxY here, we calculate it during updateView or simply set scales.
            } else {
                if (rangeY) {
                    rangeY.disabled = false;
                    const newMaxY = parseFloat(rangeY.value);
                    if (newMaxY > 0) this.viewState.maxY = newMaxY;
                }
            }
        }
    }

    applyViewScales() {
        if (!this.viz2d) return;

        const w = this.viz2d.width;
        const h = this.viz2d.height;

        // Calculate Scale X
        // visible range is [-maxX, +maxX]. Width = 2 * maxX units.
        // Scale = pixels / units = w / (2 * maxX)
        const scaleX = w / (2 * this.viewState.maxX);

        let scaleY;
        if (this.viewState.lockAspect) {
            scaleY = scaleX;
            // Update MaxY state for display consistency? 
            // Half height in units = (h / 2) / scaleY
            this.viewState.maxY = parseFloat(((h / 2) / scaleY).toFixed(1));
            const yInput = document.getElementById('range-y');
            if (yInput) yInput.value = this.viewState.maxY;
        } else {
            scaleY = h / (2 * this.viewState.maxY);
        }

        this.viz2d.setScale(scaleX, scaleY);
    }

    renderMath(html) {
        const stepEl = document.getElementById('calc-steps');
        stepEl.innerHTML = html;

        // Simple Debounce for MathJax to prevent freezing during rapid inputs
        if (this.mathJaxTimeout) clearTimeout(this.mathJaxTimeout);
        this.mathJaxTimeout = setTimeout(() => {
            if (window.MathJax && window.MathJax.typesetPromise) window.MathJax.typesetPromise();
        }, 100); // 100ms delay
    }
}
window.app = new App();
