import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Menu, X, Home, Search, Users, MessageCircle, User, Settings, Plus, Star, Heart, ChevronDown } from 'lucide-react';

export const ProgressiveEnhancementDemo: React.FC = () => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accordionOpen, setAccordionOpen] = useState<string | null>(null);

  const toggleAccordion = (id: string) => {
    setAccordionOpen(accordionOpen === id ? null : id);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted p-fluid-md">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-fluid-2xl">
          <h1 className="text-fluid-4xl font-bold bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
            Progressive Enhancement & Touch-Friendly Design
          </h1>
          <p className="text-fluid-lg text-muted-foreground mt-fluid-md max-w-4xl mx-auto">
            Experience advanced responsive design patterns with progressive enhancement, 
            collapsible navigation, touch-friendly elements, and intelligent content prioritization.
          </p>
        </div>

        {/* Progressive Enhancement Demo */}
        <Card className="card-connectx mb-fluid-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Progressive Enhancement Container
            </CardTitle>
            <CardDescription>
              Watch how this container progressively enhances its layout across different screen sizes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="progressive-enhancement bg-accent/20 rounded-lg p-fluid-md">
              <div className="text-center">
                <div className="text-fluid-lg font-semibold mb-fluid-sm">Mobile-First Design</div>
                <p className="text-fluid-sm text-muted-foreground">
                  This container starts with a simple block layout on mobile and progressively enhances to a flexbox layout with increasing complexity on larger screens.
                </p>
                <Badge className="mt-fluid-sm" variant="secondary">
                  Resize your browser to see the progression
                </Badge>
              </div>
              
              <div className="text-center">
                <div className="text-fluid-lg font-semibold mb-fluid-sm">Responsive Behavior</div>
                <p className="text-fluid-sm text-muted-foreground">
                  • Mobile: Single column, stacked layout<br/>
                  • Tablet: Flexbox with 1rem gaps<br/>
                  • Desktop: Centered alignment<br/>
                  • Large: Space-between justification
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Collapsible Navigation Demo */}
        <Card className="card-connectx mb-fluid-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Menu className="w-5 h-5" />
              Collapsible Navigation System
            </CardTitle>
            <CardDescription>
              Navigation that automatically adapts from horizontal bars to mobile hamburger menus
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="nav-collapsible bg-card border rounded-lg">
              {/* Mobile Hamburger Button */}
              <button
                className="nav-hamburger"
                onClick={() => setMobileNavOpen(!mobileNavOpen)}
                aria-label="Toggle navigation menu"
              >
                <div className={`nav-hamburger-icon ${mobileNavOpen ? 'active' : ''}`}></div>
              </button>

              {/* Desktop Navigation */}
              <nav className="nav-desktop p-fluid-md">
                <div className="flex items-center gap-fluid-lg">
                  <div className="text-fluid-lg font-bold text-primary">ConnectX</div>
                  <div className="flex items-center gap-fluid-md">
                    <Button variant="ghost" size="sm" className="nav-item-mobile">
                      <Home className="w-4 h-4 mr-2" />
                      Home
                    </Button>
                    <Button variant="ghost" size="sm" className="nav-item-mobile">
                      <Search className="w-4 h-4 mr-2" />
                      Search
                    </Button>
                    <Button variant="ghost" size="sm" className="nav-item-mobile">
                      <Users className="w-4 h-4 mr-2" />
                      Users
                    </Button>
                  </div>
                  <Badge variant="secondary">Desktop</Badge>
                </div>
              </nav>

              {/* Mobile Navigation Overlay */}
              <nav className={`nav-mobile ${mobileNavOpen ? 'active' : ''}`}>
                <div className="p-fluid-lg">
                  <div className="flex items-center justify-between mb-fluid-lg">
                    <div className="text-fluid-xl font-bold text-primary">ConnectX</div>
                    <button
                      onClick={() => setMobileNavOpen(false)}
                      className="p-2 rounded-lg hover:bg-accent"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                  
                  <div className="space-fluid-md">
                    <Button variant="ghost" size="lg" className="w-full justify-start nav-item-mobile">
                      <Home className="w-5 h-5 mr-3" />
                      Home
                    </Button>
                    <Button variant="ghost" size="lg" className="w-full justify-start nav-item-mobile">
                      <Search className="w-5 h-5 mr-3" />
                      Search
                    </Button>
                    <Button variant="ghost" size="lg" className="w-full justify-start nav-item-mobile">
                      <Users className="w-5 h-5 mr-3" />
                      Users
                    </Button>
                  </div>
                </div>
              </nav>
            </div>
          </CardContent>
        </Card>

        {/* Touch-Friendly Elements Demo */}
        <Card className="card-connectx mb-fluid-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="w-5 h-5" />
              Touch-Friendly Elements
            </CardTitle>
            <CardDescription>
              All interactive elements meet minimum 44px touch target requirements
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-fluid-md">
              <button className="btn-touch bg-primary text-primary-foreground">
                Primary Button
              </button>
              <button className="btn-touch bg-secondary text-secondary-foreground">
                Secondary Button
              </button>
              <button className="btn-touch bg-accent text-accent-foreground">
                Accent Button
              </button>
              <button className="btn-touch bg-destructive text-destructive-foreground">
                Destructive Button
              </button>
              <button className="btn-touch bg-outline border border-input">
                Outline Button
              </button>
              <button className="btn-touch bg-ghost">
                Ghost Button
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Content Prioritization Demo */}
        <Card className="card-connectx mb-fluid-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="w-5 h-5" />
              Content Prioritization
            </CardTitle>
            <CardDescription>
              Most important content appears first on mobile with secondary content accessible through interactions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="content-priority">
              <div className="content-primary bg-primary/10 rounded-lg p-fluid-md">
                <h3 className="text-fluid-lg font-semibold mb-fluid-sm">Primary Content</h3>
                <p className="text-fluid-sm text-muted-foreground">
                  This is the most important content that's always visible on all devices.
                </p>
                <Badge className="mt-fluid-sm" variant="default">Always Visible</Badge>
              </div>
              
              <div className="content-secondary bg-secondary/10 rounded-lg p-fluid-md">
                <h3 className="text-fluid-lg font-semibold mb-fluid-sm">Secondary Content</h3>
                <p className="text-fluid-sm text-muted-foreground">
                  This content is hidden on mobile but visible on tablet and desktop.
                </p>
                <Badge className="mt-fluid-sm" variant="secondary">Tablet+</Badge>
              </div>
              
              <div className="content-tertiary bg-accent/10 rounded-lg p-fluid-md">
                <h3 className="text-fluid-lg font-semibold mb-fluid-sm">Tertiary Content</h3>
                <p className="text-fluid-sm text-muted-foreground">
                  This content is only visible on desktop screens.
                </p>
                <Badge className="mt-fluid-sm" variant="outline">Desktop Only</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Technical Implementation Demo */}
        <Card className="card-connectx">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Technical Implementation
            </CardTitle>
            <CardDescription>
              Advanced CSS techniques including strategic breakpoints and dynamic layouts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-fluid-lg">
              <div>
                <h4 className="text-fluid-lg font-semibold mb-fluid-sm">Mobile-First Grid System</h4>
                <div className="mobile-grid">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Card key={i} className="card-connectx hover:scale-105 transition-transform">
                      <CardContent className="p-fluid-md text-center">
                        <div className="text-fluid-lg font-semibold mb-fluid-sm">Item {i + 1}</div>
                        <p className="text-fluid-sm text-muted-foreground">
                          This item automatically adjusts its grid position based on available screen width.
                        </p>
                        <Badge className="mt-fluid-sm" variant="outline">
                          Grid Item
                        </Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
              
              <div>
                <h4 className="text-fluid-lg font-semibold mb-fluid-sm">Dynamic Layouts</h4>
                <div className="dynamic-layout">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="bg-accent/20 rounded-lg p-fluid-md text-center">
                      <div className="text-fluid-sm font-medium">Dynamic Item {i + 1}</div>
                      <div className="text-fluid-xs text-muted-foreground">
                        Automatically adjusts columns and spacing
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ProgressiveEnhancementDemo;
