# 🎨 Portfolio Maker

Build, customize, and download your professional portfolio — all from a single folder with **zero external dependencies**.

![Preview](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![Preview](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![Preview](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Preview](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)

---

## ✨ Features

- **Beautiful Form Builder** — Fill in your personal info, skills, projects, experience, and education through a clean, responsive form
- **Drag & Drop Photo Upload** — Your profile photo is embedded directly into the portfolio (base64), so it works 100% offline
- **Dynamic Sections** — Add or remove unlimited skills tags, project cards, experience entries, and education entries on the fly
- **Theme & Color Picker** — Choose between Light, Dark, or Ocean themes, plus pick any custom accent color with preset swatches
- **Single File Download** — Generates a polished, self-contained `portfolio.html` file that opens instantly in any browser — no server needed
- **Mobile-Responsive** — Both the builder and the generated portfolio look great on all screen sizes
- **Zero Dependencies** — Runs entirely with Python's standard library + vanilla HTML/CSS/JS

---

## 📁 Folder Structure

```
portfolio_maker/
├── main.py                 # Python HTTP server (starts local web app)
└── public/
    ├── index.html          # Portfolio builder UI (the form page)
    ├── style.css           # Modern, clean styling for the builder
    └── app.js              # All logic: dynamic fields, generation, download
```

---

## 🚀 Quick Start

### Prerequisites

You need **Python 3.6+** installed on your system. That's it! No `pip install`, no `npm install`, nothing else.

### Run It

1. Open a terminal and navigate to the `portfolio_maker/` folder:

   ```bash
   cd portfolio_maker
   ```

2. Start the server:

   ```bash
   python main.py
   ```

   Or specify a custom port if port 8000 is already in use:

   ```bash
   python main.py 9000
   ```

3. A window will automatically open in your default browser at `http://127.0.0.1:8000` showing the **Portfolio Builder**.

4. Fill in your details, choose a theme and color, then click **"Make Portfolio — Download Now!"**

5. The resulting `your-name-portfolio.html` file downloads automatically. Open it anytime — even offline!

---

## 📖 What Each File Does

| File | Purpose |
|------|---------|
| `main.py` | Starts a local HTTP server using Python's `http.server`. Serves files from the `public/` folder. Auto-opens the builder in your browser. |
| `public/index.html` | The portfolio builder form page with sections for personal info, links, skills, projects, experience, education, and theme selection. |
| `public/style.css` | Modern CSS using custom properties, grid/flexbox layouts, animations, and responsive breakpoints. |
| `public/app.js` | Handles dynamic skill tags, adding/removing entries, photo upload → base64, theme/color picking, collecting form data, generating a standalone portfolio HTML blob, and triggering the browser download. |

---

## 🎯 How the Generator Works

1. You fill out the form and add/remove dynamic items (skills, projects, etc.)
2. When you click **"Make Portfolio"**, JavaScript collects everything into a data object
3. A complete, styled, responsive `portfolio.html` is generated as an inline template in `app.js`
4. The HTML string becomes a downloadable Blob via `URL.createObjectURL()`
5. The browser prompts a download of `your-name-portfolio.html`

The generated file is **fully self-contained**: all CSS is embedded inline, your photo is base64-encoded into the HTML, and no external resources are required beyond optional Google Fonts (loaded from CDN).

---

## 🛠️ Customization Tips

- **Change the server port:** Pass it as the first argument (`python main.py 3000`)
- **Edit the generated portfolio:** Open any downloaded `*portfolio.html` in a code editor — all CSS is readable and fully customizable
- **Add more social links:** Edit the `socials` array inside the `generatePortfolioHTML()` function in `app.js`
- **Change default colors:** Modify the `--accent` custom property in both `style.css` (builder) and the generated template (app.js generator)

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| Port 8000 already in use | Run `python main.py` followed by an unused port number (e.g., `python main.py 9000`) |
| Browser doesn't open automatically | Manually visit `http://127.0.0.1:8000` in your browser |
| Downloaded portfolio looks plain | The font loads from Google Fonts CDN. If offline, fonts won't load but layout remains intact |
| Photo not visible in downloaded file | Make sure you uploaded before clicking "Make Portfolio". Large photos (>2 MB) are rejected by the uploader |

---

## DEMO-IMAGE
# User Interface
![demo_image1](./Demo/Screenshot_2026-12-29-17-33-21-71.jpg)
# Output
![demo_image2](./Demo/Screenshot_2026-12-29-17-41-03-37_40deb401b9ffe8e1df2f1cc5ba480b12.jpg)

---

## 📄 License
[Lisence](./LICENSE)
This project is provided as-is for personal and educational use. Feel free to modify and distribute freely.

---

**Built with ❤️** — No frameworks, no build tools, just good old HTML, CSS, JS & Python.
