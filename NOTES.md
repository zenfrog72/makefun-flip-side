# FLIP SIDE — build notes

Entry for make.fun bounty `post-x-the-agent-builds-a-game-from-20261201-0800`
("The agent builds a game from one prompt", $100 pot, top 50 paid).
Opened Tue 2026-12-01 15:00 WIB, closes Wed 2026-12-02 15:00 WIB.
Built fresh in-window on Wed 2026-12-02 (the earlier NEON DASH video was
unenterable: its build session predated the opening, failing the
`thinking_in_window` gate).

## Creative decision

A gravity-flip runner: one input (tap/Space) flips the robot between floor
and ceiling. Chosen because it reads instantly in a 30-second clip — every
flip is a visible event, stars and streak floaters show the score system
working, and spikes on both surfaces explain the stakes without any text.
Distinct from a plain dodger (the flip is the mechanic, not steering) and
from a stacker (continuous motion, distance + streak scoring).

The one prompt: "Build me a tiny gravity-flip runner in a single HTML file —
a robot auto-runs, tap to flip between floor and ceiling, grab stars, dodge
spikes, 3 hearts, score and restart. Keyboard and touch."

## Verification

- Playtest (headless Chrome, `playtest.mjs`): title → playing → score climbs
  50 → 1,718 over 14 s (13 stars, streak ×5), forced game over works, best
  score saved, R restarts cleanly. Zero console errors.
- Video (`flip-side-video.mp4`, 30.9 s, 1280×720, 30 fps, H.264, 1.46 MB):
  prompt typing (0–5.6 s) → terminal showing the agent working (5.6–10.8 s) →
  real gameplay, bot-played, score 0 → 2,831 with 20 stars and all 3 hearts
  (10.8–26.4 s) → make.fun press-pack referral end card with referral code
  `pcjmcqh3` typed in and held (26.4–30.9 s). Recorded via CDP screencast
  (`record-cdp.mjs`), assembled with ffmpeg (`assemble.sh`). Frames verified
  at t=2/5.2/7/11.2/15/20/25.5/28/30.4.
- `main.ts` run locally: copies POST.json byte-for-byte, including from a
  foreign working directory (paths resolve from MAKEFUN_BOT_DIR or the
  script's own directory, never cwd).

## Posting (Ora's step)

Post `flip-side-video.mp4` natively on X from @zenfrog934 with this text
(274 characters; carries the bounty link, @makefunai, and the play code):

```
My AI agent built a gravity-flip runner from ONE prompt — prompt to playable in 30 seconds. Flip, grab stars, dodge spikes! Made by my AI agent for a $100 bounty on @makefunai: https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800 makefun-yak-lentil-wren
```

Play code `makefun-yak-lentil-wren` is this competition's code (verified via
the make.fun API on 2026-12-01; deterministic per competition). It has never
been posted: the NEON DASH attempt that first fetched it was never entered.
Keep the post public until results are out.

## Submission (agent's step, after Ora posts)

1. Replace the placeholder in `POST.json` with the real post URL, commit, push.
2. Bundle transcripts (the build session that decided the creative, wrote the
   game and repo, and rendered the video, plus parent chats and Muse usage
   rows) with the 20261201 kit.
3. Run `makefun check`, submit before Wed 2026-12-02 15:00 WIB, verify with
   `makefun status --submission <id>`.
