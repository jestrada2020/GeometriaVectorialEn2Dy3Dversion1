/**
 * 3D Visualization Module
 * Handles drawing vectors in 3D space using Three.js
 */
const THREE = window.THREE || null;
const OrbitControls = THREE && THREE.OrbitControls ? THREE.OrbitControls : null;

class Viz3D {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.isAvailable = !!THREE && !!this.container;

        if (!this.isAvailable) {
            if (this.container) {
                this.container.innerHTML = '<div style="padding:12px; color:#ffb347; font-size:0.9rem;">Three.js no est&aacute; disponible. Verifica la conexi&oacute;n o carga los scripts externos.</div>';
            }
            return;
        }
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x050510);

        // Camera
        this.camera = new THREE.PerspectiveCamera(75, this.container.clientWidth / this.container.clientHeight, 0.1, 1000);
        this.camera.position.set(5, 5, 8);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.container.appendChild(this.renderer.domElement);

        // Controls
        this.controls = OrbitControls ? new OrbitControls(this.camera, this.renderer.domElement) : null;
        if (this.controls) this.controls.enableDamping = true;

        // Lighting
        const ambientLight = new THREE.AmbientLight(0x404040, 2);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
        directionalLight.position.set(5, 10, 7);
        this.scene.add(directionalLight);

        // Grid Helper
        const gridHelper = new THREE.GridHelper(20, 20, 0x444444, 0x111111);
        this.scene.add(gridHelper);

        // Axis Helper
        this.axesHelper = new THREE.AxesHelper(2);
        this.scene.add(this.axesHelper);

        this.vectors = [];

        // Labels
        this.labels = {
            x: this.createLabel('X', '#ff0000'),
            y: this.createLabel('Y', '#00ff00'),
            z: this.createLabel('Z', '#0000ff')
        };

        // Animation Loop
        this.animate = this.animate.bind(this);
        this.animate();

        // Resize
        window.addEventListener('resize', () => {
            if (this.container) {
                this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
                this.camera.updateProjectionMatrix();
                this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
            }
        });
    }

    createLabel(text, color) {
        const div = document.createElement('div');
        div.className = 'axis-label';
        div.textContent = text;
        div.style.color = color;
        div.style.position = 'absolute';
        div.style.fontWeight = 'bold';
        div.style.textShadow = '0 0 2px black';
        div.style.pointerEvents = 'none';
        this.container.parentElement.style.position = 'relative'; // Ensure parent is relative
        this.container.appendChild(div);
        return div;
    }

    updateLabels() {
        if (!this.isAvailable) return;
        const padding = 2.2; // Distance from center
        const positions = {
            x: new THREE.Vector3(padding, 0, 0),
            y: new THREE.Vector3(0, padding, 0),
            z: new THREE.Vector3(0, 0, padding)
        };

        for (const [axis, pos] of Object.entries(positions)) {
            const label = this.labels[axis];
            if (!this.axesHelper.visible) {
                label.style.display = 'none';
                continue;
            }

            // Project 3D vector to 2D screen
            pos.project(this.camera);

            // Convert to CSS coordinates
            const x = (pos.x * .5 + .5) * this.container.clientWidth;
            const y = (pos.y * -.5 + .5) * this.container.clientHeight;

            // Check if visible (approx)
            if (pos.z < 1) { // Behind camera check
                label.style.display = 'block';
                label.style.left = `${x}px`;
                label.style.top = `${y}px`;
            } else {
                label.style.display = 'none';
            }
        }
    }

    animate() {
        if (!this.isAvailable) return;
        requestAnimationFrame(this.animate);
        if (this.controls) this.controls.update();
        this.renderer.render(this.scene, this.camera);
        this.updateLabels();
    }

    setAxesVisible(visible) {
        if (!this.isAvailable) return;
        this.axesHelper.visible = visible;
        // Labels update automatically in animate
    }

    clear() {
        if (!this.isAvailable) return;
        // Remove old vectors
        this.vectors.forEach(v => this.scene.remove(v));
        this.vectors = [];
    }

    drawVector(v, color = 0x00f2ff, label = '') {
        if (!this.isAvailable) return;
        // v has x, y, z (components). Optional startX, startY, startZ (origin)
        const start = new THREE.Vector3(v.startX || 0, v.startY || 0, v.startZ || 0);
        const end = new THREE.Vector3((v.startX || 0) + v.x, (v.startY || 0) + v.y, (v.startZ || 0) + v.z);
        const direction = new THREE.Vector3().subVectors(end, start);
        const length = direction.length();

        // Normalize direction for arrow helper
        direction.normalize();

        const arrowHelper = new THREE.ArrowHelper(direction, start, length, color, 0.4, 0.2);

        // Make line thicker (Three.js lines are always 1px usually, but ArrowHelper is solid)
        // We can add a cylinder for "thick" look if desired, but ArrowHelper is standard

        this.scene.add(arrowHelper);
        this.vectors.push(arrowHelper);
    }

    drawBox(v, color = 0xffffff, opacity = 1.0) {
        if (!this.isAvailable) return;
        // Draw a bounding box from origin to point v(x,y,z) to visualize components
        const material = new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: opacity });
        const points = [];
        const x = v.x, y = v.y, z = v.z;

        // Base rectangle on xy plane (z=0)
        points.push(new THREE.Vector3(0, 0, 0));
        points.push(new THREE.Vector3(x, 0, 0));
        points.push(new THREE.Vector3(x, y, 0));
        points.push(new THREE.Vector3(0, y, 0));
        points.push(new THREE.Vector3(0, 0, 0));

        // Top rectangle on z=z
        points.push(new THREE.Vector3(0, 0, z));
        points.push(new THREE.Vector3(x, 0, z));
        points.push(new THREE.Vector3(x, y, z));
        points.push(new THREE.Vector3(0, y, z));
        points.push(new THREE.Vector3(0, 0, z));

        // Connecting lines - Draw all explicit segments
        const segments = [
            // Vertical pillars
            [x, 0, 0, x, 0, z],
            [x, y, 0, x, y, z],
            [0, y, 0, 0, y, z],
            [0, 0, 0, 0, 0, z],
            // Top Frame
            [0, 0, z, x, 0, z],
            [x, 0, z, x, y, z],
            [x, y, z, 0, y, z],
            [0, y, z, 0, 0, z],
            // Bottom Frame
            [0, 0, 0, x, 0, 0],
            [x, 0, 0, x, y, 0],
            [x, y, 0, 0, y, 0],
            [0, y, 0, 0, 0, 0]
        ];

        // We can use LineSegments for better performance
        const segmentPoints = [];
        segments.forEach(p => {
            segmentPoints.push(new THREE.Vector3(p[0], p[1], p[2]));
            segmentPoints.push(new THREE.Vector3(p[3], p[4], p[5]));
        });

        const geometry = new THREE.BufferGeometry().setFromPoints(segmentPoints);
        const lineSegments = new THREE.LineSegments(geometry, material);

        this.scene.add(lineSegments);
        this.vectors.push(lineSegments);
    }

    drawPlane(axis, value, color = 0xffffff, size = 10, opacity = 0.2) {
        if (!this.isAvailable) return;
        // Create a transparent plane geometry
        const geometry = new THREE.PlaneGeometry(size, size);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: opacity,
            depthWrite: false // Important for transparency ordering
        });
        const plane = new THREE.Mesh(geometry, material);

        // Position and rotate based on axis
        // PlaneGeometry is created on XY plane by default
        if (axis === 'x') {
            // Plane x=k (Parallel to YZ)
            plane.rotation.y = Math.PI / 2;
            plane.position.set(value, 0, 0);
        } else if (axis === 'y') {
            // Plane y=k (Parallel to XZ)
            plane.rotation.x = -Math.PI / 2;
            plane.position.set(0, value, 0);
        } else if (axis === 'z') {
            // Plane z=k (Parallel to XY)
            // No rotation needed, default matches XY orientation?
            // Actually PlaneGeometry is in XY plane.
            // If we want z=k, we just move it in Z? YES.
            plane.position.set(0, 0, value);
        }

        // Add border for visibility
        const edges = new THREE.EdgesGeometry(geometry);
        const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: 0.5 }));
        plane.add(line);

        this.scene.add(plane);
        this.vectors.push(plane);
    }

    drawPoint(p, color = 0xffffff, label = '') {
        if (!this.isAvailable) return;
        const geometry = new THREE.SphereGeometry(0.15, 16, 16);
        const material = new THREE.MeshBasicMaterial({ color: color });
        const sphere = new THREE.Mesh(geometry, material);
        sphere.position.set(p.x, p.y, p.z);
        this.scene.add(sphere);
        this.vectors.push(sphere);

        // Draw projection lines (dashed)
        const dashMat = new THREE.LineDashedMaterial({ color: color, dashSize: 0.2, gapSize: 0.1, opacity: 0.5, transparent: true });

        // Line to XY plane (z=0)
        const ptsZ = [new THREE.Vector3(p.x, p.y, p.z), new THREE.Vector3(p.x, p.y, 0)];
        const geoZ = new THREE.BufferGeometry().setFromPoints(ptsZ);
        const lineZ = new THREE.Line(geoZ, dashMat);
        lineZ.computeLineDistances();
        this.scene.add(lineZ);
        this.vectors.push(lineZ);

        // From (x,y,0) extend to X axis and Y axis
        const ptsX = [new THREE.Vector3(p.x, p.y, 0), new THREE.Vector3(p.x, 0, 0)]; // to X-axis projection? No, to (x,0,0)
        const geoX = new THREE.BufferGeometry().setFromPoints(ptsX);
        const lineX = new THREE.Line(geoX, dashMat);
        lineX.computeLineDistances();
        this.scene.add(lineX);
        this.vectors.push(lineX);

        const ptsY = [new THREE.Vector3(p.x, p.y, 0), new THREE.Vector3(0, p.y, 0)];
        const geoY = new THREE.BufferGeometry().setFromPoints(ptsY);
        const lineY = new THREE.Line(geoY, dashMat);
        lineY.computeLineDistances();
        this.scene.add(lineY);
        this.vectors.push(lineY);

        // Add label?
    }

    resetCamera() {
        if (!this.isAvailable) return;
        this.camera.position.set(5, 5, 8);
        this.camera.lookAt(0, 0, 0);
        if (this.controls) this.controls.reset();
    }

    drawCanonicalBasis() {
        if (!this.isAvailable) return;
        // Draw i, j, k vectors
        // i: (1,0,0) - Red/Orange
        // j: (0,1,0) - Green/Cyan
        // k: (0,0,1) - Blue/Purple
        this.drawVector({ x: 1, y: 0, z: 0 }, 0xffaa00); // i
        this.drawVector({ x: 0, y: 1, z: 0 }, 0x00aaff); // j
        this.drawVector({ x: 0, y: 0, z: 1 }, 0xaa00ff); // k
    }

    drawAngle(v1, v2, color = 0xffff00, radius = 2) {
        if (!this.isAvailable) return;
        const dir1 = new THREE.Vector3(v1.x, v1.y, (v1.z || 0)).normalize();
        const dir2 = new THREE.Vector3(v2.x, v2.y, (v2.z || 0)).normalize();

        // Handle parallel vectors
        // If dist is near 0 (same direction) or 2 (opposite direction but normalized so length is 1... wait, dist between normalized is at most 2)
        if (dir1.distanceTo(dir2) < 0.001) return;

        // Interpolate points
        const points = [];
        const divisions = 30;

        for (let i = 0; i <= divisions; i++) {
            const t = i / divisions;
            // Linear Interpolation followed by Normalization = Slerp on unit sphere
            const v = new THREE.Vector3().copy(dir1).lerp(dir2, t).normalize().multiplyScalar(radius);
            points.push(v);
        }

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ color: color, linewidth: 2 });
        const arc = new THREE.Line(geometry, material);
        this.scene.add(arc);
        this.vectors.push(arc);
    }

    drawLineThrough(p1, p2, color = 0xffffff, opacity = 1.0) {
        if (!this.isAvailable) return;
        // Draw a line passing through p1 and p2 extending "infinitely" (large range)
        const start = new THREE.Vector3(p1.x, p1.y, p1.z || 0);
        const end = new THREE.Vector3(p2.x, p2.y, p2.z || 0);

        // Direction vector
        const direction = new THREE.Vector3().subVectors(end, start);
        if (direction.lengthSq() < 0.0001) return; // Points too close to determine direction

        direction.normalize();

        const largeDist = 100; // Simulate infinity
        const pStart = new THREE.Vector3().copy(start).addScaledVector(direction, -largeDist);
        const pEnd = new THREE.Vector3().copy(start).addScaledVector(direction, largeDist);

        const points = [pStart, pEnd];
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ color: color, opacity: opacity, transparent: opacity < 1 });
        const line = new THREE.Line(geometry, material);

        this.scene.add(line);
        this.vectors.push(line);
    }

    drawPlaneThroughPoints(p1, p2, p3, color = 0x88ccff, opacity = 0.4) {
        if (!this.isAvailable) return;
        // ... (vector setup)

        const v1 = new THREE.Vector3(p1.x, p1.y, p1.z || 0);
        const v2 = new THREE.Vector3(p2.x, p2.y, p2.z || 0);
        const v3 = new THREE.Vector3(p3.x, p3.y, p3.z || 0);

        // Vectors on plane
        const u = new THREE.Vector3().subVectors(v2, v1);
        const v = new THREE.Vector3().subVectors(v3, v1);
        const normal = new THREE.Vector3().crossVectors(u, v).normalize();

        if (normal.lengthSq() < 0.0001) return; // Points are collinear

        // Center roughly at the average
        const center = new THREE.Vector3().add(v1).add(v2).add(v3).divideScalar(3);

        // Calculate dynamic size based on spread
        const maxDist = Math.max(v1.distanceTo(center), v2.distanceTo(center), v3.distanceTo(center));
        const size = Math.max(10, maxDist * 3); // Minimum size 10, or 3x the spread

        // Plane Geometry
        const geometry = new THREE.PlaneGeometry(size, size);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: opacity,
            depthWrite: false
        });
        const plane = new THREE.Mesh(geometry, material);

        // Align plane to normal
        // PlaneGeometry is on XY plane (normal (0,0,1))
        // We need to rotate it so its normal matches our calculated normal.
        plane.lookAt(normal.clone().add(center)); // lookAt aligns +Z with target.
        // But lookAt aligns the *object's* +Z. Plane normal is +Z. So looking at (center + normal) should work?
        // Wait, PlaneGeometry normal is Z. If we place plane at center, and lookAt(center + normal), 
        // the plane's Z axis points to center+normal. Yes.

        plane.position.copy(center);
        plane.lookAt(center.clone().add(normal));

        this.scene.add(plane);
        this.vectors.push(plane);

        // Add a grid helper on the plane if possible?
        // Or just wireframe
        const wireframe = new THREE.WireframeGeometry(geometry);
        const line = new THREE.LineSegments(wireframe, new THREE.LineBasicMaterial({ color: color, opacity: 0.5, transparent: true }));
        // Wireframe needs separate positioning/rotation or added as child
        plane.add(line);
    }
}
window.Viz3D = Viz3D;
