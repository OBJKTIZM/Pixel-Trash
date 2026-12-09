import * as THREE from 'three';
import { regroup } from '../../util.js';
import { madeOf } from '../wear.js';

// Helpers the mail pieces share, from src/props/mail.js in Trailer Park Simulator.

// A flat sheet: its four edges share one material, then front and back.
export const SHEET = [0, 0, 1, 2, 0, 0];
export const sheetGeo = (...args) => regroup(new THREE.BoxGeometry(...args), SHEET);

// Rows of grey bars standing in for handwriting or print.
export function lines(ctx, x, y, widths, gap = 11) {
  widths.forEach((w, i) => ctx.fillRect(x, y + i * gap, w, 4));
}

export const paper = (map) => new THREE.MeshStandardMaterial({ ...madeOf('paper'), map, roughness: 0.85 });
export const plainPaper = (color) => new THREE.MeshStandardMaterial({ ...madeOf('paper'), color, roughness: 0.9 });
export const sheet = (edge, front, back) => [edge, front, back];
