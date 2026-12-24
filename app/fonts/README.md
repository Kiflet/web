Barlow and Barlow Condensed (Copyright 2017 The Barlow Project Authors) and
Noto Sans Ethiopic (Copyright 2022 The Noto Project Authors), all under the SIL
Open Font License 1.1 (https://openfontlicense.org), from Fontsource 5.3.1.
Barlow is its Latin subset. Noto Sans Ethiopic holds U+1200–137F, weights 400
to 600:

    fonttools varLib.instancer noto-sans-ethiopic-ethiopic-wght-normal.woff2 wght=400:600 -o cut.ttf
    pyftsubset cut.ttf --unicodes=U+1200-137F --layout-features='*' --flavor=woff2
