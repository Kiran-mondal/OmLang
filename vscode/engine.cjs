var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn11, res) => function __init() {
  return fn11 && (res = (0, fn11[__getOwnPropNames(fn11)[0]])(fn11 = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// lib/omlang/Errors.js
var OmlangError;
var init_Errors = __esm({
  "lib/omlang/Errors.js"() {
    OmlangError = class extends Error {
      /**
       * @param {string} message
       * @param {{line:number,col:number}|null} token position of the offending token
       * @param {'Syntax'|'Runtime'|'Limit'} kind
       */
      constructor(message, token = null, kind = "Runtime") {
        const where = token && token.line ? `line ${token.line}, column ${token.col}: ` : "";
        super(`[OmLang ${kind} Error] ${where}${message}`);
        this.raw = message;
        this.name = "OmlangError";
        this.kind = kind;
        this.line = token ? token.line : null;
        this.col = token ? token.col : null;
      }
    };
  }
});

// lib/omlang/Values.js
function makeMatrix(rows) {
  Object.defineProperty(rows, MATRIX_MARK, { value: true, enumerable: false });
  return rows;
}
function shape(matrix) {
  const rows = matrix.length;
  const cols = rows && Array.isArray(matrix[0]) ? matrix[0].length : 0;
  return [rows, cols];
}
function sameShape(a, b) {
  const [ar, ac] = shape(a);
  const [br, bc] = shape(b);
  return ar === br && ac === bc;
}
var MATRIX_MARK, OmSet, BUILTIN, isMatrix;
var init_Values = __esm({
  "lib/omlang/Values.js"() {
    MATRIX_MARK = "__omlangMatrix__";
    OmSet = class {
      constructor(items = []) {
        const unique = [];
        for (const item of items) {
          if (!unique.includes(item)) unique.push(item);
        }
        this.items = unique;
      }
    };
    BUILTIN = Symbol("builtin");
    isMatrix = (value) => Array.isArray(value) && value[MATRIX_MARK] === true;
  }
});

// lib/omlang/Scene.js
function beginScene() {
  active = { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT, ops: [] };
  return active;
}
function currentScene() {
  if (!active) beginScene();
  return active;
}
function pushOp(op, args) {
  const scene = currentScene();
  if (scene.ops.length >= 1e4) {
    throw new OmlangError("The drawing already has 10000 shapes; the picture stops there", null, "Limit");
  }
  scene.ops.push({ op, args });
}
function resetScene() {
  active = { width: active ? active.width : DEFAULT_WIDTH, height: active ? active.height : DEFAULT_HEIGHT, ops: [] };
  return active;
}
var DEFAULT_WIDTH, DEFAULT_HEIGHT, active;
var init_Scene = __esm({
  "lib/omlang/Scene.js"() {
    init_Errors();
    DEFAULT_WIDTH = 480;
    DEFAULT_HEIGHT = 320;
    active = null;
  }
});

// lib/omlang/atoms.js
var fn, ELEMENT_ROWS, ELEMENTS, findElement, lookup, field, MOLECULE_ROWS, MOLECULES, moleculeBy, REACTION_ROWS, REACTIONS, formulaParts, sideCounts, isBalanced, ATOMS_MODULE;
var init_atoms = __esm({
  "lib/omlang/atoms.js"() {
    init_Values();
    fn = (name, call) => ({ [BUILTIN]: true, name, fn: call });
    ELEMENT_ROWS = [
      [1, "H", "Hydrogen", 1, 1, "s", "nonmetal", false, "1s1", [1], 1, "gains", false, 1.008, false],
      [2, "He", "Helium", 18, 1, "s", "noble", false, "1s2", [2], 2, "none", true, 4.003, false],
      [3, "Li", "Lithium", 1, 2, "s", "alkali", false, "1s2 2s1", [2, 1], 1, "loses", false, 6.941, false],
      [4, "Be", "Beryllium", 2, 2, "s", "alkaline", false, "1s2 2s2", [2, 2], 2, "loses", false, 9.012, false],
      [5, "B", "Boron", 13, 2, "p", "metalloid", false, "1s2 2s2 2p1", [2, 3], 3, "shares", false, 10.811, false],
      [6, "C", "Carbon", 14, 2, "p", "nonmetal", false, "1s2 2s2 2p2", [2, 4], 4, "gains", false, 12.011, false],
      [7, "N", "Nitrogen", 15, 2, "p", "nonmetal", false, "1s2 2s2 2p3", [2, 5], 5, "gains", false, 14.007, false],
      [8, "O", "Oxygen", 16, 2, "p", "nonmetal", false, "1s2 2s2 2p4", [2, 6], 6, "gains", false, 15.999, false],
      [9, "F", "Fluorine", 17, 2, "p", "halogen", false, "1s2 2s2 2p5", [2, 7], 7, "gains", false, 18.998, false],
      [10, "Ne", "Neon", 18, 2, "p", "noble", false, "1s2 2s2 2p6", [2, 8], 8, "none", true, 20.18, false],
      [11, "Na", "Sodium", 1, 3, "s", "alkali", false, "1s2 2s2 2p6 3s1", [2, 8, 1], 1, "loses", false, 22.99, false],
      [12, "Mg", "Magnesium", 2, 3, "s", "alkaline", false, "1s2 2s2 2p6 3s2", [2, 8, 2], 2, "loses", false, 24.305, false],
      [13, "Al", "Aluminium", 13, 3, "p", "post", false, "1s2 2s2 2p6 3s2 3p1", [2, 8, 3], 3, "loses", false, 26.982, false],
      [14, "Si", "Silicon", 14, 3, "p", "metalloid", false, "1s2 2s2 2p6 3s2 3p2", [2, 8, 4], 4, "shares", false, 28.086, false],
      [15, "P", "Phosphorus", 15, 3, "p", "nonmetal", false, "1s2 2s2 2p6 3s2 3p3", [2, 8, 5], 5, "gains", false, 30.974, false],
      [16, "S", "Sulfur", 16, 3, "p", "nonmetal", false, "1s2 2s2 2p6 3s2 3p4", [2, 8, 6], 6, "gains", false, 32.066, false],
      [17, "Cl", "Chlorine", 17, 3, "p", "halogen", false, "1s2 2s2 2p6 3s2 3p5", [2, 8, 7], 7, "gains", false, 35.453, false],
      [18, "Ar", "Argon", 18, 3, "p", "noble", false, "1s2 2s2 2p6 3s2 3p6", [2, 8, 8], 8, "none", true, 39.948, false],
      [19, "K", "Potassium", 1, 4, "s", "alkali", false, "1s2 2s2 2p6 3s2 3p6 4s1", [2, 8, 8, 1], 1, "loses", false, 39.098, false],
      [20, "Ca", "Calcium", 2, 4, "s", "alkaline", false, "1s2 2s2 2p6 3s2 3p6 4s2", [2, 8, 8, 2], 2, "loses", false, 40.078, false],
      [21, "Sc", "Scandium", 3, 4, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d1 4s2", [2, 8, 9, 2], 2, "loses", false, 44.956, false],
      [22, "Ti", "Titanium", 4, 4, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d2 4s2", [2, 8, 10, 2], 2, "loses", false, 47.88, false],
      [23, "V", "Vanadium", 5, 4, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d3 4s2", [2, 8, 11, 2], 2, "loses", false, 50.942, false],
      [24, "Cr", "Chromium", 6, 4, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d5 4s1", [2, 8, 13, 1], 1, "loses", false, 51.996, false],
      [25, "Mn", "Manganese", 7, 4, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d5 4s2", [2, 8, 13, 2], 2, "loses", false, 54.938, false],
      [26, "Fe", "Iron", 8, 4, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d6 4s2", [2, 8, 14, 2], 2, "loses", false, 55.845, false],
      [27, "Co", "Cobalt", 9, 4, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d7 4s2", [2, 8, 15, 2], 2, "loses", false, 58.933, false],
      [28, "Ni", "Nickel", 10, 4, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d8 4s2", [2, 8, 16, 2], 2, "loses", false, 58.693, false],
      [29, "Cu", "Copper", 11, 4, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s1", [2, 8, 18, 1], 1, "loses", false, 63.546, false],
      [30, "Zn", "Zinc", 12, 4, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2", [2, 8, 18, 2], 2, "loses", false, 65.38, false],
      [31, "Ga", "Gallium", 13, 4, "p", "post", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p1", [2, 8, 18, 3], 3, "loses", false, 69.723, false],
      [32, "Ge", "Germanium", 14, 4, "p", "metalloid", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p2", [2, 8, 18, 4], 4, "shares", false, 72.631, false],
      [33, "As", "Arsenic", 15, 4, "p", "metalloid", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p3", [2, 8, 18, 5], 5, "shares", false, 74.922, false],
      [34, "Se", "Selenium", 16, 4, "p", "nonmetal", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p4", [2, 8, 18, 6], 6, "gains", false, 78.971, false],
      [35, "Br", "Bromine", 17, 4, "p", "halogen", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p5", [2, 8, 18, 7], 7, "gains", false, 79.904, false],
      [36, "Kr", "Krypton", 18, 4, "p", "noble", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6", [2, 8, 18, 8], 8, "none", true, 83.798, false],
      [37, "Rb", "Rubidium", 1, 5, "s", "alkali", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 5s1", [2, 8, 18, 8, 1], 1, "loses", false, 85.468, false],
      [38, "Sr", "Strontium", 2, 5, "s", "alkaline", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 5s2", [2, 8, 18, 8, 2], 2, "loses", false, 87.62, false],
      [39, "Y", "Yttrium", 3, 5, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d1 5s2", [2, 8, 18, 9, 2], 2, "loses", false, 88.906, false],
      [40, "Zr", "Zirconium", 4, 5, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d2 5s2", [2, 8, 18, 10, 2], 2, "loses", false, 91.224, false],
      [41, "Nb", "Niobium", 5, 5, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d4 5s1", [2, 8, 18, 12, 1], 1, "loses", false, 92.906, false],
      [42, "Mo", "Molybdenum", 6, 5, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d5 5s1", [2, 8, 18, 13, 1], 1, "loses", false, 95.95, false],
      [43, "Tc", "Technetium", 7, 5, "d", "transition", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d5 5s2", [2, 8, 18, 13, 2], 2, "loses", false, 98.907, false],
      [44, "Ru", "Ruthenium", 8, 5, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d7 5s1", [2, 8, 18, 15, 1], 1, "loses", false, 101.07, false],
      [45, "Rh", "Rhodium", 9, 5, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d8 5s1", [2, 8, 18, 16, 1], 1, "loses", false, 102.906, false],
      [46, "Pd", "Palladium", 10, 5, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10", [2, 8, 18, 18], 18, "loses", false, 106.42, false],
      [47, "Ag", "Silver", 11, 5, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s1", [2, 8, 18, 18, 1], 1, "loses", false, 107.868, false],
      [48, "Cd", "Cadmium", 12, 5, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2", [2, 8, 18, 18, 2], 2, "loses", false, 112.414, false],
      [49, "In", "Indium", 13, 5, "p", "post", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p1", [2, 8, 18, 18, 3], 3, "loses", false, 114.818, false],
      [50, "Sn", "Tin", 14, 5, "p", "post", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p2", [2, 8, 18, 18, 4], 4, "loses", false, 118.711, false],
      [51, "Sb", "Antimony", 15, 5, "p", "metalloid", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p3", [2, 8, 18, 18, 5], 5, "shares", false, 121.76, false],
      [52, "Te", "Tellurium", 16, 5, "p", "metalloid", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p4", [2, 8, 18, 18, 6], 6, "shares", false, 127.6, false],
      [53, "I", "Iodine", 17, 5, "p", "halogen", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p5", [2, 8, 18, 18, 7], 7, "gains", false, 126.904, false],
      [54, "Xe", "Xenon", 18, 5, "p", "noble", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p6", [2, 8, 18, 18, 8], 8, "none", true, 131.294, false],
      [55, "Cs", "Caesium", 1, 6, "s", "alkali", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p6 6s1", [2, 8, 18, 18, 8, 1], 1, "loses", false, 132.905, false],
      [56, "Ba", "Barium", 2, 6, "s", "alkaline", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p6 6s2", [2, 8, 18, 18, 8, 2], 2, "loses", false, 137.328, false],
      [57, "La", "Lanthanum", 3, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f1 5s2 5p6 5d1 6s2", [2, 8, 18, 19, 9, 2], 2, "loses", false, 138.905, false],
      [58, "Ce", "Cerium", 4, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f1 5s2 5p6 5d1 6s2", [2, 8, 18, 19, 9, 2], 2, "loses", false, 140.116, false],
      [59, "Pr", "Praseodymium", 5, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f3 5s2 5p6 6s2", [2, 8, 18, 21, 8, 2], 2, "loses", false, 140.908, false],
      [60, "Nd", "Neodymium", 6, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f4 5s2 5p6 6s2", [2, 8, 18, 22, 8, 2], 2, "loses", false, 144.243, false],
      [61, "Pm", "Promethium", 7, 6, "f", "lanthanide", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f5 5s2 5p6 6s2", [2, 8, 18, 23, 8, 2], 2, "loses", false, 144.913, false],
      [62, "Sm", "Samarium", 8, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f6 5s2 5p6 6s2", [2, 8, 18, 24, 8, 2], 2, "loses", false, 150.36, false],
      [63, "Eu", "Europium", 9, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f7 5s2 5p6 6s2", [2, 8, 18, 25, 8, 2], 2, "loses", false, 151.964, false],
      [64, "Gd", "Gadolinium", 10, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f7 5s2 5p6 5d1 6s2", [2, 8, 18, 25, 9, 2], 2, "loses", false, 157.25, false],
      [65, "Tb", "Terbium", 11, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f9 5s2 5p6 6s2", [2, 8, 18, 27, 8, 2], 2, "loses", false, 158.925, false],
      [66, "Dy", "Dysprosium", 12, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f10 5s2 5p6 6s2", [2, 8, 18, 28, 8, 2], 2, "loses", false, 162.5, false],
      [67, "Ho", "Holmium", 13, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f11 5s2 5p6 6s2", [2, 8, 18, 29, 8, 2], 2, "loses", false, 164.93, false],
      [68, "Er", "Erbium", 14, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f12 5s2 5p6 6s2", [2, 8, 18, 30, 8, 2], 2, "loses", false, 167.259, false],
      [69, "Tm", "Thulium", 15, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f13 5s2 5p6 6s2", [2, 8, 18, 31, 8, 2], 2, "loses", false, 168.934, false],
      [70, "Yb", "Ytterbium", 16, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 6s2", [2, 8, 18, 32, 8, 2], 2, "loses", false, 173.055, false],
      [71, "Lu", "Lutetium", 17, 6, "f", "lanthanide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d1 6s2", [2, 8, 18, 32, 9, 2], 2, "loses", false, 174.967, false],
      [72, "Hf", "Hafnium", 4, 6, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d2 6s2", [2, 8, 18, 32, 10, 2], 2, "loses", false, 178.49, false],
      [73, "Ta", "Tantalum", 5, 6, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d3 6s2", [2, 8, 18, 32, 11, 2], 2, "loses", false, 180.948, false],
      [74, "W", "Tungsten", 6, 6, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d4 6s2", [2, 8, 18, 32, 12, 2], 2, "loses", false, 183.85, false],
      [75, "Re", "Rhenium", 7, 6, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d5 6s2", [2, 8, 18, 32, 13, 2], 2, "loses", false, 186.207, false],
      [76, "Os", "Osmium", 8, 6, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d6 6s2", [2, 8, 18, 32, 14, 2], 2, "loses", false, 190.23, false],
      [77, "Ir", "Iridium", 9, 6, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d7 6s2", [2, 8, 18, 32, 15, 2], 2, "loses", false, 192.22, false],
      [78, "Pt", "Platinum", 10, 6, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d9 6s1", [2, 8, 18, 32, 17, 1], 1, "loses", false, 195.08, false],
      [79, "Au", "Gold", 11, 6, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s1", [2, 8, 18, 32, 18, 1], 1, "loses", false, 196.967, false],
      [80, "Hg", "Mercury", 12, 6, "d", "transition", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2", [2, 8, 18, 32, 18, 2], 2, "loses", false, 200.59, false],
      [81, "Tl", "Thallium", 13, 6, "p", "post", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p1", [2, 8, 18, 32, 18, 3], 3, "loses", false, 204.383, false],
      [82, "Pb", "Lead", 14, 6, "p", "post", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p2", [2, 8, 18, 32, 18, 4], 4, "loses", false, 207.2, false],
      [83, "Bi", "Bismuth", 15, 6, "p", "post", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p3", [2, 8, 18, 32, 18, 5], 5, "loses", false, 208.98, false],
      [84, "Po", "Polonium", 16, 6, "p", "post", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p4", [2, 8, 18, 32, 18, 6], 6, "loses", false, 208.982, true],
      [85, "At", "Astatine", 17, 6, "p", "halogen", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p5", [2, 8, 18, 32, 18, 7], 7, "gains", false, 209.987, true],
      [86, "Rn", "Radon", 18, 6, "p", "noble", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p6", [2, 8, 18, 32, 18, 8], 8, "none", true, 222.018, false],
      [87, "Fr", "Francium", 1, 7, "s", "alkali", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p6 7s1", [2, 8, 18, 32, 18, 8, 1], 1, "loses", false, 223.02, false],
      [88, "Ra", "Radium", 2, 7, "s", "alkaline", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p6 7s2", [2, 8, 18, 32, 18, 8, 2], 2, "loses", false, 226.025, false],
      [89, "Ac", "Actinium", 3, 7, "f", "actinide", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f1 6s2 6p6 6d1 7s2", [2, 8, 18, 32, 19, 9, 2], 2, "loses", false, 227.028, false],
      [90, "Th", "Thorium", 4, 7, "f", "actinide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f2 6s2 6p6 6d2 7s2", [2, 8, 18, 32, 20, 10, 2], 2, "loses", false, 232.038, false],
      [91, "Pa", "Protactinium", 5, 7, "f", "actinide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f2 6s2 6p6 6d1 7s2", [2, 8, 18, 32, 20, 9, 2], 2, "loses", false, 231.036, false],
      [92, "U", "Uranium", 6, 7, "f", "actinide", false, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f3 6s2 6p6 6d1 7s2", [2, 8, 18, 32, 21, 9, 2], 2, "loses", false, 238.029, false],
      [93, "Np", "Neptunium", 7, 7, "f", "actinide", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f4 6s2 6p6 6d1 7s2", [2, 8, 18, 32, 22, 9, 2], 2, "loses", false, 237.048, false],
      [94, "Pu", "Plutonium", 8, 7, "f", "actinide", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f6 6s2 6p6 7s2", [2, 8, 18, 32, 24, 8, 2], 2, "loses", false, 244.064, false],
      [95, "Am", "Americium", 9, 7, "f", "actinide", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f7 6s2 6p6 7s2", [2, 8, 18, 32, 25, 8, 2], 2, "loses", false, 243.061, false],
      [96, "Cm", "Curium", 10, 7, "f", "actinide", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f7 6s2 6p6 6d1 7s2", [2, 8, 18, 32, 25, 9, 2], 2, "loses", false, 247.07, false],
      [97, "Bk", "Berkelium", 11, 7, "f", "actinide", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f9 6s2 6p6 7s2", [2, 8, 18, 32, 27, 8, 2], 2, "loses", false, 247.07, false],
      [98, "Cf", "Californium", 12, 7, "f", "actinide", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f10 6s2 6p6 7s2", [2, 8, 18, 32, 28, 8, 2], 2, "loses", false, 251.08, false],
      [99, "Es", "Einsteinium", 13, 7, "f", "actinide", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f11 6s2 6p6 7s2", [2, 8, 18, 32, 29, 8, 2], 2, "loses", false, 254, true],
      [100, "Fm", "Fermium", 14, 7, "f", "actinide", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f12 6s2 6p6 7s2", [2, 8, 18, 32, 30, 8, 2], 2, "loses", false, 257.095, false],
      [101, "Md", "Mendelevium", 15, 7, "f", "actinide", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f13 6s2 6p6 7s2", [2, 8, 18, 32, 31, 8, 2], 2, "loses", false, 258.1, false],
      [102, "No", "Nobelium", 16, 7, "f", "actinide", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 7s2", [2, 8, 18, 32, 32, 8, 2], 2, "loses", false, 259.101, false],
      [103, "Lr", "Lawrencium", 17, 7, "f", "actinide", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 7s2", [2, 8, 18, 32, 32, 8, 2], 2, "loses", false, 262, true],
      [104, "Rf", "Rutherfordium", 4, 7, "d", "transition", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d2 7s2", [2, 8, 18, 32, 32, 10, 2], 2, "loses", false, 261, true],
      [105, "Db", "Dubnium", 5, 7, "d", "transition", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d3 7s2", [2, 8, 18, 32, 32, 11, 2], 2, "loses", false, 262, true],
      [106, "Sg", "Seaborgium", 6, 7, "d", "transition", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d4 7s2", [2, 8, 18, 32, 32, 12, 2], 2, "loses", false, 266, true],
      [107, "Bh", "Bohrium", 7, 7, "d", "transition", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d5 7s2", [2, 8, 18, 32, 32, 13, 2], 2, "loses", false, 264, true],
      [108, "Hs", "Hassium", 8, 7, "d", "transition", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d6 7s2", [2, 8, 18, 32, 32, 14, 2], 2, "loses", false, 269, true],
      [109, "Mt", "Meitnerium", 9, 7, "d", "transition", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d7 7s2", [2, 8, 18, 32, 32, 15, 2], 2, "loses", false, 278, true],
      [110, "Ds", "Darmstadtium", 10, 7, "d", "transition", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d8 7s2", [2, 8, 18, 32, 32, 16, 2], 2, "loses", false, 281, true],
      [111, "Rg", "Roentgenium", 11, 7, "d", "transition", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d9 7s2", [2, 8, 18, 32, 32, 17, 2], 2, "loses", false, 280, true],
      [112, "Cn", "Copernicium", 12, 7, "d", "transition", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2", [2, 8, 18, 32, 32, 18, 2], 2, "loses", false, 285, true],
      [113, "Nh", "Nihonium", 13, 7, "p", "post", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2 7p1", [2, 8, 18, 32, 32, 18, 3], 3, "loses", false, 286, true],
      [114, "Fl", "Flerovium", 14, 7, "p", "post", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2 7p2", [2, 8, 18, 32, 32, 18, 4], 4, "loses", false, 289, true],
      [115, "Mc", "Moscovium", 15, 7, "p", "post", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2 7p3", [2, 8, 18, 32, 32, 18, 5], 5, "loses", false, 289, true],
      [116, "Lv", "Livermorium", 16, 7, "p", "post", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2 7p4", [2, 8, 18, 32, 32, 18, 6], 6, "loses", false, 293, true],
      [117, "Ts", "Tennessine", 17, 7, "p", "halogen", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2 7p5", [2, 8, 18, 32, 32, 18, 7], 7, "gains", false, 294, true],
      [118, "Og", "Oganesson", 18, 7, "p", "noble", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2 7p6", [2, 8, 18, 32, 32, 18, 8], 8, "none", true, 294, true]
    ];
    ELEMENTS = ELEMENT_ROWS.map(([
      number,
      symbol,
      name,
      group,
      period,
      block,
      family,
      synthetic,
      configuration,
      shells,
      valence,
      tendency,
      fullShell,
      mass,
      isotopeMass
    ]) => ({
      number,
      symbol,
      name,
      group,
      period,
      block,
      family,
      synthetic,
      configuration,
      shells,
      valence,
      tendency,
      full_shell: fullShell,
      mass,
      isotope_mass: isotopeMass
    }));
    findElement = (test) => ELEMENTS.find(test) || null;
    lookup = (key, value) => {
      if (typeof value === "string") {
        const wanted = value.trim().toLowerCase();
        return findElement((e) => String(e[key]).toLowerCase() === wanted);
      }
      return findElement((e) => e[key] === value);
    };
    field = (symbol, key) => {
      const e = lookup("symbol", symbol);
      return e ? e[key] : null;
    };
    MOLECULE_ROWS = [
      ["Water", "H2O", [["H", 2], ["O", 1]], "covalent", "bent", true, "the solvent of life"],
      ["Carbon dioxide", "CO2", [["C", 1], ["O", 2]], "covalent", "linear", false, "what burning and breathing produce"],
      ["Methane", "CH4", [["C", 1], ["H", 4]], "covalent", "tetrahedral", false, "natural gas"],
      ["Ammonia", "NH3", [["N", 1], ["H", 3]], "covalent", "trigonal pyramidal", true, "fertiliser, cleaning"],
      ["Oxygen", "O2", [["O", 2]], "covalent", "linear", false, "what we breathe"],
      ["Nitrogen", "N2", [["N", 2]], "covalent", "linear", false, "78% of the air"],
      ["Hydrogen", "H2", [["H", 2]], "covalent", "linear", false, "the lightest gas"],
      ["Hydrogen chloride", "HCl", [["H", 1], ["Cl", 1]], "covalent", "linear", true, "an acid in water"],
      ["Sodium chloride", "NaCl", [["Na", 1], ["Cl", 1]], "ionic", "lattice", false, "table salt"],
      ["Sodium hydroxide", "NaOH", [["Na", 1], ["O", 1], ["H", 1]], "ionic", "lattice", false, "caustic soda"],
      ["Glucose", "C6H12O6", [["C", 6], ["H", 12], ["O", 6]], "covalent", "ring", true, "sugar, and fuel for cells"],
      ["Ethanol", "C2H6O", [["C", 2], ["H", 6], ["O", 1]], "covalent", "chain", true, "alcohol"],
      ["Acetic acid", "C2H4O2", [["C", 2], ["H", 4], ["O", 2]], "covalent", "chain", true, "vinegar"],
      ["Sulfuric acid", "H2SO4", [["H", 2], ["S", 1], ["O", 4]], "covalent", "tetrahedral", true, "the most made industrial chemical"],
      ["Nitric acid", "HNO3", [["H", 1], ["N", 1], ["O", 3]], "covalent", "trigonal planar", true, "fertiliser and explosives"],
      ["Phosphoric acid", "H3PO4", [["H", 3], ["P", 1], ["O", 4]], "covalent", "tetrahedral", true, "soft drinks and fertiliser"],
      ["Ozone", "O3", [["O", 3]], "covalent", "bent", true, "the ozone layer"],
      ["Carbon monoxide", "CO", [["C", 1], ["O", 1]], "covalent", "linear", true, "a poison from incomplete burning"],
      ["Sulfur dioxide", "SO2", [["S", 1], ["O", 2]], "covalent", "bent", true, "acid rain"],
      ["Nitrogen dioxide", "NO2", [["N", 1], ["O", 2]], "covalent", "bent", true, "smog, brown gas"],
      ["Hydrogen peroxide", "H2O2", [["H", 2], ["O", 2]], "covalent", "bent", true, "bleach, disinfectant"],
      ["Hydrogen sulfide", "H2S", [["H", 2], ["S", 1]], "covalent", "bent", true, "the smell of rotten eggs"],
      ["Calcium carbonate", "CaCO3", [["Ca", 1], ["C", 1], ["O", 3]], "ionic", "lattice", false, "chalk, limestone, shells"],
      ["Sodium bicarbonate", "NaHCO3", [["Na", 1], ["H", 1], ["C", 1], ["O", 3]], "ionic", "lattice", false, "baking soda"],
      ["Ammonium chloride", "NH4Cl", [["N", 1], ["H", 4], ["Cl", 1]], "ionic", "lattice", false, "sal ammoniac"],
      ["Magnesium oxide", "MgO", [["Mg", 1], ["O", 1]], "ionic", "lattice", false, "refractory white powder"],
      ["Iron oxide", "Fe2O3", [["Fe", 2], ["O", 3]], "ionic", "lattice", false, "rust"],
      ["Copper sulfate", "CuSO4", [["Cu", 1], ["S", 1], ["O", 4]], "ionic", "lattice", false, "blue crystals"],
      ["Potassium permanganate", "KMnO4", [["K", 1], ["Mn", 1], ["O", 4]], "ionic", "lattice", false, "a purple oxidiser"],
      ["Benzene", "C6H6", [["C", 6], ["H", 6]], "covalent", "ring", false, "the simplest aromatic ring"],
      ["Ethane", "C2H6", [["C", 2], ["H", 6]], "covalent", "chain", false, "a fuel gas"],
      ["Ethene", "C2H4", [["C", 2], ["H", 4]], "covalent", "planar", false, "makes plastic"],
      ["Ethyne", "C2H2", [["C", 2], ["H", 2]], "covalent", "linear", false, "welding gas"],
      ["Propane", "C3H8", [["C", 3], ["H", 8]], "covalent", "chain", false, "bottled gas"],
      ["Formaldehyde", "CH2O", [["C", 1], ["H", 2], ["O", 1]], "covalent", "trigonal planar", true, "preservative, resin"],
      ["Urea", "CH4N2O", [["C", 1], ["H", 4], ["N", 2], ["O", 1]], "covalent", "planar", true, "fertiliser, urine"]
    ];
    MOLECULES = MOLECULE_ROWS.map(([name, formula, parts, bond, shape2, polar, note]) => ({
      name,
      formula,
      parts: parts.map(([symbol, count]) => ({ symbol, count })),
      bond,
      shape: shape2,
      polar,
      note
    }));
    moleculeBy = (key, value) => {
      const wanted = String(value).trim().toLowerCase();
      return MOLECULES.find((m) => String(m[key]).toLowerCase() === wanted) || null;
    };
    REACTION_ROWS = [
      ["Methane burning", "CH4 + 2O2 -> CO2 + 2H2O", "combustion", "a blue flame, and the gas we cook with"],
      ["Hydrogen burning", "2H2 + O2 -> 2H2O", "combustion", "the cleanest fuel there is"],
      ["Carbon burning", "C + O2 -> CO2", "combustion", "coal, charcoal, soot"],
      ["Propane burning", "C3H8 + 5O2 -> 3CO2 + 4H2O", "combustion", "bottled gas"],
      ["Ethanol burning", "C2H6O + 3O2 -> 2CO2 + 3H2O", "combustion", "fuel and drink"],
      ["Photosynthesis", "6CO2 + 6H2O -> C6H12O6 + 6O2", "synthesis", "light turns air and water into sugar"],
      ["Respiration", "C6H12O6 + 6O2 -> 6CO2 + 6H2O", "oxidation", "the reverse of photosynthesis"],
      ["Acid and base", "HCl + NaOH -> NaCl + H2O", "neutralisation", "salt and water from an acid and a base"],
      ["Ammonia from nitrogen", "N2 + 3H2 -> 2NH3", "synthesis", "the Haber process, feeding the world"],
      ["Rusting", "4Fe + 3O2 -> 2Fe2O3", "oxidation", "iron turning to rust"],
      ["Limestone burning", "CaCO3 -> CaO + CO2", "decomposition", "making cement"],
      ["Quicklime and water", "CaO + H2O -> Ca(OH)2", "combination", "slaking lime, and it gets hot"],
      ["Hydrogen peroxide breaking down", "2H2O2 -> 2H2O + O2", "decomposition", "fizzing in a cut"],
      ["Baking soda and vinegar", "NaHCO3 + C2H4O2 -> C2H3NaO2 + H2O + CO2", "neutralisation", "what makes a cake rise"],
      ["Zinc and acid", "Zn + 2HCl -> ZnCl2 + H2", "displacement", "a metal pushing hydrogen out"],
      ["Iron and copper sulfate", "Fe + CuSO4 -> FeSO4 + Cu", "displacement", "copper plating out of blue solution"],
      ["Sodium and water", "2Na + 2H2O -> 2NaOH + H2", "displacement", "violent, and the hydrogen catches fire"],
      ["Silver tarnishing", "2Ag + H2S -> Ag2S + H2", "oxidation", "why silver goes black"],
      ["Ozone forming and breaking", "3O2 -> 2O3", "combination", "the ozone layer, made and unmade by light"],
      ["Nitrogen and oxygen in a flame", "N2 + O2 -> 2NO", "combination", "why engines make smog"]
    ];
    REACTIONS = REACTION_ROWS.map(([name, equation, type, note]) => ({ name, equation, type, note }));
    formulaParts = (formula) => {
      const parts = [];
      const text = String(formula).trim();
      let i = 0;
      while (i < text.length) {
        if (!/[A-Za-z]/.test(text[i])) {
          i += 1;
          continue;
        }
        const start = i;
        i += 1;
        while (i < text.length && /[a-z]/.test(text[i])) i += 1;
        const symbol = text.slice(start, i);
        let digits = "";
        while (i < text.length && /[0-9]/.test(text[i])) {
          digits += text[i];
          i += 1;
        }
        parts.push({ symbol, count: digits ? Number(digits) : 1 });
      }
      return parts;
    };
    sideCounts = (side) => {
      const counts = {};
      side.split("+").forEach((raw) => {
        const term = raw.trim();
        if (!term) return;
        let digits = "";
        let i = 0;
        while (i < term.length && /[0-9]/.test(term[i])) {
          digits += term[i];
          i += 1;
        }
        const factor = digits ? Number(digits) : 1;
        formulaParts(term.slice(i)).forEach((p) => {
          counts[p.symbol] = (counts[p.symbol] || 0) + p.count * factor;
        });
      });
      return counts;
    };
    isBalanced = (equation) => {
      const text = String(equation);
      if (!text.includes("->")) return false;
      const [left, right2] = text.split("->");
      const a = sideCounts(left);
      const b = sideCounts(right2);
      const keys = /* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(b)]);
      return [...keys].every((k) => (a[k] || 0) === (b[k] || 0));
    };
    ATOMS_MODULE = {
      count: fn("atoms.count", () => ELEMENTS.length),
      all: fn("atoms.all", () => ELEMENTS.map((e) => ({ ...e }))),
      byNumber: fn("atoms.byNumber", (n) => lookup("number", n)),
      bySymbol: fn("atoms.bySymbol", (s) => lookup("symbol", s)),
      byName: fn("atoms.byName", (n) => lookup("name", n)),
      inFamily: fn("atoms.inFamily", (name) => {
        const wanted = String(name).trim().toLowerCase();
        return ELEMENTS.filter((e) => e.family === wanted);
      }),
      inGroup: fn("atoms.inGroup", (g) => ELEMENTS.filter((e) => e.group === g)),
      inPeriod: fn("atoms.inPeriod", (p) => ELEMENTS.filter((e) => e.period === p)),
      nobles: fn("atoms.nobles", () => ELEMENTS.filter((e) => e.full_shell)),
      molecules: fn("atoms.molecules", () => MOLECULES.map((m) => ({ ...m }))),
      moleculeCount: fn("atoms.moleculeCount", () => MOLECULES.length),
      molecule: fn("atoms.molecule", (f) => moleculeBy("formula", f)),
      moleculeNamed: fn("atoms.moleculeNamed", (n) => moleculeBy("name", n)),
      reactions: fn("atoms.reactions", () => REACTIONS.map((r) => ({ ...r }))),
      reactionCount: fn("atoms.reactionCount", () => REACTIONS.length),
      reaction: fn("atoms.reaction", (name) => {
        const wanted = String(name).trim().toLowerCase();
        return REACTIONS.find((r) => r.name.toLowerCase() === wanted) || null;
      }),
      formulaParts: fn("atoms.formulaParts", formulaParts),
      formulaCount: fn("atoms.formulaCount", (f, s) => formulaParts(f).filter((p) => p.symbol.toLowerCase() === String(s).toLowerCase()).reduce((total, p) => total + p.count, 0)),
      atomCount: fn("atoms.atomCount", (f) => formulaParts(f).reduce((total, p) => total + p.count, 0)),
      isBalanced: fn("atoms.isBalanced", isBalanced),
      mass: fn("atoms.mass", (s) => {
        const e = lookup("symbol", s);
        return e ? e.mass : null;
      }),
      molarMass: fn("atoms.molarMass", (formula) => {
        const bySymbol = new Map(ELEMENTS.map((e) => [e.symbol, e.mass]));
        return formulaParts(formula).reduce((total, p) => total + (bySymbol.get(p.symbol) || 0) * p.count, 0);
      }),
      moleculesWith: fn("atoms.moleculesWith", (symbol) => MOLECULES.filter((m) => m.parts.some(
        (p) => p.symbol.toLowerCase() === String(symbol).toLowerCase()
      ))),
      moleculeDetails: fn("atoms.moleculeDetails", (formula) => {
        const m = moleculeBy("formula", formula);
        if (!m) return "no molecule with formula " + String(formula);
        return [
          m.name + " (" + m.formula + ")",
          "made of: " + m.parts.map((p) => p.symbol + p.count).join(" + "),
          "bond: " + m.bond + ", shape: " + m.shape,
          "polar: " + (m.polar ? "yes" : "no"),
          "note: " + m.note
        ].join(String.fromCharCode(10));
      }),
      configuration: fn("atoms.configuration", (s) => field(s, "configuration")),
      shells: fn("atoms.shells", (s) => field(s, "shells")),
      valence: fn("atoms.valence", (s) => field(s, "valence")),
      tendency: fn("atoms.tendency", (s) => field(s, "tendency")),
      details: fn("atoms.details", (symbol) => {
        const e = lookup("symbol", symbol);
        if (!e) return "no element with symbol " + String(symbol);
        return [
          e.name + " (" + e.symbol + ")",
          "number: " + e.number,
          "group: " + e.group + ", period: " + e.period + ", block: " + e.block,
          "family: " + e.family + ", synthetic: " + (e.synthetic ? "yes" : "no"),
          "configuration: " + e.configuration,
          "shells: " + e.shells.join(" ") + "  (valence " + e.valence + ")",
          "electrons: " + e.tendency + ", full shell: " + (e.full_shell ? "yes" : "no"),
          "mass: " + e.mass + (e.isotope_mass ? " (mass number of the most stable isotope)" : "")
        ].join(String.fromCharCode(10));
      })
    };
  }
});

// lib/omlang/quanta.js
var fn2, gcd, factorial, fibonacci, isPrime, mean, median, mode, variance, QUANTA, TALLY;
var init_quanta = __esm({
  "lib/omlang/quanta.js"() {
    init_Values();
    fn2 = (name, call) => ({ [BUILTIN]: true, name, fn: call });
    gcd = (a, b) => {
      let x = Math.abs(Math.trunc(a));
      let y = Math.abs(Math.trunc(b));
      while (y) {
        const t = y;
        y = x % y;
        x = t;
      }
      return x;
    };
    factorial = (n) => {
      const limit = Math.trunc(n);
      if (limit < 0) return 0;
      let total = 1;
      for (let i = 2; i <= limit; i += 1) total *= i;
      return total;
    };
    fibonacci = (n) => {
      const limit = Math.max(0, Math.trunc(n));
      let a = 0;
      let b = 1;
      for (let i = 0; i < limit; i += 1) {
        const next = a + b;
        a = b;
        b = next;
      }
      return a;
    };
    isPrime = (n) => {
      const value = Math.trunc(n);
      if (value < 2) return false;
      if (value % 2 === 0) return value === 2;
      for (let i = 3; i * i <= value; i += 2) {
        if (value % i === 0) return false;
      }
      return true;
    };
    mean = (values) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
    median = (values) => {
      if (!values.length) return 0;
      const ordered = [...values].sort((a, b) => a - b);
      const middle = Math.floor(ordered.length / 2);
      if (ordered.length % 2) return ordered[middle];
      return (ordered[middle - 1] + ordered[middle]) / 2;
    };
    mode = (values) => {
      if (!values.length) return null;
      const counts = /* @__PURE__ */ new Map();
      values.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
      let best = 0;
      counts.forEach((count) => {
        if (count > best) best = count;
      });
      for (const v of values) {
        if (counts.get(v) === best) return v;
      }
      return null;
    };
    variance = (values) => {
      if (values.length < 2) return 0;
      const average = mean(values);
      return values.reduce((total, v) => total + (v - average) ** 2, 0) / values.length;
    };
    QUANTA = {
      c: 299792458,
      G: 66743e-15,
      h: 662607015e-42,
      hbar: 1054571817e-43,
      e: 1602176634e-28,
      k: 1380649e-29,
      NA: 602214076e15,
      g: 9.80665,
      atm: 101325,
      ke: 89875517923e-1,
      kinetic: fn2("quanta.kinetic", (m, v) => 0.5 * m * v * v),
      potential: fn2("quanta.potential", (m, h) => m * 9.80665 * h),
      force: fn2("quanta.force", (m, a) => m * a),
      weight: fn2("quanta.weight", (m) => m * 9.80665),
      work: fn2("quanta.work", (f, d) => f * d),
      power: fn2("quanta.power", (w, t) => t ? w / t : 0),
      density: fn2("quanta.density", (m, v) => v ? m / v : 0),
      pressure: fn2("quanta.pressure", (f, a) => a ? f / a : 0),
      ohm: fn2("quanta.ohm", (v, r) => r ? v / r : 0),
      voltage: fn2("quanta.voltage", (i, r) => i * r),
      wave: fn2("quanta.wave", (f, wavelength) => f * wavelength),
      photon: fn2("quanta.photon", (f) => 662607015e-42 * f),
      gravity: fn2("quanta.gravity", (m1, m2, r) => r ? 66743e-15 * m1 * m2 / (r * r) : 0),
      escape: fn2("quanta.escape", (m, r) => r ? Math.sqrt(2 * 66743e-15 * m / r) : 0),
      celsius: fn2("quanta.celsius", (k) => k - 273.15),
      kelvin: fn2("quanta.kelvin", (c) => c + 273.15)
    };
    TALLY = {
      gcd: fn2("tally.gcd", gcd),
      lcm: fn2("tally.lcm", (a, b) => a === 0 || b === 0 ? 0 : Math.abs(Math.trunc(a) * Math.trunc(b)) / gcd(a, b)),
      factorial: fn2("tally.factorial", factorial),
      fibonacci: fn2("tally.fibonacci", fibonacci),
      isPrime: fn2("tally.isPrime", isPrime),
      primes: fn2("tally.primes", (limit) => {
        const out = [];
        for (let n = 2; n <= Math.trunc(limit); n += 1) if (isPrime(n)) out.push(n);
        return out;
      }),
      mean: fn2("tally.mean", mean),
      median: fn2("tally.median", median),
      mode: fn2("tally.mode", mode),
      variance: fn2("tally.variance", variance),
      stddev: fn2("tally.stddev", (values) => Math.sqrt(variance(values))),
      choose: fn2("tally.choose", (n, k) => {
        if (k < 0 || k > n) return 0;
        return factorial(n) / (factorial(k) * factorial(n - k));
      }),
      permute: fn2("tally.permute", (n, k) => {
        if (k < 0 || k > n) return 0;
        let total = 1;
        for (let i = 0; i < k; i += 1) total *= n - i;
        return total;
      }),
      clamp: fn2("tally.clamp", (n, low, high) => n < low ? low : n > high ? high : n),
      lerp: fn2("tally.lerp", (a, b, t) => a + (b - a) * t)
    };
  }
});

// lib/omlang/heritage.js
var fn3, TEXTS, PERIODS, CONTRIBUTIONS, pick, textDetails, search, HERITAGE;
var init_heritage = __esm({
  "lib/omlang/heritage.js"() {
    init_Values();
    fn3 = (name, call) => ({ [BUILTIN]: true, name, fn: call });
    TEXTS = [
      [
        "Rigveda",
        "veda",
        "Vedic Sanskrit",
        "c. 1500-1200 BCE",
        "10 mandalas, 1028 hymns",
        "the oldest of the four Vedas, hymns to the gods"
      ],
      [
        "Samaveda",
        "veda",
        "Vedic Sanskrit",
        "c. 1200-1000 BCE",
        "two parts, melodies",
        "the Veda of song, the root of Indian music"
      ],
      [
        "Yajurveda",
        "veda",
        "Vedic Sanskrit",
        "c. 1200-900 BCE",
        "prose and verse formulas",
        "the Veda of ritual formulas"
      ],
      [
        "Atharvaveda",
        "veda",
        "Vedic Sanskrit",
        "c. 1200-900 BCE",
        "20 books, ~730 hymns",
        "the Veda of everyday life: healing, charms, kingship"
      ],
      [
        "Upanishads",
        "philosophy",
        "Sanskrit",
        "c. 800-200 BCE",
        "13 principal texts",
        "the closing part of the Vedas, on the self and the absolute"
      ],
      [
        "Mahabharata",
        "epic",
        "Sanskrit",
        "c. 400 BCE-400 CE",
        "18 parvas, ~100,000 verses",
        "the longest epic ever composed, and the source of the Gita"
      ],
      [
        "Bhagavad Gita",
        "epic",
        "Sanskrit",
        "c. 200 BCE-200 CE",
        "18 chapters, 700 verses",
        "Krishna's counsel to Arjuna, inside the Mahabharata"
      ],
      [
        "Ramayana",
        "epic",
        "Sanskrit",
        "c. 500-100 BCE",
        "7 kandas, ~24,000 verses",
        "attributed to Valmiki, the story of Rama"
      ],
      [
        "Arthashastra",
        "treatise",
        "Sanskrit",
        "c. 4th century BCE",
        "15 books",
        "Kautilya on statecraft, economy and war"
      ],
      [
        "Natyashastra",
        "treatise",
        "Sanskrit",
        "c. 200 BCE-200 CE",
        "36 chapters",
        "Bharata on drama, dance and music"
      ],
      [
        "Charaka Samhita",
        "medicine",
        "Sanskrit",
        "c. 100 CE",
        "8 sections",
        "the founding text of Ayurveda on the body and its treatment"
      ],
      [
        "Sushruta Samhita",
        "medicine",
        "Sanskrit",
        "c. 600 BCE-100 CE",
        "6 sections",
        "surgery, instruments and reconstruction"
      ],
      [
        "Panchatantra",
        "fable",
        "Sanskrit",
        "c. 300 BCE-300 CE",
        "5 books",
        "Vishnu Sharma's animal fables, translated across the world"
      ],
      [
        "Abhijnanashakuntalam",
        "drama",
        "Sanskrit",
        "c. 5th century CE",
        "7 acts",
        "Kalidasa's play, among the first Indian works translated into English"
      ],
      [
        "Aryabhatiya",
        "mathematics",
        "Sanskrit",
        "499 CE",
        "4 chapters, 121 verses",
        "Aryabhata on numbers, planets and the earth's rotation"
      ],
      [
        "Brahmasphutasiddhanta",
        "mathematics",
        "Sanskrit",
        "628 CE",
        "25 chapters",
        "Brahmagupta, where zero becomes a number with rules"
      ],
      [
        "Lilavati",
        "mathematics",
        "Sanskrit",
        "1150 CE",
        "13 chapters",
        "Bhaskara II's arithmetic, taught through verse problems"
      ],
      [
        "Sangam literature",
        "poetry",
        "Tamil",
        "c. 300 BCE-300 CE",
        "eight anthologies",
        "the earliest Tamil poems, on love and war"
      ],
      [
        "Tolkappiyam",
        "grammar",
        "Tamil",
        "c. 300 BCE-200 CE",
        "3 books",
        "the oldest surviving Tamil grammar"
      ]
    ];
    PERIODS = [
      [
        "Indus Valley Civilisation",
        "c. 3300-1300 BCE",
        "north-west",
        "planned cities, drains, seals and a script still unread"
      ],
      ["Vedic period", "c. 1500-500 BCE", "north", "the Vedas composed, iron in use, kingdoms forming"],
      [
        "Mahajanapadas",
        "c. 600-345 BCE",
        "north",
        "sixteen great states, and the rise of Buddhism and Jainism"
      ],
      [
        "Maurya Empire",
        "321-185 BCE",
        "most of the subcontinent",
        "Chandragupta and Ashoka; the first near-unified state"
      ],
      ["Gupta Empire", "c. 320-550 CE", "north", "called a golden age: mathematics, astronomy, literature"],
      [
        "Chola dynasty",
        "c. 300 BCE-1279 CE",
        "south",
        "sea trade to south-east Asia, and the great temples"
      ],
      ["Delhi Sultanate", "1206-1526", "north", "five dynasties, and the building of Delhi"],
      ["Vijayanagara", "1336-1646", "south", "Hampi, and a last great southern empire"],
      [
        "Mughal Empire",
        "1526-1857",
        "most of the subcontinent",
        "architecture, painting, and a centralised revenue system"
      ],
      [
        "British rule",
        "1757-1947",
        "the whole subcontinent",
        "company rule, then the crown; railways, famine and unrest"
      ],
      [
        "Independence",
        "15 August 1947",
        "the whole subcontinent",
        "the end of colonial rule, and the partition"
      ],
      ["Republic", "26 January 1950", "the whole subcontinent", "the constitution comes into force"]
    ];
    CONTRIBUTIONS = [
      [
        "Zero as a number",
        "Brahmagupta, 628 CE",
        "not a place-holder but a number with rules for arithmetic"
      ],
      [
        "Decimal place value",
        "India, c. 500 CE",
        "the system the world counts in, carried west through the Arabs"
      ],
      [
        "Pythagorean triples",
        "Baudhayana's Sulba Sutras, c. 800 BCE",
        "triples listed for altar construction, centuries before Pythagoras"
      ],
      [
        "Binary numbers",
        "Pingala's Chandahshastra, c. 300 BCE",
        "combinations of long and short syllables, counted in two states"
      ],
      [
        "Fibonacci sequence",
        "Pingala, then Hemachandra, c. 1150 CE",
        "the same recurrence, used to count metre"
      ],
      [
        "Earth rotates",
        "Aryabhata, 499 CE",
        "he said the apparent motion of the stars is the earth turning"
      ],
      ["Cause of eclipses", "Aryabhata, 499 CE", "shadows, not a demon swallowing the sun"],
      ["Surgery", "Sushruta, c. 600 BCE", "instruments, procedures, and reconstruction of the nose"],
      ["Ayurveda", "Charaka and Sushruta", "a system of medicine built on diagnosis and lifestyle"],
      [
        "Yoga",
        "codified by Patanjali, c. 400 CE",
        "a discipline of body and mind, now practised worldwide"
      ],
      [
        "Chess",
        "chaturanga, c. 6th century CE",
        "the board game that travelled to Persia and then to Europe"
      ],
      [
        "Wootz steel",
        "south India, c. 300 BCE",
        "crucible steel, exported and famous as Damascus steel"
      ],
      ["Iron pillar of Delhi", "c. 400 CE", "1600 years in the rain and barely rusted"],
      [
        "Stepwells",
        "Gujarat and Rajasthan, c. 600-1500 CE",
        "architecture that stores and cools water"
      ],
      ["Cotton cloth", "India, from antiquity", "spun and woven here long before Europe had it"]
    ];
    pick = (rows, key, value) => {
      const wanted = String(value).trim().toLowerCase();
      return rows.find((row) => String(row[key]).toLowerCase() === wanted) || null;
    };
    textDetails = (name) => {
      const row = pick(TEXTS, 0, name);
      if (!row) return "no text called " + String(name);
      return [
        row[0] + " (" + row[1] + ")",
        "language: " + row[2] + ", date: " + row[3],
        "size: " + row[4],
        "what it is: " + row[5]
      ].join(String.fromCharCode(10));
    };
    search = (word) => {
      const wanted = String(word).trim().toLowerCase();
      const found = [];
      TEXTS.forEach((row) => {
        if (row.some((cell) => String(cell).toLowerCase().includes(wanted))) {
          found.push({ kind: "text", name: row[0], note: row[5] });
        }
      });
      PERIODS.forEach((row) => {
        if (row.some((cell) => String(cell).toLowerCase().includes(wanted))) {
          found.push({ kind: "period", name: row[0], note: row[3] });
        }
      });
      CONTRIBUTIONS.forEach((row) => {
        if (row.some((cell) => String(cell).toLowerCase().includes(wanted))) {
          found.push({ kind: "contribution", name: row[0], note: row[2] });
        }
      });
      return found;
    };
    HERITAGE = {
      textCount: fn3("heritage.textCount", () => TEXTS.length),
      texts: fn3("heritage.texts", () => TEXTS.map((t) => ({
        name: t[0],
        kind: t[1],
        language: t[2],
        date: t[3],
        size: t[4],
        note: t[5]
      }))),
      text: fn3("heritage.text", textDetails),
      periods: fn3("heritage.periods", () => PERIODS.map((p) => ({
        name: p[0],
        span: p[1],
        region: p[2],
        note: p[3]
      }))),
      period: fn3("heritage.period", (name) => {
        const row = pick(PERIODS, 0, name);
        return row ? { name: row[0], span: row[1], region: row[2], note: row[3] } : null;
      }),
      contributions: fn3("heritage.contributions", () => CONTRIBUTIONS.map((c) => ({
        what: c[0],
        who: c[1],
        why: c[2]
      }))),
      contribution: fn3("heritage.contribution", (name) => {
        const row = pick(CONTRIBUTIONS, 0, name);
        return row ? { what: row[0], who: row[1], why: row[2] } : null;
      }),
      search: fn3("heritage.search", search),
      counts: fn3("heritage.counts", () => ({
        texts: TEXTS.length,
        periods: PERIODS.length,
        contributions: CONTRIBUTIONS.length
      }))
    };
  }
});

// lib/omlang/wire.js
var fn4, explain, WIRE;
var init_wire = __esm({
  "lib/omlang/wire.js"() {
    init_Values();
    init_Errors();
    fn4 = (name, call) => ({ [BUILTIN]: true, name, fn: call });
    explain = (name) => fn4(`wire.${name}`, () => {
      throw new OmlangError(
        "wire works in the terminal compiler, not in the browser: a tab cannot wait for a reply",
        null,
        "Runtime"
      );
    });
    WIRE = {
      get: explain("get"),
      post: explain("post"),
      status: explain("status"),
      timeout: 10,
      maxBytes: 1e6
    };
  }
});

// lib/omlang/lattice.js
var fn5, asGrid, LATTICE;
var init_lattice = __esm({
  "lib/omlang/lattice.js"() {
    init_Values();
    fn5 = (name, call) => ({ [BUILTIN]: true, name, fn: call });
    asGrid = (value, side) => {
      if (!Array.isArray(value) || !value.length || !Array.isArray(value[0])) {
        throw new Error(`lattice needs a grid on the ${side}`);
      }
      return value;
    };
    LATTICE = {
      multiply: fn5("lattice.multiply", (a, b) => {
        asGrid(a, "left");
        asGrid(b, "right");
        if (a[0].length !== b.length) {
          throw new Error(`Cannot multiply a ${a.length}x${a[0].length} grid by a ${b.length}x${b[0].length} one`);
        }
        return makeMatrix(a.map((row) => b[0].map((_, column) => row.reduce((total, cell, k) => total + cell * b[k][column], 0))));
      }),
      bias: fn5("lattice.bias", (a, offsets) => {
        asGrid(a, "left");
        const list = Array.isArray(offsets) ? offsets : [offsets];
        return makeMatrix(a.map((row) => row.map((cell, i) => cell + (i < list.length ? list[i] : list[list.length - 1]))));
      }),
      scale: fn5("lattice.scale", (a, factor) => {
        asGrid(a, "left");
        return makeMatrix(a.map((row) => row.map((cell) => cell * factor)));
      }),
      mapCells: fn5("lattice.mapCells", (a, call) => {
        asGrid(a, "left");
        return makeMatrix(a.map((row) => row.map((cell) => call.fn(cell))));
      })
    };
  }
});

// lib/omlang/glyph.js
var fn6, line, circle, ink, polygonPath, GLYPH;
var init_glyph = __esm({
  "lib/omlang/glyph.js"() {
    init_Values();
    init_Scene();
    fn6 = (name, call) => ({ [BUILTIN]: true, name, fn: call });
    line = (x1, y1, x2, y2) => pushOp("line", [x1, y1, x2, y2]);
    circle = (x, y, r) => pushOp("circle", [x, y, r]);
    ink = (colour) => {
      if (colour) pushOp("color", [colour]);
    };
    polygonPath = (points) => {
      for (let i = 0; i < points.length - 1; i += 1) {
        line(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
      }
      const first = points[0];
      const last = points[points.length - 1];
      line(last[0], last[1], first[0], first[1]);
    };
    GLYPH = {
      polygon: fn6("glyph.polygon", (points, colour) => {
        if (!Array.isArray(points) || points.length < 2) return null;
        ink(colour);
        polygonPath(points);
        return null;
      }),
      star: fn6("glyph.star", (cx, cy, outer, inner, points = 5, colour) => {
        ink(colour);
        const count = Math.max(3, Math.trunc(points));
        const path = [];
        for (let i = 0; i < count * 2; i += 1) {
          const radius = i % 2 === 0 ? outer : inner;
          const angle = Math.PI * i / count - Math.PI / 2;
          path.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
        }
        polygonPath(path);
        return null;
      }),
      arc: fn6("glyph.arc", (cx, cy, radius, start = 0, end = 360, steps = 24, colour) => {
        ink(colour);
        const count = Math.max(2, Math.trunc(steps));
        const span = (end - start) / count;
        let previous = null;
        for (let i = 0; i <= count; i += 1) {
          const angle = (start + span * i) * Math.PI / 180;
          const point = [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
          if (previous) line(previous[0], previous[1], point[0], point[1]);
          previous = point;
        }
        return null;
      }),
      wedge: fn6("glyph.wedge", (cx, cy, radius, start = 0, end = 90, steps = 18, colour) => {
        ink(colour);
        const count = Math.max(2, Math.trunc(steps));
        const span = (end - start) / count;
        let previous = null;
        for (let i = 0; i <= count; i += 1) {
          const angle = (start + span * i) * Math.PI / 180;
          const point = [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
          if (previous) line(previous[0], previous[1], point[0], point[1]);
          else line(cx, cy, point[0], point[1]);
          previous = point;
        }
        line(cx, cy, previous[0], previous[1]);
        return null;
      }),
      ring: fn6("glyph.ring", (cx, cy, radius, thickness = 6, steps = 36, colour) => {
        ink(colour);
        const count = Math.max(8, Math.trunc(steps));
        for (let i = 0; i < count; i += 1) {
          const angle = 2 * Math.PI * i / count;
          circle(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, thickness / 2);
        }
        return null;
      }),
      arrow: fn6("glyph.arrow", (x1, y1, x2, y2, head = 12, colour) => {
        ink(colour);
        line(x1, y1, x2, y2);
        const angle = Math.atan2(y2 - y1, x2 - x1);
        for (const turn2 of [150 * Math.PI / 180, -150 * Math.PI / 180]) {
          line(x2, y2, x2 + Math.cos(angle + turn2) * head, y2 + Math.sin(angle + turn2) * head);
        }
        return null;
      }),
      grid: fn6("glyph.grid", (cols, rows, left, top, cell, gap = 0, colour) => {
        ink(colour);
        for (let r = 0; r < Math.trunc(rows); r += 1) {
          for (let c = 0; c < Math.trunc(cols); c += 1) {
            circle(left + c * (cell + gap), top + r * (cell + gap), cell / 6);
          }
        }
        return null;
      })
    };
  }
});

// lib/omlang/stage.js
var fn7, canvas, ink2, SCENE;
var init_stage = __esm({
  "lib/omlang/stage.js"() {
    init_Values();
    init_Scene();
    fn7 = (name, call) => ({ [BUILTIN]: true, name, fn: call });
    canvas = () => {
      const scene = currentScene();
      return [scene.width, scene.height];
    };
    ink2 = (colour) => {
      if (typeof colour === "string" && colour) pushOp("color", [colour]);
    };
    SCENE = {
      background: fn7("scene.background", (colour) => {
        const scene = resetScene();
        scene.ops.push({ op: "clear", args: [typeof colour === "string" ? colour : null] });
        return null;
      }),
      frame: fn7("scene.frame", (x, y, w, h, colour) => {
        ink2(colour);
        pushOp("line", [x, y, x + w, y]);
        pushOp("line", [x + w, y, x + w, y + h]);
        pushOp("line", [x + w, y + h, x, y + h]);
        pushOp("line", [x, y + h, x, y]);
        return null;
      }),
      divider: fn7("scene.divider", (y, colour) => {
        const [width] = canvas();
        ink2(colour);
        pushOp("line", [0, y, width, y]);
        return null;
      }),
      title: fn7("scene.title", (words, colour) => {
        const [width] = canvas();
        ink2(colour);
        pushOp("text", [String(words), width / 2, 28, "center", 20]);
        return null;
      }),
      caption: fn7("scene.caption", (words, colour) => {
        const [width, height] = canvas();
        ink2(colour);
        pushOp("text", [String(words), width / 2, height - 12, "center", 12]);
        return null;
      }),
      legend: fn7("scene.legend", (names, inks) => {
        if (!Array.isArray(names)) return null;
        names.forEach((name, index) => {
          const colour = Array.isArray(inks) && index < inks.length ? inks[index] : null;
          ink2(colour);
          pushOp("circle", [16 + index * 96, 18, 5]);
          pushOp("text", [String(name), 26 + index * 96, 22, "left", 12]);
        });
        return null;
      })
    };
  }
});

// lib/omlang/Engine.js
var Engine_exports = {};
__export(Engine_exports, {
  checkSource: () => checkSource,
  createModuleLoader: () => createModuleLoader,
  loadModuleSource: () => loadModuleSource,
  runOmLang: () => runOmLang
});
module.exports = __toCommonJS(Engine_exports);

// lib/omlang/Lexer.js
init_Errors();
var KEYWORDS = /* @__PURE__ */ new Set([
  "say",
  "ask",
  "when",
  "elsewhen",
  "otherwise",
  "loop",
  "each",
  "repeat",
  "craft",
  "give",
  "halt",
  "skip",
  "fling",
  "guard",
  "oops",
  "record",
  "grid",
  "bring",
  "take",
  "yes",
  "no",
  "nothing",
  "both",
  "either",
  "invert",
  "till",
  "among",
  "pick",
  "weave",
  "trace"
]);
var TWO_CHAR_OPS = /* @__PURE__ */ new Set(["==", "!=", "<=", ">=", "&&", "||"]);
var ONE_CHAR_OPS = /* @__PURE__ */ new Set(["+", "-", "*", "/", "%", "<", ">", "=", "!"]);
var PUNCTUATION = /* @__PURE__ */ new Set(["(", ")", "[", "]", "{", "}", ",", ".", ":", "|"]);
var ESCAPES = { n: "\n", t: "	", r: "\r", "\\": "\\", '"': '"', "'": "'" };
var isDigit = (ch) => ch >= "0" && ch <= "9";
var isIdentStart = (ch) => /[A-Za-z_]/.test(ch);
var isIdentPart = (ch) => /[A-Za-z0-9_]/.test(ch);
function tokenize(source) {
  const tokens = [];
  const length = source.length;
  let i = 0;
  let line3 = 1;
  let col = 1;
  let bracketDepth = 0;
  const push = (type, value, l, c) => tokens.push({ type, value, line: l, col: c });
  while (i < length) {
    const ch = source[i];
    if (ch === " " || ch === "	" || ch === "\r") {
      i += 1;
      col += 1;
      continue;
    }
    if (ch === "\n") {
      const last = tokens[tokens.length - 1];
      if (bracketDepth === 0 && last && last.type !== "NEWLINE") push("NEWLINE", "\n", line3, col);
      line3 += 1;
      col = 1;
      i += 1;
      continue;
    }
    if (ch === "/" && source[i + 1] === "/") {
      while (i < length && source[i] !== "\n") {
        i += 1;
        col += 1;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      const startLine = line3;
      const startCol = col;
      const quote = ch;
      let value = "";
      let closed = false;
      i += 1;
      col += 1;
      while (i < length) {
        const c = source[i];
        if (c === "\\") {
          const escaped = source[i + 1];
          if (escaped === void 0) break;
          value += Object.prototype.hasOwnProperty.call(ESCAPES, escaped) ? ESCAPES[escaped] : escaped;
          i += 2;
          col += 2;
          continue;
        }
        if (c === quote) {
          i += 1;
          col += 1;
          closed = true;
          break;
        }
        if (c === "\n") break;
        value += c;
        i += 1;
        col += 1;
      }
      if (!closed) {
        throw new OmlangError("Unterminated string literal", { line: startLine, col: startCol }, "Syntax");
      }
      push("STRING", value, startLine, startCol);
      continue;
    }
    if (isDigit(ch)) {
      const startLine = line3;
      const startCol = col;
      let raw = "";
      while (i < length && isDigit(source[i])) {
        raw += source[i];
        i += 1;
        col += 1;
      }
      if (source[i] === "." && isDigit(source[i + 1] || "")) {
        raw += ".";
        i += 1;
        col += 1;
        while (i < length && isDigit(source[i])) {
          raw += source[i];
          i += 1;
          col += 1;
        }
      }
      if (source[i] === "e" || source[i] === "E") {
        let j = i + 1;
        let exponent = "e";
        if (source[j] === "+" || source[j] === "-") {
          exponent += source[j];
          j += 1;
        }
        if (isDigit(source[j] || "")) {
          while (j < length && isDigit(source[j])) {
            exponent += source[j];
            j += 1;
          }
          col += j - i;
          i = j;
          raw += exponent;
        }
      }
      const plain = /^[0-9]+$/.test(raw);
      const value = plain && !Number.isSafeInteger(Number(raw)) ? BigInt(raw) : Number(raw);
      push("NUMBER", value, startLine, startCol);
      continue;
    }
    if (isIdentStart(ch)) {
      const startLine = line3;
      const startCol = col;
      let word = "";
      while (i < length && isIdentPart(source[i])) {
        word += source[i];
        i += 1;
        col += 1;
      }
      push(KEYWORDS.has(word) ? "KEYWORD" : "IDENT", word, startLine, startCol);
      continue;
    }
    const two = source.substr(i, 2);
    if (TWO_CHAR_OPS.has(two)) {
      push("OP", two, line3, col);
      i += 2;
      col += 2;
      continue;
    }
    if (ONE_CHAR_OPS.has(ch)) {
      push("OP", ch, line3, col);
      i += 1;
      col += 1;
      continue;
    }
    if (PUNCTUATION.has(ch)) {
      if (ch === "(" || ch === "[") bracketDepth += 1;
      if ((ch === ")" || ch === "]") && bracketDepth > 0) bracketDepth -= 1;
      push("PUNCT", ch, line3, col);
      i += 1;
      col += 1;
      continue;
    }
    throw new OmlangError(`Unexpected character '${ch}'`, { line: line3, col }, "Syntax");
  }
  push("EOF", "", line3, col);
  return tokens;
}

// lib/omlang/Parser.js
init_Errors();
function parse(tokens) {
  return new Parser(tokens).parseProgram();
}
var Parser = class _Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }
  peek(offset = 0) {
    const index = Math.min(this.pos + offset, this.tokens.length - 1);
    return this.tokens[index];
  }
  next() {
    const token = this.tokens[this.pos];
    if (this.pos < this.tokens.length - 1) this.pos += 1;
    return token;
  }
  is(type, value) {
    const token = this.peek();
    return token.type === type && (value === void 0 || token.value === value);
  }
  isKeyword(word) {
    return this.is("KEYWORD", word);
  }
  isPunct(value) {
    return this.is("PUNCT", value);
  }
  isOp(value) {
    return this.is("OP", value);
  }
  eat(type, value) {
    if (this.is(type, value)) return this.next();
    return null;
  }
  expect(type, value, message) {
    if (this.is(type, value)) return this.next();
    throw new OmlangError(message, this.peek(), "Syntax");
  }
  skipNewlines() {
    while (this.is("NEWLINE")) this.next();
  }
  parseProgram() {
    const body = [];
    this.skipNewlines();
    while (!this.is("EOF")) {
      const statement = this.parseStatement();
      if (statement) body.push(statement);
      this.skipNewlines();
    }
    return { type: "Program", body };
  }
  parseStatement() {
    const token = this.peek();
    if (token.type === "NEWLINE") {
      this.next();
      return null;
    }
    if (token.type === "IDENT" && token.value === "class") {
      const after = this.peek(1);
      if (after && (after.type === "IDENT" || after.type === "KEYWORD")) {
        throw new OmlangError(
          "OmLang has no classes \u2014 write a `record` for the fields and `craft` functions for the steps (no methods, no inheritance)",
          token,
          "Syntax"
        );
      }
    }
    if (token.type === "KEYWORD") {
      switch (token.value) {
        case "say":
          return this.parseShow();
        case "ask":
          return this.parseAsk();
        case "when":
          return this.parseIf();
        case "loop":
          return this.parseWhile();
        case "each":
          return this.parseFor();
        case "repeat":
          return this.parseFor();
        case "craft":
          return this.parseFunc();
        case "give":
          return this.parseReturn();
        case "halt":
          return { type: "Break", token: this.next() };
        case "skip":
          return { type: "Continue", token: this.next() };
        case "fling":
          return this.parseThrow();
        case "guard":
          return this.parseTry();
        case "grid":
          return this.parseMatrix();
        case "trace":
          return this.parseTrace();
        case "bring":
          return this.parseUse();
        case "take":
          return this.parseFromImport();
        default:
          break;
      }
    }
    return this.parseAssignmentOrExpression();
  }
  parseAsk() {
    const token = this.next();
    let prompt = null;
    if (this.peek().type === "STRING") {
      prompt = this.next().value;
      this.eat("PUNCT", ",");
    }
    const nameToken = this.expect("IDENT", void 0, "Expected a name after 'ask'");
    return { type: "Ask", name: nameToken.value, prompt, token };
  }
  parseTrace() {
    const token = this.next();
    const expr = this.parseExpression();
    return { type: "Trace", expr, token };
  }
  parseShow() {
    const token = this.next();
    const expr = this.parseExpression();
    return { type: "Show", expr, token };
  }
  parseBlock() {
    this.expect("PUNCT", "{", "Expected '{' to open a block");
    const body = [];
    this.skipNewlines();
    while (!this.isPunct("}") && !this.is("EOF")) {
      const statement = this.parseStatement();
      if (statement) body.push(statement);
      this.skipNewlines();
    }
    this.expect("PUNCT", "}", "Expected '}' to close the block");
    return body;
  }
  parseIf() {
    const token = this.next();
    const branches = [];
    const firstCondition = this.parseExpression();
    branches.push({ condition: firstCondition, body: this.parseBlock() });
    for (; ; ) {
      this.skipNewlines();
      if (this.isKeyword("elsewhen")) {
        this.next();
      } else {
        break;
      }
      const condition = this.parseExpression();
      branches.push({ condition, body: this.parseBlock() });
    }
    this.skipNewlines();
    let elseBody = null;
    if (this.isKeyword("otherwise")) {
      this.next();
      elseBody = this.parseBlock();
    }
    return { type: "If", branches, elseBody, token };
  }
  nextIsBrace() {
    const next = this.peek(1);
    return next.type === "PUNCT" && next.value === "{";
  }
  parseWhile() {
    const token = this.next();
    const condition = this.parseExpression();
    const body = this.parseBlock();
    return { type: "While", condition, body, token };
  }
  parseFor() {
    const token = this.next();
    let nameToken = this.expect("IDENT", void 0, "Expected a variable name after 'each'");
    let indexName;
    if (this.isPunct(",")) {
      this.next();
      indexName = nameToken.value;
      nameToken = this.expect("IDENT", void 0, "Expected a variable name after ','");
    }
    if (this.isKeyword("among")) {
      this.next();
      const list = this.parseExpression();
      const body2 = this.parseBlock();
      const node = { type: "ForIn", name: nameToken.value, list, body: body2, token };
      if (indexName !== void 0) node.index = indexName;
      return node;
    }
    if (indexName !== void 0) {
      throw new OmlangError("each i, x needs 'among' and a list", token, "Syntax");
    }
    this.expect("OP", "=", "Expected '=' or 'among' after the loop variable");
    const from = this.parseExpression();
    this.expect("KEYWORD", "till", "Expected 'till' in the counting loop");
    const to = this.parseExpression();
    const body = this.parseBlock();
    return { type: "For", name: nameToken.value, from, to, body, token };
  }
  parseTemplate() {
    const token = this.next();
    const piece = this.peek();
    if (piece.type !== "STRING") {
      throw new OmlangError("weave needs a string after it", piece, "Syntax");
    }
    this.next();
    const text = piece.value;
    const parts = [];
    let literal = "";
    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === "{" && text.slice(i, i + 2) === "{{") {
        literal += "{";
        i += 2;
        continue;
      }
      if (ch === "}" && text.slice(i, i + 2) === "}}") {
        literal += "}";
        i += 2;
        continue;
      }
      if (ch === "{") {
        let depth = 1;
        let j = i + 1;
        while (j < text.length && depth > 0) {
          if (text[j] === "{") depth += 1;
          else if (text[j] === "}") depth -= 1;
          j += 1;
        }
        if (depth !== 0) {
          throw new OmlangError("A { in the weave string is never closed", piece, "Syntax");
        }
        const source = text.slice(i + 1, j - 1).trim();
        if (!source) {
          throw new OmlangError("A {} in the weave string has no expression", piece, "Syntax");
        }
        const inner = new _Parser(tokenize(source));
        inner.skipNewlines();
        const expr = inner.parseExpression();
        inner.skipNewlines();
        if (inner.peek().type !== "EOF") {
          throw new OmlangError("Something is left over in the weave expression", piece, "Syntax");
        }
        if (literal) {
          parts.push({ text: literal });
          literal = "";
        }
        parts.push({ expr });
        i = j;
        continue;
      }
      literal += ch;
      i += 1;
    }
    if (literal) parts.push({ text: literal });
    return { type: "Template", parts, token };
  }
  parseLambda() {
    const token = this.next();
    let params;
    let defaults = {};
    if (this.isPunct("(")) {
      ({ params, defaults } = this.parenthesisedParams());
    } else if (this.isPunct("{")) {
      params = [];
    } else {
      ({ params, defaults } = this.bareParams());
    }
    const body = this.parseBlock();
    return { type: "FuncExpr", params, defaults, body, token };
  }
  parseFunc() {
    const token = this.next();
    const nameToken = this.expect("IDENT", void 0, "Expected a function name after 'craft'");
    const { params, defaults } = this.isPunct("(") ? this.parenthesisedParams() : this.bareParams();
    const body = this.parseBlock();
    return { type: "FuncDecl", name: nameToken.value, params, defaults, body, token };
  }
  /** A parameter name, and its default value when it has one: `n = 0`. */
  oneParam() {
    const param = this.expect("IDENT", void 0, "Expected a parameter name");
    if (this.eat("OP", "=")) return { name: param.value, default: this.parseExpression() };
    return { name: param.value, default: null };
  }
  parenthesisedParams() {
    this.expect("PUNCT", "(", "Expected '(' after the function name");
    const params = [];
    const defaults = {};
    if (!this.isPunct(")")) {
      do {
        const { name, default: value } = this.oneParam();
        if (value !== null) defaults[params.length] = value;
        params.push(name);
      } while (this.eat("PUNCT", ","));
    }
    this.expect("PUNCT", ")", "Expected ')' after the parameters");
    return { params, defaults };
  }
  bareParams() {
    const params = [];
    const defaults = {};
    if (this.isPunct("{")) return { params, defaults };
    do {
      const { name, default: value } = this.oneParam();
      if (value !== null) defaults[params.length] = value;
      params.push(name);
    } while (this.eat("PUNCT", ","));
    if (!this.isPunct("{")) {
      throw new OmlangError(
        "Expected ',' between parameter names, or '{' to open the body",
        this.peek(),
        "Syntax"
      );
    }
    return { params, defaults };
  }
  /** Can the next token begin a bare argument list? */
  startsArgument() {
    const token = this.peek();
    if (token.type === "NUMBER" || token.type === "STRING" || token.type === "IDENT") return true;
    if (token.type === "KEYWORD" && ["yes", "no", "nothing", "record"].includes(token.value)) return true;
    return false;
  }
  bareArguments() {
    const args = [this.parseExpression()];
    while (this.eat("PUNCT", ",")) args.push(this.parseExpression());
    return args;
  }
  parseReturn() {
    const token = this.next();
    if (this.is("NEWLINE") || this.isPunct("}") || this.is("EOF")) {
      return { type: "Return", value: null, token };
    }
    const value = this.parseExpression();
    return { type: "Return", value, token };
  }
  parseThrow() {
    const token = this.next();
    const value = this.parseExpression();
    return { type: "Throw", value, token };
  }
  parseTry() {
    const token = this.next();
    const body = this.parseBlock();
    this.skipNewlines();
    if (this.isKeyword("oops")) this.next();
    else this.expect("KEYWORD", "except", "Expected 'except' or 'oops' after the try block");
    let errorName = null;
    if (this.is("IDENT")) errorName = this.next().value;
    const handler = this.parseBlock();
    return { type: "Try", body, errorName, handler, token };
  }
  parseUse() {
    const token = this.next();
    const pathToken = this.expect("STRING", void 0, "Expected a module name in quotes after 'bring'");
    return { type: "Use", path: pathToken.value, token };
  }
  parseFromImport() {
    const token = this.next();
    const pathToken = this.expect("STRING", void 0, "Expected a module name in quotes after 'take'");
    this.expect("KEYWORD", "pick", "Expected 'pick' after the module name");
    const names = [this.expect("IDENT", void 0, "Expected a name to import").value];
    while (this.eat("PUNCT", ",")) {
      names.push(this.expect("IDENT", void 0, "Expected a name to import").value);
    }
    return { type: "FromImport", path: pathToken.value, names, token };
  }
  parseMatrix() {
    const token = this.next();
    const nameToken = this.expect("IDENT", void 0, "Expected a name after 'grid'");
    this.expect("OP", "=", "Expected '=' after the matrix name");
    const value = this.parseExpression();
    return { type: "MatrixDecl", name: nameToken.value, value, token };
  }
  parseAssignmentOrExpression() {
    const start = this.peek();
    const expr = this.parseExpression();
    if (this.isPunct(",") && expr.type === "Var") {
      const targets = [expr];
      while (this.eat("PUNCT", ",")) targets.push(this.parseExpression());
      const eq = this.expect("OP", "=", "Expected '=' after the names");
      const values = [this.parseExpression()];
      while (this.eat("PUNCT", ",")) values.push(this.parseExpression());
      return { type: "MultiAssign", targets, values, token: eq };
    }
    if (this.isOp("=")) {
      const eq = this.next();
      if (expr.type !== "Var" && expr.type !== "Index" && expr.type !== "Member") {
        throw new OmlangError("Invalid assignment target", eq, "Syntax");
      }
      const value = this.parseExpression();
      return { type: "Assign", target: expr, value, token: eq };
    }
    return { type: "ExprStatement", expr, token: start };
  }
  // ---- expressions, lowest precedence first ----
  parseExpression() {
    return this.parseOr();
  }
  parseOr() {
    let left = this.parseAnd();
    while (this.isOp("||") || this.isKeyword("either")) {
      const token = this.next();
      const right2 = this.parseAnd();
      left = { type: "Binary", op: token.value === "either" ? "||" : token.value, left, right: right2, token };
    }
    return left;
  }
  parseAnd() {
    let left = this.parseEquality();
    while (this.isOp("&&") || this.isKeyword("both")) {
      const token = this.next();
      const right2 = this.parseEquality();
      left = { type: "Binary", op: token.value === "both" ? "&&" : token.value, left, right: right2, token };
    }
    return left;
  }
  parseEquality() {
    let left = this.parseComparison();
    while (this.isOp("==") || this.isOp("!=")) {
      const token = this.next();
      const right2 = this.parseComparison();
      left = { type: "Binary", op: token.value, left, right: right2, token };
    }
    return left;
  }
  parseComparison() {
    let left = this.parseAdditive();
    while (this.isOp("<") || this.isOp(">") || this.isOp("<=") || this.isOp(">=")) {
      const token = this.next();
      const right2 = this.parseAdditive();
      left = { type: "Binary", op: token.value, left, right: right2, token };
    }
    return left;
  }
  parseAdditive() {
    let left = this.parseMultiplicative();
    while (this.isOp("+") || this.isOp("-")) {
      const token = this.next();
      const right2 = this.parseMultiplicative();
      left = { type: "Binary", op: token.value, left, right: right2, token };
    }
    return left;
  }
  parseMultiplicative() {
    let left = this.parseUnary();
    while (this.isOp("*") || this.isOp("/") || this.isOp("%")) {
      const token = this.next();
      const right2 = this.parseUnary();
      left = { type: "Binary", op: token.value, left, right: right2, token };
    }
    return left;
  }
  parseUnary() {
    if (this.isOp("!") || this.isOp("-") || this.isKeyword("invert")) {
      const token = this.next();
      const operand = this.parseUnary();
      const op = token.value === "invert" ? "!" : token.value;
      return { type: "Unary", op, operand, token };
    }
    return this.parsePostfix();
  }
  parsePostfix() {
    let expr = this.parsePrimary();
    if (expr.type === "Var" && this.startsArgument()) {
      expr = { type: "Call", callee: expr, args: this.bareArguments(), token: expr.token };
    }
    for (; ; ) {
      if (this.isPunct("(")) {
        const token = this.next();
        const args = [];
        if (!this.isPunct(")")) {
          do {
            args.push(this.parseExpression());
          } while (this.eat("PUNCT", ","));
        }
        this.expect("PUNCT", ")", "Expected ')' after the arguments");
        expr = { type: "Call", callee: expr, args, token };
        continue;
      }
      if (this.isPunct("[")) {
        const token = this.next();
        let start = null;
        if (!this.isPunct(":")) start = this.parseExpression();
        if (this.eat("PUNCT", ":")) {
          let end = null;
          if (!this.isPunct("]")) end = this.parseExpression();
          this.expect("PUNCT", "]", "Expected ']' after the slice");
          expr = { type: "Slice", object: expr, start, end, token };
          continue;
        }
        this.expect("PUNCT", "]", "Expected ']' after the index");
        expr = { type: "Index", object: expr, index: start, token };
        continue;
      }
      if (this.isPunct(".")) {
        this.next();
        const nameToken = this.peek();
        if (nameToken.type !== "IDENT" && nameToken.type !== "KEYWORD") {
          throw new OmlangError("Expected a property name after '.'", nameToken, "Syntax");
        }
        this.next();
        expr = { type: "Member", object: expr, name: String(nameToken.value), token: nameToken };
        continue;
      }
      break;
    }
    return expr;
  }
  parsePrimary() {
    const token = this.peek();
    if (token.type === "KEYWORD" && token.value === "when") {
      this.next();
      const condition = this.parseExpression();
      this.expect("PUNCT", "{", "expected { after the condition");
      this.skipNewlines();
      const thenValue = this.parseExpression();
      this.skipNewlines();
      this.expect("PUNCT", "}", "expected } to close the branch");
      this.skipNewlines();
      const after = this.peek();
      if (!(after.type === "KEYWORD" && (after.value === "otherwise" || after.value === "else"))) {
        throw new OmlangError("an inline when needs otherwise { }", after, "Syntax");
      }
      this.next();
      this.expect("PUNCT", "{", "expected { after otherwise");
      this.skipNewlines();
      const elseValue = this.parseExpression();
      this.skipNewlines();
      this.expect("PUNCT", "}", "expected } to close otherwise");
      return { type: "IfExpr", condition, then: thenValue, else: elseValue, token };
    }
    if (token.type === "NUMBER") {
      this.next();
      return { type: "Number", value: token.value, token };
    }
    if (token.type === "STRING") {
      this.next();
      return { type: "String", value: token.value, token };
    }
    if (token.type === "IDENT") {
      this.next();
      return { type: "Var", name: token.value, token };
    }
    if (token.type === "KEYWORD") {
      if (["yes", "no"].includes(token.value)) {
        this.next();
        return { type: "Boolean", value: token.value === "yes", token };
      }
      if (token.value === "nothing") {
        this.next();
        return { type: "Null", token };
      }
      if (token.value === "record") {
        return this.parseDict();
      }
      if (token.value === "craft") {
        return this.parseLambda();
      }
      if (token.value === "weave") {
        return this.parseTemplate();
      }
    }
    if (this.isPunct("(")) {
      this.next();
      const inner = this.parseExpression();
      this.expect("PUNCT", ")", "Expected ')' after the expression");
      return inner;
    }
    if (this.isPunct("[")) {
      return this.parseList();
    }
    if (this.isPunct("{")) {
      return this.parseMap();
    }
    if (token.type === "KEYWORD") {
      throw new OmlangError(
        `'${token.value}' is a reserved word and cannot be used as a name here`,
        token,
        "Syntax"
      );
    }
    const shown = token.type === "NEWLINE" ? "end of line" : token.value === "" ? "end of file" : token.value;
    throw new OmlangError(`Unexpected token '${shown}'`, token, "Syntax");
  }
  parseList() {
    const token = this.expect("PUNCT", "[");
    const rows = [[]];
    while (!this.isPunct("]") && !this.is("EOF")) {
      if (this.isPunct("|")) {
        this.next();
        rows.push([]);
        continue;
      }
      rows[rows.length - 1].push(this.parseExpression());
      if (this.eat("PUNCT", ",")) continue;
      if (this.isPunct("|") || this.isPunct("]")) continue;
      throw new OmlangError("Expected ',' or ']' in the list", this.peek(), "Syntax");
    }
    this.expect("PUNCT", "]", "Expected ']' to close the list");
    if (rows.length > 1) {
      const emptyRow = rows.findIndex((row) => row.length === 0);
      if (emptyRow !== -1) {
        throw new OmlangError("Empty matrix row", token, "Syntax");
      }
      return { type: "Matrix", rows, token };
    }
    return { type: "List", items: rows[0], token };
  }
  parseMap() {
    const token = this.peek();
    this.expect("PUNCT", "{", "Expected '{' to open a map");
    const pairs = [];
    this.skipNewlines();
    if (!this.isPunct("}")) {
      for (; ; ) {
        this.skipNewlines();
        const keyToken = this.peek();
        if (!["IDENT", "STRING", "KEYWORD", "NUMBER"].includes(keyToken.type)) {
          throw new OmlangError("Expected a key in the map literal", keyToken, "Syntax");
        }
        this.next();
        this.expect("PUNCT", ":", "Expected ':' after the key");
        const value = this.parseExpression();
        pairs.push({ key: String(keyToken.value), value });
        this.skipNewlines();
        if (this.eat("PUNCT", ",")) {
          this.skipNewlines();
          if (this.isPunct("}")) break;
          continue;
        }
        break;
      }
    }
    this.skipNewlines();
    this.expect("PUNCT", "}", "Expected '}' to close the map literal");
    return { type: "Dict", pairs, token };
  }
  parseDict() {
    const token = this.next();
    if (!this.isPunct("{")) {
      throw new OmlangError(
        `'${token.value}' is a reserved word and cannot be used as a variable name`,
        token,
        "Syntax"
      );
    }
    this.expect("PUNCT", "{", "Expected '{' after 'record'");
    const pairs = [];
    this.skipNewlines();
    if (!this.isPunct("}")) {
      for (; ; ) {
        this.skipNewlines();
        const keyToken = this.peek();
        if (keyToken.type !== "IDENT" && keyToken.type !== "STRING" && keyToken.type !== "KEYWORD") {
          throw new OmlangError("Expected a key name in the data literal", keyToken, "Syntax");
        }
        this.next();
        this.expect("PUNCT", ":", "Expected ':' after the key");
        const value = this.parseExpression();
        pairs.push({ key: String(keyToken.value), value });
        this.skipNewlines();
        if (this.eat("PUNCT", ",")) {
          this.skipNewlines();
          if (this.isPunct("}")) break;
          continue;
        }
        break;
      }
    }
    this.skipNewlines();
    this.expect("PUNCT", "}", "Expected '}' to close the data literal");
    return { type: "Dict", pairs, token };
  }
};

// lib/omlang/Interpreter.js
init_Errors();

// lib/omlang/StandardLibrary.js
init_Values();
init_Errors();
init_Scene();

// lib/omlang/Modules.js
init_Values();
init_atoms();
init_quanta();
init_heritage();
init_wire();
init_lattice();
init_glyph();
init_stage();

// lib/omlang/Charts.js
init_Values();
init_Scene();
var DEFAULT_INK = "#58a6ff";
var AXIS_INK = "#8b949e";
var MARGIN_LEFT = 44;
var MARGIN_BOTTOM = 30;
var MARGIN_TOP = 18;
var MARGIN_RIGHT = 16;
var fn8 = (name, call) => ({ [BUILTIN]: true, name, fn: call });
var round2 = (value) => Math.round(value * 100) / 100;
var numbers = (values) => Array.isArray(values) ? values.filter((v) => typeof v === "number" && Number.isFinite(v)) : [];
function plotBox(scene) {
  return [
    MARGIN_LEFT,
    MARGIN_TOP,
    Math.max(1, scene.width - MARGIN_LEFT - MARGIN_RIGHT),
    Math.max(1, scene.height - MARGIN_TOP - MARGIN_BOTTOM)
  ];
}
function scale(value, lo, hi, start, length) {
  if (hi === lo) return start;
  return start + (value - lo) / (hi - lo) * length;
}
function niceStep(span, targetTicks = 4) {
  if (span <= 0) return 1;
  const rough = span / Math.max(1, targetTicks);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  for (const factor of [1, 2, 5, 10]) {
    if (factor * magnitude >= rough) return factor * magnitude;
  }
  return 10 * magnitude;
}
function ticks(lo, hi, target = 4) {
  const step = niceStep(hi - lo, target);
  if (step <= 0) return [lo];
  let start = step * Math.trunc(lo / step);
  if (start > lo) start -= step;
  const out = [];
  let value = start;
  let guard = 0;
  while (value <= hi + step * 0.5 && guard < 200) {
    if (value >= lo - step * 0.5) out.push(Number(value.toFixed(10)));
    value += step;
    guard += 1;
  }
  return out;
}
var trim = (value) => Number.isInteger(value) ? String(value) : String(value);
function frame(values, ink3) {
  const scene = currentScene();
  const [left, top, width, height] = plotBox(scene);
  const lo = values.length ? Math.min(...values) : 0;
  let hi = values.length ? Math.max(...values) : 1;
  if (hi === lo) hi = lo + 1;
  pushOp("color", [AXIS_INK]);
  pushOp("line", [left, top, left, top + height]);
  pushOp("line", [left, top + height, left + width, top + height]);
  for (const tick of ticks(lo, hi)) {
    const y = scale(tick, lo, hi, top + height, -height);
    pushOp("line", [left - 4, y, left, y]);
    pushOp("text", [trim(tick), left - 8, y - 7, "right"]);
  }
  pushOp("color", [ink3]);
  return { left, top, width, height, lo, hi };
}
function bar(values, ink3 = DEFAULT_INK) {
  const data = numbers(values);
  if (!data.length) return null;
  const { left, top, width, height, lo, hi } = frame(data, ink3);
  const slot = width / data.length;
  const barWidth = Math.max(1, slot * 0.7);
  const baseline = top + height;
  data.forEach((value, index) => {
    const x = left + slot * index + (slot - barWidth) / 2;
    const y = scale(value, lo, hi, baseline, -height);
    pushOp("rect", [round2(x), round2(y), round2(barWidth), round2(baseline - y)]);
  });
  return null;
}
function line2(values, ink3 = DEFAULT_INK) {
  const data = numbers(values);
  if (data.length < 2) return null;
  const { left, top, width, height, lo, hi } = frame(data, ink3);
  const step = width / (data.length - 1);
  const points = data.map((value, index) => [
    left + step * index,
    scale(value, lo, hi, top + height, -height)
  ]);
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    pushOp("line", [round2(x1), round2(y1), round2(x2), round2(y2)]);
  }
  return null;
}
function scatter(xs, ys, ink3 = DEFAULT_INK, radius = 4) {
  let dataX = numbers(xs);
  let dataY = numbers(ys);
  const count = Math.min(dataX.length, dataY.length);
  if (!count) return null;
  dataX = dataX.slice(0, count);
  dataY = dataY.slice(0, count);
  const { left, top, width, height, lo, hi } = frame(dataY, ink3);
  const lowX = Math.min(...dataX);
  let highX = Math.max(...dataX);
  if (lowX === highX) highX = lowX + 1;
  for (let i = 0; i < count; i += 1) {
    const x = scale(dataX[i], lowX, highX, left, width);
    const y = scale(dataY[i], lo, hi, top + height, -height);
    pushOp("circle", [round2(x), round2(y), radius]);
  }
  return null;
}
var CHART = {
  bar: fn8("chart.bar", bar),
  line: fn8("chart.line", line2),
  scatter: fn8("chart.scatter", scatter)
};

// lib/omlang/Turtle.js
init_Values();
init_Scene();
var DEFAULT_INK2 = "#58a6ff";
var START_OFFSET = 24;
var state = {
  scene: null,
  x: 0,
  y: 0,
  heading: 0,
  pen: true,
  ink: DEFAULT_INK2
};
var fn9 = (name, call) => ({ [BUILTIN]: true, name, fn: call });
var round22 = (value) => Math.round(value * 100) / 100;
var isNum = (value) => typeof value === "number" && Number.isFinite(value);
function home() {
  const scene = currentScene();
  if (state.scene === scene) return scene;
  state.scene = scene;
  state.x = START_OFFSET;
  state.y = scene.height - START_OFFSET;
  state.heading = 0;
  state.pen = true;
  state.ink = DEFAULT_INK2;
  return scene;
}
function forward(distance2) {
  home();
  if (!isNum(distance2)) return null;
  const radians = state.heading * Math.PI / 180;
  const x0 = state.x;
  const y0 = state.y;
  const x1 = x0 + Math.cos(radians) * distance2;
  const y1 = y0 - Math.sin(radians) * distance2;
  if (state.pen) {
    pushOp("color", [state.ink]);
    pushOp("line", [round22(x0), round22(y0), round22(x1), round22(y1)]);
  }
  state.x = x1;
  state.y = y1;
  return null;
}
function back(distance2) {
  return forward(isNum(distance2) ? -distance2 : 0);
}
function turn(degrees) {
  home();
  if (isNum(degrees)) state.heading = ((state.heading + degrees) % 360 + 360) % 360;
  return null;
}
function right(degrees) {
  return turn(isNum(degrees) ? -degrees : 0);
}
function penUp() {
  home();
  state.pen = false;
  return null;
}
function penDown() {
  home();
  state.pen = true;
  return null;
}
function color(value) {
  home();
  if (typeof value === "string") state.ink = value;
  return null;
}
function go(x, y) {
  home();
  if (isNum(x) && isNum(y)) {
    state.x = x;
    state.y = y;
  }
  return null;
}
function lineTo(x, y) {
  home();
  if (!isNum(x) || !isNum(y)) return null;
  const x0 = state.x;
  const y0 = state.y;
  if (state.pen) {
    pushOp("color", [state.ink]);
    pushOp("line", [round22(x0), round22(y0), round22(x), round22(y)]);
  }
  state.x = x;
  state.y = y;
  return null;
}
function position() {
  home();
  return [state.x, state.y];
}
function heading() {
  home();
  return state.heading;
}
var TURTLE = {
  forward: fn9("turtle.forward", forward),
  back: fn9("turtle.back", back),
  turn: fn9("turtle.turn", turn),
  right: fn9("turtle.right", right),
  pen_up: fn9("turtle.pen_up", penUp),
  pen_down: fn9("turtle.pen_down", penDown),
  color: fn9("turtle.color", color),
  go: fn9("turtle.go", go),
  line_to: fn9("turtle.line_to", lineTo),
  position: fn9("turtle.position", position),
  heading: fn9("turtle.heading", heading)
};

// lib/omlang/Modules.js
var fn10 = (name, call) => ({ [BUILTIN]: true, name, fn: call });
var isNum2 = (value) => typeof value === "number" && Number.isFinite(value);
var roundHalfUp = (value, places = null) => {
  if (places === null || places === void 0) {
    return value >= 0 ? Math.floor(value + 0.5) : Math.ceil(value - 0.5);
  }
  const factor = 10 ** Math.max(0, Math.min(20, Math.trunc(places)));
  return Math.round(value * factor) / factor;
};
var percentOf = (part, whole) => whole ? part / whole * 100 : 0;
var compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
var MATH = {
  pi: Math.PI,
  e: Math.E,
  sqrt: fn10("math.sqrt", (n) => Math.sqrt(n)),
  abs: fn10("math.abs", (n) => isNum2(n) ? Math.abs(n) : n),
  floor: fn10("math.floor", (n) => Math.floor(n)),
  ceil: fn10("math.ceil", (n) => Math.ceil(n)),
  round: fn10("math.round", roundHalfUp),
  percent: fn10("math.percent", percentOf),
  sin: fn10("math.sin", (n) => Math.sin(n)),
  cos: fn10("math.cos", (n) => Math.cos(n)),
  tan: fn10("math.tan", (n) => Math.tan(n)),
  atan2: fn10("math.atan2", (y, x) => Math.atan2(y, x) * 180 / Math.PI),
  log: fn10("math.log", (n) => Math.log(n)),
  exp: fn10("math.exp", (n) => Math.exp(n)),
  pow: fn10("math.pow", (a, b) => a ** b),
  min: fn10("math.min", (...args) => args.length ? Math.min(...args) : 0),
  max: fn10("math.max", (...args) => args.length ? Math.max(...args) : 0)
};
var seedState = null;
var nextRandom = () => {
  if (seedState === null) return Math.random();
  seedState = seedState + 1831565813 >>> 0;
  let t = seedState;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
var RANDOM = {
  seed: fn10("random.seed", (value) => {
    seedState = Number(value) >>> 0;
    return value;
  }),
  random: fn10("random.random", () => nextRandom()),
  int: fn10("random.int", (a, b) => {
    const low = Math.ceil(a);
    const high = Math.floor(b);
    return low + Math.floor(nextRandom() * (high - low + 1));
  }),
  choice: fn10("random.choice", (items) => Array.isArray(items) && items.length ? items[Math.floor(nextRandom() * items.length)] : null),
  shuffle: fn10("random.shuffle", (items) => {
    if (!Array.isArray(items)) return items;
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(nextRandom() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }),
  // a bell curve, which is what a network's starting weights need; the
  // uniform random above is not the same thing. Box-Muller on the same
  // generator, so a seed makes it repeatable.
  normal: fn10("random.normal", (mean2, spread) => {
    let u = 0;
    let v = 0;
    while (u === 0) u = nextRandom();
    while (v === 0) v = nextRandom();
    return mean2 + spread * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  })
};
var STRING = {
  upper: fn10("string.upper", (text) => typeof text === "string" ? text.toUpperCase() : text),
  lower: fn10("string.lower", (text) => typeof text === "string" ? text.toLowerCase() : text),
  trim: fn10("string.trim", (text) => typeof text === "string" ? text.trim() : text),
  split: fn10("string.split", (text, sep = " ") => typeof text === "string" ? text.split(sep) : [text]),
  join: fn10("string.join", (items, sep = "") => Array.isArray(items) ? items.map(String).join(sep) : items),
  replace: fn10("string.replace", (text, old, next) => typeof text === "string" && old ? text.split(old).join(String(next)) : text),
  contains: fn10("string.contains", (text, part) => typeof text === "string" ? text.includes(part) : false),
  startsWith: fn10("string.startsWith", (text, part) => typeof text === "string" ? text.startsWith(part) : false),
  endsWith: fn10("string.endsWith", (text, part) => typeof text === "string" ? text.endsWith(part) : false),
  chars: fn10("string.chars", (text) => typeof text === "string" ? [...text] : [])
};
var range = (...args) => {
  let start = 0;
  let stop = 0;
  let step = 1;
  if (args.length === 1) {
    [stop] = args;
  } else if (args.length >= 2) {
    [start, stop] = args;
    if (args.length > 2) step = args[2];
  } else {
    return [];
  }
  if (step === 0) return [];
  const out = [];
  if (step > 0) {
    for (let value = start; value < stop; value += step) out.push(value);
  } else {
    for (let value = start; value > stop; value += step) out.push(value);
  }
  return out;
};
var LIST = {
  len: fn10("list.len", (items) => Array.isArray(items) || typeof items === "string" ? items.length : 0),
  push: fn10("list.push", (items, value) => Array.isArray(items) ? [...items, value] : [value]),
  pop: fn10("list.pop", (items) => Array.isArray(items) && items.length ? items.slice(0, -1) : items),
  sort: fn10("list.sort", (items) => Array.isArray(items) ? items.slice().sort(compare) : items),
  reverse: fn10("list.reverse", (items) => Array.isArray(items) ? items.slice().reverse() : items),
  sum: fn10("list.sum", (items) => {
    if (!Array.isArray(items)) return 0;
    return items.every(isNum2) ? items.reduce((total, n) => total + n, 0) : 0;
  }),
  range: fn10("list.range", range),
  index: fn10("list.index", (items, value) => Array.isArray(items) ? items.indexOf(value) : -1),
  contains: fn10("list.contains", (items, value) => Array.isArray(items) ? items.includes(value) : false),
  popFront: fn10("list.popFront", (items) => Array.isArray(items) && items.length ? items.slice(1) : []),
  fill: fn10("list.fill", (value, count) => typeof count === "number" && count > 0 ? Array(Math.floor(count)).fill(value) : [])
};
var clamp01 = (value) => value < 0 ? 0 : value > 1 ? 1 : value;
var hexParts = (text) => {
  let raw = String(text).trim().replace("#", "");
  if (raw.length === 3) raw = raw.split("").map((ch) => ch + ch).join("");
  if (raw.length !== 6) return [0, 0, 0];
  const value = Number.parseInt(raw, 16);
  if (Number.isNaN(value)) return [0, 0, 0];
  return [value >> 16 & 255, value >> 8 & 255, value & 255];
};
var toHex = (r, g, b) => {
  const part = (n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`;
};
var mix = (a, b, amount) => {
  const [ar, ag, ab] = hexParts(a);
  const [br, bg, bb] = hexParts(b);
  const t = clamp01(amount);
  return toHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
};
var PALETTE = {
  mix: fn10("palette.mix", mix),
  lighten: fn10("palette.lighten", (c, amount) => mix(c, "#ffffff", amount)),
  darken: fn10("palette.darken", (c, amount) => mix(c, "#000000", amount)),
  hex: fn10("palette.hex", (r, g, b) => toHex(r, g, b)),
  parts: fn10("palette.parts", (c) => hexParts(c))
};
var ATLAS = {
  distance: fn10("atlas.distance", (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1)),
  angle: fn10("atlas.angle", (x1, y1, x2, y2) => Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI),
  point_on: fn10("atlas.point_on", (x, y, angle, length) => [
    x + length * Math.cos(angle * Math.PI / 180),
    y + length * Math.sin(angle * Math.PI / 180)
  ]),
  midpoint: fn10("atlas.midpoint", (x1, y1, x2, y2) => [(x1 + x2) / 2, (y1 + y2) / 2]),
  clamp: fn10("atlas.clamp", (n, low, high) => n < low ? low : n > high ? high : n)
};
var LAZY = {
  reckon: () => ({
    ...MATH,
    prime: PRIME,
    ratio: RATIO,
    complex: COMPLEX,
    vector: VECTOR,
    bits: BITS,
    unit: UNIT,
    logic: LOGIC,
    atlas: ATLAS,
    lattice: LATTICE
  }),
  words: () => ({ ...STRING, regex: REGEX, encode: ENCODE, cipher: CIPHER, seal: SEAL }),
  batch: () => ({ ...LIST, trail: TRAIL }),
  tally: () => ({ ...TALLY, chance: RANDOM }),
  mural: () => ({ ...CHART, palette: PALETTE, glyph: GLYPH, scene: SCENE, wander: TURTLE }),
  json: () => ({ ...JSON_MODULE, rows: ROWS }),
  atoms: () => ATOMS_MODULE,
  quanta: () => QUANTA,
  heritage: () => HERITAGE,
  wire: () => WIRE,
  date: () => DATE
};
var JSON_MODULE = {
  parse: fn10("json.parse", (text) => typeof text === "string" ? JSON.parse(text) : null),
  stringify: fn10("json.stringify", (value) => JSON.stringify(value))
};
var regexGroups = (text, pattern) => {
  if (typeof text !== "string") return [];
  const found = [];
  const re = new RegExp(pattern, "g");
  let match;
  while ((match = re.exec(text)) !== null) {
    if (match.length > 1) found.push(match.slice(1).map((part) => part === void 0 ? "" : part));
    else found.push([match[0]]);
    if (match.index === re.lastIndex) re.lastIndex += 1;
  }
  return found;
};
var REGEX = {
  test: fn10("regex.test", (text, pattern) => typeof text === "string" ? new RegExp(pattern).test(text) : false),
  find: fn10("regex.find", (text, pattern) => typeof text === "string" ? text.match(new RegExp(pattern, "g")) || [] : []),
  replace: fn10("regex.replace", (text, pattern, next) => typeof text === "string" ? text.replace(new RegExp(pattern, "g"), next) : text),
  split: fn10("regex.split", (text, pattern) => typeof text === "string" ? text.split(new RegExp(pattern)) : [text]),
  groups: fn10("regex.groups", regexGroups)
};
var DAY_MS = 864e5;
var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var pad = (n) => String(n).padStart(2, "0");
var dateParts = (ms) => {
  const m = new Date(ms);
  return {
    year: m.getUTCFullYear(),
    month: m.getUTCMonth() + 1,
    day: m.getUTCDate(),
    hour: m.getUTCHours(),
    minute: m.getUTCMinutes(),
    second: m.getUTCSeconds(),
    weekday: WEEKDAYS[m.getUTCDay()]
  };
};
var dateText = (ms) => {
  const p = dateParts(ms);
  return `${p.year}-${pad(p.month)}-${pad(p.day)} ${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`;
};
var DATE = {
  today: fn10("date.today", () => dateText(Date.now()).slice(0, 10)),
  parts: fn10("date.parts", (ms) => dateParts(ms)),
  make: fn10("date.make", (year, month, day) => Date.UTC(year, month - 1, day)),
  text: fn10("date.text", (ms) => dateText(ms)),
  add: fn10("date.add", (ms, days) => ms + days * DAY_MS),
  between: fn10("date.between", (a, b) => (b - a) / DAY_MS),
  weekday: fn10("date.weekday", (ms) => dateParts(ms).weekday)
};
var BITS = {
  binary: fn10("bits.binary", (n) => isNum2(n) ? Math.trunc(n).toString(2) : "0"),
  fromBinary: fn10("bits.fromBinary", (text) => typeof text === "string" ? parseInt(text, 2) : 0),
  hex: fn10("bits.hex", (n) => isNum2(n) ? Math.trunc(n).toString(16) : "0"),
  fromHex: fn10("bits.fromHex", (text) => typeof text === "string" ? parseInt(text, 16) : 0),
  popcount: fn10("bits.popcount", (n) => isNum2(n) ? Math.abs(Math.trunc(n)).toString(2).split("1").length - 1 : 0),
  shiftLeft: fn10("bits.shiftLeft", (n, k) => isNum2(n) ? Math.trunc(n) * 2 ** Math.trunc(k) : 0),
  shiftRight: fn10("bits.shiftRight", (n, k) => isNum2(n) ? Math.floor(Math.trunc(n) / 2 ** Math.trunc(k)) : 0)
};
var sealBytes = (text) => new TextEncoder().encode(String(text));
var sealFnv1a = (text) => {
  let h = 2166136261 >>> 0;
  for (const byte of sealBytes(text)) {
    h ^= byte;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
};
var SEAL = {
  fnv1a: fn10("seal.fnv1a", sealFnv1a),
  hex: fn10("seal.hex", (text) => sealFnv1a(text).toString(16).padStart(8, "0")),
  sum: fn10("seal.sum", (text) => {
    let s = 0;
    for (const b of sealBytes(text)) s += b;
    return s;
  })
};
var gcd2 = (a, b) => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a || 1;
};
var ratioMake = (top, bottom) => {
  let a = Math.trunc(top), b = Math.trunc(bottom);
  if (b === 0) return [a, 0];
  if (b < 0) {
    a = -a;
    b = -b;
  }
  const g = gcd2(a, b);
  return [a / g, b / g];
};
var RATIO = {
  make: fn10("ratio.make", ratioMake),
  add: fn10("ratio.add", (a, b) => ratioMake(a[0] * b[1] + b[0] * a[1], a[1] * b[1])),
  sub: fn10("ratio.sub", (a, b) => ratioMake(a[0] * b[1] - b[0] * a[1], a[1] * b[1])),
  mul: fn10("ratio.mul", (a, b) => ratioMake(a[0] * b[0], a[1] * b[1])),
  div: fn10("ratio.div", (a, b) => ratioMake(a[0] * b[1], a[1] * b[0])),
  value: fn10("ratio.value", (a) => a[1] ? a[0] / a[1] : NaN),
  text: fn10("ratio.text", (a) => a[1] === 1 ? String(a[0]) : `${a[0]}/${a[1]}`)
};
var ROWS = {
  // A CSV table: a comma splits, "quotes" hold a comma, a newline or "".
  parse: fn10("rows.parse", (text) => {
    if (typeof text !== "string") return [];
    const rows = [];
    let row = [];
    let cell = "";
    let quoted = false;
    let i = 0;
    const n = text.length;
    while (i < n) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (i + 1 < n && text[i + 1] === '"') {
            cell += '"';
            i += 2;
            continue;
          }
          quoted = false;
        } else {
          cell += ch;
        }
        i += 1;
        continue;
      }
      if (ch === '"' && cell === "") quoted = true;
      else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\r" || ch === "\n") {
        if (ch === "\r" && i + 1 < n && text[i + 1] === "\n") i += 1;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else cell += ch;
      i += 1;
    }
    if (cell !== "" || row.length > 0) {
      row.push(cell);
      rows.push(row);
    }
    return rows;
  }),
  text: fn10("rows.text", (rows) => rows.map((row) => row.map((cell) => String(cell)).join(",")).join("\n")),
  column: fn10("rows.column", (rows, index) => {
    const i = Math.trunc(index);
    return rows.filter((row) => row.length > i).map((row) => row[i]);
  }),
  head: fn10("rows.head", (rows, count) => rows.slice(0, Math.trunc(count)))
};
var trailNeighbours = (edges, node) => {
  if (!edges || typeof edges !== "object") return [];
  let found = edges[node];
  if (found === void 0) found = edges[String(node)];
  return Array.isArray(found) ? found : [];
};
var TRAIL = {
  path: fn10("trail.path", (edges, start, end) => {
    const seen = [start];
    const queue = [[start]];
    while (queue.length) {
      const path = queue.shift();
      const node = path[path.length - 1];
      if (node === end) return path;
      for (const nxt of trailNeighbours(edges, node)) {
        if (!seen.includes(nxt)) {
          seen.push(nxt);
          queue.push([...path, nxt]);
        }
      }
    }
    return [];
  }),
  reachable: fn10("trail.reachable", (edges, start) => {
    const seen = [start];
    const queue = [start];
    while (queue.length) {
      const node = queue.shift();
      for (const nxt of trailNeighbours(edges, node)) {
        if (!seen.includes(nxt)) {
          seen.push(nxt);
          queue.push(nxt);
        }
      }
    }
    return seen;
  })
};
var caesar = (text, shift) => {
  const step = (Math.trunc(shift) % 26 + 26) % 26;
  let out = "";
  for (const ch of String(text)) {
    const code = ch.charCodeAt(0);
    if (code >= 97 && code <= 122) out += String.fromCharCode((code - 97 + step) % 26 + 97);
    else if (code >= 65 && code <= 90) out += String.fromCharCode((code - 65 + step) % 26 + 65);
    else out += ch;
  }
  return out;
};
var CIPHER = {
  caesar: fn10("cipher.caesar", caesar),
  rot13: fn10("cipher.rot13", (text) => caesar(text, 13)),
  toBase64: fn10("cipher.toBase64", (text) => {
    let bin = "";
    for (const b of new TextEncoder().encode(String(text))) bin += String.fromCharCode(b);
    return btoa(bin);
  }),
  fromBase64: fn10("cipher.fromBase64", (text) => {
    const bin = atob(String(text));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  })
};
var SAFE_URL = /[A-Za-z0-9_.~-]/;
var ENCODE = {
  url: fn10("encode.url", (text) => {
    let out = "";
    for (const b of new TextEncoder().encode(String(text))) {
      const ch = String.fromCharCode(b);
      out += SAFE_URL.test(ch) ? ch : "%" + b.toString(16).toUpperCase().padStart(2, "0");
    }
    return out;
  }),
  fromUrl: fn10("encode.fromUrl", (text) => {
    const s = String(text);
    const bytes = [];
    for (let i = 0; i < s.length; i++) {
      if (s[i] === "%" && i + 2 < s.length && /^[0-9a-fA-F]{2}$/.test(s.slice(i + 1, i + 3))) {
        bytes.push(parseInt(s.slice(i + 1, i + 3), 16));
        i += 2;
      } else {
        for (const b of new TextEncoder().encode(s[i])) bytes.push(b);
      }
    }
    return new TextDecoder().decode(Uint8Array.from(bytes));
  }),
  hex: fn10("encode.hex", (text) => {
    let out = "";
    for (const b of new TextEncoder().encode(String(text))) out += b.toString(16).padStart(2, "0");
    return out;
  }),
  fromHex: fn10("encode.fromHex", (text) => {
    const s = String(text);
    const bytes = [];
    for (let i = 0; i + 1 < s.length; i += 2) bytes.push(parseInt(s.slice(i, i + 2), 16));
    return new TextDecoder().decode(Uint8Array.from(bytes));
  })
};
var isPrime2 = (n) => {
  if (typeof n !== "number" || n < 2 || !Number.isInteger(n)) return false;
  if (n % 2 === 0) return n === 2;
  for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false;
  return true;
};
var primeNext = (n) => {
  let c = Math.trunc(n) + 1;
  while (!isPrime2(c)) c += 1;
  return c;
};
var primeFactor = (n) => {
  let m = Math.trunc(n);
  const out = [];
  for (let d = 2; d * d <= m; d += d === 2 ? 1 : 2) {
    while (m % d === 0) {
      out.push(d);
      m /= d;
    }
  }
  if (m > 1) out.push(m);
  return out;
};
var PRIME = {
  is: fn10("prime.is", isPrime2),
  next: fn10("prime.next", primeNext),
  factor: fn10("prime.factor", primeFactor),
  gcd: fn10("prime.gcd", (a, b) => gcd2(a, b)),
  lcm: fn10("prime.lcm", (a, b) => Math.trunc(a) && Math.trunc(b) ? Math.abs(Math.trunc(a) * Math.trunc(b)) / gcd2(a, b) : 0)
};
var vecOp = (a, b, sign) => a.map((x, i) => x + sign * b[i]);
var vecLen = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0));
var VECTOR = {
  add: fn10("vector.add", (a, b) => vecOp(a, b, 1)),
  sub: fn10("vector.sub", (a, b) => vecOp(a, b, -1)),
  scale: fn10("vector.scale", (a, k) => a.map((x) => x * k)),
  dot: fn10("vector.dot", (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)),
  cross: fn10("vector.cross", (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]),
  length: fn10("vector.length", vecLen),
  normalize: fn10("vector.normalize", (a) => {
    const l = vecLen(a);
    return l ? a.map((x) => x / l) : a.map(() => 0);
  })
};
var complexText = (a) => {
  const fmt = (x) => Number.isInteger(x) ? String(x) : String(x);
  const [re, im] = a;
  if (im === 0) return fmt(re);
  if (re === 0) return (im < 0 ? "-" : "") + fmt(Math.abs(im)) + "i";
  return fmt(re) + (im >= 0 ? "+" : "-") + fmt(Math.abs(im)) + "i";
};
var COMPLEX = {
  add: fn10("complex.add", (a, b) => [a[0] + b[0], a[1] + b[1]]),
  sub: fn10("complex.sub", (a, b) => [a[0] - b[0], a[1] - b[1]]),
  mul: fn10("complex.mul", (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]),
  abs: fn10("complex.abs", (a) => Math.hypot(a[0], a[1])),
  arg: fn10("complex.arg", (a) => Math.atan2(a[1], a[0])),
  text: fn10("complex.text", complexText)
};
var LOGIC = {
  // xor, implies and == are already in the language (xor, implies, ==), so
  // the one thing here is the truth table.
  table: fn10("logic.table", (n) => {
    const count = 2 ** Math.trunc(n);
    const out = [];
    for (let bits = 0; bits < count; bits++) {
      const row = [];
      for (let shift = Math.trunc(n) - 1; shift >= 0; shift--) row.push(Boolean(bits >> shift & 1));
      out.push(row);
    }
    return out;
  })
};
var UNIT = {
  kmToMiles: fn10("unit.kmToMiles", (x) => x * 0.621371),
  milesToKm: fn10("unit.milesToKm", (x) => x / 0.621371),
  cToF: fn10("unit.cToF", (x) => x * 9 / 5 + 32),
  fToC: fn10("unit.fToC", (x) => (x - 32) * 5 / 9),
  kgToLb: fn10("unit.kgToLb", (x) => x * 2.20462),
  lbToKg: fn10("unit.lbToKg", (x) => x / 2.20462),
  litresToGallons: fn10("unit.litresToGallons", (x) => x * 0.264172),
  gallonsToLitres: fn10("unit.gallonsToLitres", (x) => x / 0.264172)
};
var MODULES = {};
for (const [name, build] of Object.entries(LAZY)) {
  let made = null;
  Object.defineProperty(MODULES, name, {
    enumerable: true,
    configurable: true,
    get() {
      if (made === null) made = build();
      return made;
    }
  });
}
function resolveModule(path) {
  const base = String(path).replace(/\\/g, "/").split("/").pop();
  const name = base.endsWith(".om") ? base.slice(0, -3) : base;
  return MODULES[name] || null;
}
function moduleName(path) {
  const base = String(path).replace(/\\/g, "/").split("/").pop();
  return base.endsWith(".om") ? base.slice(0, -3) : base;
}

// lib/omlang/StandardLibrary.js
var markMatrix = (rows) => makeMatrix(rows);
var clock = () => typeof performance !== "undefined" ? performance.timeOrigin + performance.now() : Date.now();
var truth = (value) => !(value === null || value === void 0 || value === false || value === 0 || value === "");
var kindOf = (value) => {
  if (value === null || value === void 0) return "nothing";
  if (Array.isArray(value)) return "list";
  if (typeof value === "object") return "record";
  return typeof value;
};
var std = {
  xor: (a, b) => truth(a) !== truth(b),
  nand: (a, b) => !(truth(a) && truth(b)),
  nor: (a, b) => !(truth(a) || truth(b)),
  xnor: (a, b) => truth(a) === truth(b),
  buffer: (value) => truth(value),
  implies: (a, b) => !truth(a) || truth(b),
  band: (a, b) => a & b,
  bor: (a, b) => a | b,
  bxor: (a, b) => a ^ b,
  bnot: (a) => ~a,
  shl: (a, b) => a << b,
  shr: (a, b) => a >> b,
  elapsed: (start) => Math.round((clock() - start) * 1e3) / 1e6,
  // the kind of a value, in the language's own words
  type: (value) => {
    if (value === null || value === void 0) return "nothing";
    if (typeof value === "boolean") return "boolean";
    if (typeof value === "number") return "number";
    if (typeof value === "string") return "string";
    if (Array.isArray(value)) return "list";
    if (value instanceof OmSet) return "set";
    if (typeof value === "function") return "function";
    return "record";
  },
  len: (item) => {
    if (item === void 0 || item === null) return 0;
    if (item instanceof OmSet) return item.items.length;
    if (typeof item === "object" && !Array.isArray(item)) return Object.keys(item).length;
    let count = 0;
    while (item[count] !== void 0) count++;
    return count;
  },
  keys: (item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new OmlangError("keys() needs a map, got " + kindOf(item), null, "Runtime");
    }
    return Object.keys(item);
  },
  values: (item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new OmlangError("values() needs a map, got " + kindOf(item), null, "Runtime");
    }
    return Object.values(item);
  },
  has: (item, key) => {
    if (item instanceof OmSet) return item.items.includes(key);
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new OmlangError("has() needs a map or a set, got " + kindOf(item), null, "Runtime");
    }
    return Object.prototype.hasOwnProperty.call(item, String(key));
  },
  set: (items) => {
    if (!Array.isArray(items)) {
      throw new OmlangError("set() needs a list, got " + kindOf(items), null, "Runtime");
    }
    return new OmSet(items);
  },
  add: (value, item) => {
    if (!(value instanceof OmSet)) {
      throw new OmlangError("add() needs a set, got " + kindOf(value), null, "Runtime");
    }
    return new OmSet([...value.items, item]);
  },
  union: (first, second) => {
    if (!(first instanceof OmSet) || !(second instanceof OmSet)) {
      throw new OmlangError("union() needs two sets", null, "Runtime");
    }
    return new OmSet([...first.items, ...second.items]);
  },
  intersect: (first, second) => {
    if (!(first instanceof OmSet) || !(second instanceof OmSet)) {
      throw new OmlangError("intersect() needs two sets", null, "Runtime");
    }
    return new OmSet(first.items.filter((item) => second.items.includes(item)));
  },
  minus: (first, second) => {
    if (!(first instanceof OmSet) || !(second instanceof OmSet)) {
      throw new OmlangError("minus() needs two sets", null, "Runtime");
    }
    return new OmSet(first.items.filter((item) => !second.items.includes(item)));
  },
  get: (item, key, fallback) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new OmlangError("get() needs a map, got " + kindOf(item), null, "Runtime");
    }
    return Object.prototype.hasOwnProperty.call(item, String(key)) ? item[String(key)] : fallback === void 0 ? null : fallback;
  },
  upper: (str) => {
    if (typeof str !== "string") return str;
    let result = "";
    for (let i = 0; i < str.length; i++) {
      let charCode = str.charCodeAt(i);
      if (charCode >= 97 && charCode <= 122) result += String.fromCharCode(charCode - 32);
      else result += str[i];
    }
    return result;
  },
  lower: (str) => {
    if (typeof str !== "string") return str;
    let result = "";
    for (let i = 0; i < str.length; i++) {
      let charCode = str.charCodeAt(i);
      if (charCode >= 65 && charCode <= 90) result += String.fromCharCode(charCode + 32);
      else result += str[i];
    }
    return result;
  },
  append: (arr, val) => {
    if (!Array.isArray(arr)) return [arr, val];
    let newArr = [...arr];
    newArr[std.len(newArr)] = val;
    return newArr;
  },
  pop: (arr) => {
    if (!Array.isArray(arr) || std.len(arr) === 0) return arr;
    let newArr = [];
    let length = std.len(arr);
    for (let i = 0; i < length - 1; i++) newArr[i] = arr[i];
    return newArr;
  },
  reverse: (arr) => {
    if (!Array.isArray(arr)) return arr;
    let newArr = [];
    let length = std.len(arr);
    for (let i = length - 1, j = 0; i >= 0; i--, j++) newArr[j] = arr[i];
    return newArr;
  },
  abs: (num) => {
    if (typeof num !== "number") return num;
    return num < 0 ? -num : num;
  },
  pow: (base, exp) => {
    if (typeof base !== "number" || typeof exp !== "number") return 0;
    if (exp === 0) return 1;
    let result = 1;
    for (let i = 0; i < std.abs(exp); i++) result = result * base;
    return exp < 0 ? 1 / result : result;
  },
  split: (str, sep) => {
    if (typeof str !== "string") return [str];
    let result = [];
    let current = "";
    let i = 0;
    while (i < str.length) {
      let match = true;
      for (let j = 0; j < sep.length; j++) {
        if (str[i + j] !== sep[j]) {
          match = false;
          break;
        }
      }
      if (match && sep.length > 0) {
        result[std.len(result)] = current;
        current = "";
        i += sep.length;
      } else {
        current += str[i];
        i++;
      }
    }
    result[std.len(result)] = current;
    return result;
  },
  join: (arr, sep) => {
    if (!Array.isArray(arr)) return arr;
    let result = "";
    let len = std.len(arr);
    for (let i = 0; i < len; i++) {
      result += arr[i];
      if (i < len - 1) result += sep;
    }
    return result;
  },
  replace: (str, oldStr, newStr) => {
    if (typeof str !== "string" || typeof oldStr !== "string") return str;
    if (oldStr.length === 0) return str;
    let result = "";
    let i = 0;
    while (i < str.length) {
      let match = true;
      for (let j = 0; j < oldStr.length; j++) {
        if (str[i + j] !== oldStr[j]) {
          match = false;
          break;
        }
      }
      if (match) {
        result += newStr;
        i += oldStr.length;
      } else {
        result += str[i];
        i++;
      }
    }
    return result;
  },
  // limit("steps", n) is handled by the interpreter itself (it changes the
  // interpreter's own limits); this entry only tells the checker the name.
  limit: () => {
    throw new OmlangError("limit() is handled by the interpreter", null, "Runtime");
  },
  // help() lists the modules; help("reckon") a module's names;
  // help("reckon.prime") one small module inside a big one.
  help: (name) => {
    const moduleNames = Object.keys(MODULES).sort();
    if (name === void 0 || name === null || name === "") {
      return "modules: " + moduleNames.join(", ");
    }
    if (typeof name !== "string") {
      throw new OmlangError('help() needs a name: help("reckon") or help("sort")', null, "Runtime");
    }
    if (name.includes(".")) {
      const [head, tail] = name.split(".");
      const table2 = MODULES[head];
      const sub = table2 && typeof table2 === "object" ? table2[tail] : null;
      if (sub && typeof sub === "object" && !Array.isArray(sub) && !sub[BUILTIN]) {
        return tail + ": " + Object.keys(sub).sort().join(", ");
      }
      throw new OmlangError(`No help for '${name}'`, null, "Runtime");
    }
    const table = MODULES[name];
    if (table && typeof table === "object") {
      const names = [];
      const subs = [];
      for (const [key, value] of Object.entries(table)) {
        if (value && typeof value === "object" && !Array.isArray(value) && !value[BUILTIN]) {
          subs.push([key, Object.keys(value).sort()]);
        } else {
          names.push(key);
        }
      }
      const lines = [name + ": " + names.sort().join(", ")];
      for (const [subName, subNames] of subs.sort((a, b) => a[0] < b[0] ? -1 : 1)) {
        lines.push("  " + name + "." + subName + ": " + subNames.join(", "));
      }
      return lines.join("\n");
    }
    if (Object.prototype.hasOwnProperty.call(std, name)) {
      return name + ": a global function";
    }
    throw new OmlangError(`No help for '${name}'`, null, "Runtime");
  },
  // The engine's own sort (Timsort), the same rule the batch module uses.
  // The loop that was here was a bubble sort: O(n^2).
  sort: (arr) => {
    if (!Array.isArray(arr)) return arr;
    return [...arr].sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
  },
  // --- ADDED EXTENSIONS FOR ENGINE CAPABILITY ---
  print: (...args) => console.log(...args),
  ceil: (n) => Math.ceil(n),
  floor: (n) => Math.floor(n),
  max: (...args) => Math.max(...args),
  min: (...args) => Math.min(...args),
  random: () => Math.random(),
  number: (value) => {
    if (typeof value === "number") return value;
    if (typeof value === "boolean") return value ? 1 : 0;
    const text = String(value).trim();
    if (!text) return null;
    const parsed = Number(text);
    return Number.isNaN(parsed) ? null : parsed;
  },
  sqrt: (n) => Math.sqrt(n),
  // --- matrix helpers ---
  transpose: (matrix) => {
    if (!Array.isArray(matrix) || matrix.length === 0) return matrix;
    const rows = matrix.map((row) => Array.isArray(row) ? row : [row]);
    const width = Math.max(...rows.map((row) => row.length));
    const out = [];
    for (let col = 0; col < width; col += 1) {
      const row = [];
      for (let r = 0; r < rows.length; r += 1) row.push(rows[r][col] === void 0 ? 0 : rows[r][col]);
      out.push(row);
    }
    return markMatrix(out);
  },
  identity: (n) => {
    const size = Math.trunc(Number(n));
    if (!Number.isFinite(size) || size < 1) return markMatrix([]);
    const out = [];
    for (let r = 0; r < size; r += 1) {
      const row = [];
      for (let c = 0; c < size; c += 1) row.push(r === c ? 1 : 0);
      out.push(row);
    }
    return markMatrix(out);
  },
  determinant: (matrix) => {
    if (!Array.isArray(matrix) || matrix.length === 0) return 0;
    const rows = matrix.map((row) => row.slice());
    const size = rows.length;
    if (rows.some((row) => row.length !== size)) return null;
    let result = 1;
    for (let col = 0; col < size; col += 1) {
      let pivot = col;
      for (let r = col + 1; r < size; r += 1) {
        if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
      }
      if (rows[pivot][col] === 0) return 0;
      if (pivot !== col) {
        const swap = rows[col];
        rows[col] = rows[pivot];
        rows[pivot] = swap;
        result = -result;
      }
      result *= rows[col][col];
      for (let r = col + 1; r < size; r += 1) {
        const factor = rows[r][col] / rows[col][col];
        for (let k = col; k < size; k += 1) rows[r][k] -= factor * rows[col][k];
      }
    }
    return result;
  },
  // --- drawing ---
  size: (w, h) => {
    const scene = currentScene();
    if (typeof w === "number" && typeof h === "number") {
      scene.width = Math.max(1, Math.trunc(w));
      scene.height = Math.max(1, Math.trunc(h));
    }
    return null;
  },
  clear: (color2) => {
    const scene = resetScene();
    scene.ops.push({ op: "clear", args: [typeof color2 === "string" ? color2 : null] });
    return null;
  },
  color: (value) => {
    pushOp("color", [typeof value === "string" ? value : "black"]);
    return null;
  },
  rect: (x, y, w, h) => {
    pushOp("rect", [Number(x) || 0, Number(y) || 0, Number(w) || 0, Number(h) || 0]);
    return null;
  },
  circle: (x, y, r) => {
    pushOp("circle", [Number(x) || 0, Number(y) || 0, Number(r) || 0]);
    return null;
  },
  line: (x1, y1, x2, y2) => {
    pushOp("line", [Number(x1) || 0, Number(y1) || 0, Number(x2) || 0, Number(y2) || 0]);
    return null;
  },
  text: (value, x, y) => {
    pushOp("text", [String(value), Number(x) || 0, Number(y) || 0]);
    return null;
  },
  fixed: (value, places = 2) => {
    const count = Math.max(0, Math.min(20, Math.trunc(places ?? 2)));
    return Number(value).toFixed(count);
  },
  append_file: () => {
    throw new OmlangError("append_file() needs the terminal: a browser cannot save files.", null, "Runtime");
  },
  exists: () => {
    throw new OmlangError("exists() needs the terminal: a browser cannot open files.", null, "Runtime");
  },
  files: () => {
    throw new OmlangError("files() needs the terminal: a browser cannot list folders.", null, "Runtime");
  },
  read: () => {
    throw new OmlangError(
      "read() needs the terminal: a browser cannot open files. Run this program with the omlang command.",
      null,
      "Runtime"
    );
  },
  write: () => {
    throw new OmlangError(
      "write() needs the terminal: a browser cannot save files. Run this program with the omlang command.",
      null,
      "Runtime"
    );
  },
  copy: (value) => {
    if (Array.isArray(value)) return value.slice();
    if (value && typeof value === "object") return { ...value };
    return value;
  },
  now: () => Date.now(),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  // map, filter and reduce take a function, so the interpreter runs them
  // itself (callFunction -> callbackBuiltin); these names make them resolve.
  map: () => {
    throw new OmlangError("map() needs a function and a list", null, "Runtime");
  },
  filter: () => {
    throw new OmlangError("filter() needs a function and a list", null, "Runtime");
  },
  reduce: () => {
    throw new OmlangError("reduce() needs a function and a list", null, "Runtime");
  }
};

// lib/omlang/Interpreter.js
init_Values();
var MAX_STEPS = 1e6;
var MAX_CALL_DEPTH = 500;
var MAX_OUTPUT_LINES = 5e3;
var ReturnSignal = class extends Error {
  constructor(value) {
    super("return");
    this.value = value;
  }
};
var TailCallSignal = class extends Error {
  constructor(args) {
    super("tailcall");
    this.args = args;
  }
};
var Environment = class {
  constructor(parent = null) {
    this.values = /* @__PURE__ */ new Map();
    this.parent = parent;
  }
  has(name) {
    if (this.values.has(name)) return true;
    return this.parent ? this.parent.has(name) : false;
  }
  get(name) {
    if (this.values.has(name)) return this.values.get(name);
    if (this.parent) return this.parent.get(name);
    return void 0;
  }
  define(name, value) {
    this.values.set(name, value);
  }
  assign(name, value) {
    if (this.values.has(name)) {
      this.values.set(name, value);
      return true;
    }
    if (this.parent) return this.parent.assign(name, value);
    return false;
  }
};
var FunctionValue = class {
  constructor(name, params, body, closure, defaults = {}) {
    this.name = name;
    this.params = params;
    this.body = body;
    this.closure = closure;
    this.defaults = defaults || {};
  }
};
var typeName = (value) => {
  if (value === null || value === void 0) return "nothing";
  if (Array.isArray(value)) return isMatrix(value) ? "matrix" : "list";
  if (value instanceof OmSet) return "set";
  if (typeof value === "object") return value[BUILTIN] ? "builtin function" : "data";
  if (value instanceof FunctionValue) return "function";
  if (typeof value === "bigint") return "number";
  return typeof value;
};
var isNumeric = (value) => typeof value === "number" || typeof value === "bigint";
var asCount = (value) => typeof value === "bigint" ? Number(value) : value;
var isWholeNumber = (value) => typeof value === "bigint" || typeof value === "number" && Number.isInteger(value);
var numericOp = (op, left, right2) => {
  if (op === "/") return Number(left) / Number(right2);
  const whole = isWholeNumber(left) && isWholeNumber(right2);
  if (whole && (typeof left === "bigint" || typeof right2 === "bigint")) {
    const a2 = typeof left === "bigint" ? left : BigInt(left);
    const b2 = typeof right2 === "bigint" ? right2 : BigInt(right2);
    if (op === "+") return a2 + b2;
    if (op === "-") return a2 - b2;
    if (op === "*") return a2 * b2;
    return a2 % b2;
  }
  const a = Number(left);
  const b = Number(right2);
  let result;
  if (op === "+") result = a + b;
  else if (op === "-") result = a - b;
  else if (op === "*") result = a * b;
  else result = a % b;
  if (whole && !Number.isSafeInteger(result)) {
    const A = BigInt(left);
    const B = BigInt(right2);
    if (op === "+") return A + B;
    if (op === "-") return A - B;
    if (op === "*") return A * B;
    return A % B;
  }
  return result;
};
var isTruthy = (value) => {
  if (value === null || value === void 0) return false;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0 && !Number.isNaN(value);
  if (typeof value === "bigint") return value !== 0n;
  if (typeof value === "string") return value.length > 0;
  return true;
};
var formatMatrix = (rows) => {
  const cells = rows.map((row) => (Array.isArray(row) ? row : [row]).map((cell) => formatValue(cell, 1)));
  const widths = [];
  for (const row of cells) {
    row.forEach((cell, index) => {
      widths[index] = Math.max(widths[index] || 0, cell.length);
    });
  }
  return cells.map((row) => row.map((cell, index) => cell.padEnd(widths[index])).join("  ").trimEnd()).join("\n");
};
var isPlainKey = (key) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(key);
function formatValue(value, depth = 0) {
  if (value === null || value === void 0) return "nothing";
  if (typeof value === "string") return depth === 0 ? value : JSON.stringify(value);
  if (typeof value === "number") return String(value);
  if (typeof value === "bigint") return String(value);
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (typeof value === "function") return "[native function]";
  if (value instanceof FunctionValue) return `func ${value.name}(${value.params.join(", ")})`;
  if (value[BUILTIN]) return `builtin ${value.name}`;
  if (Array.isArray(value)) {
    if (isMatrix(value) && depth === 0) return formatMatrix(value);
    return `[${value.map((item) => formatValue(item, depth + 1)).join(", ")}]`;
  }
  if (value instanceof OmSet) {
    if (!value.items.length) return "{}";
    return `{ ${value.items.map((item) => formatValue(item, depth + 1)).join(", ")} }`;
  }
  if (typeof value === "object") {
    const entries = Object.keys(value).map((key) => {
      const renderedKey = isPlainKey(key) ? key : JSON.stringify(key);
      return `${renderedKey}: ${formatValue(value[key], depth + 1)}`;
    });
    return entries.length ? `{ ${entries.join(", ")} }` : "{}";
  }
  return String(value);
}
function interpret(program, options = {}) {
  const output = [];
  const interpreter = new Interpreter(output, options);
  interpreter.run(program);
  if (options.capture) return Object.fromEntries(interpreter.globals.values);
  return output.join("\n");
}
var Interpreter = class {
  constructor(output, options = {}) {
    this.output = output;
    this.steps = 0;
    this.depth = 0;
    this.globals = new Environment(null);
    this.options = options;
    this.stdin = Array.isArray(options.stdin) ? options.stdin : [];
    this.stdinAt = 0;
    this.fnStack = [];
    this.maxSteps = MAX_STEPS;
    this.maxDepth = MAX_CALL_DEPTH;
    this.maxOutput = MAX_OUTPUT_LINES;
    this.moduleScopes = [];
  }
  loadModule(path) {
    const name = moduleName(path);
    const namespace = this.options.loadModule ? this.options.loadModule(path) : (this.options.resolveModule ? this.options.resolveModule(path) : null) || resolveModule(path);
    if (!namespace) throw new OmlangError(`Unknown module '${name}'`, null, "Runtime");
    return namespace;
  }
  run(program) {
    try {
      this.execBlock(program.body, this.globals);
    } catch (error) {
      if (error instanceof ReturnSignal) return;
      throw error;
    }
  }
  tick(token) {
    this.steps += 1;
    if (this.steps > this.maxSteps) {
      throw new OmlangError("Maximum execution limit exceeded (possible infinite loop).", token, "Limit");
    }
  }
  execBlock(body, env) {
    this.moduleScopes.push(/* @__PURE__ */ new Set());
    try {
      for (const statement of body) {
        this.tick(statement.token);
        this.execStatement(statement, env);
      }
    } finally {
      const brought = this.moduleScopes.pop();
      const outer = /* @__PURE__ */ new Set();
      for (const scope of this.moduleScopes) for (const name of scope) outer.add(name);
      for (const name of brought) {
        if (!outer.has(name)) env.values.delete(name);
      }
    }
  }
  execStatement(node, env) {
    switch (node.type) {
      case "Ask": {
        const promptText = node.prompt ? String(node.prompt) : "";
        const lines = this.stdin || [];
        if (this.stdinAt >= lines.length) {
          const needed = new OmlangError(
            promptText || "input",
            node.token,
            "Input"
          );
          needed.needsInput = true;
          needed.prompt = promptText;
          needed.consumed = this.stdinAt;
          throw needed;
        }
        env.define(node.name, lines[this.stdinAt]);
        this.stdinAt += 1;
        return;
      }
      case "Show": {
        const value = this.evalExpr(node.expr, env);
        if (this.output.length >= this.maxOutput) {
          throw new OmlangError(`Output limit of ${this.maxOutput} lines reached.`, node.token, "Limit");
        }
        this.output.push(formatValue(value, 0));
        return;
      }
      case "Trace": {
        const value = this.evalExpr(node.expr, env);
        if (this.output.length >= this.maxOutput) {
          throw new OmlangError(`Output limit of ${this.maxOutput} lines reached.`, node.token, "Limit");
        }
        this.output.push(`[trace] line ${node.token ? node.token.line : 0}: ${formatValue(value, 0)}`);
        return;
      }
      case "Assign": {
        const value = this.evalExpr(node.value, env);
        this.assignTo(node.target, value, env);
        return;
      }
      case "MultiAssign": {
        const values = node.values.map((value) => this.evalExpr(value, env));
        while (values.length < node.targets.length) values.push(null);
        for (let i = node.targets.length - 1; i >= 0; i -= 1) {
          this.assignTo(node.targets[i], values[i], env);
        }
        return;
      }
      case "ExprStatement": {
        this.evalExpr(node.expr, env);
        return;
      }
      case "If": {
        for (const branch of node.branches) {
          if (isTruthy(this.evalExpr(branch.condition, env))) {
            this.execBlock(branch.body, env);
            return;
          }
        }
        if (node.elseBody) this.execBlock(node.elseBody, env);
        return;
      }
      case "Break": {
        if (!this.loopDepth) {
          throw new OmlangError("'break' is only allowed inside a loop", node.token, "Syntax");
        }
        throw { __loop: "break" };
      }
      case "Continue": {
        if (!this.loopDepth) {
          throw new OmlangError("'continue' is only allowed inside a loop", node.token, "Syntax");
        }
        throw { __loop: "continue" };
      }
      case "While": {
        this.loopDepth = (this.loopDepth || 0) + 1;
        try {
          while (isTruthy(this.evalExpr(node.condition, env))) {
            this.tick(node.token);
            try {
              this.execBlock(node.body, env);
            } catch (signal) {
              if (signal && signal.__loop === "break") break;
              if (!(signal && signal.__loop === "continue")) throw signal;
            }
          }
        } finally {
          this.loopDepth -= 1;
        }
        return;
      }
      case "For": {
        const from = asCount(this.evalExpr(node.from, env));
        const to = asCount(this.evalExpr(node.to, env));
        if (typeof from !== "number" || typeof to !== "number") {
          throw new OmlangError("The for loop needs a start and an end number", node.token, "Runtime");
        }
        this.loopDepth = (this.loopDepth || 0) + 1;
        try {
          for (let i = from; i <= to; i += 1) {
            this.tick(node.token);
            if (!env.assign(node.name, i)) env.define(node.name, i);
            try {
              this.execBlock(node.body, env);
            } catch (signal) {
              if (signal && signal.__loop === "break") break;
              if (!(signal && signal.__loop === "continue")) throw signal;
            }
          }
        } finally {
          this.loopDepth -= 1;
        }
        return;
      }
      case "FuncDecl": {
        env.define(node.name, new FunctionValue(node.name, node.params, node.body, env, node.defaults));
        return;
      }
      case "Return": {
        if (node.value && node.value.type === "Call") {
          const called = node.value.callee;
          const current = this.fnStack[this.fnStack.length - 1];
          if (current && called.type === "Var" && called.name === current.name && node.value.args.length === current.params.length && !current.params.includes(called.name)) {
            const args = node.value.args.map((arg) => this.evalExpr(arg, env));
            throw new TailCallSignal(args);
          }
        }
        throw new ReturnSignal(node.value ? this.evalExpr(node.value, env) : null);
      }
      case "Throw": {
        const value = this.evalExpr(node.value, env);
        throw new OmlangError(formatValue(value, 0), node.token, "Runtime");
      }
      case "Try": {
        try {
          this.execBlock(node.body, env);
        } catch (error) {
          if (error instanceof ReturnSignal) throw error;
          if (!(error instanceof OmlangError)) throw error;
          if (error.kind === "Limit") this.steps = 0;
          if (node.errorName) env.define(node.errorName, error.raw ?? error.message);
          this.execBlock(node.handler, env);
        }
        return;
      }
      case "ForIn": {
        let source = this.evalExpr(node.list, env);
        if (source instanceof OmSet) {
          source = source.items;
        } else if (source && typeof source === "object" && !Array.isArray(source)) {
          source = Object.keys(source);
        }
        if (!Array.isArray(source) && typeof source !== "string") {
          throw new OmlangError(
            `Cannot loop over ${typeName(source)}; each needs a list, a string or a map`,
            node.token,
            "Runtime"
          );
        }
        this.loopDepth = (this.loopDepth || 0) + 1;
        try {
          let position2 = 0;
          for (const item of source) {
            this.tick(node.token);
            if (!env.assign(node.name, item)) env.define(node.name, item);
            if (node.index !== void 0) {
              if (!env.assign(node.index, position2)) env.define(node.index, position2);
            }
            position2 += 1;
            try {
              this.execBlock(node.body, env);
            } catch (signal) {
              if (signal && signal.__loop === "break") break;
              if (!(signal && signal.__loop === "continue")) throw signal;
            }
          }
        } finally {
          this.loopDepth -= 1;
        }
        return;
      }
      case "Use": {
        env.define(moduleName(node.path), this.loadModule(node.path));
        if (this.moduleScopes.length) this.moduleScopes[this.moduleScopes.length - 1].add(moduleName(node.path));
        return;
      }
      case "FromImport": {
        const namespace = this.loadModule(node.path);
        for (const name of node.names) {
          if (!(name in namespace)) {
            throw new OmlangError(
              `Module '${moduleName(node.path)}' has no name '${name}'`,
              node.token,
              "Runtime"
            );
          }
          env.define(name, namespace[name]);
        }
        return;
      }
      case "MatrixDecl": {
        const value = this.toMatrix(this.evalExpr(node.value, env), node.token);
        env.define(node.name, value);
        return;
      }
      default:
        throw new OmlangError(`Unknown statement '${node.type}'`, node.token, "Runtime");
    }
  }
  assignTo(target, value, env) {
    if (target.type === "Var") {
      if (!env.assign(target.name, value)) env.define(target.name, value);
      return;
    }
    if (target.type === "Index") {
      const container = this.evalExpr(target.object, env);
      const index = asCount(this.evalExpr(target.index, env));
      if (typeof container === "string" && target.object.type === "Var") {
        if (typeof index !== "number" || !Number.isInteger(index)) {
          throw new OmlangError("String index must be a whole number", target.token, "Runtime");
        }
        if (index < 0 || index >= container.length) {
          throw new OmlangError(`Index ${index} is out of range for a string of length ${container.length}`, target.token, "Runtime");
        }
        const updated = container.slice(0, index) + String(value) + container.slice(index + 1);
        const name = target.object.name;
        if (!env.assign(name, updated)) env.define(name, updated);
        return;
      }
      if (Array.isArray(container)) {
        if (typeof index !== "number" || !Number.isInteger(index)) {
          throw new OmlangError("List index must be a whole number", target.token, "Runtime");
        }
        if (index < 0 || index > container.length) {
          throw new OmlangError(`Index ${index} is out of range for a list of length ${container.length}`, target.token, "Runtime");
        }
        container[index] = value;
        return;
      }
      if (container && typeof container === "object") {
        container[String(index)] = value;
        return;
      }
      throw new OmlangError(`Cannot set an index on ${typeName(container)}`, target.token, "Runtime");
    }
    if (target.type === "Member") {
      const container = this.evalExpr(target.object, env);
      if (container && typeof container === "object") {
        container[target.name] = value;
        return;
      }
      throw new OmlangError(`Cannot set '${target.name}' on ${typeName(container)}`, target.token, "Runtime");
    }
    throw new OmlangError("Invalid assignment target", target.token, "Runtime");
  }
  evalExpr(node, env) {
    switch (node.type) {
      case "Number":
      case "String":
      case "Boolean":
        return node.value;
      case "Null":
        return null;
      case "Var": {
        if (env.has(node.name)) return env.get(node.name);
        if (Object.prototype.hasOwnProperty.call(std, node.name)) {
          return { [BUILTIN]: true, name: node.name, fn: std[node.name] };
        }
        throw new OmlangError(`Undefined variable '${node.name}'`, node.token, "Runtime");
      }
      case "FuncExpr":
        return new FunctionValue("<lambda>", node.params, node.body, env, node.defaults);
      case "Template": {
        let out = "";
        for (const part of node.parts) {
          if (part.text !== void 0) out += part.text;
          else out += formatValue(this.evalExpr(part.expr, env), 0);
        }
        return out;
      }
      case "List":
        return node.items.map((item) => this.evalExpr(item, env));
      case "Matrix":
        return makeMatrix(node.rows.map((row) => row.map((cell) => this.evalExpr(cell, env))));
      case "Dict": {
        const result = {};
        for (const pair of node.pairs) {
          result[pair.key] = this.evalExpr(pair.value, env);
        }
        return result;
      }
      case "Unary": {
        const operand = this.evalExpr(node.operand, env);
        if (node.op === "!") return !isTruthy(operand);
        if (typeof operand !== "number") {
          throw new OmlangError(`Cannot negate ${typeName(operand)}`, node.token, "Runtime");
        }
        return -operand;
      }
      case "Binary":
        return this.evalBinary(node, env);
      case "Slice": {
        const container = this.evalExpr(node.object, env);
        if (!Array.isArray(container) && typeof container !== "string") {
          throw new OmlangError(`Cannot slice ${typeName(container)}`, node.token, "Runtime");
        }
        const length = container.length;
        const begin = node.start === null ? 0 : asCount(this.evalExpr(node.start, env));
        const finish = node.end === null ? length : asCount(this.evalExpr(node.end, env));
        if (typeof begin !== "number" || !Number.isInteger(begin) || typeof finish !== "number" || !Number.isInteger(finish)) {
          throw new OmlangError("Slice bounds must be whole numbers", node.token, "Runtime");
        }
        if (begin < 0 || finish < 0) {
          throw new OmlangError("Slice bounds cannot be negative", node.token, "Runtime");
        }
        const from = Math.min(begin, length);
        const to = Math.max(from, Math.min(finish, length));
        return typeof container === "string" ? container.slice(from, to) : container.slice(from, to);
      }
      case "Index": {
        const container = this.evalExpr(node.object, env);
        const index = asCount(this.evalExpr(node.index, env));
        if (Array.isArray(container)) {
          if (typeof index !== "number" || !Number.isInteger(index)) {
            throw new OmlangError("List index must be a whole number", node.token, "Runtime");
          }
          if (index < 0 || index >= container.length) {
            throw new OmlangError(`Index ${index} is out of range for a list of length ${container.length}`, node.token, "Runtime");
          }
          return container[index];
        }
        if (typeof container === "string") {
          if (typeof index !== "number" || !Number.isInteger(index)) {
            throw new OmlangError("String index must be a whole number", node.token, "Runtime");
          }
          if (index < 0 || index >= container.length) {
            throw new OmlangError(`Index ${index} is out of range for a string of length ${container.length}`, node.token, "Runtime");
          }
          return container[index];
        }
        if (container && typeof container === "object") {
          const key = String(index);
          return Object.prototype.hasOwnProperty.call(container, key) ? container[key] : null;
        }
        throw new OmlangError(`Cannot read an index from ${typeName(container)}`, node.token, "Runtime");
      }
      case "Member": {
        const container = this.evalExpr(node.object, env);
        if (container === null || container === void 0) {
          throw new OmlangError(`Cannot read '${node.name}' from null`, node.token, "Runtime");
        }
        if (typeof container === "object" || typeof container === "string") {
          if (node.name === "length" && Array.isArray(container)) return container.length;
          if (typeof container === "string" && node.name === "length") return container.length;
          const value = container[node.name];
          return value === void 0 ? null : value;
        }
        throw new OmlangError(`Cannot read '${node.name}' from ${typeName(container)}`, node.token, "Runtime");
      }
      case "IfExpr": {
        const answer = this.evalExpr(node.condition, env);
        return isTruthy(answer) ? this.evalExpr(node.then, env) : this.evalExpr(node.else, env);
      }
      case "Call": {
        const callee = this.evalExpr(node.callee, env);
        const args = node.args.map((arg) => this.evalExpr(arg, env));
        return this.callFunction(callee, args, node.token);
      }
      default:
        throw new OmlangError(`Unknown expression '${node.type}'`, node.token, "Runtime");
    }
  }
  callbackBuiltin(name, args, token) {
    if (name === "sort") {
      if (!Array.isArray(args[0])) {
        throw new OmlangError("sort() needs a list", token, "Runtime");
      }
      const items = args[0].slice();
      if (args.length < 2) return items.sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
      const params = args[1] && args[1].params ? args[1].params.length : 2;
      if (params === 1) {
        const keyed = items.map((item) => ({ item, key: this.callFunction(args[1], [item], token) }));
        for (const entry of keyed) {
          if (typeof entry.key !== typeof keyed[0].key) {
            throw new OmlangError(
              "sort() cannot compare mixed types \u2014 the key must give values of one kind",
              token,
              "Runtime"
            );
          }
        }
        keyed.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
        return keyed.map((entry) => entry.item);
      }
      const compare2 = (a, b) => {
        if (a === b) return 0;
        const answer = this.callFunction(args[1], [a, b], token);
        if (typeof answer === "boolean") return answer ? -1 : 1;
        if (typeof answer === "number") return answer < 0 ? -1 : answer > 0 ? 1 : 0;
        return 0;
      };
      return items.sort(compare2);
    }
    const fn11 = args[0];
    const list = args[1];
    if (!fn11 || !Array.isArray(list)) {
      throw new OmlangError(`${name}() needs a function and a list`, token, "Runtime");
    }
    const call = (value, item) => this.callFunction(fn11, value, token);
    if (name === "map") return list.map((item) => call([item], item));
    if (name === "filter") return list.filter((item) => isTruthy(call([item], item)));
    let accumulator = args.length > 2 ? args[2] : null;
    for (const item of list) accumulator = call([accumulator, item], item);
    return accumulator;
  }
  // limit("steps", 5000000) raises or lowers one execution limit; limit("steps")
  // reads it. A program that must read a big file asks for a bigger budget.
  limitBuiltin(args, token) {
    const fields = { steps: "maxSteps", depth: "maxDepth", output: "maxOutput" };
    const field2 = args.length ? fields[args[0]] : null;
    if (!field2) {
      throw new OmlangError('limit() needs a name: limit("steps", 5000000) \u2014 steps, depth or output', token, "Runtime");
    }
    if (args.length < 2) return this[field2];
    const value = args[1];
    if (typeof value !== "number" || value < 1) {
      throw new OmlangError("limit() needs a number of at least 1", token, "Runtime");
    }
    this[field2] = Math.trunc(value);
    return this[field2];
  }
  callFunction(callee, args, token) {
    if (callee && callee[BUILTIN]) {
      if (callee.name === "limit") return this.limitBuiltin(args, token);
      if (callee.name === "map" || callee.name === "filter" || callee.name === "reduce" || callee.name === "sort") {
        return this.callbackBuiltin(callee.name, args, token);
      }
      return callee.fn(...args);
    }
    if (callee instanceof FunctionValue) {
      this.depth += 1;
      if (this.depth > this.maxDepth) {
        this.depth -= 1;
        throw new OmlangError("Maximum call depth exceeded (possible runaway recursion).", token, "Limit");
      }
      try {
        let passed = args;
        for (; ; ) {
          const local = new Environment(callee.closure);
          callee.params.forEach((param, index) => {
            if (index < passed.length) {
              local.define(param, passed[index]);
            } else if (callee.defaults && callee.defaults[index] !== void 0) {
              local.define(param, this.evalExpr(callee.defaults[index], local));
            } else {
              local.define(param, null);
            }
          });
          this.fnStack.push(callee);
          try {
            this.execBlock(callee.body, local);
            return null;
          } catch (error) {
            if (error instanceof TailCallSignal) {
              passed = error.args;
              continue;
            }
            if (error instanceof ReturnSignal) return error.value;
            throw error;
          } finally {
            this.fnStack.pop();
          }
        }
      } finally {
        this.depth -= 1;
      }
    }
    throw new OmlangError(`${typeName(callee)} is not callable`, token, "Runtime");
  }
  evalBinary(node, env) {
    if (node.op === "&&") {
      const left2 = this.evalExpr(node.left, env);
      if (!isTruthy(left2)) return false;
      return isTruthy(this.evalExpr(node.right, env));
    }
    if (node.op === "||") {
      const left2 = this.evalExpr(node.left, env);
      if (isTruthy(left2)) return true;
      return isTruthy(this.evalExpr(node.right, env));
    }
    const left = this.evalExpr(node.left, env);
    const right2 = this.evalExpr(node.right, env);
    if (isMatrix(left) || isMatrix(right2)) {
      return this.matrixArithmetic(node.op, left, right2, node);
    }
    switch (node.op) {
      case "+":
        if (typeof left === "string" || typeof right2 === "string") {
          return formatValue(left, 0) + formatValue(right2, 0);
        }
        if (isNumeric(left) && isNumeric(right2)) return numericOp("+", left, right2);
        throw new OmlangError(`Cannot add ${typeName(left)} and ${typeName(right2)}`, node.token, "Runtime");
      case "-":
        this.requireNumbers(left, right2, node);
        return numericOp("-", left, right2);
      case "*":
        this.requireNumbers(left, right2, node);
        return numericOp("*", left, right2);
      case "/":
        this.requireNumbers(left, right2, node);
        return numericOp("/", left, right2);
      case "%":
        this.requireNumbers(left, right2, node);
        return numericOp("%", left, right2);
      case "==":
        return this.equals(left, right2);
      case "!=":
        return !this.equals(left, right2);
      case "<":
      case ">":
      case "<=":
      case ">=": {
        const comparable = isNumeric(left) && isNumeric(right2) || typeof left === "string" && typeof right2 === "string";
        if (!comparable) {
          throw new OmlangError(`Cannot compare ${typeName(left)} with ${typeName(right2)}`, node.token, "Runtime");
        }
        if (node.op === "<") return left < right2;
        if (node.op === ">") return left > right2;
        if (node.op === "<=") return left <= right2;
        return left >= right2;
      }
      default:
        throw new OmlangError(`Unknown operator '${node.op}'`, node.token, "Runtime");
    }
  }
  toMatrix(value, token) {
    if (isMatrix(value)) return value;
    if (Array.isArray(value)) return makeMatrix([value.slice()]);
    throw new OmlangError(`Cannot make a matrix from ${typeName(value)}`, token, "Runtime");
  }
  matrixArithmetic(op, left, right2, node) {
    if (op === "+" || op === "-") {
      if (!isMatrix(left) || !isMatrix(right2)) {
        throw new OmlangError(
          `Operator '${op}' needs two matrices, got ${typeName(left)} and ${typeName(right2)}`,
          node.token,
          "Runtime"
        );
      }
      if (!sameShape(left, right2)) {
        throw new OmlangError(
          `Matrix shapes do not match: ${shape(left).join("x")} and ${shape(right2).join("x")}`,
          node.token,
          "Runtime"
        );
      }
      const sign = op === "+" ? 1 : -1;
      return makeMatrix(left.map((row, r) => row.map((cell, c) => cell + sign * right2[r][c])));
    }
    if (op === "*") {
      if (typeof left === "number" && isMatrix(right2)) {
        return makeMatrix(right2.map((row) => row.map((cell) => left * cell)));
      }
      if (isMatrix(left) && typeof right2 === "number") {
        return makeMatrix(left.map((row) => row.map((cell) => cell * right2)));
      }
      if (isMatrix(left) && isMatrix(right2)) {
        const [rows, cols] = shape(left);
        const [rightRows, rightCols] = shape(right2);
        if (cols !== rightRows) {
          throw new OmlangError(
            `Cannot multiply a ${rows}x${cols} matrix by a ${rightRows}x${rightCols} matrix`,
            node.token,
            "Runtime"
          );
        }
        const product = [];
        for (let r = 0; r < rows; r += 1) {
          const outRow = [];
          for (let c = 0; c < rightCols; c += 1) {
            let total = 0;
            for (let k = 0; k < cols; k += 1) total += left[r][k] * right2[k][c];
            outRow.push(total);
          }
          product.push(outRow);
        }
        return makeMatrix(product);
      }
      throw new OmlangError(
        `Operator '*' needs numbers or matrices, got ${typeName(left)} and ${typeName(right2)}`,
        node.token,
        "Runtime"
      );
    }
    throw new OmlangError(
      `Operator '${op}' is not defined for ${typeName(left)} and ${typeName(right2)}`,
      node.token,
      "Runtime"
    );
  }
  requireNumbers(left, right2, node) {
    if (!isNumeric(left) || !isNumeric(right2)) {
      throw new OmlangError(
        `Operator '${node.op}' needs numbers, got ${typeName(left)} and ${typeName(right2)}`,
        node.token,
        "Runtime"
      );
    }
  }
  equals(left, right2) {
    if (left === right2) return true;
    if (left === null || right2 === null) return false;
    if ((typeof left === "bigint" || typeof right2 === "bigint") && (typeof left === "bigint" || typeof left === "number") && (typeof right2 === "bigint" || typeof right2 === "number")) {
      return left == right2;
    }
    if (typeof left !== typeof right2) return false;
    if (typeof left === "number" || typeof left === "string" || typeof left === "boolean") return left === right2;
    return false;
  }
};

// lib/omlang/Checker.js
init_Errors();
var BUILTIN_NAMES = new Set(Object.keys(std).concat(["map", "filter", "reduce"]));
function check(program) {
  const checker = new Checker();
  checker.program(program);
}
function distance(a, b) {
  if (a === b) return 0;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current.push(Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      ));
    }
    previous = current;
  }
  return previous[b.length];
}
function suggestion(name, known) {
  let best = null;
  let bestScore = 99;
  for (const candidate of known) {
    if (candidate.startsWith("__")) continue;
    const score = distance(name, candidate);
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  const limit = name.length <= 3 ? 1 : 2;
  return bestScore <= limit ? best : null;
}
var Checker = class {
  constructor() {
    this.scopes = [];
    this.arities = [/* @__PURE__ */ new Map()];
    this.loadsModule = false;
  }
  /** The nearest definition's parameter count, or null. */
  arityOf(name) {
    for (let i = this.arities.length - 1; i >= 0; i -= 1) {
      if (this.arities[i].has(name)) return this.arities[i].get(name);
    }
    return null;
  }
  isDefined(name) {
    return this.scopes.some((scope) => scope.has(name));
  }
  collect(statements, scope) {
    for (const node of statements) {
      switch (node.type) {
        case "Assign":
          if (node.target.type === "Var") scope.add(node.target.name);
          break;
        case "Ask":
          scope.add(node.name);
          break;
        case "MultiAssign":
          for (const target of node.targets) {
            if (target.type === "Var") scope.add(target.name);
          }
          break;
        case "FuncDecl":
          scope.add(node.name);
          this.arities[this.arities.length - 1].set(node.name, [node.params.length, node.params.length - Object.keys(node.defaults || {}).length]);
          break;
        case "For":
        case "ForIn":
          scope.add(node.name);
          if (node.index !== void 0) scope.add(node.index);
          this.collect(node.body, scope);
          break;
        case "MatrixDecl":
          scope.add(node.name);
          break;
        case "Use":
          scope.add(moduleName(node.path));
          break;
        case "FromImport":
          for (const name of node.names) scope.add(name);
          break;
        case "If":
          for (const branch of node.branches) this.collect(branch.body, scope);
          if (node.elseBody) this.collect(node.elseBody, scope);
          break;
        case "While":
          this.collect(node.body, scope);
          break;
        case "Try":
          this.collect(node.body, scope);
          if (node.errorName) scope.add(node.errorName);
          this.collect(node.handler, scope);
          break;
        default:
          break;
      }
    }
  }
  program(ast) {
    this.loadsModule = ast.body.some((node) => node.type === "Use");
    const top = /* @__PURE__ */ new Set();
    this.scopes = [top];
    this.collect(ast.body, top);
    this.block(ast.body, false);
  }
  functionBody(node) {
    const inner = new Set(node.params);
    this.arities.push(/* @__PURE__ */ new Map());
    try {
      this.collect(node.body, inner);
      this.scopes.push(inner);
      try {
        this.block(node.body, true);
      } finally {
        this.scopes.pop();
      }
    } finally {
      this.arities.pop();
    }
  }
  block(statements, inFunction) {
    for (const node of statements) this.statement(node, inFunction);
  }
  statement(node, inFunction) {
    switch (node.type) {
      case "Show":
      case "ExprStatement":
        this.expression(node.expr);
        break;
      case "Assign":
        this.expression(node.value);
        if (node.target.type === "Index") {
          this.expression(node.target.object);
          this.expression(node.target.index);
        } else if (node.target.type === "Member") {
          this.expression(node.target.object);
        }
        break;
      case "If":
        for (const branch of node.branches) {
          this.expression(branch.condition);
          this.block(branch.body, inFunction);
        }
        if (node.elseBody) this.block(node.elseBody, inFunction);
        break;
      case "While":
        this.expression(node.condition);
        this.block(node.body, inFunction);
        break;
      case "For":
        this.expression(node.from);
        this.expression(node.to);
        this.block(node.body, inFunction);
        break;
      case "ForIn":
        this.expression(node.list);
        this.block(node.body, inFunction);
        break;
      case "FuncDecl":
        this.functionBody(node);
        break;
      case "Return":
        if (!inFunction) throw new OmlangError("'return' outside of a function", node.token, "Check");
        if (node.value) this.expression(node.value);
        break;
      case "Throw":
        this.expression(node.value);
        break;
      case "Try":
        this.block(node.body, inFunction);
        this.block(node.handler, inFunction);
        break;
      case "MatrixDecl":
        this.expression(node.value);
        break;
      case "Use":
      case "FromImport":
        break;
      default:
        break;
    }
  }
  expression(node) {
    switch (node.type) {
      case "Var":
        if (!this.isDefined(node.name) && !BUILTIN_NAMES.has(node.name) && !this.loadsModule) {
          {
            const known = /* @__PURE__ */ new Set();
            for (const scope of this.scopes) for (const name of scope) known.add(name);
            for (const table of this.arities) for (const name of table.keys()) known.add(name);
            const hint = suggestion(node.name, known);
            const message = hint ? `Undefined variable '${node.name}' \u2014 did you mean '${hint}'?` : `Undefined variable '${node.name}'`;
            throw new OmlangError(message, node.token, "Check");
          }
        }
        break;
      case "Call": {
        this.expression(node.callee);
        for (const arg of node.args) this.expression(arg);
        const callee = node.callee;
        const expected = callee.type === "Var" ? this.arityOf(callee.name) : null;
        if (expected !== null && expected !== void 0) {
          const [most, fewest] = expected;
          if (node.args.length > most || node.args.length < fewest) {
            const takes = fewest === most ? `${most} argument${most === 1 ? "" : "s"}` : `${fewest} to ${most} arguments`;
            throw new OmlangError(
              `${callee.name}() takes ${takes} but got ${node.args.length}`,
              node.token,
              "Check"
            );
          }
        }
        break;
      }
      case "Binary":
        this.expression(node.left);
        this.expression(node.right);
        break;
      case "Unary":
        this.expression(node.operand);
        break;
      case "Index":
        this.expression(node.object);
        this.expression(node.index);
        break;
      case "Member":
        this.expression(node.object);
        break;
      case "Template":
        for (const part of node.parts) {
          if (part.expr) this.expression(part.expr);
        }
        break;
      case "List":
        for (const item of node.items) this.expression(item);
        break;
      case "Matrix":
        for (const row of node.rows) for (const cell of row) this.expression(cell);
        break;
      case "Dict":
        for (const pair of node.pairs) this.expression(pair.value);
        break;
      case "FuncExpr":
        this.functionBody(node);
        break;
      default:
        break;
    }
  }
};

// lib/omlang/Engine.js
init_Scene();
init_Errors();
function createModuleLoader(resolve) {
  const cache = /* @__PURE__ */ new Map();
  const loading = [];
  return function loadModule(path) {
    const name = moduleName(path);
    if (cache.has(name)) return cache.get(name);
    if (loading.includes(name)) {
      throw new OmlangError(`Circular import: ${[...loading, name].join(" -> ")}`, null, "Runtime");
    }
    loading.push(name);
    let namespace = null;
    try {
      namespace = (resolve ? resolve(path) : null) || resolveModule(path);
    } finally {
      loading.pop();
    }
    if (!namespace) return null;
    cache.set(name, namespace);
    return namespace;
  };
}
function runOmLang(code, options = {}) {
  const loader = options.loadModule || createModuleLoader(options.resolveModule);
  if (!code || typeof code !== "string" || code.trim() === "") {
    return { success: true, result: "", scene: beginScene() };
  }
  try {
    const tokens = tokenize(code);
    const ast = parse(tokens);
    check(ast);
    beginScene();
    const result = interpret(ast, { ...options, loadModule: loader });
    return { success: true, result, scene: currentScene() };
  } catch (error) {
    if (error instanceof OmlangError) {
      if (error.needsInput) {
        return {
          success: false,
          needsInput: true,
          prompt: error.prompt || "",
          consumed: error.consumed || 0,
          scene: currentScene()
        };
      }
      return { success: false, error: error.message, scene: currentScene() };
    }
    if (error instanceof RangeError) {
      return {
        success: false,
        error: "[OmLang Limit Error] Program is nested too deeply to parse.",
        scene: currentScene()
      };
    }
    console.error("[Engine Crash Report]:", error);
    return {
      success: false,
      error: error && error.message ? error.message : "[Fatal Error] Application execution stopped safely.",
      scene: currentScene()
    };
  }
}
function checkSource(code) {
  try {
    check(parse(tokenize(code)));
    return { ok: true };
  } catch (error) {
    if (error instanceof OmlangError) {
      return {
        ok: false,
        error: {
          message: error.raw ?? error.message,
          line: error.line || 1,
          col: error.col || 1,
          kind: error.kind
        }
      };
    }
    if (error instanceof RangeError) {
      return { ok: false, error: { message: "Program is nested too deeply to parse.", line: 1, col: 1, kind: "Limit" } };
    }
    throw error;
  }
}
function loadModuleSource(source, options = {}) {
  const loader = options.loadModule || createModuleLoader(options.resolveModule);
  const ast = parse(tokenize(source));
  check(ast);
  return interpret(ast, { ...options, loadModule: loader, capture: true });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  checkSource,
  createModuleLoader,
  loadModuleSource,
  runOmLang
});
