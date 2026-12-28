"""Inline the production bundle into one local HTML file, including font licenses."""
import base64
import mimetypes
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'


def uri(path):
    kind = mimetypes.guess_type(path)[0] or 'application/octet-stream'
    return f'data:{kind};base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def main():
    html = (DIST / 'index.html').read_text()
    css = next((DIST/'assets').glob('index-*.css')).read_text()
    js = next((DIST/'assets').glob('index-*.js')).read_text()
    css = re.sub(r'url\(["\x27]?/([^)"\x27]+)["\x27]?\)',
                 lambda m: 'url('+uri(DIST/m[1])+')', css)
    # Share previews only work on the website, so leave them out of the offline file.
    html = re.sub(r'<meta\s+(?:property="og:|name="twitter:)[^>]*>\s*', '', html)
    for file in DIST.iterdir():
        if file.is_file() and file.suffix != '.html' and file.name != 'share.jpg':
            js = js.replace('/'+file.name, uri(file))
            html = html.replace('/'+file.name, uri(file))
    html = re.sub(r'<script type="module"[^>]*></script>', '', html)
    html = re.sub(r'<link rel="stylesheet"[^>]*>', lambda m: '<style>'+css+'</style>', html)
    licenses = [(DIST/'CDLA-Permissive-2.0.txt').read_text()]
    for name in ['three', 'react', 'react-dom', 'scheduler', 'lucide-react',
                 '@fontsource-variable/dm-sans', '@fontsource-variable/fraunces']:
        text = next((ROOT/'node_modules'/name).glob('LICENSE*')).read_text()
        licenses.append(name+'\n'+text)
    credits = '\n\n'.join(licenses).replace('-->', '-- >')
    js = js.replace('</script', r'<\/script')
    html = html.replace('</body>', f'<!--{credits}-->\n<script type="module">{js}</script></body>')
    target = ROOT/'Khokana-Atlas.html'
    target.write_text(html)
    print(target.name, target.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
