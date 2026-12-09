import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { UserCandidate } from '../types/quiz';

interface Props {
  onStartExam?: (candidate: UserCandidate) => void;
  onOpenFirebaseModal?: () => void;
  isFirebaseReady?: boolean;
  totalPoolCount?: number;
  examQuestionsCount?: number;
}

export const WelcomeScreen: React.FC<Props> = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.tactical-anim-card',
        { opacity: 0, y: 28, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: 'power2.out' }
      );
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={containerRef}
      className="max-w-6xl mx-auto px-4 min-h-[calc(100vh-11rem)] flex items-center justify-center relative z-10"
    >
      <div className="text-center tactical-anim-card py-10">
        <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight text-balance max-w-6xl mx-auto leading-[1.18] drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)]">
          Hệ thống đào tạo và kiểm tra kiến thức về phương tiện bay không người lái (UAV) và giải pháp đối phó với UAV
        </h2>
      </div>
    </div>
  );
};
