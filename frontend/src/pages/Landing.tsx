import { Link } from 'react-router-dom';
import { ArrowRight, Users, Shield, Lock, MessageCircle, GraduationCap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/Button';

export function Landing() {
  const { register, isAuthenticated, isLoading } = useAuth();

  const handleJoin = (department: string, academicYear: string) => {
    void register(department, academicYear);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-slate-900 to-navy-900">
      <nav className="flex items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold">
            CV
          </div>
          <span className="text-xl font-bold text-white tracking-tight">CampusVerse</span>
        </div>
        <div className="hidden md:flex items-center gap-6">
          <Link to="/dashboard" className="text-sm text-slate-300 hover:text-white transition-colors bg-slate-800 px-4 py-2 rounded-xl">
            Join Community
          </Link>
          <Link to="/dashboard" className="text-sm text-slate-300 hover:text-white transition-colors">
            Explore Community
          </Link>
        </div>
      </nav>

      <section className="px-6 py-20 md:py-32 text-center max-w-4xl mx-auto">
        <h1 className="text-5xl md:text-7xl font-bold text-white text-balance mb-6 leading-tight">
          Your Campus.{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
            Your Identity.
          </span>{' '}
          Your Conversations.
        </h1>
        <p className="text-lg md:text-xl text-slate-400 mb-10 max-w-2xl mx-auto leading-relaxed">
          Meet your campus community, share thoughts, make friends and join
          conversations. No real names. Just your anonymous character identity.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Button
            size="lg"
            onClick={() => {}}
            disabled={isLoading || isAuthenticated}
          >
            <ArrowRight className="w-5 h-5 mr-2" /> Join CampusVerse
          </Button>
          <Link to="/dashboard">
            <Button variant="ghost" size="lg">Explore Community</Button>
          </Link>
        </div>

        <div className="mt-12 inline-flex items-center gap-2 text-slate-500 text-sm font-medium animate-pulse">
          <Users className="w-4 h-4 text-purple-500" />
          <span id="online-counter">Connecting...</span> Students Online
        </div>
      </section>

      <section className="px-6 py-20 border-y border-slate-800/50 bg-navy-900/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-12 text-center">Why CampusVerse?</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<Users className="w-6 h-6" />}
              title="Anonymous by Design"
              description="Only your department and academic year are collected. Real names are never requested or displayed."
            />
            <FeatureCard
              icon={<Shield className="w-6 h-6" />}
              title="Safe & Moderated"
              description="Report, block, and moderation tools keep the community safe. Administrators review reported content."
            />
            <FeatureCard
              icon={<Lock className="w-6 h-6" />}
              title="Private & Secure"
              description="Your college email is never exposed. Session tokens are secure and never shared with other users."
            />
          </div>
        </div>
      </section>

      <section className="px-6 py-20 text-center">
        <h2 className="text-3xl font-bold text-white mb-12">How it works</h2>
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <StepCard step={1} title="Register" icon={<GraduationCap className="w-6 h-6 text-purple-400" />}>
            Pick your department and academic year. No real name required.
          </StepCard>
          <StepCard step={2} title="Get Your Character" icon={<MessageCircle className="w-6 h-6 text-blue-400" />}>
            The system assigns you a unique fictional character identity.
          </StepCard>
          <StepCard step={3} title="Start Chatting" icon={<Users className="w-6 h-6 text-pink-400" />}>
            Join public rooms or send private messages anonymously.
          </StepCard>
        </div>
      </section>

      <section className="px-6 py-20 border-t border-slate-800/50 bg-navy-900/20">
        <div className="max-w-3xl mx-auto text-center text-slate-500 text-sm">
          <p className="mb-4">
            Anonymous identities are pseudonymous, not guaranteed untraceable.
            Authorized administrators may access limited account records for abuse
            investigations subject to our privacy policy. Real names, emails, and
            internal IDs are never exposed to other users.
          </p>
          <p className="text-xs text-slate-600">
            CampusVerse is for college students only. Community guidelines apply.
          </p>
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800/50 hover:border-purple-500/50 transition-colors">
      <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center text-purple-400 mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
      <p className="text-slate-400 text-sm leading-relaxed">{description}</p>
    </div>
  );
}

function StepCard({ step, title, icon, children }: { step: number; title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center text-white font-bold text-xs">
        {step}
      </div>
      <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-purple-400">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      <p className="text-xs text-slate-400 text-center leading-relaxed max-w-xs">
        {children}
      </p>
    </div>
  );
}
