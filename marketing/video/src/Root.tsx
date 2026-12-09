import React from 'react';
import { Composition } from 'remotion';
import { Escala, DURACAO_ESCALA } from './Escala';
import { KitJaneiro } from './KitJaneiro';

export const Root: React.FC = () => (
  <>
    <Composition id="Escala6x1" component={Escala} durationInFrames={DURACAO_ESCALA} fps={30} width={1080} height={1920} />
    <Composition id="KitJaneiro" component={KitJaneiro} defaultProps={{ slide: 1 }} durationInFrames={1} fps={30} width={1080} height={1350} />
  </>
);
