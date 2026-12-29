"""Export the optional regional ride as a single local HTML file after npm run build."""

import re
import sys
from pathlib import Path
from standalone import ROOT, DIST, uri


def export(output):
    page = (DIST / "ride/index.html").read_text()
    assets = DIST / "ride/assets"
    css = next(assets.glob("index-*.css")).read_text()
    js = next(assets.glob("index-*.js")).read_text()
    css = re.sub(
        r'url\(["\x27]?/([^)"\x27]+)["\x27]?\)',
        lambda m: "url(" + uri(DIST / m[1]) + ")",
        css,
    )
    for asset in ["height.json", "roads/region.json", "residents.glb"]:
        assert "/" + asset in js
        js = js.replace("/" + asset, uri(DIST / asset))
    js = js.replace('href="/"', 'href="https://www.khokana.live/"')
    page = page.replace("/pagoda.svg", uri(DIST / "pagoda.svg"))
    page = re.sub('<script type="module"[^>]*></script>', "", page)
    page = re.sub(
        '<link rel="stylesheet"[^>]*>', lambda m: "<style>" + css + "</style>", page
    )
    notices = [
        "Regional geography © OpenStreetMap contributors, ODbL 1.0. Terrain from AWS Terrain Tiles."
    ]
    for dep in [
        "three",
        "@fontsource-variable/dm-sans",
        "@fontsource-variable/fraunces",
    ]:
        notices.append(next((ROOT / "node_modules" / dep).glob("LICENSE*")).read_text())
    credits = "\n".join(notices).replace("-->", "-- >")
    js = js.replace("</script", r"<\/script")
    output.write_text(
        page.replace(
            "</body>", f'<!--{credits}--><script type="module">{js}</script></body>'
        )
    )


if __name__ == "__main__":
    export(Path(sys.argv[1]))
