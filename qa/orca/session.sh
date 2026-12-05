#!/bin/bash
set -eu
here="$(realpath "$(dirname "$0")")"
D="${EARFORGE_ORCA_PREFIX:?Orca runtime prefix required}"
export PATH="$D/usr/bin:$PATH"
export LD_LIBRARY_PATH="$D/usr/lib/x86_64-linux-gnu:$D/usr/lib/x86_64-linux-gnu/pulseaudio"
export GI_TYPELIB_PATH="$D/usr/lib/x86_64-linux-gnu/girepository-1.0:/usr/lib/x86_64-linux-gnu/girepository-1.0"
export PYTHONPATH="$D/usr/lib/python3/dist-packages:$D/usr/lib/python3.13/dist-packages:$D/usr/lib/python3.13/site-packages"
export XDG_DATA_DIRS="$D/usr/share:/usr/local/share:/usr/share"
export GSETTINGS_SCHEMA_DIR="$D/usr/share/glib-2.0/schemas"
export ESPEAK_DATA_PATH="$D/usr/lib/x86_64-linux-gnu/espeak-ng-data" 
runpath="$(realpath -m "$1")";lang=fr
export ORCA_WORK="$runpath" SRPREFIX="$D/usr" ORCA_LANGUAGE=fr
export FIREFOX_VER="$(sed -n 's/^Version=//p' "$D/usr/lib/firefox-esr/application.ini" | head -1)"
mkdir -p "$runpath"/{run,log,speech,orca,config}
chmod 700 "$runpath/run"
export XDG_RUNTIME_DIR="$runpath/run" XDG_CONFIG_HOME="$runpath/config" GSETTINGS_BACKEND=memory LANG=fr_FR.UTF-8 LC_ALL=fr_FR.UTF-8 LANGUAGE="$lang"
export ORCA_MAR=$((27030+RANDOM%2500)); sp=$((29500+RANDOM%1000)); disp=$((500+RANDOM%500))
se=$((31000+RANDOM%2500)); at=$((34000+RANDOM%2500))
export DBUS_SESSION_BUS_ADDRESS="tcp:host=127.0.0.1,port=$se,family=ipv4" AT_SPI_BUS_ADDRESS="tcp:host=127.0.0.1,port=$at,family=ipv4"
for bus in dbus atbus; do
  addr="$DBUS_SESSION_BUS_ADDRESS";[[ "$bus" == atbus ]] && addr="$AT_SPI_BUS_ADDRESS"
  cat > "$runpath/run/$bus.conf" <<EOF
<busconfig><type>session</type><listen>$addr</listen><auth>DBUS_COOKIE_SHA1</auth><policy context="default"><allow send_destination="*"/><allow receive_sender="*"/><allow own="*"/></policy></busconfig>
EOF
done
pids=()
cleanup() { for p in "${pids[@]}"; do kill "$p" 2>/dev/null || true; done; }
trap cleanup EXIT
# A dedicated clocked sink lets Firefox advance its native Web Audio graph.
mkdir -p "$runpath/run/pulse"
export PULSE_SERVER="unix:$runpath/run/pulse/native"
pulseaudio --daemonize=no --exit-idle-time=-1 --log-target=stderr -n -L "module-native-protocol-unix socket=$runpath/run/pulse/native auth-anonymous=true" -L "module-null-sink sink_name=earforge rate=48000" >"$runpath/log/pulse.log" 2>&1 & pids+=($!)
for i in {1..50};do pactl info >"$runpath/log/pulse-info.log" 2>/dev/null && break;sleep .1;done
pactl list short sinks >>"$runpath/log/pulse-info.log"
dbus-daemon --config-file="$runpath/run/dbus.conf" --nofork >"$runpath/log/dbus.log" 2>&1 & pids+=($!)
dbus-daemon --config-file="$runpath/run/atbus.conf" --nofork >"$runpath/log/atbus.log" 2>&1 & pids+=($!)
sleep .35
"$D/usr/libexec/at-spi-bus-launcher" --a11y=1 --screen-reader=1 >"$runpath/log/launcher.log" 2>&1 & pids+=($!)
export XAUTHORITY="$runpath/run/xauth";touch "$XAUTHORITY"
cookie="$(python3 -c 'import secrets; print(secrets.token_hex(16))')"
xauth -f "$XAUTHORITY" add "127.0.0.1:$disp" . "$cookie"
export DISPLAY="127.0.0.1:$disp"
Xvfb ":$disp" -screen 0 1080x840x24 -nolisten unix -nolisten local -listen tcp -auth "$XAUTHORITY" >"$runpath/log/xvfb.log" 2>&1 & pids+=($!)
for i in {1..30}; do xdpyinfo >/dev/null 2>&1 && break; sleep .1; done
openbox --config-file "$D/etc/xdg/openbox/rc.xml" >"$runpath/log/wm.log" 2>&1 & pids+=($!)
"$D/usr/libexec/at-spi2-registryd" >"$runpath/log/registry.log" 2>&1 & pids+=($!)
cp -r "$D/etc/speech-dispatcher/modules" "$runpath/speech/"
mkfifo "$runpath/speech.fifo"
exec 9<>"$runpath/speech.fifo"
cat "$runpath/speech.fifo" >"$runpath/speech.pcm" & pids+=($!)
export ALSA_CONFIG_PATH="$runpath/alsa.conf"
cat >"$ALSA_CONFIG_PATH" <<EOF
</usr/share/alsa/alsa.conf>
pcm.trace {
 type file
 slave.pcm "null"
 file "$runpath/speech.fifo"
 format "raw"
}
EOF
cat >"$runpath/speech/speechd.conf" <<EOF
LogLevel 4
AudioOutputMethod "alsa"
AudioALSADevice "trace"
DefaultLanguage "$lang"
AddModule "espeak-ng" "$SRPREFIX/lib/speech-dispatcher-modules/sd_espeak-ng" "espeak-ng.conf"
DefaultModule "espeak-ng"
EOF
export SPEECHD_PLUGIN_DIR="$SRPREFIX/lib/x86_64-linux-gnu/speech-dispatcher" SPEECHD_ADDRESS="inet_socket:127.0.0.1:$sp"
speech-dispatcher -s -l 4 -L "$runpath/log" -m "$SRPREFIX/lib/speech-dispatcher-modules" -C "$runpath/speech" -P "$runpath/run/speech.pid" -c inet_socket -p "$sp" >"$runpath/log/speech-process.log" 2>&1 & pids+=($!)
cat > "$runpath/orca/user-settings.conf" <<'EOF'
{"general":{"sayAllOnLoad":false,"enableKeyEcho":false,"enableSpeech":true},"profiles":{"default":{"profile":["Default","default"],"sayAllOnLoad":false,"enableKeyEcho":false,"pronunciations":{},"keybindings":{}}},"pronunciations":{},"keybindings":{}}
EOF
/usr/bin/python3 "$here/start.py" --debug-file "$runpath/log/orca-debug.log" -u "$runpath/orca" -e speech -d braille >"$runpath/log/orca-process.log" 2>&1 & pids+=($!)
sleep 2
/usr/bin/python3 "$here/reader.py"
