import base64, os, pathlib

ROOT = pathlib.Path(r"C:\Users\LENOVO\Desktop\Documents\Dev\Fun\hackdev")
BRAND = ROOT / "brand"
BRAND.mkdir(exist_ok=True)
font_b64 = base64.b64encode((ROOT / "assets/fonts/Excalifont-Regular.woff2").read_bytes()).decode()

COMMON = """
    @font-face {
      font-family: 'Excalifont';
      src: url(data:font/woff2;base64,__FONT__) format('woff2');
      font-weight: 400;
      font-style: normal;
      font-display: block;
    }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: __W__px; height: __H__px; overflow: hidden; }
    body {
      position: relative;
      background: #011a0f;
      background-image: radial-gradient(120% 90% at 82% 18%, rgba(3, 189, 152, 0.13), transparent 58%),
                        radial-gradient(90% 80% at 8% 100%, rgba(3, 189, 152, 0.07), transparent 60%);
      color: #ffffff;
      font-family: 'Excalifont', 'Segoe Print', cursive, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .frame {
      position: absolute; inset: 26px;
      border: 1px solid rgba(213, 235, 226, 0.2);
      pointer-events: none;
    }
    .frame::before, .frame::after {
      content: ''; position: absolute; width: 14px; height: 14px;
      border: 1px solid #03bd98;
    }
    .frame::before { top: -1px; left: -1px; border-right: 0; border-bottom: 0; }
    .frame::after { bottom: -1px; right: -1px; border-left: 0; border-top: 0; }
    .corner-br, .corner-tl { position: absolute; width: 14px; height: 14px; border: 1px solid #03bd98; }
    .corner-br { right: 25px; top: 25px; border-left: 0; border-bottom: 0; }
    .corner-tl { left: 25px; bottom: 25px; border-right: 0; border-top: 0; }
    .mono {
      font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
      font-size: 15px;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: rgba(213, 235, 226, 0.62);
    }
    .mint { color: #03bd98; }
    .bar { position: absolute; left: 26px; bottom: 26px; width: 44px; height: 2px; background: #03bd98; }
"""

OG = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><style>
__COMMON__
    .card { position: absolute; inset: 76px 84px 70px; display: flex; flex-direction: column; }
    .top { display: flex; justify-content: space-between; align-items: center; }
    .wordmark { display: block; width: 512px; height: auto; margin-top: 44px; }
    h1 { margin-top: 28px; font-size: 54px; font-weight: 400; line-height: 1.06; letter-spacing: -0.01em; }
    .sub { margin-top: 14px; max-width: 760px; color: #d5ebe2; font-size: 22px; line-height: 1.5; }
    .bottom { margin-top: auto; display: flex; justify-content: space-between; align-items: baseline; }
    .bottom .mono { font-size: 17px; color: #d5ebe2; }
    .bottom .url { color: rgba(213, 235, 226, 0.55); }
</style></head>
<body>
  <div class="frame"></div>
  <div class="corner-br"></div>
  <div class="corner-tl"></div>
  <div class="card">
    <div class="top">
      <span class="mono">HackDev / 2027</span>
      <span class="mono">Islamabad, PK</span>
    </div>
    <img class="wordmark" src="../assets/brand/hackdev-wordmark.png" alt="HackDev">
    <h1>One day. One live portfolio.</h1>
    <p class="sub">A free, beginner-friendly web-development hackathon. Learn the basics, then build and deploy your personal site before the day ends.</p>
    <div class="bottom">
      <span class="mono">06 Feb 2027 &middot; 10am&ndash;9pm &middot; Free</span>
      <span class="mono url">hackdev.abdulrahman.im</span>
    </div>
  </div>
  <div class="bar"></div>
</body></html>
"""

BANNER = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><style>
__COMMON__
    .card {
      position: absolute; inset: 57px 0;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      text-align: center;
    }
    .wordmark { display: block; width: 400px; height: auto; }
    h1 { margin-top: 22px; font-size: 40px; font-weight: 400; line-height: 1.1; }
    .meta { margin-top: 14px; display: inline-flex; align-items: center; gap: 14px; }
    .dot { width: 5px; height: 5px; border-radius: 50%; background: #03bd98; }
</style></head>
<body>
  <div class="frame"></div>
  <div class="corner-br"></div>
  <div class="corner-tl"></div>
  <div class="card">
    <img class="wordmark" src="../assets/brand/hackdev-wordmark.png" alt="HackDev">
    <h1>One day. One live portfolio.</h1>
    <div class="meta mono">
      <span>06 Feb 2027</span><span class="dot"></span><span>Islamabad</span><span class="dot"></span><span>Free</span>
    </div>
  </div>
  <div class="bar"></div>
</body></html>
"""

def build(html, w, h):
    return html.replace("__COMMON__", COMMON).replace("__FONT__", font_b64).replace("__W__", str(w)).replace("__H__", str(h))

(BRAND / "og-card.html").write_text(build(OG, 1200, 630), encoding="utf-8")
(BRAND / "social-banner.html").write_text(build(BANNER, 1500, 500), encoding="utf-8")
print("sources written")
