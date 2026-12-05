#!/usr/bin/env python3
"""Build chromebook.html: the GitHub/Android build of the game as one file that runs when opened straight from disk
(Google Drive in the ChromeOS Files app, Downloads, a USB stick) with no local server.

Multiplayer in the GitHub build is PeerJS (a WebSocket to the PeerJS signalling server, then WebRTC between players),
which works from a file:// page, so the file joins the same rooms as GitHub Pages and the Android app.
What has to change for a file:// page:
  - manifest and icon links point at files that are not there: removed
  - the invite link is built from the page address, which would be file:///...: it points at GitHub Pages instead
  - Google sign-in (Firebase) only works on its authorised web address: hidden; Import save / Copy my save move saves
The service worker already registers only on https, the clipboard has a fallback, and the ad code only runs in the app.

usage: build_chromebook.py <path to the GitHub build's index.html> <output chromebook.html> [label]
"""
import sys

PAGES = 'https://mehb4903-jpg.github.io/driftless-drive/'

src, dst = sys.argv[1], sys.argv[2]
label = sys.argv[3] if len(sys.argv) > 3 else ''
s = open(src, encoding='utf-8').read()


def rep(a, b, n=1):
    global s
    c = s.count(a)
    if c != n:
        sys.exit('build_chromebook: expected %d of %r, found %d. The GitHub build changed; update this script.' % (n, a[:70], c))
    s = s.replace(a, b)


rep('<link rel="manifest" href="manifest.webmanifest">\n', '')
rep('<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n', '')
rep('<link rel="icon" type="image/png" href="icons/icon-192.png">\n', '')
rep("const inviteLink = code => location.href.split('#')[0] + '#room=' + code;",
    "const inviteLink = code => (location.protocol === 'file:' ? '" + PAGES + "' : location.href.split('#')[0]) + '#room=' + code;   // Chromebook file: friends open the web version")
rep("if (!btn || !cfg || !cfg.apiKey) return;",
    "if (!btn || !cfg || !cfg.apiKey || location.protocol === 'file:') return;   // Chromebook file: Google sign-in needs the web address; use Import save / Copy my save")
rep('<meta charset="utf-8">\n', '<meta charset="utf-8">\n<!-- Chromebook file build' + (' of ' + label if label else '') + ': open it from the Files app (Google Drive or Downloads). Made by tools/build_chromebook.py -->\n')
open(dst, 'w', encoding='utf-8').write(s)
print('wrote', dst, len(s), 'bytes')
