"""Referencias de la familia Fil 45 construidas con las TABLAS DE CONFIGURACIÓN
del catálogo "FIL45 CATALOGO.pdf" (págs. 130, 132 y 134).
Cada fila: (familia, instalaciones, formatos, flujos, ópticas, irc, temperaturas, equipos, acabados)."""
import itertools, json, sys

SFRE = ["SF", "RE"]
L4 = ["084", "112", "140", "168"]
L6 = ["084", "112", "140", "168", "196", "224"]
LDI = ["084", "112", "140", "168", "224"]
ND, D = ["N", "D"], ["D"]
BWG, BW = ["B", "W", "G"], ["B", "W"]

ROWS = [
    # FIL 45 DIRECT (pág. 130)
    ("F41", SFRE, L4, ["MO"], ["OP"], ["8"], ["30", "40"], ND, BWG),
    ("F41", SFRE, L4, ["MO"], ["PR"], ["8", "9"], ["30", "35", "40"], ND, BWG),
    ("F41", SFRE, L6, ["MO", "HO"], ["OP"], ["8"], ["30", "40"], ND, BWG),
    ("F41", SFRE, L6, ["MO", "HO"], ["OP"], ["8"], ["TW"], D, BWG),
    ("F41", SFRE, L6, ["MO", "HO"], ["OP"], ["9"], ["30", "40"], ND, BWG),
    # Direct Wellbeing (IRC vacío)
    ("F41", SFRE, ["112", "168"], ["MO"], ["PR"], [""], ["WB3", "WB4"], ND, BWG),
    ("F41", SFRE, ["112", "168"], ["MO"], ["PR"], [""], ["WBT"], D, BWG),
    # FIL 45 TECH G2
    ("F42", SFRE, L6, ["MO"], ["TE", "TA"], ["9"], ["30", "40"], ND, BWG),
    # FIL 45 DIRECT-INDIRECT (pág. 132): solo negro y blanco
    ("F41", SFRE, LDI, ["MO"], ["IO", "IP"], ["8", "9"], ["30", "40"], ND, BW),
    ("F41", SFRE, ["112", "168", "224"], ["MO"], ["IO", "IP"], ["8"], ["TW"], D, BW),
    ("F41", SFRE, ["112", "168", "224"], ["MO"], ["IP"], ["9"], ["WBT"], D, BW),
    # FIL 45 CORNER - CURVE (pág. 134)
    ("F41", SFRE, ["CR"], ["MO"], ["OP", "PR"], ["8"], ["30", "40"], ND, BWG),
    ("F41", ["SF"], ["CC3", "CC5"], ["MO"], ["OP", "PR"], ["8"], ["30", "40"], ND, BWG),
    ("F41", ["SF"], ["CC3", "CC5"], ["MO"], ["OP", "PR"], ["9"], ["30", "40"], ND, BW),
]

def codes():
    out = []
    for fam, inst, fmt, flux, opt, irc, k, eq, fin in ROWS:
        for t in itertools.product(inst, fmt, flux, opt, irc, k, eq, fin):
            c = fam + "".join(t)
            if c not in out:
                out.append(c)
    return out

if __name__ == "__main__":
    c = codes()
    if len(sys.argv) > 1:
        json.dump(c, open(sys.argv[1], "w"))
    print(len(c))
