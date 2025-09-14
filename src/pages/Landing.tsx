import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Shield, 
  Users, 
  TrendingUp, 
  MessageSquare, 
  Trophy, 
  Zap,
  CheckCircle,
  Star,
  ArrowRight,
  Sparkles,
  Camera,
  Check
} from 'lucide-react';
import heroImage from '@/assets/hero-image.jpg';
import collaborationImage from '@/assets/collaboration-image.jpg';
import verificationImage from '@/assets/verification-image.jpg';
import { LiveUserCounter } from '@/components/LiveUserCounter';

const features = [
  {
    icon: Shield,
    title: 'Verified Students Only',
    description: 'ID verification + face matching ensures an exclusive, authentic community',
    color: 'text-success'
  },
  {
    icon: Users,
    title: 'Smart Matchmaking',
    description: 'AI-powered connections based on interests, skills, and academic goals',
    color: 'text-primary'
  },
  {
    icon: TrendingUp,
    title: 'Career Growth',
    description: 'Track progress, share achievements, and connect with industry leaders',
    color: 'text-warning'
  },
  {
    icon: MessageSquare,
    title: 'Social Layer',
    description: 'Stories, reels, private DMs, and community channels for every interest',
    color: 'text-primary-glow'
  },
  {
    icon: Camera,
    title: 'Lens of Truth',
    description: 'Share authentic moments, compete on leaderboards, and earn epic badges',
    color: 'text-purple-500'
  },
  {
    icon: Trophy,
    title: 'Top 1% Zone',
    description: 'Exclusive access to masterclasses, AMAs, and elite student content',
    color: 'text-destructive'
  },
  {
    icon: Zap,
    title: 'Club Management',
    description: 'Powerful tools for societies, hackathons, events, and organization growth',
    color: 'text-success'
  }
];



export const Landing = () => {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-connectx">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(240,10%,3.9%)] via-[hsl(240,10%,6%)] to-[hsl(264,83%,70%)] opacity-95"></div>
        <div className="container relative z-10 px-4 py-12 sm:py-20 lg:py-32">
          <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 items-center">
            <div className="text-center lg:text-left animate-fade-up">
              <Badge variant="secondary" className="mb-4 sm:mb-6 px-3 sm:px-4 py-1.5 sm:py-2 bg-primary text-primary-foreground border-primary neon-glow text-xs sm:text-sm">
                <Sparkles className="h-3 w-3 sm:h-4 sm:w-4 mr-1.5 sm:mr-2" />
                For Verified College Students Only
              </Badge>
              
              <h1 className="text-2xl sm:text-4xl lg:text-6xl font-bold text-white mb-4 sm:mb-6 leading-tight">
                The Digital
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/70 text-glow">
                  Operating System
                </span>
                for Campus Life
              </h1>
              
              <p className="text-base sm:text-xl text-white/90 mb-6 sm:mb-8 max-w-2xl">
                From memes to mentorship, from DMs to developer teams. Connect, create, 
                collaborate, and accelerate your career in the most exclusive student network.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center lg:justify-start">
                <Link to="/auth">
                  <Button size="lg" className="w-full sm:w-auto btn-connectx text-white hover:scale-105 transition-transform duration-300 neon-glow text-sm sm:text-base">
                    Get Started
                    <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                </Link>
                <Link to="/demo">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto border-primary text-primary hover:bg-primary hover:text-primary-foreground transition-all duration-300 neon-glow text-sm sm:text-base">
                    View Demo
                  </Button>
                </Link>
              </div>
            </div>
            
            <div className="animate-scale-in">
              <img 
                src={heroImage} 
                alt="Students collaborating" 
                className="rounded-2xl shadow-glow"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Live Stats Section */}
      <section className="py-16 bg-gradient-dark">
        <div className="container px-4">
          <div className="text-center mb-12">
            <h2 className="text-2xl lg:text-3xl font-bold text-white mb-4">
              Live Community Statistics
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Watch our community grow in real-time. See how many students are joining right now!
            </p>
          </div>
          <LiveUserCounter />
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gradient-secondary">
        <div className="container px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-5xl font-bold text-foreground mb-6">
              Everything You Need to
              <span className="block text-primary">Dominate Campus Life</span>
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Purpose-built features that transform how students connect, grow, and succeed together.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card key={index} className="group hover:shadow-elegant transition-all duration-300 animate-fade-up" style={{ animationDelay: `${index * 0.1}s` }}>
                  <CardContent className="p-6">
                    <div className={cn("h-12 w-12 rounded-lg bg-gradient-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform", feature.color)}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-xl font-semibold mb-3">
                      {feature.title}
                    </h3>
                    <p className="text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Verification Section */}
      <section className="py-20">
        <div className="container px-4">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="animate-fade-up">
              <Badge variant="outline" className="mb-6">
                <Shield className="h-4 w-4 mr-2" />
                Military-Grade Security
              </Badge>
              
              <h2 className="text-3xl lg:text-4xl font-bold mb-6">
                Verified Students Only.
                <span className="block text-primary">No Fakes. No Bots.</span>
              </h2>
              
              <div className="space-y-4 mb-8">
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-success mt-1" />
                  <div>
                    <p className="font-medium">Student ID Verification</p>
                    <p className="text-sm text-muted-foreground">Upload valid student ID for instant verification</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-success mt-1" />
                  <div>
                    <p className="font-medium">Face Matching Technology</p>
                    <p className="text-sm text-muted-foreground">AI-powered face verification prevents impersonation</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-success mt-1" />
                  <div>
                    <p className="font-medium">.edu Email Confirmation</p>
                    <p className="text-sm text-muted-foreground">Official university email verification required</p>
                  </div>
                </div>
              </div>
              
              <Link to="/verification">
                <Button className="bg-success hover:bg-success/90">
                  Learn About Verification
                  <Shield className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
            
            <div className="animate-scale-in">
              <div className="relative">
                {/* Modern Verification Card Design */}
                <div className="w-full h-80 bg-gradient-to-br from-white via-blue-50 to-purple-50 rounded-2xl shadow-elegant p-8 border border-blue-100">
                  <div className="text-center">
                    {/* Header */}
                    <div className="mb-6">
                      <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg">
                        <Shield className="h-8 w-8 text-white" />
                      </div>
                      <h3 className="text-lg font-bold text-gray-800">STUDENT VERIFICATION</h3>
                      <p className="text-sm text-gray-600">Secure • Fast • Reliable</p>
                    </div>
                    
                    {/* Verification Steps */}
                    <div className="space-y-3 mb-6">
                      <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-blue-100">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                            <span className="text-blue-600 font-bold text-sm">1</span>
                          </div>
                          <span className="text-sm font-medium text-gray-700">Upload ID</span>
                        </div>
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      </div>
                      
                      <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-blue-100">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3">
                            <span className="text-purple-600 font-bold text-sm">2</span>
                          </div>
                          <span className="text-sm font-medium text-gray-700">Face Match</span>
                        </div>
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      </div>
                      
                      <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-blue-100">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                            <span className="text-green-600 font-bold text-sm">3</span>
                          </div>
                          <span className="text-sm font-medium text-gray-700">Email Verify</span>
                        </div>
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      </div>
                    </div>
                    
                    {/* Status Badge */}
                    <div className="inline-flex items-center px-4 py-2 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                      Verification Active
                    </div>
                  </div>
                </div>
                
                {/* Floating Elements */}
                <div className="absolute -top-4 -right-4 w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center shadow-lg animate-bounce">
                  <Check className="h-6 w-6 text-white" />
                </div>
                <div className="absolute -bottom-4 -left-4 w-10 h-10 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                  <Shield className="h-5 w-5 text-white" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-primary text-white">
        <div className="container px-4 text-center">
          <div className="max-w-3xl mx-auto animate-fade-up">
            <h2 className="text-3xl lg:text-5xl font-bold mb-6">
              Ready to Transform Your Campus Experience?
            </h2>
            <p className="text-xl text-white/90 mb-8">
              Join thousands of verified students who are already building their future.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth">
                <Button size="lg" variant="secondary" className="bg-white text-primary hover:bg-white/90">
                  Join Now
                  <Star className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link to="/contact">
                <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10">
                  Contact Us
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-background border-t">
        <div className="container px-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              © 2024 Connect X. All rights reserved.
            </p>
            <Link to="/admin/login" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

function cn(...inputs: (string | undefined | null | false)[]) {
  return inputs.filter(Boolean).join(' ');
}

