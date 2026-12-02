import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Users, Shield, Lock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';

const DEPARTMENTS = [
  'BBA',
  'BCA',
  'BSc Mathematics',
  'BA Applied Economics',
  'BSc Psychology',
  'BCom',
  'BCom Fintech & AI',
  'Integrated MSc Physics',
  'BSW',
  'BA English',
  'MCA',
  'MHTM',
  'MCom',
  'MBA',
  'MSW',
  'MCMS',
];

const YEARS = ['First Year', 'Second Year', 'Third Year', 'Fourth Year', 'Postgraduate'];

export function Onboarding() {
  const [department, setDepartment] = useState('');
  const [academicYear, setYear] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await register(department, academicYear);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please try again.');
      setIsLoading(false);
    }
  };

  const canSubmit = Boolean(department && academicYear) && !isLoading;

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-slate-900 to-navy-900 flex items-center justify-center px-6">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center text-white font-bold text-2xl mx-auto mb-4">
            CV
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Welcome to CampusVerse</h1>
          <p className="text-slate-400">Join your campus community anonymously</p>
        </div>

        <div className="glass-card p-8">
          <div className="flex items-center gap-2 mb-6 text-slate-400 text-xs uppercase tracking-wider font-semibold">
            <Users className="w-4 h-4" /> Step 1 of 1
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
              >
                <option value="">Select your department</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">Academic Year</label>
              <select
                value={academicYear}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
              >
                <option value="">Select your year</option>
                {YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            <div className="mt-8 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <span>Anonymous identity assigned automatically</span>
              </div>
              <Button type="submit" isLoading={isLoading} disabled={!canSubmit} className="w-48">
                <ArrowRight className="w-5 h-5 mr-2" /> Continue
              </Button>
            </div>
          </form>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {error}
            </div>
          )}
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            <span>No real names collected</span>
          </div>
          <div className="flex items-center gap-2 justify-end">
            <Lock className="w-4 h-4" />
            <span>Secure sessions</span>
          </div>
        </div>
      </div>
    </div>
  );
}
