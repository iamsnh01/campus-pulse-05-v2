import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { extractMentions } from '@/utils/mentionUtils';

interface User {
  id: string;
  username: string;
  full_name: string;
  avatar_url?: string;
}

interface MentionInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  rows?: number;
  disabled?: boolean;
}

export const MentionInput: React.FC<MentionInputProps> = ({
  value,
  onChange,
  placeholder = "Write something...",
  className = "",
  rows = 3,
  disabled = false
}) => {
  const { user } = useAuth();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<User[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mentionStart, setMentionStart] = useState<number | null>(null);
  const [mentionQuery, setMentionQuery] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);


  // Fetch user suggestions based on query
  const fetchSuggestions = useCallback(async (query: string) => {
    if (!user) return;


    try {
      let queryBuilder = supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .neq('id', user.id) // Don't suggest current user
        .limit(10);

      // If there's a query, filter by it, otherwise show recent users
      if (query.trim()) {
        queryBuilder = queryBuilder.or(`username.ilike.%${query}%,full_name.ilike.%${query}%`);
      } else {
        // Show recent users when just @ is typed
        queryBuilder = queryBuilder.order('created_at', { ascending: false });
      }

      const { data, error } = await queryBuilder;

      if (error) {
        console.error('Error fetching user suggestions:', error);
        return;
      }

      setSuggestions(data || []);
    } catch (error) {
      console.error('Error fetching suggestions:', error);
    }
  }, [user]);

  // Handle text change and detect mentions
  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const cursorPosition = e.target.selectionStart;
    
    onChange(newValue);

    // Check for @ mention - improved regex to handle more cases
    const textBeforeCursor = newValue.substring(0, cursorPosition);
    const mentionMatch = textBeforeCursor.match(/@([a-zA-Z0-9_]*)$/);

    if (mentionMatch) {
      const query = mentionMatch[1];
      setMentionStart(cursorPosition - mentionMatch[0].length);
      setMentionQuery(query);
      setShowSuggestions(true);
      setSelectedIndex(0);
      
      // Only fetch suggestions if there's a query or if user just typed @
      if (query.length > 0 || mentionMatch[0] === '@') {
        fetchSuggestions(query);
      }
    } else {
      setShowSuggestions(false);
      setMentionStart(null);
      setMentionQuery('');
    }
  };

  // Handle key navigation in suggestions
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showSuggestions) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (suggestions.length > 0) {
          selectUser(suggestions[selectedIndex]);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setMentionStart(null);
        setMentionQuery('');
        break;
    }
  };

  // Select a user from suggestions
  const selectUser = (selectedUser: User) => {
    if (mentionStart === null) return;

    const beforeMention = value.substring(0, mentionStart);
    const afterMention = value.substring(mentionStart + mentionQuery.length + 1);
    const newValue = `${beforeMention}@${selectedUser.username} ${afterMention}`;
    
    onChange(newValue);
    setShowSuggestions(false);
    setMentionStart(null);
    setMentionQuery('');

    // Focus back to textarea
    setTimeout(() => {
      if (textareaRef.current) {
        const newCursorPosition = beforeMention.length + selectedUser.username.length + 2;
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(newCursorPosition, newCursorPosition);
      }
    }, 0);
  };

  // Handle clicking on a suggestion
  const handleSuggestionClick = (selectedUser: User) => {
    selectUser(selectedUser);
  };

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        textareaRef.current &&
        !textareaRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get cursor position for suggestions placement
  const getSuggestionsPosition = () => {
    if (!textareaRef.current) return { top: 0, left: 0 };

    const textarea = textareaRef.current;
    
    // Get the textarea's position relative to its offset parent
    const textareaRect = textarea.getBoundingClientRect();
    const offsetParent = textarea.offsetParent as HTMLElement;
    
    if (!offsetParent) {
      // Fallback: position relative to the textarea itself
      return {
        top: textarea.offsetHeight + 5,
        left: 0
      };
    }
    
    const offsetParentRect = offsetParent.getBoundingClientRect();
    
    // Calculate position relative to the offset parent
    const top = textareaRect.bottom - offsetParentRect.top + 5;
    const left = textareaRect.left - offsetParentRect.left;
    
    return { top, left };
  };

  const position = getSuggestionsPosition();

  return (
    <div className="relative">
      <Textarea
        ref={textareaRef}
        value={value}
        onChange={handleTextChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={className}
        rows={rows}
        disabled={disabled}
      />
      
      {showSuggestions && suggestions.length > 0 && (
        <Card
          ref={suggestionsRef}
          className="absolute z-[9999] w-64 max-h-48 overflow-y-auto bg-background border shadow-xl rounded-lg"
          style={{
            top: position.top,
            left: position.left
          }}
        >
          <div className="p-1">
            {suggestions.map((suggestion, index) => (
              <div
                key={suggestion.id}
                className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
                  index === selectedIndex
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:bg-muted'
                }`}
                onClick={() => handleSuggestionClick(suggestion)}
              >
                <Avatar className="h-6 w-6">
                  <AvatarImage src={suggestion.avatar_url} />
                  <AvatarFallback className="text-xs">
                    {suggestion.full_name?.[0] || suggestion.username?.[0] || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {suggestion.full_name || suggestion.username}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    @{suggestion.username}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};

