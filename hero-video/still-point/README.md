# The landing page's star field

One star stands still and the sky turns around it, as in the logo. The page plays it as a video. It isn't live 3D, so it holds 300 million grains a frame in 4K and doesn't react to the mouse.

| File | What it does |
|---|---|
| `render.swift` | Draws the grains on the Mac's graphics chip and adds up their light |
| `scenes.metal` | The look. Where each grain goes, how the lamp falls, and how a frame is developed |
| `pack.sh` | Renders the loop and writes the web files into `frontend/public/hero` |

## Three scenes

| Scene | What it is |
|---|---|
| `combined` | The one on the landing page. The star trails, in the grain and light of the two waves |
| `star-trails` | "Still point", the first of its two parents |
| `currents` | "Two currents", the second |

## Commands

```sh
swiftc -O render.swift -o render
./render combined still 3840 2160 0 frame.png    # one frame, a third of a second
./pack.sh phone hd 4k                            # every file on the page
```

The two parents as 30 second, 4K, 60 fps videos:

```sh
./render star-trails raw 3840 2160 60 30 | ffmpeg -f rawvideo -pix_fmt x2rgb10le -s 3840x2160 -r 60 -i - \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=p010le" -c:v hevc_videotoolbox -profile:v main10 -b:v 75M -tag:v hvc1 still-point.mp4
```

## Good to know

- Every loop closes without a seam, because each star and grain is born, travels and fades inside it. A longer loop keeps the same speed.
- Phones get a picture of their own. The camera steps back (`ZOOM`), the lamp is brighter (`GAIN`), and the star sits higher (`LIFT`), so the headline has room.
- The sky is calmer behind the headline (`quiet` in `scenes.metal`). If the text moves, move that too, and measure the contrast again.
- AV1 stores the grain as a recipe instead of pixels. That's why 4K fits in a few megabytes.
