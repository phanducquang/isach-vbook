from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parent
with ZipFile(root/'plugin.zip','w',ZIP_DEFLATED) as z:
    for p in [root/'plugin.json',root/'icon.png',*sorted((root/'src').glob('*.js'))]:
        z.write(p,p.relative_to(root))
