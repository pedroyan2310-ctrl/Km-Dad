// Ilustração de fundo 100% original (feita só com formas geométricas em
// SVG): uma estrada à noite com um caminhãozinho genérico. É só decoração —
// fica com opacidade baixa para nunca atrapalhar a leitura dos números,
// que é a prioridade nº 1 do app.

import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect, Path, Circle, Line } from 'react-native-svg';

import { colors } from '../theme/colors';

export default function RoadBackground({ opacity = 0.16 }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.background} stopOpacity="0" />
            <Stop offset="1" stopColor="#2A1800" stopOpacity="1" />
          </LinearGradient>
        </Defs>

        {/* Céu/fundo com leve gradiente até o horizonte */}
        <Rect x="0" y="0" width="400" height="800" fill="url(#sky)" />

        {/* Pista (trapézio se afastando até o horizonte) */}
        <Path d="M -40 800 L 170 430 L 230 430 L 440 800 Z" fill="#20242E" />

        {/* Acostamentos */}
        <Path d="M -40 800 L 170 430 L 185 430 L 10 800 Z" fill={colors.yellow} opacity="0.5" />
        <Path d="M 440 800 L 230 430 L 215 430 L 390 800 Z" fill={colors.yellow} opacity="0.5" />

        {/* Linha central tracejada */}
        <Line
          x1="200"
          y1="800"
          x2="200"
          y2="430"
          stroke={colors.yellow}
          strokeWidth="6"
          strokeDasharray="26,22"
        />

        {/* Caminhãozinho (silhueta genérica, bem simples) */}
        <G_Truck />
      </Svg>
    </View>
  );
}

function G_Truck() {
  return (
    <>
      {/* sombra */}
      <Rect x="118" y="612" width="170" height="14" rx="7" fill="#000000" opacity="0.35" />
      {/* carroceria/baú */}
      <Rect x="128" y="520" width="110" height="92" rx="8" fill={colors.orange} />
      {/* cabine */}
      <Path
        d="M 238 612 L 238 548 Q 238 536 250 536 L 272 536 Q 284 536 290 548 L 300 578 L 300 612 Z"
        fill="#D96A00"
      />
      {/* janela */}
      <Path d="M 252 548 L 268 548 Q 274 548 277 556 L 283 574 L 252 574 Z" fill="#9FE3FF" opacity="0.85" />
      {/* para-choque / detalhe amarelo */}
      <Rect x="128" y="596" width="172" height="8" fill={colors.yellow} opacity="0.9" />
      {/* rodas */}
      <Circle cx="156" cy="614" r="18" fill="#101217" />
      <Circle cx="156" cy="614" r="7" fill="#4A5160" />
      <Circle cx="216" cy="614" r="18" fill="#101217" />
      <Circle cx="216" cy="614" r="7" fill="#4A5160" />
      <Circle cx="276" cy="614" r="18" fill="#101217" />
      <Circle cx="276" cy="614" r="7" fill="#4A5160" />
      {/* farol */}
      <Circle cx="297" cy="596" r="6" fill={colors.yellow} />
    </>
  );
}
