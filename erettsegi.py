# Érettségi százalékos teljesítmény – legegyszerűbb megoldás
# Max pont: 150 (írásbeli + szóbeli)

# 1. Szint bekérése (addig, amíg helyes)
szint = ""
while szint != "kozep" and szint != "emelt":
    szint = input("Add meg a vizsga szintjet (kozep/emelt): ")

# 2. Írásbeli és szóbeli pontszám (nincs ellenőrzés)
irasbeli = float(input("Irasbeli pontszam: "))
szobeli = float(input("Szobeli pontszam: "))

# 3. Százalék két tizedesjeggyel
szazalek = (irasbeli + szobeli) / 150 * 100
print(f"Szazalekos teljesitmeny: {szazalek:.2f}%")
