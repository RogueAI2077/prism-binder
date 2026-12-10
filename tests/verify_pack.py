import pathlib
import subprocess
import sys
import tempfile
import unittest
from PIL import Image

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]
PACK_SCRIPT = REPO_ROOT / 'skill/prism-binder/scripts/pack_card.py'


class TestPrismBinder(unittest.TestCase):
    def test_builtin_original_cards_exist_and_have_valid_dimensions(self):
        for slug in ('hyper-dunk-09', 'golden-striker-10', 'captain-nova', 'astral-leviathan', 'kitsune-eclipse', 'solaria-aegis'):
            card_dir = REPO_ROOT / 'assets/cards' / slug
            for name in ('bg.webp', 'character.webp', 'ui.webp', 'structure.webp', 'thumb.webp'):
                p = card_dir / name
                self.assertTrue(p.exists(), f'Missing {p}')
                with Image.open(p) as im:
                    if name == 'thumb.webp':
                        self.assertEqual(im.size, (370, 518))
                    else:
                        self.assertEqual(im.size, (740, 1036))

    def test_pack_card_auto_derives_structure_map(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = pathlib.Path(tmp)
            (tmp_path / 'assets/cards').mkdir(parents=True)
            bg = tmp_path / 'bg.png'
            ch = tmp_path / 'ch.png'
            ui = tmp_path / 'ui.png'
            Image.new('RGBA', (300, 420), (15, 25, 60, 255)).save(bg)
            im_ch = Image.new('RGBA', (300, 420), (0, 0, 0, 0))
            for y in range(100, 260):
                for x in range(80, 220):
                    im_ch.putpixel((x, y), (220, 240, 255, 255))
            im_ch.save(ch)
            Image.new('RGBA', (300, 420), (0, 0, 0, 0)).save(ui)

            res = subprocess.run(
                [
                    sys.executable,
                    str(PACK_SCRIPT),
                    '--slug', 'unit-test-card',
                    '--name-zh', '测试卡',
                    '--name-en', 'Unit Test Card',
                    '--bg', str(bg),
                    '--character', str(ch),
                    '--ui', str(ui),
                    '--repo-root', str(tmp_path),
                ],
                capture_output=True,
                text=True,
            )
            self.assertEqual(res.returncode, 0, res.stderr)
            st = tmp_path / 'assets/cards/unit-test-card/structure.webp'
            self.assertTrue(st.exists())
            with Image.open(st) as im:
                self.assertEqual(im.size, (740, 1036))
                # Ensure Sobel extracted non-zero contour pixels around the rectangle
                extrema = im.split()[3].getextrema()
                self.assertGreater(extrema[1], 100)


if __name__ == '__main__':
    unittest.main()
