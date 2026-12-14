import json,sys
F6=[e+f for e in "ND" for f in "BWG"]
codes=[]
def add(pre, items): codes.extend(pre+i for i in items)
L6=["084","112","140","168","196","224"]; L4=["084","112","140","168"]
for inst in ["SF","RE"]:
    for L in L6:
        for k in ["830","840"]: add(f"F41{inst}{L}MOOP{k}",F6)
        if L in ["112","168","224"]: add(f"F41{inst}{L}MOOP8TWD","BWG")
        for k in ["830","840"]: add(f"F41{inst}{L}HOOP{k}",F6)
    for L in L4:
        for k in ["830","840","930","935","940"]: add(f"F41{inst}{L}MOPR{k}",F6)
        if L in ["112","168"]: add(f"F41{inst}{L}MOPR8TWD","BWG")
# DI
for L in ["084","112","140","168","224"]:
    for k in ["830","840"]: add(f"F41SF{L}MOIO{k}",F6)
    if L in ["112","168","224"]: add(f"F41SF{L}MOIO8TWD","BW")
for L in L4:
    for k in ["830","840"]: add(f"F41SF{L}MOIP{k}",F6)
    for k in ["930","940"]: add(f"F41SF{L}MOIP{k}",["NB","NW","DB","DW"])
    if L in ["112","168"]: add(f"F41SF{L}MOIP8TWD","BW")
# corner
for inst in ["SF","RE"]:
    for o in ["OP","PR"]:
        for k in ["830","840","930","940"]: add(f"F41{inst}CRMO{o}{k}",F6)
# curve
for c in ["CC3","CC5"]:
    for o in ["OP","PR"]:
        add(f"F41SF{c}MO{o}830",F6)
        for k in ["930","940","935"]: add(f"F41SF{c}MO{o}{k}",["NB","NW","DB","DW"])
# wellbeing
for inst in ["SF","RE"]:
    for L in ["112","168"]:
        add(f"F41{inst}{L}MOPRWB3",F6); add(f"F41{inst}{L}MOPRWB4",F6); add(f"F41{inst}{L}MOPRWBTD","BWG")
# tech
for inst in ["SF","RE"]:
    for L in L6:
        for o in ["TE","TA"]:
            for k in ["930","935","940"]: add(f"F42{inst}{L}MO{o}{k}",F6)
for p in ["F41EMG3HDW","F41LIGHTSND","F41PUSHDIMMCN","F41SF112MOIP9WBTD"]: add(p,"BWG")
assert len(codes)==len(set(codes))
print(len(codes))
json.dump(codes,open(sys.argv[1],"w"))
