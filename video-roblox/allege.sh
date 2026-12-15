# Sur le Mac (device_bash) : bash allege.sh <numéro du film> <nom> : récupère un film de Studio, recadré 9:16 et allégé, dans rushes/
f=$(find "$HOME/mnt/tmp-capture-storage" -name "wob-$1.mp4"); o="$HOME/mnt/Videos Roblox/rushes/$2.mp4"
st=$(ffprobe -v error -select_streams v -show_entries stream=index,nb_frames -of csv=p=0 "$f" | sort -t, -k2 -n | tail -1 | cut -d, -f1)
ffmpeg -v error -y -i "$f" -map 0:$st -an -vf "crop=568:1008,scale=-2:${3:-1008}" -c:v libx264 -crf 18 "$o"
echo $2 $(ffprobe -v error -select_streams v -show_entries stream=width,height,nb_frames,duration -of csv=p=0 "$o")
