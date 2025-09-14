import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Grid3X3, 
  Type, 
  Image, 
  Layout, 
  Smartphone, 
  Monitor,
  Tablet,
  ArrowRight,
  CheckCircle
} from 'lucide-react';

export const ModernCSSDemo: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'layouts' | 'typography' | 'images' | 'navigation'>('layouts');

  const tabs = [
    { id: 'layouts', label: 'Layout Systems', icon: Layout },
    { id: 'typography', label: 'Fluid Typography', icon: Type },
    { id: 'images', label: 'Image Systems', icon: Image },
    { id: 'navigation', label: 'Navigation', icon: Smartphone }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted p-fluid-md">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-fluid-2xl">
          <h1 className="text-fluid-4xl font-bold bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
            Modern CSS Layout Systems
          </h1>
          <p className="text-fluid-lg text-muted-foreground mt-fluid-md max-w-3xl mx-auto">
            Experience the power of modern CSS with automatic content reorganization, fluid typography, 
            flexible image systems, and intelligent navigation that adapts to any screen size.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap justify-center gap-fluid-sm mb-fluid-xl">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Button
                key={tab.id}
                variant={activeTab === tab.id ? 'default' : 'outline'}
                onClick={() => setActiveTab(tab.id as any)}
                className="flex items-center gap-2 px-fluid-md py-fluid-sm"
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </Button>
            );
          })}
        </div>

        {/* Content Sections */}
        {activeTab === 'layouts' && <LayoutSystemsDemo />}
        {activeTab === 'typography' && <TypographyDemo />}
        {activeTab === 'images' && <ImageSystemsDemo />}
        {activeTab === 'navigation' && <NavigationDemo />}
      </div>
    </div>
  );
};

// Layout Systems Demo
const LayoutSystemsDemo: React.FC = () => (
  <div className="space-fluid-xl">
    <div className="text-center mb-fluid-lg">
      <h2 className="text-fluid-2xl font-semibold mb-fluid-sm">Automatic Content Reorganization</h2>
      <p className="text-fluid-base text-muted-foreground">
        Watch how layouts automatically reorganize based on screen size and container dimensions
      </p>
    </div>

    {/* CSS Grid Auto-fit Layout */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Grid3X3 className="w-5 h-5" />
          CSS Grid Auto-fit Layout
        </CardTitle>
        <CardDescription>
          Automatically adjusts columns based on available space using minmax() and auto-fit
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="layout-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="card-connectx hover:scale-105 transition-transform">
              <CardContent className="p-fluid-md">
                <div className="text-fluid-lg font-semibold mb-fluid-sm">Card {i + 1}</div>
                <p className="text-fluid-sm text-muted-foreground">
                  This card automatically resizes and repositions based on available space.
                </p>
                <Badge className="mt-fluid-sm" variant="secondary">
                  Auto-fit Grid
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>

    {/* Flexbox Layout */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Layout className="w-5 h-5" />
          Flexbox Auto-wrap Layout
        </CardTitle>
        <CardDescription>
          Flexible items that wrap and resize based on content and container width
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="layout-flex">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="card-connectx flex-1 min-w-0">
              <CardContent className="p-fluid-md">
                <div className="text-fluid-lg font-semibold mb-fluid-sm">Flex Item {i + 1}</div>
                <p className="text-fluid-sm text-muted-foreground">
                  Flexbox items that automatically adjust their size and wrap when needed.
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>

    {/* Container Queries Demo */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Monitor className="w-5 h-5" />
          Container Queries
        </CardTitle>
        <CardDescription>
          Component-level responsiveness based on container size, not viewport size
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-fluid-md">
          <div className="container-query-card border rounded-lg p-fluid-md">
            <div className="card-content">
              <div className="text-fluid-base font-medium mb-fluid-sm">Small Container</div>
              <p className="text-fluid-sm text-muted-foreground">
                This content adapts based on its container size, not the screen size.
              </p>
              <Badge className="mt-fluid-sm" variant="outline">Container-aware</Badge>
            </div>
          </div>
          
          <div className="container-query-card border rounded-lg p-fluid-md">
            <div className="card-content">
              <div className="text-fluid-base font-medium mb-fluid-sm">Medium Container</div>
              <p className="text-fluid-sm text-muted-foreground">
                Container queries enable truly component-level responsive design.
              </p>
              <Badge className="mt-fluid-sm" variant="outline">Component-level</Badge>
            </div>
          </div>
          
          <div className="container-query-card border rounded-lg p-fluid-md">
            <div className="card-content">
              <div className="text-fluid-base font-medium mb-fluid-sm">Large Container</div>
              <p className="text-fluid-sm text-muted-foreground">
                Perfect for reusable components that need to adapt to different contexts.
              </p>
              <Badge className="mt-fluid-sm" variant="outline">Reusable</Badge>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
);

// Typography Demo
const TypographyDemo: React.FC = () => (
  <div className="space-fluid-xl">
    <div className="text-center mb-fluid-lg">
      <h2 className="text-fluid-2xl font-semibold mb-fluid-sm">Fluid Typography System</h2>
      <p className="text-fluid-base text-muted-foreground">
        Text that scales proportionally using viewport units and clamp() functions
      </p>
    </div>

    {/* Fluid Typography Scale */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Type className="w-5 h-5" />
          Fluid Typography Scale
        </CardTitle>
        <CardDescription>
          Text sizes that automatically scale between minimum and maximum values based on viewport width
        </CardDescription>
      </CardHeader>
      <CardContent className="space-fluid-md">
        <div className="text-fluid-9xl font-bold text-primary">9XL Fluid Text</div>
        <div className="text-fluid-8xl font-bold text-primary">8XL Fluid Text</div>
        <div className="text-fluid-7xl font-bold text-primary">7XL Fluid Text</div>
        <div className="text-fluid-6xl font-bold text-primary">6XL Fluid Text</div>
        <div className="text-fluid-5xl font-bold text-primary">5XL Fluid Text</div>
        <div className="text-fluid-4xl font-bold text-primary">4XL Fluid Text</div>
        <div className="text-fluid-3xl font-semibold text-primary">3XL Fluid Text</div>
        <div className="text-fluid-2xl font-semibold text-primary">2XL Fluid Text</div>
        <div className="text-fluid-xl font-semibold text-primary">XL Fluid Text</div>
        <div className="text-fluid-lg font-medium text-primary">LG Fluid Text</div>
        <div className="text-fluid-base font-medium text-primary">Base Fluid Text</div>
        <div className="text-fluid-sm text-primary">SM Fluid Text</div>
        <div className="text-fluid-xs text-primary">XS Fluid Text</div>
      </CardContent>
    </Card>

    {/* Fluid Spacing Demo */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Layout className="w-5 h-5" />
          Fluid Spacing System
        </CardTitle>
        <CardDescription>
          Spacing that scales proportionally with viewport size using clamp() functions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-fluid-2xl">
          <div className="bg-primary/10 p-fluid-2xl rounded-lg">
            <div className="text-fluid-lg font-medium">2XL Fluid Spacing</div>
            <p className="text-fluid-sm text-muted-foreground mt-fluid-sm">
              This element uses fluid spacing that automatically adjusts based on screen size.
            </p>
          </div>
          
          <div className="bg-secondary/10 p-fluid-xl rounded-lg">
            <div className="text-fluid-lg font-medium">XL Fluid Spacing</div>
            <p className="text-fluid-sm text-muted-foreground mt-fluid-sm">
              Fluid spacing ensures consistent visual hierarchy across all devices.
            </p>
          </div>
          
          <div className="bg-accent/10 p-fluid-lg rounded-lg">
            <div className="text-fluid-lg font-medium">LG Fluid Spacing</div>
            <p className="text-fluid-sm text-muted-foreground mt-fluid-sm">
              Perfect for maintaining proportions and readability on any screen.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
);

// Image Systems Demo
const ImageSystemsDemo: React.FC = () => (
  <div className="space-fluid-xl">
    <div className="text-center mb-fluid-lg">
      <h2 className="text-fluid-2xl font-semibold mb-fluid-sm">Flexible Image Systems</h2>
      <p className="text-fluid-base text-muted-foreground">
        Responsive images that scale perfectly within containers without breaking layouts
      </p>
    </div>

    {/* Responsive Image Grid */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Image className="w-5 h-5" />
          Responsive Image Grid
        </CardTitle>
        <CardDescription>
          Images that automatically organize into responsive grids using CSS Grid
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="image-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="image-responsive rounded-lg overflow-hidden">
              <div className="aspect-ratio-1-1 bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                <div className="text-center">
                  <Image className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <div className="text-fluid-sm font-medium">Image {i + 1}</div>
                  <div className="text-fluid-xs text-muted-foreground">Responsive</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>

    {/* Aspect Ratio Containers */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Layout className="w-5 h-5" />
          Aspect Ratio Containers
        </CardTitle>
        <CardDescription>
          Maintain consistent proportions across different screen sizes
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-fluid-md">
          <div className="aspect-ratio-1-1 bg-primary/10 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="text-fluid-lg font-bold">1:1</div>
              <div className="text-fluid-xs text-muted-foreground">Square</div>
            </div>
          </div>
          
          <div className="aspect-ratio-16-9 bg-secondary/10 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="text-fluid-lg font-bold">16:9</div>
              <div className="text-fluid-xs text-muted-foreground">Widescreen</div>
            </div>
          </div>
          
          <div className="aspect-ratio-4-3 bg-accent/10 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="text-fluid-lg font-bold">4:3</div>
              <div className="text-fluid-xs text-muted-foreground">Standard</div>
            </div>
          </div>
          
          <div className="aspect-ratio-21-9 bg-primary/10 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="text-fluid-lg font-bold">21:9</div>
              <div className="text-fluid-xs text-muted-foreground">Ultrawide</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
);

// Navigation Demo
const NavigationDemo: React.FC = () => (
  <div className="space-fluid-xl">
    <div className="text-center mb-fluid-lg">
      <h2 className="text-fluid-2xl font-semibold mb-fluid-sm">Intelligent Navigation Systems</h2>
      <p className="text-fluid-base text-muted-foreground">
        Navigation that automatically adapts from horizontal bars to vertical stacks to bottom tabs
      </p>
    </div>

    {/* Responsive Navigation Bar */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Smartphone className="w-5 h-5" />
          Responsive Navigation Bar
        </CardTitle>
        <CardDescription>
          Navigation that automatically reorganizes based on screen size
        </CardDescription>
      </CardHeader>
      <CardContent>
        <nav className="nav-responsive bg-card border rounded-lg">
          <div className="flex items-center gap-fluid-sm">
            <div className="text-fluid-lg font-bold text-primary">ConnectX</div>
          </div>
          
          <div className="nav-mobile-first">
            <Button variant="ghost" size="sm" className="nav-item-mobile">
              <Monitor className="w-4 h-4 mr-2" />
              Desktop
            </Button>
            <Button variant="ghost" size="sm" className="nav-item-mobile">
              <Tablet className="w-4 h-4 mr-2" />
              Tablet
            </Button>
            <Button variant="ghost" size="sm" className="nav-item-mobile">
              <Smartphone className="w-4 h-4 mr-2" />
              Mobile
            </Button>
          </div>
          
          <div className="flex items-center gap-fluid-sm">
            <Badge variant="secondary">Responsive</Badge>
          </div>
        </nav>
      </CardContent>
    </Card>

    {/* Bottom Tab Navigation */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Smartphone className="w-5 h-5" />
          Mobile Bottom Tab Navigation
        </CardTitle>
        <CardDescription>
          Bottom tabs that appear on mobile devices for easy thumb navigation
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="nav-bottom-tabs bg-card border rounded-lg">
          <div className="nav-items">
            <Button variant="ghost" size="sm" className="flex flex-col items-center gap-1 h-auto py-2">
              <Monitor className="w-5 h-5" />
              <span className="text-fluid-xs">Home</span>
            </Button>
            <Button variant="ghost" size="sm" className="flex flex-col items-center gap-1 h-auto py-2">
              <Search className="w-5 h-5" />
              <span className="text-fluid-xs">Search</span>
            </Button>
            <Button variant="ghost" size="sm" className="flex flex-col items-center gap-1 h-auto py-2">
              <Users className="w-5 h-5" />
              <span className="text-fluid-xs">Clubs</span>
            </Button>
            <Button variant="ghost" size="sm" className="flex flex-col items-center gap-1 h-auto py-2">
              <MessageCircle className="w-5 h-5" />
              <span className="text-fluid-xs">Chat</span>
            </Button>
            <Button variant="ghost" size="sm" className="flex flex-col items-center gap-1 h-auto py-2">
              <User className="w-5 h-5" />
              <span className="text-fluid-xs">Profile</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>

    {/* Responsive Sidebar */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Layout className="w-5 h-5" />
          Responsive Sidebar
        </CardTitle>
        <CardDescription>
          Sidebar that transforms from fixed overlay on mobile to inline sidebar on desktop
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-fluid-md">
          <div className="sidebar-responsive bg-sidebar border rounded-lg p-fluid-md">
            <div className="text-fluid-lg font-semibold mb-fluid-md">Sidebar</div>
            <div className="space-fluid-sm">
              <div className="text-fluid-sm">• Navigation Item 1</div>
              <div className="text-fluid-sm">• Navigation Item 2</div>
              <div className="text-fluid-sm">• Navigation Item 3</div>
            </div>
          </div>
          
          <div className="flex-1 bg-muted/20 rounded-lg p-fluid-md">
            <div className="text-fluid-lg font-semibold mb-fluid-md">Main Content</div>
            <p className="text-fluid-sm text-muted-foreground">
              This content area shows how the sidebar automatically adapts its position and behavior 
              based on screen size. On mobile, it becomes an overlay; on desktop, it's inline.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
);

// Import missing icons
import { Search, Users, MessageCircle, User } from 'lucide-react';

export default ModernCSSDemo;
