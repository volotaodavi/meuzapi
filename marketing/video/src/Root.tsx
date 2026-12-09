import React from 'react';
import { Composition } from 'remotion';
import { Escala, DURACAO_ESCALA } from './Escala';

export const Root: React.FC = () => (
  <Composition id="Escala6x1" component={Escala} durationInFrames={DURACAO_ESCALA} fps={30} width={1080} height={1920} />
);
