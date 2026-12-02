<p align="center"><img src="site/og.png" alt="A wall of 154 team stickers" width="720"></p>
<h1 align="center">Pick a Team</h1>
<p align="center">You are five years old. Pick a team. One of these 154 is the worst pick.</p>

Made for [poidh bounty 1571](https://poidh.xyz/base/bounty/1571). It compares every team in the NFL, NBA, MLB, NHL and MLS since 2000. The Dallas Cowboys are the only one to play that whole time, win more than they lose, and never reach the last four.

## Run it

```sh
python3 -m http.server --directory site
```

## Rebuild the data

Download `games.csv` and the 2000 to 2026 play-by-play files from [nflverse](https://github.com/nflverse/nflverse-data) into `data/` as `pbp_YEAR.parquet`, then:

```sh
pip install pandas pyarrow numpy scikit-learn
python leagues.py && python nba.py && python mls.py && python pick.py
python story.py && python site_data.py
```

## Sources

- NFL: nflverse games, play by play and win chances
- NBA: ESPN standings, late rounds checked against Wikipedia
- MLB: MLB Stats API
- NHL: NHL API
- MLS: ESPN standings, late rounds from Wikipedia

The MIT licence covers the code only. Team logos belong to their owners. Not connected to any team or league.
