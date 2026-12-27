/*
 * Copyright 2026 Jason Figge
 *
 * This file is part of Chip Hippo.
 *
 * Chip Hippo is free software: you can redistribute it and/or modify it under
 * the terms of the GNU General Public License as published by the Free
 * Software Foundation, either version 3 of the License, or (at your option)
 * any later version.
 *
 * Chip Hippo is distributed in the hope that it will be useful, but WITHOUT
 * ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or
 * FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for
 * more details.
 *
 * You should have received a copy of the GNU General Public License along
 * with Chip Hippo. If not, see <https://www.gnu.org/licenses/>.
 */

// annotation-style.js — the look a label or note can be given (Feature 120):
// its type size, its text color and its background. Pure, so the document
// model, the 2D layer, the 3D scene and the Style dialog all read ONE set of
// limits and ONE palette.
//
// Every one of the three is OPTIONAL and its absence IS the default — the
// theme's text color, 12px type, and whatever the kind has always had behind it
// (nothing for a label, a tinted box for a note). A document saved before this
// existed is therefore already valid, and a value equal to the default is never
// stored: `annotationFontSize` answers null for it, so "back to 12" clears the
// field rather than pinning it.

/** The type size an annotation has always had, in world px (styles/app.css
    `.annotation-text`). */
export const ANNOTATION_FONT_DEFAULT = 12;
export const ANNOTATION_FONT_MIN = 8;
export const ANNOTATION_FONT_MAX = 48;

/**
 * The swatches the Style dialog offers for a text color or a background, by
 * the NAME the wire palette gives each colour (so a swatch's tooltip is the
 * same translated word — `wireColorLabel`). The STORED value is the hex, never
 * the name: the 3D view reads only `#rrggbb` / `rgb()` (scene3d/palette.js
 * `parseColor`), and a saved desk must not change colour with the theme. The
 * dark theme's wire colours, with black and white pulled to a true near-black
 * and near-white so a label can be read on either theme's desk.
 */
export const ANNOTATION_COLORS = Object.freeze({
  black: "#1a1a1a",
  white: "#f2f2f2",
  red: "#d04a4a",
  orange: "#d0804a",
  yellow: "#d0b04a",
  green: "#4aa04a",
  blue: "#4a6fd0",
  purple: "#9a5ad0",
});

/**
 * A stored type size, made safe: a finite number rounded and held to
 * MIN…MAX, or null when there is nothing to store (absent, not a number, or
 * the default itself).
 * @param {unknown} value
 * @returns {number|null}
 */
export function annotationFontSize(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const size = Math.round(
    Math.min(ANNOTATION_FONT_MAX, Math.max(ANNOTATION_FONT_MIN, value)),
  );
  return size === ANNOTATION_FONT_DEFAULT ? null : size;
}

/**
 * A stored text color or background, made safe: a trimmed non-empty string
 * (a CSS color — the desk lays it into a custom property as it is), or null
 * when there is nothing to store.
 * @param {unknown} value
 * @returns {string|null}
 */
export function annotationColorValue(value) {
  if (typeof value !== "string") return null;
  const color = value.trim();
  return color || null;
}
