from pathlib import Path
from array import array
import json, os, wave, hashlib, time
class Monitor:
    def __init__(self, base):
        self.base=base
        self.stream=None
        self.chunks=[]
        self.device={}
        try:
            import sounddevice as sd
            self.device['devices']=[dict(d) for d in sd.query_devices()]
            self.devices=[(i,d) for i,d in enumerate(self.device['devices']) if d['max_input_channels'] and 'cable output' in d['name'].lower()]
            self.devices.sort(key=lambda q: ('wasapi' not in sd.query_hostapis(q[1]['hostapi'])['name'].lower(),q[0]))
            for idx,d in self.devices:
                self.rate=int(d['default_samplerate'])
                try:
                    self.stream=sd.RawInputStream(device=idx,channels=1,samplerate=self.rate,dtype='int16',callback=self.callback)
                    self.stream.start()
                    self.device.update(selected=idx,rate=self.rate)
                    break
                except Exception as error:self.device['lastError']=str(error)
        except Exception as error:self.device['error']=str(error)
        (base/'audio-endpoint.json').write_text(json.dumps(self.device,indent=2),encoding='utf8')
    def callback(self, data, frames, times, status):
        self.chunks.append(bytes(data))
    def start(self):
        self.chunks.clear()
    def save(self, name):
        if not self.stream:return {'available':False}
        data=b''.join(self.chunks)
        p=self.base/('parole-'+name+'.wav')
        with wave.open(str(p),'wb') as w:
            w.setparams((1,2,self.rate,0,'NONE','not compressed'));w.writeframes(data)
        pcm=array('h');pcm.frombytes(data)
        return {'available':True,'wav':p.name,'frames':len(pcm),'rate':self.rate,'auDessusDe32':sum(abs(v)>32 for v in pcm),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
    def close(self):
        if self.stream:self.stream.stop();self.stream.close()
