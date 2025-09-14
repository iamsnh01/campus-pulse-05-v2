import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { X, Upload, ImageIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

const clubSchema = z.object({
  name: z.string().min(2, 'Club name must be at least 2 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  college: z.string().min(2, 'College name is required'),
  type: z.enum(['Technical', 'Cultural', 'Sports', 'Academic', 'Social', 'Professional', 'Other']),
  tags: z.array(z.string()).min(1, 'At least one tag is required').max(8, 'Maximum 8 tags allowed'),
  website_url: z.string().url().optional().or(z.literal('')),
  instagram_url: z.string().url().optional().or(z.literal('')),
  linkedin_url: z.string().url().optional().or(z.literal('')),
  public_profile: z.boolean().default(true),
  join_policy: z.enum(['open', 'approval', 'invite_only']).default('approval'),
});

type ClubFormData = z.infer<typeof clubSchema>;

interface ClubCreationFormProps {
  onSuccess?: () => void;
}

export function ClubCreationForm({ onSuccess }: ClubCreationFormProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>('');
  const [bannerPreview, setBannerPreview] = useState<string>('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset
  } = useForm<ClubFormData>({
    resolver: zodResolver(clubSchema),
    defaultValues: {
      public_profile: true,
      join_policy: 'approval',
      tags: []
    }
  });

  const watchedTags = watch('tags') || [];

  const handleAddTag = () => {
    if (tagInput.trim() && watchedTags.length < 8 && !watchedTags.includes(tagInput.trim())) {
      const newTags = [...watchedTags, tagInput.trim()];
      setValue('tags', newTags);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const newTags = watchedTags.filter(tag => tag !== tagToRemove);
    setValue('tags', newTags);
  };

  const handleFileUpload = (file: File, type: 'logo' | 'banner') => {
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (type === 'logo') {
          setLogoFile(file);
          setLogoPreview(e.target?.result as string);
        } else {
          setBannerFile(file);
          setBannerPreview(e.target?.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadFile = async (file: File, bucket: string): Promise<string | null> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${user?.id}-${Date.now()}.${fileExt}`;
    
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file);

    if (error) {
      console.error('Upload error:', error);
      return null;
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    return publicUrl;
  };

  const onSubmit = async (data: ClubFormData) => {
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to create a club",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      let logoUrl = null;
      let bannerUrl = null;

      // Upload logo if provided
      if (logoFile) {
        logoUrl = await uploadFile(logoFile, 'club-assets');
      }

      // Upload banner if provided
      if (bannerFile) {
        bannerUrl = await uploadFile(bannerFile, 'club-assets');
      }

      // Create club
      const { data: club, error } = await supabase
        .from('clubs')
        .insert({
          name: data.name,
          description: data.description,
          college: data.college,
          type: data.type,
          tags: data.tags,
          logo_url: logoUrl,
          banner_url: bannerUrl,
          website_url: data.website_url || null,
          instagram_url: data.instagram_url || null,
          linkedin_url: data.linkedin_url || null,
          public_profile: data.public_profile,
          join_policy: data.join_policy,
          owner_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      // Add creator as owner in club_members
      const { error: memberError } = await supabase
        .from('club_members')
        .insert({
          club_id: club.id,
          user_id: user.id,
          role: 'owner'
        });

      if (memberError) throw memberError;

      // Create notification for admins about new club creation
      try {
        const { data: currentUserProfile } = await supabase
          .from('profiles')
          .select('full_name, username')
          .eq('id', user.id)
          .single();

        const creatorName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

        // Get all admins (excluding the creator)
        const { data: admins } = await supabase
          .from('profiles')
          .select('id')
          .neq('id', user.id);

        if (admins && admins.length > 0) {
          const adminIds = admins.map(admin => admin.id);
          
          // Create notifications for each admin
          const notificationPromises = adminIds.map(async (adminId) => {
            try {
              const { error: notificationError } = await supabase
                .rpc('create_notification', {
                  p_user_id: adminId,
                  p_type: 'post',
                  p_title: 'New Club Created',
                  p_message: `${creatorName} created a new club: ${data.name}`,
                  p_related_user_id: user.id
                });

              if (notificationError) {
                // Try direct insert
                await supabase
                  .from('notifications')
                  .insert({
                    user_id: adminId,
                    type: 'post',
                    title: 'New Club Created',
                    message: `${creatorName} created a new club: ${data.name}`,
                    related_user_id: user.id
                  });
              }
            } catch (notificationErr) {
              console.error('Club creation notification error for admin:', adminId, notificationErr);
            }
          });

          // Wait for all notifications to be created
          await Promise.all(notificationPromises);
          console.log(`Created notifications for ${adminIds.length} admins about new club`);
        }
      } catch (notificationErr) {
        console.error('Club creation notification error:', notificationErr);
      }

      toast({
        title: "Club created successfully!",
        description: "Your club is now under review. You'll be notified once it's approved.",
      });

      reset();
      setLogoFile(null);
      setBannerFile(null);
      setLogoPreview('');
      setBannerPreview('');
      onSuccess?.();

    } catch (error) {
      console.error('Error creating club:', error);
      toast({
        title: "Error",
        description: "Failed to create club. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
          <CardDescription>
            Tell us about your club and what it's all about
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Club Name *</Label>
              <Input
                id="name"
                {...register('name')}
                placeholder="e.g., IEEE VIT Chapter"
              />
              {errors.name && (
                <p className="text-sm text-destructive mt-1">{errors.name.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="college">College/University *</Label>
              <Input
                id="college"
                {...register('college')}
                placeholder="e.g., VIT Chennai"
              />
              {errors.college && (
                <p className="text-sm text-destructive mt-1">{errors.college.message}</p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Describe what your club does, its mission, and what members can expect..."
              rows={4}
            />
            {errors.description && (
              <p className="text-sm text-destructive mt-1">{errors.description.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="type">Club Type *</Label>
            <Select onValueChange={(value) => setValue('type', value as any)}>
              <SelectTrigger>
                <SelectValue placeholder="Select club type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Technical">Technical</SelectItem>
                <SelectItem value="Cultural">Cultural</SelectItem>
                <SelectItem value="Sports">Sports</SelectItem>
                <SelectItem value="Academic">Academic</SelectItem>
                <SelectItem value="Social">Social</SelectItem>
                <SelectItem value="Professional">Professional</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
            {errors.type && (
              <p className="text-sm text-destructive mt-1">{errors.type.message}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tags */}
      <Card>
        <CardHeader>
          <CardTitle>Tags</CardTitle>
          <CardDescription>
            Add tags to help people discover your club (max 8 tags)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-3">
            <Input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="Add a tag (e.g., AI, ML, Robotics)"
              onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
            />
            <Button type="button" onClick={handleAddTag} disabled={watchedTags.length >= 8}>
              Add
            </Button>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {watchedTags.map((tag) => (
              <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                {tag}
                <X 
                  className="w-3 h-3 cursor-pointer hover:text-destructive" 
                  onClick={() => handleRemoveTag(tag)}
                />
              </Badge>
            ))}
          </div>
          
          {errors.tags && (
            <p className="text-sm text-destructive mt-2">{errors.tags.message}</p>
          )}
        </CardContent>
      </Card>

      {/* Media Upload */}
      <Card>
        <CardHeader>
          <CardTitle>Club Media</CardTitle>
          <CardDescription>
            Upload a logo and banner to make your club stand out
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Logo Upload */}
            <div>
              <Label>Club Logo</Label>
              <div className="mt-2">
                {logoPreview ? (
                  <div className="relative">
                    <img 
                      src={logoPreview} 
                      alt="Logo preview" 
                      className="w-32 h-32 object-cover rounded-lg border"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="absolute -top-2 -right-2"
                      onClick={() => {
                        setLogoFile(null);
                        setLogoPreview('');
                      }}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center w-32 h-32 border-2 border-dashed border-muted-foreground/25 rounded-lg cursor-pointer hover:border-muted-foreground/50 transition-colors">
                    <ImageIcon className="w-8 h-8 text-muted-foreground mb-2" />
                    <span className="text-xs text-muted-foreground text-center">Upload Logo</span>
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'logo')}
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Banner Upload */}
            <div>
              <Label>Club Banner</Label>
              <div className="mt-2">
                {bannerPreview ? (
                  <div className="relative">
                    <img 
                      src={bannerPreview} 
                      alt="Banner preview" 
                      className="w-full h-32 object-cover rounded-lg border"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="absolute -top-2 -right-2"
                      onClick={() => {
                        setBannerFile(null);
                        setBannerPreview('');
                      }}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-muted-foreground/25 rounded-lg cursor-pointer hover:border-muted-foreground/50 transition-colors">
                    <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                    <span className="text-xs text-muted-foreground">Upload Banner</span>
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'banner')}
                    />
                  </label>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Social Links */}
      <Card>
        <CardHeader>
          <CardTitle>Social Links</CardTitle>
          <CardDescription>
            Optional: Add your club's social media and website links
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="website_url">Website URL</Label>
            <Input
              id="website_url"
              {...register('website_url')}
              placeholder="https://yourclub.com"
            />
            {errors.website_url && (
              <p className="text-sm text-destructive mt-1">{errors.website_url.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="instagram_url">Instagram URL</Label>
              <Input
                id="instagram_url"
                {...register('instagram_url')}
                placeholder="https://instagram.com/yourclub"
              />
              {errors.instagram_url && (
                <p className="text-sm text-destructive mt-1">{errors.instagram_url.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="linkedin_url">LinkedIn URL</Label>
              <Input
                id="linkedin_url"
                {...register('linkedin_url')}
                placeholder="https://linkedin.com/company/yourclub"
              />
              {errors.linkedin_url && (
                <p className="text-sm text-destructive mt-1">{errors.linkedin_url.message}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Club Settings</CardTitle>
          <CardDescription>
            Configure how people can join and interact with your club
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="public_profile">Public Profile</Label>
              <p className="text-sm text-muted-foreground">
                Allow your club to be discovered publicly
              </p>
            </div>
            <Switch
              id="public_profile"
              checked={watch('public_profile')}
              onCheckedChange={(checked) => setValue('public_profile', checked)}
            />
          </div>

          <div>
            <Label>Join Policy</Label>
            <Select 
              value={watch('join_policy')} 
              onValueChange={(value) => setValue('join_policy', value as any)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="open">Open - Anyone can join instantly</SelectItem>
                <SelectItem value="approval">Approval Required - Members need approval</SelectItem>
                <SelectItem value="invite_only">Invite Only - Members can only be invited</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Submit */}
      <div className="flex gap-4">
        <Button type="submit" disabled={loading} className="flex-1">
          {loading ? 'Creating Club...' : 'Create Club'}
        </Button>
      </div>
    </form>
  );
}