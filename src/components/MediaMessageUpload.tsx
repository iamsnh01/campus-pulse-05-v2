import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Paperclip, Image, Video, X } from 'lucide-react';

interface MediaMessageUploadProps {
  recipientId: string;
  onMediaSent: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export const MediaMessageUpload = ({ recipientId, onMediaSent, isOpen, onClose }: MediaMessageUploadProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset form when dialog opens/closes
  useEffect(() => {
    if (!isOpen) {
      setSelectedFile(null);
      setCaption('');
      setPreviewUrl(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [isOpen]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select a file smaller than 10MB",
        variant: "destructive"
      });
      return;
    }

    // Check file type
    const allowedTypes = ['image/', 'video/'];
    const isValidType = allowedTypes.some(type => file.type.startsWith(type));
    
    if (!isValidType) {
      toast({
        title: "Invalid file type",
        description: "Please select an image or video file",
        variant: "destructive"
      });
      return;
    }

    // Additional validation for video files
    if (file.type.startsWith('video/')) {
      // Check if it's a common video format
      const videoFormats = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm', 'mkv'];
      const fileExtension = file.name.split('.').pop()?.toLowerCase();
      if (!fileExtension || !videoFormats.includes(fileExtension)) {
        toast({
          title: "Unsupported video format",
          description: "Please select a video file in MP4, AVI, MOV, or WebM format",
          variant: "destructive"
        });
        return;
      }
    }

    setSelectedFile(file);
    
    // Create preview URL
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleUpload = async () => {
    if (!selectedFile || !user) {
      console.error('Missing requirements:', { selectedFile: !!selectedFile, user: !!user });
      return;
    }

    if (!recipientId) {
      toast({
        title: "Error",
        description: "No recipient selected. Please select a conversation first.",
        variant: "destructive"
      });
      return;
    }

    setUploading(true);
    try {
      // Check if storage bucket exists
      const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
      if (bucketError) {
        console.error('Error checking storage buckets:', bucketError);
        throw new Error('Unable to access storage. Please try again.');
      }

      const messageMediaBucket = buckets?.find(bucket => bucket.name === 'message-media');
      if (!messageMediaBucket) {
        throw new Error('Storage bucket "message-media" not found. Please contact support to configure storage.');
      }

      // Create unique file name
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      console.log('Starting upload for file:', fileName);
      console.log('File details:', {
        name: selectedFile.name,
        size: selectedFile.size,
        type: selectedFile.type
      });
      
      // Upload file to storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('message-media')
        .upload(fileName, selectedFile);

      if (uploadError) {
        console.error('Storage upload error:', uploadError);
        
        // Check if it's a bucket not found error
        if (uploadError.message.includes('bucket') || uploadError.message.includes('not found')) {
          throw new Error('Storage bucket not configured. Please contact support.');
        }
        
        throw new Error(`Storage upload failed: ${uploadError.message}`);
      }

      console.log('File uploaded successfully:', uploadData);

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('message-media')
        .getPublicUrl(uploadData.path);

      console.log('Public URL generated:', urlData.publicUrl);

      // Determine media type
      const mediaType = selectedFile.type.startsWith('image/') ? 'image' : 'video';

      // Create message with media
      const messageData = {
        sender_id: user.id,
        receiver_id: recipientId,
        content: caption.trim() || null,
        media_url: urlData.publicUrl,
        media_type: mediaType,
        message_type: mediaType,
        file_name: selectedFile.name,
        file_size: selectedFile.size
      };

      console.log('Inserting message with data:', messageData);

      const { error: messageError } = await supabase
        .from('messages')
        .insert(messageData);

      if (messageError) {
        console.error('Message insert error:', messageError);
        throw messageError;
      }

      console.log('Message inserted successfully');

      toast({
        title: "Media sent successfully",
        description: `${mediaType === 'image' ? 'Image' : 'Video'} has been sent`
      });

      // Reset form
      setSelectedFile(null);
      setCaption('');
      setPreviewUrl(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      onClose(); // Close dialog on success
      onMediaSent();

    } catch (error) {
      console.error('Upload error:', error);
      
      // More detailed error handling
      let errorMessage = "Failed to send media. Please try again.";
      if (error && typeof error === 'object' && 'message' in error) {
        errorMessage = `Upload failed: ${error.message}`;
      }
      
      toast({
        title: "Upload failed",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Send Media</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {!selectedFile ? (
            <div className="text-center py-6 sm:py-8">
              <div className="flex flex-col sm:flex-row justify-center space-y-2 sm:space-y-0 sm:space-x-4 mb-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = 'image/*';
                      fileInputRef.current.click();
                    }
                  }}
                  className="flex-1 sm:flex-none"
                >
                  <Image className="h-4 w-4 mr-2" />
                  Image
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = 'video/*';
                      fileInputRef.current.click();
                    }
                  }}
                  className="flex-1 sm:flex-none"
                >
                  <Video className="h-4 w-4 mr-2" />
                  Video
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                Maximum file size: 10MB
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* File Preview */}
              <div className="relative">
                <div className="bg-gradient-secondary/20 rounded-lg p-4 border border-border/50">
                  {selectedFile.type.startsWith('image/') ? (
                    <img
                      src={previewUrl!}
                      alt="Preview"
                      className="max-w-full max-h-40 mx-auto rounded-md"
                    />
                  ) : (
                    <video
                      src={previewUrl!}
                      controls
                      className="max-w-full max-h-40 mx-auto rounded-md"
                    />
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={removeFile}
                  className="absolute top-2 right-2 h-6 w-6 p-0 bg-background/80 hover:bg-background"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* File Info */}
              <div className="text-sm text-muted-foreground">
                <p className="truncate">{selectedFile.name}</p>
                <p>{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>

              {/* Caption */}
              <Textarea
                placeholder="Add a caption (optional)..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="min-h-[80px]"
                maxLength={500}
              />

              {/* Actions */}
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
                <Button
                  variant="outline"
                  onClick={onClose}
                  disabled={uploading}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleUpload}
                  disabled={uploading}
                  className="flex-1 bg-gradient-primary hover:opacity-90 disabled:opacity-50"
                >
                  {uploading ? (
                    <div className="flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>Sending...</span>
                    </div>
                  ) : (
                    'Send'
                  )}
                </Button>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileSelect}
            accept="image/*,video/*"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};