#!/usr/bin/env python3
"""Make the Chromebook file fully self-contained: put three.js and PeerJS inside the page, so it still runs when a school network
blocks the CDNs (cdnjs, jsdelivr). Fonts fall back to system fonts if fonts.googleapis.com is blocked, and multiplayer still needs the
PeerJS signalling server (0.peerjs.com) and WebRTC to be reachable.

usage: inline_libs.py <chromebook.html in> <three.min.js> <peerjs.min.js> <out>
"""
import sys

src, three, peer, dst = sys.argv[1:5]
s = open(src, encoding='utf-8').read()
tag = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
if s.count(tag) != 1:
    sys.exit('inline_libs: the three.js script tag was not found exactly once; the game page changed, update this script.')


def js(path):
    t = open(path, encoding='utf-8').read()
    return t.replace('</script', '<\\/script')


# three.js first, then PeerJS (it defines window.Peer, so the game's own loader finds it and never touches the network)
s = s.replace(tag, '<script>/* three.js r128 (MIT), inlined for the offline Chromebook file */\n' + js(three) + '\n</script>\n'
              '<script>/* PeerJS 1.5.4 (MIT), inlined for the offline Chromebook file */\n' + js(peer) + '\n</script>')
open(dst, 'w', encoding='utf-8').write(s)
print('wrote', dst, len(s), 'bytes')
