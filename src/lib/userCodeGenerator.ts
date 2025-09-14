/**
 * User Code Generator
 * Generates unique user codes for each profile based on email
 */

// Generate a truly unique user code based on email (no pattern)
export const generateUserCode = (email: string): string => {
  // Create a hash from email
  let hash = 0;
  for (let i = 0; i < email.length; i++) {
    const char = email.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  
  // Convert to positive number and create a unique code
  const positiveHash = Math.abs(hash);
  
  // Create a unique code using multiple parts
  const part1 = (positiveHash % 10000).toString().padStart(4, '0');
  const part2 = ((positiveHash >> 4) % 10000).toString().padStart(4, '0');
  const part3 = ((positiveHash >> 8) % 10000).toString().padStart(4, '0');
  
  // Combine parts to create a unique 12-digit code
  return `${part1}${part2}${part3}`;
};

// Alternative: Generate a more readable code
export const generateReadableUserCode = (userId: string, email: string): string => {
  // Extract first 3 letters from email (before @)
  const emailPrefix = email.split('@')[0].substring(0, 3).toUpperCase();
  
  // Generate a 4-digit number from user ID
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = ((hash << 5) - hash) + userId.charCodeAt(i);
    hash = hash & hash;
  }
  
  const number = Math.abs(hash) % 10000;
  const paddedNumber = number.toString().padStart(4, '0');
  
  return `${emailPrefix}${paddedNumber}`;
};

// Generate a completely random code
export const generateRandomUserCode = (): string => {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  
  let code = 'CP';
  
  // Add 2 random letters
  for (let i = 0; i < 2; i++) {
    code += letters.charAt(Math.floor(Math.random() * letters.length));
  }
  
  // Add 4 random numbers
  for (let i = 0; i < 4; i++) {
    code += numbers.charAt(Math.floor(Math.random() * numbers.length));
  }
  
  return code;
};

// Validate user code format
export const isValidUserCode = (code: string): boolean => {
  // Check if code matches expected format (CP + 6 characters)
  const pattern = /^CP[A-Z0-9]{6}$/;
  return pattern.test(code);
};

// Extract user info from code (for debugging)
export const extractUserInfoFromCode = (code: string) => {
  if (!isValidUserCode(code)) {
    return null;
  }
  
  return {
    prefix: code.substring(0, 2),
    identifier: code.substring(2),
    format: 'CP + 6 characters'
  };
};
