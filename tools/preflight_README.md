# tools/preflight.py: check an artifact draft against the GitHub copy before publishing

The GitHub copy of Chaos Coast is a three-way merge of each artifact version into `index.html`
(`git merge-file -p index.html <previous artifact> <new artifact>`). This tool does that merge on temp copies and tells you,
before you publish, whether your draft collides with GitHub-only code. The contract behind it: `docs/GITHUB_ONLY.md`.

## Run it (artifact session)

```
# once: get the current GitHub main (read-only use; do not push)
git clone -q https://github.com/mehb4903-jpg/driftless-drive /tmp/dd || git -C /tmp/dd pull -q
# each draft: draft = the file you will publish; base = the artifact version main LAST MERGED (see tools/last_merged_base.txt:
# file name, label, sha256 of its body; normally the version you published last). The tool warns when the base does not match.
python3 /tmp/dd/tools/preflight.py /path/to/draft.html /path/to/previous.html
```

Without a clone: `curl -sL https://raw.githubusercontent.com/mehb4903-jpg/driftless-drive/main/tools/preflight.py` will not
work alone; it needs `index.html` and `tools/github_only_markers.json` from the same commit, so clone.

Options: `--base FILE` (same as the 2nd argument), `--base-dir DIR` (where to look for the file named in
`tools/last_merged_base.txt` when no base is given), `--ours FILE` (another GitHub index.html), `--out DIR` (keep the merge
results: `merged_conflicts.html`, `merged_ours.html`, `merged_theirs.html`), `--allow-conflicts` (conflict hunks only warn; by default every conflict hunk is HARD), `--run` (also runs `tests/compat/run_all.sh --quick` on the
merged file; needs node, playwright and a local three.min.js, see `tests/compat/run_all.sh`).

Raw files saved by the Artifact tool and plain source files both work: the Artifact wrapper line is stripped from both sides.

## What it checks

| check | severity |
|---|---|
| conflict hunks: line numbers in the merged file, nearest function/const/CSS rule, GitHub-only markers inside | HARD (WARN with `--allow-conflicts`) |
| every marker in `tools/github_only_markers.json` present in the merged result | HARD if lost; WARN if only inside a conflict hunk |
| every line GitHub tagged `GitHub-only` comes through verbatim | HARD |
| 'Rampage' (old name) in the merged result | WARN when it comes only from the draft (GitHub overrides name strings) |
| `dd-*` storage keys in the draft not in the save-key table | WARN: classify them (docs, section 3) |
| room methods the draft calls (`NET.room.x(`, `room.x(`, `CAS.rm.x(`) that the PeerJS shim lacks | HARD |
| top-level presence keys > 64, presence without `bl:` | HARD |
| new `z-index` values | WARN (eyeball the z-index map) |
| `node --check` of every inline script of the draft and of the merged result | HARD |
| `--run`: browser smoke tests | HARD on failure |

Exit code 0 = OK, 1 = at least one HARD problem, 2 = usage error. If the draft is exactly the version `main` already merged
(named in `tools/last_merged_base.txt`), its conflicts are reported as warnings: they were resolved by hand on main.

## What it cannot catch
- Behaviour: a change that merges cleanly but breaks a GitHub-only feature at run time (e.g. a new full-screen opaque element
  over the TV hole, a new code path that bypasses `NET.now()`, a money key that is synced) is only caught by the browser tests
  (`--run`, or `tests/compat/run_all.sh` full mode) or by review against the contract.
- Semantic conflicts between features that live on different lines.
- The `db` / `user` emulation is only checked for "new capability used", not per call.
- A clean merge that renames or removes something a GitHub-only line REFERENCES (e.g. `ATK_HP`, `LB.mine`, `TVP`) passes the
  static checks unless the name is a marker; only `--run` or the full `tests/compat/run_all.sh` catch it at run time.
- The markers list is hand-maintained: GitHub-only code added later must be tagged `GitHub-only` or added to the JSON.

## For the GitHub merge side
After merging artifact version X into main, rewrite `tools/last_merged_base.txt` (line 1: raw file name; `label ...`;
`sha256 <hex>` of the body with the Artifact wrapper stripped, i.e. `preflight.body()`: NOT `sha256sum` of the raw file, which
never matches). Generate the file with:
`python3 tools/preflight.py <raw new version> --print-base-line "VNNN (what it adds), merged into main" > tools/last_merged_base.txt`
then re-run `python3 tools/preflight.py <raw new version> <same raw file>`: it must say `RESULT: OK`. Tag new GitHub-only
lines with a `GitHub-only` comment (or add a marker) so the next preflight protects them.
