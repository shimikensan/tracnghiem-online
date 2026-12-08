import React from 'react';

export type SlideChapter = 'Mở đầu' | 'Chương 1' | 'Chương 2' | 'Tổng kết';

export interface SlideSceneProps {
  step: number;
  isLiteMode: boolean;
  isLightTheme: boolean;
  showLabels: boolean;
  onGoToSlide: (slideId: number) => void;
  onFpsSample: (fps: number) => void;
  onStepRequest?: (step: number) => void;
}

export interface SlideQuizItem {
  id: number;
  question: string;
  options: { key: 'A' | 'B' | 'C' | 'D'; text: string }[];
  correct: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

export interface SlideDefinition {
  id: number;
  chapter: SlideChapter;
  section: string;
  title: string;
  subtitle?: string;
  bullets: string[];
  remember: string;
  notes: string;
  promptQuestion: string;
  stepsCount: number;
  stepLabels?: string[];
  Scene: React.FC<SlideSceneProps>;
  quiz?: SlideQuizItem[];
}
