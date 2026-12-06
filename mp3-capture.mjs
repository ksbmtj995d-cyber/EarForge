class ExportCapture extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.start = options.processorOptions.start;
    this.end = options.processorOptions.end;
    this.written = this.start;
    this.used = 0;
    this.allocate();
  }
  allocate() {
    const size = Math.min(16384, this.end - this.written);
    this.chunk = [new Float32Array(size), new Float32Array(size)];
  }
  process(inputs, outputs) {
    const count = outputs[0][0].length;
    const from = Math.max(currentFrame, this.start);
    const until = Math.min(currentFrame + count, this.end);
    if (from >= until) return true;
    const input = inputs[0];
    let pos = from - currentFrame;
    while (pos < until - currentFrame) {
      const n = Math.min(until - currentFrame - pos, this.chunk[0].length - this.used);
      for (let channel = 0; channel < 2; channel++) {
        if (input[channel]) this.chunk[channel].set(input[channel].subarray(pos, pos + n), this.used);
      }
      pos += n;
      this.used += n;
      this.written += n;
      if (this.used === this.chunk[0].length) {
        this.port.postMessage({ channels:this.chunk, done:this.written===this.end }, this.chunk.map(channel => channel.buffer));
        if (this.written === this.end) return false;
        this.used = 0;
        this.allocate();
      }
    }
    return true;
  }
}
registerProcessor('earforge-export-capture', ExportCapture);
