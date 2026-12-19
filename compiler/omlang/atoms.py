"""The periodic table, as a built-in module."""

from .values import BuiltinRef


def _fn(name, function):
    return BuiltinRef(name, function)

# The periodic table as data, under the name `atoms`, so a program can ask about an element instead of
# keeping its own copy. Masses are deliberately absent: a standard atomic
# weight written from memory is a wrong number waiting to be quoted.
_ELEMENT_ROWS = [
    (1, "H", "Hydrogen", 1, 1, "s", "nonmetal", False, "1s1", [1], 1, "gains", False, 1.008, False),
    (2, "He", "Helium", 18, 1, "s", "noble", False, "1s2", [2], 2, "none", True, 4.003, False),
    (3, "Li", "Lithium", 1, 2, "s", "alkali", False, "1s2 2s1", [2, 1], 1, "loses", False, 6.941, False),
    (4, "Be", "Beryllium", 2, 2, "s", "alkaline", False, "1s2 2s2", [2, 2], 2, "loses", False, 9.012, False),
    (5, "B", "Boron", 13, 2, "p", "metalloid", False, "1s2 2s2 2p1", [2, 3], 3, "shares", False, 10.811, False),
    (6, "C", "Carbon", 14, 2, "p", "nonmetal", False, "1s2 2s2 2p2", [2, 4], 4, "gains", False, 12.011, False),
    (7, "N", "Nitrogen", 15, 2, "p", "nonmetal", False, "1s2 2s2 2p3", [2, 5], 5, "gains", False, 14.007, False),
    (8, "O", "Oxygen", 16, 2, "p", "nonmetal", False, "1s2 2s2 2p4", [2, 6], 6, "gains", False, 15.999, False),
    (9, "F", "Fluorine", 17, 2, "p", "halogen", False, "1s2 2s2 2p5", [2, 7], 7, "gains", False, 18.998, False),
    (10, "Ne", "Neon", 18, 2, "p", "noble", False, "1s2 2s2 2p6", [2, 8], 8, "none", True, 20.18, False),
    (11, "Na", "Sodium", 1, 3, "s", "alkali", False, "1s2 2s2 2p6 3s1", [2, 8, 1], 1, "loses", False, 22.99, False),
    (12, "Mg", "Magnesium", 2, 3, "s", "alkaline", False, "1s2 2s2 2p6 3s2", [2, 8, 2], 2, "loses", False, 24.305, False),
    (13, "Al", "Aluminium", 13, 3, "p", "post", False, "1s2 2s2 2p6 3s2 3p1", [2, 8, 3], 3, "loses", False, 26.982, False),
    (14, "Si", "Silicon", 14, 3, "p", "metalloid", False, "1s2 2s2 2p6 3s2 3p2", [2, 8, 4], 4, "shares", False, 28.086, False),
    (15, "P", "Phosphorus", 15, 3, "p", "nonmetal", False, "1s2 2s2 2p6 3s2 3p3", [2, 8, 5], 5, "gains", False, 30.974, False),
    (16, "S", "Sulfur", 16, 3, "p", "nonmetal", False, "1s2 2s2 2p6 3s2 3p4", [2, 8, 6], 6, "gains", False, 32.066, False),
    (17, "Cl", "Chlorine", 17, 3, "p", "halogen", False, "1s2 2s2 2p6 3s2 3p5", [2, 8, 7], 7, "gains", False, 35.453, False),
    (18, "Ar", "Argon", 18, 3, "p", "noble", False, "1s2 2s2 2p6 3s2 3p6", [2, 8, 8], 8, "none", True, 39.948, False),
    (19, "K", "Potassium", 1, 4, "s", "alkali", False, "1s2 2s2 2p6 3s2 3p6 4s1", [2, 8, 8, 1], 1, "loses", False, 39.098, False),
    (20, "Ca", "Calcium", 2, 4, "s", "alkaline", False, "1s2 2s2 2p6 3s2 3p6 4s2", [2, 8, 8, 2], 2, "loses", False, 40.078, False),
    (21, "Sc", "Scandium", 3, 4, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d1 4s2", [2, 8, 9, 2], 2, "loses", False, 44.956, False),
    (22, "Ti", "Titanium", 4, 4, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d2 4s2", [2, 8, 10, 2], 2, "loses", False, 47.88, False),
    (23, "V", "Vanadium", 5, 4, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d3 4s2", [2, 8, 11, 2], 2, "loses", False, 50.942, False),
    (24, "Cr", "Chromium", 6, 4, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d5 4s1", [2, 8, 13, 1], 1, "loses", False, 51.996, False),
    (25, "Mn", "Manganese", 7, 4, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d5 4s2", [2, 8, 13, 2], 2, "loses", False, 54.938, False),
    (26, "Fe", "Iron", 8, 4, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d6 4s2", [2, 8, 14, 2], 2, "loses", False, 55.845, False),
    (27, "Co", "Cobalt", 9, 4, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d7 4s2", [2, 8, 15, 2], 2, "loses", False, 58.933, False),
    (28, "Ni", "Nickel", 10, 4, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d8 4s2", [2, 8, 16, 2], 2, "loses", False, 58.693, False),
    (29, "Cu", "Copper", 11, 4, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s1", [2, 8, 18, 1], 1, "loses", False, 63.546, False),
    (30, "Zn", "Zinc", 12, 4, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2", [2, 8, 18, 2], 2, "loses", False, 65.38, False),
    (31, "Ga", "Gallium", 13, 4, "p", "post", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p1", [2, 8, 18, 3], 3, "loses", False, 69.723, False),
    (32, "Ge", "Germanium", 14, 4, "p", "metalloid", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p2", [2, 8, 18, 4], 4, "shares", False, 72.631, False),
    (33, "As", "Arsenic", 15, 4, "p", "metalloid", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p3", [2, 8, 18, 5], 5, "shares", False, 74.922, False),
    (34, "Se", "Selenium", 16, 4, "p", "nonmetal", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p4", [2, 8, 18, 6], 6, "gains", False, 78.971, False),
    (35, "Br", "Bromine", 17, 4, "p", "halogen", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p5", [2, 8, 18, 7], 7, "gains", False, 79.904, False),
    (36, "Kr", "Krypton", 18, 4, "p", "noble", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6", [2, 8, 18, 8], 8, "none", True, 83.798, False),
    (37, "Rb", "Rubidium", 1, 5, "s", "alkali", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 5s1", [2, 8, 18, 8, 1], 1, "loses", False, 85.468, False),
    (38, "Sr", "Strontium", 2, 5, "s", "alkaline", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 5s2", [2, 8, 18, 8, 2], 2, "loses", False, 87.62, False),
    (39, "Y", "Yttrium", 3, 5, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d1 5s2", [2, 8, 18, 9, 2], 2, "loses", False, 88.906, False),
    (40, "Zr", "Zirconium", 4, 5, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d2 5s2", [2, 8, 18, 10, 2], 2, "loses", False, 91.224, False),
    (41, "Nb", "Niobium", 5, 5, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d4 5s1", [2, 8, 18, 12, 1], 1, "loses", False, 92.906, False),
    (42, "Mo", "Molybdenum", 6, 5, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d5 5s1", [2, 8, 18, 13, 1], 1, "loses", False, 95.95, False),
    (43, "Tc", "Technetium", 7, 5, "d", "transition", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d5 5s2", [2, 8, 18, 13, 2], 2, "loses", False, 98.907, False),
    (44, "Ru", "Ruthenium", 8, 5, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d7 5s1", [2, 8, 18, 15, 1], 1, "loses", False, 101.07, False),
    (45, "Rh", "Rhodium", 9, 5, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d8 5s1", [2, 8, 18, 16, 1], 1, "loses", False, 102.906, False),
    (46, "Pd", "Palladium", 10, 5, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10", [2, 8, 18, 18], 18, "loses", False, 106.42, False),
    (47, "Ag", "Silver", 11, 5, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s1", [2, 8, 18, 18, 1], 1, "loses", False, 107.868, False),
    (48, "Cd", "Cadmium", 12, 5, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2", [2, 8, 18, 18, 2], 2, "loses", False, 112.414, False),
    (49, "In", "Indium", 13, 5, "p", "post", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p1", [2, 8, 18, 18, 3], 3, "loses", False, 114.818, False),
    (50, "Sn", "Tin", 14, 5, "p", "post", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p2", [2, 8, 18, 18, 4], 4, "loses", False, 118.711, False),
    (51, "Sb", "Antimony", 15, 5, "p", "metalloid", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p3", [2, 8, 18, 18, 5], 5, "shares", False, 121.76, False),
    (52, "Te", "Tellurium", 16, 5, "p", "metalloid", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p4", [2, 8, 18, 18, 6], 6, "shares", False, 127.6, False),
    (53, "I", "Iodine", 17, 5, "p", "halogen", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p5", [2, 8, 18, 18, 7], 7, "gains", False, 126.904, False),
    (54, "Xe", "Xenon", 18, 5, "p", "noble", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p6", [2, 8, 18, 18, 8], 8, "none", True, 131.294, False),
    (55, "Cs", "Caesium", 1, 6, "s", "alkali", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p6 6s1", [2, 8, 18, 18, 8, 1], 1, "loses", False, 132.905, False),
    (56, "Ba", "Barium", 2, 6, "s", "alkaline", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p6 6s2", [2, 8, 18, 18, 8, 2], 2, "loses", False, 137.328, False),
    (57, "La", "Lanthanum", 3, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f1 5s2 5p6 5d1 6s2", [2, 8, 18, 19, 9, 2], 2, "loses", False, 138.905, False),
    (58, "Ce", "Cerium", 4, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f1 5s2 5p6 5d1 6s2", [2, 8, 18, 19, 9, 2], 2, "loses", False, 140.116, False),
    (59, "Pr", "Praseodymium", 5, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f3 5s2 5p6 6s2", [2, 8, 18, 21, 8, 2], 2, "loses", False, 140.908, False),
    (60, "Nd", "Neodymium", 6, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f4 5s2 5p6 6s2", [2, 8, 18, 22, 8, 2], 2, "loses", False, 144.243, False),
    (61, "Pm", "Promethium", 7, 6, "f", "lanthanide", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f5 5s2 5p6 6s2", [2, 8, 18, 23, 8, 2], 2, "loses", False, 144.913, False),
    (62, "Sm", "Samarium", 8, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f6 5s2 5p6 6s2", [2, 8, 18, 24, 8, 2], 2, "loses", False, 150.36, False),
    (63, "Eu", "Europium", 9, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f7 5s2 5p6 6s2", [2, 8, 18, 25, 8, 2], 2, "loses", False, 151.964, False),
    (64, "Gd", "Gadolinium", 10, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f7 5s2 5p6 5d1 6s2", [2, 8, 18, 25, 9, 2], 2, "loses", False, 157.25, False),
    (65, "Tb", "Terbium", 11, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f9 5s2 5p6 6s2", [2, 8, 18, 27, 8, 2], 2, "loses", False, 158.925, False),
    (66, "Dy", "Dysprosium", 12, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f10 5s2 5p6 6s2", [2, 8, 18, 28, 8, 2], 2, "loses", False, 162.5, False),
    (67, "Ho", "Holmium", 13, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f11 5s2 5p6 6s2", [2, 8, 18, 29, 8, 2], 2, "loses", False, 164.93, False),
    (68, "Er", "Erbium", 14, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f12 5s2 5p6 6s2", [2, 8, 18, 30, 8, 2], 2, "loses", False, 167.259, False),
    (69, "Tm", "Thulium", 15, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f13 5s2 5p6 6s2", [2, 8, 18, 31, 8, 2], 2, "loses", False, 168.934, False),
    (70, "Yb", "Ytterbium", 16, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 6s2", [2, 8, 18, 32, 8, 2], 2, "loses", False, 173.055, False),
    (71, "Lu", "Lutetium", 17, 6, "f", "lanthanide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d1 6s2", [2, 8, 18, 32, 9, 2], 2, "loses", False, 174.967, False),
    (72, "Hf", "Hafnium", 4, 6, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d2 6s2", [2, 8, 18, 32, 10, 2], 2, "loses", False, 178.49, False),
    (73, "Ta", "Tantalum", 5, 6, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d3 6s2", [2, 8, 18, 32, 11, 2], 2, "loses", False, 180.948, False),
    (74, "W", "Tungsten", 6, 6, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d4 6s2", [2, 8, 18, 32, 12, 2], 2, "loses", False, 183.85, False),
    (75, "Re", "Rhenium", 7, 6, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d5 6s2", [2, 8, 18, 32, 13, 2], 2, "loses", False, 186.207, False),
    (76, "Os", "Osmium", 8, 6, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d6 6s2", [2, 8, 18, 32, 14, 2], 2, "loses", False, 190.23, False),
    (77, "Ir", "Iridium", 9, 6, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d7 6s2", [2, 8, 18, 32, 15, 2], 2, "loses", False, 192.22, False),
    (78, "Pt", "Platinum", 10, 6, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d9 6s1", [2, 8, 18, 32, 17, 1], 1, "loses", False, 195.08, False),
    (79, "Au", "Gold", 11, 6, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s1", [2, 8, 18, 32, 18, 1], 1, "loses", False, 196.967, False),
    (80, "Hg", "Mercury", 12, 6, "d", "transition", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2", [2, 8, 18, 32, 18, 2], 2, "loses", False, 200.59, False),
    (81, "Tl", "Thallium", 13, 6, "p", "post", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p1", [2, 8, 18, 32, 18, 3], 3, "loses", False, 204.383, False),
    (82, "Pb", "Lead", 14, 6, "p", "post", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p2", [2, 8, 18, 32, 18, 4], 4, "loses", False, 207.2, False),
    (83, "Bi", "Bismuth", 15, 6, "p", "post", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p3", [2, 8, 18, 32, 18, 5], 5, "loses", False, 208.98, False),
    (84, "Po", "Polonium", 16, 6, "p", "post", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p4", [2, 8, 18, 32, 18, 6], 6, "loses", False, 208.982, True),
    (85, "At", "Astatine", 17, 6, "p", "halogen", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p5", [2, 8, 18, 32, 18, 7], 7, "gains", False, 209.987, True),
    (86, "Rn", "Radon", 18, 6, "p", "noble", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p6", [2, 8, 18, 32, 18, 8], 8, "none", True, 222.018, False),
    (87, "Fr", "Francium", 1, 7, "s", "alkali", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p6 7s1", [2, 8, 18, 32, 18, 8, 1], 1, "loses", False, 223.02, False),
    (88, "Ra", "Radium", 2, 7, "s", "alkaline", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p6 7s2", [2, 8, 18, 32, 18, 8, 2], 2, "loses", False, 226.025, False),
    (89, "Ac", "Actinium", 3, 7, "f", "actinide", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f1 6s2 6p6 6d1 7s2", [2, 8, 18, 32, 19, 9, 2], 2, "loses", False, 227.028, False),
    (90, "Th", "Thorium", 4, 7, "f", "actinide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f2 6s2 6p6 6d2 7s2", [2, 8, 18, 32, 20, 10, 2], 2, "loses", False, 232.038, False),
    (91, "Pa", "Protactinium", 5, 7, "f", "actinide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f2 6s2 6p6 6d1 7s2", [2, 8, 18, 32, 20, 9, 2], 2, "loses", False, 231.036, False),
    (92, "U", "Uranium", 6, 7, "f", "actinide", False, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f3 6s2 6p6 6d1 7s2", [2, 8, 18, 32, 21, 9, 2], 2, "loses", False, 238.029, False),
    (93, "Np", "Neptunium", 7, 7, "f", "actinide", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f4 6s2 6p6 6d1 7s2", [2, 8, 18, 32, 22, 9, 2], 2, "loses", False, 237.048, False),
    (94, "Pu", "Plutonium", 8, 7, "f", "actinide", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f6 6s2 6p6 7s2", [2, 8, 18, 32, 24, 8, 2], 2, "loses", False, 244.064, False),
    (95, "Am", "Americium", 9, 7, "f", "actinide", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f7 6s2 6p6 7s2", [2, 8, 18, 32, 25, 8, 2], 2, "loses", False, 243.061, False),
    (96, "Cm", "Curium", 10, 7, "f", "actinide", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f7 6s2 6p6 6d1 7s2", [2, 8, 18, 32, 25, 9, 2], 2, "loses", False, 247.07, False),
    (97, "Bk", "Berkelium", 11, 7, "f", "actinide", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f9 6s2 6p6 7s2", [2, 8, 18, 32, 27, 8, 2], 2, "loses", False, 247.07, False),
    (98, "Cf", "Californium", 12, 7, "f", "actinide", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f10 6s2 6p6 7s2", [2, 8, 18, 32, 28, 8, 2], 2, "loses", False, 251.08, False),
    (99, "Es", "Einsteinium", 13, 7, "f", "actinide", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f11 6s2 6p6 7s2", [2, 8, 18, 32, 29, 8, 2], 2, "loses", False, 254, True),
    (100, "Fm", "Fermium", 14, 7, "f", "actinide", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f12 6s2 6p6 7s2", [2, 8, 18, 32, 30, 8, 2], 2, "loses", False, 257.095, False),
    (101, "Md", "Mendelevium", 15, 7, "f", "actinide", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f13 6s2 6p6 7s2", [2, 8, 18, 32, 31, 8, 2], 2, "loses", False, 258.1, False),
    (102, "No", "Nobelium", 16, 7, "f", "actinide", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 7s2", [2, 8, 18, 32, 32, 8, 2], 2, "loses", False, 259.101, False),
    (103, "Lr", "Lawrencium", 17, 7, "f", "actinide", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 7s2", [2, 8, 18, 32, 32, 8, 2], 2, "loses", False, 262, True),
    (104, "Rf", "Rutherfordium", 4, 7, "d", "transition", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d2 7s2", [2, 8, 18, 32, 32, 10, 2], 2, "loses", False, 261, True),
    (105, "Db", "Dubnium", 5, 7, "d", "transition", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d3 7s2", [2, 8, 18, 32, 32, 11, 2], 2, "loses", False, 262, True),
    (106, "Sg", "Seaborgium", 6, 7, "d", "transition", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d4 7s2", [2, 8, 18, 32, 32, 12, 2], 2, "loses", False, 266, True),
    (107, "Bh", "Bohrium", 7, 7, "d", "transition", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d5 7s2", [2, 8, 18, 32, 32, 13, 2], 2, "loses", False, 264, True),
    (108, "Hs", "Hassium", 8, 7, "d", "transition", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d6 7s2", [2, 8, 18, 32, 32, 14, 2], 2, "loses", False, 269, True),
    (109, "Mt", "Meitnerium", 9, 7, "d", "transition", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d7 7s2", [2, 8, 18, 32, 32, 15, 2], 2, "loses", False, 278, True),
    (110, "Ds", "Darmstadtium", 10, 7, "d", "transition", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d8 7s2", [2, 8, 18, 32, 32, 16, 2], 2, "loses", False, 281, True),
    (111, "Rg", "Roentgenium", 11, 7, "d", "transition", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d9 7s2", [2, 8, 18, 32, 32, 17, 2], 2, "loses", False, 280, True),
    (112, "Cn", "Copernicium", 12, 7, "d", "transition", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2", [2, 8, 18, 32, 32, 18, 2], 2, "loses", False, 285, True),
    (113, "Nh", "Nihonium", 13, 7, "p", "post", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2 7p1", [2, 8, 18, 32, 32, 18, 3], 3, "loses", False, 286, True),
    (114, "Fl", "Flerovium", 14, 7, "p", "post", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2 7p2", [2, 8, 18, 32, 32, 18, 4], 4, "loses", False, 289, True),
    (115, "Mc", "Moscovium", 15, 7, "p", "post", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2 7p3", [2, 8, 18, 32, 32, 18, 5], 5, "loses", False, 289, True),
    (116, "Lv", "Livermorium", 16, 7, "p", "post", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2 7p4", [2, 8, 18, 32, 32, 18, 6], 6, "loses", False, 293, True),
    (117, "Ts", "Tennessine", 17, 7, "p", "halogen", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2 7p5", [2, 8, 18, 32, 32, 18, 7], 7, "gains", False, 294, True),
    (118, "Og", "Oganesson", 18, 7, "p", "noble", True, "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 5f14 6s2 6p6 6d10 7s2 7p6", [2, 8, 18, 32, 32, 18, 8], 8, "none", True, 294, True),
]


def _element(number, symbol, name, group, period, block, family, synthetic,
             configuration, shells, valence, tendency, full_shell, mass, isotope_mass):
    return {
        "number": number, "symbol": symbol, "name": name, "group": group,
        "period": period, "block": block, "family": family, "synthetic": synthetic,
        "configuration": configuration, "shells": shells, "valence": valence,
        "tendency": tendency, "full_shell": full_shell,
        "mass": mass, "isotope_mass": isotope_mass,
    }


ELEMENTS = [_element(*row) for row in _ELEMENT_ROWS]


def _find(match):
    for element in ELEMENTS:
        if match(element):
            return element
    return None


def _lookup(key, value):
    if isinstance(value, str):
        wanted = value.strip().lower()
        return _find(lambda e: str(e[key]).lower() == wanted)
    return _find(lambda e: e[key] == value)


def _family(name):
    wanted = str(name).strip().lower()
    return [e for e in ELEMENTS if e["family"] == wanted]


def _details(symbol):
    element = _lookup("symbol", symbol)
    if element is None:
        return "no element with symbol " + str(symbol)
    return "\n".join([
        element["name"] + " (" + element["symbol"] + ")",
        "number: " + str(element["number"]),
        "group: " + str(element["group"]) + ", period: " + str(element["period"])
        + ", block: " + element["block"],
        "family: " + element["family"]
        + ", synthetic: " + ("yes" if element["synthetic"] else "no"),
        "configuration: " + element["configuration"],
        "shells: " + " ".join(str(n) for n in element["shells"])
        + "  (valence " + str(element["valence"]) + ")",
        "electrons: " + element["tendency"]
        + ", full shell: " + ("yes" if element["full_shell"] else "no"),
        "mass: " + str(element["mass"])
        + (" (mass number of the most stable isotope)" if element["isotope_mass"] else ""),
    ])


_MOLECULE_ROWS = [
    ("Water", "H2O", [("H", 2), ("O", 1)], "covalent", "bent", True, "the solvent of life"),
    ("Carbon dioxide", "CO2", [("C", 1), ("O", 2)], "covalent", "linear", False, "what burning and breathing produce"),
    ("Methane", "CH4", [("C", 1), ("H", 4)], "covalent", "tetrahedral", False, "natural gas"),
    ("Ammonia", "NH3", [("N", 1), ("H", 3)], "covalent", "trigonal pyramidal", True, "fertiliser, cleaning"),
    ("Oxygen", "O2", [("O", 2)], "covalent", "linear", False, "what we breathe"),
    ("Nitrogen", "N2", [("N", 2)], "covalent", "linear", False, "78% of the air"),
    ("Hydrogen", "H2", [("H", 2)], "covalent", "linear", False, "the lightest gas"),
    ("Hydrogen chloride", "HCl", [("H", 1), ("Cl", 1)], "covalent", "linear", True, "an acid in water"),
    ("Sodium chloride", "NaCl", [("Na", 1), ("Cl", 1)], "ionic", "lattice", False, "table salt"),
    ("Sodium hydroxide", "NaOH", [("Na", 1), ("O", 1), ("H", 1)], "ionic", "lattice", False, "caustic soda"),
    ("Glucose", "C6H12O6", [("C", 6), ("H", 12), ("O", 6)], "covalent", "ring", True, "sugar, and fuel for cells"),
    ("Ethanol", "C2H6O", [("C", 2), ("H", 6), ("O", 1)], "covalent", "chain", True, "alcohol"),
    ("Acetic acid", "C2H4O2", [("C", 2), ("H", 4), ("O", 2)], "covalent", "chain", True, "vinegar"),
    ("Sulfuric acid", "H2SO4", [("H", 2), ("S", 1), ("O", 4)], "covalent", "tetrahedral", True, "the most made industrial chemical"),
    ("Nitric acid", "HNO3", [("H", 1), ("N", 1), ("O", 3)], "covalent", "trigonal planar", True, "fertiliser and explosives"),
    ("Phosphoric acid", "H3PO4", [("H", 3), ("P", 1), ("O", 4)], "covalent", "tetrahedral", True, "soft drinks and fertiliser"),
    ("Ozone", "O3", [("O", 3)], "covalent", "bent", True, "the ozone layer"),
    ("Carbon monoxide", "CO", [("C", 1), ("O", 1)], "covalent", "linear", True, "a poison from incomplete burning"),
    ("Sulfur dioxide", "SO2", [("S", 1), ("O", 2)], "covalent", "bent", True, "acid rain"),
    ("Nitrogen dioxide", "NO2", [("N", 1), ("O", 2)], "covalent", "bent", True, "smog, brown gas"),
    ("Hydrogen peroxide", "H2O2", [("H", 2), ("O", 2)], "covalent", "bent", True, "bleach, disinfectant"),
    ("Hydrogen sulfide", "H2S", [("H", 2), ("S", 1)], "covalent", "bent", True, "the smell of rotten eggs"),
    ("Calcium carbonate", "CaCO3", [("Ca", 1), ("C", 1), ("O", 3)], "ionic", "lattice", False, "chalk, limestone, shells"),
    ("Sodium bicarbonate", "NaHCO3", [("Na", 1), ("H", 1), ("C", 1), ("O", 3)], "ionic", "lattice", False, "baking soda"),
    ("Ammonium chloride", "NH4Cl", [("N", 1), ("H", 4), ("Cl", 1)], "ionic", "lattice", False, "sal ammoniac"),
    ("Magnesium oxide", "MgO", [("Mg", 1), ("O", 1)], "ionic", "lattice", False, "refractory white powder"),
    ("Iron oxide", "Fe2O3", [("Fe", 2), ("O", 3)], "ionic", "lattice", False, "rust"),
    ("Copper sulfate", "CuSO4", [("Cu", 1), ("S", 1), ("O", 4)], "ionic", "lattice", False, "blue crystals"),
    ("Potassium permanganate", "KMnO4", [("K", 1), ("Mn", 1), ("O", 4)], "ionic", "lattice", False, "a purple oxidiser"),
    ("Benzene", "C6H6", [("C", 6), ("H", 6)], "covalent", "ring", False, "the simplest aromatic ring"),
    ("Ethane", "C2H6", [("C", 2), ("H", 6)], "covalent", "chain", False, "a fuel gas"),
    ("Ethene", "C2H4", [("C", 2), ("H", 4)], "covalent", "planar", False, "makes plastic"),
    ("Ethyne", "C2H2", [("C", 2), ("H", 2)], "covalent", "linear", False, "welding gas"),
    ("Propane", "C3H8", [("C", 3), ("H", 8)], "covalent", "chain", False, "bottled gas"),
    ("Formaldehyde", "CH2O", [("C", 1), ("H", 2), ("O", 1)], "covalent", "trigonal planar", True, "preservative, resin"),
    ("Urea", "CH4N2O", [("C", 1), ("H", 4), ("N", 2), ("O", 1)], "covalent", "planar", True, "fertiliser, urine"),
]


def _molecule(name, formula, parts, bond, shape, polar, note):
    return {
        "name": name, "formula": formula,
        "parts": [{"symbol": s, "count": n} for s, n in parts],
        "bond": bond, "shape": shape, "polar": polar, "note": note,
    }


MOLECULES = [_molecule(*row) for row in _MOLECULE_ROWS]


def _molecule_by(key, value):
    wanted = str(value).strip().lower()
    for molecule in MOLECULES:
        if str(molecule[key]).lower() == wanted:
            return molecule
    return None


def _molecule_details(formula):
    molecule = _molecule_by("formula", formula)
    if molecule is None:
        return "no molecule with formula " + str(formula)
    parts = " + ".join(str(p["symbol"]) + str(p["count"]) for p in molecule["parts"])
    return chr(10).join([
        molecule["name"] + " (" + molecule["formula"] + ")",
        "made of: " + parts,
        "bond: " + molecule["bond"] + ", shape: " + molecule["shape"],
        "polar: " + ("yes" if molecule["polar"] else "no"),
        "note: " + molecule["note"],
    ])


_REACTION_ROWS = [
    ("Methane burning", "CH4 + 2O2 -> CO2 + 2H2O", "combustion", "a blue flame, and the gas we cook with"),
    ("Hydrogen burning", "2H2 + O2 -> 2H2O", "combustion", "the cleanest fuel there is"),
    ("Carbon burning", "C + O2 -> CO2", "combustion", "coal, charcoal, soot"),
    ("Propane burning", "C3H8 + 5O2 -> 3CO2 + 4H2O", "combustion", "bottled gas"),
    ("Ethanol burning", "C2H6O + 3O2 -> 2CO2 + 3H2O", "combustion", "fuel and drink"),
    ("Photosynthesis", "6CO2 + 6H2O -> C6H12O6 + 6O2", "synthesis", "light turns air and water into sugar"),
    ("Respiration", "C6H12O6 + 6O2 -> 6CO2 + 6H2O", "oxidation", "the reverse of photosynthesis"),
    ("Acid and base", "HCl + NaOH -> NaCl + H2O", "neutralisation", "salt and water from an acid and a base"),
    ("Ammonia from nitrogen", "N2 + 3H2 -> 2NH3", "synthesis", "the Haber process, feeding the world"),
    ("Rusting", "4Fe + 3O2 -> 2Fe2O3", "oxidation", "iron turning to rust"),
    ("Limestone burning", "CaCO3 -> CaO + CO2", "decomposition", "making cement"),
    ("Quicklime and water", "CaO + H2O -> Ca(OH)2", "combination", "slaking lime, and it gets hot"),
    ("Hydrogen peroxide breaking down", "2H2O2 -> 2H2O + O2", "decomposition", "fizzing in a cut"),
    ("Baking soda and vinegar", "NaHCO3 + C2H4O2 -> C2H3NaO2 + H2O + CO2", "neutralisation", "what makes a cake rise"),
    ("Zinc and acid", "Zn + 2HCl -> ZnCl2 + H2", "displacement", "a metal pushing hydrogen out"),
    ("Iron and copper sulfate", "Fe + CuSO4 -> FeSO4 + Cu", "displacement", "copper plating out of blue solution"),
    ("Sodium and water", "2Na + 2H2O -> 2NaOH + H2", "displacement", "violent, and the hydrogen catches fire"),
    ("Silver tarnishing", "2Ag + H2S -> Ag2S + H2", "oxidation", "why silver goes black"),
    ("Ozone forming and breaking", "3O2 -> 2O3", "combination", "the ozone layer, made and unmade by light"),
    ("Nitrogen and oxygen in a flame", "N2 + O2 -> 2NO", "combination", "why engines make smog"),
]


def _reaction(name, equation, kind, note):
    return {"name": name, "equation": equation, "type": kind, "note": note}


REACTIONS = [_reaction(*row) for row in _REACTION_ROWS]


def formula_parts(formula):
    """H2O -> [{"symbol": "H", "count": 2}, {"symbol": "O", "count": 1}]."""
    parts = []
    text = str(formula).strip()
    i = 0
    while i < len(text):
        if not text[i].isalpha():
            i += 1
            continue
        start = i
        i += 1
        while i < len(text) and text[i].islower():
            i += 1
        symbol = text[start:i]
        digits = ""
        while i < len(text) and text[i].isdigit():
            digits += text[i]
            i += 1
        parts.append({"symbol": symbol, "count": int(digits) if digits else 1})
    return parts


def _side_counts(side):
    counts = {}
    for term in side.split("+"):
        term = term.strip()
        if not term:
            continue
        digits = ""
        i = 0
        while i < len(term) and term[i].isdigit():
            digits += term[i]
            i += 1
        factor = int(digits) if digits else 1
        for part in formula_parts(term[i:]):
            counts[part["symbol"]] = counts.get(part["symbol"], 0) + part["count"] * factor
    return counts


def _is_balanced(equation):
    text = str(equation)
    if "->" not in text:
        return False
    left, right = text.split("->", 1)
    return _side_counts(left) == _side_counts(right)


def _mass_of(symbol):
    element = _lookup("symbol", symbol)
    return element["mass"] if element else 0


def _reaction_by(name):
    wanted = str(name).strip().lower()
    for reaction in REACTIONS:
        if reaction["name"].lower() == wanted:
            return reaction
    return None


ATOMS_MODULE = {
    "count": _fn("atoms.count", lambda: len(ELEMENTS)),
    "all": _fn("atoms.all", lambda: [dict(e) for e in ELEMENTS]),
    "byNumber": _fn("atoms.byNumber", lambda n: _lookup("number", n)),
    "bySymbol": _fn("atoms.bySymbol", lambda s: _lookup("symbol", s)),
    "byName": _fn("atoms.byName", lambda n: _lookup("name", n)),
    "inFamily": _fn("atoms.inFamily", _family),
    "inGroup": _fn("atoms.inGroup", lambda g: [e for e in ELEMENTS if e["group"] == g]),
    "inPeriod": _fn("atoms.inPeriod", lambda p: [e for e in ELEMENTS if e["period"] == p]),
    "details": _fn("atoms.details", _details),
    "configuration": _fn("atoms.configuration",
                         lambda s: (_lookup("symbol", s) or {}).get("configuration")),
    "shells": _fn("atoms.shells", lambda s: (_lookup("symbol", s) or {}).get("shells")),
    "valence": _fn("atoms.valence", lambda s: (_lookup("symbol", s) or {}).get("valence")),
    "tendency": _fn("atoms.tendency", lambda s: (_lookup("symbol", s) or {}).get("tendency")),
    "nobles": _fn("atoms.nobles", lambda: [e for e in ELEMENTS if e["full_shell"]]),
    "molecules": _fn("atoms.molecules", lambda: [dict(m) for m in MOLECULES]),
    "moleculeCount": _fn("atoms.moleculeCount", lambda: len(MOLECULES)),
    "molecule": _fn("atoms.molecule", lambda f: _molecule_by("formula", f)),
    "moleculeNamed": _fn("atoms.moleculeNamed", lambda n: _molecule_by("name", n)),
    "moleculeDetails": _fn("atoms.moleculeDetails", _molecule_details),
    "reactions": _fn("atoms.reactions", lambda: [dict(r) for r in REACTIONS]),
    "reactionCount": _fn("atoms.reactionCount", lambda: len(REACTIONS)),
    "reaction": _fn("atoms.reaction", _reaction_by),
    "formulaParts": _fn("atoms.formulaParts", formula_parts),
    "formulaCount": _fn("atoms.formulaCount", lambda f, s: sum(
        p["count"] for p in formula_parts(f)
        if p["symbol"].lower() == str(s).lower())),
    "atomCount": _fn("atoms.atomCount", lambda f: sum(p["count"] for p in formula_parts(f))),
    "isBalanced": _fn("atoms.isBalanced", _is_balanced),
    "mass": _fn("atoms.mass", lambda s: (_lookup("symbol", s) or {}).get("mass")),
    "molarMass": _fn("atoms.molarMass", lambda formula: sum(
        _mass_of(part["symbol"]) * part["count"] for part in formula_parts(formula))),
    "moleculesWith": _fn("atoms.moleculesWith", lambda symbol: [
        m for m in MOLECULES
        if any(p["symbol"].lower() == str(symbol).lower() for p in m["parts"])
    ]),
}
