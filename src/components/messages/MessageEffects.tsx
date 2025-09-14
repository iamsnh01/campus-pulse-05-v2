import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Heart, 
  PartyPopper, 
  Snowflake,
  CloudRain,
  Flame,
  Star,
  ThumbsUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const EFFECTS = [
  { id: 'confetti', icon: PartyPopper, name: 'Confetti', color: 'text-yellow-500' },
  { id: 'heart', icon: Heart, name: 'Hearts', color: 'text-red-500' },
  { id: 'fireworks', icon: Flame, name: 'Fireworks', color: 'text-orange-500' },
  { id: 'snow', icon: Snowflake, name: 'Snow', color: 'text-blue-300' },
  { id: 'rain', icon: CloudRain, name: 'Rain', color: 'text-blue-500' },
  { id: 'thumbs_up', icon: ThumbsUp, name: 'Thumbs Up', color: 'text-green-500' },
  { id: 'celebration', icon: Star, name: 'Stars', color: 'text-purple-500' }
];

interface MessageEffectsProps {
  messageId: string;
  onEffectSelect: (effectType: string) => void;
}

export const MessageEffects: React.FC<MessageEffectsProps> = ({
  messageId,
  onEffectSelect
}) => {
  const [showEffects, setShowEffects] = useState(false);
  const [activeEffect, setActiveEffect] = useState<string | null>(null);

  const handleEffectSelect = (effectId: string) => {
    setActiveEffect(effectId);
    onEffectSelect(effectId);
    setShowEffects(false);

    // Trigger animation
    setTimeout(() => setActiveEffect(null), 3000);
  };

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={() => setShowEffects(!showEffects)}
      >
        <Sparkles className="h-4 w-4" />
      </Button>

      <AnimatePresence>
        {showEffects && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            className="absolute bottom-full mb-2 left-0 bg-background border rounded-lg shadow-lg p-2 flex gap-1 z-50"
          >
            {EFFECTS.map((effect) => {
              const Icon = effect.icon;
              return (
                <Button
                  key={effect.id}
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => handleEffectSelect(effect.id)}
                  title={effect.name}
                >
                  <Icon className={cn('h-4 w-4', effect.color)} />
                </Button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Effect animations */}
      <AnimatePresence>
        {activeEffect === 'confetti' && <ConfettiEffect />}
        {activeEffect === 'heart' && <HeartEffect />}
        {activeEffect === 'snow' && <SnowEffect />}
        {activeEffect === 'fireworks' && <FireworksEffect />}
      </AnimatePresence>
    </div>
  );
};

// Confetti Effect Component
const ConfettiEffect = () => {
  const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'];
  
  return (
    <div className="fixed inset-0 pointer-events-none z-50">
      {[...Array(50)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2"
          style={{
            left: `${Math.random() * 100}%`,
            backgroundColor: colors[Math.floor(Math.random() * colors.length)]
          }}
          initial={{ y: -20, opacity: 1 }}
          animate={{ 
            y: window.innerHeight + 20,
            x: (Math.random() - 0.5) * 200,
            rotate: Math.random() * 360
          }}
          transition={{ 
            duration: 3 + Math.random() * 2,
            ease: 'linear'
          }}
        />
      ))}
    </div>
  );
};

// Heart Effect Component
const HeartEffect = () => {
  return (
    <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
      {[...Array(10)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute"
          initial={{ 
            scale: 0,
            x: (Math.random() - 0.5) * 200,
            y: (Math.random() - 0.5) * 200
          }}
          animate={{ 
            scale: [0, 1.5, 0],
            y: [(Math.random() - 0.5) * 200, -100],
            opacity: [0, 1, 0]
          }}
          transition={{ 
            duration: 2,
            delay: i * 0.1,
            ease: 'easeOut'
          }}
        >
          <Heart className="h-8 w-8 text-red-500 fill-red-500" />
        </motion.div>
      ))}
    </div>
  );
};

// Snow Effect Component
const SnowEffect = () => {
  return (
    <div className="fixed inset-0 pointer-events-none z-50">
      {[...Array(30)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ left: `${Math.random() * 100}%` }}
          initial={{ y: -20, opacity: 0 }}
          animate={{ 
            y: window.innerHeight + 20,
            x: Math.sin(i) * 50,
            opacity: [0, 1, 1, 0]
          }}
          transition={{ 
            duration: 5 + Math.random() * 5,
            repeat: Infinity,
            delay: Math.random() * 3
          }}
        >
          <Snowflake className="h-4 w-4 text-blue-300" />
        </motion.div>
      ))}
    </div>
  );
};

// Fireworks Effect Component
const FireworksEffect = () => {
  return (
    <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
      {[...Array(5)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{
            left: `${20 + i * 15}%`,
            bottom: '20%'
          }}
          initial={{ scale: 0 }}
          animate={{ 
            scale: [0, 2, 0],
            opacity: [1, 0.5, 0]
          }}
          transition={{ 
            duration: 1.5,
            delay: i * 0.2
          }}
        >
          <div className="relative">
            {[...Array(8)].map((_, j) => (
              <motion.div
                key={j}
                className="absolute w-1 h-8 bg-gradient-to-t from-yellow-400 to-red-500"
                style={{
                  rotate: `${j * 45}deg`,
                  transformOrigin: 'bottom center'
                }}
                animate={{
                  scale: [0, 1, 0],
                  opacity: [1, 0]
                }}
                transition={{
                  duration: 1,
                  delay: i * 0.2
                }}
              />
            ))}
          </div>
        </motion.div>
      ))}
    </div>
  );
};