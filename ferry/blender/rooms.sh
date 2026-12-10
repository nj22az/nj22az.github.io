#!/bin/bash
# The engine room and its control room for the page, on their own (data/rooms.bin.gz), for as long as her own file
# (data/ferry.bin.gz, made with her maker's key by make.sh) was built before them. The page draws this file into her
# machinery spaces and leaves it alone once her own file has the control room in it (app.js, addRooms).
#
#   ferry/blender/rooms.sh [part file]
#
# It needs no key: the file carries the visible notice and the maker's name, not the invisible mark (the owner chose
# this, 10 December 2026: "Publish the rooms unmarked").
set -e
cd "$(dirname "$0")/../.."
PART=${1:-/tmp/rooms.npz}
rm -f "$PART"
blender -b -P ferry/blender/build.py -- --only ecr,er_machinery --part "$PART" | grep -E "triangles|wrote|Error|Traceback" || true
test -f "$PART"
python3 ferry/blender/assemble.py --part "$PART" --out ferry/data/rooms.bin.gz --unmarked
