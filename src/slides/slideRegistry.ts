import { SlideDefinition } from '../types/slides';
import { SLIDES_PART_1 } from './slidesPart1';
import { SLIDES_PART_2 } from './slidesPart2';
import { SLIDES_PART_3 } from './slidesPart3';
import { SLIDES_PART_4 } from './slidesPart4';
import { SLIDES_PART_5 } from './slidesPart5';
import { SLIDES_PART_6 } from './slidesPart6';

export const SLIDE_REGISTRY: SlideDefinition[] = [
  ...SLIDES_PART_1,
  ...SLIDES_PART_2,
  ...SLIDES_PART_3,
  ...SLIDES_PART_4,
  ...SLIDES_PART_5,
  ...SLIDES_PART_6,
].sort((a, b) => a.id - b.id);
