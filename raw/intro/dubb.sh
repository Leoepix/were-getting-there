#!/bin/bash
# Puts the Dubb Studios clip, with its spoken line, in front of the developer film.
#   raw/intro/dubb.sh clip.mp4 voice.wav film.mp4 out.mp4
# clip: the upright Dubb Studios video (15 s). film: video/intro.mp4 as it was in commit 83e23a61, without the clip.
# The clip stands in the middle over a blurred copy of itself. The line starts at AT seconds, where the clip goes quiet.
# Afterwards copy out.mp4 to video/intro.mp4 and to map/launch-intro-<first 8 of its sha256>.bin, and put that name in js/launch-intro.js.
set -e
AT=${AT:-11.9}; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; MS=$(python3 -c "print(round($AT*1000))"); F=aformat=sample_rates=44100:channel_layouts=stereo
# The sound first, one step at a time: the line at an even level, in its place, and the clip lowered under it.
ffmpeg -v error -i "$2" -af "loudnorm=I=-15:TP=-1.5:LRA=7,$F" "$T/line.wav"
ffmpeg -v error -i "$T/line.wav" -af "adelay=$MS|$MS,apad=whole_dur=15.04,atrim=end=15.04" "$T/say.wav"
ffmpeg -v error -i "$1" -vn -af "$F,volume=7dB,alimiter=limit=0.8:level=0,apad=whole_dur=15.04,atrim=end=15.04" "$T/room.wav"
ffmpeg -v error -i "$T/room.wav" -i "$T/say.wav" -filter_complex "[1:a]asplit[k][s];[0:a][k]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[r];[r][s]amix=2:normalize=0,alimiter=limit=0.9:level=0,afade=t=out:st=14.8:d=0.24" "$T/a.wav"
ffmpeg -v error -i "$3" -vn -af "$F" "$T/b.wav"
ffmpeg -v error -i "$T/a.wav" -i "$T/b.wav" -filter_complex "concat=n=2:v=0:a=1" "$T/all.wav"
if [ -n "$KEEP" ]; then ffmpeg -v error -y -i "$KEEP" -i "$T/all.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart -map_metadata -1 "$4"; exit; fi # KEEP=earlier.mp4: new sound only
ffmpeg -v error -y -i "$1" -i "$3" -i "$T/all.wav" -filter_complex "
[0:v]fps=30,split[a][b];
[a]scale=192:108:force_original_aspect_ratio=increase,crop=192:108,gblur=sigma=7,scale=1920:1080:flags=bicubic,eq=brightness=-0.12[back];
[b]scale=-2:1080:flags=lanczos[clip];
[back][clip]overlay=(W-w)/2:0,fade=t=in:d=0.25,fade=t=out:st=14.65:d=0.35,trim=duration=15.04,setpts=PTS-STARTPTS,setsar=1,format=yuv420p[v0];
[1:v]setsar=1,format=yuv420p[v1];
[v0][v1]concat=n=2:v=1:a=0[v]" -map '[v]' -map 2:a -r 30 -c:v libx264 -preset slow -crf 19 -profile:v high -level 4.0 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -movflags +faststart -map_metadata -1 "$4"
