import React from 'react';
import {Composition} from 'remotion';
import {WeeklyVideo} from './Video';
import data from './data.json';
// Intentional shared production template: scripts and timed speech are source of truth.
export const WeeklyRoot=()=> <>{data.map(m=><Composition key={m.id} id={m.id} component={WeeklyVideo} width={1080} height={1920} fps={30} durationInFrames={m.duration_frames} defaultProps={{metadata:m}}/>)}</>;
