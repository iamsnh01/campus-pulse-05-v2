import { supabase } from '@/integrations/supabase/client';

export const testEmailConfiguration = async () => {
  console.log('Testing email configuration...');
  
  try {
    // Test 1: Check if email confirmations are enabled
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    console.log('Current user:', user ? 'Logged in' : 'Not logged in');
    
    // Test 2: Try to resend verification email
    const { data: resendData, error: resendError } = await supabase.auth.resend({
      type: 'signup',
      email: 'test@example.com'
    });
    
    if (resendError) {
      console.log('Resend error:', resendError.message);
      return { success: false, error: resendError.message };
    } else {
      console.log('Resend successful:', resendData);
      return { success: true, data: resendData };
    }
  } catch (error: any) {
    console.error('Email test error:', error);
    return { success: false, error: error.message };
  }
};

export const sendTestEmail = async (email: string) => {
  try {
    console.log('Sending test email to:', email);
    
    const { data, error } = await supabase.auth.resend({
      type: 'signup',
      email: email
    });
    
    if (error) {
      console.error('Email send error:', error);
      return { success: false, error: error.message };
    }
    
    console.log('Email sent successfully:', data);
    return { success: true, data };
  } catch (error: any) {
    console.error('Email send exception:', error);
    return { success: false, error: error.message };
  }
};