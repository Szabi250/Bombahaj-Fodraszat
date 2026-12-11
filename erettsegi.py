# Érettségi százalékos teljesítmény – teljes feladat (1–4)

# 1. Szint bekérése – csak "emelt" vagy "közép" fogadható el
szint = input("Add meg a vizsga szintjet (emelt/közép): ")

if szint != "emelt" and szint != "közép":
    print("Hibás szint! Csak az 'emelt' vagy 'közép' szó adható meg.")
else:
    # 2. Írásbeli és szóbeli pontszám (nincs ellenőrzés)
    irasbeli = float(input("Irasbeli pontszam: "))
    szobeli = float(input("Szobeli pontszam: "))

    # 3. Összesített százalék (max. 150 pont mindkét szinten)
    osszesen = (irasbeli + szobeli) / 150 * 100
    print(f"Szazalekos teljesitmeny: {osszesen:.2f}%")

    # 4. Vizsgarészenkénti százalék – a max pontok szinttől függnek
    if szint == "közép":
        irasbeli_max = 100
        szobeli_max = 50
    else:  # emelt
        irasbeli_max = 120
        szobeli_max = 30

    irasbeli_szazalek = irasbeli / irasbeli_max * 100
    szobeli_szazalek = szobeli / szobeli_max * 100

    print(f"Irasbeli teljesitmeny: {irasbeli_szazalek:.2f}%")
    print(f"Szobeli teljesitmeny: {szobeli_szazalek:.2f}%")
