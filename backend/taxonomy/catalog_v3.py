"""Frozen v3 category catalog: broad consumer categories with optional service detail."""

# (industry slug, label, (profession slug, label, former slugs))
CATALOG = (
    ("ndertim-dhe-renovim", "Ndërtim dhe renovim", (
        ("ndertim-i-pergjithshem", "Ndërtim dhe zgjerim", ("nuk-e-di", "ndertim-i-pergjithshem")),
        ("punime-te-brendshme", "Renovime të brendshme", ("punime-te-brendshme",)),
        ("kuzhine-dhe-banjo", "Kuzhinë dhe banjo", ("renovim-banjo", "renovim-kuzhine")),
        ("elektricist", "Instalime elektrike dhe siguri", ("elektricist", "alarm", "kamera-sigurie", "sistem-hyrjeje", "mbrojtje-nga-zjarri", "zgjidhje-smart-home")),
        ("hidraulik", "Hidraulikë, ngrohje dhe ventilim", ("hidraulik", "servis-ventilimi", "pompe-nxehtesie")),
        ("lyerje", "Lyerje dhe suvatim", ("lyerje",)),
        ("fasada-dhe-izolim", "Çati, fasadë dhe izolim", ("fasada-dhe-izolim", "punime-catie")),
        ("dysheme", "Dysheme dhe pllaka", ("dysheme",)),
        ("dyer-dhe-dritare", "Dyer, dritare dhe zdrukthëtari", ("dyer-dhe-dritare", "nderrim-dryni", "hapje-dryni", "dyer-sigurie")),
    )),
    ("pastrim-dhe-mirembajtje", "Pastrim dhe mirëmbajtje", (
        ("pastrim-shtepie", "Pastrim i shtëpisë", ("pastrim-shtepie",)),
        ("pastrim-i-specializuar", "Pastrim i specializuar", ("pastrim-pas-shpernguljes", "pastrim-pas-ndertimit", "pastrim-zyre", "pastrim-shkallesh", "larje-dritaresh", "pastrim-i-thelle", "larje-qilimash-dhe-mobiliesh", "dezinsektim")),
        ("mirembajtje-prone", "Mirëmbajtje prone dhe riparime të vogla", ("mirembajtje-prone", "riparime-te-thjeshta", "instalim-pajisjesh-shtepiake", "lageshti-dhe-myk", "sherbim-emergjent")),
    )),
    ("kopsht-dhe-ambient-i-jashtem", "Kopsht dhe ambient i jashtëm", (
        ("mirembajtje-kopshti", "Mirëmbajtje kopshti", ("kositje-bari", "krasitje", "prerje-gardhi", "pastrimi-i-bores")),
        ("shtrim-guri", "Punime toke dhe shtrim guri", ("shtrim-guri",)),
        ("rregullim-i-ambientit-te-jashtem", "Rregullim i ambientit të jashtëm", ("dizajn-kopshti", "gardhe", "verande-dhe-terase")),
    )),
    ("shperngulje-dhe-transport", "Shpërngulje dhe transport", (
        ("shperngulje-dhe-transport", "Shpërngulje dhe transport", ("ndihme-per-shperngulje", "bartje", "transport-mobiliesh", "magazinim", "paketim", "montim-dhe-cmontim", "largim-mbeturinash", "mbeturina-ndertimi")),
    )),
)
INDUSTRY_ALIASES = {"siguri-dhe-bravari": "ndertim-dhe-renovim", "sherbime-prone-dhe-mirembajtje": "pastrim-dhe-mirembajtje"}
