import { MasteringStyle } from '../types.ts';

export const createFilterChain = (context: BaseAudioContext, style: MasteringStyle): BiquadFilterNode[] => {
  const filters: BiquadFilterNode[] = [];

  if (style === MasteringStyle.WARM_TAPE) {
    // Warm: Boost Low-mids, Roll off Highs
    const lowShelf = context.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.value = 250;
    lowShelf.gain.value = 2;
    filters.push(lowShelf);

    const highShelf = context.createBiquadFilter();
    highShelf.type = 'highshelf';
    highShelf.frequency.value = 10000;
    highShelf.gain.value = -2;
    filters.push(highShelf);

    const midBoost = context.createBiquadFilter();
    midBoost.type = 'peaking';
    midBoost.frequency.value = 500;
    midBoost.Q.value = 1;
    midBoost.gain.value = 1;
    filters.push(midBoost);

  } else if (style === MasteringStyle.BRIGHT_POP) {
    // Bright: Cut mud, Boost Highs
    const lowShelf = context.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.value = 200;
    lowShelf.gain.value = -1;
    filters.push(lowShelf);

    const highShelf = context.createBiquadFilter();
    highShelf.type = 'highshelf';
    highShelf.frequency.value = 5000;
    highShelf.gain.value = 3;
    filters.push(highShelf);
    
  } else if (style === MasteringStyle.BASS_BOOST) {
    // Bass: Heavy Low End
    const lowShelf = context.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.value = 100;
    lowShelf.gain.value = 5;
    filters.push(lowShelf);

  } else if (style === MasteringStyle.LO_FI) {
    // Lo-Fi: Bandpass effect (Telephone/Radio)
    const highPass = context.createBiquadFilter();
    highPass.type = 'highpass';
    highPass.frequency.value = 400;
    filters.push(highPass);

    const lowPass = context.createBiquadFilter();
    lowPass.type = 'lowpass';
    lowPass.frequency.value = 3500;
    filters.push(lowPass);

  } else if (style === MasteringStyle.CRISP_VOCAL) {
    // Vocal: Presence boost
    const lowCut = context.createBiquadFilter();
    lowCut.type = 'lowshelf';
    lowCut.frequency.value = 200;
    lowCut.gain.value = -2;
    filters.push(lowCut);

    const presence = context.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 3000;
    presence.Q.value = 1;
    presence.gain.value = 3;
    filters.push(presence);
    
    const air = context.createBiquadFilter();
    air.type = 'highshelf';
    air.frequency.value = 10000;
    air.gain.value = 2;
    filters.push(air);
  }

  return filters;
};

export const decodeAudioData = async (file: File): Promise<AudioBuffer> => {
  const arrayBuffer = await file.arrayBuffer();
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  return await audioContext.decodeAudioData(arrayBuffer);
};

export const renderMasteredAudio = async (
  originalBuffer: AudioBuffer, 
  style: MasteringStyle, 
  gainAmount: number
): Promise<AudioBuffer> => {
  const offlineCtx = new OfflineAudioContext(
    originalBuffer.numberOfChannels,
    originalBuffer.length,
    originalBuffer.sampleRate
  );

  const source = offlineCtx.createBufferSource();
  source.buffer = originalBuffer;

  const gainNode = offlineCtx.createGain();
  gainNode.gain.value = gainAmount;

  // Connect Source -> Gain
  source.connect(gainNode);

  // Create Filters based on Style
  const filters = createFilterChain(offlineCtx, style);

  // Connect Gain -> Filter 1 -> Filter 2 ... -> Destination
  let currentNode: AudioNode = gainNode;
  filters.forEach(filter => {
    currentNode.connect(filter);
    currentNode = filter;
  });

  currentNode.connect(offlineCtx.destination);

  source.start(0);
  return await offlineCtx.startRendering();
};

// Helper to write string to DataView
const writeString = (view: DataView, offset: number, string: string) => {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
};

export const bufferToWav = (buffer: AudioBuffer): Blob => {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2 + 44;
  const bufferArr = new ArrayBuffer(length);
  const view = new DataView(bufferArr);
  const channels = [];
  let i;
  let sample;
  let offset = 0;
  let pos = 0;

  // write WAVE header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + buffer.length * numOfChan * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numOfChan, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * 2 * numOfChan, true);
  view.setUint16(32, numOfChan * 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, buffer.length * numOfChan * 2, true);

  // write interleaved data
  for (i = 0; i < buffer.numberOfChannels; i++)
    channels.push(buffer.getChannelData(i));

  offset = 44;
  while (pos < buffer.length) {
    for (i = 0; i < numOfChan; i++) {
      // clamp
      sample = Math.max(-1, Math.min(1, channels[i][pos])); 
      // scale to 16-bit integer
      sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0; 
      view.setInt16(offset, sample, true);
      offset += 2;
    }
    pos++;
  }

  return new Blob([view], { type: 'audio/wav' });
};
