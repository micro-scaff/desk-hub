/**
 * 将仅指定应用的单声道 48 kHz 采样按音频时钟排入系统声音通道。
 * @returns 录制音轨与释放流的方法。
 */
export default async function appStream():Promise<{stream: MediaStream;
close: ()=>void;}> {
  const api = window.deskHub.recorder;

  const context = new AudioContext({
    sampleRate: 48_000
  });

  const destination = context.createMediaStreamDestination();

  let next = 0;

  const cancel = api.appSamples(samples => {
    if(samples.length === 0) {
      destination.stream.getAudioTracks()[0].stop();
      destination.stream.getAudioTracks()[0].dispatchEvent(new Event("ended"));

      return;
    }

    const buffer = context.createBuffer(1, samples.length, 48_000);

    buffer.getChannelData(0).set(samples);
    const node = context.createBufferSource();

    node.buffer = buffer;
    node.connect(destination);

    if(next < context.currentTime || next > context.currentTime + 0.5) {
      next = context.currentTime + 0.05;
    }

    node.start(next);
    next += buffer.duration;
  });

  let released = false;

  function close():void {
    if(released) {
      return;
    }

    released = true;
    cancel();
    api.appStop();
    void context.close();
  }

  destination.stream.addEventListener("inactive", close, {
    once: true
  });

  try{
    await context.resume();
    await api.appStart();
  } catch(error) {
    close();

    throw error;
  }

  return {
    stream: destination.stream,
    close
  };
}
