import React from 'react';
import { Composition } from 'remotion';
import { Escala, DURACAO_ESCALA } from './Escala';
import { KitJaneiro } from './KitJaneiro';
import { Teste2347, DURACAO_TESTE } from './Teste2347';

export const Root: React.FC = () => (
  <>
    <Composition id="Escala6x1" component={Escala} durationInFrames={DURACAO_ESCALA} fps={30} width={1080} height={1920} />
    <Composition id="Teste2347" component={Teste2347} durationInFrames={DURACAO_TESTE} fps={30} width={1080} height={1920} />
    <Composition id="KitJaneiro" component={KitJaneiro} defaultProps={{ slide: 1 }} durationInFrames={1} fps={30} width={1080} height={1350} />
  </>
);
