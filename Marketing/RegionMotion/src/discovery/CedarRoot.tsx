import React from 'react';
import {Composition} from 'remotion';
import {DiscoveryVideo} from './Video';
import batch from './cedar-batch.json';
// The language variants share a single data-driven scene template.
export const CedarRoot=()=> <>{batch.map(metadata=><Composition key={metadata.id} id={metadata.id} component={DiscoveryVideo} width={1080} height={1920} fps={30} durationInFrames={metadata.duration_frames} defaultProps={{id:metadata.id,metadata}}/>)}</>;
