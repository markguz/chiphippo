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

// The look a label or note can be given (Feature 120): its type size, text
// color and background. The pure limits (model/annotation-style.js), the two
// controls the Style card is built from (the css-color picker and a range with
// a unit), the card itself, and the controller edit behind it — one undo step.

import test from "node:test";
import assert from "node:assert/strict";

import { resetDom } from "./jsdom-setup.js";
import { DeskDoc } from "../model/desk-doc.js";
import { HistoryStore } from "../model/history-store.js";
import {
  ANNOTATION_COLORS,
  ANNOTATION_FONT_DEFAULT,
  ANNOTATION_FONT_MAX,
  ANNOTATION_FONT_MIN,
  annotationColorValue,
  annotationFontSize,
} from "../model/annotation-style.js";

const { DeskController } = await import("../components/desk-controller.js");
const { PopupManager } = await import("../popup-manager.js");
const { buildCssColorPicker } = await import("../components/color-swatches.js");
const { buildRangeControl } = await import("../components/range-control.js");
const { PartPropertiesDialog } = await import("../components/part-properties-dialog.js"); // prettier-ignore

// ── The pure limits ──────────────────────────────────────────────────────────

test("annotationFontSize: rounded, held to 8–48, and the default is never stored", () => {
  assert.equal(annotationFontSize(20), 20);
  assert.equal(annotationFontSize(19.6), 20);
  assert.equal(annotationFontSize(2), ANNOTATION_FONT_MIN);
  assert.equal(annotationFontSize(900), ANNOTATION_FONT_MAX);
  assert.equal(annotationFontSize(ANNOTATION_FONT_DEFAULT), null);
  assert.equal(annotationFontSize(12.2), null, "rounds onto the default");
  for (const junk of [undefined, null, "14", NaN, Infinity, {}, []]) {
    assert.equal(annotationFontSize(junk), null, `${String(junk)} stores nothing`); // prettier-ignore
  }
});

test("annotationColorValue: a trimmed string, or nothing", () => {
  assert.equal(annotationColorValue("  #d04a4a "), "#d04a4a");
  for (const none of ["", "   ", null, undefined, 12, {}]) {
    assert.equal(annotationColorValue(none), null);
  }
});

test("the palette is hex — the 3D view reads nothing else — and has every wire colour name", () => {
  assert.deepEqual(Object.keys(ANNOTATION_COLORS).sort(), [
    "black",
    "blue",
    "green",
    "orange",
    "purple",
    "red",
    "white",
    "yellow", // prettier-ignore
  ]);
  for (const hex of Object.values(ANNOTATION_COLORS)) {
    assert.match(hex, /^#[0-9a-f]{6}$/);
  }
});

// ── The controls ─────────────────────────────────────────────────────────────

const palette = [
  { value: "#d04a4a", label: "Red" },
  { value: "#4a6fd0", label: "Blue" },
];

function picker(value, picks) {
  return buildCssColorPicker({
    colors: palette,
    value,
    onPick: (v) => picks.push(v),
    noneLabel: "Default",
    customLabel: "Custom",
    ariaLabel: "Text colour",
  });
}

const selected = (row) =>
  [...row.querySelectorAll(".color-swatch--selected")].map(
    (b) => b.dataset.color ?? (b.type === "color" ? "custom" : "none"),
  );

test("css-color picker: none first, the palette, then a custom input; the current one is ringed", () => {
  resetDom();
  const row = picker("#4a6fd0", []);
  const kids = [...row.children];
  assert.equal(kids.length, 4);
  assert.ok(kids[0].classList.contains("color-swatch--none"));
  assert.equal(kids[3].type, "color");
  assert.deepEqual(selected(row), ["#4a6fd0"]);
  assert.deepEqual(selected(picker(null, [])), ["none"], "no value is none");
});

test("css-color picker: a click re-rings the row and picks; none picks null", () => {
  resetDom();
  const picks = [];
  const row = picker(null, picks);
  row.querySelector('[data-color="#d04a4a"]').click();
  assert.deepEqual(selected(row), ["#d04a4a"]);
  row.querySelector(".color-swatch--none").click();
  assert.deepEqual(selected(row), ["none"]);
  assert.deepEqual(picks, ["#d04a4a", null]);
});

test("css-color picker: a colour outside the palette rings the custom input, and the input picks live", () => {
  resetDom();
  const picks = [];
  const row = picker("#123456", picks);
  assert.deepEqual(selected(row), ["custom"]);
  assert.equal(row.querySelector("input[type=color]").value, "#123456");
  const input = row.querySelector("input[type=color]");
  input.value = "#abcdef";
  input.dispatchEvent(new window.Event("input"));
  assert.deepEqual(picks, ["#abcdef"]);
  assert.deepEqual(selected(row), ["custom"]);
});

test("range control: a valueUnit reads the figure out with its unit, not as a percent", () => {
  resetDom();
  const seen = [];
  const row = buildRangeControl(
    { key: "fontSize", min: 8, max: 48, valueUnit: "px" },
    12,
    (key, v) => seen.push([key, v]),
    "Text size",
  );
  assert.equal(row.querySelector(".properties-range-value").textContent, "12 px"); // prettier-ignore
  const input = row.querySelector("input[type=range]");
  input.value = "30";
  input.dispatchEvent(new window.Event("input"));
  assert.equal(row.querySelector(".properties-range-value").textContent, "30 px"); // prettier-ignore
  assert.deepEqual(seen, [["fontSize", 30]]);
});

test("Properties card: `universal: false` leaves off Name and Description", () => {
  while (PopupManager.isOpen()) PopupManager.close();
  resetDom();
  PartPropertiesDialog.open({
    title: "Label style",
    universal: false,
    fields: [{ key: "size", label: "Size", type: "range", min: 8, max: 48 }],
    values: { size: 12 },
    onChange: () => {},
  });
  const labels = [...document.querySelectorAll(".properties-label")].map((l) => l.textContent); // prettier-ignore
  assert.deepEqual(labels, ["Size"]);
  while (PopupManager.isOpen()) PopupManager.close();
});

// ── The Style card, end to end through the controller ────────────────────────

function bench(kind = "label") {
  while (PopupManager.isOpen()) PopupManager.close();
  resetDom();
  const doc = new DeskDoc(null);
  const ann = doc.addAnnotation(kind, 10, -8, "hello");
  const viewport = document.createElement("section");
  viewport.className = "desk-viewport";
  const surface = document.createElement("div");
  viewport.append(surface);
  document.body.append(viewport);
  const deskView = {
    surface,
    camera: { cx: 0, cy: 0, zoom: 1 },
    worldFromEvent: () => ({ x: 0, y: 0 }),
  };
  const controller = new DeskController({ viewport, deskView, deskDoc: doc });
  controller.loadDocument(doc.toJSON(), { history: new HistoryStore() });
  return { controller, surface, id: ann.id };
}

function openStyle(surface) {
  surface.querySelector(".annotation").dispatchEvent(
    new window.MouseEvent("contextmenu", { bubbles: true, clientX: 9, clientY: 9 }), // prettier-ignore
  );
  const item = [...document.querySelectorAll(".popup-menu-item")].find(
    (b) => b.textContent.trim() === "Style…",
  );
  assert.ok(item, "a Style… item on the annotation's menu");
  item.click();
}

function row(label) {
  const r = [...document.querySelectorAll(".properties-row")].find(
    (x) => x.querySelector(".properties-label")?.textContent === label,
  );
  assert.ok(r, `a "${label}" row`);
  return r;
}

const box = (surface) => surface.querySelector(".annotation");
const prop = (surface, name) => box(surface).style.getPropertyValue(name);

test("the annotation's menu opens a Style card: size, text colour, background — no name", () => {
  const { surface } = bench("label");
  openStyle(surface);
  assert.equal(document.querySelector(".properties-title, .popup-title, h2")?.textContent, "Label style"); // prettier-ignore
  const labels = [...document.querySelectorAll(".properties-label")].map((l) => l.textContent); // prettier-ignore
  assert.deepEqual(labels, ["Text size", "Text colour", "Background"]);
  assert.equal(row("Text size").querySelector(".properties-range-value").textContent, "12 px"); // prettier-ignore
});

test("a note's card is titled for a note", () => {
  const { surface } = bench("note");
  openStyle(surface);
  assert.match(document.body.textContent, /Note style/);
});

test("size, colour and background write through to the desk", () => {
  const { surface } = bench();
  openStyle(surface);

  const size = row("Text size").querySelector("input[type=range]");
  size.value = "30";
  size.dispatchEvent(new window.Event("input"));
  assert.equal(prop(surface, "--annotation-size"), "30px");

  row("Text colour").querySelector('[data-color="#d04a4a"]').click();
  assert.equal(prop(surface, "--annotation-color"), "#d04a4a");

  row("Background").querySelector('[data-color="#f2f2f2"]').click();
  assert.equal(prop(surface, "--annotation-bg"), "#f2f2f2");
  assert.ok(box(surface).classList.contains("annotation--filled"));

  // None puts the default look back — nothing stays stored.
  row("Text colour").querySelector(".color-swatch--none").click();
  row("Background").querySelector(".color-swatch--none").click();
  assert.equal(prop(surface, "--annotation-color"), "");
  assert.equal(prop(surface, "--annotation-bg"), "");
  assert.equal(box(surface).classList.contains("annotation--filled"), false);
});

test("a slider drag is ONE undo step, and undo puts the old look back", () => {
  const { controller, surface } = bench();
  openStyle(surface);
  const size = row("Text size").querySelector("input[type=range]");
  for (const v of ["14", "20", "26", "32"]) {
    size.value = v;
    size.dispatchEvent(new window.Event("input"));
  }
  assert.equal(prop(surface, "--annotation-size"), "32px");
  controller.undo();
  assert.equal(prop(surface, "--annotation-size"), "", "back to the default in one ⌘Z"); // prettier-ignore
  controller.redo();
  assert.equal(prop(surface, "--annotation-size"), "32px");
});

test("setAnnotationStyle: ignores anything but the three style fields", () => {
  const { controller, surface, id } = bench();
  controller.setAnnotationStyle(id, { fontSize: 18, text: "hijack", x: 500 });
  assert.equal(prop(surface, "--annotation-size"), "18px");
  assert.equal(box(surface).querySelector(".annotation-text").textContent, "hello"); // prettier-ignore
  assert.equal(box(surface).style.left, `${10 * 10}px`);
});

test("the inline editor sits inside the styled box, so it takes the size", () => {
  const { surface } = bench();
  openStyle(surface);
  const size = row("Text size").querySelector("input[type=range]");
  size.value = "36";
  size.dispatchEvent(new window.Event("input"));
  while (PopupManager.isOpen()) PopupManager.close();
  box(surface).dispatchEvent(new window.MouseEvent("dblclick", { bubbles: true })); // prettier-ignore
  const editor = box(surface).querySelector(".annotation-editor");
  assert.ok(editor, "the editor opens inside the same box");
  assert.equal(prop(surface, "--annotation-size"), "36px");
});
