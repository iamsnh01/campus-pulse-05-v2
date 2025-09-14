import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Ghost, ShieldAlert, Timer } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface VanishModeProps {
  conversationId?: string;
  groupId?: string;
  userId: string;
  isActive: boolean;
  onToggle: () => void;
  onScreenshot?: () => void;
}

export const VanishMode: React.FC<VanishModeProps> = ({
  conversationId,
  groupId,
  userId,
  isActive,
  onToggle,
  onScreenshot
}) => {
  const [swipeY, setSwipeY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startY = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Detect screenshot attempts (limited capability in web)
  useEffect(() => {
    if (!isActive) return;

    const handleVisibilityChange = () => {
      if (document.hidden && isActive) {
        onScreenshot?.();
        // Log potential screenshot attempt
        supabase
          .from('vanish_messages')
          .update({ screenshot_detected: true })
          .match({
            ...(conversationId && { receiver_id: conversationId }),
            ...(groupId && { group_id: groupId })
          })
          .then(() => {});
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isActive, conversationId, groupId, onScreenshot]);

  const handleTouchStart = (e: React.TouchEvent) => {
    startY.current = e.touches[0].clientY;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    const currentY = e.touches[0].clientY;
    const diff = startY.current - currentY;
    setSwipeY(Math.max(0, diff));
  };

  const handleTouchEnd = () => {
    if (swipeY > 100) {
      onToggle();
    }
    setSwipeY(0);
    setIsDragging(false);
  };

  return (
    <>
      {/* Swipe indicator */}
      <AnimatePresence>
        {!isActive && (
          <motion.div
            ref={containerRef}
            className="absolute bottom-20 left-1/2 -translate-x-1/2 z-50"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div className="flex flex-col items-center gap-2 p-3 bg-black/80 rounded-full text-white">
              <motion.div
                animate={{ y: swipeY * -0.5 }}
                className="flex flex-col items-center"
              >
                <Ghost className="h-6 w-6" />
                <span className="text-xs mt-1">Swipe up for Vanish Mode</span>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Vanish mode overlay */}
      <AnimatePresence>
        {isActive && (
          <motion.div
            className="fixed inset-0 z-40 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-purple-900/20 to-black/40" />
            
            {/* Top indicator */}
            <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/60 to-transparent">
              <div className="flex items-center justify-center gap-2 text-white">
                <Ghost className="h-5 w-5" />
                <span className="font-medium">Vanish Mode Active</span>
                <Timer className="h-5 w-5" />
              </div>
              <p className="text-center text-xs text-white/80 mt-1">
                Messages disappear after viewing
              </p>
            </div>

            {/* Bottom indicator */}
            <motion.div
              className="absolute bottom-20 left-1/2 -translate-x-1/2"
              animate={{ 
                scale: [1, 1.1, 1],
                opacity: [0.8, 1, 0.8]
              }}
              transition={{ 
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <div className="flex items-center gap-2 px-4 py-2 bg-purple-600/80 rounded-full text-white text-sm">
                <ShieldAlert className="h-4 w-4" />
                <span>Screenshot notifications enabled</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};