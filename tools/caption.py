"""Add an English caption strip to the recorded browser video. No edits to gameplay."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile

# Timestamps refer to the packaged take. Adjust after a fresh recording.
cues = [
    (0, 3.6, "Two players. One keyboard. Sixty seconds of play."),
    (3.6, 7.8, "Walk to lay wire. Link a lamp to your side to score."),
    (7.8, 12.4, "Cross a rival wire to cut its power."),
    (12.4, 17.8, "Blue has WASD. Red has the arrow keys."),
    (17.8, 24.2, "The middle lamp pays double. Watch the feed behind it."),
    (24.2, 29.5, "Disconnected wires go thin. Rejoin them to restore power."),
    (29.5, 33.5, "One cut can turn off several lamps at once."),
    (33.5, 39.5, "Round two. Points carry over, but the board clears."),
    (39.5, 46, "The double lamp moves north. Can Red take it back?"),
    (46, 52.8, "A second path keeps a lamp powered after a cut."),
    (52.8, 59.8, "Same square? Both sides bounce. Find another way in."),
    (59.8, 67.5, "The final double lamp sits behind a wall."),
    (67.5, 74.8, "A lamp must stay connected when each second ends."),
    (74.8, 79.8, "Three rounds decide one match."),
    (79.8, 83.3, "Daily scores stay on the device and can feed a second screen."),
    (83.3, 89.0, "Rematches start at zero. Staff can end a match at any time."),
    (89.0, 96.6, "Solo players can tap a route against a local CPU."),
    (96.6, 110, "Ready for the next two players.")
]
src, dest = map(Path, sys.argv[1:3])
font = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
info = json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json',
        '-show_entries','stream=width,height','-select_streams','v:0',str(src)]))
assert info['streams'][0]=={'width':1024,'height':640}
filters = ['pad=1024:712:0:0:color=0x151c36',
           'drawbox=x=20:y=659:w=167:h=34:c=0xffcb2d:t=fill',
           f"drawtext=fontfile={font}:text='SCRIPTED INPUT':fontsize=17:fontcolor=0x151c36:x=103-text_w/2:y=676-text_h/2"]
for start, end, title in cues:
    filters.append(f"drawtext=fontfile={font}:text='{title}':fontsize=23:fontcolor=0xfff8df:x=210:y=676-text_h/2:enable='gte(t,{start})*lt(t,{end})'")
with tempfile.TemporaryDirectory() as tmp:
    script=Path(tmp)/'captions.filter'
    script.write_text(','.join(filters))
    subprocess.run(['ffmpeg','-v','error','-threads','2','-i',str(src),'-filter_script:v',str(script),
      '-an','-c:v','libx264','-threads','2','-preset','veryfast','-pix_fmt','yuv420p',
      '-crf','17','-movflags','+faststart','-y',str(dest)],check=True)
