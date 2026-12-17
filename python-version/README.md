# 🎄 christmas_tree.py — ASCII / Pixel Christmas Website

Video tar moto style e banano: hajar hajar chhoto monospace character
(`* # % X W`) diye toiri 3D Christmas tree, jeta aste aste ghure,
golden garland spiral jole, 105 ta rongin light twinkle kore, niche
ASCII gift box, upore glowing star, snow pore — ar niche VS Code style
ure jay, click korle gift fele dey!

**Kono library install lagbe na** — shudhu Python thaklei cholbe.

## Dui vabe chalano jay

### 1. Website hishebe
```
python app.py
```
Browser e kholo: **http://localhost:8000**

### 2. Terminal ei ASCII tree (video tar moto)
```
python christmas_tree.py
```
Terminal er vitorei ghurnayman ASCII tree dekhabe. Bondho korte `Ctrl + C`.
Chaile: `python christmas_tree.py --points 12000` diye aro ghono tree.

## Website e ja ja ache

- 🌲 3D ASCII point-cloud tree — prothome niche theke boro hoy (grow animation)
- ✨ Golden garland spiral (5 turn), 105 ta twinkling light, glowing star
- 🎅 Pixel Santa sleigh + reindeer niye ure jay, click korle gift fele
- 🎁 Niche ASCII gift box — click korle surprise khule (Python API)
- 🖱️ Tree drag kore nije ghurao, ↻ Regrow, ❚❚ Pause
- 🔔 Jingle Bells music, ❄️ Snow Storm
- ⏰ Christmas countdown ar ⭐ Make a Wish wall (Python diye save hoy)

## File gula

```
christmas-pixel-website/
├── app.py              ← Python web server (main)
├── christmas_tree.py   ← terminal ASCII tree (standalone)
├── wsgi.py             ← PythonAnywhere er jonno
├── passenger_wsgi.py   ← cPanel Python App er jonno
├── Procfile            ← Render / Railway er jonno
├── requirements.txt    ← khali (kicchu install lagbe na)
├── data/wishes.json    ← wish gula ekhane save hoy
├── templates/home.jinja
└── static/
    ├── style.css       ← terminal / VS Code style design
    └── script.js       ← ASCII tree engine (canvas)
```

## Hosting e live kora

- **Render / Railway:** GitHub e upload, start command `python app.py`
- **PythonAnywhere:** folder upload kore WSGI file e
  `from wsgi import application` (path ta nijer username diye bodle nio)
- **cPanel:** Setup Python App, startup file `passenger_wsgi.py`,
  entry point `application`

> ⚠️ Normal `public_html` te file fele dile Python cholbe na —
> Python support wala hosting lagbe.

Merry Christmas! 🎄
