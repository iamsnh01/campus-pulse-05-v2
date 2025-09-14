import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Calendar, Clock, MapPin, Sparkles } from 'lucide-react';

export const FreshersCountdown = () => {
  const targetDate = new Date('2025-09-20T09:30:00').getTime();
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0
  });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    
    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const difference = targetDate - now;
      
      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);
        
        setTimeLeft({ days, hours, minutes, seconds });
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);
    
    return () => clearInterval(timer);
  }, [targetDate]);

  if (!mounted) return null;

  const isEventPast = new Date().getTime() > targetDate;

  return (
    <Card className="freshers-countdown overflow-hidden mb-4 sm:mb-6 relative bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-950 dark:from-neutral-900 dark:via-neutral-800 dark:to-neutral-900 border-golden/20">
      {/* Animated sparkles background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="sparkle-animation absolute top-10 left-10 w-2 h-2 bg-golden rounded-full"></div>
        <div className="sparkle-animation-delayed absolute top-20 right-20 w-1.5 h-1.5 bg-golden rounded-full"></div>
        <div className="sparkle-animation absolute bottom-10 left-1/4 w-1 h-1 bg-golden rounded-full"></div>
        <div className="sparkle-animation-delayed absolute top-1/3 right-1/3 w-2 h-2 bg-golden rounded-full"></div>
      </div>
      
      <div className="relative z-10 p-4 sm:p-6">
        {/* Event Header */}
        <div className="text-center mb-4 sm:mb-6">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-golden animate-pulse" />
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-golden via-yellow-400 to-golden bg-clip-text text-transparent">
              FRESHERS PARTY 2K25
            </h2>
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-golden animate-pulse" />
          </div>
          <p className="text-golden/90 text-lg sm:text-xl lg:text-2xl font-light italic">
            Glitz and Glam
          </p>
        </div>

        {/* Countdown Timer */}
        {!isEventPast ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="text-center p-3 sm:p-4 bg-black/40 backdrop-blur-sm rounded-lg border border-golden/30">
              <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-golden">
                {String(timeLeft.days).padStart(2, '0')}
              </div>
              <div className="text-xs sm:text-sm text-golden/70 uppercase tracking-wider">Days</div>
            </div>
            <div className="text-center p-3 sm:p-4 bg-black/40 backdrop-blur-sm rounded-lg border border-golden/30">
              <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-golden">
                {String(timeLeft.hours).padStart(2, '0')}
              </div>
              <div className="text-xs sm:text-sm text-golden/70 uppercase tracking-wider">Hours</div>
            </div>
            <div className="text-center p-3 sm:p-4 bg-black/40 backdrop-blur-sm rounded-lg border border-golden/30">
              <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-golden">
                {String(timeLeft.minutes).padStart(2, '0')}
              </div>
              <div className="text-xs sm:text-sm text-golden/70 uppercase tracking-wider">Minutes</div>
            </div>
            <div className="text-center p-3 sm:p-4 bg-black/40 backdrop-blur-sm rounded-lg border border-golden/30">
              <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-golden">
                {String(timeLeft.seconds).padStart(2, '0')}
              </div>
              <div className="text-xs sm:text-sm text-golden/70 uppercase tracking-wider">Seconds</div>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 sm:py-8">
            <p className="text-2xl sm:text-3xl font-bold text-golden">Event Has Started!</p>
            <p className="text-golden/70 mt-2">Hope you enjoyed the party!</p>
          </div>
        )}

        {/* Event Details */}
        <div className="space-y-2 sm:space-y-3 text-golden/80">
          <div className="flex items-center gap-2 sm:gap-3">
            <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-golden" />
            <span className="text-sm sm:text-base">20th September 2025</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-golden" />
            <span className="text-sm sm:text-base">9:30 AM to 4:00 PM</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-golden" />
            <span className="text-sm sm:text-base">Methodist College of Engineering and Technology</span>
          </div>
        </div>

        {/* Call to Action */}
        <div className="text-center mt-4 sm:mt-6">
          <p className="text-golden text-lg sm:text-xl font-semibold tracking-wide">
            YOUR SPOTLIGHT AWAITS!
          </p>
        </div>
      </div>

      <style>{`
        @keyframes sparkle {
          0%, 100% {
            opacity: 0;
            transform: scale(0);
          }
          50% {
            opacity: 1;
            transform: scale(1);
          }
        }
        
        .sparkle-animation {
          animation: sparkle 3s ease-in-out infinite;
        }
        
        .sparkle-animation-delayed {
          animation: sparkle 3s ease-in-out infinite;
          animation-delay: 1.5s;
        }
      `}</style>
    </Card>
  );
};
