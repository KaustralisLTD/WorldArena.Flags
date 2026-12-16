import React from 'react';
import {Composition} from 'remotion';
import {NextVideo} from './Video';
import data from './data.json';
export const FacebookNextRoot=()=> <>{data.map(m=><Composition key={m.id} id={m.id} component={NextVideo} width={1080} height={1920} fps={30} durationInFrames={m.duration_frames} defaultProps={{metadata:m}}/>)}</>;
