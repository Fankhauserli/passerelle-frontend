export interface Vec3 {
	x: number;
	y: number;
	z: number;
}

export interface ProjectedPoint {
	sx: number;
	sy: number;
	depth: number;
	scale: number;
}

export interface OrbitState {
	yaw: number;
	pitch: number;
	distance: number;
}

export function projectPoint(
	p: Vec3,
	orbit: OrbitState,
	width: number,
	height: number,
	fov = 480
): ProjectedPoint {
	const cy = Math.cos(orbit.yaw);
	const sy = Math.sin(orbit.yaw);
	const cp = Math.cos(orbit.pitch);
	const sp = Math.sin(orbit.pitch);

	// Rotate around Y (yaw)
	const x1 = p.x * cy - p.z * sy;
	const z1 = p.x * sy + p.z * cy;
	// Rotate around X (pitch)
	const y2 = p.y * cp - z1 * sp;
	const z2 = p.y * sp + z1 * cp;

	const depth = orbit.distance - z2;
	const safeDepth = Math.max(0.8, depth);
	const scale = fov / safeDepth;
	return {
		sx: width * 0.5 + x1 * scale,
		sy: height * 0.5 - y2 * scale,
		depth: z2,
		scale
	};
}

export function drawArrow2D(
	ctx: CanvasRenderingContext2D,
	x1: number,
	y1: number,
	x2: number,
	y2: number,
	color: string,
	lineWidth = 2.2,
	label?: string,
	labelBg?: string
): void {
	const dx = x2 - x1;
	const dy = y2 - y1;
	const len = Math.hypot(dx, dy);
	if (len < 2) return;
	const ang = Math.atan2(dy, dx);
	const headLen = Math.min(11, Math.max(6, len * 0.25));

	ctx.save();
	ctx.strokeStyle = color;
	ctx.fillStyle = color;
	ctx.lineWidth = lineWidth;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(x1, y1);
	ctx.lineTo(x2, y2);
	ctx.stroke();

	ctx.beginPath();
	ctx.moveTo(x2, y2);
	ctx.lineTo(x2 - headLen * Math.cos(ang - 0.4), y2 - headLen * Math.sin(ang - 0.4));
	ctx.lineTo(x2 - headLen * Math.cos(ang + 0.4), y2 - headLen * Math.sin(ang + 0.4));
	ctx.closePath();
	ctx.fill();

	if (label) {
		ctx.font = '600 12px "JetBrains Mono Variable", "JetBrains Mono", monospace';
		const tx = x2 + Math.cos(ang) * 14;
		const ty = y2 + Math.sin(ang) * 14;
		const metrics = ctx.measureText(label);
		if (labelBg) {
			ctx.fillStyle = labelBg;
			ctx.fillRect(tx - metrics.width / 2 - 4, ty - 8, metrics.width + 8, 16);
		}
		ctx.fillStyle = color;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(label, tx, ty);
	}
	ctx.restore();
}

export function attachOrbitDrag(
	el: HTMLElement,
	orbit: OrbitState,
	onUpdate: () => void,
	minDist = 4,
	maxDist = 18
): () => void {
	let dragging = false;
	let lastX = 0;
	let lastY = 0;

	const onDown = (e: PointerEvent) => {
		dragging = true;
		lastX = e.clientX;
		lastY = e.clientY;
		el.setPointerCapture?.(e.pointerId);
	};
	const onMove = (e: PointerEvent) => {
		if (!dragging) return;
		const dx = e.clientX - lastX;
		const dy = e.clientY - lastY;
		lastX = e.clientX;
		lastY = e.clientY;
		orbit.yaw += dx * 0.009;
		orbit.pitch = Math.max(-1.45, Math.min(1.45, orbit.pitch + dy * 0.009));
		onUpdate();
	};
	const onUp = (e: PointerEvent) => {
		dragging = false;
		el.releasePointerCapture?.(e.pointerId);
	};
	const onWheel = (e: WheelEvent) => {
		e.preventDefault();
		orbit.distance = Math.max(minDist, Math.min(maxDist, orbit.distance + e.deltaY * 0.006));
		onUpdate();
	};

	el.addEventListener('pointerdown', onDown);
	el.addEventListener('pointermove', onMove);
	el.addEventListener('pointerup', onUp);
	el.addEventListener('pointercancel', onUp);
	el.addEventListener('wheel', onWheel, { passive: false });

	return () => {
		el.removeEventListener('pointerdown', onDown);
		el.removeEventListener('pointermove', onMove);
		el.removeEventListener('pointerup', onUp);
		el.removeEventListener('pointercancel', onUp);
		el.removeEventListener('wheel', onWheel);
	};
}
