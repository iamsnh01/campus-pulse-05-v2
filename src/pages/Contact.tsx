import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Mail, 
  Phone, 
  MapPin, 
  Clock, 
  Send, 
  MessageSquare, 
  Users, 
  Globe,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Star,
  Heart,
  Zap,
  Shield,
  Sparkles
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
  type: 'general' | 'support' | 'partnership' | 'feedback';
}

export const Contact = () => {
  const { toast } = useToast();
  const [formData, setFormData] = useState<ContactForm>({
    name: '',
    email: '',
    subject: '',
    message: '',
    type: 'general'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const contactTypes = [
    { 
      value: 'general', 
      label: 'General Inquiry', 
      icon: MessageSquare, 
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200'
    },
    { 
      value: 'support', 
      label: 'Technical Support', 
      icon: Zap, 
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200'
    },
    { 
      value: 'partnership', 
      label: 'Partnership', 
      icon: Users, 
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200'
    },
    { 
      value: 'feedback', 
      label: 'Feedback', 
      icon: Heart, 
      color: 'text-pink-600',
      bgColor: 'bg-pink-50',
      borderColor: 'border-pink-200'
    }
  ];

  const contactInfo = [
    {
      icon: Mail,
      title: 'Email Us',
      value: 'snh@tarslab.in',
      description: 'Get in touch via email',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200'
    },
    {
      icon: Phone,
      title: 'Call Us',
      value: '+91 8712393878',
      description: 'Speak with our team',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200'
    },
    {
      icon: MapPin,
      title: 'Visit Us',
      value: 'Campus Hub, University Ave',
      description: 'Drop by our office',
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200'
    },
    {
      icon: Clock,
      title: 'Business Hours',
      value: 'Mon-Fri: 9AM-6PM',
      description: 'We\'re here to help',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200'
    }
  ];

  const handleInputChange = (field: keyof ContactForm, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Simulate form submission
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setSubmitted(true);
      toast({
        title: "Message Sent! 🎉",
        description: "Thank you for reaching out. We'll get back to you within 24 hours.",
        variant: "default"
      });

      // Reset form after 3 seconds
      setTimeout(() => {
        setSubmitted(false);
        setFormData({
          name: '',
          email: '',
          subject: '',
          message: '',
          type: 'general'
        });
      }, 3000);

    } catch (error) {
      toast({
        title: "Oops! Something went wrong",
        description: "Please try again or contact us directly via email.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
          <CardContent className="p-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Message Sent Successfully!</h2>
            <p className="text-gray-600 mb-6">
              Thank you for reaching out to us. We've received your message and will get back to you within 24 hours.
            </p>
            <div className="space-y-3">
              <Button 
                onClick={() => setSubmitted(false)}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                Send Another Message
              </Button>
              <Link to="/">
                <Button variant="outline" className="w-full">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Home
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[hsl(240,10%,3.9%)] via-[hsl(240,10%,6%)] to-[hsl(240,10%,8%)]">
      {/* Header */}
              <header className="relative overflow-hidden bg-background shadow-sm border-b border-border">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 bg-gradient-to-r from-primary to-primary/70 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300 neon-glow">
                <Sparkles className="h-6 w-6 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                Connect X
              </span>
            </Link>
            
            <div className="flex items-center space-x-4">
              <Badge variant="secondary" className="bg-secondary text-secondary-foreground border-border">
                <Shield className="h-3 w-3 mr-1" />
                Support
              </Badge>
              <Link to="/">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Home
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        {/* Hero Section */}
        <div className="text-center mb-16 animate-in fade-in slide-in-from-top-4 duration-700">
          <Badge variant="secondary" className="mb-6 px-4 py-2 bg-primary text-primary-foreground border-primary neon-glow">
            <MessageSquare className="h-4 w-4 mr-2" />
            Get in Touch
          </Badge>
          
          <h1 className="text-4xl lg:text-6xl font-bold text-white mb-6 leading-tight">
            Let's Build Something
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/70 text-glow">
              Amazing Together
            </span>
          </h1>
          
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Have questions, ideas, or just want to chat? We'd love to hear from you. 
            Our team is here to help you succeed and make your campus experience extraordinary.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-12">
          {/* Contact Form */}
          <div className="lg:col-span-2">
            <Card className="shadow-xl border-0 bg-card/80 backdrop-blur-sm animate-in fade-in slide-in-from-left-4 duration-700 delay-200 card-connectx">
              <CardHeader className="text-center pb-8">
                <CardTitle className="text-3xl font-bold text-foreground">
                  Send us a Message
                </CardTitle>
                <p className="text-muted-foreground">
                  Fill out the form below and we'll get back to you as soon as possible.
                </p>
              </CardHeader>
              
              <CardContent className="p-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Contact Type Selection */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-foreground">What can we help you with?</label>
                    <div className="grid grid-cols-2 gap-3">
                      {contactTypes.map((type) => {
                        const Icon = type.icon;
                        return (
                          <button
                            key={type.value}
                            type="button"
                            onClick={() => handleInputChange('type', type.value)}
                            className={`p-4 rounded-lg border-2 transition-all duration-300 hover:scale-105 ${
                              formData.type === type.value
                                ? `${type.bgColor} ${type.borderColor} border-2`
                                : 'bg-muted border-border hover:border-primary'
                            }`}
                          >
                            <div className="flex items-center space-x-3">
                              <Icon className={`h-5 w-5 ${type.color}`} />
                              <span className="text-sm font-medium text-foreground">
                                {type.label}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Name and Email */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label htmlFor="name" className="text-sm font-medium text-foreground">
                        Full Name *
                      </label>
                      <Input
                        id="name"
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                        className="h-12 border-border bg-muted text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:ring-primary transition-all duration-300"
                        placeholder="Enter your full name"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label htmlFor="email" className="text-sm font-medium text-foreground">
                        Email Address *
                      </label>
                      <Input
                        id="email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => handleInputChange('email', e.target.value)}
                        className="h-12 border-border bg-muted text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:ring-primary transition-all duration-300"
                        placeholder="Enter your email"
                      />
                    </div>
                  </div>

                  {/* Subject */}
                  <div className="space-y-2">
                    <label htmlFor="subject" className="text-sm font-medium text-foreground">
                      Subject *
                    </label>
                    <Input
                      id="subject"
                      type="text"
                      required
                      value={formData.subject}
                      onChange={(e) => handleInputChange('subject', e.target.value)}
                      className="h-12 border-border bg-muted text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:ring-primary transition-all duration-300"
                      placeholder="What's this about?"
                    />
                  </div>

                  {/* Message */}
                  <div className="space-y-2">
                    <label htmlFor="message" className="text-sm font-medium text-foreground">
                      Message *
                    </label>
                    <Textarea
                      id="message"
                      required
                      rows={6}
                      value={formData.message}
                      onChange={(e) => handleInputChange('message', e.target.value)}
                      className="border-border bg-muted text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:ring-primary transition-all duration-300 resize-none"
                      placeholder="Tell us more about your inquiry..."
                    />
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-12 btn-connectx text-white font-semibold text-lg transition-all duration-300 hover:scale-105 disabled:hover:scale-100 disabled:opacity-70"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-3"></div>
                        Sending Message...
                      </>
                    ) : (
                      <>
                        <Send className="h-5 w-5 mr-2" />
                        Send Message
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Contact Information */}
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-700 delay-300">
            {/* Contact Cards */}
            {contactInfo.map((info, index) => {
              const Icon = info.icon;
              return (
                <Card 
                  key={info.title}
                  className={`${info.bgColor} ${info.borderColor} border-2 hover:shadow-lg transition-all duration-300 hover:scale-105 animate-in fade-in slide-in-from-right-4 duration-700`}
                  style={{ animationDelay: `${(index + 1) * 0.1}s` }}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <div className={`w-12 h-12 ${info.bgColor} rounded-lg flex items-center justify-center flex-shrink-0`}>
                        <Icon className={`h-6 w-6 ${info.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 mb-1">
                          {info.title}
                        </h3>
                        <p className="text-gray-700 font-medium mb-1">
                          {info.value}
                        </p>
                        <p className="text-sm text-gray-500">
                          {info.description}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {/* Additional Info Card */}
            <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200 hover:shadow-lg transition-all duration-300 hover:scale-105 animate-in fade-in slide-in-from-right-4 duration-700 delay-500">
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Star className="h-6 w-6 text-purple-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">
                    Response Time
                  </h3>
                  <p className="text-sm text-gray-600 mb-3">
                    We typically respond within 24 hours during business days.
                  </p>
                  <Badge variant="secondary" className="bg-purple-100 text-purple-700 border-purple-200">
                    <Clock className="h-3 w-3 mr-1" />
                    Fast Response
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* FAQ Section */}
        <section className="mt-24 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-[hsl(240,5%,65%)] max-w-2xl mx-auto">
              Quick answers to common questions. Can't find what you're looking for? 
              Just send us a message above!
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {[
              {
                question: "How quickly do you respond to inquiries?",
                answer: "We typically respond within 24 hours during business days. For urgent matters, please call us directly."
              },
              {
                question: "Can I schedule a meeting with your team?",
                answer: "Absolutely! Just mention your preferred time in your message and we'll coordinate a meeting that works for everyone."
              },
              {
                question: "Do you offer technical support for students?",
                answer: "Yes! We provide comprehensive technical support for all students using our platform. Just select 'Technical Support' when sending your message."
              },
              {
                question: "How can I partner with Connect X?",
                answer: "We're always open to partnerships! Select 'Partnership' in your message and tell us about your ideas for collaboration."
              }
            ].map((faq, index) => (
              <Card 
                key={index}
                className="hover:shadow-lg transition-all duration-300 hover:scale-105 animate-in fade-in slide-in-from-bottom-4 duration-700 card-connectx"
                style={{ animationDelay: `${(index + 1) * 0.1}s` }}
              >
                <CardContent className="p-6">
                  <h3 className="font-semibold text-white mb-3">
                    {faq.question}
                  </h3>
                  <p className="text-[hsl(240,5%,65%)] text-sm leading-relaxed">
                    {faq.answer}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[hsl(240,10%,3.9%)] text-white py-12 mt-24 border-t border-[hsl(240,10%,12%)]">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center space-x-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-r from-[hsl(210,100%,50%)] to-[hsl(264,83%,70%)] rounded-lg flex items-center justify-center neon-glow">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <span className="text-xl font-bold">Connect X</span>
          </div>
          
          <p className="text-[hsl(240,5%,65%)] mb-6 max-w-2xl mx-auto">
            Building the future of campus life, one connection at a time. 
            Join thousands of students who are already transforming their university experience.
          </p>
          
          <div className="flex items-center justify-center space-x-6 text-sm text-[hsl(240,5%,65%)]">
            <Link to="/" className="hover:text-[hsl(210,100%,50%)] transition-colors">
              Home
            </Link>
            <Link to="/auth" className="hover:text-[hsl(210,100%,50%)] transition-colors">
              Join Now
            </Link>
            <Link to="/demo" className="hover:text-[hsl(210,100%,50%)] transition-colors">
              View Demo
            </Link>
          </div>
          
          <div className="mt-8 pt-8 border-t border-[hsl(240,10%,12%)]">
            <p className="text-[hsl(240,5%,45%)] text-sm">
              © 2024 Connect X. All rights reserved. | Made with ❤️ for students worldwide
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Contact;
