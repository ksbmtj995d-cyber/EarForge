#include <CoreMIDI/CoreMIDI.h>
#include <CoreFoundation/CoreFoundation.h>
#include <mach/mach_time.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <stdint.h>

static MIDIClientRef client;
static MIDIEndpointRef sources[2], destination;
static mach_timebase_info_data_t clock_scale;

static void check(OSStatus status, const char *operation) {
    if (status != noErr) {
        fprintf(stderr, "%s failed (%d)\n", operation, (int)status);
        exit(2);
    }
}
static void loopback(const MIDIPacketList *packets, void *user, void *port) {
    (void)user; (void)port;
    if (sources[0]) check(MIDIReceived(sources[0], packets), "MIDI echo");
}
static void start_port(int index) {
    if (sources[index]) return;
    CFStringRef name = index ? CFSTR("EarForge QA Mirror") : CFSTR("EarForge QA Keyboard");
    check(MIDISourceCreate(client, name, &sources[index]), "MIDISourceCreate");
    check(MIDIObjectSetStringProperty(sources[index], kMIDIPropertyManufacturer, CFSTR("EarForge QA")), "manufacturer");
}
static void remove_port(int index) {
    if (sources[index]) {
        check(MIDIEndpointDispose(sources[index]), "MIDIEndpointDispose");
        sources[index] = 0;
    }
}
static void transmit(int mask, int note, int velocity) {
    MIDIPacketList list;
    MIDIPacket *packet = MIDIPacketListInit(&list);
    Byte data[3] = {velocity ? 0x90 : 0x80, (Byte)note, (Byte)velocity};
    if (!MIDIPacketListAdd(&list, sizeof(list), packet, mach_absolute_time(), 3, data)) exit(3);
    for (int i = 0; i < 2; i++) {
        if ((mask & (1 << i)) && sources[i]) check(MIDIReceived(sources[i], &list), "MIDIReceived");
    }
}
int main(void) {
    setvbuf(stdout, NULL, _IOLBF, 0);
    mach_timebase_info(&clock_scale);
    check(MIDIClientCreate(CFSTR("EarForge Qualification"), NULL, NULL, &client), "MIDIClientCreate");
    start_port(0);
    start_port(1);
    check(MIDIDestinationCreate(client, CFSTR("EarForge QA Echo"), loopback, NULL, &destination), "MIDIDestinationCreate");
    puts("READY");
    char line[256];
    while (fgets(line, sizeof(line), stdin)) {
        int index, mask, bpm;
        char pitches[120];
        if (sscanf(line, "unplug %d", &index) == 1 && index >= 0 && index < 2) {
            remove_port(index); puts("OK"); continue;
        }
        if (sscanf(line, "plug %d", &index) == 1 && index >= 0 && index < 2) {
            start_port(index); puts("OK"); continue;
        }
        if (sscanf(line, "play %d %d %119s", &mask, &bpm, pitches) == 3 && mask >= 1 && mask <= 3 && bpm >= 30 && bpm <= 400) {
            uint64_t beat = (uint64_t)(60.0e9/bpm * clock_scale.denom/clock_scale.numer);
            uint64_t when = mach_absolute_time();
            for (char *s = strtok(pitches, ","); s; s = strtok(NULL, ",")) {
                int note = atoi(s);
                if (note < 0 || note > 127) return 4;
                mach_wait_until(when); transmit(mask, note, 95);
                mach_wait_until(when + beat/3); transmit(mask, note, 0);
                when += beat;
            }
            puts("OK"); continue;
        }
        if (strncmp(line,"quit",4)==0) break;
        fprintf(stderr,"Invalid command: %s",line);return 5;
    }
    check(MIDIEndpointDispose(destination), "dispose echo");
    remove_port(0); remove_port(1); check(MIDIClientDispose(client), "MIDIClientDispose");
    return 0;
}
