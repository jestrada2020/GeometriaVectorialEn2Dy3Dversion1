/**
 * Main Application Logic
 * Integrates Visualization Modules and handles UI interactions.
 */

class App {
    constructor() {
        this.viz2d = new Viz2D('vizCanvas2d');
        this.viz3d = null;

        this.currentView = 'intro-2d';
        this.currentMode = '2D';

        // State
        this.v1 = { x: 3, y: 2, z: 2 };
        this.v2 = { x: 1, y: -1, z: 3 };
        this.v3 = { x: 2, y: 0, z: -1 };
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
        this.showAxes = true; // Toggle for Axes/Grid

        // View State for Ranges
        this.viewState = {
            maxX: 10,   // Default X Range +/- 10
            maxY: 10,   // Default Y Range +/- 10
            lockAspect: true // Default locked 1:1
        };

        this.dimension = '3D'; // '2D' or '3D' for Dot Product toggle
        this.lineCase = 1; // 1: P0+v, 2: Cola→Cabeza+P0, 3: P1 P2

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
        this.bindNavigation();
        this.bindControlEvents();
        document.getElementById('reset-view').addEventListener('click', () => {
            if (this.currentMode === '3D' && this.viz3d) {
                this.viz3d.resetCamera();
            }
        });
    }

    bindNavigation() {
        const nav = document.querySelector('.nav-menu');
        if (!nav) return;

        nav.addEventListener('click', (e) => {
            const item = e.target.closest
                ? e.target.closest('.nav-item')
                : this.findClosestNavItem(e.target);
            if (!item) return;
            const view = item.dataset.view;
            if (view) this.router(view, item);
        });
    }

    bindControlEvents() {
        const controls = document.getElementById('dynamic-controls');
        if (!controls) return;

        controls.addEventListener('input', (e) => {
            const target = e.target;
            if (!target || !target.id) return;
            if (target.matches('input, select, textarea')) {
                this.handleCalcUpdate(target.id);
            }
        });

        controls.addEventListener('change', (e) => {
            const target = e.target;
            if (!target || !target.id) return;
            if (target.matches('input, select, textarea')) {
                this.handleCalcUpdate(target.id);
            }
        });

        controls.addEventListener('click', (e) => {
            const target = e.target;
            if (!target) return;
            if (target.id === 'btn-calc') {
                this.handleCalcUpdate();
            }
        });
    }

    findClosestNavItem(node) {
        let current = node;
        while (current && current !== document) {
            if (current.classList && current.classList.contains('nav-item')) {
                return current;
            }
            current = current.parentElement;
        }
        return null;
    }

    router(viewName, sourceEl = null) {
        this.currentView = viewName;

        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
        const activeNav = sourceEl || document.querySelector(`[data-view="${viewName}"]`);
        if (activeNav) activeNav.classList.add('active');

        const titleEl = document.getElementById('page-title');
        const controlsEl = document.getElementById('dynamic-controls');
        const canvas2d = document.getElementById('canvas-container-2d');
        const canvas3d = document.getElementById('canvas-container-3d');
        const legend = document.getElementById('legend');

        controlsEl.innerHTML = '';
        legend.innerHTML = '';

        if (viewName.includes('3d') || viewName.includes('cross') || viewName.includes('triple') || viewName === 'planes-points' || viewName === 'plane-equations') {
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

                        // Draw displacement vector from P1 to P2 using components (dx, dy, dz)
                        const v = { x: dx, y: dy, z: dz, startX: p1.x, startY: p1.y, startZ: p1.z };
                        this.viz3d.drawVector(v, 0xffffff); // White line

                        this.renderMath(`
                            <strong>Vector Desplazamiento (Cabeza $-$ Cola):</strong><br>
                            $\\vec{d} = P_2 - P_1 = \\langle ${dx.toFixed(2)},\\; ${dy.toFixed(2)},\\; ${dz.toFixed(2)} \\rangle$<br><br>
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
                            <strong>Vector Desplazamiento (Cabeza $-$ Cola):</strong><br>
                            $\\vec{d} = P_2 - P_1 = \\langle ${dx.toFixed(2)},\\; ${dy.toFixed(2)} \\rangle$<br><br>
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

                const lineInputs = ['dim_toggle', 'line_case_toggle', 'line_inputs'];

                if (this.dimension === '3D') {
                    lineInputs.push('box_toggle', 'axes_toggle');
                    canvas2d.classList.add('hidden');
                    canvas3d.classList.remove('hidden');
                    this.currentMode = '3D';
                    if (!this.viz3d) this.viz3d = new Viz3D('canvas-container-3d');
                } else {
                    lineInputs.push('axes_toggle');
                    canvas3d.classList.add('hidden');
                    canvas2d.classList.remove('hidden');
                    this.currentMode = '2D';
                }

                this.renderInputs(lineInputs);

                this.updateView = () => {
                    let p0, v;
                    const is3d = this.dimension === '3D';

                    // Determine p0 and v based on case
                    if (this.lineCase === 1) {
                        p0 = { x: this.p1.x, y: this.p1.y, z: is3d ? this.p1.z : 0 };
                        v = { x: this.v1.x, y: this.v1.y, z: is3d ? this.v1.z : 0 };
                    } else if (this.lineCase === 2) {
                        const A = this.p1, B = this.p2;
                        v = { x: B.x - A.x, y: B.y - A.y, z: is3d ? (B.z - A.z) : 0 };
                        p0 = { x: this.p3.x, y: this.p3.y, z: is3d ? this.p3.z : 0 };
                    } else {
                        const P1 = this.p1, P2 = this.p2;
                        v = { x: P2.x - P1.x, y: P2.y - P1.y, z: is3d ? (P2.z - P1.z) : 0 };
                        p0 = { x: P1.x, y: P1.y, z: is3d ? P1.z : 0 };
                    }

                    const pEnd = { x: p0.x + v.x, y: p0.y + v.y, z: p0.z + v.z };

                    // Visualization
                    if (is3d) {
                        this.viz3d.clear();

                        // Common: P0 point, v from P0, infinite line
                        this.viz3d.drawPoint(p0, 0xff00ff, 'P\u2080');
                        this.viz3d.drawVector({ x: v.x, y: v.y, z: v.z, startX: p0.x, startY: p0.y, startZ: p0.z }, 0x00f2ff, 'v');
                        this.viz3d.drawLineThrough(p0, pEnd, 0xffffff, 0.5);

                        if (this.lineCase === 1) {
                            // Position vectors of P0 and P0+v
                            this.viz3d.drawVector({ x: p0.x, y: p0.y, z: p0.z }, 0x55ff55, 'P\u2080(pos)');
                            this.viz3d.drawVector({ x: pEnd.x, y: pEnd.y, z: pEnd.z }, 0xffaa00, 'P\u2080+v');
                        } else if (this.lineCase === 2) {
                            const A = this.p1, B = this.p2;
                            const A3 = { x: A.x, y: A.y, z: is3d ? A.z : 0 };
                            const B3 = { x: B.x, y: B.y, z: is3d ? B.z : 0 };
                            this.viz3d.drawPoint(A3, 0xff4444, 'A(cola)');
                            this.viz3d.drawPoint(B3, 0x44ff44, 'B(cabeza)');
                            // v = B - A drawn from A
                            this.viz3d.drawVector({ x: v.x, y: v.y, z: v.z, startX: A3.x, startY: A3.y, startZ: A3.z }, 0xffff00, 'v=B-A');
                        } else {
                            const P1 = { x: this.p1.x, y: this.p1.y, z: is3d ? this.p1.z : 0 };
                            const P2 = { x: this.p2.x, y: this.p2.y, z: is3d ? this.p2.z : 0 };
                            this.viz3d.drawPoint(P1, 0xff8800, 'P\u2081');
                            this.viz3d.drawPoint(P2, 0x00f2ff, 'P\u2082');
                            // v = P2 - P1 drawn from P1
                            this.viz3d.drawVector({ x: v.x, y: v.y, z: v.z, startX: P1.x, startY: P1.y, startZ: P1.z }, 0x00f2ff, 'v=P\u2082-P\u2081');
                        }

                        if (this.showBox) {
                            this.viz3d.drawBox(p0, 0xff00ff, this.boxIntensity);
                            this.viz3d.drawBox(pEnd, 0xffaa00, this.boxIntensity);
                        }
                    } else {
                        this.viz2d.clear();

                        // Common: P0, v from P0, infinite line
                        this.viz2d.drawPoint(p0, '#bd00ff', 'P\u2080');
                        this.viz2d.drawVector({ x: v.x, y: v.y, startX: p0.x, startY: p0.y }, '#00f2ff', 'v');
                        this.viz2d.drawLineThrough(p0, pEnd, '#ffffff', true);

                        if (this.lineCase === 1) {
                            this.viz2d.drawVector({ x: p0.x, y: p0.y }, '#55ff55', 'P\u2080(pos)', { dashed: true });
                            this.viz2d.drawVector({ x: pEnd.x, y: pEnd.y }, '#ffaa00', 'P\u2080+v', { dashed: true });
                        } else if (this.lineCase === 2) {
                            const A = this.p1, B = this.p2;
                            this.viz2d.drawPoint(A, '#ff4444', 'A(cola)');
                            this.viz2d.drawPoint(B, '#44ff44', 'B(cabeza)');
                            this.viz2d.drawVector({ x: v.x, y: v.y, startX: A.x, startY: A.y }, '#ffff00', 'v=B-A');
                        } else {
                            this.viz2d.drawPoint(this.p1, '#ff8800', 'P\u2081');
                            this.viz2d.drawPoint(this.p2, '#00f2ff', 'P\u2082');
                            this.viz2d.drawVector({ x: v.x, y: v.y, startX: this.p1.x, startY: this.p1.y }, '#00f2ff', 'v=P\u2082-P\u2081');
                        }
                    }

                    // --- Math section ---
                    let mathIntro = '';
                    const dim = this.dimension;
                    const fmtPt = (pt) => `${pt.x}, ${pt.y}${dim === '3D' ? `, ${pt.z}` : ''}`;
                    const fmtVec = (vc) => `${vc.x}, ${vc.y}${dim === '3D' ? `, ${vc.z}` : ''}`;

                    if (this.lineCase === 1) {
                        mathIntro = `<strong>Caso 1:</strong> Dado $P_0(${fmtPt(p0)})$ y $v=\\langle ${fmtVec(v)} \\rangle$ directamente.`;
                    } else if (this.lineCase === 2) {
                        const A = this.p1, B = this.p2;
                        const A3 = { x: A.x, y: A.y, z: is3d ? A.z : 0 };
                        const B3 = { x: B.x, y: B.y, z: is3d ? B.z : 0 };
                        mathIntro = `<strong>Caso 2:</strong> Dado Cola $A(${fmtPt(A3)})$, Cabeza $B(${fmtPt(B3)})$:<br>
                            $v = B - A = \\langle ${fmtVec(v)} \\rangle$<br>
                            Punto en la recta: $P_0(${fmtPt(p0)})$`;
                    } else {
                        const P1 = { x: this.p1.x, y: this.p1.y, z: is3d ? this.p1.z : 0 };
                        const P2 = { x: this.p2.x, y: this.p2.y, z: is3d ? this.p2.z : 0 };
                        mathIntro = `<strong>Caso 3:</strong> Dados $P_1(${fmtPt(P1)})$ y $P_2(${fmtPt(P2)})$:<br>
                            $v = P_2 - P_1 = \\langle ${fmtVec(v)} \\rangle$<br>
                            $P_0 = P_1 = (${fmtPt(p0)})$`;
                    }

                    // Equations (common to all cases)
                    const vecEq = `r = \\langle ${fmtPt(p0)} \\rangle + t \\langle ${fmtVec(v)} \\rangle`;

                    let paramEq = `\\begin{cases} x = ${p0.x} + (${v.x})t \\\\ y = ${p0.y} + (${v.y})t ${dim === '3D' ? `\\\\ z = ${p0.z} + (${v.z})t` : ''} \\end{cases}`;

                    let symEqParts = [];
                    if (Math.abs(v.x) > 0.001) symEqParts.push(`\\frac{x - ${p0.x}}{${v.x}}`);
                    else symEqParts.push(`x = ${p0.x}`);
                    if (Math.abs(v.y) > 0.001) symEqParts.push(`\\frac{y - ${p0.y}}{${v.y}}`);
                    else symEqParts.push(`y = ${p0.y}`);
                    if (dim === '3D') {
                        if (Math.abs(v.z) > 0.001) symEqParts.push(`\\frac{z - ${p0.z}}{${v.z}}`);
                        else symEqParts.push(`z = ${p0.z}`);
                    }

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
                        ${mathIntro}<br><br>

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
                        <strong>Producto Punto (3D) $u \\cdot v$:</strong><br>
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

            case 'triple-cross-product':
                titleEl.textContent = 'Triple Producto Vectorial';
                this.renderInputs(['v1_3d', 'v2_3d', 'v3_3d', 'box_toggle', 'axes_toggle', 'basis_toggle']);
                this.updateView = () => {
                    this.viz3d.clear();

                    const u = this.v1;
                    const v = this.v2;
                    const w = this.v3;

                    // Draw input vectors
                    this.viz3d.drawVector(u, 0x00f2ff, 'u');
                    this.viz3d.drawVector(v, 0xbd00ff, 'v');
                    this.viz3d.drawVector(w, 0xff8800, 'w');

                    if (this.showBox) {
                        this.viz3d.drawBox(u, 0x00f2ff, this.boxIntensity);
                        this.viz3d.drawBox(v, 0xbd00ff, this.boxIntensity);
                        this.viz3d.drawBox(w, 0xff8800, this.boxIntensity);
                    }
                    if (this.showBasis) this.viz3d.drawCanonicalBasis();

                    // Step 1: v × w
                    const vxw = {
                        x: v.y * w.z - v.z * w.y,
                        y: v.z * w.x - v.x * w.z,
                        z: v.x * w.y - v.y * w.x
                    };

                    // Draw v × w (intermediate result)
                    this.viz3d.drawVector(vxw, 0xffff00, 'v×w');
                    if (this.showBox) this.viz3d.drawBox(vxw, 0xffff00, this.boxIntensity);

                    // Step 2: u × (v × w)
                    const result = {
                        x: u.y * vxw.z - u.z * vxw.y,
                        y: u.z * vxw.x - u.x * vxw.z,
                        z: u.x * vxw.y - u.y * vxw.x
                    };

                    // Draw final result
                    this.viz3d.drawVector(result, 0xff0055, 'u×(v×w)');
                    if (this.showBox) this.viz3d.drawBox(result, 0xff0055, this.boxIntensity);

                    // BAC-CAB identity: u × (v × w) = v(u·w) - w(u·v)
                    const uDotW = u.x * w.x + u.y * w.y + u.z * w.z;
                    const uDotV = u.x * v.x + u.y * v.y + u.z * v.z;
                    const bacCab = {
                        x: v.x * uDotW - w.x * uDotV,
                        y: v.y * uDotW - w.y * uDotV,
                        z: v.z * uDotW - w.z * uDotV
                    };

                    // Math display
                    this.renderMath(`
                        <div style="font-family: 'Times New Roman', serif;">
                            <strong>Triple Producto Vectorial $u \\times (v \\times w)$</strong><br><br>

                            <strong>Paso 1:</strong> Calcular $v \\times w$<br>
                            $$ v \\times w = \\begin{vmatrix} \\mathbf{i} & \\mathbf{j} & \\mathbf{k} \\\\ ${v.x} & ${v.y} & ${v.z} \\\\ ${w.x} & ${w.y} & ${w.z} \\end{vmatrix} $$

                            $= \\mathbf{i}[(${v.y})(${w.z}) - (${v.z})(${w.y})] - \\mathbf{j}[(${v.x})(${w.z}) - (${v.z})(${w.x})] + \\mathbf{k}[(${v.x})(${w.y}) - (${v.y})(${w.x})]$<br>
                            $= \\langle ${vxw.x}, ${vxw.y}, ${vxw.z} \\rangle$ <span style="color:#ffff00">■</span><br><br>

                            <strong>Paso 2:</strong> Calcular $u \\times (v \\times w)$<br>
                            $$ u \\times (v \\times w) = \\begin{vmatrix} \\mathbf{i} & \\mathbf{j} & \\mathbf{k} \\\\ ${u.x} & ${u.y} & ${u.z} \\\\ ${vxw.x} & ${vxw.y} & ${vxw.z} \\end{vmatrix} $$

                            $= \\mathbf{i}[(${u.y})(${vxw.z}) - (${u.z})(${vxw.y})] - \\mathbf{j}[(${u.x})(${vxw.z}) - (${u.z})(${vxw.x})] + \\mathbf{k}[(${u.x})(${vxw.y}) - (${u.y})(${vxw.x})]$<br>
                            $= \\langle ${result.x}, ${result.y}, ${result.z} \\rangle$ <span style="color:#ff0055">■</span><br><br>

                            <hr style="border-color:#333;">
                            <strong>Verificación — Identidad BAC-CAB:</strong><br>
                            $u \\times (v \\times w) = v(u \\cdot w) - w(u \\cdot v)$<br><br>

                            $u \\cdot w = (${u.x})(${w.x}) + (${u.y})(${w.y}) + (${u.z})(${w.z}) = ${uDotW}$<br>
                            $u \\cdot v = (${u.x})(${v.x}) + (${u.y})(${v.y}) + (${u.z})(${v.z}) = ${uDotV}$<br><br>

                            $v(u \\cdot w) - w(u \\cdot v) = \\langle ${v.x}, ${v.y}, ${v.z} \\rangle (${uDotW}) - \\langle ${w.x}, ${w.y}, ${w.z} \\rangle (${uDotV})$<br>
                            $= \\langle ${v.x * uDotW}, ${v.y * uDotW}, ${v.z * uDotW} \\rangle - \\langle ${w.x * uDotV}, ${w.y * uDotV}, ${w.z * uDotV} \\rangle$<br>
                            $= \\langle ${bacCab.x}, ${bacCab.y}, ${bacCab.z} \\rangle$ \\checkmark
                        </div>
                    `);
                }
                break;

            case 'dist-point-plane': {
                titleEl.textContent = 'Distancia de un Punto a un Plano';

                // Initialize state for this view
                if (!this.distPointPlaneState) {
                    this.distPointPlaneState = {
                        point: { x: 2, y: 3, z: 4 },
                        plane: { A: 1, B: 2, C: 2, D: -9 } // x + 2y + 2z - 9 = 0
                    };
                }

                canvas2d.classList.add('hidden');
                canvas3d.classList.remove('hidden');
                this.currentMode = '3D';
                if (!this.viz3d) this.viz3d = new Viz3D('canvas-container-3d');

                this.renderInputs(['point_p_3d', 'plane_coefficients', 'axes_toggle']);

                this.updateView = () => {
                    this.viz3d.clear();

                    const P = this.distPointPlaneState.point;
                    const { A, B, C, D } = this.distPointPlaneState.plane;

                    // Calculate distance: d = |Ax + By + Cz + D| / sqrt(A² + B² + C²)
                    const numerator = Math.abs(A * P.x + B * P.y + C * P.z + D);
                    const denominator = Math.sqrt(A * A + B * B + C * C);
                    const distance = denominator === 0 ? 0 : numerator / denominator;

                    // Calculate the foot of perpendicular (closest point on plane)
                    // Q = P - ((A*Px + B*Py + C*Pz + D) / (A² + B² + C²)) * (A, B, C)
                    const t = (A * P.x + B * P.y + C * P.z + D) / (A * A + B * B + C * C);
                    const Q = {
                        x: P.x - t * A,
                        y: P.y - t * B,
                        z: P.z - t * C
                    };

                    // Draw point P
                    this.viz3d.drawPoint(P, 0xff5500, 'P');

                    // Draw point Q (foot of perpendicular)
                    const geoQ = new THREE.SphereGeometry(0.12, 16, 16);
                    const matQ = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
                    const sphereQ = new THREE.Mesh(geoQ, matQ);
                    sphereQ.position.set(Q.x, Q.y, Q.z);
                    this.viz3d.scene.add(sphereQ);
                    this.viz3d.vectors.push(sphereQ);

                    // Draw perpendicular line from P to Q
                    const perpVec = { x: Q.x - P.x, y: Q.y - P.y, z: Q.z - P.z, startX: P.x, startY: P.y, startZ: P.z };
                    this.viz3d.drawVector(perpVec, 0xffff00);

                    // Draw normal vector from Q
                    const normalLen = 2;
                    const normalVec = {
                        x: A / denominator * normalLen,
                        y: B / denominator * normalLen,
                        z: C / denominator * normalLen,
                        startX: Q.x, startY: Q.y, startZ: Q.z
                    };
                    this.viz3d.drawVector(normalVec, 0xff0000);

                    // Draw plane
                    const planeGeo = new THREE.PlaneGeometry(12, 12);
                    const planeMat = new THREE.MeshBasicMaterial({
                        color: 0x0088ff,
                        side: THREE.DoubleSide,
                        transparent: true,
                        opacity: 0.3,
                        depthWrite: false
                    });
                    const planeMesh = new THREE.Mesh(planeGeo, planeMat);

                    // Position plane at Q and orient to normal
                    planeMesh.position.set(Q.x, Q.y, Q.z);
                    const normal = new THREE.Vector3(A, B, C).normalize();
                    planeMesh.lookAt(Q.x + normal.x, Q.y + normal.y, Q.z + normal.z);

                    this.viz3d.scene.add(planeMesh);
                    this.viz3d.vectors.push(planeMesh);

                    // Add plane wireframe
                    const edges = new THREE.EdgesGeometry(planeGeo);
                    const lineMat = new THREE.LineBasicMaterial({ color: 0x0088ff, opacity: 0.5, transparent: true });
                    const wireframe = new THREE.LineSegments(edges, lineMat);
                    planeMesh.add(wireframe);

                    // Format equation for display
                    const fmtCoef = (val, variable, isFirst = false) => {
                        if (val === 0) return '';
                        const absVal = Math.abs(val);
                        const sign = val >= 0 ? (isFirst ? '' : '+ ') : '- ';
                        const coef = absVal === 1 ? '' : absVal;
                        return `${sign}${coef}${variable} `;
                    };

                    const planeEqParts = [];
                    if (A !== 0) planeEqParts.push(`${A}x`);
                    if (B !== 0) planeEqParts.push(`${B >= 0 && planeEqParts.length > 0 ? '+' : ''}${B}y`);
                    if (C !== 0) planeEqParts.push(`${C >= 0 && planeEqParts.length > 0 ? '+' : ''}${C}z`);
                    if (D !== 0) planeEqParts.push(`${D >= 0 && planeEqParts.length > 0 ? '+' : ''}${D}`);
                    const planeEq = planeEqParts.join(' ') + ' = 0';

                    this.renderMath(`
                        <div style="font-family: 'Times New Roman', serif;">
                        <strong>Datos:</strong><br>
                        Punto $P = (${P.x}, ${P.y}, ${P.z})$<br>
                        Plano $\\pi: ${A}x ${B >= 0 ? '+' : ''}${B}y ${C >= 0 ? '+' : ''}${C}z ${D >= 0 ? '+' : ''}${D} = 0$<br><br>

                        <strong>Fórmula de Distancia Punto-Plano:</strong><br>
                        $d(P, \\pi) = \\frac{|Ax_0 + By_0 + Cz_0 + D|}{\\sqrt{A^2 + B^2 + C^2}}$<br><br>

                        <strong>Paso 1: Sustituir valores en el numerador:</strong><br>
                        $|Ax_0 + By_0 + Cz_0 + D|$<br>
                        $= |(${A})(${P.x}) + (${B})(${P.y}) + (${C})(${P.z}) + (${D})|$<br>
                        $= |${A * P.x} + ${B * P.y} + ${C * P.z} + ${D}|$<br>
                        $= |${A * P.x + B * P.y + C * P.z + D}| = ${numerator}$<br><br>

                        <strong>Paso 2: Calcular el denominador:</strong><br>
                        $\\sqrt{A^2 + B^2 + C^2}$<br>
                        $= \\sqrt{(${A})^2 + (${B})^2 + (${C})^2}$<br>
                        $= \\sqrt{${A * A} + ${B * B} + ${C * C}}$<br>
                        $= \\sqrt{${A * A + B * B + C * C}} = ${denominator.toFixed(4)}$<br><br>

                        <strong>Paso 3: Calcular la distancia:</strong><br>
                        $d = \\frac{${numerator}}{${denominator.toFixed(4)}} = \\mathbf{${distance.toFixed(4)}}$ <span style="color:#ffff00">■</span><br><br>

                        <strong>Punto más cercano en el plano (Q):</strong><br>
                        $Q = (${Q.x.toFixed(2)}, ${Q.y.toFixed(2)}, ${Q.z.toFixed(2)})$
                        </div>
                    `);

                    legend.innerHTML = `
                        <div class="legend-item"><div class="color-dot" style="background:#ff5500"></div> Punto P</div>
                        <div class="legend-item"><div class="color-dot" style="background:#00ff00"></div> Punto Q (pie de perpendicular)</div>
                        <div class="legend-item"><div class="color-dot" style="background:#ffff00"></div> Distancia (perpendicular)</div>
                        <div class="legend-item"><div class="color-dot" style="background:#ff0000"></div> Vector Normal</div>
                        <div class="legend-item"><div class="color-dot" style="background:#0088ff"></div> Plano π</div>
                    `;
                };
                break;
            }

            case 'dist-point-line': {
                titleEl.textContent = 'Distancia de un Punto a una Recta';

                // Initialize state
                if (!this.distPointLineState) {
                    this.distPointLineState = {
                        point: { x: 4, y: 5, z: 3 },
                        linePoint: { x: 1, y: 1, z: 1 },
                        lineDir: { x: 2, y: 1, z: 2 }
                    };
                }

                // Inputs depend on dimension
                const distLineInputs = ['dim_toggle', 'point_p_dist', 'line_point_dir', 'axes_toggle'];

                if (this.dimension === '3D') {
                    canvas2d.classList.add('hidden');
                    canvas3d.classList.remove('hidden');
                    this.currentMode = '3D';
                    if (!this.viz3d) this.viz3d = new Viz3D('canvas-container-3d');
                } else {
                    canvas3d.classList.add('hidden');
                    canvas2d.classList.remove('hidden');
                    this.currentMode = '2D';
                    this.viz2d.resize();
                }

                this.renderInputs(distLineInputs);

                this.updateView = () => {
                    const P = this.distPointLineState.point;
                    const P0 = this.distPointLineState.linePoint;
                    const v = this.distPointLineState.lineDir;

                    // Vector from P0 to P
                    const w = { x: P.x - P0.x, y: P.y - P0.y, z: P.z - P0.z };

                    if (this.dimension === '3D') {
                        this.viz3d.clear();

                        // Cross product w × v
                        const cross = {
                            x: w.y * v.z - w.z * v.y,
                            y: w.z * v.x - w.x * v.z,
                            z: w.x * v.y - w.y * v.x
                        };

                        const crossMag = Math.sqrt(cross.x ** 2 + cross.y ** 2 + cross.z ** 2);
                        const vMag = Math.sqrt(v.x ** 2 + v.y ** 2 + v.z ** 2);
                        const distance = vMag === 0 ? 0 : crossMag / vMag;

                        // Calculate closest point on line: Q = P0 + t*v where t = (w · v) / (v · v)
                        const dotWV = w.x * v.x + w.y * v.y + w.z * v.z;
                        const dotVV = v.x * v.x + v.y * v.y + v.z * v.z;
                        const t = dotVV === 0 ? 0 : dotWV / dotVV;
                        const Q = {
                            x: P0.x + t * v.x,
                            y: P0.y + t * v.y,
                            z: P0.z + t * v.z
                        };

                        // Draw point P
                        this.viz3d.drawPoint(P, 0xff5500, 'P');

                        // Draw point P0
                        this.viz3d.drawPoint(P0, 0x00aaff, 'P0');

                        // Draw line through P0 with direction v
                        this.viz3d.drawLineThrough(P0, { x: P0.x + v.x, y: P0.y + v.y, z: P0.z + v.z }, 0x00ffff, 0.8);

                        // Draw direction vector from P0
                        this.viz3d.drawVector({ ...v, startX: P0.x, startY: P0.y, startZ: P0.z }, 0x00ff00);

                        // Draw closest point Q
                        const geoQ = new THREE.SphereGeometry(0.12, 16, 16);
                        const matQ = new THREE.MeshBasicMaterial({ color: 0xffff00 });
                        const sphereQ = new THREE.Mesh(geoQ, matQ);
                        sphereQ.position.set(Q.x, Q.y, Q.z);
                        this.viz3d.scene.add(sphereQ);
                        this.viz3d.vectors.push(sphereQ);

                        // Draw perpendicular from P to Q
                        const perpVec = { x: Q.x - P.x, y: Q.y - P.y, z: Q.z - P.z, startX: P.x, startY: P.y, startZ: P.z };
                        this.viz3d.drawVector(perpVec, 0xff00ff);

                        this.renderMath(`
                            <div style="font-family: 'Times New Roman', serif;">
                            <strong>Datos:</strong><br>
                            Punto $P = (${P.x}, ${P.y}, ${P.z})$<br>
                            Recta $L$: pasa por $P_0 = (${P0.x}, ${P0.y}, ${P0.z})$ con dirección $\\vec{v} = \\langle ${v.x}, ${v.y}, ${v.z} \\rangle$<br><br>

                            <strong>Fórmula de Distancia Punto-Recta (3D):</strong><br>
                            $d(P, L) = \\frac{\\|\\vec{w} \\times \\vec{v}\\|}{\\|\\vec{v}\\|}$<br>
                            donde $\\vec{w} = \\overrightarrow{P_0P}$<br><br>

                            <strong>Paso 1: Calcular $\\vec{w} = P - P_0$:</strong><br>
                            $\\vec{w} = (${P.x} - ${P0.x}, ${P.y} - ${P0.y}, ${P.z} - ${P0.z})$<br>
                            $\\vec{w} = \\langle ${w.x}, ${w.y}, ${w.z} \\rangle$<br><br>

                            <strong>Paso 2: Calcular $\\vec{w} \\times \\vec{v}$:</strong><br>
                            $\\vec{w} \\times \\vec{v} = \\begin{vmatrix} \\mathbf{i} & \\mathbf{j} & \\mathbf{k} \\\\ ${w.x} & ${w.y} & ${w.z} \\\\ ${v.x} & ${v.y} & ${v.z} \\end{vmatrix}$<br>
                            $= \\mathbf{i}(${w.y} \\cdot ${v.z} - ${w.z} \\cdot ${v.y}) - \\mathbf{j}(${w.x} \\cdot ${v.z} - ${w.z} \\cdot ${v.x}) + \\mathbf{k}(${w.x} \\cdot ${v.y} - ${w.y} \\cdot ${v.x})$<br>
                            $= \\langle ${cross.x}, ${cross.y}, ${cross.z} \\rangle$<br><br>

                            <strong>Paso 3: Calcular magnitudes:</strong><br>
                            $\\|\\vec{w} \\times \\vec{v}\\| = \\sqrt{${cross.x}^2 + ${cross.y}^2 + ${cross.z}^2} = ${crossMag.toFixed(4)}$<br>
                            $\\|\\vec{v}\\| = \\sqrt{${v.x}^2 + ${v.y}^2 + ${v.z}^2} = ${vMag.toFixed(4)}$<br><br>

                            <strong>Paso 4: Calcular distancia:</strong><br>
                            $d = \\frac{${crossMag.toFixed(4)}}{${vMag.toFixed(4)}} = \\mathbf{${distance.toFixed(4)}}$ <span style="color:#ff00ff">■</span><br><br>

                            <strong>Punto más cercano en la recta (Q):</strong><br>
                            $t = \\frac{\\vec{w} \\cdot \\vec{v}}{\\vec{v} \\cdot \\vec{v}} = \\frac{${dotWV.toFixed(2)}}{${dotVV.toFixed(2)}} = ${t.toFixed(4)}$<br>
                            $Q = P_0 + t\\vec{v} = (${Q.x.toFixed(2)}, ${Q.y.toFixed(2)}, ${Q.z.toFixed(2)})$
                            </div>
                        `);

                        legend.innerHTML = `
                            <div class="legend-item"><div class="color-dot" style="background:#ff5500"></div> Punto P</div>
                            <div class="legend-item"><div class="color-dot" style="background:#00aaff"></div> Punto P₀ (en recta)</div>
                            <div class="legend-item"><div class="color-dot" style="background:#00ff00"></div> Vector director v</div>
                            <div class="legend-item"><div class="color-dot" style="background:#00ffff"></div> Recta L</div>
                            <div class="legend-item"><div class="color-dot" style="background:#ffff00"></div> Punto Q (más cercano)</div>
                            <div class="legend-item"><div class="color-dot" style="background:#ff00ff"></div> Distancia (perpendicular)</div>
                        `;
                    } else {
                        // 2D case
                        this.viz2d.clear();

                        const P2d = { x: P.x, y: P.y };
                        const P02d = { x: P0.x, y: P0.y };
                        const v2d = { x: v.x, y: v.y };
                        const w2d = { x: P2d.x - P02d.x, y: P2d.y - P02d.y };

                        // In 2D: d = |w × v| / |v| where cross product gives scalar (z component)
                        const crossZ = w2d.x * v2d.y - w2d.y * v2d.x;
                        const vMag2d = Math.sqrt(v2d.x ** 2 + v2d.y ** 2);
                        const distance2d = vMag2d === 0 ? 0 : Math.abs(crossZ) / vMag2d;

                        // Closest point Q
                        const dotWV2d = w2d.x * v2d.x + w2d.y * v2d.y;
                        const dotVV2d = v2d.x * v2d.x + v2d.y * v2d.y;
                        const t2d = dotVV2d === 0 ? 0 : dotWV2d / dotVV2d;
                        const Q2d = {
                            x: P02d.x + t2d * v2d.x,
                            y: P02d.y + t2d * v2d.y
                        };

                        // Draw line
                        this.viz2d.drawLineThrough(P02d, { x: P02d.x + v2d.x, y: P02d.y + v2d.y }, '#00ffff', true);

                        // Draw points
                        this.viz2d.drawPoint(P2d, '#ff5500', 'P');
                        this.viz2d.drawPoint(P02d, '#00aaff', 'P₀');
                        this.viz2d.drawPoint(Q2d, '#ffff00', 'Q');

                        // Draw direction vector
                        this.viz2d.drawVector({ ...v2d, startX: P02d.x, startY: P02d.y }, '#00ff00', 'v');

                        // Draw perpendicular
                        this.viz2d.drawVector({ x: Q2d.x - P2d.x, y: Q2d.y - P2d.y, startX: P2d.x, startY: P2d.y }, '#ff00ff', 'd');

                        this.renderMath(`
                            <div style="font-family: 'Times New Roman', serif;">
                            <strong>Datos (2D):</strong><br>
                            Punto $P = (${P2d.x}, ${P2d.y})$<br>
                            Recta $L$: pasa por $P_0 = (${P02d.x}, ${P02d.y})$ con dirección $\\vec{v} = \\langle ${v2d.x}, ${v2d.y} \\rangle$<br><br>

                            <strong>Fórmula de Distancia Punto-Recta (2D):</strong><br>
                            $d(P, L) = \\frac{|\\vec{w} \\times \\vec{v}|}{\\|\\vec{v}\\|}$<br><br>

                            <strong>Paso 1: Calcular $\\vec{w} = P - P_0$:</strong><br>
                            $\\vec{w} = \\langle ${w2d.x}, ${w2d.y} \\rangle$<br><br>

                            <strong>Paso 2: Producto cruz (componente z):</strong><br>
                            $\\vec{w} \\times \\vec{v} = (${w2d.x})(${v2d.y}) - (${w2d.y})(${v2d.x}) = ${crossZ}$<br><br>

                            <strong>Paso 3: Calcular distancia:</strong><br>
                            $d = \\frac{|${crossZ}|}{${vMag2d.toFixed(4)}} = \\mathbf{${distance2d.toFixed(4)}}$ <span style="color:#ff00ff">■</span><br><br>

                            <strong>Punto Q:</strong> $(${Q2d.x.toFixed(2)}, ${Q2d.y.toFixed(2)})$
                            </div>
                        `);

                        legend.innerHTML = `
                            <div class="legend-item"><div class="color-dot" style="background:#ff5500"></div> Punto P</div>
                            <div class="legend-item"><div class="color-dot" style="background:#00aaff"></div> Punto P₀</div>
                            <div class="legend-item"><div class="color-dot" style="background:#00ffff"></div> Recta L</div>
                            <div class="legend-item"><div class="color-dot" style="background:#ff00ff"></div> Distancia</div>
                        `;
                    }
                };
                break;
            }

            case 'dist-plane-plane': {
                titleEl.textContent = 'Distancia entre dos Planos';

                // Initialize state
                if (!this.distPlanePlaneState) {
                    this.distPlanePlaneState = {
                        plane1: { A: 2, B: -1, C: 2, D: -4 },  // 2x - y + 2z - 4 = 0
                        plane2: { A: 2, B: -1, C: 2, D: 8 }    // 2x - y + 2z + 8 = 0 (parallel)
                    };
                }

                canvas2d.classList.add('hidden');
                canvas3d.classList.remove('hidden');
                this.currentMode = '3D';
                if (!this.viz3d) this.viz3d = new Viz3D('canvas-container-3d');

                this.renderInputs(['plane1_coefficients', 'plane2_coefficients', 'axes_toggle']);

                this.updateView = () => {
                    this.viz3d.clear();

                    const pl1 = this.distPlanePlaneState.plane1;
                    const pl2 = this.distPlanePlaneState.plane2;

                    // Check if planes are parallel: n1 × n2 = 0
                    const n1 = { x: pl1.A, y: pl1.B, z: pl1.C };
                    const n2 = { x: pl2.A, y: pl2.B, z: pl2.C };

                    const cross = {
                        x: n1.y * n2.z - n1.z * n2.y,
                        y: n1.z * n2.x - n1.x * n2.z,
                        z: n1.x * n2.y - n1.y * n2.x
                    };
                    const crossMag = Math.sqrt(cross.x ** 2 + cross.y ** 2 + cross.z ** 2);
                    const areParallel = crossMag < 0.0001;

                    // Normalize plane coefficients for distance calculation
                    const mag1 = Math.sqrt(pl1.A ** 2 + pl1.B ** 2 + pl1.C ** 2);
                    const mag2 = Math.sqrt(pl2.A ** 2 + pl2.B ** 2 + pl2.C ** 2);

                    let distance = 0;
                    let explanation = '';

                    if (areParallel) {
                        // Planes are parallel - calculate distance
                        // Normalize both planes to have same normal direction
                        const D1norm = pl1.D / mag1;
                        const D2norm = pl2.D / mag2;

                        // Check if normals point in same direction
                        const dotN = n1.x * n2.x + n1.y * n2.y + n1.z * n2.z;
                        const sameDir = dotN > 0;

                        if (sameDir) {
                            distance = Math.abs(D1norm - D2norm);
                        } else {
                            distance = Math.abs(D1norm + D2norm);
                        }

                        // Alternative: pick a point on plane 1, find distance to plane 2
                        // Find a point on plane 1
                        let P1 = { x: 0, y: 0, z: 0 };
                        if (Math.abs(pl1.C) > 0.001) {
                            P1 = { x: 0, y: 0, z: -pl1.D / pl1.C };
                        } else if (Math.abs(pl1.B) > 0.001) {
                            P1 = { x: 0, y: -pl1.D / pl1.B, z: 0 };
                        } else if (Math.abs(pl1.A) > 0.001) {
                            P1 = { x: -pl1.D / pl1.A, y: 0, z: 0 };
                        }

                        // Distance from P1 to plane 2
                        const num = Math.abs(pl2.A * P1.x + pl2.B * P1.y + pl2.C * P1.z + pl2.D);
                        distance = num / mag2;

                        explanation = `
                            <strong>Los planos son PARALELOS</strong><br><br>

                            <strong>Verificación de paralelismo:</strong><br>
                            $\\vec{n_1} \\times \\vec{n_2} = \\langle ${cross.x.toFixed(2)}, ${cross.y.toFixed(2)}, ${cross.z.toFixed(2)} \\rangle$<br>
                            $\\|\\vec{n_1} \\times \\vec{n_2}\\| = ${crossMag.toFixed(4)} \\approx 0$ ✓<br><br>

                            <strong>Método: Tomar un punto de $\\pi_1$ y calcular su distancia a $\\pi_2$</strong><br><br>

                            <strong>Paso 1: Encontrar un punto en $\\pi_1$:</strong><br>
                            $P_1 = (${P1.x.toFixed(2)}, ${P1.y.toFixed(2)}, ${P1.z.toFixed(2)})$<br><br>

                            <strong>Paso 2: Distancia de $P_1$ a $\\pi_2$:</strong><br>
                            $d = \\frac{|A_2 x + B_2 y + C_2 z + D_2|}{\\sqrt{A_2^2 + B_2^2 + C_2^2}}$<br>
                            $d = \\frac{|(${pl2.A})(${P1.x.toFixed(2)}) + (${pl2.B})(${P1.y.toFixed(2)}) + (${pl2.C})(${P1.z.toFixed(2)}) + (${pl2.D})|}{${mag2.toFixed(4)}}$<br>
                            $d = \\frac{${num.toFixed(4)}}{${mag2.toFixed(4)}} = \\mathbf{${distance.toFixed(4)}}$ <span style="color:#00ff00">■</span>
                        `;

                        // Draw point P1 and perpendicular to plane 2
                        this.viz3d.drawPoint(P1, 0xffaa00, 'P₁');

                        // Calculate foot of perpendicular on plane 2
                        const t = (pl2.A * P1.x + pl2.B * P1.y + pl2.C * P1.z + pl2.D) / (mag2 * mag2);
                        const Q = {
                            x: P1.x - t * pl2.A,
                            y: P1.y - t * pl2.B,
                            z: P1.z - t * pl2.C
                        };

                        const geoQ = new THREE.SphereGeometry(0.12, 16, 16);
                        const matQ = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
                        const sphereQ = new THREE.Mesh(geoQ, matQ);
                        sphereQ.position.set(Q.x, Q.y, Q.z);
                        this.viz3d.scene.add(sphereQ);
                        this.viz3d.vectors.push(sphereQ);

                        // Draw perpendicular line
                        const perpVec = { x: Q.x - P1.x, y: Q.y - P1.y, z: Q.z - P1.z, startX: P1.x, startY: P1.y, startZ: P1.z };
                        this.viz3d.drawVector(perpVec, 0x00ff00);

                    } else {
                        // Planes intersect - distance is 0
                        distance = 0;
                        explanation = `
                            <strong>Los planos NO son paralelos</strong><br><br>

                            <strong>Verificación:</strong><br>
                            $\\vec{n_1} \\times \\vec{n_2} = \\langle ${cross.x.toFixed(2)}, ${cross.y.toFixed(2)}, ${cross.z.toFixed(2)} \\rangle$<br>
                            $\\|\\vec{n_1} \\times \\vec{n_2}\\| = ${crossMag.toFixed(4)} \\neq 0$<br><br>

                            <strong>Conclusión:</strong><br>
                            Los planos se <strong>intersectan</strong> en una recta.<br>
                            Por lo tanto, la distancia es:<br>
                            $d = \\mathbf{0}$ <span style="color:#ff5555">■</span><br><br>

                            <em>La recta de intersección tiene dirección:</em><br>
                            $\\vec{d} = \\vec{n_1} \\times \\vec{n_2} = \\langle ${cross.x.toFixed(2)}, ${cross.y.toFixed(2)}, ${cross.z.toFixed(2)} \\rangle$
                        `;

                        // Draw intersection line direction
                        // Find a point on the intersection (solve system)
                        // This is more complex, we'll just show the direction vector at origin
                        if (crossMag > 0.001) {
                            const crossNorm = { x: cross.x / crossMag, y: cross.y / crossMag, z: cross.z / crossMag };
                            this.viz3d.drawVector({ x: crossNorm.x * 3, y: crossNorm.y * 3, z: crossNorm.z * 3 }, 0xffff00);
                        }
                    }

                    // Draw both planes
                    const drawPlaneFromEq = (pl, color, offset = 0) => {
                        const planeGeo = new THREE.PlaneGeometry(10, 10);
                        const planeMat = new THREE.MeshBasicMaterial({
                            color: color,
                            side: THREE.DoubleSide,
                            transparent: true,
                            opacity: 0.25,
                            depthWrite: false
                        });
                        const planeMesh = new THREE.Mesh(planeGeo, planeMat);

                        // Find center point on plane
                        const mag = Math.sqrt(pl.A ** 2 + pl.B ** 2 + pl.C ** 2);
                        let center = { x: 0, y: 0, z: 0 };
                        if (Math.abs(pl.C) > 0.001) {
                            center = { x: 0, y: 0, z: -pl.D / pl.C };
                        } else if (Math.abs(pl.B) > 0.001) {
                            center = { x: 0, y: -pl.D / pl.B, z: 0 };
                        } else if (Math.abs(pl.A) > 0.001) {
                            center = { x: -pl.D / pl.A, y: 0, z: 0 };
                        }

                        planeMesh.position.set(center.x, center.y, center.z);
                        const normal = new THREE.Vector3(pl.A, pl.B, pl.C).normalize();
                        planeMesh.lookAt(center.x + normal.x, center.y + normal.y, center.z + normal.z);

                        this.viz3d.scene.add(planeMesh);
                        this.viz3d.vectors.push(planeMesh);

                        // Wireframe
                        const edges = new THREE.EdgesGeometry(planeGeo);
                        const lineMat = new THREE.LineBasicMaterial({ color: color, opacity: 0.6, transparent: true });
                        const wireframe = new THREE.LineSegments(edges, lineMat);
                        planeMesh.add(wireframe);

                        // Normal vector
                        this.viz3d.drawVector({
                            x: normal.x * 2, y: normal.y * 2, z: normal.z * 2,
                            startX: center.x, startY: center.y, startZ: center.z
                        }, color);
                    };

                    drawPlaneFromEq(pl1, 0xff5555);
                    drawPlaneFromEq(pl2, 0x5555ff);

                    this.renderMath(`
                        <div style="font-family: 'Times New Roman', serif;">
                        <strong>Datos:</strong><br>
                        Plano $\\pi_1: ${pl1.A}x ${pl1.B >= 0 ? '+' : ''}${pl1.B}y ${pl1.C >= 0 ? '+' : ''}${pl1.C}z ${pl1.D >= 0 ? '+' : ''}${pl1.D} = 0$<br>
                        Plano $\\pi_2: ${pl2.A}x ${pl2.B >= 0 ? '+' : ''}${pl2.B}y ${pl2.C >= 0 ? '+' : ''}${pl2.C}z ${pl2.D >= 0 ? '+' : ''}${pl2.D} = 0$<br><br>

                        <strong>Vectores Normales:</strong><br>
                        $\\vec{n_1} = \\langle ${pl1.A}, ${pl1.B}, ${pl1.C} \\rangle$<br>
                        $\\vec{n_2} = \\langle ${pl2.A}, ${pl2.B}, ${pl2.C} \\rangle$<br><br>

                        ${explanation}
                        </div>
                    `);

                    legend.innerHTML = `
                        <div class="legend-item"><div class="color-dot" style="background:#ff5555"></div> Plano π₁</div>
                        <div class="legend-item"><div class="color-dot" style="background:#5555ff"></div> Plano π₂</div>
                        ${areParallel ? '<div class="legend-item"><div class="color-dot" style="background:#00ff00"></div> Distancia</div>' : '<div class="legend-item"><div class="color-dot" style="background:#ffff00"></div> Dirección intersección</div>'}
                    `;
                };
                break;
            }

            case 'lab-2d': {
                titleEl.textContent = 'Laboratorio Interactivo 2D';

                // Initialize lab state
                if (!this.lab2dState) {
                    this.lab2dState = {
                        objects: [],
                        nextId: 1,
                        showBasis: true,
                        selectedCalc: 'none',
                        selectedObjects: []
                    };
                }

                canvas3d.classList.add('hidden');
                canvas2d.classList.remove('hidden');
                this.currentMode = '2D';
                this.viz2d.setScale(40);

                this.renderLabControls('2D');

                this.updateView = () => {
                    this.viz2d.clear();

                    // Draw canonical basis if enabled
                    if (this.lab2dState.showBasis) {
                        this.viz2d.drawVector({ x: 1, y: 0 }, '#ffaa00', 'i', { width: 2 });
                        this.viz2d.drawVector({ x: 0, y: 1 }, '#00aaff', 'j', { width: 2 });
                    }

                    const colors = ['#ff5555', '#55ff55', '#5555ff', '#ffff55', '#ff55ff', '#55ffff', '#ff8800', '#88ff00', '#0088ff', '#ff0088'];

                    // Draw all objects
                    this.lab2dState.objects.forEach((obj, idx) => {
                        const color = colors[idx % colors.length];

                        switch (obj.type) {
                            case 'point':
                                this.viz2d.drawPoint({ x: obj.x, y: obj.y }, color, obj.label || `P${obj.id}`);
                                break;

                            case 'vector':
                                this.viz2d.drawVector({
                                    x: obj.vx, y: obj.vy,
                                    startX: obj.ox || 0, startY: obj.oy || 0
                                }, color, obj.label || `v${obj.id}`);
                                break;

                            case 'segment':
                                // Draw as vector from p1 to p2
                                this.viz2d.drawVector({
                                    x: obj.x2 - obj.x1, y: obj.y2 - obj.y1,
                                    startX: obj.x1, startY: obj.y1
                                }, color, obj.label || `S${obj.id}`, { width: 2 });
                                this.viz2d.drawPoint({ x: obj.x1, y: obj.y1 }, color, 'A');
                                this.viz2d.drawPoint({ x: obj.x2, y: obj.y2 }, color, 'B');
                                break;

                            case 'line':
                                // Line through point with direction
                                const p1 = { x: obj.px, y: obj.py };
                                const p2 = { x: obj.px + obj.dx, y: obj.py + obj.dy };
                                this.viz2d.drawLineThrough(p1, p2, color, true);
                                this.viz2d.drawVector({ x: obj.dx, y: obj.dy, startX: obj.px, startY: obj.py }, color, obj.label || `L${obj.id}`, { width: 1 });
                                break;
                        }
                    });

                    // Perform selected calculation
                    this.performLabCalculation('2D');
                };
                break;
            }

            case 'lab-3d': {
                titleEl.textContent = 'Laboratorio Interactivo 3D';

                // Initialize lab state
                if (!this.lab3dState) {
                    this.lab3dState = {
                        objects: [],
                        nextId: 1,
                        showBasis: true,
                        selectedCalc: 'none',
                        selectedObjects: []
                    };
                }

                canvas2d.classList.add('hidden');
                canvas3d.classList.remove('hidden');
                this.currentMode = '3D';
                if (!this.viz3d) this.viz3d = new Viz3D('canvas-container-3d');

                this.renderLabControls('3D');

                this.updateView = () => {
                    this.viz3d.clear();

                    // Draw canonical basis if enabled
                    if (this.lab3dState.showBasis) {
                        this.viz3d.drawVector({ x: 1, y: 0, z: 0 }, 0xffaa00); // i
                        this.viz3d.drawVector({ x: 0, y: 1, z: 0 }, 0x00aaff); // j
                        this.viz3d.drawVector({ x: 0, y: 0, z: 1 }, 0xaa00ff); // k
                    }

                    const colors = [0xff5555, 0x55ff55, 0x5555ff, 0xffff55, 0xff55ff, 0x55ffff, 0xff8800, 0x88ff00, 0x0088ff, 0xff0088];

                    // Draw all objects
                    this.lab3dState.objects.forEach((obj, idx) => {
                        const color = colors[idx % colors.length];

                        switch (obj.type) {
                            case 'point':
                                this.viz3d.drawPoint({ x: obj.x, y: obj.y, z: obj.z }, color, obj.label);
                                break;

                            case 'vector':
                                this.viz3d.drawVector({
                                    x: obj.vx, y: obj.vy, z: obj.vz,
                                    startX: obj.ox || 0, startY: obj.oy || 0, startZ: obj.oz || 0
                                }, color);
                                break;

                            case 'segment':
                                this.viz3d.drawVector({
                                    x: obj.x2 - obj.x1, y: obj.y2 - obj.y1, z: obj.z2 - obj.z1,
                                    startX: obj.x1, startY: obj.y1, startZ: obj.z1
                                }, color);
                                const geoA = new THREE.SphereGeometry(0.1, 8, 8);
                                const matA = new THREE.MeshBasicMaterial({ color: color });
                                const sA = new THREE.Mesh(geoA, matA);
                                sA.position.set(obj.x1, obj.y1, obj.z1);
                                this.viz3d.scene.add(sA);
                                this.viz3d.vectors.push(sA);
                                const sB = new THREE.Mesh(geoA.clone(), matA);
                                sB.position.set(obj.x2, obj.y2, obj.z2);
                                this.viz3d.scene.add(sB);
                                this.viz3d.vectors.push(sB);
                                break;

                            case 'line':
                                const lp1 = { x: obj.px, y: obj.py, z: obj.pz };
                                const lp2 = { x: obj.px + obj.dx, y: obj.py + obj.dy, z: obj.pz + obj.dz };
                                this.viz3d.drawLineThrough(lp1, lp2, color, 0.7);
                                this.viz3d.drawVector({
                                    x: obj.dx, y: obj.dy, z: obj.dz,
                                    startX: obj.px, startY: obj.py, startZ: obj.pz
                                }, color);
                                break;

                            case 'plane':
                                // Draw plane Ax + By + Cz + D = 0
                                const mag = Math.sqrt(obj.A ** 2 + obj.B ** 2 + obj.C ** 2);
                                if (mag < 0.001) break;
                                let center = { x: 0, y: 0, z: 0 };
                                if (Math.abs(obj.C) > 0.001) center.z = -obj.D / obj.C;
                                else if (Math.abs(obj.B) > 0.001) center.y = -obj.D / obj.B;
                                else if (Math.abs(obj.A) > 0.001) center.x = -obj.D / obj.A;

                                const plGeo = new THREE.PlaneGeometry(8, 8);
                                const plMat = new THREE.MeshBasicMaterial({
                                    color: color, side: THREE.DoubleSide,
                                    transparent: true, opacity: 0.25, depthWrite: false
                                });
                                const plMesh = new THREE.Mesh(plGeo, plMat);
                                plMesh.position.set(center.x, center.y, center.z);
                                const normal = new THREE.Vector3(obj.A, obj.B, obj.C).normalize();
                                plMesh.lookAt(center.x + normal.x, center.y + normal.y, center.z + normal.z);
                                this.viz3d.scene.add(plMesh);
                                this.viz3d.vectors.push(plMesh);

                                // Draw normal
                                this.viz3d.drawVector({
                                    x: normal.x * 2, y: normal.y * 2, z: normal.z * 2,
                                    startX: center.x, startY: center.y, startZ: center.z
                                }, color);
                                break;
                        }
                    });

                    // Perform selected calculation
                    this.performLabCalculation('3D');
                };
                break;
            }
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

        // Line Case Toggle (3 cases for Ecuación de la Recta)
        if (types.includes('line_case_toggle')) {
            const caseLabels = ['P\u2080 + v', 'Cola\u2192Cabeza + P\u2080', 'P\u2081 P\u2082'];
            let caseBtns = '';
            for (let i = 1; i <= 3; i++) {
                const isActive = this.lineCase === i;
                caseBtns += `<button id="btn-line-case-${i}" class="btn-toggle ${isActive ? 'active' : ''}" style="border-radius:18px; padding:5px 12px; border:none; background:${isActive ? '#00f2ff' : 'transparent'}; color:${isActive ? '#000' : '#fff'}; cursor:pointer; font-size:0.85em;">${caseLabels[i-1]}</button>`;
            }
            html += `
                <div class="input-group" style="text-align:center; padding:5px;">
                    <label style="font-size:0.8em; color:#aaa; margin-bottom:4px;">Caso</label>
                    <div style="display:inline-flex; background:#333; border-radius:20px; padding:2px; gap:2px;">
                        ${caseBtns}
                    </div>
                </div>
            `;
        }

        // Line Inputs (conditional by lineCase)
        if (types.includes('line_inputs')) {
            const is3d = this.currentMode === '3D';
            const zInput = (id, val) => is3d ? `<span>z</span> <input type="number" id="${id}" value="${val}">` : '';

            if (this.lineCase === 1) {
                // Case 1: P0 + v
                html += `
                    <div class="input-group">
                        <label>Punto P\u2080:</label>
                        <div class="vector-input">
                            <span>x</span> ${numInput('p1-x', this.p1.x)}
                            <span>y</span> ${numInput('p1-y', this.p1.y)}
                            ${zInput('p1-z', this.p1.z)}
                        </div>
                    </div>
                    <div class="input-group">
                        <label>Vector Director v:</label>
                        <div class="vector-input">
                            <span>x</span> ${numInput('v1-x', this.v1.x)}
                            <span>y</span> ${numInput('v1-y', this.v1.y)}
                            ${zInput('v1-z', this.v1.z)}
                        </div>
                    </div>
                `;
            } else if (this.lineCase === 2) {
                // Case 2: Cola A, Cabeza B -> v = B - A, plus P0
                html += `
                    <div class="input-group">
                        <label>Cola A:</label>
                        <div class="vector-input">
                            <span>x</span> ${numInput('p1-x', this.p1.x)}
                            <span>y</span> ${numInput('p1-y', this.p1.y)}
                            ${zInput('p1-z', this.p1.z)}
                        </div>
                    </div>
                    <div class="input-group">
                        <label>Cabeza B:</label>
                        <div class="vector-input">
                            <span>x</span> ${numInput('p2-x', this.p2.x)}
                            <span>y</span> ${numInput('p2-y', this.p2.y)}
                            ${zInput('p2-z', this.p2.z)}
                        </div>
                    </div>
                    <div class="input-group">
                        <label>Punto en la recta P\u2080:</label>
                        <div class="vector-input">
                            <span>x</span> ${numInput('p3-x', this.p3.x)}
                            <span>y</span> ${numInput('p3-y', this.p3.y)}
                            ${zInput('p3-z', this.p3.z)}
                        </div>
                    </div>
                `;
            } else if (this.lineCase === 3) {
                // Case 3: Two points P1, P2
                html += `
                    <div class="input-group">
                        <label>Punto P\u2081:</label>
                        <div class="vector-input">
                            <span>x</span> ${numInput('p1-x', this.p1.x)}
                            <span>y</span> ${numInput('p1-y', this.p1.y)}
                            ${zInput('p1-z', this.p1.z)}
                        </div>
                    </div>
                    <div class="input-group">
                        <label>Punto P\u2082:</label>
                        <div class="vector-input">
                            <span>x</span> ${numInput('p2-x', this.p2.x)}
                            <span>y</span> ${numInput('p2-y', this.p2.y)}
                            ${zInput('p2-z', this.p2.z)}
                        </div>
                    </div>
                `;
            }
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

        if (types.includes('v3_3d')) {
            html += `
                <div class="input-group">
                    <label>Vector w (Naranja)</label>
                    <div class="vector-input">
                        <span>x</span> ${numInput('v3-x', this.v3.x)}
                        <span>y</span> ${numInput('v3-y', this.v3.y)}
                        <span>z</span> ${numInput('v3-z', this.v3.z)}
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

        // NEW: Point P for distance calculations (3D)
        if (types.includes('point_p_3d')) {
            const P = this.distPointPlaneState?.point || { x: 2, y: 3, z: 4 };
            html += `
                <div class="input-group">
                    <label style="color:#ff5500;">Punto P</label>
                    <div class="vector-input">
                        <span>x</span> ${numInput('dist-p-x', P.x)}
                        <span>y</span> ${numInput('dist-p-y', P.y)}
                        <span>z</span> ${numInput('dist-p-z', P.z)}
                    </div>
                </div>
            `;
        }

        // NEW: Plane coefficients (A, B, C, D)
        if (types.includes('plane_coefficients')) {
            const pl = this.distPointPlaneState?.plane || { A: 1, B: 2, C: 2, D: -9 };
            html += `
                <div class="input-group">
                    <label style="color:#0088ff;">Plano π: Ax + By + Cz + D = 0</label>
                    <div class="vector-input">
                        <span>A</span> ${numInput('plane-A', pl.A)}
                        <span>B</span> ${numInput('plane-B', pl.B)}
                        <span>C</span> ${numInput('plane-C', pl.C)}
                        <span>D</span> ${numInput('plane-D', pl.D)}
                    </div>
                </div>
            `;
        }

        // NEW: Point P for point-line distance
        if (types.includes('point_p_dist')) {
            const P = this.distPointLineState?.point || { x: 4, y: 5, z: 3 };
            const is3d = this.dimension === '3D';
            html += `
                <div class="input-group">
                    <label style="color:#ff5500;">Punto P</label>
                    <div class="vector-input">
                        <span>x</span> ${numInput('distl-p-x', P.x)}
                        <span>y</span> ${numInput('distl-p-y', P.y)}
                        ${is3d ? `<span>z</span> ${numInput('distl-p-z', P.z)}` : ''}
                    </div>
                </div>
            `;
        }

        // NEW: Line defined by point and direction
        if (types.includes('line_point_dir')) {
            const P0 = this.distPointLineState?.linePoint || { x: 1, y: 1, z: 1 };
            const v = this.distPointLineState?.lineDir || { x: 2, y: 1, z: 2 };
            const is3d = this.dimension === '3D';
            html += `
                <div class="input-group">
                    <label style="color:#00aaff;">Punto P₀ (en la recta)</label>
                    <div class="vector-input">
                        <span>x</span> ${numInput('line-p0-x', P0.x)}
                        <span>y</span> ${numInput('line-p0-y', P0.y)}
                        ${is3d ? `<span>z</span> ${numInput('line-p0-z', P0.z)}` : ''}
                    </div>
                </div>
                <div class="input-group">
                    <label style="color:#00ff00;">Vector director v</label>
                    <div class="vector-input">
                        <span>x</span> ${numInput('line-v-x', v.x)}
                        <span>y</span> ${numInput('line-v-y', v.y)}
                        ${is3d ? `<span>z</span> ${numInput('line-v-z', v.z)}` : ''}
                    </div>
                </div>
            `;
        }

        // NEW: Two plane coefficients for plane-plane distance
        if (types.includes('plane1_coefficients')) {
            const pl1 = this.distPlanePlaneState?.plane1 || { A: 2, B: -1, C: 2, D: -4 };
            html += `
                <div class="input-group">
                    <label style="color:#ff5555;">Plano π₁: A₁x + B₁y + C₁z + D₁ = 0</label>
                    <div class="vector-input">
                        <span>A₁</span> ${numInput('plane1-A', pl1.A)}
                        <span>B₁</span> ${numInput('plane1-B', pl1.B)}
                        <span>C₁</span> ${numInput('plane1-C', pl1.C)}
                        <span>D₁</span> ${numInput('plane1-D', pl1.D)}
                    </div>
                </div>
            `;
        }

        if (types.includes('plane2_coefficients')) {
            const pl2 = this.distPlanePlaneState?.plane2 || { A: 2, B: -1, C: 2, D: 8 };
            html += `
                <div class="input-group">
                    <label style="color:#5555ff;">Plano π₂: A₂x + B₂y + C₂z + D₂ = 0</label>
                    <div class="vector-input">
                        <span>A₂</span> ${numInput('plane2-A', pl2.A)}
                        <span>B₂</span> ${numInput('plane2-B', pl2.B)}
                        <span>C₂</span> ${numInput('plane2-C', pl2.C)}
                        <span>D₂</span> ${numInput('plane2-D', pl2.D)}
                    </div>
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

        // btn-calc handled by delegated listener in bindControlEvents.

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

        // Listeners for Line Case Toggle
        [1, 2, 3].forEach(c => {
            const btn = document.getElementById(`btn-line-case-${c}`);
            if (btn) {
                btn.addEventListener('click', () => {
                    this.lineCase = c;
                    this.router(this.currentView);
                });
            }
        });

        // Listeners for Planes/Points
        const modePlanes = document.getElementById('mode-planes');
        const modePoint = document.getElementById('mode-point');
        if (modePlanes && modePoint) {
            modePlanes.addEventListener('click', () => { this.planesState.mode = 'planes'; this.router(this.currentView); });
            modePoint.addEventListener('click', () => { this.planesState.mode = 'point'; this.router(this.currentView); });
        }

        if (this.currentView === 'planes-points') {
            if (this.planesState.mode === 'planes') {
                // Listener for 3D Box checkbox in planes mode
                const checkBoxPlanes = document.getElementById('check-box-planes');
                if (checkBoxPlanes) {
                    checkBoxPlanes.addEventListener('change', (e) => {
                        this.planesState.showBox = e.target.checked;
                        this.handleCalcUpdate();
                    });
                }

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
        ['v1', 'v2', 'v3', 'p1', 'p2', 'p3', 'p4'].forEach(vName => {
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

        // Sync logic for Line Equations - only Case 1 has P/Q/v sync
        if (this.currentView === 'line-equations' && this.lineCase === 1 && sourceId) {
            // Case 1: P0 = p1, v = v1. No Q sync needed (Q inputs don't exist in case 1).
            // No sync required - p1 and v1 are independent inputs.
        }
        // Cases 2 and 3: no sync needed, all inputs are independent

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
        ['v1', 'v2', 'v3'].forEach(vName => {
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

        // Read Distance Point-Plane inputs
        const distPx = document.getElementById('dist-p-x');
        if (distPx && this.distPointPlaneState) {
            this.distPointPlaneState.point.x = parseFloat(distPx.value) || 0;
            this.distPointPlaneState.point.y = parseFloat(document.getElementById('dist-p-y').value) || 0;
            this.distPointPlaneState.point.z = parseFloat(document.getElementById('dist-p-z').value) || 0;
        }

        const planeA = document.getElementById('plane-A');
        if (planeA && this.distPointPlaneState) {
            this.distPointPlaneState.plane.A = parseFloat(planeA.value) || 0;
            this.distPointPlaneState.plane.B = parseFloat(document.getElementById('plane-B').value) || 0;
            this.distPointPlaneState.plane.C = parseFloat(document.getElementById('plane-C').value) || 0;
            this.distPointPlaneState.plane.D = parseFloat(document.getElementById('plane-D').value) || 0;
        }

        // Read Distance Point-Line inputs
        const distlPx = document.getElementById('distl-p-x');
        if (distlPx && this.distPointLineState) {
            this.distPointLineState.point.x = parseFloat(distlPx.value) || 0;
            this.distPointLineState.point.y = parseFloat(document.getElementById('distl-p-y').value) || 0;
            const distlPz = document.getElementById('distl-p-z');
            if (distlPz) this.distPointLineState.point.z = parseFloat(distlPz.value) || 0;
        }

        const lineP0x = document.getElementById('line-p0-x');
        if (lineP0x && this.distPointLineState) {
            this.distPointLineState.linePoint.x = parseFloat(lineP0x.value) || 0;
            this.distPointLineState.linePoint.y = parseFloat(document.getElementById('line-p0-y').value) || 0;
            const lineP0z = document.getElementById('line-p0-z');
            if (lineP0z) this.distPointLineState.linePoint.z = parseFloat(lineP0z.value) || 0;
        }

        const lineVx = document.getElementById('line-v-x');
        if (lineVx && this.distPointLineState) {
            this.distPointLineState.lineDir.x = parseFloat(lineVx.value) || 0;
            this.distPointLineState.lineDir.y = parseFloat(document.getElementById('line-v-y').value) || 0;
            const lineVz = document.getElementById('line-v-z');
            if (lineVz) this.distPointLineState.lineDir.z = parseFloat(lineVz.value) || 0;
        }

        // Read Distance Plane-Plane inputs
        const plane1A = document.getElementById('plane1-A');
        if (plane1A && this.distPlanePlaneState) {
            this.distPlanePlaneState.plane1.A = parseFloat(plane1A.value) || 0;
            this.distPlanePlaneState.plane1.B = parseFloat(document.getElementById('plane1-B').value) || 0;
            this.distPlanePlaneState.plane1.C = parseFloat(document.getElementById('plane1-C').value) || 0;
            this.distPlanePlaneState.plane1.D = parseFloat(document.getElementById('plane1-D').value) || 0;
        }

        const plane2A = document.getElementById('plane2-A');
        if (plane2A && this.distPlanePlaneState) {
            this.distPlanePlaneState.plane2.A = parseFloat(plane2A.value) || 0;
            this.distPlanePlaneState.plane2.B = parseFloat(document.getElementById('plane2-B').value) || 0;
            this.distPlanePlaneState.plane2.C = parseFloat(document.getElementById('plane2-C').value) || 0;
            this.distPlanePlaneState.plane2.D = parseFloat(document.getElementById('plane2-D').value) || 0;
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

    renderLabControls(dim) {
        const container = document.getElementById('dynamic-controls');
        const state = dim === '2D' ? this.lab2dState : this.lab3dState;
        const is3d = dim === '3D';

        const objectTypes = is3d
            ? [
                { value: 'point', label: 'Punto' },
                { value: 'vector', label: 'Vector' },
                { value: 'segment', label: 'Segmento' },
                { value: 'line', label: 'Recta' },
                { value: 'plane', label: 'Plano' }
            ]
            : [
                { value: 'point', label: 'Punto' },
                { value: 'vector', label: 'Vector' },
                { value: 'segment', label: 'Segmento' },
                { value: 'line', label: 'Recta' }
            ];

        const calcTypes = is3d
            ? [
                { value: 'none', label: '-- Seleccionar cálculo --' },
                { value: 'dist-points', label: 'Distancia entre Puntos' },
                { value: 'dist-point-line', label: 'Distancia Punto-Recta' },
                { value: 'dist-point-plane', label: 'Distancia Punto-Plano' },
                { value: 'dist-lines', label: 'Distancia entre Rectas' },
                { value: 'angle-vectors', label: 'Ángulo entre Vectores' },
                { value: 'angle-lines', label: 'Ángulo entre Rectas' },
                { value: 'proj-vector', label: 'Proyección de Vector sobre Eje' }
            ]
            : [
                { value: 'none', label: '-- Seleccionar cálculo --' },
                { value: 'dist-points', label: 'Distancia entre Puntos' },
                { value: 'dist-point-line', label: 'Distancia Punto-Recta' },
                { value: 'dist-lines', label: 'Distancia entre Rectas Paralelas' },
                { value: 'angle-segments', label: 'Ángulo entre Segmentos' },
                { value: 'angle-vectors', label: 'Ángulo entre Vectores' },
                { value: 'angle-lines', label: 'Ángulo entre Rectas' },
                { value: 'proj-vector', label: 'Proyección de Vector sobre Eje' }
            ];

        let html = `
            <div class="input-group" style="background:rgba(0,242,255,0.1); padding:10px; border-radius:8px; margin-bottom:15px;">
                <label style="color:#00f2ff; font-weight:bold;"><i class="fa-solid fa-plus-circle"></i> Agregar Objeto</label>
                <div style="display:flex; gap:10px; margin-top:8px;">
                    <select id="lab-obj-type" style="flex:1; padding:8px; background:#0a0b1e; color:white; border:1px solid #333; border-radius:6px;">
                        ${objectTypes.map(t => `<option value="${t.value}">${t.label}</option>`).join('')}
                    </select>
                    <button id="btn-add-obj" style="padding:8px 15px; background:#00f2ff; color:#000; border:none; border-radius:6px; cursor:pointer; font-weight:bold;">+ Agregar</button>
                </div>
            </div>

            <div id="lab-obj-inputs" class="input-group" style="background:rgba(255,255,255,0.05); padding:10px; border-radius:8px; margin-bottom:15px;">
                <!-- Dynamic inputs based on selected type -->
            </div>

            <div class="input-group">
                <label style="color:#ffaa00;"><i class="fa-solid fa-list"></i> Objetos (${state.objects.length})</label>
                <div id="lab-objects-list" style="max-height:150px; overflow-y:auto; background:#0a0b1e; border-radius:6px; padding:5px;">
                    ${state.objects.length === 0 ? '<p style="color:#666; text-align:center; padding:10px;">No hay objetos</p>' : ''}
                    ${state.objects.map((obj, idx) => `
                        <div style="display:flex; justify-content:space-between; align-items:center; padding:5px 8px; border-bottom:1px solid #222;">
                            <span style="color:${['#ff5555', '#55ff55', '#5555ff', '#ffff55', '#ff55ff', '#55ffff'][idx % 6]};">
                                <input type="checkbox" class="lab-obj-select" data-id="${obj.id}" ${state.selectedObjects.includes(obj.id) ? 'checked' : ''}>
                                ${obj.type.toUpperCase()} #${obj.id}
                            </span>
                            <button class="btn-del-obj" data-id="${obj.id}" style="background:#ff3355; color:white; border:none; padding:2px 8px; border-radius:4px; cursor:pointer; font-size:0.8em;">✕</button>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="input-group" style="background:rgba(255,170,0,0.1); padding:10px; border-radius:8px; margin-bottom:15px;">
                <label style="color:#ffaa00; font-weight:bold;"><i class="fa-solid fa-calculator"></i> Calcular</label>
                <select id="lab-calc-type" style="width:100%; padding:8px; background:#0a0b1e; color:white; border:1px solid #333; border-radius:6px; margin-top:8px;">
                    ${calcTypes.map(t => `<option value="${t.value}" ${state.selectedCalc === t.value ? 'selected' : ''}>${t.label}</option>`).join('')}
                </select>
                <p style="font-size:0.75em; color:#888; margin-top:5px;">Selecciona objetos con los checkboxes para incluirlos en el cálculo.</p>
            </div>

            <div class="input-group" style="display:flex; align-items:center; gap:10px;">
                <input type="checkbox" id="lab-show-basis" ${state.showBasis ? 'checked' : ''}>
                <label for="lab-show-basis" style="margin:0; cursor:pointer;">Mostrar Base Canónica (${is3d ? 'i, j, k' : 'i, j'})</label>
            </div>

            <button id="btn-lab-clear" style="width:100%; padding:10px; background:#ff3355; color:white; border:none; border-radius:8px; cursor:pointer; margin-top:10px;">
                <i class="fa-solid fa-trash"></i> Limpiar Todo
            </button>
        `;

        container.innerHTML = html;

        // Update object input fields based on type
        this.updateLabObjectInputs(dim);

        // Bind events
        document.getElementById('lab-obj-type').addEventListener('change', () => this.updateLabObjectInputs(dim));

        document.getElementById('btn-add-obj').addEventListener('click', () => this.addLabObject(dim));

        document.getElementById('lab-show-basis').addEventListener('change', (e) => {
            state.showBasis = e.target.checked;
            this.handleCalcUpdate();
        });

        document.getElementById('lab-calc-type').addEventListener('change', (e) => {
            state.selectedCalc = e.target.value;
            this.handleCalcUpdate();
        });

        document.getElementById('btn-lab-clear').addEventListener('click', () => {
            state.objects = [];
            state.nextId = 1;
            state.selectedObjects = [];
            this.renderLabControls(dim);
            this.handleCalcUpdate();
        });

        // Delete buttons
        document.querySelectorAll('.btn-del-obj').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                state.objects = state.objects.filter(o => o.id !== id);
                state.selectedObjects = state.selectedObjects.filter(sid => sid !== id);
                this.renderLabControls(dim);
                this.handleCalcUpdate();
            });
        });

        // Selection checkboxes
        document.querySelectorAll('.lab-obj-select').forEach(cb => {
            cb.addEventListener('change', (e) => {
                const id = parseInt(e.target.dataset.id);
                if (e.target.checked) {
                    if (!state.selectedObjects.includes(id)) state.selectedObjects.push(id);
                } else {
                    state.selectedObjects = state.selectedObjects.filter(sid => sid !== id);
                }
                this.handleCalcUpdate();
            });
        });
    }

    updateLabObjectInputs(dim) {
        const type = document.getElementById('lab-obj-type').value;
        const container = document.getElementById('lab-obj-inputs');
        const is3d = dim === '3D';

        let html = '';
        const numInput = (id, val, label) => `<span>${label}</span><input type="number" id="${id}" value="${val}" step="0.5" style="width:50px;">`;

        switch (type) {
            case 'point':
                html = `
                    <label>Coordenadas del Punto:</label>
                    <div class="vector-input">
                        ${numInput('lab-px', 1, 'x')}
                        ${numInput('lab-py', 2, 'y')}
                        ${is3d ? numInput('lab-pz', 1, 'z') : ''}
                    </div>
                `;
                break;

            case 'vector':
                html = `
                    <label>Componentes del Vector:</label>
                    <div class="vector-input">
                        ${numInput('lab-vx', 3, 'vx')}
                        ${numInput('lab-vy', 2, 'vy')}
                        ${is3d ? numInput('lab-vz', 1, 'vz') : ''}
                    </div>
                    <label style="margin-top:8px;">Origen (opcional):</label>
                    <div class="vector-input">
                        ${numInput('lab-ox', 0, 'ox')}
                        ${numInput('lab-oy', 0, 'oy')}
                        ${is3d ? numInput('lab-oz', 0, 'oz') : ''}
                    </div>
                `;
                break;

            case 'segment':
                html = `
                    <label>Punto Inicial (A):</label>
                    <div class="vector-input">
                        ${numInput('lab-x1', 0, 'x₁')}
                        ${numInput('lab-y1', 0, 'y₁')}
                        ${is3d ? numInput('lab-z1', 0, 'z₁') : ''}
                    </div>
                    <label style="margin-top:8px;">Punto Final (B):</label>
                    <div class="vector-input">
                        ${numInput('lab-x2', 3, 'x₂')}
                        ${numInput('lab-y2', 2, 'y₂')}
                        ${is3d ? numInput('lab-z2', 1, 'z₂') : ''}
                    </div>
                `;
                break;

            case 'line':
                html = `
                    <label>Punto en la Recta:</label>
                    <div class="vector-input">
                        ${numInput('lab-lpx', 1, 'px')}
                        ${numInput('lab-lpy', 1, 'py')}
                        ${is3d ? numInput('lab-lpz', 0, 'pz') : ''}
                    </div>
                    <label style="margin-top:8px;">Vector Director:</label>
                    <div class="vector-input">
                        ${numInput('lab-ldx', 2, 'dx')}
                        ${numInput('lab-ldy', 1, 'dy')}
                        ${is3d ? numInput('lab-ldz', 1, 'dz') : ''}
                    </div>
                `;
                break;

            case 'plane':
                html = `
                    <label>Ecuación: Ax + By + Cz + D = 0</label>
                    <div class="vector-input">
                        ${numInput('lab-pA', 1, 'A')}
                        ${numInput('lab-pB', 1, 'B')}
                        ${numInput('lab-pC', 1, 'C')}
                        ${numInput('lab-pD', -3, 'D')}
                    </div>
                `;
                break;
        }

        container.innerHTML = html;
    }

    addLabObject(dim) {
        const type = document.getElementById('lab-obj-type').value;
        const state = dim === '2D' ? this.lab2dState : this.lab3dState;
        const is3d = dim === '3D';

        const getVal = (id) => parseFloat(document.getElementById(id)?.value) || 0;

        let obj = { id: state.nextId++, type };

        switch (type) {
            case 'point':
                obj.x = getVal('lab-px');
                obj.y = getVal('lab-py');
                if (is3d) obj.z = getVal('lab-pz');
                break;

            case 'vector':
                obj.vx = getVal('lab-vx');
                obj.vy = getVal('lab-vy');
                obj.ox = getVal('lab-ox');
                obj.oy = getVal('lab-oy');
                if (is3d) {
                    obj.vz = getVal('lab-vz');
                    obj.oz = getVal('lab-oz');
                }
                break;

            case 'segment':
                obj.x1 = getVal('lab-x1');
                obj.y1 = getVal('lab-y1');
                obj.x2 = getVal('lab-x2');
                obj.y2 = getVal('lab-y2');
                if (is3d) {
                    obj.z1 = getVal('lab-z1');
                    obj.z2 = getVal('lab-z2');
                }
                break;

            case 'line':
                obj.px = getVal('lab-lpx');
                obj.py = getVal('lab-lpy');
                obj.dx = getVal('lab-ldx');
                obj.dy = getVal('lab-ldy');
                if (is3d) {
                    obj.pz = getVal('lab-lpz');
                    obj.dz = getVal('lab-ldz');
                }
                break;

            case 'plane':
                obj.A = getVal('lab-pA');
                obj.B = getVal('lab-pB');
                obj.C = getVal('lab-pC');
                obj.D = getVal('lab-pD');
                break;
        }

        state.objects.push(obj);
        this.renderLabControls(dim);
        this.handleCalcUpdate();
    }

    performLabCalculation(dim) {
        const state = dim === '2D' ? this.lab2dState : this.lab3dState;
        const calcType = state.selectedCalc;
        const selected = state.selectedObjects;
        const objects = state.objects.filter(o => selected.includes(o.id));

        let result = '';

        if (calcType === 'none' || objects.length === 0) {
            this.renderMath(`<p style="color:#888;">Agrega objetos y selecciona un cálculo para ver los resultados.</p>`);
            return;
        }

        switch (calcType) {
            case 'dist-points': {
                const points = objects.filter(o => o.type === 'point');
                if (points.length < 2) {
                    result = '<p style="color:#ff8800;">Selecciona al menos 2 puntos.</p>';
                } else {
                    const p1 = points[0], p2 = points[1];
                    const dx = p2.x - p1.x, dy = p2.y - p1.y;
                    const dz = (p2.z || 0) - (p1.z || 0);
                    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
                    result = `
                        <strong>Distancia entre Puntos:</strong><br>
                        $P_1 = (${p1.x}, ${p1.y}${dim === '3D' ? `, ${p1.z}` : ''})$<br>
                        $P_2 = (${p2.x}, ${p2.y}${dim === '3D' ? `, ${p2.z}` : ''})$<br><br>
                        $d = \\sqrt{(${dx})^2 + (${dy})^2 ${dim === '3D' ? `+ (${dz})^2` : ''}}$<br>
                        $d = \\sqrt{${(dx * dx + dy * dy + dz * dz).toFixed(2)}} = \\mathbf{${dist.toFixed(4)}}$
                    `;
                }
                break;
            }

            case 'dist-point-line': {
                const points = objects.filter(o => o.type === 'point');
                const lines = objects.filter(o => o.type === 'line');
                if (points.length < 1 || lines.length < 1) {
                    result = '<p style="color:#ff8800;">Selecciona 1 punto y 1 recta.</p>';
                } else {
                    const P = points[0], L = lines[0];
                    const w = { x: P.x - L.px, y: P.y - L.py, z: (P.z || 0) - (L.pz || 0) };
                    const v = { x: L.dx, y: L.dy, z: L.dz || 0 };
                    const cross = {
                        x: w.y * v.z - w.z * v.y,
                        y: w.z * v.x - w.x * v.z,
                        z: w.x * v.y - w.y * v.x
                    };
                    const crossMag = Math.sqrt(cross.x ** 2 + cross.y ** 2 + cross.z ** 2);
                    const vMag = Math.sqrt(v.x ** 2 + v.y ** 2 + v.z ** 2);
                    const dist = vMag === 0 ? 0 : crossMag / vMag;
                    result = `
                        <strong>Distancia Punto-Recta:</strong><br>
                        $P = (${P.x}, ${P.y}${dim === '3D' ? `, ${P.z || 0}` : ''})$<br>
                        Recta: $P_0 = (${L.px}, ${L.py}${dim === '3D' ? `, ${L.pz || 0}` : ''})$, $\\vec{v} = \\langle ${L.dx}, ${L.dy}${dim === '3D' ? `, ${L.dz || 0}` : ''} \\rangle$<br><br>
                        $d = \\frac{\\|\\vec{w} \\times \\vec{v}\\|}{\\|\\vec{v}\\|} = \\frac{${crossMag.toFixed(4)}}{${vMag.toFixed(4)}} = \\mathbf{${dist.toFixed(4)}}$
                    `;
                }
                break;
            }

            case 'dist-point-plane': {
                const points = objects.filter(o => o.type === 'point');
                const planes = objects.filter(o => o.type === 'plane');
                if (points.length < 1 || planes.length < 1) {
                    result = '<p style="color:#ff8800;">Selecciona 1 punto y 1 plano.</p>';
                } else {
                    const P = points[0], pl = planes[0];
                    const num = Math.abs(pl.A * P.x + pl.B * P.y + pl.C * (P.z || 0) + pl.D);
                    const den = Math.sqrt(pl.A ** 2 + pl.B ** 2 + pl.C ** 2);
                    const dist = den === 0 ? 0 : num / den;
                    result = `
                        <strong>Distancia Punto-Plano:</strong><br>
                        $P = (${P.x}, ${P.y}, ${P.z || 0})$<br>
                        Plano: $${pl.A}x + ${pl.B}y + ${pl.C}z + ${pl.D} = 0$<br><br>
                        $d = \\frac{|${pl.A}(${P.x}) + ${pl.B}(${P.y}) + ${pl.C}(${P.z || 0}) + ${pl.D}|}{\\sqrt{${pl.A}^2 + ${pl.B}^2 + ${pl.C}^2}}$<br>
                        $d = \\frac{${num.toFixed(4)}}{${den.toFixed(4)}} = \\mathbf{${dist.toFixed(4)}}$
                    `;
                }
                break;
            }

            case 'angle-vectors':
            case 'angle-segments': {
                const vecs = objects.filter(o => o.type === 'vector' || o.type === 'segment');
                if (vecs.length < 2) {
                    result = '<p style="color:#ff8800;">Selecciona al menos 2 vectores o segmentos.</p>';
                } else {
                    const getDir = (obj) => {
                        if (obj.type === 'vector') return { x: obj.vx, y: obj.vy, z: obj.vz || 0 };
                        return { x: obj.x2 - obj.x1, y: obj.y2 - obj.y1, z: (obj.z2 || 0) - (obj.z1 || 0) };
                    };
                    const u = getDir(vecs[0]), v = getDir(vecs[1]);
                    const dot = u.x * v.x + u.y * v.y + u.z * v.z;
                    const magU = Math.sqrt(u.x ** 2 + u.y ** 2 + u.z ** 2);
                    const magV = Math.sqrt(v.x ** 2 + v.y ** 2 + v.z ** 2);
                    const cosTheta = (magU * magV) === 0 ? 0 : dot / (magU * magV);
                    const theta = Math.acos(Math.min(Math.max(cosTheta, -1), 1)) * 180 / Math.PI;
                    result = `
                        <strong>Ángulo entre Vectores:</strong><br>
                        $\\vec{u} = \\langle ${u.x}, ${u.y}${dim === '3D' ? `, ${u.z}` : ''} \\rangle$<br>
                        $\\vec{v} = \\langle ${v.x}, ${v.y}${dim === '3D' ? `, ${v.z}` : ''} \\rangle$<br><br>
                        $\\cos\\theta = \\frac{\\vec{u} \\cdot \\vec{v}}{\\|\\vec{u}\\|\\|\\vec{v}\\|} = \\frac{${dot.toFixed(4)}}{(${magU.toFixed(4)})(${magV.toFixed(4)})} = ${cosTheta.toFixed(4)}$<br>
                        $\\theta = \\arccos(${cosTheta.toFixed(4)}) = \\mathbf{${theta.toFixed(2)}°}$
                    `;

                    // Draw angle arc in 2D
                    if (dim === '2D') {
                        this.viz2d.drawAngleBetween(u, v, '#ffff00');
                    }
                }
                break;
            }

            case 'angle-lines': {
                const lines = objects.filter(o => o.type === 'line');
                if (lines.length < 2) {
                    result = '<p style="color:#ff8800;">Selecciona al menos 2 rectas.</p>';
                } else {
                    const u = { x: lines[0].dx, y: lines[0].dy, z: lines[0].dz || 0 };
                    const v = { x: lines[1].dx, y: lines[1].dy, z: lines[1].dz || 0 };
                    const dot = u.x * v.x + u.y * v.y + u.z * v.z;
                    const magU = Math.sqrt(u.x ** 2 + u.y ** 2 + u.z ** 2);
                    const magV = Math.sqrt(v.x ** 2 + v.y ** 2 + v.z ** 2);
                    const cosTheta = (magU * magV) === 0 ? 0 : Math.abs(dot) / (magU * magV);
                    const theta = Math.acos(Math.min(Math.max(cosTheta, -1), 1)) * 180 / Math.PI;
                    result = `
                        <strong>Ángulo entre Rectas:</strong><br>
                        $\\vec{d_1} = \\langle ${u.x}, ${u.y}${dim === '3D' ? `, ${u.z}` : ''} \\rangle$<br>
                        $\\vec{d_2} = \\langle ${v.x}, ${v.y}${dim === '3D' ? `, ${v.z}` : ''} \\rangle$<br><br>
                        $\\cos\\theta = \\frac{|\\vec{d_1} \\cdot \\vec{d_2}|}{\\|\\vec{d_1}\\|\\|\\vec{d_2}\\|} = ${cosTheta.toFixed(4)}$<br>
                        $\\theta = \\mathbf{${theta.toFixed(2)}°}$
                    `;
                }
                break;
            }

            case 'dist-lines': {
                const lines = objects.filter(o => o.type === 'line');
                if (lines.length < 2) {
                    result = '<p style="color:#ff8800;">Selecciona al menos 2 rectas.</p>';
                } else {
                    const L1 = lines[0], L2 = lines[1];
                    const d1 = { x: L1.dx, y: L1.dy, z: L1.dz || 0 };
                    const d2 = { x: L2.dx, y: L2.dy, z: L2.dz || 0 };
                    const cross = {
                        x: d1.y * d2.z - d1.z * d2.y,
                        y: d1.z * d2.x - d1.x * d2.z,
                        z: d1.x * d2.y - d1.y * d2.x
                    };
                    const crossMag = Math.sqrt(cross.x ** 2 + cross.y ** 2 + cross.z ** 2);

                    if (crossMag < 0.0001) {
                        // Parallel lines - calculate distance
                        const w = { x: L2.px - L1.px, y: L2.py - L1.py, z: (L2.pz || 0) - (L1.pz || 0) };
                        const crossW = {
                            x: w.y * d1.z - w.z * d1.y,
                            y: w.z * d1.x - w.x * d1.z,
                            z: w.x * d1.y - w.y * d1.x
                        };
                        const crossWMag = Math.sqrt(crossW.x ** 2 + crossW.y ** 2 + crossW.z ** 2);
                        const d1Mag = Math.sqrt(d1.x ** 2 + d1.y ** 2 + d1.z ** 2);
                        const dist = d1Mag === 0 ? 0 : crossWMag / d1Mag;
                        result = `
                            <strong>Distancia entre Rectas Paralelas:</strong><br>
                            Las rectas son paralelas.<br>
                            $d = \\frac{\\|\\vec{w} \\times \\vec{d_1}\\|}{\\|\\vec{d_1}\\|} = \\mathbf{${dist.toFixed(4)}}$
                        `;
                    } else {
                        // Skew lines (3D) - use formula
                        const w = { x: L2.px - L1.px, y: L2.py - L1.py, z: (L2.pz || 0) - (L1.pz || 0) };
                        const num = Math.abs(w.x * cross.x + w.y * cross.y + w.z * cross.z);
                        const dist = num / crossMag;
                        result = `
                            <strong>Distancia entre Rectas Alabeadas:</strong><br>
                            Las rectas no son paralelas ni se intersectan.<br>
                            $d = \\frac{|(\\vec{P_2} - \\vec{P_1}) \\cdot (\\vec{d_1} \\times \\vec{d_2})|}{\\|\\vec{d_1} \\times \\vec{d_2}\\|}$<br>
                            $d = \\frac{${num.toFixed(4)}}{${crossMag.toFixed(4)}} = \\mathbf{${dist.toFixed(4)}}$
                        `;
                    }
                }
                break;
            }

            case 'proj-vector': {
                const vecs = objects.filter(o => o.type === 'vector');
                if (vecs.length < 1) {
                    result = '<p style="color:#ff8800;">Selecciona al menos 1 vector.</p>';
                } else {
                    const v = vecs[0];
                    const projX = v.vx;
                    const projY = v.vy;
                    const projZ = v.vz || 0;
                    result = `
                        <strong>Proyecciones del Vector sobre Ejes:</strong><br>
                        $\\vec{v} = \\langle ${v.vx}, ${v.vy}${dim === '3D' ? `, ${v.vz || 0}` : ''} \\rangle$<br><br>
                        <strong>Proyección sobre eje X:</strong> $\\text{proj}_x(\\vec{v}) = ${projX}$ (vector $\\langle ${projX}, 0${dim === '3D' ? ', 0' : ''} \\rangle$)<br>
                        <strong>Proyección sobre eje Y:</strong> $\\text{proj}_y(\\vec{v}) = ${projY}$ (vector $\\langle 0, ${projY}${dim === '3D' ? ', 0' : ''} \\rangle$)<br>
                        ${dim === '3D' ? `<strong>Proyección sobre eje Z:</strong> $\\text{proj}_z(\\vec{v}) = ${projZ}$ (vector $\\langle 0, 0, ${projZ} \\rangle$)<br>` : ''}
                        <br><strong>Magnitud:</strong> $\\|\\vec{v}\\| = ${Math.sqrt(projX ** 2 + projY ** 2 + projZ ** 2).toFixed(4)}$
                    `;

                    // Draw projections
                    if (dim === '2D') {
                        this.viz2d.drawVector({ x: projX, y: 0, startX: v.ox || 0, startY: v.oy || 0 }, '#ff8800', 'proj_x', { dashed: true, width: 2 });
                        this.viz2d.drawVector({ x: 0, y: projY, startX: v.ox || 0, startY: v.oy || 0 }, '#0088ff', 'proj_y', { dashed: true, width: 2 });
                    }
                }
                break;
            }

            default:
                result = '<p style="color:#888;">Cálculo no implementado.</p>';
        }

        this.renderMath(result);
    }
}
function bootApp() {
    window.app = new App();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootApp);
} else {
    bootApp();
}
