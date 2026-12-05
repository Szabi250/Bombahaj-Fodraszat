# HACKER LIFE — gyakorlóasztal

Pixel-artos, sötét cyberpunk asztal. Offline böngészős kiberbiztonsági tanulójáték: ablakok, terminál, virtuális fájlok, szimulált labor, XP és mentés.

## Indítás

Windows: dupla kattintás a `HACKER-LIFE.bat` fájlra. A parancsfájl a mellette lévő `index.html`-t nyitja meg az alapértelmezett böngészőben. Nem telepít semmit, nem indít szervert, és nem futtat hálózati eszközt.

Más rendszeren nyisd meg az `index.html` fájlt a böngészőben, vagy egy helyi statikus szerverrel.

A belépő képernyő a BELÉPÉS gombbal átugorható. Utána az első képernyő az akadémia: várostérkép, profil, XP és a bal oldali navigáció. A régi alkalmazások erről a navigációról nyílnak. A játékállás a Mentés gombbal (vagy Ctrl+S / Cmd+S) a böngésző LocalStorage tárhelyére kerül. Szintlépéskor a mentés magától is lefut.

A felület a VT323 és Press Start 2P betűket használja. Ha a betűkészlet nem töltődik be, a böngésző monospace betűje lép a helyére.

## Funkciók

- Asztal, indítósáv, felső menü és tálca
- Pixel-art ikonok, hover és ablaknyitó animáció
- Húzható, átméretezhető, minimalizálható és nagyítható ablakok
- Több alkalmazás lehet nyitva egyszerre
- Keskeny kijelzőn a dokk alulra kerül, az ablak a munkaterületet tölti ki
- Játékbeli terminál a memóriában lévő fájlrendszeren: `help`, `pwd`, `ls`, `cd`, `mkdir`, `touch`, `cat`, `cp`, `mv`, `rm`, `history`, `whoami`, `date`, `clear`, `scan`, `missions`, `hint`
- Virtuális fájlkezelő mappákkal és szerkeszthető szövegfájlokkal
- Leckék, amelyek a fájlrendszer vagy a Python-kimenet állapotát ellenőrzik
- Akadémia: városos küldetéstérkép, profil, XP, napi kérdés és navigáció. Az archívum a helyszínre kattintva nyílik. A zárt terem a feltételét mutatja, indító gomb nélkül
- Archív belépő: végigjátszható történet a virtuális fájlon és egy játékban rajzolt belső oldalon. Három tipp van, mindegyik 15 XP-t levon
- Profil: XP, szint, jelvények, mentés és visszatöltés
- Python műhely: szerkeszthető példák, Pyodide a böngészőben. Betöltésjelző látszik, a Futtatás csak kész értelmezővel él. CDN- vagy hálózati hiba esetén a kód nem fut le
- Kizárólag szimulált hálózati labor
- Helyben kiértékelt jelszóerősség-minta
- Küldetések, XP, szintek és mentés. A zárt termek kártyák, nincs rajtuk üres gomb

## Biztonsági határok

A terminál nem futtat operációs rendszer-parancsokat, és nem éri el a számítógép fájljait. A `scan` parancs és a hálózati labor csak előre rögzített, dokumentációs IP-címeket mutat (192.0.2.10 és 192.0.2.20); nem végez hálózati vizsgálatot és nem küld csomagot. A Python a böngészőbe töltött értelmezőben fut; a hálózati és folyamatkezelő hívásokat a műhely elutasítja. Ha az értelmező nem töltődik be, a program nem fut le. A jelszómező tartalma nem hagyja el a böngészőt.

## Ablakok

Az ablak a címsoránál fogva húzható. A szélei és a jobb alsó fogantyú méretezi. Dupla kattintás a címsorra, vagy a középső gomb, teljes méretre nyitja. A tálcán az ablak gombja előtérbe hozza vagy lekicsinyíti.

## Következő fejlesztési ötletek

- A zárt termek feladatai: Forgotten Server, Corporate Secrets, Underground Base, Network Outpost, Digital Vault, Ghost Protocol, Secret Research Facility
- Interaktív Linux-parancsleckék a meglévő szimulált terminálban
- Valódi Python futtatás külön, korlátozott helyi sandboxban
- Helyi, szándékosan sérülékeny oktatólaborhoz kapcsolódó opcionális modul
