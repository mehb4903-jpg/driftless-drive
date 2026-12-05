# Chromebook file build

`python3 build_chromebook.py <GitHub index.html> <output chromebook.html> [label]`

Python 3 standard library only. Makes one HTML file that runs when opened straight from disk (Google Drive in the ChromeOS Files app, Downloads, a USB stick) with no local server. Multiplayer is PeerJS (WebSocket signalling + WebRTC), which works from a `file://` page, so the file joins the same rooms as GitHub Pages and the Android app.

What it changes (each must match exactly once, or the script stops and names the line):

- removes `<link rel="manifest" href="manifest.webmanifest">`, `<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">` and `<link rel="icon" type="image/png" href="icons/icon-192.png">` (the files are not next to a downloaded page);
- `const inviteLink = code => location.href.split('#')[0] + '#room=' + code;`: on `file:` the invite link points at GitHub Pages instead of a local path;
- `if (!btn || !cfg || !cfg.apiKey) return;` (Google sign-in setup): also returns on `file:`, since Firebase sign-in only works on its authorised web address; Import save / Copy my save still move saves;
- adds a comment after `<meta charset="utf-8">` saying what the file is.

It does not touch the service-worker registration (already https-only), the Install button, the ad code (app-only) or native auth.

Test used: two `file://` clients in one room connect over PeerJS, see each other, positions sync, no page errors; the invite link reads `https://mehb4903-jpg.github.io/driftless-drive/#room=...`; the sign-in button is hidden.
