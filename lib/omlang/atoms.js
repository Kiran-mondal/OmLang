
import { BUILTIN } from './Values';

// Each module file keeps its own small wrapper, as Charts.js and Turtle.js do.
const fn = (name, call) => ({ [BUILTIN]: true, name, fn: call });

// The periodic table as data, under the name `atoms`. Written by tools/build_elements.py, which
// keeps this file and the Python one in step.
const ELEMENT_ROWS = [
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
  [118, "Og", "Oganesson", 18, 7, "p", "noble", true, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2 7p6", [2, 8, 18, 32, 32, 18, 8], 8, "none", true, 294, true],
];

const ELEMENTS = ELEMENT_ROWS.map(([number, symbol, name, group, period, block, family,
  synthetic, configuration, shells, valence, tendency, fullShell, mass, isotopeMass]) => ({
  number, symbol, name, group, period, block, family, synthetic,
  configuration, shells, valence, tendency, full_shell: fullShell,
  mass, isotope_mass: isotopeMass,
}));

const findElement = (test) => ELEMENTS.find(test) || null;

const lookup = (key, value) => {
  if (typeof value === 'string') {
    const wanted = value.trim().toLowerCase();
    return findElement((e) => String(e[key]).toLowerCase() === wanted);
  }
  return findElement((e) => e[key] === value);
};

const field = (symbol, key) => {
  const e = lookup('symbol', symbol);
  return e ? e[key] : null;
};

const MOLECULE_ROWS = [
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
  ["Urea", "CH4N2O", [["C", 1], ["H", 4], ["N", 2], ["O", 1]], "covalent", "planar", true, "fertiliser, urine"],
];

const MOLECULES = MOLECULE_ROWS.map(([name, formula, parts, bond, shape, polar, note]) => ({
  name, formula,
  parts: parts.map(([symbol, count]) => ({ symbol, count })),
  bond, shape, polar, note,
}));

const moleculeBy = (key, value) => {
  const wanted = String(value).trim().toLowerCase();
  return MOLECULES.find((m) => String(m[key]).toLowerCase() === wanted) || null;
};

const REACTION_ROWS = [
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
  ["Nitrogen and oxygen in a flame", "N2 + O2 -> 2NO", "combination", "why engines make smog"],
];

const REACTIONS = REACTION_ROWS.map(([name, equation, type, note]) => ({ name, equation, type, note }));

const formulaParts = (formula) => {
  const parts = [];
  const text = String(formula).trim();
  let i = 0;
  while (i < text.length) {
    if (!/[A-Za-z]/.test(text[i])) { i += 1; continue; }
    const start = i;
    i += 1;
    while (i < text.length && /[a-z]/.test(text[i])) i += 1;
    const symbol = text.slice(start, i);
    let digits = '';
    while (i < text.length && /[0-9]/.test(text[i])) { digits += text[i]; i += 1; }
    parts.push({ symbol, count: digits ? Number(digits) : 1 });
  }
  return parts;
};

const sideCounts = (side) => {
  const counts = {};
  side.split('+').forEach((raw) => {
    const term = raw.trim();
    if (!term) return;
    let digits = '';
    let i = 0;
    while (i < term.length && /[0-9]/.test(term[i])) { digits += term[i]; i += 1; }
    const factor = digits ? Number(digits) : 1;
    formulaParts(term.slice(i)).forEach((p) => {
      counts[p.symbol] = (counts[p.symbol] || 0) + p.count * factor;
    });
  });
  return counts;
};

const isBalanced = (equation) => {
  const text = String(equation);
  if (!text.includes('->')) return false;
  const [left, right] = text.split('->');
  const a = sideCounts(left);
  const b = sideCounts(right);
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((k) => (a[k] || 0) === (b[k] || 0));
};

export const ATOMS_MODULE = {
  count: fn('atoms.count', () => ELEMENTS.length),
  all: fn('atoms.all', () => ELEMENTS.map((e) => ({ ...e }))),
  byNumber: fn('atoms.byNumber', (n) => lookup('number', n)),
  bySymbol: fn('atoms.bySymbol', (s) => lookup('symbol', s)),
  byName: fn('atoms.byName', (n) => lookup('name', n)),
  inFamily: fn('atoms.inFamily', (name) => {
    const wanted = String(name).trim().toLowerCase();
    return ELEMENTS.filter((e) => e.family === wanted);
  }),
  inGroup: fn('atoms.inGroup', (g) => ELEMENTS.filter((e) => e.group === g)),
  inPeriod: fn('atoms.inPeriod', (p) => ELEMENTS.filter((e) => e.period === p)),
  nobles: fn('atoms.nobles', () => ELEMENTS.filter((e) => e.full_shell)),
  molecules: fn('atoms.molecules', () => MOLECULES.map((m) => ({ ...m }))),
  moleculeCount: fn('atoms.moleculeCount', () => MOLECULES.length),
  molecule: fn('atoms.molecule', (f) => moleculeBy('formula', f)),
  moleculeNamed: fn('atoms.moleculeNamed', (n) => moleculeBy('name', n)),
  reactions: fn('atoms.reactions', () => REACTIONS.map((r) => ({ ...r }))),
  reactionCount: fn('atoms.reactionCount', () => REACTIONS.length),
  reaction: fn('atoms.reaction', (name) => {
    const wanted = String(name).trim().toLowerCase();
    return REACTIONS.find((r) => r.name.toLowerCase() === wanted) || null;
  }),
  formulaParts: fn('atoms.formulaParts', formulaParts),
  formulaCount: fn('atoms.formulaCount', (f, s) => formulaParts(f)
    .filter((p) => p.symbol.toLowerCase() === String(s).toLowerCase())
    .reduce((total, p) => total + p.count, 0)),
  atomCount: fn('atoms.atomCount', (f) => formulaParts(f).reduce((total, p) => total + p.count, 0)),
  isBalanced: fn('atoms.isBalanced', isBalanced),
  mass: fn('atoms.mass', (s) => {
    const e = lookup('symbol', s);
    return e ? e.mass : null;
  }),
  molarMass: fn('atoms.molarMass', (formula) => {
    const bySymbol = new Map(ELEMENTS.map((e) => [e.symbol, e.mass]));
    return formulaParts(formula).reduce((total, p) => total + (bySymbol.get(p.symbol) || 0) * p.count, 0);
  }),
  moleculesWith: fn('atoms.moleculesWith', (symbol) => MOLECULES.filter((m) => m.parts.some(
    (p) => p.symbol.toLowerCase() === String(symbol).toLowerCase()))),
  moleculeDetails: fn('atoms.moleculeDetails', (formula) => {
    const m = moleculeBy('formula', formula);
    if (!m) return 'no molecule with formula ' + String(formula);
    return [
      m.name + ' (' + m.formula + ')',
      'made of: ' + m.parts.map((p) => p.symbol + p.count).join(' + '),
      'bond: ' + m.bond + ', shape: ' + m.shape,
      'polar: ' + (m.polar ? 'yes' : 'no'),
      'note: ' + m.note,
    ].join(String.fromCharCode(10));
  }),
  configuration: fn('atoms.configuration', (s) => field(s, 'configuration')),
  shells: fn('atoms.shells', (s) => field(s, 'shells')),
  valence: fn('atoms.valence', (s) => field(s, 'valence')),
  tendency: fn('atoms.tendency', (s) => field(s, 'tendency')),
  details: fn('atoms.details', (symbol) => {
    const e = lookup('symbol', symbol);
    if (!e) return 'no element with symbol ' + String(symbol);
    return [
      e.name + ' (' + e.symbol + ')',
      'number: ' + e.number,
      'group: ' + e.group + ', period: ' + e.period + ', block: ' + e.block,
      'family: ' + e.family + ', synthetic: ' + (e.synthetic ? 'yes' : 'no'),
      'configuration: ' + e.configuration,
      'shells: ' + e.shells.join(' ') + '  (valence ' + e.valence + ')',
      'electrons: ' + e.tendency + ', full shell: ' + (e.full_shell ? 'yes' : 'no'),
      'mass: ' + e.mass + (e.isotope_mass ? ' (mass number of the most stable isotope)' : ''),
    ].join(String.fromCharCode(10));
  }),
};
