# HACKER LIFE — gyakorlóasztal

Pixel-artos, sötét cyberpunk asztal. Offline böngészős kiberbiztonsági tanulójáték: ablakok, terminál, virtuális fájlok, szimulált labor, XP és mentés.

## Indítás

Windows: dupla kattintás a `HACKER-LIFE.bat` fájlra. A parancsfájl a mellette lévő `index.html`-t nyitja meg az alapértelmezett böngészőben. Nem telepít semmit, nem indít szervert, és nem futtat hálózati eszközt.

Más rendszeren nyisd meg az `index.html` fájlt a böngészőben, vagy egy helyi statikus szerverrel.

A belépő képernyő a BELÉPÉS gombbal átugorható. A játékállás a MENTÉS gombbal (vagy Ctrl+S / Cmd+S) a böngésző LocalStorage tárhelyére kerül. Szintlépéskor a mentés magától is lefut.

A felület a VT323 és Press Start 2P betűket használja. Ha a betűkészlet nem töltődik be, a böngésző monospace betűje lép a helyére.

## Funkciók

- Asztal, indítósáv, felső menü és tálca
- Pixel-art ikonok, hover és ablaknyitó animáció
- Húzható, átméretezhető, minimalizálható és nagyítható ablakok
- Több alkalmazás lehet nyitva egyszerre
- Keskeny kijelzőn a dokk alulra kerül, az ablak a munkaterületet tölti ki
- Játékbeli terminál: `help`, `pwd`, `ls`, `whoami`, `date`, `cat`, `clear`, `scan`, `missions`, `hint`
- Virtuális fájlkezelő
- Kizárólag szimulált hálózati labor
- Helyben kiértékelt jelszóerősség-minta
- Oktató Python-példa szimulált kimenettel
- Küldetések, XP, szintek és mentés

## Biztonsági határok

A terminál nem futtat operációs rendszer-parancsokat. A `scan` parancs és a hálózati labor csak előre rögzített, dokumentációs IP-címeket mutat (192.0.2.10 és 192.0.2.20); nem végez hálózati vizsgálatot és nem küld csomagot. A Python panel nem futtat tetszőleges Python-kódot. A jelszómező tartalma nem hagyja el a böngészőt. A prototípus nem kapcsolódik külső célrendszerekhez.

## Ablakok

Az ablak a címsoránál fogva húzható. A szélei és a jobb alsó fogantyú méretezi. Dupla kattintás a címsorra, vagy a középső gomb, teljes méretre nyitja. A tálcán az ablak gombja előtérbe hozza vagy lekicsinyíti.

## Következő fejlesztési ötletek

- Több fejezetes küldetéssor
- Interaktív Linux-parancsleckék a meglévő szimulált terminálban
- Valódi Python futtatás külön, korlátozott helyi sandboxban
- Helyi, szándékosan sérülékeny oktatólaborhoz kapcsolódó opcionális modul
