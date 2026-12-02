#!/bin/bash
# Assemble FLIP SIDE video: prompt -> terminal -> gameplay -> press-pack end card.
set -e
cd /home/hatch/workspace/makefun-agent-builds-a-game-20261201
FONT=/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf
CARD=press/makefun-card-16x9-transparent.webm

# 1. Normalise the three screencast segments and concat into base.mp4
ffmpeg -y -v error -i seg-prompt.mp4 -i seg-terminal.mp4 -i seg-game.mp4 \
  -filter_complex "[0:v]fps=30,scale=1280:720,format=yuv420p,settb=AVTB[v0];[1:v]fps=30,scale=1280:720,format=yuv420p,settb=AVTB[v1];[2:v]fps=30,scale=1280:720,format=yuv420p,settb=AVTB[v2];[v0][v1][v2]concat=n=3:v=1:a=0[out]" \
  -map "[out]" -c:v libx264 -crf 20 -preset medium -movflags +faststart base.mp4

# 2a. Last gameplay frame as the blurred, desaturated end-card background
ffmpeg -y -v error -sseof -0.1 -i seg-game.mp4 -frames:v 1 end-bg.png

# 2b. Animated end card (2.5 s): blurred bg + transparent press-pack card + typed referral code
#     Field rests at 1.433 s (press-pack manifest); code types in from 1.55 s, 0.09 s/char.
ffmpeg -y -v error -loop 1 -t 2.5 -i end-bg.png -i "$CARD" \
  -filter_complex "\
[0:v]scale=1280:720,gblur=sigma=28,eq=saturation=0.5[bg];\
[1:v]scale=1280:720,format=rgba[card];\
[bg][card]overlay=0:0,format=yuv420p,\
drawtext=fontfile=$FONT:text='p':fontsize=41:fontcolor=#191419:x=288:y=463:enable='between(t,1.55,1.64)',\
drawtext=fontfile=$FONT:text='pc':fontsize=41:fontcolor=#191419:x=288:y=463:enable='between(t,1.64,1.73)',\
drawtext=fontfile=$FONT:text='pcj':fontsize=41:fontcolor=#191419:x=288:y=463:enable='between(t,1.73,1.82)',\
drawtext=fontfile=$FONT:text='pcjm':fontsize=41:fontcolor=#191419:x=288:y=463:enable='between(t,1.82,1.91)',\
drawtext=fontfile=$FONT:text='pcjmq':fontsize=41:fontcolor=#191419:x=288:y=463:enable='between(t,1.91,2.00)',\
drawtext=fontfile=$FONT:text='pcjmqc':fontsize=41:fontcolor=#191419:x=288:y=463:enable='between(t,2.00,2.09)',\
drawtext=fontfile=$FONT:text='pcjmqch':fontsize=41:fontcolor=#191419:x=288:y=463:enable='between(t,2.09,2.18)',\
drawtext=fontfile=$FONT:text='pcjmcqh3':fontsize=41:fontcolor=#191419:x=288:y=463:enable='gte(t,2.18)'[out]" \
  -map "[out]" -c:v libx264 -crf 20 -preset medium -r 30 end-anim.mp4

# 2c. Hold the final card frame for 2 s so the code stays readable
ffmpeg -y -v error -sseof -0.05 -i end-anim.mp4 -frames:v 1 end-hold.png
ffmpeg -y -v error -loop 1 -t 2 -i end-hold.png -c:v libx264 -crf 20 -preset medium -r 30 -pix_fmt yuv420p end-hold.mp4

# 2d. Full end segment (4.5 s)
ffmpeg -y -v error -i end-anim.mp4 -i end-hold.mp4 \
  -filter_complex "[0:v][1:v]concat=n=2:v=1:a=0[out]" \
  -map "[out]" -c:v libx264 -crf 20 -preset medium end.mp4

# 3. Final video
ffmpeg -y -v error -i base.mp4 -i end.mp4 \
  -filter_complex "[0:v][1:v]concat=n=2:v=1:a=0[out]" \
  -map "[out]" -c:v libx264 -crf 20 -preset medium -movflags +faststart flip-side-video.mp4

ffprobe -v error -show_entries format=duration,size -show_entries stream=width,height,r_frame_rate,codec_name -of default=nw=1 flip-side-video.mp4
ls -la flip-side-video.mp4
