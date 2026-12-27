// Written by build.mjs from tokens.json. Don't edit it by hand.
export const themes = {
  "day": {
    "ground": "#edf1ed",
    "surface": "#ffffff",
    "sunk": "#e3e9e4",
    "rule": "#cfd8d1",
    "edge": "#7b897f",
    "ink": "#121a15",
    "mute": "#526058",
    "green": "#00663a",
    "green-deep": "#00482a",
    "green-soft": "#dcece2",
    "on-green": "#ffffff",
    "late-soft": "#fff2c7",
    "late-ink": "#6e4b00",
    "bad": "#c3231a",
    "bad-soft": "#fce4e1",
    "bad-ink": "#a81a12",
    "on-bad": "#ffffff",
    "bar": "#00482a",
    "road": "#29322c",
    "map-water": "#cadde3",
    "map-wood": "#dbe8db",
    "map-street": "#ffffff",
    "map-main": "#a9b9ae",
    "chart-on-time": "#00663a",
    "chart-late": "#e0a800",
    "plate": "#00663a",
    "plate-deep": "#00482a",
    "line": "#f2c012",
    "late": "#ffcf33",
    "on-late": "#121a15",
    "count": "#c3231a",
    "truck": "#ffffff",
    "truck-late": "#ffcf33",
    "truck-issue": "#ff6a5c"
  },
  "night": {
    "ground": "#0d1210",
    "surface": "#171e1a",
    "sunk": "#222b26",
    "rule": "#333f38",
    "edge": "#78887e",
    "ink": "#ebf1ec",
    "mute": "#a3b2a8",
    "green": "#4fc98a",
    "green-deep": "#8be0b3",
    "green-soft": "#17382a",
    "on-green": "#06170e",
    "late-soft": "#3a2f0a",
    "late-ink": "#ffda66",
    "bad": "#ff7d6e",
    "bad-soft": "#41201c",
    "bad-ink": "#ff9c90",
    "on-bad": "#171e1a",
    "bar": "#062a1a",
    "road": "#050807",
    "map-water": "#1b2f37",
    "map-wood": "#13231b",
    "map-street": "#35423b",
    "map-main": "#4d5e54",
    "chart-on-time": "#188a55",
    "chart-late": "#c99400",
    "plate": "#00663a",
    "plate-deep": "#00482a",
    "line": "#f2c012",
    "late": "#ffcf33",
    "on-late": "#121a15",
    "count": "#c3231a",
    "truck": "#ffffff",
    "truck-late": "#ffcf33",
    "truck-issue": "#ff6a5c"
  }
};
export const status = {
  "pending": {
    "text": "ink",
    "border": "edge",
    "dashed": true
  },
  "assigned": {
    "text": "ink",
    "border": "edge"
  },
  "in_transit": {
    "background": "green",
    "text": "on-green"
  },
  "delayed": {
    "background": "late",
    "text": "on-late"
  },
  "issue": {
    "background": "bad",
    "text": "on-bad"
  },
  "arrived": {
    "text": "green",
    "border": "green"
  },
  "delivered": {
    "background": "green-soft",
    "text": "green-deep"
  },
  "cancelled": {
    "background": "sunk",
    "text": "mute",
    "struck": true
  }
};
export const radius = {
  "small": 5,
  "control": 6,
  "panel": 10,
  "sign": 14
};
export const font = {
  "body": "Barlow",
  "heading": "Barlow Condensed",
  "ethiopic": "Noto Sans Ethiopic"
};
