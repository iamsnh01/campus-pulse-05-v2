import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface College {
  id: string;
  name: string;
  country?: string;
  state?: string;
  city?: string;
  type: string;
}

interface Branch {
  id: string;
  name: string;
  short_name?: string;
}

export const useColleges = () => {
  const [colleges, setColleges] = useState<College[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Default branches for Methodist College
  const defaultBranches: Branch[] = [
    { id: 'cse', name: 'Computer Science and Engineering', short_name: 'CSE' },
    { id: 'ece', name: 'Electronics and Communication Engineering', short_name: 'ECE' },
    { id: 'me', name: 'Mechanical Engineering', short_name: 'ME' },
    { id: 'ce', name: 'Civil Engineering', short_name: 'CE' },
    { id: 'eee', name: 'Electrical and Electronics Engineering', short_name: 'EEE' },
    { id: 'it', name: 'Information Technology', short_name: 'IT' },
    { id: 'ae', name: 'Aerospace Engineering', short_name: 'AE' },
    { id: 'bt', name: 'Biotechnology', short_name: 'BT' }
  ];

  // Common branches for other colleges
  const commonBranches: Branch[] = [
    { id: 'cse', name: 'Computer Science and Engineering', short_name: 'CSE' },
    { id: 'ece', name: 'Electronics and Communication Engineering', short_name: 'ECE' },
    { id: 'me', name: 'Mechanical Engineering', short_name: 'ME' },
    { id: 'ce', name: 'Civil Engineering', short_name: 'CE' },
    { id: 'eee', name: 'Electrical and Electronics Engineering', short_name: 'EEE' },
    { id: 'it', name: 'Information Technology', short_name: 'IT' }
  ];

  const fetchColleges = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const { data, error } = await supabase
        .from('colleges')
        .select('id, name, country, state, city, type')
        .eq('is_active', true)
        .order('name');
      
      if (error) {
        console.error('Error fetching colleges:', error);
        setError('Failed to fetch colleges');
        return;
      }
      
      setColleges(data || []);
    } catch (err) {
      console.error('Error:', err);
      setError('Failed to fetch colleges');
    } finally {
      setLoading(false);
    }
  };

  const fetchBranches = async (collegeId: string) => {
    try {
      setError(null);
      
      // Get branches from localStorage first
      const storedBranches = localStorage.getItem(`branches_${collegeId}`);
      
      if (storedBranches) {
        setBranches(JSON.parse(storedBranches));
        return;
      }

      // If no stored branches, use predefined branches
      const college = colleges.find(c => c.id === collegeId);
      
      let branchesToSet = [];
      if (college?.name === 'Methodist College of Engineering and Technology') {
        branchesToSet = defaultBranches;
      } else {
        branchesToSet = commonBranches;
      }
      
      // Store default branches in localStorage
      localStorage.setItem(`branches_${collegeId}`, JSON.stringify(branchesToSet));
      setBranches(branchesToSet);
    } catch (err) {
      console.error('Error:', err);
      setError('Failed to fetch branches');
    }
  };

  useEffect(() => {
    fetchColleges();
  }, []);

  return {
    colleges,
    branches,
    loading,
    error,
    fetchColleges,
    fetchBranches,
    refetch: fetchColleges
  };
};
