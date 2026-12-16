import React from 'react';
import {Composition} from 'remotion';
import {DecemberVideo} from './Video';
import data from './data.json';
// One intentional batch template; source scripts and aligned audio own timings.
export const DecemberRoot=()=> <>{data.map(m=><Composition key={m.id} id={m.id} component={DecemberVideo} width={1080} height={1920} fps={30} durationInFrames={m.duration_frames} defaultProps={{metadata:m}}/>)}</>;
