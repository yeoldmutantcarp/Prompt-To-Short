from PIL import Image
from pathlib import Path

icon_path = Path("assets/icon.ico")
with Image.open(icon_path) as source:
    artwork = source.convert("RGBA").resize((256, 256), Image.Resampling.LANCZOS)
    artwork.save(
        icon_path,
        format="ICO",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )
print("Prepared multi-resolution 256px Windows app icon.")
