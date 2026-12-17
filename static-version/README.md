# 🎄 ASCII Christmas Tree — Static Version

Video tar moto pixel / ASCII style Christmas website er static version.
**Kono Python, kono server lagbe na** — jekono hosting e upload korlei cholbe.

## File gula

```
christmas-pixel-static/
├── index.html        ← main page
└── static/
    ├── style.css     ← terminal style design
    └── script.js     ← ASCII tree engine + sob animation
```

## Upload korar upay

### Netlify (free, shobcheye shohoj)
1. https://app.netlify.com/drop e jao
2. ZIP file ta (ba unzip kora folder ta) drag kore chere dao
3. Bas — live link peye jaba!

### GitHub Pages (free)
1. GitHub e notun repository baniye file gula upload koro
2. Settings → Pages → Branch: `main` → Save
3. Kichu khon por `username.github.io/repo-name` e live hobe

### Normal hosting / cPanel (public_html)
1. ZIP unzip koro
2. Folder er **vitorer** file gula (`index.html` + `static` folder)
   `public_html` te upload koro
3. Domain khullei website dekhabe

### Nijer computer e test
`index.html` file ta double-click kore browser e kholo — bas.
(Chaile `python -m http.server` diyeo chalate paro, kintu lagbe na.)

## Static version e ja ja ache

- 🌲 Ghurnayman 3D ASCII tree, golden garland, 105 light, glowing star
- 🎅 Pixel Santa, gift drop, gift surprise, snow storm, jingle bells
- ⭐ Wish wall — wish browser ei save thake (localStorage),
  tai prottek visitor nijer wish dekhbe, onner ta na

> Wish sobar jonno ek sathe save rakhte chaile Python version ta
> lagbe (christmas-pixel-website.zip) — seta Python hosting e chalate hoy.

Merry Christmas! 🎄
