#!/bin/zsh
# Renders the landing page's loop and packs it for the web. usage: ./pack.sh phone hd 4k
# Needs a Mac with Apple silicon, the Xcode command line tools, and an ffmpeg with libx265 and libsvtav1.
# One job at a time, at low priority. Each takes 5 to 10 minutes on an M4.
cd ${0:a:h} && set -o pipefail
OUT=${OUT:-../../frontend/public/hero}; FF=${FFMPEG:-ffmpeg}
[ render -nt render.swift ] || swiftc -O render.swift -o render || exit 1

wide() { nice -n 12 ./render combined raw 3840 2160 30 20 }
tall() { ZOOM=0.6 GAIN=1.7 LIFT=0.14 nice -n 12 ./render combined raw 1080 2340 30 20 }
yuv="out_color_matrix=bt709:out_range=tv,format=yuv420p10le,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv"
# pack <frame size> <scale filter> <name> <HEVC quality> <AV1 quality> <AV1 preset> <grain>
pack() {
  nice -n 12 $FF -hide_banner -loglevel error -nostats -y -f rawvideo -pix_fmt x2rgb10le -s $1 -r 30 -i - \
    -filter_complex "[0]scale=$2$yuv,split[a][b]" \
    -map "[a]" -an -c:v libx265 -preset medium -crf $4 -x265-params keyint=300:aq-mode=3:log-level=error -tag:v hvc1 -movflags +faststart $OUT/$3.hevc.mp4 \
    -map "[b]" -an -c:v libsvtav1 -preset $6 -crf $5 -g 300 -svtav1-params tune=0:lp=4:film-grain=$7:film-grain-denoise=1 -movflags +faststart $OUT/$3.av1.mp4
}
for job in $@; do case $job in
  phone) tall | pack 1080x2340 "" still-phone 30 44 5 20 ;;
  hd) wide | pack 3840x2160 "1920:1080:flags=lanczos:" still-1080 29 42 5 14 ;;
  4k) wide | pack 3840x2160 "" still-2160 30 46 6 20 ;;
  *) echo "I don't know \"$job\". Use phone, hd or 4k."; exit 2 ;;
esac && echo "$job done" || { echo "$job failed"; exit 1 }; done
