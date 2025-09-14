import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

interface MentionDisplayProps {
  text: string;
  className?: string;
}

export const MentionDisplay: React.FC<MentionDisplayProps> = ({ 
  text, 
  className = "" 
}) => {
  const navigate = useNavigate();

  const handleMentionClick = async (username: string) => {
    console.log('MentionDisplay - Clicking mention:', username);
    
    try {
      // Fetch user ID from username
      const { data: userData, error } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', username)
        .single();

      if (error) {
        console.error('MentionDisplay - Error fetching user ID:', error);
        return;
      }

      if (userData) {
        console.log('MentionDisplay - Found user ID:', userData.id);
        console.log('MentionDisplay - Navigating to:', `/profile/${userData.id}`);
        navigate(`/profile/${userData.id}`);
      } else {
        console.log('MentionDisplay - User not found:', username);
      }
    } catch (error) {
      console.error('MentionDisplay - Error in handleMentionClick:', error);
    }
  };

  // Parse text and render mentions as clickable links
  const renderTextWithMentions = (text: string) => {
    console.log('MentionDisplay - Rendering text:', text);
    
    if (!text || typeof text !== 'string') {
      console.log('MentionDisplay - Invalid text input:', text);
      return [<span key="invalid-text">{text || ''}</span>];
    }
    
    const mentionRegex = /@([a-zA-Z0-9_]+)/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = mentionRegex.exec(text)) !== null) {
      console.log('MentionDisplay - Found mention:', match[1]);
      
      // Add text before mention
      if (match.index > lastIndex) {
        parts.push(
          <span key={`text-${lastIndex}`}>
            {text.substring(lastIndex, match.index)}
          </span>
        );
      }

      // Add mention as clickable link - with null safety
      const username = match[1];
      if (username) {
        parts.push(
          <span
            key={`mention-${match.index}`}
            className="text-primary hover:text-primary/80 cursor-pointer font-medium underline hover:no-underline transition-all duration-200"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleMentionClick(username);
            }}
            title={`View @${username}'s profile`}
          >
            @{username}
          </span>
        );
      }

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      parts.push(
        <span key={`text-${lastIndex}`}>
          {text.substring(lastIndex)}
        </span>
      );
    }

    console.log('MentionDisplay - Final parts:', parts.length, 'parts created');
    return parts;
  };

  return (
    <span className={className}>
      {renderTextWithMentions(text)}
    </span>
  );
};
