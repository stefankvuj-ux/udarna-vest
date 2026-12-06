let igraci = JSON.parse(localStorage.getItem("udarna-vest-igraci")) || [];

let bodoviUrednika = Number(localStorage.getItem("udarna-vest-urednik")) || 0;

let odigrani = JSON.parse(localStorage.getItem("udarna-vest-odigrani")) || [];

function pomeri(tekst, korak) {
    let rezultat = "";
    for (const znak of tekst) {
        rezultat += String.fromCodePoint(znak.codePointAt(0) + korak);
    }
    return rezultat;
}

const NASLOVI = [];
for (const red of pomeri(SIFROVANI_NASLOVI, -1).split("\n")) {
    const delovi = red.split("|");
    if (delovi.length < 5) {
        continue;
    }
    NASLOVI.push({
        naslov: delovi[0].trim(),
        istina: delovi[1].trim(),
        mamac: delovi[2].trim(),
        izvor: delovi[3].trim(),
        kljucne: delovi[4].split(",")
    });
}

let ucesnici = [];
let naRedu = 0;
let trenutni = null;
let lazi = [];
let ponude = [];
let glasovi = [];
let faza = "pisanje";

function prikaziEkran(id) {
    for (const ekran of document.querySelectorAll("section")) {
        ekran.hidden = true;
    }
    document.getElementById(id).hidden = false;
}

document.getElementById("nova-igra").addEventListener("click", function () {
    prikaziEkran("igraci");
});

document.getElementById("nazad").addEventListener("click", function () {
    prikaziEkran("pocetni");
});

function sacuvaj () {
    localStorage.setItem("udarna-vest-igraci", JSON.stringify(igraci));
    localStorage.setItem("udarna-vest-urednik", bodoviUrednika);
    localStorage.setItem("udarna-vest-odigrani", JSON.stringify(odigrani));
}

function prikaziIgrace() {
    const lista = document.getElementById("lista-igraca");
    lista.innerHTML = "";
    const poredak = igraci.slice();
    poredak.push({ ime: "Urednik", bodovi: bodoviUrednika, urednik: true });
    poredak.sort(function (a, b) {
        return b.bodovi - a.bodovi;
    });
    for (const igrac of poredak) {
        const red = document.createElement("li");
        const ime = document.createElement("span");
        const bodovi = document.createElement("span");
        ime.textContent = igrac.ime;
        bodovi.textContent = igrac.bodovi;
        if (igrac.urednik) {
            red.classList.add("urednik");
            red.append(ime, bodovi);
            lista.appendChild(red);
            continue;
        }
        const dugme = document.createElement("button");
        dugme.className = "malo-dugme";
        dugme.textContent = igrac.zamrznut ? "Odmrznite" : "Zamrznite";
        dugme.addEventListener("click", function (dogadjaj) {
            dogadjaj.stopPropagation();
            igrac.zamrznut = !igrac.zamrznut;
            sacuvaj();
            prikaziIgrace();
        });
        if (igrac.zamrznut) {
            red.classList.add("zamrznut");
        }
        red.append(ime, dugme, bodovi);
        red.addEventListener("click", function () {
            if (confirm("Da li " + igrac.ime + " ispada iz igre?")) {
                igraci.splice(igraci.indexOf(igrac), 1);
                sacuvaj();
                prikaziIgrace();
            }
        });
        lista.appendChild(red);
    }
}

const forma = document.getElementById("novi-igrac");

forma.addEventListener("submit", function (dogadjaj) {
    dogadjaj.preventDefault();
    const ime = document.getElementById("ime-igraca").value.trim();
    if (ime === "") {
        return;
    }
    igraci.push({ ime: ime, bodovi: 0 });
    sacuvaj();
    prikaziIgrace();
    forma.reset();
    document.getElementById("ime-igraca").focus();
});

document.getElementById("ponisti-bodove").addEventListener("click", function () {
    if (confirm("Da li želite da poništite bodove svakog igrača?")) {
        for (const igrac of igraci) {
            igrac.bodovi = 0;
        }
        bodoviUrednika = 0;
        sacuvaj();
        prikaziIgrace();
    }
});

prikaziIgrace();

function prikaziNaslov(element) {
    element.innerHTML = trenutni.naslov.replace("___", '<span class="praznina"></span>');
}

function predajTelefon() {
    document.getElementById("ime-na-redu").textContent = ucesnici[naRedu].ime;
    prikaziEkran("predaja");
}

function promesaj(niz) {
    for (let i = niz.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const privremeno = niz[i];
        niz[i] = niz[j];
        niz[j] = privremeno;
    }
}

function prikaziPonude() {
    ponude = lazi.slice();
    ponude.push({ tekst: trenutni.istina, istina: true });
    ponude.push({ tekst: trenutni.mamac, mamac: true });
    promesaj(ponude);

    const delovi = trenutni.naslov.split("___");
    const lista = document.getElementById("lista-ponuda");
    lista.innerHTML = "";
    for (const ponuda of ponude) {
        const red = document.createElement("li");
        const kraj = document.createElement("strong");
        kraj.textContent = zaIspis(ponuda.tekst);
        red.append(delovi[0], kraj, delovi[1]);
        lista.appendChild(red);
    }
    prikaziEkran("ponude");
}

document.getElementById("pocni").addEventListener("click", function () {
    ucesnici = igraci.filter(function (igrac) {
        return !igrac.zamrznut;
    });
    if (ucesnici.length < 2) {
        alert("Potrebna su najmanje dva aktivna igrača.");
        return;
    }
    promesaj(ucesnici);
    let neodigrani = NASLOVI.filter(function (n) {
        return !odigrani.includes(n.naslov);
    });
    if (neodigrani.length === 0) {
        if (!confirm("U ovom trenutku nema više naslova. Da li da krenu ispočetka?")) {
            return;
        }
        odigrani = [];
        neodigrani = NASLOVI.slice();
    }
    trenutni = neodigrani[Math.floor(Math.random() * neodigrani.length)];

    lazi = [];
    glasovi = [];
    faza = "pisanje";
    naRedu = 0;
    prikaziNaslov(document.getElementById("naslov-runde"));
    prikaziEkran("runda");
});

document.getElementById("kreni").addEventListener("click", predajTelefon);

document.getElementById("preuzmi").addEventListener("click", function () {
    if (faza === "glasanje") {
        prikaziGlasanje();
        return;
    }
    prikaziNaslov(document.getElementById("naslov-pisanje"));
    prikaziEkran("pisanje");
    document.getElementById("laz").focus();
});

function zaIspis(tekst) {
    return tekst.trim().toLowerCase().replace(/[\s.!?]+$/, "");
}

function ocisti(tekst) {
    return tekst
        .trim()
        .toLowerCase()
        .replace(/[čć]/g, "c")
        .replace(/ž/g, "z")
        .replace(/š/g, "s")
        .replace(/đ/g, "dj")
        .replace(/[\s.!?]+$/, "");
}

function blizuIstine(tekst) {
    const reci = ocisti(tekst).split(/[^a-z0-9]+/);
    for (const kljucna of trenutni.kljucne || []) {
        const k = ocisti(kljucna);
        for (const rec of reci) {
            if (k.endsWith("*") && rec.startsWith(k.slice(0, -1))) {
                return true;
            }
            if (rec === k) {
                return true;
            }
        }
    }
    return false;
}

const formaLaz = document.getElementById("forma-laz");

formaLaz.addEventListener("submit", function (dogadjaj) {
    dogadjaj.preventDefault();
    const tekst = document.getElementById("laz").value.trim();
    if (tekst === "") {
        return;
    }
    if (ocisti(tekst) === ocisti(trenutni.istina) || blizuIstine(tekst)) {
        alert("Preblizu istini! Smislite drugu laž.");
        return;
    }
    const postoji = lazi.some(function (laz) {
        return ocisti(laz.tekst) === ocisti(tekst);
    });
    if (postoji || ocisti(tekst) === ocisti(trenutni.mamac)) {
        alert("Taj odgovor je već napisan. Smislite nešto drugo.");
        return;
    }
    lazi.push({ autor: ucesnici[naRedu], tekst: tekst });
    formaLaz.reset();
    naRedu++;
    if (naRedu < ucesnici.length) {
        predajTelefon();
    } else {
        prikaziPonude();
    }
});

document.getElementById("kraj-runde").addEventListener("click", function () {
    prikaziEkran("igraci");
});

function prikaziGlasanje() {
    const glasac = ucesnici[naRedu];
    document.getElementById("ime-glasaca").textContent = glasac.ime;
    const mesto = document.getElementById("dugmad-za-glas");
    mesto.innerHTML = "";
    for (const ponuda of ponude) {
        if (ponuda.autor === glasac) {
            continue;
        }
        const dugme = document.createElement("button");
        dugme.className = "ponuda";
        dugme.textContent = zaIspis(ponuda.tekst);
        dugme.addEventListener("click", function () {
            glasovi.push({ glasac: glasac, izbor: ponuda });
            naRedu++;
            if (naRedu < ucesnici.length) {
                predajTelefon();
            } else {
                prikaziOtkrivanje();
            }
        });
        mesto.appendChild(dugme);
    }
    prikaziEkran("glasanje");
}

function bodoviURundi(igrac) {
    let zbir = 0;
    for (const glas of glasovi) {
        if (glas.glasac === igrac && glas.izbor.istina) {
            zbir += 2;
        }
        if (glas.izbor.autor === igrac) {
            zbir += 1;
        }
    }
    return zbir;
}

function prikaziOtkrivanje() {
    const delovi = trenutni.naslov.split("___");
    const pravi = document.createElement("strong");
    pravi.textContent = zaIspis(trenutni.istina);
    document.getElementById("prava-vest").replaceChildren(delovi[0], pravi, delovi[1]);

    const lista = document.getElementById("lista-glasova");
    lista.innerHTML = "";
    for (const ponuda of ponude) {
        let oznaka;
        if (ponuda.istina) {
            oznaka = "Istina";
        } else if (ponuda.mamac) {
            oznaka = "Mamac urednika";
        } else {
            oznaka = "Laž (" + ponuda.autor.ime + ")";
        }

        const izabrali = [];
        for (const glas of glasovi) {
            if (glas.izbor === ponuda) {
                izabrali.push(glas.glasac.ime);
            }
        }

        const red = document.createElement("li");
        const kraj = document.createElement("strong");
        const opis = document.createElement("span");
        const glasaci = document.createElement("span");
        kraj.textContent = zaIspis(ponuda.tekst);
        opis.className = "opis";
        opis.textContent = oznaka;
        glasaci.className = "opis";
        if (izabrali.length > 0) {
            glasaci.textContent = "Glasovi (" + izabrali.join(", ") + ")";
        } else {
            glasaci.textContent = "Bez glasova";
        }
        red.append(kraj, opis, glasaci);
        lista.appendChild(red);
    }
    document.getElementById("izvor-vesti").textContent = "Izvor: " + trenutni.izvor;

    const rezultati = [];
    for (const igrac of ucesnici) {
        const dobio = bodoviURundi(igrac);
        igrac.bodovi += dobio;
        rezultati.push({ ime: igrac.ime, dobio: dobio });
    }
    let urednikDobio = 0;
    for (const glas of glasovi) {
        if (glas.izbor.mamac) {
            urednikDobio++;
        }
    }
    bodoviUrednika += urednikDobio;
    rezultati.push({ ime: "Urednik", dobio: urednikDobio });
    rezultati.sort(function (a, b) {
        return b.dobio - a.dobio;
    });

    const tabela = document.getElementById("bodovi-runde");
    tabela.innerHTML = "";
    for (const rezultat of rezultati) {
        const red = document.createElement("li");
        const ime = document.createElement("span");
        const broj = document.createElement("span");
        ime.textContent = rezultat.ime;
        broj.textContent = "+" + rezultat.dobio;
        red.append(ime, broj);
        tabela.appendChild(red);
    }
    odigrani.push(trenutni.naslov);
    sacuvaj();
    prikaziIgrace();
    prikaziEkran("otkrivanje");
}

document.getElementById("glasaj").addEventListener("click", function () {
    faza = "glasanje";
    naRedu = 0;
    predajTelefon();
});

document.getElementById("datum").textContent = new Date().toLocaleDateString("sr-Latn-RS", {
    day: "numeric",
    month: "long",
    year: "numeric"
});