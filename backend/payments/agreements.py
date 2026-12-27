"""Versioned monthly terms; previous signed copies are immutable."""
from .pricing import (SUBSCRIPTION_INTRODUCTORY_UNTIL, SUBSCRIPTION_REGULAR_FROM,
                      SUBSCRIPTION_PRICING_TIMEZONE)

VERSION = "2026-12-27-standard-pro-v2"


def date_sq(day):
    months = ("janar", "shkurt", "mars", "prill", "maj", "qershor",
              "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor")
    return f"{day.day} {months[day.month - 1]} {day.year}"


def agreement_text(company, plan):
    return f"""MARRËVESHJE ABONIMI — NDËRTIMNET
Versioni: {VERSION}
Kompania: {company.company_name}
Plani: {plan.name}; {plan.offers_per_month} oferta në muaj.
Çmimi hyrës: {plan.monthly_price} EUR/muaj deri më {date_sq(SUBSCRIPTION_INTRODUCTORY_UNTIL)}.
Çmimi i rregullt: {plan.regular_price} EUR/muaj nga rinovimi i parë më ose pas
datës {date_sq(SUBSCRIPTION_REGULAR_FROM)} (zona kohore {SUBSCRIPTION_PRICING_TIMEZONE}), edhe për abonentët ekzistues.

Periudha fillon me pagesën e parë të konfirmuar dhe rinovohet çdo muaj.
Për abonimet e reja, çmimi i rregullt zbatohet që në pagesën e parë nëse
porosia në bankë krijohet më ose pas datës {date_sq(SUBSCRIPTION_REGULAR_FROM)}.
Çmimi i pagesës së parë përcaktohet kur hapni pagesën në bankë dhe ruhet
për porosinë e krijuar; pagesa e konfirmuar nuk ndryshohet.
Ofertat e papërdorura nuk barten. Nuk ka pagesë për lead, ofertë ose bisedë.
Leximi dhe përgatitja e ofertave janë falas. Kontaktet dhe biseda hapen pasi
oferta nënshkruhet dhe dërgohet. Rishikimet nuk konsumojnë një ofertë tjetër.
Kur kuota mbaron, prisni periudhën tjetër ose ndryshoni planin.
Kreditet e kompensimit dhe ofertat falas të dhëna më parë ruhen dhe përdoren
përpara kuotës. Ato nuk shtyjnë pagesat e një abonimi aktiv.

Pa afat detyrues. Anuloni në faqen e pagesave: abonimi përfundon në fund të
periudhës aktuale; nuk krijohen pagesa për periudha pas përfundimit.
Pagesat e periudhave të kaluara mbeten të detyrueshme. Pagesat e papaguara
bllokojnë kuotën. Ndryshimi i planit hyn në fuqi në periudhën tjetër;
kuota dhe çmimi i periudhës aktuale nuk ndryshojnë. Ndryshimet e ofertës
kërkojnë ende nënshkrim dhe miratim të klientit.

Pagesa mujore kryhet manualisht në faqen e bankës. Ky konfirmim nuk aktivizon
debitimin automatik të kartës. Ndërtimnet nuk ruan numrin e kartës ose CVV.
Duke shkruar emrin, deklaroj se jam i autorizuar të përfaqësoj kompaninë dhe
pranoj marrëveshjen. Kopja ruhet edhe pas anulimit. Ky është regjistrim i
pëlqimit, jo verifikim identiteti apo nënshkrim elektronik i kualifikuar.
"""
