export function language(code: string) {
  switch (code) {
    case 'en':
    case 'ru':
    case 'uk':
    case 'es':
      return code;
    default:
      throw new Error(`Unsupported campaign language: ${code}`);
  }
}

export function beatAt<T extends {from_frame: number; duration_frames: number}>(
  beats: readonly T[], frame: number,
): T {
  const beat = beats.find(b => frame >= b.from_frame && frame < b.from_frame + b.duration_frames)
    ?? beats[beats.length - 1];
  if (!beat) throw new Error('Empty campaign timeline');
  return beat;
}

type Caption = {from_frame: number; to_frame: number; text: string};

export function captionAt(captions: readonly Caption[], frame: number) {
  return captions.find(c => frame >= c.from_frame && frame < c.to_frame)
    ?? captions[captions.length - 1];
}
