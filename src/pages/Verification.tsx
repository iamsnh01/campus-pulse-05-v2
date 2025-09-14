import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/ui/layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Shield, 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  Camera, 
  FileText, 
  Mail, 
  Users, 
  UserPlus,
  Lock, 
  Zap, 
  Star,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Eye,
  Fingerprint,
  Smartphone,
  GraduationCap,
  Building,
  Globe,
  Award,
  TrendingUp,
  Check
} from 'lucide-react';
import { LiveUserCounter } from '@/components/LiveUserCounter';

export const Verification = () => {
  const [activeTab, setActiveTab] = useState('overview');

  const verificationSteps = [
    {
      step: 1,
      title: "Student ID Upload",
      description: "Upload a clear photo of your valid student ID card",
      icon: FileText,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      details: [
        "Must be current and valid",
        "Clear, readable text and photo",
        "Shows your name and student number",
        "From an accredited institution"
      ]
    },
    {
      step: 2,
      title: "Face Matching Technology",
      description: "AI-powered verification to prevent impersonation",
      icon: Camera,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      details: [
        "Take a clear selfie photo",
        "AI compares with your ID photo",
        "99.9% accuracy rate",
        "Instant verification results"
      ]
    },
    {
      step: 3,
      title: "Email Confirmation",
      description: "Verify your official university email address",
      icon: Mail,
      color: "text-green-600",
      bgColor: "bg-green-50",
      details: [
        "Must be .edu domain",
        "Receive verification code",
        "One-time setup process",
        "Secure email verification"
      ]
    }
  ];

  const securityFeatures = [
    {
      icon: Lock,
      title: "End-to-End Encryption",
      description: "All verification data is encrypted using military-grade AES-256 encryption"
    },
    {
      icon: Shield,
      title: "GDPR Compliant",
      description: "Your data is protected under strict privacy regulations and data protection laws"
    },
    {
      icon: Eye,
      title: "Zero Data Sharing",
      description: "We never share your verification documents with third parties"
    },
    {
      icon: Fingerprint,
      title: "Biometric Security",
      description: "Advanced facial recognition technology ensures only real students can join"
    }
  ];

  const benefits = [
    {
      icon: Users,
      title: "Exclusive Community",
      description: "Connect only with verified students from accredited institutions"
    },
    {
      icon: Award,
      title: "Trust & Credibility",
      description: "Build your professional network with verified academic credentials"
    },
    {
      icon: TrendingUp,
      title: "Career Opportunities",
      description: "Access exclusive internships, job postings, and mentorship programs"
    },
    {
      icon: Globe,
      title: "Global Network",
      description: "Connect with students from top universities worldwide"
    }
  ];

  const faqs = [
    {
      question: "How long does verification take?",
      answer: "Most verifications are completed within 2-4 hours. Complex cases may take up to 24 hours."
    },
    {
      question: "What if my verification is rejected?",
      answer: "You'll receive detailed feedback on why it was rejected. You can re-submit with corrected documents."
    },
    {
      question: "Is my data safe?",
      answer: "Yes! We use enterprise-grade security and never store sensitive documents permanently."
    },
    {
      question: "Can I use a different email?",
      answer: "You must use your official university email (.edu domain) for verification."
    },
    {
      question: "What if I don't have a student ID?",
      answer: "Contact our support team. We accept alternative documents like enrollment letters or transcripts."
    },
    {
      question: "Is verification free?",
      answer: "Yes! Student verification is completely free and always will be."
    }
  ];

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-[hsl(240,10%,3.9%)] via-[hsl(240,10%,6%)] to-[hsl(240,10%,8%)]">
        {/* Header */}
        <header className="relative overflow-hidden bg-background shadow-sm border-b border-border">
          <div className="container mx-auto px-4 py-6">
            <div className="flex items-center justify-between">
              <Link to="/" className="flex items-center space-x-3 group">
                <ArrowLeft className="h-5 w-5 text-foreground group-hover:text-primary transition-colors" />
                <span className="text-foreground group-hover:text-primary transition-colors">Back to Home</span>
              </Link>
              
              <div className="flex items-center space-x-3">
                <Shield className="h-8 w-8 text-primary" />
                <span className="text-xl font-bold text-foreground">Verification Center</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="container mx-auto px-4 py-12">
          {/* Hero Section */}
          <div className="text-center mb-16 animate-in fade-in slide-in-from-top-4 duration-700">
            <Badge variant="secondary" className="mb-6 px-4 py-2 bg-primary text-primary-foreground border-primary neon-glow">
              <Shield className="h-4 w-4 mr-2" />
              Military-Grade Security
            </Badge>
            
            <h1 className="text-4xl lg:text-6xl font-bold text-white mb-6 leading-tight">
              Student Verification
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/70 text-glow">
                Made Simple
              </span>
            </h1>
            
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Join the most exclusive student network with our advanced verification system. 
              No fakes. No bots. Just real students building real connections.
            </p>
            
            {/* Live User Counter */}
            <div className="mt-8 mb-12">
              <div className="text-center mb-6">
                <h3 className="text-lg font-semibold text-muted-foreground mb-2">
                  🚀 Watch Our Community Grow in Real-Time
                </h3>
                <p className="text-sm text-muted-foreground/70">
                  See how many students are joining and getting verified right now!
                </p>
              </div>
              <LiveUserCounter />
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex justify-center mb-12">
            <div className="bg-muted rounded-lg p-1 border border-border">
              {[
                { id: 'overview', label: 'Overview', icon: Eye },
                { id: 'process', label: 'Process', icon: Zap },
                { id: 'security', label: 'Security', icon: Shield },
                { id: 'benefits', label: 'Benefits', icon: Star },
                { id: 'faq', label: 'FAQ', icon: Users }
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-6 py-3 rounded-md transition-all duration-300 flex items-center space-x-2 ${
                      activeTab === tab.id
                        ? 'bg-primary text-primary-foreground shadow-lg'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/80'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Content */}
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {activeTab === 'overview' && (
              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div>
                  <h2 className="text-3xl font-bold text-foreground mb-6">
                    Why Verification Matters
                  </h2>
                  <p className="text-lg text-muted-foreground mb-8">
                    In today's digital world, authenticity is everything. Our verification system ensures that 
                    every member of Connect X is a real student from a real institution, creating a trusted 
                    environment for meaningful connections and opportunities.
                  </p>
                  
                  <div className="space-y-4 mb-8">
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="h-6 w-6 text-green-400" />
                      <span className="text-foreground">100% Verified Students</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="h-6 w-6 text-green-400" />
                      <span className="text-foreground">AI-Powered Security</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="h-6 w-6 text-green-400" />
                      <span className="text-foreground">Instant Verification</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="h-6 w-6 text-green-400" />
                      <span className="text-foreground">Privacy First</span>
                    </div>
                  </div>
                  
                  {/* Community Growth Stats */}
                  <div className="mb-8 p-4 bg-muted rounded-lg border border-border">
                    <h4 className="text-lg font-semibold text-foreground mb-3 flex items-center">
                      <TrendingUp className="h-5 w-5 mr-2 text-primary" />
                      Community Growth
                    </h4>
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary">
                          <UserPlus className="h-6 w-6 mx-auto mb-1" />
                        </div>
                        <div className="text-sm text-muted-foreground">New Members</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-400">
                          <Users className="h-6 w-6 mx-auto mb-1" />
                        </div>
                        <div className="text-sm text-muted-foreground">Total Verified</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-400">
                          <Shield className="h-6 w-6 mx-auto mb-1" />
                        </div>
                        <div className="text-sm text-muted-foreground">Security Level</div>
                      </div>
                    </div>
                  </div>
                  
                  <Link to="/student-verification">
                    <Button size="lg" className="btn-connectx text-white hover:scale-105 transition-transform duration-300 neon-glow">
                      Start Verification
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </Link>
                </div>
                
                <div className="relative">
                  <div className="w-full h-96 bg-gradient-to-br from-white via-blue-50 to-purple-50 rounded-2xl shadow-elegant p-8 border border-blue-100">
                    <div className="text-center">
                      <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                        <Shield className="h-10 w-10 text-white" />
                      </div>
                      <h3 className="text-2xl font-bold text-gray-800 mb-2">VERIFICATION SUCCESS</h3>
                      <p className="text-gray-600 mb-6">Your gateway to Connect X</p>
                      
                      <div className="space-y-3 mb-6">
                        <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-blue-100">
                          <span className="text-sm font-medium text-gray-700">Student ID</span>
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        </div>
                        <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-blue-100">
                          <span className="text-sm font-medium text-gray-700">Face Match</span>
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        </div>
                        <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-blue-100">
                          <span className="text-sm font-medium text-gray-700">Email Verified</span>
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        </div>
                      </div>
                      
                      <div className="inline-flex items-center px-4 py-2 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                        Access Granted
                      </div>
                    </div>
                  </div>
                  
                  <div className="absolute -top-4 -right-4 w-16 h-16 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center shadow-lg animate-bounce">
                    <Check className="h-8 w-8 text-white" />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'process' && (
              <div className="space-y-12">
                <div className="text-center mb-12">
                  <h2 className="text-3xl font-bold text-foreground mb-4">3-Step Verification Process</h2>
                  <p className="text-lg text-muted-foreground">Simple, secure, and completed in minutes</p>
                </div>
                
                <div className="grid md:grid-cols-3 gap-8">
                  {verificationSteps.map((step, index) => {
                    const Icon = step.icon;
                    return (
                      <Card key={step.step} className="bg-card border-border hover:border-primary transition-all duration-300 hover:scale-105">
                        <CardHeader className="text-center pb-4">
                          <div className={`w-16 h-16 ${step.bgColor} rounded-full flex items-center justify-center mx-auto mb-4`}>
                            <Icon className={`h-8 w-8 ${step.color}`} />
                          </div>
                          <CardTitle className="text-foreground">
                            Step {step.step}: {step.title}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-muted-foreground mb-6 text-center">
                            {step.description}
                          </p>
                          
                          <div className="space-y-3">
                            {step.details.map((detail, idx) => (
                              <div key={idx} className="flex items-start space-x-3">
                                <CheckCircle className="h-4 w-4 text-green-400 mt-1 flex-shrink-0" />
                                <span className="text-sm text-foreground">{detail}</span>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
                
                <div className="text-center">
                  <Link to="/student-verification">
                    <Button size="lg" className="btn-connectx text-white hover:scale-105 transition-transform duration-300 neon-glow">
                      Begin Verification Process
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </Link>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-12">
                <div className="text-center mb-12">
                  <h2 className="text-3xl font-bold text-foreground mb-4">Enterprise-Grade Security</h2>
                  <p className="text-lg text-muted-foreground">Your data is protected with military-grade encryption and security protocols</p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-8">
                  {securityFeatures.map((feature, index) => {
                    const Icon = feature.icon;
                    return (
                      <Card key={index} className="bg-card border-border hover:border-primary transition-all duration-300">
                        <CardContent className="p-6">
                          <div className="flex items-start space-x-4">
                            <div className="w-12 h-12 bg-primary/20 rounded-lg flex items-center justify-center flex-shrink-0">
                              <Icon className="h-6 w-6 text-primary" />
                            </div>
                            <div>
                              <h3 className="text-lg font-semibold text-foreground mb-2">
                                {feature.title}
                              </h3>
                              <p className="text-muted-foreground">
                                {feature.description}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
                
                <div className="bg-card rounded-2xl p-8 border border-border">
                  <div className="text-center">
                    <Shield className="h-16 w-16 text-primary mx-auto mb-4" />
                    <h3 className="text-2xl font-bold text-foreground mb-4">Trusted by Leading Universities</h3>
                    <p className="text-lg text-muted-foreground mb-6">
                      Our verification system is used by top institutions worldwide, ensuring the highest standards of security and reliability.
                    </p>
                    <div className="flex justify-center space-x-8 text-muted-foreground/70">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary">99.9%</div>
                        <div className="text-sm">Accuracy Rate</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary">256-bit</div>
                        <div className="text-sm">Encryption</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary">24/7</div>
                        <div className="text-sm">Monitoring</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'benefits' && (
              <div className="space-y-12">
                <div className="text-center mb-12">
                  <h2 className="text-3xl font-bold text-white mb-4">Why Get Verified?</h2>
                  <p className="text-lg text-[hsl(240,5%,65%)]">Unlock exclusive features and opportunities available only to verified students</p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-8">
                  {benefits.map((benefit, index) => {
                    const Icon = benefit.icon;
                    return (
                      <Card key={index} className="bg-[hsl(240,10%,6%)] border-[hsl(240,10%,12%)] hover:border-[hsl(210,100%,50%)] transition-all duration-300 hover:scale-105">
                        <CardContent className="p-6">
                          <div className="flex items-start space-x-4">
                            <div className="w-12 h-12 bg-gradient-to-br from-[hsl(210,100%,50%)] to-[hsl(264,83%,70%)] rounded-lg flex items-center justify-center flex-shrink-0">
                              <Icon className="h-6 w-6 text-white" />
                            </div>
                            <div>
                              <h3 className="text-lg font-semibold text-white mb-2">
                                {benefit.title}
                              </h3>
                              <p className="text-[hsl(240,5%,65%)]">
                                {benefit.description}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
                
                <div className="text-center">
                  <div className="bg-gradient-to-r from-[hsl(210,100%,50%)] to-[hsl(264,83%,70%)] rounded-2xl p-8 text-white">
                    <h3 className="text-2xl font-bold mb-4">Ready to Join the Elite?</h3>
                    <p className="text-lg mb-6 opacity-90">
                      Become part of the most exclusive student network and unlock opportunities that will shape your future.
                    </p>
                    
                    {/* Live Community Stats */}
                    <div className="mb-6 p-4 bg-white/10 rounded-lg">
                      <h4 className="text-lg font-semibold mb-3">Live Community Statistics</h4>
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div>
                          <div className="text-2xl font-bold text-yellow-300">📈</div>
                          <div className="text-sm opacity-90">Total Members</div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-green-300">🟢</div>
                          <div className="text-sm opacity-90">Online Now</div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-blue-300">➕</div>
                          <div className="text-sm opacity-90">Joining Today</div>
                        </div>
                      </div>
                    </div>
                    
                    <Link to="/student-verification">
                      <Button size="lg" variant="secondary" className="bg-white text-[hsl(210,100%,50%)] hover:bg-white/90">
                        Start Verification Now
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'faq' && (
              <div className="space-y-8">
                <div className="text-center mb-12">
                  <h2 className="text-3xl font-bold text-white mb-4">Frequently Asked Questions</h2>
                  <p className="text-lg text-[hsl(240,5%,65%)]">Everything you need to know about student verification</p>
                </div>
                
                <div className="grid gap-6 max-w-4xl mx-auto">
                  {faqs.map((faq, index) => (
                    <Card key={index} className="bg-[hsl(240,10%,6%)] border-[hsl(240,10%,12%)]">
                      <CardContent className="p-6">
                        <h3 className="text-lg font-semibold text-white mb-3">
                          {faq.question}
                        </h3>
                        <p className="text-[hsl(240,5%,65%)]">
                          {faq.answer}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                
                <div className="text-center">
                  <p className="text-[hsl(240,5%,65%)] mb-4">
                    Still have questions? We're here to help!
                  </p>
                  <Link to="/contact">
                    <Button variant="outline" className="border-[hsl(210,100%,50%)] text-[hsl(210,100%,50%)] hover:bg-[hsl(210,100%,50%)] hover:text-white">
                      Contact Support
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </Layout>
  );
};

export default Verification;
