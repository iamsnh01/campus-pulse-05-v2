import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  Camera, 
  Upload, 
  X, 
  Image as ImageIcon,
  Sparkles,
  Tag,
  Hash
} from 'lucide-react';

interface PhotoUploadProps {
  onPhotoUploaded?: () => void;
  onRefreshRankings?: () => void;
}

const PHOTO_CATEGORIES = [
  { id: 'landscape', label: 'Landscape', icon: '🏔️' },
  { id: 'portrait', label: 'Portrait', icon: '👤' },
  { id: 'street', label: 'Street', icon: '🏙️' },
  { id: 'nature', label: 'Nature', icon: '🌿' },
  { id: 'abstract', label: 'Abstract', icon: '🎨' },
  { id: 'wildlife', label: 'Wildlife', icon: '🦁' },
  { id: 'architecture', label: 'Architecture', icon: '🏛️' },
  { id: 'macro', label: 'Macro', icon: '🔬' },
  { id: 'blackwhite', label: 'Black & White', icon: '⚫' },
  { id: 'experimental', label: 'Experimental', icon: '🧪' }
];

export default function PhotoUpload({ onPhotoUploaded, onRefreshRankings }: PhotoUploadProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [caption, setCaption] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 10MB",
        variant: "destructive"
      });
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file",
        variant: "destructive"
      });
      return;
    }

    setSelectedFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      processFile(file);
    }
  };

  const toggleCategory = (categoryId: string) => {
    setSelectedCategories(prev => 
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const uploadPhoto = async () => {
    if (!selectedFile || !user) return;

    if (!caption.trim()) {
      toast({
        title: "Caption required",
        description: "Please add a caption to your photo",
        variant: "destructive"
      });
      return;
    }

    if (selectedCategories.length === 0) {
      toast({
        title: "Categories required",
        description: "Please select at least one category",
        variant: "destructive"
      });
      return;
    }

    try {
      setUploading(true);

      // Get user profile information for username and avatar
      const { data: profileData } = await supabase
        .from('profiles')
        .select('username, avatar_url')
        .eq('id', user.id)
        .single();

      const username = profileData?.username || user.user_metadata?.username || 'Anonymous';
      const userAvatar = profileData?.avatar_url || user.user_metadata?.avatar_url || '';

      // Upload to Supabase Storage
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('lens-of-truth-images')
        .upload(fileName, selectedFile);

      if (error) throw error;
      
      const { data: { publicUrl } } = supabase.storage
        .from('lens-of-truth-images')
        .getPublicUrl(fileName);

      // Create post in database using lens_of_truth_posts
      const { error: postError } = await supabase
        .from('lens_of_truth_posts')
        .insert({
          user_id: user.id,
          username: username,
          user_avatar: userAvatar,
          image_url: publicUrl,
          caption: caption.trim(),
          badges: selectedCategories
        });

      if (postError) throw postError;

      // Reset form
      setSelectedFile(null);
      setPreviewUrl('');
      setCaption('');
      setSelectedCategories([]);

      toast({
        title: "Photo uploaded!",
        description: "Your photo has been shared with the photographer community",
      });

      // Notify parent component
      onPhotoUploaded?.();
      onRefreshRankings?.();

    } catch (error) {
      console.error('Error uploading photo:', error);
      toast({
        title: "Upload failed",
        description: "Failed to upload photo. Please try again.",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setPreviewUrl('');
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="h-5 w-5" />
          Share Your Photography
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Upload a photo and share it with the photographer community
        </p>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* File Upload Area */}
        <div className="space-y-4">
          <Label>Photo</Label>
          
          {!selectedFile ? (
            <div
              ref={dropRef}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                dragActive 
                  ? 'border-primary bg-primary/5' 
                  : 'border-muted-foreground/25 hover:border-primary/50'
              }`}
            >
              <div className="space-y-4">
                <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center">
                  <ImageIcon className="w-8 h-8 text-muted-foreground" />
                </div>
                
                <div>
                  <p className="text-lg font-medium">
                    {dragActive ? 'Drop your photo here' : 'Drag & drop your photo here'}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    or click to browse files
                  </p>
                </div>
                
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="mx-auto"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Choose Photo
                </Button>
                
                <p className="text-xs text-muted-foreground">
                  Supports: JPG, PNG, GIF • Max: 10MB
                </p>
              </div>
            </div>
          ) : (
            <div className="relative">
              <img
                src={previewUrl}
                alt="Preview"
                className="w-full max-h-96 object-cover rounded-lg"
              />
              <Button
                variant="destructive"
                size="sm"
                className="absolute top-2 right-2"
                onClick={removeFile}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>

        {/* Caption */}
        <div className="space-y-2">
          <Label htmlFor="caption">Caption</Label>
          <Textarea
            id="caption"
            placeholder="Describe your photo, share the story behind it, or add technical details..."
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="min-h-[100px] resize-none"
            maxLength={500}
          />
          <div className="text-xs text-muted-foreground text-right">
            {caption.length}/500
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-3">
          <Label>Categories</Label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PHOTO_CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => toggleCategory(category.id)}
                className={`p-3 rounded-lg border text-left transition-all ${
                  selectedCategories.includes(category.id)
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-lg">{category.icon}</span>
                  <span className="text-sm font-medium">{category.label}</span>
                </div>
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Select categories that best describe your photo
          </p>
        </div>

        {/* Upload Button */}
        <Button
          onClick={uploadPhoto}
          disabled={!selectedFile || !caption.trim() || selectedCategories.length === 0 || uploading}
          className="w-full"
          size="lg"
        >
          {uploading ? (
            <>
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
              Uploading...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Share Photo
            </>
          )}
        </Button>

        {/* Tips */}
        <div className="bg-muted/50 rounded-lg p-4">
          <h4 className="font-medium mb-2 flex items-center gap-2">
            <Hash className="w-4 h-4" />
            Photography Tips
          </h4>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• Add detailed captions to engage the community</li>
            <li>• Use relevant categories to help others discover your work</li>
            <li>• Share the story behind your photo for better engagement</li>
            <li>• High-quality images get more likes and visibility</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
