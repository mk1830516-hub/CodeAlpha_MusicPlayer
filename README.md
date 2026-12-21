# CodeAlpha_MusicPlayer

Music player built with HTML, CSS and JavaScript for the CodeAlpha Frontend Development Internship (Task 4).

## Features
- Play, pause, next and previous controls
- Song title, artist and duration
- Seekable progress bar with current time
- Volume control
- Playlist (click a song to play it)
- Autoplay toggle (plays the next song automatically)
- Keyboard shortcuts: Space = play/pause, Left/Right arrows = previous/next
- Responsive layout, light and dark mode

## Project structure
```
CodeAlpha_MusicPlayer/
  index.html
  style.css
  script.js
  songs/        (your mp3 files)
  README.md
```

## How to run
Open `index.html` in any browser. No installation needed.

## Add your own songs
1. Copy your mp3 files into the `songs/` folder.
2. In `script.js`, edit the `songs` array:
```js
{title: "Song Name", artist: "Artist Name", src: "songs/song-name.mp3"}
```
The demo songs use generated tones, so remove those entries once you add real files.

## Technologies
HTML5 Audio API, CSS3, JavaScript (ES6)

## Extra features (v2)
Shuffle, repeat (off/all/one), favorites (saved in the browser), search, favorites tab, live audio visualizer, playback speed, sleep timer, mute, dark mode, media keys support, and remembered volume/theme/last song.
