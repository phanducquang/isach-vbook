from pathlib import Path
from zipfile import ZipFile, ZIP_STORED
import argparse
import json
import shutil

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument("extension", choices=["isach", "sachhayonline"])
args = parser.parse_args()
folder = root / args.extension
manifest = folder / "plugin.json"
version = json.loads(manifest.read_text(encoding="utf-8"))["metadata"]["version"]
with ZipFile(folder / "plugin.zip", "w", ZIP_STORED) as archive:
    for p in [manifest, folder / "icon.png", *sorted((folder / "src").glob("*.js"))]:
        archive.write(p, p.relative_to(folder))
shutil.copyfile(folder / "plugin.zip", folder / f"plugin-v{version}.zip")
print(f"Built {args.extension} v{version}")
